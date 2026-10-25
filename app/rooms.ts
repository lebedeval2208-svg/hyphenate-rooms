export type Room={id:string;name:string;capacity:number;floor:number;zone:string;type:string;video:boolean;board:boolean;accessible:boolean;note:string};
export const ROOMS:Room[]=[
 ['cove','Cove',2,1,'East','Focus room',true,false,true,'A quiet corner for a call or a conversation.'],
 ['nook','Nook',1,1,'East','Phone booth',false,false,false,'Your own space to dial in and focus.'],
 ['alcove','Alcove',2,1,'East','Focus room',true,false,true,'Tucked away from the bustle of the office.'],
 ['fern','Fern',4,1,'South','Meeting room',true,true,true,'Room for a small team and a big idea.'],
 ['grove','Grove',6,1,'South','Meeting room',true,true,true,'A comfortable place to get everyone aligned.'],
 ['cedar','Cedar',8,1,'West','Meeting room',true,true,true,'A generous table for collaborative work.'],
 ['moss','Moss',1,1,'West','Phone booth',false,false,false,'A little breathing room between meetings.'],
 ['willow','Willow',4,1,'West','Meeting room',true,true,true,'Bright, simple, and ready for your next session.'],
 ['atrium','Atrium',12,1,'North','Boardroom',true,true,true,'Bring the whole team together.'],
 ['nest','Nest',1,2,'East','Phone booth',false,false,false,'A compact retreat for solo calls.'],
 ['perch','Perch',2,2,'East','Focus room',true,false,true,'A quiet spot above the everyday.'],
 ['birch','Birch',4,2,'South','Meeting room',true,true,true,'Space to think through the details.'],
 ['sage','Sage',4,2,'South','Meeting room',true,true,true,'A calm setting for thoughtful conversations.'],
 ['juniper','Juniper',6,2,'West','Meeting room',true,true,true,'A shared space for fresh perspectives.'],
 ['oak','Oak',8,2,'West','Meeting room',true,true,true,'Settle in and work things out together.'],
 ['haven','Haven',2,2,'North','Focus room',true,false,true,'A peaceful place for your next call.'],
 ['summit','Summit',16,2,'North','Boardroom',true,true,true,'The big table for the bigger picture.'],
 ['echo','Echo',1,2,'North','Phone booth',false,false,false,'Close the door. Get into your flow.'],
].map(r=>({id:r[0],name:r[1],capacity:r[2],floor:r[3],zone:r[4],type:r[5],video:r[6],board:r[7],accessible:r[8],note:r[9]} as Room));
export const TZ='America/New_York';
export function dayOf(ms:number){return new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(ms);}
export function minuteOf(ms:number){const p=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(ms);return Number(p.find(x=>x.type==='hour')?.value)*60+Number(p.find(x=>x.type==='minute')?.value);}
export function atTime(date:string,minutes:number){const base=Date.parse(date+'T00:00:00Z')+minutes*60000;let result=base;for(let i=0;i<3;i++){const local=Date.parse(dayOf(result)+'T00:00:00Z')+minuteOf(result)*60000;result+=base-local;}return result;}
export function clock(minutes:number){const h=Math.floor(minutes/60);return `${h%12||12}:${String(minutes%60).padStart(2,'0')} ${h>=12?'PM':'AM'}`;}
export function dateLabel(date:string,short=false){return new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:short?'short':'long',month:'short',day:'numeric'});}
export function addDay(date:string,n:number){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export type Booking={id:string;room:string;name:string;title:string;start:number;end:number;people:number;checked:number;status:string;mine:boolean;invitees?:string[]};
export function active(b:Booking,now:number){return b.status==='active'&&(b.checked===1||b.start+600000>now);}
