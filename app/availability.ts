import { Booking, Room, active, atTime, minuteOf, dayOf } from './rooms';
export function nextAvailable(room:Room,bookings:Booking[],day:string,earliest:number,duration:number,now:number,excludeId:string|null=null) {
  const first=Math.max(480,Math.ceil(Math.max(earliest,day===dayOf(now)?minuteOf(now):0)/15)*15);
  for(let minute=first;minute+duration<=1140;minute+=15){
    const start=atTime(day,minute),end=start+duration*60000;
    if(start<now-60000)continue;
    if(!bookings.some(b=>b.id!==excludeId&&active(b,now)&&(b.room===room.id||b.mine)&&b.start<end&&b.end>start))return minute;
  }
  return null;
}
