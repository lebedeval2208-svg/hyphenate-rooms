import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import RoomsApp from '../app/rooms-app';
import { roomById } from '../app/rooms';
import { googleCalendarUrl } from '../app/invitees';

const render=(props:Parameters<typeof RoomsApp>[0])=>renderToStaticMarkup(createElement(RoomsApp,props));
test('the real app never shows demo wording', () => {
  for (const user of [null,{id:'1',name:'Alex Example'}]) assert.doesNotMatch(render({user}).replace(/<[^>]+>/g,' '),/demo|sample/i);
});
test('the demo stays clearly labelled', () => {
  assert.match(render({user:null,demo:true}),/No real bookings or emails/);
});
test('signed-out visitors are asked to sign in', () => {
  const html=render({user:null});
  assert.match(html,/href="\/signin"/);
  assert.match(html,/Sign in to book/);
  assert.doesNotMatch(render({user:{id:'1',name:'Alex Example'}}),/href="\/signin"/);
});
test('retired room ids fall back instead of failing', () => {
  assert.equal(roomById('fern').name,'fern');
  assert.equal(roomById('brooklyn').name,'Brooklyn Bridge');
  assert.match(googleCalendarUrl({id:'x',room:'fern',name:'You',people:1,checked:0,status:'active',mine:true,title:'T',start:0,end:900000}),/fern/);
});
