// Shared by the film renderer and the scrollable portrait.
const oceanGLSL=`
 uniform float time,beat,mode,progress,light;
 #define PI 3.14159265
 #define TAU 6.28318531
 float sat(float x){return clamp(x,0.,1.);}
 float sq(float x){return x*x;}
 float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float fb(vec2 p){return noise(p)*.52+noise(p*2.07)*.27+noise(p*4.11)*.14+noise(p*8.5)*.07;}
 vec3 gold(float h){
  return mix(mix(vec3(.29,.081,.021),vec3(1.,.605,.164),sat(h*1.7)),vec3(1.,1.,.855),sat((h-.55)*2.35));
 }
 float line(float x,float w){return 1.-smoothstep(w,w+max(.00001,min(fwidth(x),max(w*3.,.012))),abs(x));}
 `
function fishModel(T){
 const main=oceanGLSL
 const fishVS=`
 uniform float time,phase,amp;
 varying vec3 local,viewP;
 varying vec2 st;
 varying float part;
 attribute float piece;
 void main(){
  float u=uv.x,v=uv.y,k=piece;
  float t=time*2.84+phase;
  float x,y,z;
  if(k<.5){
   float a=v*6.2831853;
   x=2.*u-1.;
   float r=.49*sqrt(max(0.,1.-x*x))*(.94+.29*x-.15*x*x)*smoothstep(-1.34,-.31,x);
   y=r*sin(a)+.027*sin(x*3.);
   z=r*.723*cos(a);
  }else{
   float f=v*2.-1.;
   float ripple=.5+.5*sin(17.*f+3.*u-t);
   if(k<1.5){
    float a=f*(1.27+.15*sin(t*.54+u));
    float l=1.74+.28*sin(3.*a-t*.41)+.13*sin(8.*a+t*.65)+.025*cos(55.*a);
    x=-.82-u*l*cos(a*.7);
    y=.09*f+u*l*.84*sin(a)+.18*u*u*sin(t*.68+4.*u+f*3.);
    z=.28*u*sin(t*.8-4.*u+f*6.)+.07*u*sin(17.*f+2.*u-t);
   }else if(k<3.5){
    float side=k<2.5?1.:-1.;
    x=.38-v*1.24-u*(.7+.56*v+.26*sin(v*4.+t*.63));
    y=side*(.4*(1.-v*v)+u*(.14+.62*sin(v*3.14159)+.08*sin(v*23.-t))*(side<0.?.8:1.));
    z=u*(.21*sin(v*7.+t*.7)+.07*ripple);
   }else{
    float side=k<4.5?1.:-1.;
    x=.37-u*(.98+.26*sin(v*3.14)+.15*sin(t*.6+f))-.12*v;
    y=-.07-.12*v+u*(.43*f-.56+.16*sin(t*.95+4.*u+f));
    z=side*(.264+u*(.48+.22*sin(t+5.*u+f*2.)));
   }
  }
  local=vec3(x,y,z);part=k;st=uv;
  float h=max(.0,.63-x);
  z+=amp*h*(.198*sin(2.52*x-t)+.065*sin(x*4.6-t*1.33));
  y+=amp*h*.052*cos(3.2*x-.71*t);
  vec4 mv=modelViewMatrix*vec4(x,y,z,1.);
  viewP=mv.xyz;
  gl_Position=projectionMatrix*mv;
 }`
 const fishFS=main+`
 varying vec3 local,viewP;
 varying vec2 st;
 varying float part;
 uniform float phase,style;
 #ifdef EXHIBIT
 uniform vec2 study; uniform float moon;
 #endif
 vec3 lacquer(float x){
   if(style==1.)return mix(vec3(.172,.054,.015),vec3(1.,.757,.258),sat(x));
   if(style==2.)return mix(vec3(.005,.009,.043),vec3(.02,.285,.394),sat(x));
   if(style==3.)return mix(vec3(.27,.051,.034),vec3(1.,.928,.775),sat(x));
   return mix(vec3(.195,.002,.052),vec3(1.,.133,.026),sat(x));
 }
 void main(){
  float t=time+phase;
  vec3 N=normalize(cross(dFdx(viewP),dFdy(viewP)));
  vec3 V=normalize(-viewP);
  vec3 R=reflect(-V,N);
  float rim=1.-sat(dot(N,V));
  vec2 p=local.xy;
  float u=st.x,v=st.y;
  float l=.32+.38*N.y+.19*N.x+.26*N.z;
  float gl=sq(sat(.5+.5*cos(8.*R.y+2.*R.x+1.5*sin(t))))+.4*rim;
  vec3 c;
  if(part<.5){
   // Overlapping enamel scales, individually engraved and edged.
   vec2 q=vec2(u*16.+.47*cos(v*TAU),v*22.);
   vec2 best=vec2(0.);float m=10.;vec2 id=vec2(0.);
   for(int j=0;j<2;j++){
    float col=floor(q.x)+float(j);
    vec2 b=vec2(col,floor(q.y+col*.5)-col*.5+.5);
    vec2 f=q-b; f.x+=.22;
    float d=length(f);
    if(d<m){m=d;best=f;id=b;}
   }
   float rand=hash(id);
   float flick=pow(sat(.5+.5*sin(q.x*.91+q.y*.61+t*3.+rand*1.7)),7.);
   float arc=length(vec2(best.x-.16,best.y*.86));
   float edge=line(arc-.48,.016);
   float mask=1.-smoothstep(.19,.35,p.x-.27*p.y*p.y);
   float h=l+.12*sin(p.x*6.+p.y*8.)+.24*gl+.27*flick;
   c=lacquer(h-.13);
   vec3 scale=lacquer(h+.17*rand-.38*arc);
   scale+=gold(flick*.75+.19)*(.47*flick+.085*sin(arc*80.));
   scale=mix(scale,gold(.28+.6*flick+.26*l),edge*.82);
   c=mix(c,scale,mask);
   float gill=length((p-vec2(.688,.091))*vec2(.84,1.));
   float lines=line(gill-.347,.008)+line(gill-.365,.002)+line(gill-.382,.001);
   c=mix(c,gold(.55+.48*gl),sat(lines)*(1.-smoothstep(.35,.6,p.x)));
   // Glazed eye with a reflected crescent.
   vec2 e=(p-vec2(.649,.096))/.108;
   float r=length(e),a=atan(e.y,e.x);
   vec3 iris=gold(.52+.21*sin(38.*a+2.*sin(11.*r))+.26*sin(9.*r+t)+.11*sin(103.*a));
   iris=mix(iris,vec3(.014,.011,.022),sat(line(r-.94,.047)+line(r-.81,.019)+line(r-.61,.019)));
   iris=mix(iris,vec3(.006,.016,.021)+vec3(.01,.043,.055)*r,(1.-smoothstep(.59,.61,r)));
   // Reflections of the eclipse on a glass pupil.
   iris+=gold(.65)*(.4*line(r-.48,.006)+.27*line(r-.456,.002))*smoothstep(-.07,.3,-e.y);
   iris+=vec3(.98,.98,.9)*((1.-smoothstep(.105,.129,length(e-vec2(-.37,.32))))+.75*(1.-smoothstep(.04,.06,length(e-vec2(-.21,.435)))));
   c=mix(c,iris,(1.-smoothstep(1.01,1.045,r))*smoothstep(.07,.13,abs(local.z)));
   float mouth=p.y+.026-.21*pow(max(0.,1.-p.x),.55);
   c=mix(c,vec3(.12,.015,.009),line(mouth,.005)*smoothstep(.84,.94,p.x));
   c+=vec3(.94,.71,.48)*pow(gl*.86,6.)*.25*(.45+.55*smoothstep(.94,1.05,r));
  }else{
   float x=v*(part<1.5?48.:26.);
   float rib=fract(x);
   float thread=.5+.5*sin(x*TAU*3.+.6*cos(u*8.))*(1.-smoothstep(.05,.27,fwidth(x)));
   float fold=.5+.5*sin(33.*v+4.*u+sin(t*1.7+v*7.));
   float fade=.58+.42*cos(u*5.+3.*v+t);
   float vein=mix(line(rib-.5,.034),.10,smoothstep(.14,.72,fwidth(x)));
   vec3 base=lacquer(.13+.58*l+.28*fold+.22*gl);
   c=base*(.72+.28*thread)+gold(.6)*(.14*gl+.035*thread+.12*fold);
   float trim=smoothstep(.88,.98,u)*(.39+.52*fold)+line(u-.914,.006)+line(u-.991,.009)+line(v-.006,.005)+line(v-.994,.005);
   c=mix(c,gold(.41+.26*fold+.3*gl+.17*sin(24.*u+4.*t)),sat(trim+vein*.79+.16*thread*fade));
   c+=gold(.82)*(.16*pow(gl*.92,5.)+.11*rim);
  }


  #ifdef EXHIBIT
  c=mix(c,c.bgr*vec3(.94,1.12,1.13),.33*moon);
  float cut=gl_FragCoord.x-study.x;
  vec2 mesh=st*vec2(part<.5?32.:15.,part<1.5?38.:20.);
  vec2 grid=abs(fract(mesh+.5)-.5)/max(fwidth(mesh),vec2(.001));
  float thread=1.-smoothstep(.15,1.,min(grid.x,grid.y));
  vec3 blue=vec3(.01,.07,.108)+vec3(.06,.16,.16)*gl;
  vec3 cage=mix(blue,vec3(.54,.97,1.),thread*(.4+.6*l));
  c=mix(c,cage,study.y*smoothstep(-2.,2.,cut));
  c+=study.y*vec3(.95,.88,.52)*exp(-abs(cut)*.35);
  #endif
  gl_FragColor=vec4(c,1.);
 }`
 function rig(detail){
  let uv=[],piece=[],idx=[]
  for(let i=0;i<6;i++){
   const w=i===0?detail:detail/2,h=i===1?detail*2:detail,off=piece.length
   for(let j=0;j<=h;j++)for(let k=0;k<=w;k++){
    uv.push(k/w,j/h);piece.push(i)
    if(j<h&&k<w){let a=off+j*(w+1)+k;idx.push(a,a+1,a+w+1,a+1,a+w+2,a+w+1)}
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(piece.length*3),3))
  g.setAttribute('piece',new T.Float32BufferAttribute(piece,1));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  return g
 }
 return {fishVS,fishFS,rig}
}
function pearlModel(){
 const main=oceanGLSL
 return {vertexShader:`
   varying vec3 n;
   void main(){ n=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
   fragmentShader:main+`
   uniform float red;
   varying vec3 n;
   void main(){
    vec3 v=normalize(n);
    float a=atan(v.y,v.x),z=max(0.,v.z);
    vec3 l=normalize(vec3(-.47+.13*sin(time*3.),.55,.8));
    float h=sat(dot(v,l)),f=fb(v.xy*2.+.25*time);
    float edge=pow(1.-z,2.);
    vec3 body=mix(vec3(.014,.071,.092),vec3(.53,.009,.003),red);
    vec3 c=body*(.36+f*.78+1.6*h*h);
    float arc=sat(.5+.5*cos(a+1.05+.27*sin(time*2.)));
    c+=gold(.6+.25*sin(a*3.+time))*(edge+.58*pow(arc,4.)*exp(-sq(6.*(z-.55))));
    c+=vec3(1.,.81,.53)*(.59*pow(h,12.)+1.5*pow(h,105.));
    c+=gold(.86)*(.8*line(z-.26,.025)+.35*line(z-.37,.009));
    c+=vec3(.45,.76,.93)*pow(sat(dot(v,normalize(l+vec3(.28,.04,.08)))),480.);
    gl_FragColor=vec4(c,1.);
   }`}
}

// 물음고기  •  all rigs are evaluated from absolute score time.
function createOcean(canvas, width=1280) {
 const T=THREE, pi=Math.PI, {sin,cos,pow,exp}=Math, tau=2*pi
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:"high-performance"})
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(36.86989765,16/9,.03,120)
 const screen=new T.Scene(), plane=new T.PlaneGeometry(2,2)
 const target=new T.WebGLRenderTarget(width,width*9/16,{samples:width>=1920?4:0})
 renderer.setSize(width,width*9/16,false)
 const U=value=>({value}),time=U(0),beat=U(0),mode=U(0),progress=U(0),light=U(0)
 const globals={time,beat,mode,progress,light}
 const main=oceanGLSL
 const pass=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`
 function quad(layer,fs,uniforms){
  const m=new T.Mesh(plane,new T.ShaderMaterial({vertexShader:pass,fragmentShader:main+'varying vec2 v;'+fs,uniforms:{...globals,...uniforms},depthTest:false,depthWrite:false}))
  m.frustumCulled=false;m.renderOrder=-1000;layer.add(m);return m
 }
 quad(screen,`
 uniform sampler2D src;
 void main(){
  vec2 d=v-.5; float r=dot(d,d);
  vec2 uv=v+d*r*(.009+.012*beat);
  vec3 c=texture2D(src,uv).rgb;
  vec2 shift=d*(.001+.003*beat)*r*3.;
  c.r=texture2D(src,uv+shift).r;c.b=texture2D(src,uv-shift).b;
  vec3 b=vec3(0.);
  for(int i=0;i<12;i++){
   float a=float(i)*2.39996;vec2 p=vec2(cos(a)*.5625,sin(a))*(.001+.0017*float(i));
   b+=max(texture2D(src,uv+p).rgb-.72,vec3(0.));
  }
  c=c*(1.04-.51*r)+b*.048;
  c=mix(c,c*c*(3.-2.*c),.16);
  c+=(hash(gl_FragCoord.xy+floor(time*60.))-.5)*.033;
  gl_FragColor=vec4(c+vec3(1.,.68,.37)*light,1.);
 }`,{src:U(target.texture)})
 // A vermilion eclipse, engraved cloud bands, and their reflection.
 quad(scene,`
 vec3 sky(vec2 p){
  bool day=mode==0.||mode==4.||mode==8.;
  bool red=mode==2.||mode==6.;
  vec2 q=p-vec2(mode==0.?1.16-progress*.99:0.,mode==8.?.05:.0);
  float r=length(q), a=atan(q.y,q.x);
  float rad=mode==0.?.75+.63*progress*progress:mode==8.?1.14:.76+.005*beat;
  vec3 c=day?mix(vec3(1.,.902,.696),vec3(.87,.635,.39),sat(.55*p.y+.12)):
   red?mix(vec3(1.,.21,.044),vec3(.42,.0,.045),sat(r*.51)):
   mix(vec3(.055,.17,.2),vec3(.009,.015,.048),sat(r*.72));
  if(mode==4.)c=mix(vec3(.028,.407,.55),vec3(.003,.016,.085),sat(r));
  if(mode==5.||mode==9.)c=mix(vec3(.105,.055,.055),vec3(.018,.014,.025),sat(r*.75));
  float cloud=fb(p*vec2(2.3,5.2)+vec2(time*.12,1.2));
  c+=vec3(.13,.1,.075)*(cloud-.55);
  float d=r-rad;
  if(mode!=5.&&mode!=9.&&mode!=4.){
   vec3 sun=day?mix(vec3(.73,.014,.034),vec3(1.,.285,.063),sat(p.y+.51)):
    red?vec3(.062,.022,.066):mode==1.?vec3(.012,.022,.023):vec3(.98,.52,.137);

   sun+=(fb(q*7.)-.5)*.12;
   if(mode==7.)sun=mix(vec3(.53,.018,.025),vec3(1.,.31,.062),sat(q.y*.59+.54))+.05*(cloud-.5);
   c=mix(c,sun,1.-smoothstep(-.002,.003,d));
   float rim=line(d-.024,.0026)+line(d-.035,.0006)+line(d-.107,.001);
   float ray=pow(.5+.5*sin(a*280.+time*1.4),12.)*smoothstep(.01,.09,d)*exp(-3.*abs(d-.08));
   if(mode==7.)ray=0.;
   c=mix(c,gold(.76+.21*sin(6.*a+time)),sat(rim*.83+ray*.6));
   if(mode==1.)c+=vec3(.145,.045,.022)*exp(-6.*abs(d));
  }
  if(mode==9.){
   // A thin revolving aureole behind the title.
   float ring=1.096+.015*sin(time*1.57);
   float phase=a+.08*time;
   float rays=pow(.5+.5*cos(phase*240.),5.)*exp(-5.*abs(r-ring));
   float edge=line(r-ring,.0016)+.42*line(r-ring-.028,.0007);
   c+=vec3(.18,.055,.008)*exp(-5.*abs(r-ring));
   c+=gold(.62+.18*cos(a*6.+time))*(.27*rays+.74*edge)*smoothstep(.68,.99,r);
   return c;
  }
  if(mode==5.||mode==6.)return c;
  if(mode==4.){
   // Sunlight filtered by waves, seen from below the surface.
   float water=fb(vec2(p.x*2.-p.y*.56+time*.12,p.y*.35+time*.035));
   c*=.74;
   float shaft=fb(vec2(5.2*p.x-1.9*p.y+time*.14,p.y*.38+time*.05));
   c+=vec3(.11,.42,.43)*(.55*smoothstep(.33,.83,water)+.45*smoothstep(.45,.82,shaft))*(.75+.55*p.y);
   float caustic=fb(vec2(2.9*p.x+.26*time,6.*p.y-.24*time));
   c+=vec3(.22,.63,.71)*smoothstep(.54,1.,p.y)*(.45*line(caustic-.57,.013)+.15*line(caustic-.6,.007));
   return c;
  }
  // contour lines travel over the cloud banks like gold leaf
  float m=fb(p*vec2(1.28,6.)+vec2(.24*time,2.));
  float h=m+.15*abs(p.x)-.09*p.y;
  float ink=smoothstep(.72,.74,h);
  vec3 tint=day?vec3(1.,.91,.744):red?vec3(.45,.022,.046):vec3(.024,.066,.085);
  c=mix(c,tint,ink*(.42+.48*sat(r)));
  c=mix(c,gold(.73+.2*cos(p.x*4.)),sat(line(h-.74,.003)+.5*line(h-.775,.001))*.78);
  return c;
 }
 void main(){
  vec2 p=(v-.5)*vec2(3.55555,2.);
  float horizon=mode==0.?-.61+.16*progress:mode==8.?-.48:mode==2.?0.:-1.2;
  float y=horizon-p.y;
  if(mode==2.)p.y=abs(p.y)-.44;
  float w=0.;
  if(y>0.){
   vec2 u=vec2(p.x*4.6,21.)/(.3+y);
   w=fb(u-vec2(time*2.,time*1.5));
   p+=vec2(.105,.22)*(w-.51)*(.5+2.*y);
   if(mode!=2.)p.y=2.*horizon-p.y;
  }
  vec3 c=sky(p);
  if(y>0.){
   if(mode!=2.)c=mix(vec3(.009,.031,.055),c,.12+.56*smoothstep(.36,.72,w));
   c+=gold(.87)*smoothstep(.565,.77,w)*(.25+.98*exp(-sq(2.2*p.x)));
  }
  gl_FragColor=vec4(c,1.);
 }`)
 const {fishVS,fishFS,rig}=fishModel(T)
 const fine=rig(96),medium=rig(32),coarse=rig(12),school=[]
 let count=0
 function fish(x,y,z,s,angle=0,turn=0,roll=0,style=0,phase=0,amp=1){
  let o=school[count]
  if(!o){
   let mat=new T.ShaderMaterial({vertexShader:fishVS,fragmentShader:fishFS,side:T.DoubleSide,uniforms:{...globals,phase:U(0),amp:U(1),style:U(0)}})
   o=new T.Mesh(fine,mat);o.frustumCulled=false;scene.add(o);school.push(o)
  }
  o.geometry=s/(6-z)>.13?fine:s/(6-z)>.038?medium:coarse
  o.visible=true;o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.set(roll,turn,angle,'ZYX')
  o.material.uniforms.phase.value=phase;o.material.uniforms.style.value=style;o.material.uniforms.amp.value=amp
  count++
  return o
 }
 // Windborne squares of gold leaf and ribbons of paper
 const confetti=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:globals,vertexShader:main.split('float line(')[0]+`
  varying float h;
  void main(){
   float id=float(gl_InstanceID);
   vec3 r=vec3(hash(vec2(id,3.)),hash(vec2(id,17.)),hash(vec2(id,8.)));
   float a=TAU*r.y+time*(.21+r.x*.23);
   float z=3.75-r.z*10.;
   vec2 p=vec2(mod(13.*r.x-time*(.22+r.z*.74),13.)-6.5,mod(r.y*9.+time*.37,9.)-4.5);
   p.y+=.29*sin(3.*p.x+time+r.x);
   if(mode==6.){
    float v=mod(r.z+progress*.45,1.);
    z=-11.+v*16.;
    p=(1.2+6.*r.x)*vec2(cos(a),sin(a));
   }
   float b=time*3.+id;
   float s=(.005+.036*pow(r.x,4.))*(1.+.27*beat);
   vec2 f=position.xy*s*vec2(1.,2.8*cos(a*12.+time*1.7));
   p+=mat2(cos(b),sin(b),-sin(b),cos(b))*f;
   h=.52+.48*cos(b);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,z,1.);
  }`,fragmentShader:main+`varying float h;void main(){gl_FragColor=vec4(gold(h),1.);}`
 }),2100)
 confetti.frustumCulled=false;scene.add(confetti)
 // Film titles are confined to the opening and the coda.
 const letters={}
 function label(text,x,y,z,h,color,face='sans',angle=0){
  let key=[text,color,face].join('|'),o=letters[key]
  if(!o){
   let c=document.createElement('canvas'),ctx=c.getContext('2d')
   const font=face==='serif'?'italic 380px "Bodoni 72", "Times New Roman",serif':'bold 350px "Helvetica Neue",Arial,sans-serif'
   ctx.font=font;c.width=Math.ceil(ctx.measureText(text).width)+150;c.height=512
   ctx.font=font;ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='alphabetic'
   const met=ctx.measureText(text)
   ctx.fillText(text,c.width*.5,256+(met.actualBoundingBoxAscent-met.actualBoundingBoxDescent)/2)
   let tex=new T.CanvasTexture(c);tex.anisotropy=4
   o=letters[key]=new T.Mesh(new T.PlaneGeometry(c.width/350,c.height/350),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
   scene.add(o)
  }
  o.visible=true;o.scale.setScalar(h);o.position.set(x,y,z);o.rotation.z=angle;return o
 }
 const clamp=x=>Math.min(1,Math.max(x,0)),ease=x=>(x=clamp(x),x*x*(3-2*x)),ramp=(x,a,b)=>ease((x-a)/(b-a))
 function rnd(i){let h=sin(i*452.14+49)*43758.5453;return h-Math.floor(h)}
 function flurry(t,n,axis=0){
  for(let i=0;i<n;i++){
   let a=rnd(i)*tau+.78*t,d=rnd(i+400),z=-6.+d*7.8
   let x=(rnd(i+100)*18+t*(1.3+d*1.68))%18-9
   let y=sin(x*.67+t*.54+axis)*1.54+(rnd(i+70)-.5)*2.4
   if(t<6)z-=2.6;
   fish(x,y,z,(.035+.092*rnd(i+6))*(1+d)*ramp(t,4.07,4.76),.59*cos(x*.67+t*.54+axis),.21*sin(a),.14*cos(a),i%4,i*.54)
  }
 }
 // Pearls have a moving specular rim and a caustic at the far edge.
 const pearls=[],pearlGeo=new T.SphereGeometry(1,64,40)
 let pearlCount=0
 function pearl(x,y,z,r,red=0){
  let obj=pearls[pearlCount]
  if(!obj){
   const mat=new T.ShaderMaterial({uniforms:{...globals,red:U(red)},...pearlModel()})
   obj=new T.Mesh(pearlGeo,mat);scene.add(obj);pearls.push(obj)
  }
  pearlCount++;obj.visible=true;obj.position.set(x,y,z);obj.scale.setScalar(r)
  obj.material.uniforms.red.value=red
 }
 // Used only when the viewer explicitly requests an encore after the film.
 let autograph=null,ink=null
 function render(t){
  if(ink)ink.visible=false
  pearlCount=0
  for(const o of pearls)o.visible=false
  const hit=exp(-6.8*(t*2%1))
  count=0;time.value=t;beat.value=hit;light.value=0
  for(const o of Object.values(letters))o.visible=false
  camera.position.set(0,0,6);camera.rotation.set(0,0,0)
  let m=0,p=0
  if(t<2.5||t>=40){
   m=9
   p=t<2.5?t/2.5:(t-40)/4
   const k=1+.035*p
   label('GPT-6.3',0,1.035*k,.05,.445*k,'#ffda8c')
   label('Astra',-.03,-.01,0,1.53*k,'#ffedbf','serif')
   let x=t<2.5?-2.18+5.04*p:-3.36+7.62*p
   fish(x,-1.195+.078*sin(2*x),.32,.232+.046*sin(p*pi),.16*cos(2*x),0,0,0)
  }else if(t<6){
   p=(t-2.5)/3.5
   const a=ramp(t,2.53,4.52),b=ramp(t,4.7,6)
   const dh=.56*Math.pow(5.73/.56,a)
   const s=1.08,angle=.12*sin(2*t)-.065+.72*b
   let x=.55+.13*t+2.75*b,y=.06+.15*sin(2.3*t)+1.85*b
   fish(x,y,0,s,angle,0,0,0,0,.13+.89*a)
   const pull=(dh-.56)/(5.73-.56)
   camera.position.set((x+s*(.649*cos(angle)-.096*sin(angle)))*(1-pull), (y+s*(.649*sin(angle)+.096*cos(angle)))*(1-pull),.27+dh)
   if(t>4.07)flurry(t,22,1)
  }else if(t<8){
   m=1;p=(t-6)/2
   const sw=ramp(p,.6,1)
   const a=1.92*p-.73
   pearl(.17*sin(5*p),.32+.18*sin(p*4),-.6,.42+.12*ramp(p,0,.28)+.6*sw,0)
   for(let i=0;i<9;i++){
    let u=(p*.69+i/9)%1
    pearl(.82*cos(6*u+i*3.8),-1.44+2.92*u,-.85,.078*sin(u*pi),i%2)
   }
   fish(-.81+1.56*p,-.86+.38*a*a,.38,.36+sw*.72,a*.73,0,0,0,p)

  }else if(t<12){
   m=2;p=(t-8)/4
   // Two long opposing paths, on either side of the horizon.
   camera.position.z=6.78
   for(let i=0;i<2;i++){
    const dir=i?-1:1,x=-1.72+3.66*p,y=.92+.16*sin(p*pi*1.5+i)
    fish(x*dir,dir*y,.15,.76,.12*cos(p*pi*1.5+i),i*pi+.11*sin(p*5),.07*sin(t),i?2:3,i*pi,.71)
   }
  }else if(t<20){
   m=4;p=(t-12)/8
   // One unbroken eight-second tracking shot. No roll, radial flight or pulse zoom.
   camera.position.z=6.65
   for(let i=0;i<34;i++){
    const lane=i%2?1:-1,depth=rnd(i+8)
    let x=((rnd(i+200)*18+p*(5+depth*2))%18)-9
    let phase=x*.72+p*2.8+lane
    let y=lane*(1.68+depth*.89)+.46*sin(phase)+.42*(rnd(i+501)-.5)
    fish(x,y,-1.3-depth*2.6,(.08+.082*rnd(i+10))*ramp(t,12.45,13.55),.24*cos(phase),.15,.03,i%3?1:3,i,.52)
   }
   for(let i=0;i<26;i++){
    const u=(rnd(i)+.54*p)%1
    pearl(rnd(i+56)*9-4.5+.14*cos(i+p*6),u*6-3,-1.48,.065*sin(pi*u)*(.45+rnd(i+81)))
   }
   const a=.42*sin(5.35*p-.77)
   fish(-1.46+4.04*p,a+.17,.34,.85+.09*sin(pi*p),.32*cos(5.35*p-.77),.16*sin(4*p),.065,0,1,.61)
   fish(-4.28+5.38*p,-.99+.22*sin(p*6.7),-.14,.40,.22*cos(p*6.7),-.13,.03,3,4,.62)
   fish(-5.16+5.21*p,-.60+.21*sin(p*6.7-1),-.42,.28,.18*cos(p*6.7-1),0,0,1,1,.57)
  }else if(t<24){
   m=5;p=(t-20)/4
   // Three pearls rise with the woodwinds. A red fourth joins on the 23s drop.
   const gap=ramp(t,22.48,23),settle=ramp(t,23.36,24)
   const x=-2.68+1.82*ramp(t,20,22.64)+.08*settle
   fish(x,-.68+.09*sin(5*p)-.14*settle,.21,.49+.11*p,.37+.16*sin(t*4)+.15*settle,.12,0,1)
   for(let i=0;i<4;i++){
    let u=t-[20,20.5,21,23][i]
    if(u<0)continue
    let q=ramp(u,0,i===3?.36:.78),j=i===3?-.5:1-i+(i===2?-.5:.5)*gap
    let dst=j*1.07
    let px=(1-q)*(x+.45)+q*dst
    let py=-.49+q*(.94+.11*sin(t*3+j))+.12*sin(pi*q)
    let r=(i===3?.43:.368)+.029*cos(u*6.)
    if(i===3){
     // Match the pearl's apparent diameter on the 24-second downbeat.
     const f=1-settle
     pearl(px*f,py*f,.3*f,(r*f+.44*settle*6/6.5)*ramp(u,0,.19),1)
    }else{
     pearl(px,py+.67*settle,.3+.15*i*(1-q),r*ramp(u,0,.4)*(1-.94*settle))
    }
   }
   for(let i=0;i<32;i++){
    let u=(rnd(i)+.24*p)%1
    pearl(8*rnd(100+i)-4+.12*sin(t+i),-2.4+5.1*u,-1.8,.047*sin(u*pi)*(1+.5*sin(i)),0)
   }
  }else if(t<28){
   m=6;p=(t-24)/4
   // The school streams past the pearl in two undulating bands.
   const v=1-ramp(p,.02,.36)+ramp(p,.7,.99)
   camera.position.z=6.5
   if(autograph){
    ink.visible=true
    ink.material.opacity=ramp(p,.28,.38)*(1-ramp(p,.72,.80))
    ink.scale.setScalar(1+.24/camera.position.z)
   }
   if(!autograph)pearl(0,0,0,.44+.055*sin(p*pi),1)
   for(let i=0;i<324;i++){
    const theta=rnd(i)*tau,dir=i%2?1:-1
    const u=((i/324+.25*p)%1)*12-6
    const curve=.78*u+1.52*p+dir
    let x=u*dir,y=dir*(1.14+.35*sin(curve)+.54*(rnd(i+230)-.5))
    let z=.88*(rnd(i+30)-.5),ang=.29*cos(curve)
    if(autograph){
     const goal=autograph[i]
     ang=theta+p*1.83
     x=goal[0]+.024*cos(ang)
     y=goal[1]+.024*sin(ang)
     z*=.27
    }
    if(autograph){x+=v*4*cos(theta+2*p);y+=v*3*sin(theta+2*p);z+=v*3*sin(i*13)}
    fish(x,y,z,autograph ? .023+.022*rnd(i+50):.044+.044*rnd(i+50),ang,(!autograph&&dir<0?pi:0)+.21*sin(i+time.value),.08,i%2?1:3,i,.64)
   }
  }else if(t<32){
   m=7;p=(t-28)/4
   camera.position.z=6.9
   fish(-.63+1.81*p,.17*sin(5*p),.48,.94,.18*cos(5*p),.18*sin(4*p),.09,2,0,.61)
   for(let i=0;i<15;i++){
    const u=(rnd(i+4)+.53*p)%1
    pearl(2.47*(i%2?-1:1)+.29*sin(i+p*6),-2.35+4.7*u,-.5,.072*sin(pi*u))
   }
  }else if(t<36){
   m=8;p=(t-32)/4
   flurry(t,15)
   // Reach the gold fish's exact silhouette, position and pose at 36 seconds.
   const q=ramp(p,0,1),a=.16*sin(t*1.6)
   camera.position.z=6.5
   fish(-1.15+1.78*q,.11+.38*sin(pi*p),0,.82+.21*q,.22*(1-q)+a*q,0,0,0,0,.67)
  }else if(t<40){
   m=1;p=(t-36)/4
   const follow=ramp(t,37.45,39.68)
   const a=.16*sin(t*1.6)*(1-follow)
   fish(.63,.11,0,1.03,a,0,0,1,0,.67-.54*follow)
   // Ease in logarithmic distance to avoid accelerating into the pupil at the cut.
   const z=.27+6.23*pow(.863/6.23,follow)
   const pan=1-pow(1-follow,2)
   camera.position.set(pan*(.63+1.03*(.649*cos(a)-.096*sin(a))),pan*(.11+1.03*(.649*sin(a)+.096*cos(a))),z)
  }
  for(let at of [8,24,32])if(t>=at)light.value+=.048*exp(-16*(t-at))
  mode.value=m;progress.value=p
  confetti.count=[440,175,310,0,125,100,130,155,260,210][m]
  for(let i=count;i<school.length;i++)school[i].visible=false
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  renderer.setRenderTarget(null);renderer.render(screen,camera)
 }
 render.inscribe=text=>{
  autograph=null
  if(ink){
   scene.remove(ink)
   ink.material.map.dispose()
   ink.material.dispose()
   ink.geometry.dispose()
   ink=null
  }
  if(!text||text==='?')return
  const mask=document.createElement('canvas')
  mask.width=900;mask.height=480
  const ctx=mask.getContext('2d',{willReadFrequently:true})
  ctx.font='900 420px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
  const size=Math.min(380,420*704/ctx.measureText(text).width)
  ctx.font='900 '+size+'px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
  ctx.textAlign='center'
  ctx.fillStyle='#f9b541'
  const box=ctx.measureText(text)
  ctx.fillText(text,450,240+(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2)
  const pixels=ctx.getImageData(0,0,900,480).data,points=[]
  for(let i=0;i<900*480;i+=2)if(pixels[4*i+3]>128)points.push([(i%900-450)/120,(240-Math.floor(i/900))/120])
  const paper=new T.CanvasTexture(mask)
  paper.colorSpace=T.SRGBColorSpace
  ink=new T.Mesh(new T.PlaneGeometry(7.5,4),new T.MeshBasicMaterial({map:paper,transparent:true,depthWrite:false}))
  ink.position.z=-.24
  ink.visible=false
  scene.add(ink)
  if(points.length)autograph=Array.from({length:324},(_,i)=>points[Math.floor((i+rnd(i))*points.length/324)])
 }
 return render
}
