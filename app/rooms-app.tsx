'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,ArrowUpRight,CalendarDays,Check,CheckCircle2,ChevronLeft,ChevronRight,Clock3,DoorOpen,Headphones,LayoutGrid,MapPin,Monitor,Plus,Search,SlidersHorizontal,Star,Users,Video,Wifi,X,PanelTop,CalendarCheck,Info,Accessibility,ArrowDownToLine,UserPlus,Mail} from 'lucide-react';
import {googleCalendarSignInUrl,normalizeInvitees,parseInvitees} from './invitees';
import {DEMO_USER,DEMO_STORAGE_KEY,demoTime,demoSchedule,readDemoChanges,saveDemoChanges,changeDemoBooking} from './demo-bookings';
import {nextAvailable,defaultSlot} from './availability';
import {ROOMS,MAX_SEATS,DEFAULT_ROOM,FLOOR,TZ,Room,Booking,roomById,active,dayOf,minuteOf,atTime,clock,dateLabel,addDay} from './rooms';
type User={name:string;id:string}|null;
import FloorPlan from './floor-plan';
import {Map as MapIcon, Sofa} from 'lucide-react';
import RoomDrawing from './room-drawing';
import {calendarFile} from './calendar-file';
import {useOnline} from './pwa';
function exportCalendar(b:Booking,demo:boolean){
 const {name,text}=calendarFile(b,demo);
 const url=URL.createObjectURL(new Blob([text],{type:'text/calendar'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function RoomsApp({user: signedInUser,demo=false,signOut}:{user:User;demo?:boolean;signOut?:()=>Promise<void>}){
 const user=demo?DEMO_USER:signedInUser;
 const online=useOnline(),offline=!demo&&!online;
 const [expired,setExpired]=useState(false);
 const demoChanges=useRef<Booking[]>([]);
 const [explicitChoice,setExplicitChoice]=useState(false);
 const [showAllRooms,setShowAllRooms]=useState(true);
 const [now,setNow]=useState(0),[date,setDate]=useState(''),[rawStart,setStart]=useState(540),[duration,setDuration]=useState(30),[people,setPeople]=useState(1),[kind,setKind]=useState('All'),[shape,setShape]=useState('any'),[query,setQuery]=useState(''),[favOnly,setFavOnly]=useState(false),[favs,setFavs]=useState<string[]>([]),[view,setView]=useState('find'),[selected,setSelected]=useState(DEFAULT_ROOM.id),[bookings,setBookings]=useState<Booking[]>([]),[loading,setLoading]=useState(true),[syncError,setSyncError]=useState(''),[error,setError]=useState(''),[title,setTitle]=useState(''),[busy,setBusy]=useState(false),[toast,setToast]=useState(''),[dialog,setDialog]=useState(''),[editId,setEditId]=useState<string|null>(null),[success,setSuccess]=useState<Booking|null>(null),[pendingCancel,setPendingCancel]=useState<Booking|null>(null);
 const [invitees,setInvitees]=useState<string[]>([]),[inviteDraft,setInviteDraft]=useState(''),[inviteError,setInviteError]=useState(''),[inviteOpen,setInviteOpen]=useState(false),[inviteBooking,setInviteBooking]=useState<Booking|null>(null),[successWasEdit,setSuccessWasEdit]=useState(false);
 const start=rawStart===-1?minuteOf(now):rawStart;
 const needsSignIn=!user||expired;
 // Set when room status can't be known, so nothing is shown as available.
 const unknown=needsSignIn?'Sign in to check':offline?'Offline':syncError?'Can’t check':'';
 const slot=defaultSlot(now);
 const applySlot=(s=slot)=>{setDate(s.date);setStart(s.start);setDateDraft(null);setTimeDraft(null);};
 const started=(b:Booking)=>b.start<=now;
 const dialogRef=useRef<HTMLDialogElement>(null),requestSeq=useRef(0);
 const room=ROOMS.find(r=>r.id===selected)??DEFAULT_ROOM;const starts=date?atTime(date,start):0,ends=starts+duration*60000;
 const [review,setReview]=useState(false);
 const [inviteMode,setInviteMode]=useState(false);
 const [timeDraft,setTimeDraft]=useState<string|null>(null);
 const [dateDraft,setDateDraft]=useState<string|null>(null);
 const [attempt,setAttempt]=useState(0);
 const [origin,setOrigin]=useState('find');
 const heading=useRef<HTMLHeadingElement>(null);
 const errorRef=useRef<HTMLDivElement>(null);
 const asTime=(m:number)=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 const today=dayOf(now);
 const timeError=timeDraft!==null?'Enter a start time.':rawStart!==-1&&start%15!==0?'Start on a 15-minute interval.':
    start<480||start+duration>1140?'Choose a time between 8 AM and 7 PM, including the full meeting.':
    starts<now-60000?'Choose a later time today.':'';
 const dateError=dateDraft!==null||date<today||date>addDay(today,30)||starts>now+30*86400000?'Choose a day and time within the next 30 days.':'';
 const timingProblem=dateError||timeError;
 function toTop(){requestAnimationFrame(()=>{window.scrollTo({top:0});heading.current?.focus({preventScroll:true});});}
 function setTimeField(value:string){
   change();setTimeDraft(value?null:'');
   if(value){const [h,m]=value.split(':').map(Number);setStart(60*h+m);}
 }
 function cleanDraft(){
   setEditId(null);setSuccess(null);setReview(false);setTitle('');setInvitees([]);setInviteDraft('');
   setInviteOpen(false);setInviteMode(false);setInviteError('');setError('');
 }
 function browse(target:string){
   if(success){cleanDraft();if(target!=='mine')applySlot();}
   setToast('');setView(target);setReview(false);setInviteMode(false);setError('');toTop();
 }
 function returnToFind(){
   if(success&&!demo&&started(success)){browse('find');return;}
   if(success){edit(success);setInvitees(invitees);setInviteDraft(inviteDraft);setInviteOpen(!!(invitees.length||inviteDraft));}
   setView(origin);setReview(false);setError('');toTop();
 }
 function beginReview(id=selected,m?:number){
   if(needsSignIn){window.location.assign('/signin');return;}
   if(view!=='mine')setOrigin(view);
   if(m!==undefined){setStart(m);setTimeDraft(null);}
   setSelected(id);setExplicitChoice(true);setReview(true);setView('book');setError('');toTop();
 }
 function issue(message:string){
   setError(message);setAttempt(n=>n+1);
 }
 useEffect(()=>{
   if(attempt&&error){
     errorRef.current?.focus({preventScroll:true});
     errorRef.current?.scrollIntoView({block:'center'});
   }
 },[attempt,error]);
 function clearAll(){
   resetFilters();setShowAllRooms(true);applySlot();setDuration(30);change();
 }
 function startInvite(){
   if(!success)return;
   setInviteMode(true);setInvitees(success.invitees||[]);setInviteDraft('');setInviteError('');setError('');toTop();
 }
 async function previewGuests(){
   if(!success)return;
   const guests=commitInvitees();
   if(!guests)return;
   if(!guests.length){const msg='Add at least one email address to preview the invitation.';setInviteError(msg);issue(msg);return;}
   setBusy(true);
   try{
     const updated={...success,invitees:guests};
     await sendBooking({...updated,action:'edit'},true);
     setSuccess(updated);await refresh();reviewInvitation(updated);
   }catch(e){issue(e instanceof Error?e.message:'Unable to save invitees.');}
   finally{setBusy(false);}
 }
 function summaryFor(r:Room){
   if(unknown)return offline&&!needsSignIn?'Reconnect to check':'';
   const held=conflicts(r);
   if(timingProblem)return 'Check time';
   if(!held.length)return freeUntil(r);
   const next=nextAvailable(r,bookings,date,start,duration,now,editId);
   return next===null?'No later opening':'Next free at '+clock(next);
 }
 function statusFor(r:Room){
   if(unknown)return unknown;
   const held=conflicts(r);
   return timingProblem?'Check time':held.some(b=>b.mine)?'Yours':held.length?'Reserved':'Available';
 }
 function roomLabel(r:Room){
   return ['Book '+r.name,r.capacity+(r.capacity===1?' seat':' seats'),statusFor(r),summaryFor(r)].filter(Boolean).join(', ');
 }
 function roomStatus(r:Room){
   const label=statusFor(r),free=label==='Available';
   return <span className={'status '+(free?'green':'')}>{free?<CheckCircle2 size={14}/>:<Clock3 size={14}/>}{label}</span>;
 }

 useEffect(()=>{const n=demo?demoTime():Date.now();if(demo)demoChanges.current=readDemoChanges(dayOf(n));setNow(n);applySlot(defaultSlot(n));try{setFavs(JSON.parse(localStorage.getItem('hyphenate-floor9-favorites')||'[]'));}catch{}if(demo)return;const timer=setInterval(()=>setNow(Date.now()),15000);return()=>clearInterval(timer);},[demo]);
 // A phone can bring the app back hours later. Move an unused time that has passed to one that can be booked.
 useEffect(()=>{
   if(demo)return;
   const resume=()=>{
     if(document.visibilityState!=='visible'||!date)return;
     const n=Date.now();setNow(n);
     const passed=date<dayOf(n)||(rawStart===-1?defaultSlot(n).start!==-1:atTime(date,rawStart)<n-60000);
     if(passed&&!review&&!success)applySlot(defaultSlot(n));
   };
   document.addEventListener('visibilitychange',resume);return()=>document.removeEventListener('visibilitychange',resume);
 },[demo,date,rawStart,review,success]);
 async function refresh(){if(!date)return;if(demo){setBookings(demoSchedule(date,dayOf(demoTime()),demoChanges.current));setLoading(false);setSyncError('');return;}const seq=++requestSeq.current;if(!user||offline){setLoading(false);return;}try{const res=await fetch('/api/bookings?day='+date,{cache:'no-store'});if(res.status===401)setExpired(true);const data:any=await res.json();if(!res.ok)throw new Error(data.error||'Could not refresh availability.');if(seq!==requestSeq.current)return;setBookings(data.bookings);setExpired(false);setSyncError('');}catch(e){if(seq===requestSeq.current)setSyncError(e instanceof Error&&!(e instanceof TypeError||e instanceof SyntaxError)?e.message:'Could not refresh availability.');}finally{if(seq===requestSeq.current)setLoading(false);}}
 useEffect(()=>{if(rawStart===-1&&date&&date!==dayOf(now))setStart(540);setLoading(true);refresh();const timer=setInterval(refresh,15000);const focus=()=>refresh();window.addEventListener('focus',focus);return()=>{clearInterval(timer);window.removeEventListener('focus',focus);requestSeq.current++;};},[date,user?.id,offline]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),4500);return()=>clearTimeout(t);},[toast]);
 useEffect(()=>{if(dialog&&!dialogRef.current?.open)dialogRef.current?.showModal();else if(!dialog)dialogRef.current?.close();},[dialog]);
 const reservations=bookings.filter(b=>active(b,now));
 const conflicts=(r:Room,s=starts,e=ends)=>reservations.filter(b=>b.id!==editId&&b.room===r.id&&b.start<e&&b.end>s);
 const selectedBooking=conflicts(room).find(b=>b.mine);
 const personalConflict=reservations.some(b=>b.mine&&b.id!==editId&&b.start<ends&&b.end>starts);
 const fits=(r:Room)=>r.capacity>=people&&(kind==='All'||(kind==='Pods'?r.isPod:kind==='Lounges'?r.layout==='lounge':!r.isPod&&r.layout!=='lounge'))&&(shape==='any'||r.layout===shape)&&(!favOnly||favs.includes(r.id))&&r.name.toLowerCase().replace(/[-–\s]+/g,' ').includes(query.toLowerCase().replace(/[-–\s]+/g,' ').trim());
 const filtered=ROOMS.filter(fits);const available=timingProblem?[]:unknown?filtered:filtered.filter(r=>!conflicts(r).length&&starts>=now-60000&&start+duration<=1140);
 const picks=[...(loading?[]:available)].sort((a,b)=>a.capacity-b.capacity||Number(favs.includes(b.id))-Number(favs.includes(a.id))).slice(0,3);
 // Keep the booking panel in sync when the selected room no longer fits the filters.
 const suggestedId=picks[0]?.id ?? (showAllRooms?filtered[0]?.id:undefined);
 const currentFits=(showAllRooms?filtered:available).some(r=>r.id===selected);
 useEffect(()=>{
   if(!loading&&!success&&!review&&(!currentFits||!explicitChoice)&&suggestedId&&suggestedId!==selected)setSelected(suggestedId);
 },[loading,success,review,currentFits,suggestedId,explicitChoice,selected]);
 const mine=bookings.filter(b=>b.mine&&active(b,now)&&b.end>now).sort((a,b)=>a.start-b.start);
 const roomFree=!conflicts(room).length,valid=!!date&&starts>=now-60000&&starts<=now+30*86400000&&start>=480&&start+duration<=1140&&room.capacity>=people;
 const visibleRooms=showAllRooms?filtered:available;
 const noMatch=!visibleRooms.length&&!success;
 const nextTime=date?nextAvailable(room,bookings,date,start,duration,now,editId):null;
 function freeUntil(r:Room){const next=reservations.filter(b=>b.room===r.id&&b.id!==editId&&b.start>=ends&&dayOf(b.start)===date).sort((a,b)=>a.start-b.start)[0];return next?`Free until ${clock(minuteOf(next.start))}`:'Free for the rest of the day';}
 async function sendBooking(body:any,editing:boolean){if(demo){const updated=changeDemoBooking(demoSchedule(date,dayOf(demoTime()),demoChanges.current),body,editing,now);demoChanges.current=[...demoChanges.current.filter(b=>b.id!==updated.id),updated];saveDemoChanges(dayOf(demoTime()),demoChanges.current);return {id:updated.id,checked:updated.checked,invitees:updated.invitees};}const res=await fetch('/api/bookings',{method:editing?'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).catch(()=>{throw new Error('We couldn’t reach room booking. Check your connection and My bookings, then try again.');});const data:any=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||'We couldn’t save that reservation. Please try again.');return data;}
 function resetDemo(){setShowAllRooms(true);setError('');setInviteError('');setNow(demoTime());demoChanges.current=[];saveDemoChanges(dayOf(demoTime()),[]);setDate(dayOf(demoTime()));setStart(-1);setDuration(30);setSelected(DEFAULT_ROOM.id);resetFilters();setTitle('');setInvitees([]);setInviteDraft('');setInviteOpen(false);setEditId(null);setSuccess(null);setView('find');setDialog('');cleanDraft();setTimeDraft(null);setDateDraft(null);toTop();setBookings(demoSchedule(dayOf(demoTime()),dayOf(demoTime())));setToast('Demo reset. Ready for a fresh start.');}
 function openPlan(id?:string,booking?:Booking){
   if(booking){cleanDraft();setDateDraft(null);setTimeDraft(null);}
   if(id||booking){setShowAllRooms(true);setKind('All');setShape('any');setQuery('');setFavOnly(false);}
   if(id&&ROOMS.some(r=>r.id===id)){setExplicitChoice(true);setSelected(id);}
   if(booking){
     const running=!demo&&started(booking);
     setDate(dayOf(booking.start));setStart(running?-1:minuteOf(booking.start));setDuration(running?15:(booking.end-booking.start)/60000);
     setPeople(booking.people);setEditId(null);setTitle('');setInvitees([]);setInviteDraft('');setInviteOpen(false);
   }
   setToast('');setReview(false);change();setView('map');
   requestAnimationFrame(()=>{
     const target=document.querySelector('.floor-plan');
     if(target && (id||window.innerWidth<=1050)) target.scrollIntoView({block:'start'});
     else window.scrollTo({top:0});
   });
 }
 const change=()=>{setSuccess(null);setError('');};
 function selectRoom(id:string,s?:number){setExplicitChoice(true);setSelected(id);if(window.innerWidth>1050){const rail=document.querySelector('.recap');if(rail)rail.scrollTop=0;}if(s!==undefined){setStart(s);setTimeDraft(null);}change();if(window.innerWidth<=1050)beginReview(id,s);}
 function favorite(id:string){setFavs(prev=>{const next=prev.includes(id)?prev.filter(x=>x!==id):[...prev,id];try{localStorage.setItem('hyphenate-floor9-favorites',JSON.stringify(next));}catch{};return next;});}
 function commitInvitees(){try{const next=normalizeInvitees([...invitees,...parseInvitees(inviteDraft)]);setInvitees(next);setInviteDraft('');setInviteError('');setError('');return next;}catch(e){const message=e instanceof Error?e.message:'Check the email addresses.';issue(message);setInviteError(message);setInviteOpen(true);return null;}}
 function reviewInvitation(b:Booking){setInviteBooking(b);setDialog('invite');}
 async function book(){const guests=commitInvitees();if(!guests)return;setBusy(true);setError('');
  // "Now" must be the current minute when it is sent, not when the screen last refreshed.
  const from=rawStart===-1&&!demo?atTime(date,minuteOf(Date.now())):starts,to=from+duration*60000;
  try{const data=await sendBooking({id:editId,action:'edit',room:selected,start:from,end:to,people,title,invitees:guests},!!editId);setSuccessWasEdit(!!editId);setSuccess({id:data.id,room:selected,name:'You',title:title.trim()||'Quick call',start:from,end:to,people,checked:data.checked,status:'active',mine:true,invitees:data.invitees});setEditId(null);setReview(false);setInviteMode(false);toTop();await refresh();}catch(e){issue(e instanceof Error?e.message:'Something went wrong. Please try again.');await refresh();}finally{setBusy(false);}}
 async function action(b:Booking,act:string){setBusy(true);setError('');try{await sendBooking({id:b.id,action:act},true);setToast(demo?(act==='checkin'?'Checked in for this demo.':act==='release'?'Room released in this demo.':'Demo reservation cancelled.'):act==='checkin'?'You’re checked in. Make yourself at home.':act==='release'?(b.invitees?.length?'Room released. Update the event in Google Calendar too.':'Room released. Thanks for making space.'):(b.invitees?.length?'Booking cancelled. Cancel the Google Calendar event too.':'Booking cancelled.'));cleanDraft();setView('mine');toTop();setDialog('');setPendingCancel(null);await refresh();}catch(e){setToast(e instanceof Error?e.message:'Unable to update this booking.');await refresh();}finally{setBusy(false);}}
 function edit(b:Booking){setDate(dayOf(b.start));setStart(minuteOf(b.start));setDuration((b.end-b.start)/60000);setSelected(ROOMS.some(r=>r.id===b.room)?b.room:DEFAULT_ROOM.id);resetFilters();setExplicitChoice(true);setPeople(b.people);setTitle(b.title);setInvitees(b.invitees||[]);setInviteDraft('');setInviteError('');setInviteOpen(!!b.invitees?.length);setEditId(b.id);setView('book');setOrigin('find');setDateDraft(null);setTimeDraft(null);setShowAllRooms(true);setReview(true);setInviteMode(false);change();toTop();}
 function resetFilters(){setExplicitChoice(false);setKind('All');setPeople(1);setShape('any');setQuery('');setFavOnly(false);}
 const filterCount=Number(shape!=='any');
 const pickDate=(d:string)=>{setDate(d);if(d===slot.date&&atTime(d,start)<now-60000)setStart(slot.start);};
 const dateMove=(n:number)=>{const next=addDay(date,n);if(next>=dayOf(now)&&next<=addDay(dayOf(now),30)){setDateDraft(null);pickDate(next);change();}};
 const done=!!success;
 const step=done?3:review?2:1;
 const inFlow=review||done;
 const guestCount=invitees.length;
 const chips:[string,()=>void][]=[];
 if(date!==slot.date||dateDraft!==null)chips.push([dateDraft!==null?'Date':dateLabel(date,true),()=>{pickDate(slot.date);setDateDraft(null);}]);
 if(start!==(date!==slot.date?540:slot.start===-1?minuteOf(now):slot.start)||timeDraft!==null)chips.push([timeDraft!==null?'Time':clock(start),()=>{setStart(date===slot.date?slot.start:540);setTimeDraft(null);}]);
 if(duration!==30)chips.push([duration+' min',()=>setDuration(30)]);
 if(people>1)chips.push([people+' seats',()=>setPeople(1)]);
 if(kind!=='All')chips.push([kind,()=>setKind('All')]);
 if(shape!=='any')chips.push([({single:'Solo desk',duo:'Facing benches',long:'Long table',round:'Round table',lounge:'Lounge seating'} as Record<string,string>)[shape],()=>setShape('any')]);
 if(query.trim())chips.push(['“'+query.trim()+'”',()=>setQuery('')]);
 if(favOnly)chips.push(['Favorites',()=>setFavOnly(false)]);
 if(!showAllRooms)chips.push(['Available only',()=>setShowAllRooms(true)]);
 const blocked=!!timingProblem||!!syncError||!roomFree||!valid||personalConflict||loading||offline;
 const resultText=loading?'Checking availability…':timingProblem?'Check your time':!filtered.length?'No matching rooms':unknown?filtered.length+(filtered.length===1?' space':' spaces'):available.length+' of '+filtered.length+' available';
 // A confirmed booking keeps its own time while the clock moves on.
 const currentTime=(success?clock(minuteOf(success.start))+'–'+clock(minuteOf(success.end)):clock(start)+'–'+clock(start+duration))+' ET';
 const attendees=people+' in person'+(guestCount?' · '+guestCount+(guestCount===1?' invitee':' invitees'):'');
 const controls=()=> <section className="search-bar" aria-label="Meeting details">
   <label><span><CalendarDays size={14}/>Date</span>
     <input id="meeting-date" type="date" value={dateDraft??date} min={today} max={addDay(today,30)} required
       aria-invalid={!!dateError} aria-describedby={dateError?'date-error':undefined}
       onChange={e=>{const v=e.target.value;setDateDraft(v?null:'');if(v)pickDate(v);change();}}/>
   </label>
   <label><span><Clock3 size={14}/>Start · ET</span>
     <input id="meeting-start" type="time" min="08:00" max="18:45" step="900" value={timeDraft??asTime(start)} required
       aria-invalid={!!timeError||(review&&hasConflict)} aria-describedby={timeError?'time-error':review&&hasConflict?'conflict-msg':'time-help'} onChange={e=>setTimeField(e.target.value)}/>
   </label>
   <label><span>Duration</span>
     <select id="meeting-length" value={duration} aria-describedby={timeError?'time-error':undefined} onChange={e=>{setDuration(Number(e.target.value));change();}}>
       {[15,30,45,60,75,90,105,120].map(n=><option value={n} key={n}>{n%60?n+' minutes':(n/60)+(n===60?' hour':' hours')}</option>)}
     </select>
   </label>
   <label><span><Users size={14}/>Seats needed</span>
     <select id="meeting-people" value={people} aria-invalid={review&&room.capacity<people}
       aria-describedby={review&&room.capacity<people?'seat-error':undefined}
       onChange={e=>{if(!review)setExplicitChoice(false);setPeople(Number(e.target.value));change();}}>
       {Array.from({length:MAX_SEATS},(_,i)=>i+1).map(n=><option value={n} key={n}>{n===1?'Just me':n+' people'}</option>)}
     </select>
   </label>
   {!review&&<button className={'filter-button '+(filterCount?'applied':'')} onClick={()=>setDialog('filters')}><SlidersHorizontal size={16}/>Filters{filterCount>0&&<b>{filterCount}</b>}</button>}
   <span id="time-help" className="sr-only">New York time, in 15-minute intervals from 8 AM to 7 PM.</span>
 </section>;
 const problems=<>{dateError&&<p id="date-error" className="issue" role="alert">{dateError}</p>}{timeError&&<p id="time-error" className="issue" role="alert">{timeError}</p>}</>;
 const alerts=error&&<div className="issue" role="alert" ref={errorRef} tabIndex={-1}>
   <strong>{inviteError?'Check your invitees':'Check your booking'}</strong>
   <button type="button" onClick={()=>document.getElementById(inviteError?'guest-input':dateError?'meeting-date':room.capacity<people?'meeting-people':'meeting-start')?.focus()}>{error}</button>
 </div>;
 const guestFields=<div className="guest-fields">
   <label htmlFor="guest-input">Invitee email addresses</label>
   <div className="invitee-chips">{invitees.map(email=><span className="invitee-chip" key={email}><span>{email}</span>
     <button type="button" aria-label={'Remove '+email} onClick={()=>{setInvitees(invitees.filter(x=>x!==email));setInviteError('');setError('');}}><X size={15}/></button></span>)}</div>
   <div className="invitee-input-row">
     <input id="guest-input" aria-describedby={inviteError?'guest-error invitee-help':'invitee-help'} aria-invalid={!!inviteError} inputMode="email" autoComplete="off"
       value={inviteDraft} placeholder="teammate@example.com" onChange={e=>{setInviteDraft(e.target.value);setInviteError('');setError('');}}
       onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();commitInvitees();}}}/>
     <button type="button" disabled={!inviteDraft.trim()} onClick={commitInvitees}>Add</button>
   </div>
   {inviteError&&<p id="guest-error" className="form-error">{inviteError}</p>}
   <p id="invitee-help">Use commas to separate addresses. Count only people in the room when choosing seats.</p>
   <p>{demo?'Demo only. Use sample addresses. No invitations will be sent.':'You’ll review and send the invitation in Google Calendar.'}</p>
 </div>;
 const hasConflict=!!(selectedBooking||!roomFree||personalConflict);
 const offerNext=!timingProblem&&hasConflict&&nextTime!==null&&room.capacity>=people;
 const alternative=!timingProblem&&(selectedBooking||!roomFree||personalConflict)&&<div className="slot-alternative">
   <p id="conflict-msg">{selectedBooking?'You already booked this room.':personalConflict?'You have another meeting at this time.':'This room is reserved.'}</p>
   {selectedBooking&&<button className="saved-link" type="button" onClick={()=>browse('mine')}>View my bookings <ArrowRight size={15}/></button>}
   {offerNext?<button className="try-slot" type="button" onClick={()=>{setExplicitChoice(true);setStart(nextTime);change();}}>Try {clock(nextTime)} <ArrowRight size={15}/></button>:<span>Choose another day or a shorter meeting.</span>}
 </div>;
 const roomInfo=<>
   <RoomDrawing room={room} large/>
   <div className="panel-content">
     <div className="panel-title"><h2>{room.name}</h2>{!done&&roomStatus(room)}</div>
     <p className="location"><MapPin size={14}/>Floor {room.floor} · {room.zone}</p>
     {!inFlow&&view!=='map'&&<button className="plan-link" onClick={()=>openPlan(room.id)}><MapIcon size={14}/>Show on map</button>}
     {room.layout==='lounge'&&<p className="lounge-note">Lounge · 4 estimated seats. Privacy may be limited.</p>}
     <div className="booking-summary">
       <div><CalendarDays size={16}/><strong>{date?dateLabel(date):'Choose a date'}</strong></div>
       <div><Clock3 size={16}/><strong>{currentTime}</strong></div>
       <div><Users size={16}/><strong>{attendees}</strong></div>
     </div>
     <p className="seating">{room.type} · {room.capacity} {room.capacity===1?'seat':'seats'}</p>
     {!done&&!review&&alternative}
   </div>
 </>;

 return <div className={"app-shell "+(demo?"demo-mode":"")}>
 <a className="skip-link" href="#main-content">Skip to main content</a>
  <aside className="sidebar"><a className="wordmark" href={demo?"/demo":"/"} aria-label="Hyphenate Rooms home"><span className="brand-mark"><i/><i/><i/></span>hyphenate<span className="brand-dot">®</span></a><div className="workspace"><span className="workspace-icon"><DoorOpen size={18}/></span><div><strong>Rooms</strong><span>Hyphenate workspace</span></div></div><div className="nav-label">WORKSPACE</div><nav aria-label="Main navigation"><button className={view==='find'?'nav-item active':'nav-item'} onClick={()=>browse('find')}><LayoutGrid size={18}/>Find a room</button><button className={view==='map'?'nav-item active':'nav-item'} onClick={()=>{if(success)cleanDraft();openPlan();}}><MapIcon size={18}/>Floor plan</button><button className={view==='mine'?'nav-item active':'nav-item'} onClick={()=>browse('mine')}><CalendarCheck size={18}/>My bookings{mine.length>0&&<b>{mine.length}</b>}</button><button className={view==='rooms'?'nav-item active':'nav-item'} aria-label="Room directory" onClick={()=>browse('rooms')}><DoorOpen size={18}/><span><span className="directory-prefix">Room </span>directory</span></button></nav><div className="sidebar-bottom"><div className="little-note"><span className="sunburst">✳</span><strong>A little space.<br/>A lot of possibility.</strong><p>Find your focus. Make room<br/>for what’s next.</p></div><button className="help" onClick={()=>setDialog('guide')}><Info size={16}/>How rooms work<ArrowUpRight size={14}/></button><div className="profile"><span className="avatar">{user?user.name.slice(0,2).toUpperCase():'H'}</span><div><strong>{user?.name||'Welcome to Rooms'}</strong><span>{demo?'Interactive demo':user?'Your workspace':'Sign in to reserve'}</span><button className="account-link" onClick={()=>setDialog('account')}>{user&&!demo?'Account and sign out':'Get the phone app'}</button></div></div></div></aside>
  <div className="main-shell">
  <header className="topbar">
   <nav className="steps" aria-label="Reservation progress">
    {['Find','Book','Invite'].map((name,i)=><button key={name}
       aria-current={step===i+1?'step':undefined} disabled={i+1>step&&!(i===1&&!noMatch&&view!=='mine')}
       onClick={()=>{
         if(i===0){if(inFlow)returnToFind();else browse('find');}
         if(i===1){if(success&&!demo&&started(success))setInviteMode(false);else if(success){edit(success);setInvitees(invitees);setInviteDraft(inviteDraft);setInviteOpen(!!(invitees.length||inviteDraft));}else if(!review)beginReview();else toTop();}
         if(i===2&&success&&!inviteMode)startInvite();
       }}>
       <span>{step>i+1?<Check size={15}/>:i+1}</span>{name}
       {step===i+1?<small>Current</small>:i===2?<small>Optional</small>:null}
    </button>)}
   </nav>
   <button className="office-button" onClick={()=>setDialog(demo?'demo-info':'office')}><MapPin size={15}/>New York · Floor {FLOOR}</button>
   <button className="account-button" aria-label="Account and help" onClick={()=>setDialog('account')}>{user&&!demo?user.name.slice(0,2).toUpperCase():<Info size={18}/>}</button>
  </header>
  <main id="main-content" tabIndex={-1} className={view==='map'?'map-view':inFlow?'review-view':''}>
   <div className="sr-only" aria-live="polite" aria-atomic="true">{success?'Reservation confirmed for '+room.name+', '+dateLabel(date)+', '+currentTime:review?'Booking '+room.name:''}</div>
   {!user&&<div className="signin-bar"><span>Take a look around. Sign in to see availability and reserve your space.</span><a href="/signin">Sign in <ArrowRight size={15}/></a></div>}
   {offline&&<div className="offline-banner" role="status">You’re offline. Reconnect to check availability or book. Anything you’ve typed is still here.</div>}
   {!offline&&syncError&&<div className="error-banner" role="alert">{expired?<>Your session has ended. <a href="/signin">Sign in again</a></>:<>{syncError} Availability may be out of date. <button onClick={()=>{setLoading(true);refresh();}}>Try again</button></>}</div>}
   {demo&&<div className="demo-bar"><div><span className="demo-indicator"/><strong>Demo workspace</strong><span>Sample day · 10:15 AM ET · No real bookings or emails</span></div><div><button onClick={()=>setDialog('demo-info')}>What’s included</button><button onClick={()=>setDialog('reset-demo')}>Reset demo</button></div></div>}
   {inFlow?<section className="review-layout">
     <div className="review-main">
       <div className="review-heading">{demo&&!done&&<span className="mobile-demo-text">Demo · No real bookings or emails</span>}
         {done?<span className="confirmed"><CheckCircle2 size={18}/>{demo?'Demo reservation confirmed':'Reservation confirmed'}</span>:
            <button className="back-link" onClick={returnToFind}><ChevronLeft size={16}/>Back to rooms</button>}
         <h1 tabIndex={-1} ref={heading}>{done?(inviteMode?'Invite your team':successWasEdit?'Booking updated':'Room booked'):editId?'Edit booking':'Review booking'}</h1>
         {done&&<p className="meeting-name">{success.title}</p>}
       </div>
       {alerts}
       <div className="mobile-recap"><strong>{room.name}</strong><span>{hasConflict&&!done?'Time unavailable · ':''}Floor {room.floor} · {room.zone}</span><span>{dateLabel(date,true)} · {currentTime}</span><span>{attendees}</span>
         {room.layout==='lounge'&&<span>4 estimated seats · Privacy may be limited</span>}
       </div>
       {success?<div className="review-card">
          {inviteMode?<>{guestFields}
            <div className="flow-actions"><div className="sticky-recap" aria-hidden="true"><strong>{room.name}</strong><span>{dateLabel(date,true)} · {currentTime} · {attendees}</span></div>
              <button className="primary" disabled={busy||offline} onClick={previewGuests}>Preview invitation <ArrowRight size={17}/></button>
              <button className="back-link" onClick={()=>{setInviteMode(false);setInvitees(success.invitees||[]);setInviteDraft('');setInviteError('');setError('');toTop();}}>Back to confirmation</button>
            </div>
          </>:<>
            <h2>{success.checked?'You’re checked in.':'Check in by '+clock(minuteOf(success.start)+10)+' ET'}</h2>
            <p>{success.checked?'Finish early to free the room for someone else.':'Check in from five minutes before your start. The room is released after ten minutes without a check-in.'}</p>
            <div className="receipt-links">
              <button onClick={()=>openPlan(room.id,success)}><MapIcon size={17}/>Show on map</button>
              <button onClick={()=>exportCalendar(success,demo)}><CalendarDays size={17}/>Add to calendar (.ics)</button>
              {(demo||!started(success))&&<button onClick={()=>edit(success)}><SlidersHorizontal size={17}/>Edit booking</button>}
              <button onClick={()=>{setPendingCancel(success);setDialog('cancel');}}><X size={17}/>Cancel booking</button>
            </div>
            <p className="receipt-help">{demo?'The calendar file is a personal demo copy. It won’t send invitations or sync changes.':'The calendar file is a personal copy. It won’t send invitations or sync changes.'}</p>
            <div className="flow-actions"><div className="sticky-recap" aria-hidden="true"><strong>{room.name}</strong><span>{dateLabel(date,true)} · {currentTime} · {attendees}</span></div>
              <button className="primary" onClick={startInvite}><UserPlus size={17}/>{guestCount?'Review invitees ('+guestCount+')':'Invite team'}</button>
              <button className="back-link" onClick={()=>browse('mine')}>{guestCount?'View my bookings':'Skip invite'}</button>
            </div>
          </>}
       </div>:<form noValidate className="review-card" onSubmit={e=>{
          e.preventDefault();if(busy||!(e.nativeEvent as SubmitEvent).submitter)return;
          if(blocked){issue(timingProblem|| (people>room.capacity?'Choose fewer seats or a larger room.':'Choose another time or room.'));return;}
          book();
       }}>
        {controls()}{problems}
        {people>room.capacity&&<p className="issue" id="seat-error">This space seats {room.capacity}. <button type="button" onClick={returnToFind}>Find a larger space</button></p>}
        {alternative}
        <label className="title-label" htmlFor="meeting-title">Meeting title <span>Optional</span></label>
        <input id="meeting-title" className="title-input" maxLength={80} value={title} placeholder="Quick call" onChange={e=>setTitle(e.target.value)}/>
        <button className="invite-toggle" type="button" aria-expanded={inviteOpen} aria-controls="invitee-fields" onClick={()=>setInviteOpen(!inviteOpen)}>
          <UserPlus size={16}/>{guestCount?'Invitees ('+guestCount+')':'Add invitees'}<Plus size={15}/></button>
        <div hidden={!inviteOpen} id="invitee-fields">{guestFields}</div>
        <p className="policy-note"><Info size={16}/>{starts<=now+60000?'Booking for now checks you in automatically.':'Check in within ten minutes of the start to keep this space.'}</p>
        <div className="flow-actions"><div className="sticky-recap" aria-hidden="true"><strong>{room.name}</strong><span>{dateLabel(date,true)} · {currentTime} · {attendees}</span></div>
          {offerNext?<button key="suggest" type="button" className="primary" onClick={e=>{e.preventDefault();setStart(nextTime!);change();toTop();}}>Use {clock(nextTime!)} instead <ArrowRight size={16}/></button>:hasConflict&&!timingProblem?<button key="switch" type="button" className="primary" onClick={returnToFind}>Choose another room</button>:<button key="confirm" className="primary" type="submit" disabled={busy||loading||!!syncError||offline}
            aria-label={(editId?'Save changes':'Confirm booking')+' for '+room.name+', '+people+' in person'}>
            {busy?'Saving…':editId?'Save changes':'Confirm booking'} <ArrowRight size={16}/></button>}
          {editId&&<button className="back-link" type="button" onClick={()=>{cleanDraft();browse('mine');}}>Discard changes</button>}
        </div>
       </form>}
     </div>
     <aside className="booking-panel recap" aria-label="Selection summary">{roomInfo}</aside>
   </section>:<>

<section className="page-intro"><div><div className="eyebrow">NEW YORK · FLOOR 9</div><h1 ref={heading} tabIndex={-1}>{view==='mine'?'My bookings':view==='map'?'Floor '+FLOOR:view==='rooms'?'Room directory':'Find your space.'}</h1><p>{view==='mine'?'Your upcoming reservations, all in one place.':view==='map'?'Choose a space on the map to see details and book.':view==='rooms'?<>Floor {FLOOR} · {ROOMS.filter(r=>!r.isPod&&r.layout!=='lounge').length} meeting rooms, {ROOMS.filter(r=>r.isPod).length} pods and {ROOMS.filter(r=>r.layout==='lounge').length} lounges</>:'Choose a time and a room. We’ll show the smallest fit first.'}</p></div>{view==='rooms'&&<button className="secondary room-stories-link" onClick={()=>setDialog('bridges')}><Info size={15}/>About the room names</button>}<div className="date-switch"><button aria-label="Previous day" disabled={!date||date<=dayOf(now)} onClick={()=>dateMove(-1)}><ChevronLeft size={16}/></button><span><CalendarDays size={16}/>{date?dateLabel(date,true):'Loading…'}</span><button aria-label="Next day" disabled={!!date&&date>=addDay(dayOf(now),30)} onClick={()=>dateMove(1)}><ChevronRight size={16}/></button></div></section>
  {view==='mine'?<section className="my-bookings">{mine.length===0&&unknown?<div className="empty-state"><CalendarCheck size={36}/><h2>{needsSignIn?'Sign in to see your bookings.':'We can’t load your bookings right now.'}</h2><p>{needsSignIn?'Your upcoming reservations will appear here.':'They’ll appear here once Rooms reconnects.'}</p>{needsSignIn&&<a className="primary" href="/signin">Sign in <ArrowRight size={16}/></a>}</div>:mine.length===0?<div className="empty-state"><CalendarCheck size={36}/><h2>Your calendar has breathing room.</h2><p>When you book a room, you’ll find it here.</p><button className="primary" onClick={()=>browse('find')}>Find a room <ArrowRight size={16}/></button></div>:mine.map(b=>{const r=roomById(b.room),listed=ROOMS.some(x=>x.id===b.room);const inProgress=b.start<=now;return <article className="booking-card" key={b.id}><div className="booking-date"><strong>{new Date(b.start).toLocaleDateString('en-US',{timeZone:TZ,day:'2-digit'})}</strong><span>{new Date(b.start).toLocaleDateString('en-US',{timeZone:TZ,month:'short'})}</span></div><div className="booking-info"><div className="booking-top"><h2>{b.title}</h2><span className={'status '+(b.checked?'green':'')}>{b.checked?'Checked in':inProgress?'Check in now':'Upcoming'}</span></div><p><strong>{r.name}</strong> · {listed?'Floor '+r.floor:'No longer listed'} · {clock(minuteOf(b.start))}–{clock(minuteOf(b.end))} ET</p>{listed&&<button aria-label={'Show on map · '+r.name+' · '+clock(minuteOf(b.start))} className="plan-link" onClick={()=>openPlan(r.id,b)}><MapIcon size={14}/>Show on map</button>}{(b.invitees?.length||0)>0&&<button className="invitee-summary" aria-label={b.invitees!.length+' invitees for '+b.title+' in '+r.name} onClick={()=>reviewInvitation(b)}><Users size={13}/>{b.invitees!.length} invitee{b.invitees!.length===1?'':'s'}<ArrowUpRight size={12}/></button>}<small>{b.checked?'Enjoy your space. Release it if you finish early.':`Check in by ${clock(minuteOf(b.start)+10)} to keep this room.`}</small></div><div className="booking-actions">{(b.invitees?.length||0)>0&&<button className="secondary" aria-label={'Invitation for '+b.title+' in '+r.name} onClick={()=>reviewInvitation(b)}><Mail size={14}/>Invitation</button>}{!b.checked&&b.start<=now+300000&&<button className="primary compact" disabled={busy||offline} aria-label={'Check in to '+r.name} onClick={()=>action(b,'checkin')}>Check in</button>}{b.checked&&inProgress?<button className="secondary" disabled={busy||offline} aria-label={'Finish early in '+r.name} onClick={()=>action(b,'release')}>Finish early</button>:listed&&b.start>now&&<button className="secondary" aria-label={'Edit '+b.title+' in '+r.name} onClick={()=>edit(b)}>Edit</button>}{!demo&&<button className="icon-button" aria-label={`Download ${b.title} calendar event`} onClick={()=>exportCalendar(b,demo)}><ArrowDownToLine size={17}/></button>}<button aria-label={'Cancel '+b.title+' in '+r.name} className="text-button" onClick={()=>{setPendingCancel(b);setDialog('cancel');}}>Cancel</button></div></article>})}</section>:<>
  {controls()}{problems}
  <div className="filter-strip">
    <strong role="status" aria-live="polite" aria-atomic="true">{resultText}</strong>
    {chips.map(([label,remove],i)=><button className="filter-chip" key={i} aria-label={'Remove filter '+label} onClick={()=>{remove();setExplicitChoice(false);change();}}>{label}<X size={14}/></button>)}
    {!!chips.length&&<button className="clear-filters" onClick={clearAll}>Clear all filters</button>}
  </div>
  <div className={noMatch?"content-grid no-match":"content-grid"}><div className="room-content">
  {view==='map'?<FloorPlan selected={noMatch?'':selected} people={people} loading={loading}
    validTime={!timingProblem&&!!date&&starts>=now-60000&&start>=480&&start+duration<=1140} fits={r=>visibleRooms.includes(r)} conflicts={conflicts}
    choose={selectRoom} clear={clearAll} filtered={visibleRooms.length!==ROOMS.length}
    time={clock(start)+'–'+clock(start+duration)} unknown={unknown}/>:<>
  {view==='find'&&<section className="quick-picks"><div className="section-heading"><h2>A good fit for you </h2></div>{loading?<div className="small-empty">Checking availability…</div>:picks.length?<div className="pick-grid">{picks.map((r,i)=><button key={r.id} aria-label={roomLabel(r)} aria-pressed={selected===r.id} className={'pick-card '+(selected===r.id?'selected':'')} onClick={()=>selectRoom(r.id)}><div className="pick-top"><span className="room-icon">{r.layout==='lounge'?<Sofa size={20}/>:r.capacity===1?<Headphones size={20}/>:<DoorOpen size={20}/>}</span>{roomStatus(r)}</div><div className="pick-name"><h3>{r.name}</h3><ArrowUpRight size={17}/></div><p>{r.capacity} {r.capacity===1?'person':'people'}<span>·</span>Floor {r.floor}<span>·</span>{r.isPod?(r.capacity===1?'Booth':'Pod'):r.layout==='lounge'?'Lounge':'Room'}</p><div className="pick-footer">{unknown?'View room details':freeUntil(r)}{selected===r.id&&<Check size={14}/>}</div></button>)}</div>:<div className="small-empty">{timingProblem?'Adjust the date or start time.':filtered.length?'Try a shorter meeting or a later start.':'Try fewer seats or remove a filter.'} <button onClick={clearAll}>Clear filters</button></div>}</section>}
  <section className="schedule-section"><div className="schedule-heading"><h2>{view==='rooms'?'The room directory':'The day at a glance'}<span>{visibleRooms.length} {visibleRooms.length===1?'space':'spaces'}</span></h2><div className="legend"><span><i/>Available</span><span><i className="reserved"/>Reserved</span><span><i className="yours"/>Yours</span></div></div><div className="schedule-controls"><div className="segmented">{['All','Rooms','Pods','Lounges'].map(label=><button key={label} aria-pressed={kind===label} className={kind===label?'chosen':''} onClick={()=>{setExplicitChoice(false);setKind(label);setShape('any');change();}}>{label}</button>)}</div><label className="available-toggle"><input type="checkbox" checked={!showAllRooms} onChange={e=>{setShowAllRooms(!e.target.checked);change();}}/>Available only</label><label className="room-search"><span>Search</span><Search size={14}/><input placeholder="Room name" value={query} onChange={e=>{setExplicitChoice(false);setQuery(e.target.value);change();}}/></label><button className={'icon-button '+(favOnly?'starred':'')} title="Favorite rooms" aria-label="Show favorite rooms" aria-pressed={favOnly} onClick={()=>{setFavOnly(!favOnly);change();}}><Star size={17}/></button></div>
  {loading?<div className="loading-state"><span/>Checking the room schedule…</div>:visibleRooms.length===0?<div className="empty-state small"><Search size={25}/><h3>No rooms found</h3><p>{favOnly?'Turn off favorites to see other rooms.':query?'Try a shorter room name.':'Try fewer seats, a different layout or another time.'}</p><button className="secondary" onClick={clearAll}>Reset filters</button></div>:view==='rooms'?<div className="directory-grid">{visibleRooms.map(r=><article className="directory-card" key={r.id}><button aria-label={roomLabel(r)} aria-pressed={selected===r.id} className="drawing-button" onClick={()=>selectRoom(r.id)}><RoomDrawing room={r}/></button><div className="directory-info"><button className="room-title-button" onClick={()=>selectRoom(r.id)}>{r.name}<ArrowUpRight size={15}/></button><p>{r.capacity} {r.capacity===1?'person':'people'} · Floor {r.floor} · {r.zone}</p><div className="directory-availability">{roomStatus(r)}<span>{summaryFor(r)}</span></div><div className="directory-bottom"><span>{r.type}</span><button className={'icon-button '+(favs.includes(r.id)?'starred':'')} aria-label={`Favorite ${r.name}`} onClick={()=>favorite(r.id)}><Star size={16}/></button></div></div></article>)}</div>:<><div className="mobile-room-list">{visibleRooms.map(r=>{const free=statusFor(r)==='Available';const next=date?nextAvailable(r,bookings,date,start,duration,now,editId):null;return <button aria-label={roomLabel(r)} aria-pressed={selected===r.id} className={"mobile-room "+(selected===r.id?"selected":"")} key={r.id} onClick={()=>selectRoom(r.id)}><span className="room-icon">{r.layout==='lounge'?<Sofa size={20}/>:r.capacity===1?<Headphones size={19}/>:<DoorOpen size={19}/>}</span><span><strong>{r.name}</strong><small>{r.capacity} {r.capacity===1?'person':'people'} · Floor {r.floor} · {r.type}</small></span><span className={"mobile-availability "+(free?"free":"")}><strong>{statusFor(r)}</strong><small>{summaryFor(r)}</small></span><ChevronRight size={15}/></button>;})}</div><div className="schedule-scroll"><div className="schedule-table"><div className="timeline-header"><div className="room-col">ROOM <span>CAPACITY</span></div><div className="hours">{Array.from({length:11},(_,i)=><span key={i}>{i+8>12?i-4:i+8}{i+8>=12?'p':'a'}</span>)}</div></div>{visibleRooms.map(r=>{const daily=reservations.filter(b=>b.room===r.id&&dayOf(b.start)===date);return <div className={'timeline-row '+(r.id===selected?'selected':'')} key={r.id}><div className="room-col"><button aria-label={roomLabel(r)} aria-pressed={selected===r.id} className="room-row-title" onClick={()=>selectRoom(r.id)}><strong>{r.name}</strong><small>{statusFor(r)} · {summaryFor(r)}</small></button><span className="capacity"><Users size={12}/>{r.capacity}</span></div><div className="slots">{Array.from({length:44},(_,i)=>{const m=480+i*15;const s=atTime(date,m);const unavailable=conflicts(r,s,s+duration*60000).length>0||s<now-60000||m+duration>1140;return <span key={i} className="slot" aria-hidden="true" title={unavailable?undefined:'Choose '+clock(m)} data-disabled={unavailable} onClick={unavailable?undefined:()=>selectRoom(r.id,m)}/>;})}{daily.map(b=><button key={b.id} className={'reservation '+(b.mine?'own':'')} style={{left:`${(minuteOf(b.start)-480)/660*100}%`,width:`${(b.end-b.start)/60000/660*100}%`}} title={`${b.mine?b.title:'Reserved'} · ${clock(minuteOf(b.start))}–${clock(minuteOf(b.end))}`} aria-label={`${r.name}, ${b.mine?b.title:'Reserved'}, ${clock(minuteOf(b.start))} to ${clock(minuteOf(b.end))}`} onClick={()=>{if(b.mine)browse('mine');else{selectRoom(r.id);setToast(`Reserved · ${clock(minuteOf(b.start))}–${clock(minuteOf(b.end))}`);}}}>{b.mine?<CheckCircle2 size={14}/>:<Clock3 size={13}/>}</button>)}{selected===r.id&&start+duration<=1140&&<div className={'selection-slot '+(!roomFree?'conflict':'')} style={{left:`${(start-480)/660*100}%`,width:`${duration/660*100}%`}}><span>{roomFree?<Check size={13}/>:<Clock3 size={13}/>}</span></div>}{date===dayOf(now)&&minuteOf(now)>=480&&minuteOf(now)<1140&&<div className="now-line" style={{left:`${(minuteOf(now)-480)/660*100}%`}}/>}</div></div>;})}</div></div></>}<div className="schedule-foot"><span><span className={'connection-dot '+(syncError?'offline':'')}/>{demo?'Sample schedule · saved in this browser':!user?'Sign in for availability':syncError?'Connection interrupted':'Updates every 15 seconds'}</span><span>All times in Eastern Time (New York)</span></div></section>
  <div className="bottom-tip"><Info size={15}/><span>Plans change. Free up your room when you finish early.</span><button onClick={()=>setDialog('guide')}>Good to know <ArrowUpRight size={13}/></button></div></>}
  </div>
  {!noMatch&&<aside className="booking-panel recap" aria-label="Selection summary">
    <div className="panel-heading"><span>{editId?'EDIT RESERVATION':'YOUR SELECTION'}</span>
      <button className={'icon-button '+(favs.includes(room.id)?'starred':'')} onClick={()=>favorite(room.id)}
        aria-label={'Favorite '+room.name} aria-pressed={favs.includes(room.id)}><Star size={18}/></button>
    </div>
    {roomInfo}
    <div className="summary-action"><button className="primary" onClick={()=>beginReview()} disabled={loading||!!timingProblem}>
      {needsSignIn?'Sign in to book':blocked?'Review availability':editId?'Review changes':'Continue to booking'} <ArrowRight size={16}/></button></div>
  </aside>}
  </div>
  {!noMatch&&<button className="mobile-booking-bar" onClick={()=>beginReview()} disabled={!!timingProblem||loading}>
    <span><strong>{room.name}</strong><small>{dateLabel(date,true)} · {currentTime}</small><small>{attendees}</small></span>
    <span>{needsSignIn?'Sign in to book':blocked?'Review':editId?'Edit':'Continue'} <ArrowRight size={17}/></span>
  </button>}
  </>}</>}

  <footer><span>HYPHENATE ROOMS</span><p>{ROOMS.length} spaces · Floor {FLOOR} <button onClick={()=>setDialog(demo?'demo-info':'office')}>{demo?'About this demo':'About this pilot'}</button></p><span>MAKE ROOM FOR GOOD WORK.</span></footer>
  </main></div>
  <dialog className={dialog==='bridges'?'bridge-dialog':undefined} aria-labelledby="dialog-title" ref={dialogRef} onCancel={()=>setDialog('')} onClick={e=>{if(e.target===dialogRef.current)setDialog('');}}><div className="dialog-content"><button className="dialog-close icon-button" aria-label="Close dialog" onClick={()=>setDialog('')}><X size={20}/></button>{dialog==='account'?<><div className="eyebrow">HYPHENATE ROOMS</div><h2 id="dialog-title">{demo?'Demo workspace':user?user.name:'Welcome to Rooms'}</h2><div className="account-actions">
   <button className="secondary full" onClick={()=>setDialog('guide')}>How rooms work</button>
   <a className="secondary full" href="/install">Install on your phone</a>
   {!demo&&(user?signOut&&<form action={signOut}><button className="secondary full">Sign out</button></form>:<a className="primary full" href="/signin">Sign in</a>)}
  </div></>:dialog==='bridges'?<><div className="eyebrow">ABOUT THE ROOM NAMES</div><h2 id="dialog-title">Closing gaps. Bringing people together.</h2><p>Hyphenate closes gaps in finance. Each space here takes its name from a bridge that brings two places together.</p><ol className="bridge-stories">{ROOMS.map(r=><li key={r.id}><div><h3>{r.name}</h3><span>{r.bridge.location}</span></div><p>{r.bridge.description}</p><a href={r.bridge.source} target="_blank" rel="noopener noreferrer" aria-label={'Read about '+r.name+' (opens in a new tab)'}>About the bridge <ArrowUpRight size={12}/></a></li>)}</ol><button className="primary" onClick={()=>setDialog('')}>Back to the rooms <ArrowRight size={16}/></button></>:dialog==='reset-demo'?<><div className="eyebrow">A FRESH START</div><h2 id="dialog-title">Reset your demo?</h2><p>This clears only the sample reservations you changed in this browser. You’ll return to the original sample workday.</p><button className="primary" onClick={resetDemo}>Reset demo</button><button className="secondary full" onClick={()=>setDialog('')}>Keep exploring</button></>:dialog==='demo-info'?<><div className="eyebrow">HYPHENATE ROOMS · PRODUCT DEMO</div><h2 id="dialog-title">Try a day at the office.</h2><p>A hands-on preview of a simpler way to share office space. Start with a quick call, or plan a meeting with your team.</p><div className="guide-list"><p><strong>Ready to try</strong>Find rooms by size and seating layout. Book, edit, cancel, check in, and finish early. Preview an invitation with sample colleagues.</p><p><strong>A sample workspace</strong>Floor {FLOOR} has {ROOMS.filter(r=>!r.isPod&&r.layout!=='lounge').length} meeting rooms, {ROOMS.filter(r=>r.isPod).length} pods and {ROOMS.filter(r=>r.layout==='lounge').length} lounges in this preview. Names and seating are provisional. We’ve allowed two people in the pod with facing benches and four in each lounge. Lounge reservations are provisional. The demo clock stays at 10:15 AM New York time. Changes stay in this browser tab; no real rooms, emails, or calendars are affected.</p><p><strong>For the company launch</strong>Connect Hyphenate’s Google Workspace, confirm the real rooms, and complete automatic calendar synchronization. An App Store version is a separate release.</p></div><button className="primary" onClick={()=>setDialog('')}>Try booking a room <ArrowRight size={16}/></button></>:dialog==='invite'&&inviteBooking?<><div className="eyebrow">{demo?'DEMO · INVITATION PREVIEW':'ROOM RESERVED · INVITATION READY'}</div><h2 id="dialog-title">Invite your colleagues.</h2><p className="invite-dialog-title">{inviteBooking.title}</p><div className="invite-dialog-details"><p><CalendarDays size={16}/>{dateLabel(dayOf(inviteBooking.start))}</p><p><Clock3 size={16}/>{clock(minuteOf(inviteBooking.start))}–{clock(minuteOf(inviteBooking.end))} ET</p><p><MapPin size={16}/>{roomById(inviteBooking.room).name} · Floor {roomById(inviteBooking.room).floor}</p></div><div className="invitee-review"><strong>{inviteBooking.invitees?.length} invitee{inviteBooking.invitees?.length===1?'':'s'}</strong>{inviteBooking.invitees?.map(email=><span key={email}><Mail size={13}/>{email}</span>)}</div>{demo?<><div className="calendar-instructions"><strong>Preview only · nothing has been sent</strong><p>This shows the meeting details and invitees. In the connected product, Google Calendar integration will deliver invitations and synchronize changes.</p></div><button className="primary full" onClick={()=>{setDialog('');if(success){setInviteMode(false);toTop();}}}>Back to my reservation <Check size={16}/></button></>:<><div className="calendar-instructions"><strong>One last step in Google Calendar</strong><p>Use your work account. Review the event and guests, keep availability set to Busy, then choose Save and Send. Invitations have not been sent by this app.</p></div><a className="primary" href={googleCalendarSignInUrl(inviteBooking)} target="_blank" rel="noopener noreferrer">Open invitation in Google <ArrowUpRight size={16}/></a><p className="existing-invite">Already saved this event? <a href="https://calendar.google.com/calendar/u/0/r" target="_blank" rel="noopener noreferrer">Edit the existing event</a> to avoid duplicates. Update or cancel it separately when your room booking changes.</p></>}</>:dialog==='filters'?<><div className="eyebrow">FLOOR {FLOOR}</div><h2 id="dialog-title">Seating layout</h2><div className="filter-options">{[['any','Any layout'],['single','Solo desk'],['duo','Facing benches'],['round','Round table'],['long','Long table'],['lounge','Lounge seating']].map(([value,label])=>{const match=ROOMS.find(r=>r.layout===value);return <label key={value}><span><strong>{label}</strong>{match&&<small>{match.type} · {match.capacity} {match.capacity===1?'seat':'seats'}</small>}</span><input type="radio" name="shape" checked={shape===value} onChange={()=>{setExplicitChoice(false);setShape(value);setKind('All');change();}}/></label>})}</div><button className="primary" onClick={()=>setDialog('')}>{unknown?'Show spaces':'Show '+available.length+' available '+(available.length===1?'space':'spaces')}</button></>:dialog==='cancel'?<><div className="eyebrow">PLANS CHANGE</div><h2 id="dialog-title">Release this reservation?</h2><p>{pendingCancel&&roomById(pendingCancel.room).name} will be available for someone else to book.</p>{!demo&&!!pendingCancel?.invitees?.length&&<div className="calendar-instructions"><strong>Also cancel the calendar event</strong><p>If you sent an invitation, cancel it in Google Calendar so your colleagues’ calendars are freed up. This action only releases the room.</p><a href="https://calendar.google.com/calendar/u/0/r" target="_blank" rel="noopener noreferrer">Open Google Calendar <ArrowUpRight size={12}/></a></div>}<button className="primary" disabled={busy||offline} onClick={()=>pendingCancel&&action(pendingCancel,'cancel')}>{busy?'Cancelling…':'Cancel reservation'}</button><button className="secondary full" onClick={()=>setDialog('')}>Keep my room</button></>:dialog==='office'?<><div className="eyebrow">HYPHENATE ROOMS</div><h2 id="dialog-title">A thoughtfully small pilot.</h2><p>This is a working, private booking app with {ROOMS.length} spaces on floor {FLOOR}. Names, capacities, amenities, and illustrations are placeholders to validate with your office team.</p><div className="guide-list"><p><strong>Reservations are saved centrally.</strong> Bookings are checked for conflicts when you confirm and refresh every 15 seconds.</p><p><strong>Your office, your time.</strong> This pilot uses New York’s Eastern Time (EST/EDT), 8 AM–7 PM, with bookings up to 30 days ahead.</p><p><strong>Before the team moves in.</strong> Confirm room details and the office timezone, then configure team access. Add invitees to prepare a Google Calendar invitation; you must Save and Send there. Edits and cancellations must be made in both places. Automatic calendar syncing and Slack integration are not connected.</p></div><button className="primary" onClick={()=>setDialog('')}>Got it <Check size={16}/></button></>:<><div className="eyebrow">GOOD NEIGHBORS, GOOD WORK</div><h2 id="dialog-title">A few things that keep it simple.</h2><div className="guide-list"><p><strong>01 · Pick the room that fits.</strong> Choose a time, duration, and headcount. We suggest smaller rooms first so big rooms stay free for teams.</p><p><strong>02 · Reserve your space.</strong> Book 15 minutes to 2 hours. You can’t overlap another reservation in the same room, or double-book yourself.</p><p><strong>03 · Let us know you’re here.</strong> Open My bookings to check in, from 5 minutes before your start. After 10 minutes without a check-in, the room is available again.</p><p><strong>04 · Make room for someone else.</strong> Use Finish early when you’re done. Change or cancel upcoming bookings in My bookings.</p></div><button className="primary" onClick={()=>setDialog('')}>Find my space <ArrowRight size={16}/></button></>}</div></dialog>
  {toast&&<div className="toast" role="status"><CheckCircle2 size={17}/>{toast}<button aria-label="Dismiss notification" onClick={()=>setToast('')}><X size={15}/></button></div>}
 </div>
}
