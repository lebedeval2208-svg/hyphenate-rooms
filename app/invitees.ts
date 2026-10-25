import { TZ, ROOMS } from './rooms';
import type { Booking } from './rooms';
export const MAX_INVITEES=50;
export function normalizeInvitees(value:unknown):string[]{
 if(!Array.isArray(value)||value.length>MAX_INVITEES)throw new Error(`Add up to ${MAX_INVITEES} email addresses.`);
 const emails:string[]=[];
 for(const item of value){
  if(typeof item!=='string')throw new Error('Enter a valid email address for each invitee.');
  const email=item.trim().toLowerCase();
  if(email.length>254||! /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(email)||email.startsWith('.')||email.includes('..')||email.split('@')[0].endsWith('.'))throw new Error(`Check this email address: ${email.slice(0,80)||'(empty)'}`);
  if(!emails.includes(email))emails.push(email);
 }
 return emails;
}
export function parseInvitees(text:string):string[]{return normalizeInvitees(text.split(/[\s,;]+/).filter(Boolean));}
export function googleCalendarUrl(b:Booking):string{
 const room=ROOMS.find(r=>r.id===b.room);if(!room)throw new Error('Room not found.');
 const iso=(v:number)=>new Date(v).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const query=new URLSearchParams({action:'TEMPLATE',text:b.title,dates:`${iso(b.start)}/${iso(b.end)}`,ctz:TZ,stz:TZ,etz:TZ,location:`${room.name} · Floor ${room.floor}, ${room.zone} wing · Hyphenate, New York`,details:`Room reservation: ${b.id}\nThe room is booked in Hyphenate Rooms. The organizer should check in there within 10 minutes of the start.\nIf plans change, update both this event and the room reservation.`,add:normalizeInvitees(b.invitees||[]).join(','),crm:'BUSY'});
 return 'https://calendar.google.com/calendar/r/eventedit?'+query.toString();
}

export function googleCalendarSignInUrl(b:Booking):string{const target=googleCalendarUrl(b);return 'https://accounts.google.com/ServiceLogin?'+new URLSearchParams({service:'cl',continue:target,followup:target}).toString();}
