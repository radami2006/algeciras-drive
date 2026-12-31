import { hub, register } from './core/hub.js';
import { SLOTS, clearRun, getOption, readRun, setOption, useRun } from './core/save.js';
import { endTheme, playTheme, theme } from './play/theme.js';
import { keepBuild } from './core/keep.js';
import './play/bindings.js';
register({ get opening() { return opening }, set opening(v) { opening = v }, get loadStage() { return loadStage }, set loadStage(v) { loadStage = v }, get finishOpening() { return finishOpening }, set finishOpening(v) { finishOpening = v } });

// The title screen. It is independent of WebGL and of the city, which loads
// behind it: a run can be chosen, or the settings changed, from the start.
const $ = id => document.getElementById(id);
let opening=$('intro');
// With ?debug the game starts by itself, as the tests expect; &menu stops here.
const query=new URLSearchParams(location.search);
let chosen=query.has('debug') && !query.has('menu'), ready=false;

function loadStage(progress,label) {
  if (!opening) return;
  $('stage').textContent=label;
  $('percent').textContent=progress+'%';
  document.querySelector('#progress i').style.transform='scaleX('+progress/100+')'
}
// Called by the game loop once the streets around the car are drawn.
function cityReady() {
  if (chosen) { finishOpening(); return true }
  ready=true;
  loadStage(100,'Todo listo');
  opening.classList.add('ready');
  return false
}
// The clip waits until the code of the city is here, and stays a still picture
// where data or memory are short.
let paused=true;
const roll=()=>{
  const video=$('tour');
  if (opening && video && paused && !document.hidden) { paused=false; video.play().catch(()=>{}) }
};
document.addEventListener('visibilitychange',()=>{
  const video=$('tour');
  if (!opening || !video || document.readyState!=='complete') return;
  if (!document.hidden) return roll();
  paused=!video.paused;
  video.pause()
});
if (navigator.connection?.saveData || navigator.deviceMemory<=4) paused=false;
else if (document.readyState==='complete') roll();
else addEventListener('load',roll,{once:true});
function finishOpening() {
  if (!opening) return;
  const screen=opening, video=$('tour');
  loadStage(100,'Todo listo');
  opening=null;
  lend(null);
  endTheme();
  keepBuild();
  document.body.removeAttribute('data-loading');
  video.pause();
  screen.style.pointerEvents='none';
  document.activeElement?.blur();
  const clear=()=>{
    video.replaceChildren();
    video.load();
    screen.remove()
  };
  if (screen.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    screen.animate([{opacity:1},{opacity:0}],{duration:420,fill:'forwards'}).onfinish=clear;
  else clear()
}

// ---- the runs ----
const played=r=>Number.isFinite(r.x) && Number.isFinite(r.z);
const runs=()=>SLOTS.map(n=>({n,r:readRun(n)})).filter(s=>played(s.r));
const latest=()=>runs().sort((a,b)=>(b.r.t || 0)-(a.r.t || 0) || a.n-b.n)[0];
const clock=h=>{ const m=Math.floor((h%24)*60); return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0') };
function about(r) {
  const n=r.s?.d?.length || 0, bits=[n ? n+(n===1 ? ' misión hecha' : ' misiones hechas') : 'Sin misiones hechas'];
  if (Number.isFinite(r.m)) bits.push(r.m.toLocaleString('es-ES')+' €');
  if (r.p) bits.push(r.p<60 ? r.p+' min jugados' : Math.floor(r.p/60)+' h '+r.p%60+' min jugados');
  return bits.join(' · ')
}
const where=r=>(r.l || 'En la calle')+(Number.isFinite(r.h) ? ', '+clock(r.h) : '');
const day=r=>r.t ? new Date(r.t*1000).toLocaleString('es-ES',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}) : '';

function start(n,fresh) {
  if (chosen || !opening) return;
  useRun(n,fresh);
  chosen=true;
  show(null);
  opening.classList.add('going');
  // Held at the title: let the loop run until the streets of this run are drawn.
  if (ready) { loadStage(96,'Llegando a tu calle…'); hub.closeMenu() }
}

// ---- panes ----
// Settings are the very controls of the pause menu, lent while the title is up.
const loans=[];
function lend(pane) {
  for (const [node,mark] of loans.splice(0)) mark.replaceWith(node);
  for (const place of pane?.querySelectorAll('[data-lend]') || []) for (const id of place.dataset.lend.split(' ')) {
    const node=$(id), mark=document.createComment(id);
    node.before(mark);
    place.append(node);
    loans.push([node,mark])
  }
}
const entry=name=>document.querySelector('#titleMenu [data-pane="'+name+'"]');
let shown=null, armed=null;
function show(name) {
  if (name===shown) name=null;
  lend(null);
  shown=name; armed=null;
  for (const pane of document.querySelectorAll('#intro .pane')) pane.hidden=pane.id!=='pane-'+name;
  for (const b of document.querySelectorAll('#titleMenu [data-pane]')) b.setAttribute('aria-expanded',String(b.dataset.pane===name));
  opening?.classList.toggle('open',!!name);
  if (!name) return;
  const pane=$('pane-'+name);
  lend(pane);
  if (name==='load' || name==='new') list(name);
  pane.scrollTop=0
}
// A dangerous button asks for a second press.
function twice(button,text,act) {
  const label=button.textContent;
  button.onclick=()=>{
    if (armed===button) return act();
    armed=button;
    button.textContent=text;
    button.classList.add('sure');
    setTimeout(()=>{ if (armed===button) armed=null; button.textContent=label; button.classList.remove('sure') },3500)
  }
}
function list(name) {
  const box=document.querySelector('#pane-'+name+' .slots');
  box.replaceChildren(...SLOTS.map(n=>{
    const r=readRun(n), row=document.createElement('div'), text=document.createElement('p'), title=document.createElement('b');
    const button=label=>{ const b=document.createElement('button'); b.textContent=label; row.append(b); return b };
    title.textContent=played(r) ? where(r) : 'Hueco libre';
    text.append(title);
    if (played(r)) for (const t of [about(r),day(r)]) if (t) { const i=document.createElement('span'); i.textContent=t; text.append(i) }
    row.className=played(r) ? 'slot' : 'slot free';
    row.append(text);
    if (name==='new') played(r) ? twice(button('Sustituir'),'Se perderá. ¿Seguro?',()=>start(n,true)) : button('Empezar aquí').onclick=()=>start(n,true);
    else if (played(r)) {
      button('Cargar').onclick=()=>start(n);
      twice(button('Borrar'),'¿Seguro?',()=>{ clearRun(n); refresh(); list(name) })
    }
    return row
  }))
}
function refresh() {
  const last=latest(), go=$('goOn');
  go.hidden=!last;
  if (last) { go.lastElementChild.textContent=where(last.r); go.onclick=()=>start(last.n) }
  entry('load').disabled=!last
}
refresh();
for (const b of document.querySelectorAll('#titleMenu [data-pane]')) b.onclick=()=>{
  // A new run takes a free place without asking.
  const free=b.dataset.pane==='new' && SLOTS.find(n=>!played(readRun(n)));
  if (free) start(free,true); else show(b.dataset.pane)
};
for (const b of document.querySelectorAll('#intro .shut')) b.onclick=()=>{ const from=shown; show(null); entry(from)?.focus() };

// ---- settings before the game has loaded ----
// Each control gets its own handler when its module arrives; until then the
// choice goes to the cookie, where that module will read it.
const number=(key,other)=>{ const v=getOption(key); return v===null || v===undefined || v==='' || !Number.isFinite(+v) ? other : +v };
for (const [id,key] of [['mouseK','mouse'],['volume','volume'],['voices','voices']]) {
  $(id).value=number(key,1);
  $(id).addEventListener('input',e=>{ if (!e.target.oninput) setOption(key,+e.target.value) })
}
for (const [id,key] of [['flip','flip'],['motionBlur','motion']]) {
  const b=$(id), paint=()=>b.setAttribute('aria-pressed',String(getOption(key)==='on'));
  paint();
  b.addEventListener('click',()=>{ if (b.onclick) return; setOption(key,getOption(key)==='on' ? 'off' : 'on'); paint() })
}
const quality=document.querySelectorAll('[data-quality]');
const paintQuality=()=>{ for (const b of quality) b.setAttribute('aria-pressed',String(b.dataset.quality===(getOption('graphics') || 'auto'))) };
paintQuality();
for (const b of quality) b.addEventListener('click',()=>{ if (b.onclick) return; setOption('graphics',b.dataset.quality); paintQuality() });

// ---- music ----
const music={now:0};
const loud=()=>{ music.now=getOption('sound')==='off' ? 0 : number('music',.7)*number('volume',1); theme(music.now) };
$('music').value=number('music',.7);
$('music').oninput=e=>{ setOption('music',+e.target.value); loud() };
$('volume').addEventListener('input',()=>setTimeout(loud));
loud();
if (!chosen) for (const type of ['pointerdown','keydown']) addEventListener(type,()=>{ if (opening && music.now) playTheme(music) },{capture:true});

// ---- keyboard ----
addEventListener('keydown',e=>{
  if (!opening || chosen) return;
  if (e.key==='F1') { e.preventDefault(); return show('keys') }
  if (e.key==='Escape' && shown) { const from=shown; show(null); return entry(from)?.focus() }
  const step={ArrowDown:1,ArrowUp:-1}[e.key];
  if (!step || e.target.type==='range') return;
  e.preventDefault();
  const from=shown ? $('pane-'+shown) : $('titleMenu');
  const all=[...from.querySelectorAll('button:not(:disabled),input')].filter(b=>b.offsetParent), at=all.indexOf(document.activeElement);
  all[at<0 ? step>0 ? 0 : all.length-1 : (at+step+all.length)%all.length]?.focus()
});
if (chosen) opening.classList.add('going');

export { opening, loadStage, cityReady, finishOpening };
