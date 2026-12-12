(() => {
 const $=id=>document.getElementById(id)
 const film=$('film'),track=$('track'),stage=$('stage'),canvas=$('live'),seek=$('seek')
 const cues=[...document.querySelectorAll('#chapters button')]
 let current=film,draw,raf,timer,toast,active=-1
 function selectCue(t){
  const index=cues.reduce((n,b,i)=>t>=Number(b.dataset.start)?i:n,0)
  if(index===active)return
  if(active>=0)cues[active].removeAttribute('aria-current')
  cues[index].setAttribute('aria-current','true')
  active=index
 }
 for(const cue of cues)cue.onclick=()=>{
  if(draw)draw.inscribe('')
  current.currentTime=Number(cue.dataset.start)
  refresh()
  play()
 }
 function message(text){
  clearTimeout(toast)
  $('notice').textContent=text;$('notice').hidden=false
  toast=setTimeout(()=>$('notice').hidden=true,3200)
 }
 function show(){
  clearTimeout(timer);stage.classList.remove('hiddenUI')
  if(!current.paused)timer=setTimeout(()=>{if(!$('controls').querySelector(':focus-visible'))stage.classList.add('hiddenUI')},1900)
 }
 function refresh(){
  const t=Math.min(44,current.currentTime)
  selectCue(t)
  seek.value=t;seek.style.setProperty('--at',100*t/44+'%')
  seek.setAttribute('aria-valuetext','44초 중 '+Math.floor(t)+'초')
  $('now').textContent='0:'+String(Math.floor(t)).padStart(2,'0')
  if(current===track&&draw)draw(t)
 }
 function loop(){
  cancelAnimationFrame(raf)
  refresh()
  if(!current.paused)raf=requestAnimationFrame(loop)
 }
 function state(){
  const stopped=current.paused||current.ended
  stage.classList.toggle('idle',stopped)
  $('play').querySelector('path').setAttribute('d',stopped?'M6 3 21 12 6 21Z':'M6 4h3v16H6ZM15 4h3v16h-3Z')
  for(let id of ['play','screen'])$(id).ariaLabel=stopped?'재생':'일시 정지'
  show()
 }
 async function play(){
  if(current.ended||current.currentTime>=43.99)current.currentTime=0
  try{await current.play()}catch(e){if(e.name!=='AbortError')message('재생 버튼을 다시 눌러 주세요.')}
 }
 function toggle(){if(current.paused)play();else current.pause()}
 function swap(live,at=current.currentTime,run=!current.paused){
  if(live&&!draw){
   try{
    draw=createOcean(canvas,innerWidth<700?960:1440)
    draw(at)
   }catch(e){
    message('이 기기에서는 실시간 렌더링을 사용할 수 없습니다. 영상으로 재생해 주세요.')
    return false
   }
  }
  if(current===track&&draw)draw.inscribe('')
  current.pause()
  current=live?track:film
  canvas.hidden=!live;film.hidden=live
  $('webgl').setAttribute('aria-pressed',String(live));$('mp4').setAttribute('aria-pressed',String(!live))
  current.currentTime=at>=43.99?0:at
  state();refresh()
  if(run)play()
  return true
 }
 function mute(){
  film.muted=track.muted=!current.muted
  $('sound').classList.toggle('muted',current.muted)
  $('sound').ariaLabel=current.muted?'소리 켜기':'음소거'
 }
 async function fullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(stage.requestFullscreen)await stage.requestFullscreen()
   else if(current===film&&film.webkitEnterFullscreen)film.webkitEnterFullscreen()
   else stage.classList.toggle('expanded')
  }catch{stage.classList.toggle('expanded')}
  show()
 }
 function encore(){
  if(current===track&&draw)draw.inscribe('')
  $('encore').hidden=false
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  stage.classList.remove('expanded')
 }
 for(let el of [film,track]){
  el.addEventListener('play',()=>{if(el===current){state();loop()}})
  el.addEventListener('pause',()=>{if(el===current){cancelAnimationFrame(raf);state();refresh()}})
  el.addEventListener('seeked',()=>{if(el===current)refresh()})
  el.addEventListener('ended',()=>{if(el===current){state();encore()}})
 }
 film.addEventListener('error',()=>{if(current===film)swap(true)})
 canvas.addEventListener('webglcontextlost',()=>{if(current===track)swap(false);draw=null})
 $('encore').onsubmit=e=>{
  e.preventDefault()
  const word=$('word').value.trim()
  if(!word){$('word').focus();return}
  if(swap(true,23.82,false)){
   draw.inscribe(word)
   play()
  }
 }
 $('play').onclick=toggle
 $('screen').onclick=e=>{
  if(e.pointerType==='touch'&&stage.classList.contains('hiddenUI'))show()
  else toggle()
 }
 $('mp4').onclick=()=>{if(current!==film)swap(false)}
 $('webgl').onclick=()=>{if(current!==track)swap(true)}
 $('sound').onclick=mute;$('full').onclick=fullscreen
 seek.oninput=()=>{current.currentTime=Number(seek.value);refresh();show()}
 stage.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')show()})
 stage.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))show()})
 document.addEventListener('keydown',e=>{
  if(e.target.matches('input:not([type=range]),textarea')||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
  if(e.key===' '&&e.target.matches('button,a'))return
  if(e.key===' '||e.key==='k')toggle()
  else if(e.key==='m')mute()
  else if(e.key==='f')fullscreen()
  else if(e.key==='Escape')stage.classList.remove('expanded')
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   current.currentTime=Math.max(0,Math.min(44,current.currentTime+(e.key==='ArrowLeft'?-5:5)))
   refresh();show()
  }else return
  e.preventDefault()
 })
 film.controls=false;stage.classList.add('ready')
 if(film.error)swap(true)
 selectCue(0);state()
})()
