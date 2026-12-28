import {ArrowUpRight, Sofa, Users, MapPin} from 'lucide-react';
import {ROOMS, type Room, type Booking} from './rooms';

// Wayfinding diagram. Coordinates are percentages of the drawing, independent of seat counts.
const footprints:Record<string,[number,number,number,number]> = {
  millennium:[1.4,2,15,19], brooklyn:[21,2,15,19], 'golden-gate':[37,2,15,19],
  tower:[53,2,15,19], rialto:[69,2,15,19],
  infinity:[22,60,11,16], liberty:[35,60,11,16], millau:[47,60,11,16],
  bixby:[59.5,69,12,17], 'akashi-kaikyo':[72.5,69,13,17], 'si-o-se-pol':[86.5,69,12,17]
};
function Landmarks(){
  return <svg viewBox="0 0 1000 640" aria-hidden="true" preserveAspectRatio="none">
    <path d="M12 4H988Q996 4 996 12V550Q996 560 986 560H580V626Q580 636 570 636H14Q4 636 4 626V14Q4 4 12 4Z" fill="#faf9f5" stroke="#bcb5a7" strokeWidth="4"/>
    <g fill="#edeae3" stroke="#dcd6cb" strokeWidth="2">
      <rect x="174" y="14" width="26" height="120" rx="6"/>
      <rect x="850" y="14" width="135" height="120" rx="6"/>
      {[15,150,285,420].map(x=><rect key={x} x={x} y="503" width="125" height="120" rx="6"/>)}
      {[190,264,338].map(y=>[30,172,314].map(x=>
        <g key={x+'-'+y} transform={'translate('+x+' '+y+')'}>
          {[0,28,56,84].map(dx=><g key={dx} transform={'translate('+dx+' 0)'}>
            <rect x="5" y="-10" width="17" height="51" rx="7" fill="#f4f1eb"/>
            <rect width="28" height="32" rx="2"/><path d="M0 16H28"/>
          </g>)}
        </g>))}
      <path d="M475 250V212Q475 190 497 190H563" fill="none" stroke="#ded8cc" strokeWidth="23" strokeLinecap="round"/>
      <rect x="508" y="219" width="58" height="26" rx="13"/>
      {[495,557].map(x=><circle key={x} cx={x} cy="291" r="20"/>)}
      <path d="M645 194H787V321" fill="none" stroke="#e2dcd1" strokeWidth="23"/>
      {[665,709,753].map(x=><circle key={x} cx={x} cy="231" r="13"/>)}
      <rect x="642" y="354" width="146" height="32" rx="5"/>
      {[175,244,313].map(y=><g key={y}><rect x="918" y={y} width="61" height="59" rx="3"/><path d={'M948 '+y+'v59'}/></g>)}
    </g>
    <g fill="#6d675c" fontSize="21" fontWeight="550" textAnchor="middle">
      <text x="227" y="267" stroke="#faf9f5" strokeWidth="18" paintOrder="stroke" strokeLinejoin="round">Desks</text>
      <text x="706" y="310">Café</text>
      <text x="884" y="409">Elevators</text>
      <text x="279" y="572">Offices</text>
    </g>
    <path d="M844 245v56m-14-42 14-14 14 14m21-14v56m-14-14 14 14 14-14" stroke="#8e897d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
}
type Props={
  selected:string; people:number; loading:boolean; validTime:boolean;
  fits:(r:Room)=>boolean; conflicts:(r:Room)=>Booking[]; choose:(id:string)=>void;
  clear:()=>void; filtered:boolean; time:string; unknown?:string;
};
export default function FloorPlan({selected,people,loading,validTime,fits,conflicts,choose,clear,filtered,time,unknown}:Props){
  const spaces=ROOMS.map((room,i)=>{
    const bookings=conflicts(room);
    const status=room.capacity<people?'Too small':!fits(room)?'Filtered':loading?'Checking':unknown?unknown:!validTime?'Outside hours':
      bookings.some(b=>b.mine)?'Yours':bookings.length?'Reserved':'Available';
    const [x,y,w,h]=footprints[room.id];
    const position={left:x+'%',top:y+'%',width:w+'%',height:h+'%'};
    const seats=room.capacity+(room.capacity===1?' seat':' seats');
    const props={
      'aria-pressed':selected===room.id,disabled:!fits(room)||loading,
      'data-state':status, onClick:()=>choose(room.id),
      title:[room.name,room.type,seats,status].join(' · ')
    };
    return {room,n:i+1,status,position,seats,props};
  });
  const current=spaces.find(s=>s.room.id===selected);
  return <section className="floor-plan" aria-label="Interactive floor plan">
    <div className="plan-heading"><h2>{time} ET</h2>
      {filtered&&<button onClick={clear}>Clear filters</button>}
    </div>
    <div className="plan-legend">
      <span>Available</span><span>Reserved</span>
      {spaces.some(s=>s.status==='Yours')&&<span className="mine-key">Yours</span>}
      {filtered&&<span className="excluded-key">Excluded</span>}
      <span>Selected</span>
    </div>
    {!validTime&&<p role="alert">Choose a time between 8 AM and 7 PM ET.</p>}
    <div className="plan-canvas">
      <Landmarks/>
      {spaces.map(({room,n,props,position})=>
        <button key={room.id} {...props} className="plan-space" style={position} aria-label={'Space '+n+', '+props.title}>
          <b>{n}</b><strong>{room.name.replace(/ Bridge$/,'')}</strong>
          <small>{room.layout==='lounge'?<Sofa size={13}/>:<Users size={12}/>}{room.capacity}</small>
        </button>)}
    </div>
    <div className="plan-caption"><span aria-live="polite"><MapPin size={14}/>{current?current.n+' · '+current.room.name+' · '+current.status:'No matching spaces'}</span><span>Not to scale</span></div>
    <div className="plan-key">
      {spaces.map(({room,n,props,seats,status})=>
        <button key={room.id} {...props} aria-label={n+' · '+props.title}>
          <b>{n}</b><span><strong>{room.name}</strong><small>{room.type} · {seats}{room.layout==='lounge'?' (est.)':''}</small></span>
          <em>{status}</em><ArrowUpRight size={15}/>
        </button>)}
    </div>
  </section>
}
