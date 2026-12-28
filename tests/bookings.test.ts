import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, mkdtemp } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import EmbeddedPostgres from 'embedded-postgres';
import { withDatabase } from '../lib/database';
import { mutateBooking, listBookings, BookingError } from '../lib/bookings';
import { atTime } from '../app/rooms';

test('real PostgreSQL booking lifecycle and concurrent requests', async () => {
  await mkdir('work',{recursive:true});
  const databaseDir=await mkdtemp(process.cwd()+'/work/pg-test-');
  const port=await new Promise<number>(resolve=>{
    const server=createServer();server.listen(0,'127.0.0.1',()=>{
      const port=(server.address() as {port:number}).port;server.close(()=>resolve(port));
    });
  });
  const password=randomBytes(20).toString('hex');
  const pg=new EmbeddedPostgres({databaseDir,user:'rooms_test',password,port,persistent:false,postgresFlags:['-h','127.0.0.1'],onLog:()=>{},onError:()=>{}});
  const previous=process.env.DATABASE_URL;
  const now=atTime('2026-11-02',480),start=atTime('2026-11-02',600);
  const users=[{userId:'alice',email:'alice@example.com'},{userId:'bob',email:'bob@example.com'}];
  const slot={room:'akashi-kaikyo',start,end:start+1800000,people:2,title:'Private review',invitees:['Guest@EXAMPLE.com']};
  const write=(user:typeof users[number],body:unknown,editing=false,time=now)=>withDatabase(db=>mutateBooking(db,user,body,editing,time),true);
  let started=false;
  try {
    await pg.initialise();await pg.start();started=true;
    process.env.DATABASE_URL='postgresql://rooms_test:'+password+'@127.0.0.1:'+port+'/postgres';
    await withDatabase(db=>db.query(awaitSchema));
    const results=await Promise.allSettled(users.map(u=>write(u,slot)));
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1,'only one concurrent booking may succeed');
    const rejected=results.find(r=>r.status==='rejected') as PromiseRejectedResult;
    assert.equal(rejected.reason.status,409);
    const winner=results.findIndex(r=>r.status==='fulfilled'),user=users[winner],other=users[1-winner];
    const saved=(results[winner] as PromiseFulfilledResult<{id?:string;invitees?:string[]}>).value;
    const id=saved.id!;
    assert.deepEqual(saved.invitees,['guest@example.com']);
    await assert.rejects(write(user,{...slot,room:'si-o-se-pol'}),e=>e instanceof BookingError&&e.status===409);
    const otherView=await withDatabase(db=>listBookings(db,other.userId,'2026-11-02',now));
    assert.equal(otherView.bookings[0].title,'Reserved');
    assert.equal('invitees' in otherView.bookings[0],false);
    await assert.rejects(write(other,{id,action:'cancel'},true),e=>e instanceof BookingError&&e.status===404);
    await assert.rejects(write(user,{id,action:'checkin'},true),e=>e instanceof BookingError&&e.status===409);
    await assert.rejects(write(other,{...slot,room:'infinity',people:2}),e=>e instanceof BookingError&&e.status===400);
    await assert.rejects(write(other,{...slot,room:'si-o-se-pol',invitees:['bad']}),e=>e instanceof BookingError&&e.status===400);
    const next={...slot,start:slot.end,end:slot.end+1800000};
    const adjacent=await write(other,next);
    await assert.rejects(write(user,{...next,id,action:'edit'},true),e=>e instanceof BookingError&&e.status===409);
    const edit={...slot,id,action:'edit',title:'Updated'};
    delete (edit as {invitees?:string[]}).invitees;
    await write(user,edit,true);
    let own=await withDatabase(db=>listBookings(db,user.userId,'2026-11-02',now));
    assert.deepEqual(own.bookings.find(b=>b.id===id)?.invitees,['guest@example.com']);
    await write(user,{...edit,invitees:[]},true);
    own=await withDatabase(db=>listBookings(db,user.userId,'2026-11-02',now));
    assert.deepEqual(own.bookings.find(b=>b.id===id)?.invitees,[]);
    await write(user,{id,action:'checkin'},true,start-300000);
    await write(user,{id,action:'release'},true,start+60000);
    await write(other,{id:adjacent.id,action:'cancel'},true);
    const nowSlot={...slot,start:start+900000,end:start+1800000};
    const immediate=await write(other,nowSlot,false,start+900000);
    assert.equal(immediate.checked,1);
    await write(other,{id:immediate.id,action:'cancel'},true,start+900000);
    // Unchecked no-show no longer blocks a later reservation.
    const missed=await write(user,slot);
    const replacement=await write(other,nowSlot,false,start+900000);
    assert.ok(replacement.id);
    await assert.rejects(write(user,{id:missed.id,action:'checkin'},true,start+900000),e=>e instanceof BookingError&&e.status===409);
    // A started booking can still change its guests, but not its time.
    const running={...nowSlot,id:replacement.id,action:'edit',title:'Renamed',invitees:['new@example.com']};
    const renamed=await write(other,running,true,nowSlot.start+300000);
    assert.equal(renamed.checked,1);
    assert.deepEqual(renamed.invitees,['new@example.com']);
    await assert.rejects(write(other,{...running,end:running.end+900000},true,nowSlot.start+300000),e=>e instanceof BookingError&&e.status===400);
    await assert.rejects(write(user,running,true,nowSlot.start+300000),e=>e instanceof BookingError&&e.status===404);
    // Editing details after an early check-in keeps the check-in.
    const later={...slot,room:'tower',start:start+7200000,end:start+9000000};
    const early=await write(user,later);
    await write(user,{id:early.id,action:'checkin'},true,later.start-240000);
    assert.equal((await write(user,{...later,id:early.id,action:'edit',title:'New title',people:3},true,later.start-240000)).checked,1);
    // A slow request for "now" is accepted; an older start is not.
    const tick=start+14400000+420000;
    await assert.rejects(write(user,{...slot,room:'rialto',start:tick,end:tick+900000},false,tick+130000),e=>e instanceof BookingError&&e.status===400);
    assert.equal((await write(user,{...slot,room:'rialto',start:tick,end:tick+900000},false,tick+90000)).checked,1);
  } finally {
    if(started)await pg.stop();
    if(previous===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=previous;
  }
});
const awaitSchema=await readFile(new URL('../db/001-bookings.sql',import.meta.url),'utf8');
