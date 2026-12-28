import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import ts from 'typescript';
const dir=new URL('../.sites-runtime/demo-tests/',import.meta.url);mkdirSync(dir,{recursive:true});
for(const name of ['rooms','invitees','availability','demo-bookings']){
  const source=readFileSync(new URL(`../app/${name}.ts`,import.meta.url),'utf8');
  const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText.replace(/from '(\.\/[^']+)'/g,"from '$1.mjs'");
  writeFileSync(new URL(name+'.mjs',dir),code);
}
const {demoTime,demoSchedule,changeDemoBooking,readDemoChanges,saveDemoChanges}=await import(new URL('demo-bookings.mjs',dir));
const {ROOMS,dayOf,minuteOf,atTime,active}=await import(new URL('rooms.mjs',dir));
const {nextAvailable}=await import(new URL('availability.mjs',dir));
const now=demoTime(Date.parse('2026-11-07T19:00:00Z')),day=dayOf(now),schedule=demoSchedule(day,day),infinity=ROOMS.find(r=>r.id==='infinity');
assert.equal(day,'2026-11-09');assert.equal(minuteOf(now),615);
assert.equal(new Date(now).toISOString(),'2026-11-09T15:15:00.000Z');
assert.equal(new Date(demoTime(Date.parse('2026-07-06T19:00:00Z'))).toISOString(),'2026-07-06T14:15:00.000Z');
assert.equal(nextAvailable(infinity,schedule,day,615,30,now),615);
assert.equal(nextAvailable(infinity,schedule,day,690,30,now),735);
const body={room:'infinity',start:now,end:now+1800000,people:1,title:'Design review',invitees:['Alex@EXAMPLE.com','sam@example.com']};
// Exercise the seat limit at each table size, including the two-person pod.
for (const r of ROOMS) {
  const request={...body,room:r.id,people:r.capacity};
  assert.equal(changeDemoBooking([],request,false,now).people,r.capacity);
  assert.throws(()=>changeDemoBooking([],{...request,people:r.capacity+1},false,now),/enough seats/);
}
assert(schedule.every(b=>ROOMS.some(r=>r.id===b.room&&r.capacity>=b.people)));
assert.equal(nextAvailable(ROOMS.find(r=>r.id==='liberty'),schedule,day,615,30,now),615);
const booked=changeDemoBooking(schedule,body,false,now);
assert.equal(booked.checked,1);assert.deepEqual(booked.invitees,['alex@example.com','sam@example.com']);
const saved=demoSchedule(day,day,[booked]);
assert.throws(()=>changeDemoBooking(saved,body,false,now),/overlaps/);
assert.throws(()=>changeDemoBooking(saved,{...body,room:'liberty'},false,now),/overlaps/);
assert.throws(()=>changeDemoBooking(schedule,{...body,people:2},false,now),/enough seats/);
assert.throws(()=>changeDemoBooking(schedule,{...body,invitees:['invalid']},false,now));
const released=changeDemoBooking(saved,{id:booked.id,action:'release'},true,now);
assert.equal(active(released,now),false);
assert.equal(nextAvailable(infinity,demoSchedule(day,day,[released]),day,615,30,now),615);
const own=schedule.find(b=>b.mine);
const edited=changeDemoBooking(schedule,{...own,action:'edit',start:atTime(day,930),end:atTime(day,960)},true,now);
assert.equal(edited.id,own.id);assert.equal(minuteOf(edited.start),930);
assert.equal(demoSchedule(day,day,[edited]).filter(b=>b.id===own.id).length,1);
assert.throws(()=>changeDemoBooking(schedule,{id:own.id,action:'checkin'},true,now),/Check in/);
const checked=changeDemoBooking(schedule,{id:own.id,action:'checkin'},true,own.start-300000);
assert.equal(checked.checked,1);
const cancelled=changeDemoBooking(schedule,{id:own.id,action:'cancel'},true,now);
assert.equal(active(cancelled,now),false);
assert.throws(()=>changeDemoBooking(schedule,{id:schedule[0].id,action:'cancel'},true,now),/not found/);
const memory=new Map();globalThis.sessionStorage={getItem:key=>memory.get(key),setItem:(key,value)=>memory.set(key,value)};
saveDemoChanges(day,[booked,cancelled]);assert.deepEqual(readDemoChanges(day),[booked,cancelled]);assert.deepEqual(readDemoChanges('2026-11-10'),[]);
globalThis.sessionStorage={getItem:()=>{throw Error('Storage disabled');},setItem:()=>{throw Error('Storage disabled');}};
saveDemoChanges(day,[booked]);assert.deepEqual(readDemoChanges(day),[]);
console.log('PASS: demo booking, ownership, room/personal conflicts, invitee validation, edit/cancel/release/check-in, next availability, storage failure, and New York summer/winter time. No external service called.');
