import test from 'node:test';
import assert from 'node:assert/strict';
import { atTime, dayOf, minuteOf } from '../app/rooms';
import { normalizeInvitees, parseInvitees, googleCalendarUrl } from '../app/invitees';
import { defaultSlot } from '../app/availability';
import { allowedAccount } from '../lib/access';

test('New York stays at 9 AM through winter, summer, and DST changes', () => {
  for (const [day,utc] of [['2026-11-02',14],['2026-07-01',13],['2026-03-08',13],['2026-11-01',14]] as const) {
    const time=atTime(day,540);
    assert.equal(new Date(time).getUTCHours(),utc);
    assert.equal(minuteOf(time),540);
    assert.equal(dayOf(time),day);
  }
});
test('invitees normalize, deduplicate and reject invalid or oversized lists', () => {
  assert.deepEqual(parseInvitees(' Alice@EXAMPLE.com, bob@example.com; alice@example.com '),['alice@example.com','bob@example.com']);
  for(const emails of [['bad'],['a@example.com\r\nBcc: x@example.com'],Array.from({length:51},(_,i)=>'a'+i+'@example.com')])assert.throws(()=>normalizeInvitees(emails));
});
test('calendar handoff contains guests and correct absolute times', () => {
  const url=new URL(googleCalendarUrl({id:'test',room:'akashi-kaikyo',name:'You',people:2,checked:0,status:'active',mine:true,title:'Review & discuss',start:atTime('2026-11-02',540),end:atTime('2026-11-02',570),invitees:['alice@example.com']}));
  assert.equal(url.searchParams.get('dates'),'20261102T140000Z/20261102T143000Z');
  assert.equal(url.searchParams.get('ctz'),'America/New_York');
  assert.equal(url.searchParams.get('add'),'alice@example.com');
  assert.equal(url.searchParams.get('crm'),'BUSY');
});
test('access fails closed and uses the verified Workspace claim', () => {
  const oldEmails=process.env.ALLOWED_EMAILS,oldDomains=process.env.ALLOWED_GOOGLE_DOMAINS;
  try {
    process.env.ALLOWED_EMAILS='';process.env.ALLOWED_GOOGLE_DOMAINS='';
    assert.equal(allowedAccount('a@example.com','example.com',true),false);
    process.env.ALLOWED_GOOGLE_DOMAINS='example.com';
    assert.equal(allowedAccount('a@example.com',undefined,true),false);
    assert.equal(allowedAccount('a@example.com','example.com',false),false);
    assert.equal(allowedAccount('a@example.com','example.com',true),true);
    process.env.ALLOWED_EMAILS='tester@gmail.com';
    assert.equal(allowedAccount('tester@gmail.com',undefined,true),true);
  } finally {
    if(oldEmails===undefined)delete process.env.ALLOWED_EMAILS;else process.env.ALLOWED_EMAILS=oldEmails;
    if(oldDomains===undefined)delete process.env.ALLOWED_GOOGLE_DOMAINS;else process.env.ALLOWED_GOOGLE_DOMAINS=oldDomains;
  }
});
test('the default time is always bookable', () => {
  const at=(m:number)=>defaultSlot(atTime('2026-11-02',m));
  assert.deepEqual(at(470),{date:'2026-11-02',start:480});
  assert.deepEqual(at(607),{date:'2026-11-02',start:-1});
  assert.deepEqual(at(1109),{date:'2026-11-02',start:-1});
  assert.deepEqual(at(1115),{date:'2026-11-03',start:540});
  assert.deepEqual(at(1400),{date:'2026-11-03',start:540});
});
