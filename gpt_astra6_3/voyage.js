(() => {
'use strict'
const $ = id => document.getElementById(id)
const {PI, sin, cos, min, max, abs, pow, exp} = Math
const tau = 2*PI
const mix = (a,b,x) => a+(b-a)*x
const clip = v => min(1,max(0,v))
function ease(x){ x=clip(x); return x*x*(3-2*x) }
const ramp = (v,start,end) => ease((v-start)/(end-start))
function rand(i){ const x = sin(i*275.31+43.5)*45782.77; return x-Math.floor(x) }
const acts = [...document.querySelectorAll('.act')]
const nav = [...document.querySelectorAll('nav a')]
const stage = $('stage'), ocean = $('ocean'), surface = $('surface')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused=reduced.matches, dirty=true, clock=0, last=0, pointerX=0, pointerY=0
let w,h,portrait,centers,stageTop,screenH,progress=0,current=-1,frame=0
const tides=$('tides').getContext('2d'), leaf=$('leaf').getContext('2d')
const score=$('score')
let moon=0,night=false,player
$('palette').onclick=()=>{
 night=!night
 stage.classList.toggle('night',night)
 $('palette').setAttribute('aria-pressed',String(night))
 $('palette').querySelector('span').textContent=night?'노을로 돌아가기':'달빛으로 바꾸기'
 dirty=true
}
// Load the existing YouTube film on demand. A local file has no YouTube referrer.
$('watch').onclick = e => {
 if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
 e.preventDefault()
 stopMusic()
 if(location.protocol==='file:' || !navigator.onLine){
  player=document.createElement('video')
  player.src='Astra-6.3.mp4'
  player.controls=player.playsInline=true
  player.poster='assets/film-still.jpg'
  player.onplay=stopMusic
 }else{
  player=document.createElement('iframe')
  player.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
  player.referrerPolicy='strict-origin-when-cross-origin'
  player.allowFullscreen=true
  player.src='https://www.youtube-nocookie.com/embed/8c7DmQYDiRs?rel=0&autoplay=1&enablejsapi=1'
 }
 player.title='GPT-6.3 Astra 오케스트라 뮤직비디오'
 $('youtube').replaceChildren(player)
 if(player.play) player.play().catch(()=>{})
 player.focus({preventScroll:true})
}
const bars=Array.from({length:40},(_,i)=>{
 const line=document.createElement('i')
 line.style.setProperty('--h', (3+rand(i)*26+6*sin(i/40*PI))+'px')
 document.querySelector('.wave').append(line)
 return line
})
function stopMusic(){
 score.pause()
 $('audio-label').textContent='8초 듣기'
 $('listen').querySelector('use').setAttribute('href','#play')
 bars.forEach(b=>b.classList.remove('lit'))
 dirty=true
}
$('listen').onclick=async()=>{
 if(!score.paused){stopMusic();return}
 if(player?.pause) player.pause()
 player?.contentWindow?.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),'https://www.youtube-nocookie.com')
 $('audio-note').textContent=''
 try{
  score.currentTime=20
  await score.play()
  $('audio-label').textContent='멈추기'
  $('listen').querySelector('use').setAttribute('href','#pause')
 }catch(e){
  stopMusic()
  if(e.name!=='AbortError') $('audio-note').textContent='음원을 열 수 없어요. 위 영상에서 20초부터 들어 보세요.'
 }
}
score.ontimeupdate=()=>{if(score.currentTime>=28)stopMusic()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic()})
function motion(){
 document.body.classList.toggle('paused',paused)
 $('motion').setAttribute('aria-pressed',String(paused))
 const label=paused?'움직임 켜기':'움직임 멈추기'
 $('motion').setAttribute('aria-label','배경 '+label)
 $('motion').querySelector('span').textContent=label
 $('motion').querySelector('use').setAttribute('href',paused?'#play':'#pause')
 dirty=true
}
$('motion').onclick=()=>{paused=!paused;motion()}
reduced.onchange=()=>{paused=reduced.matches;motion()}
motion()
surface.oninput=()=>{
 $('voyage').style.setProperty('--pos',surface.value+'%')
 $('voyage').style.setProperty('--fraction',surface.value/100)
 surface.setAttribute('aria-valuetext','비늘 '+surface.value+'%')
 dirty=true
}
surface.oninput()
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return
 pointerX=e.clientX/innerWidth-.5
 pointerY=e.clientY/innerHeight-.5
},{passive:true})

// Use the film's surface equations, enamel shader and pearls with a new camera.
function createGallery(){
 const T=window.THREE
 const gl=ocean.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
 if(!T || !gl) return null
 const renderer=new T.WebGLRenderer({canvas:ocean,context:gl})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,1,0,1,16000)
 cam.position.z=8000
 const u=value=>({value})
 const shared={time:u(0),light:u(0),mode:u(0),progress:u(0),beat:u(0)}
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,depthTest:false,uniforms:{...shared,sun:u(new T.Vector3()),aspect:u(1),waterline:u(0),finale:u(0),moon:u(0)},
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:oceanGLSL+`
   varying vec2 v;
   uniform float aspect,waterline,finale,moon;
   uniform vec3 sun;
   void main(){
    float t=time*.23,blue=mode;
    vec2 p=v*vec2(aspect,1.);
    float depth=max(.0,waterline-v.y);
    float water=0.;
    if(depth>0.){
     vec2 uv=vec2((p.x-sun.x)*4.,1.2)/(depth+.055);
     water=fb(uv-vec2(t*.76,t*1.45));
     p.y+=depth*2.;
     p+=vec2(.42,.57)*(water-.48)*(.46+depth);
    }
    vec2 q=(p-sun.xy)/sun.z;
    float r=length(q),a=atan(q.y,q.x);
    float haze=fb(p*vec2(2.7,4.7)+t*.17);
    vec3 c=mix(vec3(.033,.018,.022),vec3(.245,.047,.014),exp(-r*r*.38));
    c+=vec3(.22,.065,.017)*exp(-1.65*abs(r-1.))*(.3+haze);
    c+=vec3(.095,.029,.012)*haze*haze;
    float edge=1.-smoothstep(.997,1.004,r);
    vec3 disk=mix(vec3(.53,.016,.012),vec3(1.,.32,.058),sat(.43+q.y*.41+.22*haze));
    disk+=.12*(fb(q*4.-t*.03)-.5);
    disk=mix(disk,vec3(.095,.035,.016)+haze*vec3(.2,.04,.015),light);
    vec3 dusk=mix(vec3(.012,.025,.082),vec3(.018,.24,.39),exp(-.78*r*r));
    dusk+=vec3(.27,.5,.74)*exp(-4.*abs(r-1.))*(.3+haze);
    vec3 lunar=mix(vec3(.22,.57,.88),vec3(.97,.996,1.),sat(.71+q.y*.38-.3*fb(q*3.)));
    c=mix(mix(c,disk,edge),mix(dusk,lunar,edge),moon);
    // Raking light and rippled caustics replace the setting sun below the surface.
    if(blue>.001){
     vec2 b=vec2(p.x-.41*p.y+.02*t,p.y*.21);
     float ray=fb(b*7.)*.78+.22*noise(b*vec2(41.,.92));
     vec3 pool=mix(vec3(.004,.02,.044),vec3(.014,.22,.27),exp(-r*.86));
     pool+=vec3(.24,.8,.84)*sq(sat(ray-.22))*(.1+v.y)*exp(-r*.39);
     float foam=fb(p*vec2(4.8,14.)+vec2(t,.36*t));
     pool+=vec3(.24,.87,.9)*line(foam-.55,.009)*smoothstep(.68,1.04,v.y)*.42;
     c=mix(c,pool,blue);
    }
    float rays=pow(sat(.5+.5*cos(282.*a+t)),8.)*smoothstep(1.03,1.12,r)*exp(-3.9*abs(r-1.1));
    float rings=line(r-1.,.0025)+.52*line(r-1.024,.001)+.48*line(r-1.155,.001);
    float glint=.55+.34*sin(4.*a+t+.2);
    c+=mix(gold(.71+glint*.27),vec3(.64,.92,1.),moon)*(rings*.79+rays*.5*glint)*(1.-.81*blue);
    // Long, gold-edged cloud banks.
    float bank=fb(p*vec2(1.44,11.5)+vec2(t*.074,1.43))+.07*sin(4.*p.x);
    float contour=.54*line(bank-.71,.003)+.25*line(bank-.734,.002);
    float behind=smoothstep(.23,.62,v.x);
    c+=vec3(1.,.62,.22)*(contour+.084*smoothstep(.7,.73,bank))*(1.-blue)*(.1+.84*smoothstep(.56,1.32,r))*(.12+.88*behind);
    if(depth>0.){
     vec3 refl=c*(.06+.77*smoothstep(.38,.8,water));
     refl+=mix(gold(.84),vec3(.68,.9,1.),moon)*smoothstep(.57,.79,water)*(.32+.93*exp(-sq(q.x)));
     c=mix(c,refl,1.-blue);
    }
    float quiet=smoothstep(.07,.32,v.y)*(1.-smoothstep(.58,.75,v.y));
    if(aspect<.91)c*=1.-.97*smoothstep(.0,.093,depth);
    if(aspect>1.)c*=1.-.54*(1.-blue)*(1.-smoothstep(.24,.55,v.x))*(1.-finale);
    c*=1.-finale*(1.-quiet)*.83;
    c*=.71+.36*smoothstep(.0,.5,v.y);
    c+=(hash(gl_FragCoord.xy)-.5)*.037;
    gl_FragColor=vec4(c,1.);
   }`
 }))
 sky.frustumCulled=false
 sky.renderOrder=-1
 scene.add(sky)
 const {fishVS,fishFS,rig}=fishModel(T)
 const fish=new T.Mesh(rig(72),new T.ShaderMaterial({
  vertexShader:fishVS,fragmentShader:fishFS,side:T.DoubleSide,defines:{EXHIBIT:1},
  uniforms:{...shared,amp:u(.74),phase:u(.3),style:u(0),moon:u(0),study:u(new T.Vector2())}
 }))
 fish.frustumCulled=false
 scene.add(fish)
 const sphere=new T.SphereGeometry(1,64,48)
 const pearls=Array.from({length:4},(_,i)=>{
  const orb=new T.Mesh(sphere,new T.ShaderMaterial({...pearlModel(),uniforms:{...shared,red:u(i===3?1:0)}}))
  scene.add(orb)
  return orb
 })
 return {
  resize(){
   const dpr=min(devicePixelRatio,1.75,Math.sqrt(2450000/(w*h)))
   renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false)
   cam.right=w;cam.top=h;cam.updateProjectionMatrix()
   sky.material.uniforms.aspect.value=w/h
  },
  draw(s,t,dx,dy,play){
   const {blue,music,end,x,y,size,ang}=s
   shared.time.value=t
   shared.mode.value=blue
   shared.light.value=ramp(progress,1.15,1.9)*(1-end*.68)
   const skyU=sky.material.uniforms
   skyU.sun.value.set(mix(x,w*.5,end)/h,1-mix(y,h*.56,end)/h,mix(size*.402,min(w*.375,h*.42),end)/h)
   skyU.waterline.value=mix(portrait?(h<670?.62:.57)-.22*s.turnFocus:.158,.071,end)
   skyU.finale.value=end
   skyU.moon.value=moon*(1-ramp(progress,.14,.52))
   const unit=size*mix(1,.49,music)*(1-end)/3.85
   const turn=PI*(1+ramp(progress,.24,.78)-ramp(progress,1.23,1.76))+.14*sin(t*.45)+.32*dx
   const pitch=ang+.095*sin(t*.73)-dy*.16
   const offset=.84*unit*cos(turn)
   fish.visible=unit>.1
   fish.scale.setScalar(unit)
   fish.position.set(x+offset+dx*size*.07,h-y+offset*sin(pitch)+sin(t*.79)*size*.024-dy*size*.08-music*size*.205,0)
   fish.rotation.set(.075*sin(t*.52),turn,pitch,'ZYX')
   fish.material.uniforms.style.value=progress<.51?(night?2:0):1
   fish.material.uniforms.moon.value=skyU.moon.value
   fish.material.uniforms.study.value.set((fish.position.x-offset+size*(surface.value/100-.5)*1.26)*ocean.width/w,blue)
   const notes=[0,.5,1,3]
   pearls.forEach((orb,i)=>{
    const dt=play-notes[i]
    const rise=play<0?1:ramp(dt,0,.42)
    const pulse=dt<0||paused?0:exp(-dt*4.2)
    orb.visible=music>.005
    const xx=x+size*(i-1.5)*.205
    const yy=h-y+size*(.065+.065*sin(i*1.5+.4)+.019*cos(t*1.18+i)-.15*(1-rise)+.055*pulse)
    orb.position.set(xx,yy,50)
    orb.scale.setScalar(size*(i===3?.091:.076)*music*(.29+.71*rise+.18*pulse))
   })
   renderer.render(scene,cam)
  }
 }
}

// Copperplate currents along the sides of the cinema and across the final scene.
function currents(ctx,width,height,t,amount,low){
 ctx.save()
 const gold=ctx.createLinearGradient(0,0,width,0)
 for(const [at,color] of [[0,'#ffbd5b'],[.16,'#be5418'],[.46,'#ffd892'],[.72,'#ae4819'],[1,'#ffc967']]) gold.addColorStop(at,color)
 ctx.strokeStyle=gold
 const count=low?24:46
 for(let j=0;j<2;j++){
  for(let i=0;i<count;i++){
   const a=i/count
   ctx.globalAlpha=amount*(.12+.53*pow(cos(a*4+j+.5*t),4))*(i%6===0?1:.67)
   ctx.lineWidth=i%9===0?1.1:.64
   ctx.beginPath()
   for(let k=0;k<=125;k++){
    const x=k/125, phase=.45*t+j*PI+.94*a
    const arc=sin(6*x+phase)*.105+sin(13*x+1.63*phase)*.063
    const y=low?.8+.14*j+.111*a+.35*arc:
     .28+j*.22+.23*a+arc+.11*sin(9*x+1.3*j+t*.18-a*2.5)+.15*sin(x*PI)
    ctx.lineTo(x*width,y*height)
   }
   ctx.stroke()
  }
 }
 ctx.restore()
}
function flecks(ctx,width,height,t,count,strength){
 ctx.save()
 for(let i=0;i<count;i++){
  const f=rand(i+77),a=rand(i+50)*tau+t*(.25+f*.4)
  const x=width*((rand(i+10)+t*.004*f)%1),y=height*((rand(i+324)+1-(t*(.006+.008*f))%1)%1)
  const l=.45+3.7*pow(f,5)
  ctx.globalAlpha=(.32+.65*pow(sin(a),2))*strength
  ctx.fillStyle=i%5?'#ffc369':'#fff5c9'
  ctx.translate(x,y);ctx.rotate(a)
  if(i%17===0){
   ctx.beginPath()
   for(let k=0;k<8;k++){
    const r=k%2?l*.55:l*3
    ctx.lineTo(r*cos(k*PI/4),r*sin(k*PI/4))
   }
   ctx.fill()
  }else ctx.fillRect(-l,-l*.5,l*1.8,l*cos(a)*1.15)
  ctx.rotate(-a);ctx.translate(-x,-y)
 }
 ctx.restore()
}

// A small gilded fish has a moving tail and a separate enamel body.
const tail=new Path2D('M-.04 0 C-.24 -.06 -.45 -.42 -.78 -.32 Q-.67 -.16 -.76 -.08 Q-.86 .01 -.77 .14 L-.8 .32 Q-.53 .41 -.04 0Z')
const body=new Path2D('M-.2 0 Q.02 -.17 .21 -.09 Q.41 -.013 .22 .079 Q.065 .16 -.2 0Z M.09 -.08 Q-.05 -.23 -.36 -.18 Q-.28 -.07 -.14 -.02Z M.04 .06 Q-.05 .21 -.34 .2 Q-.24 .09 -.12 .025Z')
function minnow(c,x,y,size,a,phase,pale){
 c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
 c.fillStyle=pale?'#ffd288':'#ffa62c'
 c.save();c.scale(.85+.15*sin(phase),1);c.transform(1,.19*sin(phase),0,1,0,0)
 c.fill(tail)
 c.strokeStyle=pale?'#fff6da':'#ffdb70';c.lineWidth=.026
 c.beginPath()
 for(let i=-2;i<=2;i++){c.moveTo(-.08,0);c.quadraticCurveTo(-.54,i*.165,-.76,i*.146)}
 c.stroke();c.restore()
 c.fillStyle=pale?'#fff2c7':'#ffdc64';c.fill(body)
 c.fillStyle='#56290c';c.fillRect(.17,-.046,.045,.045)
 c.restore()
}
const mask=document.createElement('canvas')
mask.width=1000;mask.height=400
const ink=mask.getContext('2d',{willReadFrequently:true})
let word='Astra',targets=[],prior=[],changed=-10,fishLength=16
function arrange(text){
 const face='820 350px Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif'
 ink.clearRect(0,0,1000,400)
 ink.font=face
 ink.textAlign='center'
 const box=ink.measureText(text)
 const height=box.actualBoundingBoxAscent+box.actualBoundingBoxDescent
 const width=box.actualBoundingBoxLeft+box.actualBoundingBoxRight
 const scale=min(900/max(width,1),340/max(height,1))
 ink.save()
 ink.translate(500,200);ink.scale(scale,scale)
 ink.fillStyle='#ffc366'
 ink.fillText(text,(box.actualBoundingBoxLeft-box.actualBoundingBoxRight)/2,(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2)
 ink.restore()
 const data=ink.getImageData(0,0,1000,400).data, dots=[]
 for(let i=0;i<400000;i+=2)if(data[i*4+3]>90)dots.push(i)
 if(!dots.length)return false
 fishLength=min(30,Math.sqrt(dots.length*2/324)*1.06)
 // Evenly cover thin strokes and disconnected Hangul consonants.
 const next=[]
 for(let i=0;i<324;i++){
  let best=-1,point
  for(let n=0;n<18;n++){
   const id=dots[Math.floor(dots.length*rand(i*20+n))]
   const x=id%1000-500,y=Math.floor(id/1000)-200
   let dist=1e6
   for(const p of next)dist=min(dist,(p.x-x)**2+(p.y-y)**2)
   if(dist>best){best=dist;point={x,y}}
  }
  next.push(point)
 }
 prior=targets;targets=next;word=text
 $('inscription').textContent='물고기 324마리가 그리는 글자, '+text
 dirty=true
 return true
}
arrange(word)
document.fonts.ready.then(()=>{arrange(word);measure()})
$('word').oninput=()=>{$('word').setCustomValidity('')}
$('inscribe').onsubmit=e=>{
 e.preventDefault()
 const input=$('word')
 if(!input.value.trim()||!arrange(input.value.trim())){
  input.setCustomValidity('물고기가 그릴 글자를 입력해 주세요.')
  input.reportValidity()
  return
 }
 input.blur();changed=clock
 if(innerWidth<700)$('encore').scrollIntoView({behavior:'instant'})
}
function lettering(t,end){
 const scale=min(w*.775/1000,h*.3/400)
 const W=scale*1000,H=scale*400
 const x=w*.5,y=h*(portrait?.54:.55)
 const form=ramp(end,.09,.93)
 const cycle=paused?1:ramp(t-changed,0,1.75)
 const solid=form*ramp(cycle,.45,1)
 leaf.save()
 leaf.globalAlpha=solid*.92
 leaf.shadowColor='#f9600f';leaf.shadowBlur=26
 leaf.drawImage(mask,x-W/2,y-H/2,W,H)
 leaf.restore()
 for(let i=0;i<targets.length;i++){
  const f=rand(i+456),dir=i%2?1:-1,phase=rand(i)*tau
  const u=(i/324+t*.049)%1
  const fromX=dir*(u-.5)*w*1.2
  const fromY=(sin(u*7+t*.29)*.077+.116+(f-.5)*.13)*h*dir
  const prev=prior[i]||targets[i],p=targets[i]
  const arc=sin(PI*cycle)
  const destX=mix(prev.x,p.x,cycle)*scale+cos(phase)*arc*w*.34
  const destY=mix(prev.y,p.y,cycle)*scale+sin(phase)*arc*h*.27
  const xx=x+mix(fromX,destX,form)+sin(t*.9+phase)*scale*2
  const yy=y+mix(fromY,destY,form)+cos(t*.76+phase)*scale*2
  const angle=mix(dir>0?0:PI,phase,form)+.18*sin(phase+t)
  const len=mix(min(w,h)*.033,max(2.6,fishLength*scale),form)*(.57+.85*f)
  minnow(leaf,xx,yy,len,angle,t*3+i,i%3===0)
 }
}
function ensemble(s,play,t){
 const group=ramp(play,3.87,4.56)*ramp(play,8,7.6)
 if(!group)return
 leaf.save()
 leaf.globalAlpha=group*s.music
 for(let i=0;i<324;i++){
  const dir=i%2?1:-1,depth=rand(i),u=(i/324+.074*play)%1
  const k=6*u+play*.61+dir
  const x=s.x+dir*(u-.5)*s.size*1.47
  const y=s.y+dir*(.27+.066*sin(k)+.118*(depth-.5))*s.size
  leaf.globalAlpha=group*s.music*(portrait?1:ramp(x/w,.4,.51))
  minnow(leaf,x,y,s.size*(.014+.024*depth),.27*cos(k)+(dir<0?PI:0),i+t*4,i%2)
 }
 leaf.restore()
}

// Tab navigation brings an entire chapter into view before exposing its controls.
for (const act of acts)act.addEventListener('focusin',e=>{
 if(e.target.matches(':focus-visible') && abs(act.getBoundingClientRect().top)>h*.25)
  act.scrollIntoView({behavior:'instant'})
})
let gallery
try{gallery=createGallery()}catch(e){console.warn('3D 장면을 열 수 없습니다.',e)}
function fallback(){
 gallery=null
 document.body.classList.add('flat')
 ocean.hidden=true
 dirty=true
}
if(!gallery)fallback()
ocean.addEventListener('webglcontextlost',fallback)
function fit(ctx,width,height){
 const ratio=min(devicePixelRatio,1.8,Math.sqrt(2450000/(width*height)))
 ctx.canvas.width=Math.round(width*ratio)
 ctx.canvas.height=Math.round(height*ratio)
 ctx.setTransform(ratio,0,0,ratio,0,0)
}
function measure(){
 w=stage.clientWidth
 h=stage.clientHeight
 screenH=$('cinema').clientHeight
 stageTop=$('voyage').getBoundingClientRect().top+scrollY
 portrait=matchMedia('(max-aspect-ratio:9/10),(max-width:680px) and (orientation:portrait)').matches
 centers=acts.map(el=>el.getBoundingClientRect().top+scrollY+(el.offsetHeight-h)/2)
 fit(tides,w,screenH);fit(leaf,w,h)
 gallery?.resize()
 position()
}
function position(){
 if(!centers)return
 const pos=scrollY
 progress=0
 for(let i=1;i<centers.length;i++)progress+=clip((pos-centers[i-1])/(centers[i]-centers[i-1]))
 const index=Math.round(progress)
 if(index!==current){
  current=index
  nav.forEach((el,i)=>{
   if(i===current)el.setAttribute('aria-current','step')
   else el.removeAttribute('aria-current')
  })
  $('still').dataset.act=current
  if(index!==2)stopMusic()
 }
 for(let i=0;i<acts.length;i++){
  const el=acts[i].querySelector('.copy')
  const offset=(centers[i]-pos)/h
  const visible=ramp(abs(offset),.495,.32)
  el.style.setProperty('--vis',(i===0&&offset>0)||(i===3&&offset<0)?1:visible)
  const shift=portrait?.84:.52
  el.style.setProperty('--lift',((i===0&&offset>0)||(i===3&&offset<0)?0:-clip(abs(offset))*Math.sign(offset)*h*shift)+'px')
  el.style.pointerEvents=visible>.1?'auto':'none'
 }
 dirty=true
}
let dx=0,dy=0
function draw(t){
 const play=score.paused?-1:score.currentTime-20
 if(play>=8)stopMusic()
 if(play>=0)bars.forEach((el,i)=>el.classList.toggle('lit',i<=play*5))
 moon=paused?Number(night):mix(moon,Number(night),.11)
 const p=paused?Math.round(progress):progress
 const a=ramp(p,.16,.84),b=ramp(p,1.16,1.84),end=ramp(p,2.24,2.83)
 const size=portrait?min(w*.88,h*(h<670?.416:.472)):min(w*.496,h*.798)
 const x=portrait?w*.5:w*(.718-.439*a+.429*b)
 const turnFocus=portrait && p<2 ? pow(sin(p*PI),32) : 0
 const y=portrait?h*((h<670?.213:.245)+.009*a+.007*b+.22*turnFocus):h*(.459-.009*a-.015*b-.09*sin(p*PI))
 const scene={blue:a-b,music:b*(1-end),end,x,y,size,turnFocus,ang:-.083*cos(PI*p)}
 dx=mix(dx,paused?0:pointerX,.085)
 dy=mix(dy,paused?0:pointerY,.085)
 gallery?.draw(scene,t,dx,dy,play)
 leaf.clearRect(0,0,w,h)
 flecks(leaf,w,h,t,portrait?92:208,.82)
 if(end>0){
  currents(leaf,w,h,t,end*.42,true)
  leaf.save();leaf.globalAlpha=ramp(end,0,.37)
  lettering(t,end);leaf.restore()
 }
 if(play>=0)ensemble(scene,play,t)
}
function tick(now){
 requestAnimationFrame(tick)
 if(!dirty && ((paused && score.paused)||now-last<1000/42))return
 const delta=min(.065,(now-last)*.001)
 last=now
 if(!paused)clock+=delta
 if(scrollY<screenH && (dirty||now-frame>48)){
  frame=now
  tides.clearRect(0,0,w,screenH)
  currents(tides,w,screenH,clock,1,false)
  flecks(tides,w,screenH,clock,portrait?54:240,.88)
 }
 if(scrollY+innerHeight>=stageTop-160)draw(clock)
 dirty=false
}
let updating=false
window.addEventListener('scroll',()=>{
 if(updating)return
 updating=true
 requestAnimationFrame(()=>{position();updating=false})
},{passive:true})
window.addEventListener('resize',measure)
new ResizeObserver(measure).observe($('voyage'))
measure()
requestAnimationFrame(tick)
})()
