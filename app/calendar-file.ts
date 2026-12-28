import { roomById, type Booking } from './rooms';

export function calendarFile(b: Booking, demo: boolean): {name: string; text: string} {
  const iso=(v:number)=>new Date(v).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  const escape=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
  const room=roomById(b.room);
  const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hyphenate//Rooms//EN','BEGIN:VEVENT',
    `UID:${b.id}@hyphenate-rooms`,`DTSTAMP:${iso(Date.now())}`,`DTSTART:${iso(b.start)}`,`DTEND:${iso(b.end)}`,
    `SUMMARY:${demo?'[Demo] ':''}${escape(b.title)}`,`LOCATION:${escape(room.name)} - Floor ${room.floor}`,
    `TRANSP:${demo?'TRANSPARENT':'OPAQUE'}`,
    `DESCRIPTION:${demo?'Sample event only. No real reservation or invitation.':'Booked in Hyphenate Rooms. Check in within 10 minutes of the start. Changes to the booking do not update this event.'}`,
    'END:VEVENT','END:VCALENDAR'].join('\r\n');
  return {name:demo?'hyphenate-demo.ics':'hyphenate-room.ics',text};
}
