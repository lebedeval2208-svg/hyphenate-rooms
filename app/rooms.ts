type Layout = 'long' | 'round' | 'single' | 'duo' | 'lounge';
type Space = {
  id:string; name:string; capacity:number; zone:string; layout:Layout;
  bridge:{location:string; description:string; source:string};
};
export type Room = Space & {floor:number; type:string; isPod:boolean};
export const FLOOR = 9;
const spaceTypes = {long:'Conference room',round:'Meeting room',single:'Phone booth',duo:'Meeting pod',lounge:'Lounge'};
// Suggested names in plan order. Pod and lounge seating estimates are provisional.
const inventory:Space[] = [
  {
    "id": "brooklyn",
    "name": "Brooklyn Bridge",
    "layout": "long",
    "capacity": 10,
    "zone": "Window row 1",
    "bridge": {
      "location": "New York, USA",
      "description": "Stone towers and steel cables connect Manhattan and Brooklyn.",
      "source": "https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml"
    }
  },
  {
    "id": "golden-gate",
    "name": "Golden Gate Bridge",
    "layout": "long",
    "capacity": 10,
    "zone": "Window row 2",
    "bridge": {
      "location": "San Francisco, USA",
      "description": "An orange suspension bridge spanning the Golden Gate Strait.",
      "source": "https://www.goldengate.org/bridge/history-research/statistics-data/faqs/"
    }
  },
  {
    "id": "tower",
    "name": "Tower Bridge",
    "layout": "long",
    "capacity": 10,
    "zone": "Window row 3",
    "bridge": {
      "location": "London, UK",
      "description": "A Thames crossing that lifts to let ships through.",
      "source": "https://www.towerbridge.org.uk/stories/why-does-tower-bridge-open"
    }
  },
  {
    "id": "rialto",
    "name": "Rialto Bridge",
    "layout": "long",
    "capacity": 10,
    "zone": "Window row 4",
    "bridge": {
      "location": "Venice, Italy",
      "description": "A stone arch crossing the Grand Canal at Rialto.",
      "source": "https://www.veneziaunica.it/en/things-to-do-in-venice/monuments-and-theatres/rialto-bridge"
    }
  },
  {
    "id": "akashi-kaikyo",
    "name": "Akashi-Kaikyo Bridge",
    "layout": "round",
    "capacity": 6,
    "zone": "Round table 1",
    "bridge": {
      "location": "Kobe–Awaji, Japan",
      "description": "A sweeping suspension bridge connecting Kobe and Awaji Island.",
      "source": "https://www.japan.travel/en/spot/1049/"
    }
  },
  {
    "id": "si-o-se-pol",
    "name": "Si-o-se Pol Bridge",
    "layout": "round",
    "capacity": 6,
    "zone": "Round table 2",
    "bridge": {
      "location": "Isfahan, Iran",
      "description": "Thirty-three arches carry a historic crossing over the Zayanderud.",
      "source": "https://visitiran.ir/en/attraction/si-o-se-pol"
    }
  },
  {
    "id": "infinity",
    "name": "Infinity Bridge",
    "layout": "single",
    "capacity": 1,
    "zone": "Solo booth A",
    "bridge": {
      "location": "Stockton-on-Tees, UK",
      "description": "Two asymmetric arches carry a footbridge over the River Tees.",
      "source": "https://expedition.uk.com/project/infinity-bridge/"
    }
  },
  {
    "id": "liberty",
    "name": "Liberty Bridge",
    "layout": "duo",
    "capacity": 2,
    "zone": "Shared pod",
    "bridge": {
      "location": "Budapest, Hungary",
      "description": "A green iron bridge joining Buda and Pest across the Danube.",
      "source": "https://www.budapestinfo.hu/en/bridges-of-budapest-iconic-crossings-in-the-heart-of-the-city"
    }
  },
  {
    "id": "millau",
    "name": "Millau Bridge",
    "layout": "single",
    "capacity": 1,
    "zone": "Solo booth B",
    "bridge": {
      "location": "Millau, France",
      "description": "The Millau Viaduct carries a slender roadway above the Tarn valley.",
      "source": "https://www.explore-millau.com/en/the-must-haves/millau-viaduct/"
    }
  },
  {
    "id": "millennium",
    "name": "Millennium Bridge",
    "layout": "lounge",
    "capacity": 4,
    "zone": "Corner near Brooklyn",
    "bridge": {
      "location": "London, UK",
      "description": "A pedestrian link between St Paul’s Cathedral and Tate Modern.",
      "source": "https://www.citybridgefoundation.org.uk/what-we-do/bridges"
    }
  },
  {
    "id": "bixby",
    "name": "Bixby Bridge",
    "layout": "lounge",
    "capacity": 4,
    "zone": "Beside Akashi-Kaikyo",
    "bridge": {
      "location": "Big Sur, USA",
      "description": "A single concrete arch spans a canyon on the California coast.",
      "source": "https://www.visitcalifornia.com/experience/bixby-bridge/"
    }
  }
];
export const ROOMS:Room[] = inventory.map(r=>({...r,floor:FLOOR,type:spaceTypes[r.layout],isPod:r.layout==='single'||r.layout==='duo'}));
// Bookings can outlive a room's place in the list above.
export function roomById(id:string):Room{return ROOMS.find(r=>r.id===id)??{...ROOMS[0],id,name:id,zone:'Room no longer listed'};}
export const MAX_SEATS = Math.max(...ROOMS.map(r=>r.capacity));
export const DEFAULT_ROOM = ROOMS.find(r=>r.layout==='single') ?? ROOMS[0];
export const TZ='America/New_York';
export function dayOf(ms:number){return new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(ms);}
export function minuteOf(ms:number){const p=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(ms);return Number(p.find(x=>x.type==='hour')?.value)*60+Number(p.find(x=>x.type==='minute')?.value);}
export function atTime(date:string,minutes:number){const base=Date.parse(date+'T00:00:00Z')+minutes*60000;let result=base;for(let i=0;i<3;i++){const local=Date.parse(dayOf(result)+'T00:00:00Z')+minuteOf(result)*60000;result+=base-local;}return result;}
export function clock(minutes:number){const h=Math.floor(minutes/60);return `${h%12||12}:${String(minutes%60).padStart(2,'0')} ${h>=12?'PM':'AM'}`;}
export function dateLabel(date:string,short=false){return new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:short?'short':'long',month:'short',day:'numeric'});}
export function addDay(date:string,n:number){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export type Booking={id:string;room:string;name:string;title:string;start:number;end:number;people:number;checked:number;status:string;mine:boolean;invitees?:string[]};
export function active(b:Booking,now:number){return b.status==='active'&&(b.checked===1||b.start+600000>now);}
