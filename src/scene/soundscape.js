import { navigation } from './interactions.js';
import { minarets } from './minarets.js';
import { localSound } from './localAudio.js';
import { flightAndWeather } from './flightAudio.js';
import { motion } from './motionAudio.js';
import { danger } from './danger.js';
import { driving } from './drivingAudio.js';
import { murmur, transport } from './transportAudio.js';
import { hub } from '../core/hub.js';
import { nearest } from '../core/network.js';
import { streetKinds } from '../vehicle/kinds.js';
import { spatial } from './acoustics.js';

// Low wash, diffuse middle, and two occasional details. Noise comes from
// the engine buffer at independent offsets, with long, irregular swells.
const SITES = {
  lapalma: [115,.034,680,.012,'bench','keys'],
  mercado: [248,.084,795,.062,'dishes','cart'],
  hospital: [156,.047,1370,.017,'monitor','cart'],
  comisaria: [205,.056,830,.027,'radio','keys'],
  maritima: [147,.092,590,.047,'cart','keys'],
  galeria: [225,.072,1030,.042,'scanner','dishes'],
  gibraltar: [117,.092,1570,.025,'jet','cart'],
  ayuntamiento: [186,.045,710,.022,'stamp','keys'],
  gunshop: [125,.045,1130,.018,'bolt','bench'],
  casa: [120,.036,510,.015,'bench','keys'],
  puerto: [106,.14,730,.046,'bolt','cart'],
  playa: [265,.13,1570,.095,'surf','surf'],
  campo: [185,.052,2050,.019,'bird','leaves'],
  calle: [165,.12,850,.039,'brake','cart'],
  plaza: [221,.08,680,.037,'bird','dishes'],
  barrio: [188,.071,575,.028,'bench','bird'],
  tunel: [94,.17,485,.052,'drip','brake'],
  tanger: [244,.102,715,.057,'moped','dishes','cart']
};

function detail(ctx, name, t) {
  const pan = ctx.createStereoPanner();
  pan.pan.value = Math.random() * 1.5 - .75;
  pan.connect(hub.master);
  const j = .93 + Math.random() * .14;
  function note(hz, end, len, level, delay = 0, type = 'sine', attack = .008) {
    const g = ctx.createGain(), at = t + delay;
    const o = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator();
    if (type === 'noise') {
      o.buffer = hub.motor.noiseBuffer; o.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.7;
      f.frequency.setValueAtTime(hz*j, at); f.frequency.exponentialRampToValueAtTime(end*j, at+len);
      o.connect(f).connect(g)
    } else {
      o.type = type; o.frequency.setValueAtTime(hz*j, at); o.frequency.exponentialRampToValueAtTime(end*j, at+len); o.connect(g)
    }
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at+attack);
    g.gain.exponentialRampToValueAtTime(.00001, at+len);
    g.connect(pan); o.start(at); o.stop(at+len)
  }
  const hiss = (a,b,d,v,s=0,r=.008) => note(a,b,d,v,s,'noise',r);
  switch (name) {

    case 'ferry': for (const n of [102,129]) note(n,n*.97,2.7,.023,0,'triangle',.29); break;
    case 'jet': hiss(480,1550,4,.13,0,1.3); note(810,690,3,.008,0,'sine',1); break;
    case 'moped': note(155,84,2,.021,0,'sawtooth',.48); hiss(380,210,2,.094,0,.4); break;
    case 'gull': note(940,1620,.22,.022,0,'triangle',.11); note(1520,640,.85,.025,.13,'triangle',.09); break;
    case 'crane': note(530,250,1.5,.014,0,'triangle',.26); hiss(730,245,1,.12,.87); break;
    case 'monitor': for (let i=0;i<3;i++) note(1040,1040,.17,.014,i*.91); break;
    case 'scanner': note(2360,2360,.14,.012); hiss(2100,800,.29,.05,.19); break;
    case 'radio': hiss(1720,650,.55,.084); note(920,904,.16,.015,.42,'square'); break;
    case 'surf': hiss(850,2800,4.6,.18,0,1.1); hiss(3900,540,3.8,.079,1,.65); break;
    case 'leaves': hiss(3100,1750,2,.061,0,.45); break;
    case 'bird': for (let i=0;i<3;i++) note(2250+i*280,3780,.17,.014,i*.21); break;
    case 'cricket': for (let i=0;i<8;i++) note(4150,4550,.066,.012,i*.09); break;
    case 'drip': note(750,1400,.17,.026); break;
    case 'brake': hiss(2900,750,1.2,.087,0,.12); note(2260,1760,.68,.007); break;
    case 'bench': note(220,142,.59,.012,0,'triangle',.09); hiss(390,190,.4,.095,.15); break;
    case 'bolt': hiss(2300,850,.18,.11); hiss(3600,1100,.11,.14,.22); note(1680,1300,.13,.021,.23); break;
    case 'stamp': hiss(2400,680,.19,.085); note(220,64,.18,.055,.15); break;
    case 'dishes': for (let i=0;i<4;i++) note(1650+i*540,1570+i*540,.26,.015,Math.random()*.41); break;
    case 'cart': for (let i=0;i<7;i++) hiss(730,360,.16,.092,i*.105); break;
    case 'keys': for (let i=0;i<6;i++) hiss(3400,1850,.073,.066,Math.random()*.83)
  }
}

function bed(ctx) {
  return [0,.63,1.21].map(offset => {
    const s=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain();
    s.buffer=hub.motor.noiseBuffer; s.loop=true; s.playbackRate.value=1-offset*.12;
    f.type='bandpass'; f.Q.value=.77; g.gain.value=0;
    s.connect(f).connect(g).connect(hub.master); s.start(0,offset);
    return (hz,level,t) => {
      f.frequency.setTargetAtTime(hz,t,.63); g.gain.setTargetAtTime(level,t,.65)
    }
  })
}
function colour(tracks, site, night, weather, indoor, t) {
  const [bass,g,mid,m]=SITES[site], breeze=weather==='levante' ? .086 : weather==='poniente' ? .053 : .022;
  const swell=1+.24*Math.sin(.83*t)+.18*Math.sin(1.47*t);
  tracks[0](bass,g*(night && !indoor ? .63 : 1),t);
  tracks[1](mid,m*(site==='playa' ? swell : .9+.1*Math.sin(t*.57)),t);
  tracks[2](weather==='lluvia' ? 3500 : weather==='levante' ? 680 : 350,indoor ? 0 : (weather==='lluvia' ? .065 : breeze)*swell,t)
}

function surroundings(p, room) {
  if (room.position) {
    const id=room.room?.id || 'casa';
    hub.groundSound=id==='casa' || id==='lapalma' ? 'wood' : id.startsWith('gunshop') ? 'metal' : 'paving';
    return id.startsWith('gunshop') ? 'gunshop' : SITES[id] ? id : 'casa'
  }
  const {x,z}=p, coast=hub.sea3?.look(x,z), road=nearest(x,z);
  const beach=coast?.kind>.65 && Math.abs(coast.far)<72;
  const dock=coast?.kind<.38 && Math.abs(coast.far)<155;
  const place=hub.acoustics.place;
  hub.groundSound=p.track || hub.carPassage && !hub.walker || road && road.dist<=road.s.w*.5 ? 'road'
    : beach ? 'sand' : dock && Math.abs(coast.far)<7 ? 'metal' : place==='campo' && (!road || road.dist>road.s.w*.5+3) ? 'earth' : 'paving';
  if (place==='tunel') return place;
  if (beach) return 'playa';
  if (dock || x>290 && x<1600 && z>0 && z<2100) return 'puerto';
  if (z>10200 && (place!=='campo' || road)) return 'tanger';
  // Just out of a door the echo is still that of the room.
  return place==='campo' && road && road.dist<15 ? 'barrio' : SITES[place] ? place : 'calle'
}

// Keep identities stable while two cars cross. The radial speed is clamped
// so a teleport cannot send the pitch outside a passing vehicle's range.
function passing(ctx) {
  const move=spatial(ctx,7,67), osc=ctx.createOscillator(), g=ctx.createGain();
  osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(9),Float32Array.of(0,.35,1,.24,.52,.15,.25,.06,.12)));
  g.gain.value=0; osc.connect(g).connect(move(67)); osc.start();
  return {update(car,d,t) {
    if (car) {
      const rate=this.car===car ? Math.max(-40,Math.min(40,(this.d-d)/Math.max(.04,t-this.t))) : 0;
      const name=streetKinds[car.kind]?.name, base=name==='lorry' || name==='bus' ? 29 : name==='moto' || name==='scooter' ? 88 : 48;
      move(d,car);
      osc.frequency.setTargetAtTime(base*(1+Math.min(1.5,Math.abs(car.v)/18))*340/(340-rate),t,.084);
      this.d=d; this.t=t
    }
    g.gain.setTargetAtTime(car ? .038+Math.min(.051,Math.abs(car.v)*.003) : 0,t,.09);
    this.car=car
  }}
}
let tracks, traffic, site, next=0, survey=0, accent=0, stride=0, last;
export function environment(ctx, step, swim) {
  const t=ctx.currentTime, p=hub.walker || hub, room=hub.action?.interior || {}, pos=room.position || p;
  if (t>=survey) {
    survey=t+.38;
    const here=surroundings(p,room), h=hub.clock?.hour ?? 12, night=h<6.5 || h>21;
    localSound(here,h,!!room.position);
    flightAndWeather(room);
    murmur(ctx,here,night);
    tracks ??= bed(ctx);
    colour(tracks,here,night,hub.weather?.kind,!!room.position,t);
    if (here!==site) { site=here; next=t+.65; accent=0 }
    if (t>=next) {
      const choices=SITES[site].slice(4);
      detail(ctx,night && (site==='campo' || site==='barrio') ? 'cricket' : choices[accent++ % choices.length],t);
      next=t+3+Math.random()*(site==='playa' ? 3 : 9)
    }
  }
  minarets(ctx);
  navigation();
  motion(ctx);
  danger();
  driving();
  transport(ctx,!!room.position);
  traffic ??= [passing(ctx),passing(ctx),passing(ctx)];
  const close=[];
  if (!room.position) for (const c of hub.trafficCars || []) {
    if (c.dead || !c.v || Math.abs(c.x-p.x)>67 || Math.abs(c.z-p.z)>67) continue;
    const d=Math.hypot(c.x-p.x,c.z-p.z);
    if (d<67) close.push({c,d})
  }
  close.sort((a,b)=>a.d-b.d); close.length=Math.min(3,close.length);
  for (const slot of traffic) {
    const hit=close.find(a=>a.c===slot.car) || close.find(a=>!traffic.some(s=>s.car===a.c));
    slot.update(hit?.c,hit?.d,t)
  }
  if (hub.walker && last && last.pos===pos && !p.air && !p.hang) {
    const d=Math.hypot(pos.x-last.x,pos.z-last.z), speed=d/Math.max(.025,t-last.t);
    if (d<2 && speed>.25) {
      stride+=d;
      const water=!room.position && p.water!=null;
      if (stride>(water ? 1.45 : .57+Math.min(.86,speed*.12))) {
        stride=0;
        if (water) swim(); else step(hub.groundSound,speed)
      }
    }
  }
  last={pos,x:pos.x,z:pos.z,t}
}
