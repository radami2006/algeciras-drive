import { hub, register } from '../core/hub.js';
import { $, abs, max, min } from '../core/network.js';
import { flat } from '../core/graphics.js';
import { walker } from '../play/walking.js';
register({ get ratios() { return ratios }, get topSpeed() { return topSpeed }, get turboSpeed() { return turboSpeed }, get maxKmh() { return maxKmh }, get gearIndex() { return gearIndex }, set gearIndex(v) { gearIndex = v }, get shiftTime() { return shiftTime }, set shiftTime(v) { shiftTime = v }, get rpm() { return rpm }, set rpm(v) { rpm = v }, get load() { return load }, set load(v) { load = v }, get deceleration() { return deceleration }, set deceleration(v) { deceleration = v }, get boost() { return boost }, set boost(v) { boost = v }, get flameTime() { return flameTime }, set flameTime(v) { flameTime = v }, get flameStrength() { return flameStrength }, set flameStrength(v) { flameStrength = v }, get onThrottle() { return onThrottle }, set onThrottle(v) { onThrottle = v }, get wasBoosting() { return wasBoosting }, set wasBoosting(v) { wasBoosting = v }, get resetEngine() { return resetEngine }, set resetEngine(v) { resetEngine = v }, get backfire() { return backfire }, set backfire(v) { backfire = v }, get downshift() { return downshift }, set downshift(v) { downshift = v }, get gearLabel() { return gearLabel }, set gearLabel(v) { gearLabel = v }, get powertrain() { return powertrain }, set powertrain(v) { powertrain = v }, get audio() { return audio }, set audio(v) { audio = v }, get motor() { return motor }, set motor(v) { motor = v }, get sound() { return sound }, set sound(v) { sound = v }, get engineAudio() { return engineAudio }, set engineAudio(v) { engineAudio = v }, get updateSound() { return updateSound }, set updateSound(v) { updateSound = v } });

// Redline road speeds (m/s). The same gearbox drives acceleration, the
// dashboard and both banks of the engine sound.
const ratios=[17.4,27.8,39.6,51,61.4,85];
const topSpeed=68, turboSpeed=84, maxKmh=310;
let gearIndex=0, shiftTime=0, rpm=850, load=0, deceleration=0;
let burning=false, slipAmt=0;
const setTyres=(burn,slip)=>{ burning=burn; slipAmt=slip };
let boost=0, flameTime=0, flameStrength=0, onThrottle=false, wasBoosting=false;
function resetEngine() {
  gearIndex=shiftTime=boost=flameTime=flameStrength=load=deceleration=0;
  rpm=850;
  onThrottle=wasBoosting=false
}

function backfire(strength) {
  flameTime=.245;
  flameStrength=strength;
  if (!audio || !sound || hub.mode || walker) return;
  const t=audio.currentTime, pop=motor.pop;
  pop.cancelScheduledValues(t);
  for (const delay of [0,.084]) {
    pop.setValueAtTime(strength*(delay ? .38 : .95),t+delay);
    pop.exponentialRampToValueAtTime(.0001,t+delay+.077)
  }
}

function downshift() {
  if (gearIndex===0 || hub.speed<=0) return;
  if (hub.speed>ratios[gearIndex-1]*.96) return hub.teleportNotice('RPM too high to downshift');
  gearIndex--;
  shiftTime=.135;
  backfire(1);
  hub.invalidate()
}
function gearLabel() {
  return abs(hub.speed)<.14 ? 'N' : hub.speed<0 ? 'R' : 'D'+(gearIndex+1)
}

function powertrain(dt,grade,gas,brake,hand,turbo=false) {
  const start=hub.speed, v=abs(hub.speed);
  const accelerating=!!(gas && !brake && !hand && hub.speed>=0);
  const charging=turbo && accelerating;
  flameTime=max(0,flameTime-dt);
  if (start>6 && (onThrottle && !accelerating && rpm>3900 || wasBoosting && !charging && boost>.45))
    backfire(.7+.3*boost);
  onThrottle=accelerating;
  wasBoosting=charging;
  boost=charging ? min(1,boost+dt*2.35) : max(0,boost-dt*3.8);
  if (v<.05) {
    gearIndex=0;
    shiftTime=0
  }
  shiftTime=max(0,shiftTime-dt);
  const previous=gearIndex;
  while (gearIndex<ratios.length-1 && hub.speed>ratios[gearIndex]*.963) gearIndex++;
  while (gearIndex>0 && hub.speed<ratios[gearIndex-1]*.78) gearIndex--;
  if (previous!==gearIndex) {
    shiftTime=.135;
    if (start>5 && (previous>gearIndex || boost>.55)) backfire(previous>gearIndex ? 1 : .73)
  }
  const torque=shiftTime>0 ? .27 : 1;
  const pushing=!hand && ((gas && !brake && hub.speed>=0) || (brake && !gas && hub.speed<=0));
  load=pushing ? torque : 0;
  const roll=gas || brake ? .23 : 1.05;
  const drag=roll+.00096*v*v;
  const gravity=9.81*grade/Math.sqrt(1+grade*grade);
  if (v>.12 || gas || brake) hub.speed-=gravity*dt;
  if (hand || gas && brake) {
    hub.speed=Math.sign(hub.speed)*max(0,abs(hub.speed)-18*dt)
  } else if (gas && start<0 || brake && start>0) {
    hub.speed=Math.sign(start)*max(0,abs(hub.speed)-14.6*(1+.12*(hub.action?.wallet.brakes||0))*dt)
  } else if (gas) {
    // Traction limits the launch. At road speed the available wheel
    // power and aerodynamic drag progressively limit acceleration.
    const power=charging ? boost : 0;
    hub.speed+=torque*min(8.35+power*5.25,(343+power*450)/max(1,v))*(1+.1*(hub.action?.wallet.motor||0))*(hub.action?.career.power||1)*dt
  } else if (brake) hub.speed-=5.4*dt;
  hub.speed=Math.sign(hub.speed)*max(0,abs(hub.speed)-drag*dt);
  // Bleed off extra speed progressively when Shift is released.
  const limit=charging ? turboSpeed : max(topSpeed,start-2.8*dt);
  hub.speed=min(limit,max(-11,hub.speed));
  deceleration=(start-hub.speed)/dt;
  const revs=v/(start<0 ? 13 : ratios[gearIndex])*7350;
  rpm=min(7550,max(850+load*min(1540,v*500),revs));
  if (burning) { rpm=7150+Math.sin(performance.now()*.05)*250; load=1 }
}

// Build the graph only on the first sound gesture. PeriodicWave supplies
// band-limited harmonics, with six exhaust pulses per two crank revolutions.
// AudioParam smoothing keeps the pitch continuous even at low frame rates.
let audio, motor, sound=false;
function engineAudio(ctx) {
  const output=ctx.createGain();
  output.gain.value=0;
  output.connect(ctx.destination);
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
  const turbo=voice([0,1,.22,.07],'bandpass',1800);
  const crack=ctx.createBiquadFilter(), pop=ctx.createGain();
  crack.type='lowpass';
  crack.frequency.value=1350;
  crack.Q.value=1.6;
  pop.gain.value=0;
  noise.connect(crack).connect(pop).connect(output);
  noise.start();
  return {squeal:squeal.gain,squealFilter,output:output.gain,exhaust,intake,wind,road:road.gain,turbo,pop:pop.gain}
}

function updateSound() {
  if (!audio) return;
  const active=sound && !walker && !hub.mode && !document.hidden;
  const t=audio.currentTime;
  if (motor.active!==active) {
    motor.active=active;
    motor.output.setTargetAtTime(active ? .53 : 0,t,.025);
    clearTimeout(motor.sleep);
    if (active) audio.resume();
    // Under load the audio clock can lag the 250 ms timer; finish the fade
    // explicitly so the gain never freezes part-way when the context sleeps.
    else motor.sleep=setTimeout(()=>{
      motor.output.cancelScheduledValues(0);
      motor.output.value=0;
      audio.suspend()
    },250)
  }
  if (!active) return;
  const ramp=(param,value,time=.045)=>param.setTargetAtTime(value,t,time);
  const {exhaust,intake,wind,road,turbo}=motor;
  // Flights pass any top speed; keep the wind and road noise in range.
  const v=min(1.3,abs(hub.speed)/turboSpeed), rev=rpm/7500;
  const cabin=!flat && hub.view===2;
  const pitch=rpm/120;
  ramp(exhaust.oscillator.frequency,pitch,.052);
  ramp(intake.oscillator.frequency,pitch*1.003,.049);
  ramp(exhaust.filter.frequency,(cabin ? 370 : 510)+rev*890+load*525);
  ramp(intake.filter.frequency,520+rev*1280);
  // The engine is only heard while driving it (accelerating or reversing);
  // coasting, or flying on the turbo alone, leaves just turbo, wind and road.
  const k=hub.keys, driving=k.w || k.s || k.arrowup || k.arrowdown ? 1 : 0;
  ramp(exhaust.gain,(.19+rev*.1+load*.18)*driving,driving ? .045 : .12);
  ramp(intake.gain,(.035+load*.21)*(.45+rev)*driving,driving ? .045 : .12);
  const release=hub.keys.shift && onThrottle ? 0 : boost;
  ramp(turbo.oscillator.frequency,690+boost*740+rev*790,.085);
  ramp(turbo.gain,boost*(.021+.037*load));
  ramp(wind.frequency,450+v*1160+release*2600);
  const tm=performance.now()/1000;
  ramp(motor.squealFilter.frequency,1500+slipAmt*1300+Math.sin(tm*13)*160+Math.sin(tm*5.3)*220,.04);
  ramp(motor.squeal,slipAmt*.55*(.8+.2*Math.sin(tm*9)),.05);
  ramp(road,(cabin ? .34 : .52)*v+.49*release+(shiftTime>0 ? .135 : 0)+(hub.keys[' '] ? min(.46,v*2) : 0))
}

$('sound').onclick=()=>{
  if (!audio) {
    if (!window.AudioContext) return hub.teleportNotice('Engine audio unavailable in this browser');
    audio=new AudioContext();
    motor=engineAudio(audio)
  }
  sound=!sound;
  updateSound();
  $('sound').setAttribute('aria-pressed',String(sound));
  $('waves').setAttribute('d',sound ? 'M16 9q3 3 0 6m3-9q6 6 0 12' : 'm16 10 5 5m0-5-5 5');
  try { localStorage.setItem('sound',sound ? 'on' : 'off') } catch { /* private mode */ }
};

// Sound is on by default. Browsers only start audio after a user gesture,
// so switch it on at the first key press or click unless the player muted it.
let soundAsked=false;
try { soundAsked=localStorage.getItem('sound')==='off' } catch { /* private mode */ }
function autoSound(e) {
  if (soundAsked || !hub.keys) return;
  soundAsked=true;
  if (e.target?.closest?.('#sound') || (e.key && e.key.toLowerCase()==='v')) return;
  if (!sound) $('sound').click()
}
document.addEventListener('keydown',autoSound,true);
document.addEventListener('pointerdown',autoSound,true);

export { setTyres, ratios, topSpeed, turboSpeed, maxKmh, gearIndex, shiftTime, rpm, load, deceleration, boost, flameTime, flameStrength, onThrottle, wasBoosting, resetEngine, backfire, downshift, gearLabel, powertrain, audio, motor, sound, engineAudio, updateSound };

// Shared AudioContext for effects; null while the sound toggle is off.
function sfxContext() {
  if (!audio || !sound || document.hidden) return null;
  if (audio.state==='suspended') audio.resume();
  return audio
}
export { sfxContext };
