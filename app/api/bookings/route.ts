import { getUser } from '@/auth';
import { dayOf } from '@/app/rooms';
import { withDatabase } from '@/lib/database';
import { BookingError, listBookings, mutateBooking } from '@/lib/bookings';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const json = (data: unknown, status = 200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}});

async function handle(req: Request, writing = false, editing = false) {
  try {
    const user = await getUser();
    if (!user) return json({error:'Sign in with your work Google account to see and book rooms.'},401);
    const url = new URL(req.url);
    if (writing && req.headers.get('origin') !== url.origin) return json({error:'Please book from this app.'},403);
    if (!process.env.DATABASE_URL) return json({error:'Room booking is being set up. Please contact your workspace administrator.'},503);
    if (!writing) return json(await withDatabase(db=>listBookings(db,user.userId,url.searchParams.get('day')||dayOf(Date.now()),Date.now())));
    if (Number(req.headers.get('content-length')) > 16384) return json({error:'Booking request is too large.'},413);
    const text = await req.text();
    if (text.length > 16384) return json({error:'Booking request is too large.'},413);
    let body: unknown;
    try {body=JSON.parse(text);} catch {return json({error:'Invalid booking request.'},400);}
    return json(await withDatabase(db=>mutateBooking(db,user,body,editing),true),editing?200:201);
  } catch(e) {
    if (e instanceof BookingError) return json({error:e.message},e.status);
    console.error('Booking request failed',e instanceof Error?e.name:'UnknownError');
    return json({error:'We couldn’t reach room booking. Please try again in a moment.'},503);
  }
}
export const GET = (req:Request) => handle(req);
export const POST = (req:Request) => handle(req,true);
export const PATCH = (req:Request) => handle(req,true,true);
