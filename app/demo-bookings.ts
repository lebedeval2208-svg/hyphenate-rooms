import { ROOMS, Booking, atTime, dayOf, addDay, minuteOf, active } from './rooms';
import { normalizeInvitees } from './invitees';

export const DEMO_STORAGE_KEY = 'hyphenate-demo-v1';
export const DEMO_USER = {id:'demo-visitor',name:'Your workspace'};
export function demoTime(realNow = Date.now()) {
  let day = dayOf(realNow);
  while ([0,6].includes(new Date(day+'T12:00:00Z').getUTCDay())) day=addDay(day,1);
  return atTime(day,615);
}
export function demoSchedule(day:string, anchorDay:string, changes:Booking[] = []):Booking[] {
  const slots = [[540,600],[540,600],[570,630],[600,660],[585,630],[615,675],[600,630],[660,705],[570,660],[600,645],[630,675],[540,600],[615,660],[660,720],[600,690],[570,615],[630,720],[540,600]];
  const samples:Booking[] = ROOMS.flatMap((r,i)=>[slots[i],[780+(i%4)*30,810+(i%4)*30]].map(([start,end],j)=>({
    id:`sample-${day}-${r.id}-${j}`,room:r.id,name:'Sample colleague',title:'Reserved',start:atTime(day,start),end:atTime(day,end),people:Math.min(3,r.capacity),checked:1,status:'active',mine:false,
  })));
  samples.push({id:`sample-${day}-nook-next`,room:'nook',name:'Sample colleague',title:'Reserved',start:atTime(day,690),end:atTime(day,735),people:1,checked:1,status:'active',mine:false});
  samples.push({id:`demo-personal-${anchorDay}`,room:'grove',name:'You',title:'Product check-in',start:atTime(anchorDay,900),end:atTime(anchorDay,930),people:4,checked:0,status:'active',mine:true,invitees:['alex@example.com','sam@example.com']});
  const changed=new Set(changes.map(b=>b.id));
  return [...samples.filter(b=>!changed.has(b.id)),...changes];
}
export function readDemoChanges(anchorDay:string):Booking[] {
  try {
    const saved=JSON.parse(sessionStorage.getItem(DEMO_STORAGE_KEY)||'null');
    if(saved?.day!==anchorDay||!Array.isArray(saved.changes))return [];
    return saved.changes.filter((b:Booking)=>b&&b.mine===true&&typeof b.id==='string'&&ROOMS.some(r=>r.id===b.room)&&Number.isFinite(b.start)&&Number.isFinite(b.end)&&['active','cancelled','released'].includes(b.status)&&Array.isArray(b.invitees));
  } catch {return [];}
}
export function saveDemoChanges(anchorDay:string,changes:Booking[]) {
  try {sessionStorage.setItem(DEMO_STORAGE_KEY,JSON.stringify({day:anchorDay,changes}));} catch {/* The demo remains usable in memory when storage is disabled. */}
}
export function changeDemoBooking(bookings:Booking[],body:any,editing:boolean,now:number):Booking {
  const old=editing?bookings.find(b=>b.id===body.id&&b.mine):undefined;
  if(editing&&!old)throw new Error('Booking not found.');
  if(old&&(!active(old,now)||old.end<=now))throw new Error('This reservation has ended or was released.');
  if(old&&body.action==='cancel')return {...old,status:'cancelled'};
  if(old&&body.action==='release'){
    if(old.start>now)throw new Error('This booking has not started yet.');
    return {...old,end:Math.max(now,old.start+1),status:'released'};
  }
  if(old&&body.action==='checkin'){
    if(old.start>now+300000||old.start<=now-600000)throw new Error('Check in from 5 minutes before until 10 minutes after the start.');
    return {...old,checked:1};
  }
  if(editing&&body.action!=='edit')throw new Error('Unknown booking action.');
  const room=ROOMS.find(r=>r.id===body.room);
  const {start,end,people}=body;
  if(!room||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||!Number.isSafeInteger(people)||people<1||people>room.capacity||start<now-60000||start>now+30*86400000||end-start<900000||end-start>7200000||(start%900000!==0&&Math.abs(start-now)>60000)||(end-start)%900000!==0||dayOf(start)!==dayOf(end-1)||minuteOf(start)<480||minuteOf(end)>1140||minuteOf(end)===0)throw new Error('Choose a 15–120 minute slot, 8 AM–7 PM, with enough seats.');
  if(bookings.some(b=>b.id!==old?.id&&active(b,now)&&(b.room===room.id||b.mine)&&b.start<end&&b.end>start))throw new Error('This time overlaps an existing reservation. Choose another room or time.');
  return {id:old?.id||'demo-'+crypto.randomUUID(),room:room.id,name:'You',title:typeof body.title==='string'?body.title.trim().slice(0,80)||'Quick call':'Quick call',start,end,people,checked:start<=now+60000?1:0,status:'active',mine:true,invitees:normalizeInvitees(body.invitees===undefined?old?.invitees:body.invitees)};
}
