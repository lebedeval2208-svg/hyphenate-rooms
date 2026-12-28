import { Booking, Room, active, addDay, atTime, minuteOf, dayOf } from './rooms';
/** The first bookable slot. A start of -1 means "now". */
export function defaultSlot(now:number):{date:string;start:number} {
  const today=dayOf(now),minute=minuteOf(now),next=Math.ceil((minute+1)/15)*15;
  return next>1110?{date:addDay(today,1),start:540}:{date:today,start:minute<480?480:-1};
}
export function nextAvailable(room:Room,bookings:Booking[],day:string,earliest:number,duration:number,now:number,excludeId:string|null=null) {
  const first=Math.max(480,Math.ceil(Math.max(earliest,day===dayOf(now)?minuteOf(now):0)/15)*15);
  for(let minute=first;minute+duration<=1140;minute+=15){
    const start=atTime(day,minute),end=start+duration*60000;
    if(start<now-60000)continue;
    if(!bookings.some(b=>b.id!==excludeId&&active(b,now)&&(b.room===room.id||b.mine)&&b.start<end&&b.end>start))return minute;
  }
  return null;
}
