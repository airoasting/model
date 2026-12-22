/* A brass bell, an architectural iris, and the record the iris becomes. */
// The spiral uses this same lathe profile to seat its 31 turns on the bell.
window.bellProfile = s => .52+.14*s+3.12*Math.pow(s,4.27);
window.codexFinale = function codexFinale(canvas, pickup=null) {
  const T = THREE, tau = Math.PI * 2;
  const renderer = pickup?.renderer ?? new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  if(!pickup)renderer.setPixelRatio(1);
  if(!pickup)renderer.setSize(canvas.width || 1920, canvas.height || 1080, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  const scene = new T.Scene();
  scene.background = new T.Color(0x0c1018);
  scene.fog = new T.FogExp2(0x0c1018, .016);
  const camera = new T.PerspectiveCamera(42, canvas.width / canvas.height, .045, 190);
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const clamp = x => Math.min(1,Math.max(0,x));
  const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
  const mix = (a,b,t) => a+(b-a)*t;
  const mark = new T.Object3D();

  // Real HDR emitter strips give the metal an environment to reflect in every direction.
  const ew = 320, eh = 160, data = new Float32Array(ew*eh*4);
  const panels = [
    [.8, .88, .46, .062, [9, 7.9, 6.7]], [-1.48,.12,.082,.66,[7.5,9.2,10]],
    [2.74,.24,.09,.68,[13,5.6,2.6]], [-2.62,-.37,.33,.065,[.8,5.4,8]],
    [-.17,-.19,.12,.44,[6,6.6,7.4]], [1.6,-.43,.07,.48,[6.5,.88,.28]],
    [-.48,.68,.51,.037,[5.8,6.8,7.4]], [1.96,.70,.20,.19,[4,4.4,4.8]],
    [-2.7,.77,.44,.16,[2.3,3.1,3.4]],[-.89,-.68,.19,.043,[8,6.9,5]]
  ];
  for(let y=0;y<eh;y++) for(let x=0;x<ew;x++){
    const px=(x+.5)/ew*tau-Math.PI,py=((y+.5)/eh-.5)*Math.PI;
    const d=(y*ew+x)*4, ambient=.024+.105*Math.pow(Math.max(0,Math.sin(py)),1.4);
    const rgb=[ambient*.84,ambient,ambient*1.22];
    for(const [cx,cy,w,h,col] of panels) {
      const dx=Math.abs(Math.atan2(Math.sin(px-cx),Math.cos(px-cx))),dy=Math.abs(py-cy);
      const dist=Math.max(dx/w,dy/h), f=1/(1+Math.pow(dist,15))+.045*Math.exp(-dist*1.3);
      for(let k=0;k<3;k++)rgb[k]+=col[k]*f;
    }
    data[d]=rgb[0];data[d+1]=rgb[1];data[d+2]=rgb[2];data[d+3]=1;
  }
  const panorama=new T.DataTexture(data,ew,eh,T.RGBAFormat,T.FloatType);
  panorama.mapping=T.EquirectangularReflectionMapping;
  panorama.needsUpdate=true;
  const baker=new T.PMREMGenerator(renderer);
  const env=baker.fromEquirectangular(panorama);
  scene.environment=env.texture; panorama.dispose();baker.dispose();
  const metal=(color,roughness=.22,metalness=.96)=>new T.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:1.25,side:T.DoubleSide});
  const brass=metal(0xd49a58,.235), polished=metal(0xf9d69a,.115), steel=metal(0xa5b7c1,.22),
    blued=metal(0x54727d,.24), copper=metal(0xd17448,.22), black=metal(0x252a2c,.25), lacquer=metal(0x171c20,.16,.9);
  const ember=new T.MeshBasicMaterial({color:0xf04426}), ivoryLight=new T.MeshBasicMaterial({color:0xffe2b4}), iceLight=new T.MeshBasicMaterial({color:0x75bbca});
  function mesh(geo,mat,parent) {const m=new T.Mesh(geo,mat);parent.add(m);return m;}
  const torus=(rad,wall,mat,parent,z=0,sub=128)=>{
    const m=mesh(new T.TorusGeometry(rad,wall,8,sub),mat,parent);m.position.z=z;return m;
  };
  function tube(points,r,mat,parent){
    return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(36,points.length*6),r,9,false),mat,parent);
  }
  function light(color,power,x,y,z) {
    const q=new T.DirectionalLight(color,power);q.position.set(x,y,z);scene.add(q);
  }
  light(0xffdfbd,2.35,-7,9,5);light(0x9fefff,2.5,5,4,-8);light(0xff5838,1.6,-6,-3,-3);
  const fill=new T.HemisphereLight(0xb4c4d1,0x302922,.62);scene.add(fill);
  const bellGroup=new T.Group(), auditorium=new T.Group(), iris=new T.Group(), record=new T.Group();
  scene.add(bellGroup,auditorium,iris,record);

  // The flaring bell is open all the way to its throat; its lip is rolled, not capped.
  const profile = [];
  // The narrow throat opens out on the far side. All the circular
  // reflections have physical depth so they move past the lens in sequence.
  const bore=bellProfile;
  const mouth=x=>.52+1.69*x*x;
  // The exit is a continuation of the interior, only visible through the bore.
  const inside=new T.Group(),returnPipe=[];
  bellGroup.add(inside);
  for(let i=48;i>=0;i--){
    const u=i/48;
    returnPipe.push(new T.Vector2(mouth(u),-4.55-2.41*u));
  }
  for(let i=0;i<=56;i++){
    const s=i/56,rad=bore(s);
    profile.push(new T.Vector2(rad,-4.55+6.22*s));
  }
  const satin=metal(0xd99852,.31);
  satin.envMapIntensity=.84;
  mesh(new T.LatheGeometry(returnPipe,144),satin,inside).rotation.x=Math.PI/2;
  const flare=mesh(new T.LatheGeometry(profile,144),satin,bellGroup);flare.rotation.x=Math.PI/2;
  const rim=torus(3.79,.089,polished,bellGroup,1.68);
  const engraving=new T.Group();
  bellGroup.add(engraving);
  for(let i=1;i<7;i++){
    const s=.73+i*.035, r=bore(s);
    torus(r+.007,.010, i%3===0?copper:polished,engraving,-4.55+6.22*s);
  }
  const seam=metal(0xe8b267,.26);
  seam.emissive.setHex(0x6d3514);
  for(const q of [.045,.18,.335,.52,.68]){
    torus(bore(q)-.004,.012,seam,engraving,-4.55+6.22*q);
  }
  for(const q of [.13,.40,.7,1]){
    torus(mouth(q),.021,q<1?seam:polished,inside,-4.55-2.41*q);
  }
  const valves=new T.Group();
  bellGroup.add(valves);
  // A return bow and three piston valves, visible in profile on the pickup.
  tube([v(.64,0,-4.32),v(.94,0,-4.64),v(2.25,0,-4.65),v(2.68,0,-4.16),
    v(2.68,0,-1.45),v(2.45,0,-1.02),v(2,0,-.96),v(1.65,0,-1.32),
    v(1.65,0,-3.92),v(1.65,0,-5.54)],.145,brass,valves);
  for(let i=0;i<3;i++){
    const z=-3.44+i*.61;
    const piston=(rad,height,mat,y)=>{
      const part=mesh(new T.CylinderGeometry(rad,rad,height,32),mat,valves);
      part.position.set(1.97,y,z);
    };
    piston(.223,1.96,brass,0);
    for(const y of [-.96,-.76,.79,.96])piston(.24,.067,polished,y);
    piston(.091,.44,steel,1.16);piston(.225,.09,polished,1.39);piston(.186,.035,steel,1.445);
    tube([v(1.94,-.41,z),v(2.3,-.51,z),v(2.38,-1.23+i*.17,z),v(2.1,-1.54+i*.17,z),v(1.72,-1.26+i*.17,z),v(1.77,-.48,z)],.089,brass,valves);
  }

  // An auditorium seen end-on: galleries, ribs and an elevated ring of footlights.
  const dummy = new T.Object3D();
  function instances(geo,mat,n,grp,setup){
    const obj=new T.InstancedMesh(geo,mat,n);obj.frustumCulled=false;grp.add(obj);
    for(let i=0;i<n;i++){dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);setup(dummy,i);dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);}
    obj.instanceMatrix.needsUpdate=true;return obj;
  }
  for(let i=0;i<7;i++){
    const z=-3.9-i*3.65, r=11.4+i*1.36;
    torus(r,.19, i%2?blued:brass,auditorium,z);
    torus(r+.48,.045, i%2?steel:polished,auditorium,z+.18);
    torus(r+.8,.055, black,auditorium,z-.62);
  }
  instances(new T.BoxGeometry(1,1,1),blued,126,auditorium,(o,i)=>{
    const a=(i%42)*tau/42,j=Math.floor(i/42),r=14+j*2;
    o.position.set(Math.sin(a)*r,Math.cos(a)*r,-7-j*6.6);
    o.rotation.z=-a;o.rotation.x=-.19;o.scale.set(.24,.7,7.3);
  });
  for(let j=0;j<3;j++) instances(new T.SphereGeometry(1,7,5),[iceLight,ivoryLight,ember][j],72,auditorium,(o,i)=>{
    const a=i*tau/72+j*.16,r=11.85+j*3.05;
    o.position.set(Math.sin(a)*r,Math.cos(a)*r,-4.5-j*8.1);o.scale.set(.067,.067,.04);
  });

  // Each aperture blade is formed sheet metal with a convex rib and curled outer lip.
  function plate(){
    const n=11,m=6,positions=[],idx=[];
    for(let i=0;i<=n;i++){
      const u=i/n;
      const w=.105+Math.pow(Math.sin(Math.PI*Math.pow(u,.82)),.73)*.79;
      const curve=-.17*u+.69*u*u;
      for(let j=0;j<=m;j++){
        const b=j/m*2-1;
        positions.push(curve+b*w, -2.88*u, (.30*(1-b*b)+.12*Math.cos(b*Math.PI))*Math.sin(u*Math.PI)+.52*u*u+.11*b*u);
      }
    }
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;idx.push(a,b,a+1,a+1,b,b+1);}
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
  }
  const blade=plate(), hinge=new T.CylinderGeometry(.109,.109,.65,12);
  hinge.rotateZ(Math.PI/2);
  const banks=[];
  for(let j=0;j<6;j++){
    const n=22+j*7,grp=new T.Group();
    iris.add(grp);
    const body=new T.InstancedMesh(blade,[polished,copper,steel,brass,blued,brass][j],n);
    const hubs=new T.InstancedMesh(hinge,j%2?polished:steel,n);
    const backing=new T.InstancedMesh(blade,j%3===0?copper:blued,n);
    for(const o of [body,hubs,backing]){o.frustumCulled=false;grp.add(o);o.instanceMatrix.setUsage(T.DynamicDrawUsage);}
    const radius=2.8+j*1.55,depth=2.55-j*1.50;
    torus(radius,.092,j%2?brass:steel,grp,depth);
    torus(radius+.19,.023,j%2?polished:copper,grp,depth-.1);
    banks.push({n,body,hubs,backing,grp,radius,depth});
  }
  const {swell,flow,sax,bass,horn,snare}=groove;
  // The inner bank settles first. The rotating hub appears on Gm7,
  // then the C chord and the snare move the lacquer out to the rim.
  const progress=(t,a,b)=>smooth((t-a)/(b-a));
  const spread=t=>.30*progress(t,7.08,7.66)+.36*progress(t,7.52,8.32)+.34*progress(t,8.14,9.01);
  function articulate(t){
    const f=(t-3)/.75;
    for(let j=0;j<banks.length;j++){
      const {n,body,hubs,backing,grp,radius,depth}=banks[j];
      // Petals open from the inside out on bass notes. The rim follows the snare.
      const attack=swell(t+24-.026*j,bass,.106,.55);
      const rim=swell(t+24-.017*(5-j),snare,.074,.42);
      const fold=progress(t,6.02+j*.234,7.41+j*.25);
      const press=progress(t,6.29+j*.167,7.31+j*.238);
      grp.scale.z=1-.97*press;
      grp.position.z=-(.28+.19*j)*press;
      grp.rotation.z=(j%2?1:-1)*(.091*t+j*.31+.21*fold+.036*rim)-.78*progress(t,6.2,9.17);
      const retract=progress(spread(t)*10.85,radius-1.48,radius+.33);
      for(let i=0;i<n;i++){
        const a=i*tau/n,travel=Math.cos(2*a-.78*f+j*.78);
        const downbeat=Math.pow(Math.max(0,Math.cos(f*Math.PI/2-j*.75-a)),3);
        const open=(.29+(.50+.5*travel)*.435+.23*downbeat+.20*attack+.09*rim)*(1-.88*fold);
        const sz=.90+j*.133;
        mark.position.set(-Math.sin(a)*radius,Math.cos(a)*radius,depth);
        mark.rotation.order='ZXY';mark.rotation.set(-.16-open*(.63+.14*Math.sin(f*.33)),.19+.3*Math.sin(a+.6*f),a+.09*travel,'ZXY');
        mark.scale.set(sz*(1-.14*open),sz*(1-.78*retract),sz);mark.updateMatrix();body.setMatrixAt(i,mark.matrix);
        // A second dark metal skin along each plate reads as a machined blade in silhouette.
        mark.translateZ(-.055);mark.scale.x*=1.055;mark.updateMatrix();backing.setMatrixAt(i,mark.matrix);
        mark.position.set(-Math.sin(a)*radius,Math.cos(a)*radius,depth+.06);
        mark.rotation.set(0,0,a,'XYZ');mark.scale.setScalar(sz);mark.updateMatrix();hubs.setMatrixAt(i,mark.matrix);
      }
      body.instanceMatrix.needsUpdate=hubs.instanceMatrix.needsUpdate=backing.instanceMatrix.needsUpdate=true;
    }
  }

  // Microgrooves on a pressed lacquer front, a thick bronze cut edge, and a spun metal label.
  const discBody=mesh(new T.CylinderGeometry(3.30,3.30,.135,160),black,record);discBody.rotation.x=Math.PI/2;
  // Diffraction stays locked to the light rig while the paper label turns.
  const clock={value:0},front={value:3.3},glint={value:0};
  const vinyl=new T.ShaderMaterial({
    uniforms:{clock,front,glint},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float clock,front,glint;
      void main(){
        float r=length(p), a=atan(p.y,p.x);
        if(r>front)discard;
        float phase=1.85+.48*min(clock,1.5)+.45*(1.-exp(-max(0.,clock-1.5)*1.07));
        float wave=.5+.5*cos(r*252.);
        float amber=pow(abs(cos(a-phase)),17.);
        float steel=pow(abs(cos(a-phase+1.55)),12.);
        float ring=.73+.27*cos(r*16.);
        float land=1.-.42*pow(max(0.,cos(r*15.+1.)),48.);
        float strike=exp(-pow(abs(clock-1.52)*4.3,2.));
        vec3 c=vec3(.006,.007,.009)+vec3(.39,.197,.082)*amber+vec3(.098,.169,.263)*steel;
        c+=vec3(.088,.047,.022)*smoothstep(-.7,3.2,p.y)*(.38+.62*pow(r/3.3,4.));
        c*=land*ring*(.79+.39*wave)*(1.+.54*strike);
        c+=vec3(.004,.003,.003)*wave;
        c+=vec3(.55,.21,.042)*exp(-abs(r-1.04-4.9*(clock-1.5))*21.)*.38;
        c+=vec3(.87,.39,.09)*exp(-abs(front-r)*15.)*(1.-smoothstep(3.12,3.32,front));
        c+=vec3(.73,.33,.08)*glint*exp(-abs(front-r-.06)*9.);
        gl_FragColor=vec4(c,1.);
      }`
  });
  const discFace=mesh(new T.RingGeometry(.81,3.30,256),vinyl,record);discFace.position.z=.072;
  const lip=torus(3.293,.032,polished,record,.035,256);
  const trim=torus(3.245,.010,copper,record,.085);
  const paper=new T.Group();
  record.add(paper);
  const label=mesh(new T.RingGeometry(.074,1.02,160),pressing(),paper);label.position.z=.087;
  torus(1.02,.012,polished,paper,.098);torus(.078,.01,steel,paper,.097);
  const darkHub=mesh(new T.CircleGeometry(.077,48),black,paper);darkHub.position.z=.08;
  const photo=lensPass(renderer,scene,camera,24);
  const flareLight=new T.PointLight(0xffb452,0,14);
  scene.add(flareLight);
  const up=v(0,1,0), gaze=v(0,0,0);
  function shot(px,py,pz,tx,ty,tz,fov,roll=0){
    camera.position.set(px,py,pz);camera.up.copy(up);camera.lookAt(gaze.set(tx,ty,tz));camera.rotateZ(roll);
    camera.fov=fov;camera.updateProjectionMatrix();
  }
  if(pickup){
    // A moving edge lays brass under the closing turns, following the
    // lathe's longitudinal UV. The metal and coils share a single depth buffer.
    const edge=pickup.edge;
    satin.onBeforeCompile=shader=>{
      shader.uniforms.edge=edge;
      shader.vertexShader='varying float axial;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n axial=uv.y;');
      shader.fragmentShader='uniform float edge;varying float axial;\n'+shader.fragmentShader
        .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(axial>edge)discard;')
        .replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.97,.45,.11)*exp(-abs(edge-axial)*68.);\n#include <opaque_fragment>');
    };
    // Keep the gallery dim behind the open spiral until the brass fills in.
    const lamps=new Map();
    for(const part of auditorium.children){
      if(!lamps.has(part.material)){
        const finish=part.material.clone();
        finish.transparent=true;
        finish.forceSinglePass=true;
        lamps.set(part.material,finish);
      }
      part.material=lamps.get(part.material);
    }
    const dawn=new T.Color(0x090b12),night=scene.background.clone();
    const landing=new T.Quaternion().setFromAxisAngle(v(0,0,1),-.21);
    const rollLip=rim.geometry.attributes.position;
    const lipOrigin=rollLip.clone();
    return function form(sec,focus,stops){
      const {vortex,dust,camera:from}=pickup;
      if(vortex.parent!==scene)scene.add(vortex,dust);
      const join=progress(sec,22.50,24),curl=progress(sec,22.52,23.94);
      const brass=progress(sec,23.13,23.97);
      const lead=swell(sec,sax,.115,.58),attack=swell(sec,horn,.10,.68);
      // The pickup starts after the snare. The front reaches the rolled
      // lip just before the horn, and the last bright line merges on beat 1.
      edge.value=1.077*progress(sec,23.14,24.075)-.003;
      inside.visible=iris.visible=record.visible=false;
      flare.visible=brass>0;
      scene.background.copy(dawn).lerp(night,join);
      auditorium.visible=sec>23.27;
      const pull=1-progress(sec,23.18,24);
      const gallery=1+.94*pull+6.3*pull**3;
      auditorium.scale.set(gallery,gallery,1);
      const light=.16*progress(sec,23.27,23.75)+.84*progress(sec,23.68,24);
      for(const finish of lamps.values())finish.opacity=light;
      bellGroup.rotation.z=-.21;
      vortex.quaternion.slerp(landing,curl);
      vortex.visible=sec<23.995;
      const piping=progress(sec,23.33,23.94);
      valves.visible=piping>0;
      valves.scale.set(piping,piping,piping);
      valves.position.set(.64*(1-piping),0,-4.32*(1-piping));
      for(const hoop of engraving.children){
        const station=(hoop.position.z+4.55)/6.22;
        hoop.visible=station<edge.value;
      }
      const lip=progress(sec,23.825,24);
      rim.visible=lip>0;
      for(let i=0;i<rollLip.count;i++){
        const x=lipOrigin.getX(i),y=lipOrigin.getY(i),r=Math.hypot(x,y);
        const shrink=(3.79+(r-3.79)*lip)/r;
        rollLip.setXYZ(i,x*shrink,y*shrink,lipOrigin.getZ(i)*lip);
      }
      rollLip.needsUpdate=true;
      flareLight.position.set(.2,.15,-1.17+1.47*Math.sin((sec-24)*2.04));
      flareLight.intensity=(.39+1.53*attack+.67*lead)*brass;
      shot(7.6,1.95,8.46,.67,.23,-.77,49,-.13);
      const targetFocus=camera.position.distanceTo(gaze)-1.39;
      camera.position.lerp(from.position,1-join);
      camera.quaternion.slerp(from.quaternion,1-join);
      camera.fov=mix(from.fov,49,join);
      camera.updateProjectionMatrix();
      renderer.toneMappingExposure=mix(1,.85+.06*attack,brass);
      photo(sec-24,mix(focus,targetFocus,join),mix(stops,5.8,join),mix(.90,1,join));
    };
  }
  return function render(t){
    t=Math.min(12,Math.max(0,t));
    bellGroup.visible=t<3; iris.visible=t>=1.3&&t<9.01; auditorium.visible=t<9;record.visible=t>7.08;
    auditorium.position.z=t<3?-37.77*smooth((t-1.54)/.35):-90*smooth((t-6.21)/2.7);
    const sec=t+24;
    const lead=swell(sec,sax,.115,.58),brassLine=swell(sec,horn,.10,.68);
    flareLight.position.set(.2,.15,-1.17+1.47*Math.sin(t*2.04));
    flareLight.intensity=t<3?(.39+1.53*brassLine+.67*lead)*(1-smooth((t-1.18)/.88)):0;
    record.position.set(0,0,0);record.rotation.set(0,0,0);
    // Match the last brass circle to the lip of the disc in camera space.
    // Each layer lives on the same axis and the paper turns continuously.
    const close=.64*progress(t,5.99,9.01)+.17*progress(t,6.23,7.52)+.19*progress(t,7.70,8.88);
    const size=mix(1,3.30/10.86,close),radius=spread(t);
    record.scale.setScalar(size*10.86/3.30);
    clock.value=t-9.01;
    paper.scale.setScalar(.001+.999*progress(t,7.08,7.535));
    const rotate=clamp((t-9.01)/1.49);
    label.rotation.z=t<9.01?1.7+2.28*(9.01-t):1.7*(1-rotate)**2;
    front.value=3.31*radius;
    glint.value=.57*swell(sec,[32.25,33.01],.119,.40);
    lip.scale.setScalar(Math.max(radius,.309*paper.scale.x));trim.scale.copy(lip.scale);
    lip.visible=trim.visible=t>=7.08;
    discBody.visible=t>=9.01;
    // The outer brass lip sits just behind the record. Compensate its
    // perspective so the last sliver disappears on the downbeat.
    const rimMatch=1+.036*progress(t,8.14,8.91);
    iris.scale.setScalar(size*rimMatch*(.001+.999*smooth((t-1.3)/.69)));
    iris.position.z=t<3?-37.77:0;
    renderer.toneMappingExposure=mix(.99+.068*lead,1.09,progress(t,7.46,9.01));
    if(t<3){
      // Accelerate through both lips. At the bar line the lens is already
      // 1.81 units beyond the exit, still advancing at 12.08 units/s.
      const u=flow(sec,24,27,sax,.45),turn=smooth(t/1.53);
      inside.visible=t>=1.33;
      const travel=clamp((t-.51)/2.49);
      const z=6.58+(1.88+.33*Math.sin(Math.PI*u))*(1-turn)-15.35*Math.pow(travel,1.96);
      const inner=smooth((t-1.61)/.85);
      satin.envMapIntensity=.84-.65*inner;
      satin.color.setHex(0xd99852).multiplyScalar(1-.49*inner);
      if(iris.visible)articulate(t);
      bellGroup.rotation.z=-.21+.24*smooth(u);
      const fov=49+12*smooth((t-.61)/1.85)-5*smooth((t-2.46)/.54);
      shot(7.6*(1-turn),1.95*(1-turn),z,.67*(1-turn),.23*(1-turn),
        mix(-.77,z-7,turn),fov,-.13*(1-turn));
      renderer.toneMappingExposure=mix(.97-.12*(1-turn)+.06*brassLine-.29*smooth((t-1.15)/1.16),.99+.068*lead,smooth((t-2.27)/.4));
    }else if(t<9.01){
      // One orbit from the trumpet exit to the record. Reverse on the
      // downbeat and ease to the axis before the last ring closes.
      const u=flow(sec,27,30,sax,.57),s=clamp((t-3)/3);
      const retreat=flow(sec,30,31.97,[30.75,31.484],.49);
      const arc=smooth(u)*(1-smooth(retreat));
      const distance=17.68+11.32*Math.pow(1-s,3.202)-3.28*close;
      const angle=.77*arc,drop=-3.32*arc,span=Math.sqrt(distance*distance-drop*drop);
      articulate(t);
      shot(span*Math.sin(angle),drop,span*Math.cos(angle),0,0,-1.15*(1-close),
        56-2*smooth(u)-19*close,.21*arc);
    } else {
      // The paper coasts to a stop on the F major chord at 34.50 seconds.
      const s=t-9.01;
      const u=smooth(s/1.49);
      const strike=Math.exp(-(((s-1.49)/.207)**2));
      record.rotation.set(-.065*u,-.14*u-.27*Math.sin(Math.PI*u),0,'YXZ');
      record.position.set(0,.10*Math.sin(u*Math.PI),0);
      shot(.15*u,.03*u,mix(14.4,12.94,u),-2.94*u,0,0,35,0);
      renderer.toneMappingExposure=1.09+.29*strike;
    }
    const d=camera.position.distanceTo(gaze);
    const fd=t<3?mix(Math.max(1.1,d-1.39-4.4*smooth(t/2.38)),camera.position.z+35.57,smooth((t-2.28)/.42)):
      d-(3.35+2.7*progress(t,3,6))*(1-progress(t,6,8.26));
    photo(t,fd,t<3?5.8-5.45*smooth(t/2.3)+3.65*smooth((t-2.73)/.27):4-3*progress(t,6,8.26));
  };
};
