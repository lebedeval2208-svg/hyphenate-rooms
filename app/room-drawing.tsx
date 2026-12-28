import type {Room} from './rooms';

function Seat({x,y,angle=0}:{x:number;y:number;angle?:number}){
  return <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <rect x="-9" y="-8" width="18" height="16" rx="4" fill="#fffdf9" stroke="#857b6e"/>
    <path d="M-9 -2V-6Q-9 -9 -5 -9H5Q9 -9 9 -6V-2" fill="none" stroke="#857b6e" strokeWidth="2"/>
  </g>;
}
export default function RoomDrawing({room,large=false}:{room:Room;large?:boolean}){
  const {layout,capacity}=room;
  const grid='grid-'+room.id+(large?'-detail':'');
  const width={long:204,round:158,single:89,duo:148,lounge:176}[layout];
  const left=140-width/2,right=140+width/2;
  return <div className={'room-drawing '+(large?'large':'')}>
    <span className="drawing-label">{room.type}</span>
    <svg viewBox="0 0 280 160" aria-label={room.name+', '+capacity+(capacity===1?' seat':' seats')} role="img">
      <defs><pattern id={grid} width="13" height="13" patternUnits="userSpaceOnUse"><path d="M13 0H0V13" fill="none" stroke="#d7cfc1" strokeWidth=".6"/></pattern></defs>
      <rect width="280" height="160" fill={'url(#'+grid+')'}/>
      <g transform="translate(0 5)" strokeLinejoin="round">
        <path d={`M${right-10} 136H${right}V24H${left}V136H${right-40}`} fill="#fdfbf6" stroke="#867b6a" strokeWidth="2.3"/>
        {layout!=='lounge'&&<path d={`M${right-40} 136v-30a30 30 0 0 1 30 30`} stroke="#c3b7a4" fill="none"/>}
        {layout==='lounge'?<>
          <g stroke="#777e69" fill="#c7ceb9">
            <rect x="65" y="36" width="42" height="88" rx="7"/>
            <rect x="74" y="44" width="33" height="36" rx="4"/>
            <rect x="74" y="80" width="33" height="36" rx="4"/>
          </g>
          <circle cx="140" cy="80" r="19" fill="#d7bc98" stroke="#a78966"/>
          {[55,105].map(y=><g key={y} transform={'translate(193 '+y+')'} stroke="#9f783c" fill="#e9bf78">
            <rect x="-19" y="-19" width="38" height="38" rx="9"/>
            <rect x="-19" y="-12" width="30" height="24" rx="5" fill="#f1d29c"/>
          </g>)}
        </>:layout==='long'?<>
          <rect x="79" y="56" width="122" height="48" rx="4" fill="#d7bc98" stroke="#a78966"/>
          {Array.from({length:4},(_,i)=><g key={i}><Seat x={95+i*30} y={44}/><Seat x={95+i*30} y={116} angle={180}/></g>)}
          <Seat x={66} y={80} angle={-90}/><Seat x={214} y={80} angle={90}/>
        </>:layout==='round'?<>
          <circle cx="140" cy="80" r="30" fill="#a77c5e" stroke="#865e45"/>
          {Array.from({length:6},(_,i)=><g key={i} transform={'rotate('+60*i+' 140 80)'}><Seat x={140} y={38}/></g>)}
        </>:layout==='single'?<>
          <rect x="105" y="35" width="70" height="26" rx="4" fill="#d7bc98" stroke="#a78966"/>
          <Seat x={140} y={80} angle={180}/>
        </>:<>
          <rect x="118" y="53" width="44" height="54" rx="5" fill="#d7bc98" stroke="#a78966"/>
          {[74,176].map(x=><g key={x}><rect x={x} y="37" width="30" height="72" rx="6" fill="#c2c8b4" stroke="#808975"/><rect x={x===74?74:199} y="37" width="7" height="72" rx="3" fill="#929f82"/></g>)}
        </>}
      </g>
    </svg>
  </div>;
}
