import { hub, register } from './core/hub.js';
register({ get opening() { return opening }, set opening(v) { opening = v }, get loadStage() { return loadStage }, set loadStage(v) { loadStage = v }, get finishOpening() { return finishOpening }, set finishOpening(v) { finishOpening = v } });

// This screen is independent of WebGL and the city database. Let the video
// compositor keep moving while the main thread builds the playable city.
let opening=document.getElementById('intro');
function loadStage(progress,label) {
  if (!opening) return;
  document.getElementById('stage').textContent=label;
  document.getElementById('percent').textContent=progress+'%';
  document.querySelector('#progress i').style.transform='scaleX('+progress/100+')'
}
function finishOpening() {
  if (!opening) return;
  const screen=opening, video=document.getElementById('tour');
  loadStage(100,'Listo');
  opening=null;
  document.body.removeAttribute('data-loading');
  video.pause();
  screen.style.pointerEvents='none';
  const clear=()=>{
    video.replaceChildren();
    video.load();
    screen.remove()
  };
  if (screen.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    screen.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'}).onfinish=clear;
  else clear()
}
document.getElementById('tour').ontimeupdate=event=>{
  if (!opening) return;
  const place=['Faro de Punta Carnero','Plaza Alta','Mercado Torroja'][Math.min(2,Math.floor(event.target.currentTime/3))];
  const label=document.querySelector('#landmark span');
  if (place!==label.textContent) label.textContent=place
};

export { opening, loadStage, finishOpening };
