import { streetKinds } from './kinds.js';
import { send } from '../scene/acoustics.js';
import { getOption, setOption } from '../core/save.js';
import { hub, register } from '../core/hub.js';
import { $, abs, max, min } from '../core/network.js';
import { walker } from '../play/walking.js';
register({ get ratios() { return ratios }, get maxKmh() { return maxKmh }, get gearIndex() { return gearIndex }, set gearIndex(v) { gearIndex = v }, get shiftTime() { return shiftTime }, set shiftTime(v) { shiftTime = v }, get rpm() { return rpm }, set rpm(v) { rpm = v }, get load() { return load }, set load(v) { load = v }, get deceleration() { return deceleration }, set deceleration(v) { deceleration = v }, get resetEngine() { return resetEngine }, set resetEngine(v) { resetEngine = v }, get downshift() { return downshift }, set downshift(v) { downshift = v }, get gearLabel() { return gearLabel }, set gearLabel(v) { gearLabel = v }, get powertrain() { return powertrain }, set powertrain(v) { powertrain = v }, get audio() { return audio }, set audio(v) { audio = v }, get motor() { return motor }, set motor(v) { motor = v }, get sound() { return sound }, set sound(v) { sound = v }, get engineAudio() { return engineAudio }, set engineAudio(v) { engineAudio = v }, get updateSound() { return updateSound }, set updateSound(v) { updateSound = v } });

// Each gear runs out at a share of the car's top speed. The same gearbox
// drives acceleration, the dashboard and both banks of the engine sound.
const SHARE=[.21,.36,.54,.75,1.06], maxKmh=240;
let ratios=SHARE.map(k=>k*54);
let gearIndex=0, shiftTime=0, rpm=850, load=0, deceleration=0;
let burning=false, slipAmt=0;
const setTyres=(burn,slip)=>{ burning=burn; slipAmt=slip };
function resetEngine() {
  gearIndex=shiftTime=load=deceleration=0;
  rpm=850
}

function downshift() {
  if (gearIndex===0 || hub.speed<=0) return;
  if (hub.speed>ratios[gearIndex-1]*.96) return hub.teleportNotice('Demasiado rápido para reducir');
  gearIndex--;
  hub.emit('downshift');
  shiftTime=.24;
  hub.invalidate()
}
function gearLabel() {
  return abs(hub.speed)<.14 ? 'N' : hub.speed<0 ? 'R' : String(gearIndex+1)
}

// D is the car's drive entry in vehicle/kinds.js.
function powertrain(dt,grade,gas,brake,hand,D) {
  const start=hub.speed, v=abs(hub.speed);
  ratios=SHARE.map(k=>k*D.top);
  if (v<.05) {
    gearIndex=0;
    shiftTime=0
  }
  shiftTime=max(0,shiftTime-dt);
  const previous=gearIndex;
  while (gearIndex<ratios.length-1 && hub.speed>ratios[gearIndex]*.95) gearIndex++;
  while (gearIndex>0 && hub.speed<ratios[gearIndex-1]*.72) gearIndex--;
  if (previous!==gearIndex) shiftTime=.24;
  // The clutch is down for a moment while the gear goes in.
  const torque=shiftTime>.05 && gas ? .22 : 1;
  const pushing=!hand && ((gas && !brake && hub.speed>=0) || (brake && !gas && hub.speed<=0));
  load=pushing ? torque : 0;
  // Air drag is set so that the engine's power runs out at the top speed.
  const roll=gas || brake ? .2 : .9;
  const drag=roll+(D.power/D.top-.2)/D.top**2*v*v;
  const gravity=9.81*grade/Math.sqrt(1+grade*grade);
  if (v>.12 || gas || brake) hub.speed-=gravity*dt;
  if (hand || gas && brake) {
    hub.speed=Math.sign(hub.speed)*max(0,abs(hub.speed)-D.brake*.8*dt)
  } else if (gas && start<0 || brake && start>0) {
    hub.speed=Math.sign(start)*max(0,abs(hub.speed)-D.brake*dt)
  } else if (gas) {
    // Traction limits the launch, power everything after it.
    hub.speed+=torque*min(D.pull,D.power/max(1,v))*dt
  } else if (brake) hub.speed-=D.pull*.62*dt;
  hub.speed=Math.sign(hub.speed)*max(0,abs(hub.speed)-drag*dt);
  hub.speed=max(-9,hub.speed);
  deceleration=(start-hub.speed)/dt;
  const revs=v/(start<0 ? 10 : ratios[gearIndex])*6400;
  rpm=min(6700,max(850+load*min(1100,v*420),revs));
  if (burning) { rpm=5900+Math.sin(performance.now()*.05)*250; load=1 }
}

// Build the graph only on the first sound gesture. PeriodicWave supplies
// band-limited harmonics, with six exhaust pulses per two crank revolutions.
// AudioParam smoothing keeps the pitch continuous even at low frame rates.
let audio, motor, sound=false;
function engineAudio(ctx) {
  const output=ctx.createGain();
  output.gain.value=0;
  hub.master=ctx.createGain();
  hub.master.gain.value=hub.volume ?? 1;
  const limiter = hub.limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10; limiter.knee.value = 6; limiter.ratio.value = 14;
  limiter.attack.value = .002; limiter.release.value = .16;
  const ceiling = ctx.createWaveShaper();
  ceiling.curve = Float32Array.from({length: 1025}, (_, i) => .94 * Math.tanh((i - 512) / 480));
  hub.muffle=ctx.createBiquadFilter(); hub.muffle.frequency.value=21000; hub.muffle.Q.value=-3;
  // While a scene runs the world is silent; what sounds in the scene goes by hub.stage.
  hub.world=ctx.createGain(); hub.stage=ctx.createGain(); hub.stage.gain.value=hub.volume ?? 1;
  hub.stage.connect(hub.muffle);
  hub.master.connect(hub.world).connect(hub.muffle).connect(limiter).connect(ceiling).connect(ctx.destination);
  // The player's own gun also goes past the limiter, which would level it with
  // the engine: it stays under the ceiling, and follows the volume.
  hub.punch=ctx.createGain(); hub.punch.gain.value=.5*(hub.volume ?? 1);
  hub.punch.connect(ceiling);
  hub.fxWet = ctx.createGain();
  hub.fxWet.gain.value = hub.master.gain.value;
  hub.fxWet.connect(send(ctx));
  output.connect(hub.master);
  function voice(harmonics,type,cutoff) {
    const oscillator=ctx.createOscillator(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    const real=new Float32Array(harmonics.length), imag=Float32Array.from(harmonics);
    oscillator.setPeriodicWave(ctx.createPeriodicWave(real,imag));
    filter.type=type;
    filter.frequency.value=cutoff;
    filter.Q.value=.72;
    gain.gain.value=0;
    oscillator.connect(filter).connect(gain).connect(output);
    oscillator.start();
    return {oscillator,filter,gain:gain.gain}
  }
  const exhaust=voice([0,.034,.18,.46,.085,.24,1,.13,.09,.19,.09,.1,.51,.06,.04,.16,.04,.05,.22,.02,.02,.08,.04,.04,.14],'lowpass',700);
  const intake=voice([0,0,.03,.15,.1,.12,.43,.06,0,.11,.08,.07,.63,0,.04,.03,.14,.08,.54,.06,0,.09,0,0,.23,0,0,.08,0,0,.12],'bandpass',980);
  // Filtered tyre and wind noise also carries a short pressure release
  // during a gear change. A single reusable mono buffer feeds both paths.
  const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const data=buffer.getChannelData(0);
  for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
  const noise=ctx.createBufferSource();
  noise.buffer=buffer;
  noise.loop=true;
  const wind=ctx.createBiquadFilter(), road=ctx.createGain();
  wind.type='lowpass';
  wind.Q.value=.5;
  road.gain.value=0;
  noise.connect(wind).connect(road).connect(output);
  const squealFilter=ctx.createBiquadFilter(), squeal=ctx.createGain();
  squealFilter.type='bandpass';
  squealFilter.frequency.value=2200;
  squealFilter.Q.value=4.5;
  squeal.gain.value=0;
  noise.connect(squealFilter).connect(squeal).connect(output);
  // Mechanical pulses, propeller blades or turbine whine, independent of exhaust.
  // Blade flutter runs on the audio clock, independent of the frame rate.
  const blades=ctx.createOscillator(), depth=ctx.createGain();
  blades.frequency.value=14; depth.gain.value=0;
  blades.connect(depth).connect(output.gain); blades.start();
  const drive=voice([0,1,.48,.12,.34,.06,.2,.08,.04,.11],'lowpass',1600);
  const tread=ctx.createBiquadFilter(), roll=ctx.createGain();
  tread.type='bandpass'; roll.gain.value=0;
  noise.connect(tread).connect(roll).connect(output);
  noise.start();
  return {depth:depth.gain,blades,noiseBuffer:buffer,drive,tread,roll:roll.gain,squeal:squeal.gain,squealFilter,output:output.gain,exhaust,intake,wind,road:road.gain}
}

// Crank ratio, exhaust cutoff, transmission harmonic and engine body.
const profiles={
  saloon:[1,540,9,1], sports:[1.28,720,12,1], moto:[1.78,1060,7,.87], scooter:[1.91,1250,9,.76],
  quad:[1.34,740,5,1], lorry:[.62,360,4,1.42], bus:[.71,425,18,1.18], delivery:[.81,480,5,1.14],
  tank:[.57,620,12,1.52], boat:[.78,350,4,1.31], prop:[1.16,820,3,1.18], heli:[.7,430,1,1.36], jet:[1.5,1200,1,.18]
};
// A pause sleeps. A scene does not, nor the counter of a shop, with its till
// and its keeper.
const audible = () => sound && !document.hidden && (!hub.mode || hub.mode === 'story' || hub.mode === 'shop');
function updateSound() {
  if (!audio) return;
  const awake = audible();
  if (motor.awake !== awake) {
    motor.awake = awake;
    if (awake) audio.resume(); else audio.suspend()
  }
  const active=awake && !walker && !hub.mode && Number.isFinite(hub.speed);
  const t=audio.currentTime;
  if (awake && (!motor.sync || t >= motor.sync)) {
    motor.sync = t + .08;
    const film = hub.cinema?.on;
    hub.world.gain.setTargetAtTime(film ? 0 : 1, t, film ? .1 : .3);
    hub.stage.gain.setTargetAtTime(hub.volume ?? 1, t, .04);
    hub.punch.gain.setTargetAtTime(film ? 0 : .5*(hub.volume ?? 1), t, .04);
    hub.fxWet.gain.setTargetAtTime(film ? 0 : hub.master.gain.value, t, .04)
  }
  if (motor.active!==active) {
    motor.active=active;
    motor.depth.aim=undefined;
    if (!active) motor.depth.setTargetAtTime(0,t,.018);
    motor.output.setTargetAtTime(active ? .44 : 0,t,.025);
  }
  if (!active) return;
  const ramp=(param,value,time=.045)=>{ if (param.aim!==value) param.setTargetAtTime(param.aim=value,t,time) };
  const {exhaust,intake,wind,road}=motor;
  const turning=hub.craft?.rpm ?? (hub.hover ? 2500 : rpm), craft=hub.craft, v=min(1.3,abs(hub.speed)/60), rev=turning/7500;
  const cabin=hub.view===2;
  const kind=craft?.kind, name=hub.vehicleType || streetKinds[hub.carKind]?.name;
  const type=kind?.heli || hub.hover ? 'heli' : kind?.boat ? 'boat' : kind?.voice==='jet' ? 'jet' : craft ? 'prop' : name;
  const [ratio,cut,whine,body]=profiles[type] || profiles.saloon;
  const tm=t, jet=type==='jet', rotor=type==='heli', tank=type==='tank';
  const power=kind?.boat ? +!!(hub.keys.w || hub.keys.s || hub.keys.arrowup) : craft ? craft.power ?? 0 : load;
  const pull=shiftTime>0 && !craft ? .08 : power;
  const run=kind?.sail && !craft.motor ? 0 : 1;
  const flutter=1+(.008+.012*(1-min(1,rev)))*Math.sin(t*21)+.006*Math.sin(t*8);
  const pitch=max(5,turning/120*ratio*flutter);
  ramp(motor.depth,rotor ? .16 : tank ? .074 : 0);
  if (rotor || tank) ramp(motor.blades.frequency,rotor ? 12+rev*12 : 9+v*27);
  ramp(exhaust.oscillator.frequency,pitch,.052);
  ramp(intake.oscillator.frequency,pitch*1.006,.049);
  ramp(exhaust.filter.frequency,(cabin ? .61 : 1)*cut*(.62+rev+pull*.85));
  ramp(intake.filter.frequency,cut*(.85+rev*1.8));
  ramp(exhaust.gain,run*body*(.075+rev*.155+pull*.17));
  ramp(intake.gain,run*(.045+pull*.17)*(.45+rev));
  ramp(motor.drive.oscillator.frequency,jet ? 570+rev*1350 : rotor ? 14+rev*22 : max(19,pitch*whine));
  ramp(motor.drive.gain,run*(jet ? .048 : rotor ? .23 : tank ? .15 : .028+.047*(1-pull)*rev));
  const rough=hub.groundSound==='earth' || hub.groundSound==='sand', rain=hub.weather?.kind==='lluvia';
  ramp(wind.frequency,320+v*1160+(jet ? 1100*pull : 0));
  ramp(motor.tread.frequency,kind?.boat ? 960 : rough ? 415 : rain ? 2600 : 1150);
  ramp(motor.roll,(craft && !kind.boat ? 0 : min(1,v*1.65))*(rough ? .39 : rain || kind?.boat ? .26 : .13)*(.86+.14*Math.sin(t*37)));
  ramp(motor.squealFilter.frequency,rough ? 610 : 1190+slipAmt*800+Math.sin(tm*13)*120+Math.sin(tm*5.3)*150,.04);
  ramp(motor.squeal,craft ? 0 : (burning ? .88 : slipAmt)*(rough ? .24 : .47)*(.8+.2*Math.sin(tm*9)),.05);
  ramp(road,(cabin ? .21 : .38)*v+(shiftTime>0 && !craft ? .135 : 0)+(jet ? .22+.46*pull+.22*(craft.burn || 0) : rotor ? .17 : 0))
}

$('sound').onclick=()=>{
  if (!audio) {
    if (!window.AudioContext) return hub.teleportNotice('Este navegador no puede reproducir el sonido');
    audio=new AudioContext();
    motor=engineAudio(audio)
  }
  sound=!sound;
  updateSound();
  $('sound').setAttribute('aria-pressed',String(sound));
  $('waves').setAttribute('d',sound ? 'M16 9q3 3 0 6m3-9q6 6 0 12' : 'm16 10 5 5m0-5-5 5');
  setOption('sound',sound ? 'on' : 'off');
};

// Sound is on by default. Browsers only start audio after a user gesture,
// so switch it on at the first key press or click unless the player muted it.
let soundAsked=false;
soundAsked=getOption('sound')==='off';
function autoSound(e) {
  if (soundAsked || !hub.keys) return;
  soundAsked=true;
  if (e.target?.closest?.('#sound') || (e.key && e.key.toLowerCase()==='v')) return;
  if (!sound) $('sound').click()
}
document.addEventListener('keydown',autoSound,true);
document.addEventListener('pointerdown',autoSound,true);

export { setTyres, ratios, maxKmh, gearIndex, shiftTime, rpm, load, deceleration, resetEngine, downshift, gearLabel, powertrain, audio, motor, sound, engineAudio, updateSound };

// Shared AudioContext for effects; null while the sound toggle is off.
function sfxContext() {
  if (!audio || !audible()) return null;
  if (audio.state==='suspended') audio.resume();
  return audio
}
document.addEventListener('visibilitychange', updateSound);
export { sfxContext };
