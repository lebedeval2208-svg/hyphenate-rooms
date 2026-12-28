import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarFile } from '../app/calendar-file';
import { atTime, type Booking } from '../app/rooms';

const booking: Booking = {id:'b1',room:'brooklyn',name:'You',people:2,checked:0,status:'active',mine:true,title:'Plan; review, ship\nnow',start:atTime('2026-11-02',540),end:atTime('2026-11-02',570)};
test('real calendar file describes a real reservation', () => {
  const {name,text}=calendarFile(booking,false);
  assert.equal(name,'hyphenate-room.ics');
  assert.doesNotMatch(text,/demo|sample/i);
  assert.ok(text.includes('SUMMARY:Plan\\; review\\, ship\\nnow\r\n'));
  assert.ok(text.includes('TRANSP:OPAQUE'));
  assert.ok(text.includes('DTSTART:20261102T140000Z'));
  assert.ok(text.includes('LOCATION:Brooklyn Bridge - Floor 9'));
});
test('demo calendar file is clearly marked and does not block time', () => {
  const {name,text}=calendarFile(booking,true);
  assert.equal(name,'hyphenate-demo.ics');
  assert.ok(text.includes('SUMMARY:[Demo] '));
  assert.ok(text.includes('TRANSP:TRANSPARENT'));
});
test('a booking for a retired room still exports', () => {
  assert.ok(calendarFile({...booking,room:'fern'},false).text.includes('LOCATION:fern - Floor 9'));
});
