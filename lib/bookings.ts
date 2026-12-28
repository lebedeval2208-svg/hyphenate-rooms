import { randomUUID } from 'node:crypto';
import { ROOMS, atTime, dayOf, minuteOf } from '../app/rooms';
import { normalizeInvitees } from '../app/invitees';
import type { QueryDB } from './database';

type User = {userId: string; fullName?: string | null; email: string};
type Row = {id: string; room: string; owner: string; name: string; title: string; invitees: string[]; start: number | string; end: number | string; people: number; checked: number; status: string};
export class BookingError extends Error {
  constructor(message: string, public status = 400) {super(message);}
}
export function publicBooking(r: Row, userId: string) {
  const mine = r.owner === userId;
  return {id:r.id, room:r.room, name:mine?'You':r.name, title:mine?r.title:'Reserved', start:Number(r.start), end:Number(r.end), people:r.people, checked:r.checked, status:r.status, mine, ...(mine?{invitees:r.invitees}: {})};
}
export async function listBookings(db: QueryDB, userId: string, day: string, now: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0,10)!==day) throw new BookingError('Choose a valid date.');
  const {rows} = await db.query<Row>('SELECT * FROM bookings WHERE (start < $1 AND "end" > $2) OR (owner = $3 AND "end" > $4 AND status = \'active\') ORDER BY start', [atTime(day,1440),atTime(day,0),userId,now-86400000]);
  return {bookings: rows.map(r => publicBooking(r,userId)), now};
}

// The caller MUST hold the booking advisory lock for the entire transaction.
export async function mutateBooking(db: QueryDB, user: User, body: unknown, editing: boolean, now = Date.now()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BookingError('Invalid booking request.');
  const b = body as Record<string, unknown>;
  let previousInvitees: string[] = [];
  let current: Row | undefined;
  if (editing) {
    if (typeof b.id !== 'string') throw new BookingError('Choose a booking.');
    const existing = (await db.query<Row>('SELECT * FROM bookings WHERE id=$1 AND owner=$2', [b.id,user.userId])).rows[0];
    if (!existing) throw new BookingError('Booking not found.',404);
    const start = Number(existing.start), end = Number(existing.end);
    if (existing.status !== 'active' || end <= now || (!existing.checked && start+600000 <= now)) throw new BookingError('This booking has ended or was released.',409);
    previousInvitees = existing.invitees;
    current = existing;
    if (b.action === 'cancel') {
      await db.query("UPDATE bookings SET status='cancelled' WHERE id=$1",[b.id]);
      return {ok:true};
    }
    if (b.action === 'release') {
      if (start > now) throw new BookingError('This booking has not started yet. You can cancel it instead.');
      await db.query('UPDATE bookings SET "end"=$1, status=\'released\' WHERE id=$2',[Math.max(now,start+1),b.id]);
      return {ok:true};
    }
    if (b.action === 'checkin') {
      if (start > now+300000 || start <= now-600000) throw new BookingError('Check in from 5 minutes before until 10 minutes after the start.',409);
      await db.query('UPDATE bookings SET checked=1 WHERE id=$1',[b.id]);
      return {ok:true};
    }
    if (b.action !== 'edit') throw new BookingError('Unknown booking action.');
  }
  let invitees: string[];
  try {invitees=normalizeInvitees(b.invitees===undefined?previousInvitees:b.invitees);}
  catch(e) {throw new BookingError(e instanceof Error?e.message:'Check invitee email addresses.');}
  const title = typeof b.title==='string' ? b.title.trim().slice(0,80)||'Quick call' : 'Quick call';
  const start = b.start as number, end = b.end as number, people = b.people as number;
  const sameSlot = !!current && b.room===current.room && start===Number(current.start);
  if (current && sameSlot && end===Number(current.end) && people===current.people) {
    // Only details changed, so the reservation itself needs no new checks, even after it starts.
    await db.query('UPDATE bookings SET title=$1,invitees=$2 WHERE id=$3',[title,JSON.stringify(invitees),current.id]);
    return {ok:true,id:current.id,checked:current.checked,invitees};
  }
  const room = ROOMS.find(r=>r.id===b.room);
  if (!room || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || !Number.isSafeInteger(people) || people<1 || people>room.capacity || start<now-120000 || start>now+30*86400000 || end-start<900000 || end-start>7200000 || (start%900000!==0 && Math.abs(start-now)>120000) || (end-start)%900000!==0 || dayOf(start)!==dayOf(end-1) || minuteOf(start)<480 || minuteOf(end)>1140 || minuteOf(end)===0) {
    throw new BookingError('Choose a 15–120 minute slot between 8 AM and 7 PM, within the next 30 days, with enough seats.');
  }
  const id = editing ? b.id as string : randomUUID();
  const conflict = await db.query('SELECT id FROM bookings WHERE id <> $1 AND (room=$2 OR owner=$3) AND status=\'active\' AND (checked=1 OR start+600000>$4) AND start<$5 AND "end">$6 LIMIT 1',[id,room.id,user.userId,now,end,start]);
  if (conflict.rows.length) throw new BookingError('That time just became unavailable, or overlaps another of your bookings. Choose another time.',409);
  const checked = start<=now+60000||(sameSlot&&current?.checked)?1:0;
  if (editing) {
    await db.query('UPDATE bookings SET room=$1,title=$2,invitees=$3,start=$4,"end"=$5,people=$6,checked=$7 WHERE id=$8',[room.id,title,JSON.stringify(invitees),start,end,people,checked,id]);
  } else {
    await db.query('INSERT INTO bookings(id,room,owner,name,title,invitees,start,"end",people,checked,status,created) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,\'active\',$11)',[id,room.id,user.userId,user.fullName||user.email.split('@')[0],title,JSON.stringify(invitees),start,end,people,checked,now]);
  }
  return {ok:true,id,checked,invitees};
}
