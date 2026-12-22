/* An etched string, an ebony bridge, a resonant vault and a suspended spiral. */
window.codexResonance = function codexResonance(canvas) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance',preserveDrawingBuffer:true});
  renderer.setSize(canvas.width || 1920,canvas.height || 1080,false);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,canvas.width/canvas.height,.035,160);
  const movement={value:0};
  const {swell,flow,clarinet,flute,bass,snare,ease}=groove;
  const clTimes=clarinet.map(n=>n[0]),flTimes=flute.map(n=>n[0]);
  const phrasing={value:new T.Vector4()};
  const notes={value:Array.from({length:4},()=>new T.Vector3())};
  // Keep both releases in flight during overlapping clarinet / flute answers.
  function play(t,score,offset) {
    const live=score.filter(([start])=>start<t+.04).slice(-2);
    for(let j=0;j<2;j++){
      const [start,key]=live[j]||[-10,60];
      const age=t-start, lane=offset===0?Math.round(1+(key-60)*.78):Math.max(0,key-67);
      notes.value[offset+j].set(lane,age,ease((age+.04)/.08)*(1-ease((age-.11)/.58)));
    }
  }
  const voices=`
    uniform vec3 notes[4];
    float matchLane(float id,vec3 note){
      return note.z*(1.-smoothstep(.1,.46,abs(id-note.x)));
    }`;
  scene.background=new T.Color('#090b12');
  const macro=new T.Group(),vault=new T.Group(),vortex=new T.Group();scene.add(macro,vault,vortex);
  const surface=voices+`
    uniform vec4 phrasing;
    uniform float time;uniform vec3 tone;uniform float blackness;uniform float wire;
    varying vec3 wp;varying vec3 wn;varying float lane;varying float coord;
    float panel(vec3 r,vec3 v,float size){return exp(-size*(1.-clamp(dot(r,normalize(v)),0.,1.)));}
    void main(){
      vec3 n=normalize(wn)*(gl_FrontFacing?1.:-1.),v=normalize(cameraPosition-wp);
      vec3 r=reflect(-v,n);
      float rot=.16*sin(time*.78);
      r.xz=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*r.xz;
      float soft=panel(r,vec3(-.9,.7,.45),3.)*.72+panel(r,vec3(.9,.3,-1.),7.)*.4;
      float strip=exp(-24.*abs(r.y+.15*r.x-.44))*(.25+.75*smoothstep(-.8,.3,r.x));
      float strip2=exp(-31.*abs(r.x+r.z*.31+.33))*(.3+.7*smoothstep(-.8,.4,r.y));
      float pearl=panel(r,vec3(-.65,.83,-.62),58.)+panel(r,vec3(.55,.56,.8),24.);
      float cool=panel(r,vec3(.6,-.1,.8),9.)+.52*exp(-18.*abs(r.z+.66))*(.45+.55*r.y);
      float side=clamp(dot(n,normalize(vec3(-.4,.92,.23)))*.5+.53,0.,1.);
      float fres=pow(1.-abs(dot(n,v)),2.65);
      vec3 base=tone;
      if(lane>-.5){
        float copper=step(.8,fract(lane*.347));base=mix(base,vec3(.78,.113,.031),copper*.75);
      }
      vec3 c=base*(.008+.09*pow(side,2.)+.48*pow(soft,1.7)+2.70*pow(strip,1.35)+strip2*1.30);
      c+=vec3(1.,.91,.73)*(pearl*1.44+pow(strip,2.)*.39+strip2*.10);
      c+=vec3(.035,.153,.26)*cool*(.16+.92*fres);
      c+=fres*vec3(.069,.045,.019);
      if(blackness>.5){
        float grain=.5+.5*sin(wp.z*13.+sin(wp.x*1.2)*.8+sin(wp.y*2.));
        c=vec3(.004,.003,.005)+vec3(.008,.004,.003)*grain+
          (vec3(.139,.140,.153)*soft+vec3(.30,.26,.20)*strip+vec3(.11,.14,.23)*strip2+vec3(.09,.18,.4)*cool)*(.25+fres)+pearl*.30;
      }
      float breath=1.-.37*smoothstep(5.54,5.85,time)*(1.-smoothstep(5.86,6.,time));
      if(wire>.5){
        for(int i=0;i<4;i++){
          vec3 note=notes[i];
          float x=i<2?wp.x:-wp.x;
          float center=-1.7+note.y*10.;
          float spark=exp(-pow(abs(x-center)*1.16,2.));
          vec3 ink=i<2?vec3(3.5,.98,.095):vec3(.23,2.58,3.82);
          c+=ink*matchLane(lane,note)*(.17+spark*.86);
        }
      }else if(lane>=0.){
        // A wave crosses the vault on the bass, a second reflection answers with the flute.
        float phase=(time-6.)/3.;
        float dist=abs(fract(coord*.86-phase+lane*.009)-.5);
        float chase=exp(-dist*38.);
        float bow=exp(-abs(lane-44.*fract(phase*2.))*.54);
        float call=exp(-abs(lane-1.-42.*fract(phase))*.74);
        float rise=smoothstep(9.,11.4,time);
        c*=.63+.32*sin(lane*.23+time*1.47);
        c+=base*(.055+.19*phrasing.x+.085*rise+.31*bow)+vec3(1.,.36,.066)*((1.3+1.42*phrasing.y)*chase+.71*call);
        c+=vec3(.06,.24,.49)*pow(max(0.,sin(5.*coord+lane*.127+time*.7)),10.)*fres*(1.+phrasing.z*1.6);
        c+=vec3(.87,.45,.17)*phrasing.w*.071;
      }
      // Broad reflected stage lights move across the wound strings and the vault.
      float key=panel(r,vec3(-.46+.53*sin(time*.58),.92,.21),7.);
      float edge=panel(r,vec3(.75,.28,-.66),5.);
      c+=vec3(1.,.58,.24)*(.33*key+.044*side)*(.38+.62*side);
      c+=vec3(.17,.52,.94)*(.18*edge+.069*fres)*(.75+.33*phrasing.z);
      float fog=1.-exp(-.0013*pow(distance(wp,cameraPosition),2.));
      c=mix(c,vec3(.008,.015,.024),fog*.84);
      c*=.17+.83*breath;
      // Warm the spiral on the sax pickup into the brass downbeat.
      c*=1.+.23*vec3(1.,.69,.39)*smoothstep(11.49,11.93,time);
      gl_FragColor=vec4(max(c,vec3(0.)),1.);
    }`;
  const ordinary=voices+`
    varying vec3 wp;varying vec3 wn;varying float lane;varying float coord;
    uniform float time;uniform float isWire;
    void main(){
      vec3 p=position;vec3 n=normal;
      if(isWire>.5){
        float l=modelMatrix[3].z;
        float impulse=0.;
        for(int j=0;j<4;j++)impulse+=matchLane(l/1.02+4.5,notes[j]);
        float a=p.x*1.52-time*26.+l*.8;
        impulse*=1.-smoothstep(3.9,4.34,abs(p.x*modelMatrix[0].x));
        p.y+=sin(a)*(.004+.036*impulse);p.z+=cos(a*.5)*impulse*.03;
        n.x-=cos(a)*(.022+.14*impulse)*n.y;
      }
      wp=(modelMatrix*vec4(p,1.)).xyz;wn=normalize(mat3(modelMatrix)*n);
      lane=isWire>.5?modelMatrix[3].z/1.02+4.5:-1.;coord=(p.x+32.)/56.;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  function material(color,options={}){
    return new T.ShaderMaterial({uniforms:{time:movement,notes,phrasing,tone:{value:new T.Color(color)},wire:{value:options.wire?1:0},blackness:{value:options.black?1:0},isWire:{value:options.wire?1:0}},
      vertexShader:options.vertex||ordinary,fragmentShader:surface,side:T.DoubleSide});
  }
  const wood=material('#261c1a',{black:true}),brass=material('#ffbd61',{wire:true}),copperWire=material('#e8885d',{wire:true}),steel=material('#b7c6ce',{wire:true});
  function place(parent,geo,mat,x=0,y=0,z=0){
    const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.frustumCulled=false;parent.add(mesh);return mesh;
  }
  // Solid helix geometry: round windings around a separate dark metal core.
  function winding(length,step,radius,wire){
    const turns=length/step,around=8,rings=Math.ceil(turns*16);
    const pos=[],norm=[],ix=[];
    for(let i=0;i<=rings;i++){
      const x=i/rings*length-length/2,a=i/rings*turns*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
      for(let j=0;j<=around;j++){
        const b=j/around*Math.PI*2,cb=Math.cos(b),sb=Math.sin(b);
        pos.push(x+wire*sb,(radius+cb*wire)*ca,(radius+cb*wire)*sa);
        norm.push(sb,cb*ca,cb*sa);
        if(i<rings&&j<around){const p=i*(around+1)+j,q=p+around+1;ix.push(p,q,p+1,p+1,q,q+1)}
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geo.setIndex(ix);return geo;
  }
  const coil=winding(32,.079,.088,.038),core=new T.CylinderGeometry(.074,.074,32,16,144);core.rotateZ(Math.PI/2);
  const darkCore=material('#4a3523',{wire:true});
  for(let k=0;k<10;k++){
    const z=(k-4.5)*1.02,y=.11-.011*z*z;
    const inner=place(macro,core,darkCore,0,y,z);const m=place(macro,coil,k%6===1?steel:k%3===0?copperWire:brass,0,y,z);
    const scale=1-k*.039;m.scale.set(3,scale,scale);inner.scale.copy(m.scale);
  }
  // A violin-bridge silhouette seen on edge, with open baroque cutouts.
  const outline=new T.Shape();outline.moveTo(-5.7,-.4);outline.bezierCurveTo(-3.6,-.1,2.4,-.06,5.7,-.4);
  outline.lineTo(5.45,-1.15);outline.bezierCurveTo(3.1,-1.05,3.4,-1.96,4.7,-2.51);
  outline.lineTo(5,-3.12);outline.lineTo(3.85,-3.12);outline.bezierCurveTo(2.7,-1.58,-2.5,-1.58,-3.9,-3.12);
  outline.lineTo(-5.0,-3.12);outline.lineTo(-4.78,-2.53);outline.bezierCurveTo(-3.46,-1.8,-3.15,-1.10,-5.49,-1.16);outline.closePath();
  for(const d of [-1,1]){const hole=new T.Path();hole.absellipse(d*2.23,-1.08,.76,.27,d<0?.1:0,Math.PI*2,true,.14*d);outline.holes.push(hole)}
  const carved=new T.ExtrudeGeometry(outline,{depth:.64,bevelEnabled:true,bevelSegments:3,bevelSize:.10,bevelThickness:.12,curveSegments:30});
  for(const x of [-6.3,4.9]){const bridge=place(macro,carved,wood,x,0,0);bridge.rotation.y=-Math.PI/2}
  const soundboard=new T.SphereGeometry(1,64,28);
  const back=place(macro,soundboard,wood,0,-5.84,0);back.scale.set(20,2.85,8.1);
  // Shared parametric meshes contain enough facets to keep polished highlights
  // continuous on a 1080p cut. The geometry itself carries all animation.
  function parametric(count,length,rounds){
    const p=[],ids=[],ix=[];
    for(let k=0;k<count;k++){
      const offset=p.length/3;
      for(let i=0;i<=length;i++)for(let j=0;j<=rounds;j++){
        p.push(i/length,j/rounds,0);ids.push(k);
        if(i<length&&j<rounds){const a=offset+i*(rounds+1)+j,b=a+rounds+1;ix.push(a,a+1,b,a+1,b+1,b)}
      }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setAttribute('id',new T.Float32BufferAttribute(ids,1));geom.setIndex(ix);return geom;
  }
  const paramHeader=`attribute float id;uniform float time;
    varying vec3 wp;varying vec3 wn;varying float lane;varying float coord;
    const float PI=3.14159265;
    mat2 roll(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}`;
  const arch=paramHeader+`
    vec3 path(float u,float k){
      float z=(k-22.)*.76;
      float a=PI*u;
      vec2 q=vec2(6.05*cos(a),6.92*sin(a)-2.45);
      q.x+=sin(a)*.87*sin(z*.22+time*.54);
      q.y+=sin(a)*.60*cos(z*.31-time*.83+u*2.);
      q=roll(.42*sin(z*.192+time*.47)+z*.029)*q;
      return vec3(q.x,q.y,z+1.05*sin(a*2.+time*.53+z*.18));
    }
    void main(){
      float u=position.x;float b=position.y*2.*PI;
      vec3 c=path(u,id),tang=normalize(path(u+.001,id)-path(u-.001,id));
      vec3 a=normalize(cross(tang,vec3(0.,0.,1.))),d=normalize(cross(tang,a));
      float width=.081+.065*pow(sin(u*PI),2.);
      vec3 p=c+a*width*cos(b)+d*.125*sin(b);
      vec3 n=normalize(a*cos(b)/width+d*sin(b)/.125);
      wp=(modelMatrix*vec4(p,1.)).xyz;wn=mat3(modelMatrix)*n;lane=id;coord=u;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  place(vault,parametric(45,85,8),material('#f6b556',{vertex:arch}));
  const ties=paramHeader+`
    vec3 path(float u,float k){
      float z=(u-.5)*34.;float a=(k/12.)*PI;
      vec2 q=vec2(6.05*cos(a),6.92*sin(a)-2.45);
      q.x+=sin(a)*.87*sin(z*.22+time*.54);q.y+=sin(a)*.60*cos(z*.31-time*.83+a/PI*2.);
      q=roll(.42*sin(z*.192+time*.47)+z*.029)*q;
      return vec3(q,z+1.05*sin(a*2.+time*.53+z*.18));
    }
    void main(){
      float u=position.x,b=position.y*2.*PI;vec3 c=path(u,id),tan=normalize(path(u+.001,id)-path(u-.001,id));
      vec3 a=normalize(cross(tan,vec3(0.,1.,0.))),d=normalize(cross(tan,a));vec3 n=a*cos(b)+d*sin(b);
      wp=(modelMatrix*vec4(c+n*.026,1.)).xyz;wn=mat3(modelMatrix)*n;lane=id;coord=u;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  place(vault,parametric(13,120,5),material('#e89764',{vertex:ties}));
  const edge={value:-1};
  const spiral=paramHeader+`
    attribute vec3 seat;
    uniform float edge;
    // The curves unwind onto rings along the trumpet axis from throat to rim.
    float curl(float k){
      return smoothstep(10.50+.28*k/30.,11.41+.36*k/30.,time);
    }
    vec3 profile(float u,float k){
      float s=(k-15.)/15.,a=u*PI*2.25;
      float ph=a+s*.84+time*.49;
      float radius=3.88+1.17*sin(a*1.35+.5+time*.38)+s*(.90+.36*sin(a));
      vec3 p=vec3(radius*cos(ph),radius*sin(ph)*.80,2.95*s+1.05*sin(a*1.7-time*.41)+1.65*(u-.5));
      p.xy+=vec2(.60*sin(a*.63),.38*cos(a*.77));
      p.yz=roll(.13*sin(a*1.65)+.24)*p.yz;
      float theta=2.*PI*u+s*.84+time*.49+.125*PI;
      vec3 ring=vec3(seat.x*cos(theta),seat.x*sin(theta),seat.y);
      return mix(p,ring,curl(k));
    }
    void main(){
      float u=position.x,b=position.y*2.*PI;
      vec3 c=profile(u,id),tan=normalize(profile(u+.001,id)-profile(u-.001,id));
      vec3 rad=normalize(vec3(c.xy*.25,.42*sin(u*4.+id*.075)));
      vec3 first=normalize(cross(tan,rad)),second=normalize(cross(tan,first));
      float twist=.41*sin(u*8.+time*.7+id*.027)+u*.55;
      vec3 wa=first*cos(twist)+second*sin(twist),da=-first*sin(twist)+second*cos(twist);
      float env=.08+.92*pow(max(0.,sin(PI*u)),.38);
      float width=(.072+.077*pow(.5+.5*sin(u*5.-time*.42+id*.04),2.))*env;
      float thick=.027;
      float close=curl(id);
      float fuse=smoothstep(seat.z-.01,seat.z+.055,edge);
      width=mix(width,.081,close)*(1.-.998*fuse);
      thick*=1.-.998*fuse;
      vec3 p=c+wa*width*cos(b)+da*thick*sin(b);
      vec3 n=normalize(wa*cos(b)/width+da*sin(b)/thick);
      wp=(modelMatrix*vec4(p,1.)).xyz;wn=mat3(modelMatrix)*n;lane=id;coord=u;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  const coils=parametric(31,120,12),seats=[];
  for(const lane of coils.attributes.id.array){
    // Pack more rings near the lip, where the radius changes most rapidly.
    const f=lane/30, s=f*(1.35+.12*f-.47*f*f);
    seats.push(bellProfile(s),-4.55+6.22*s,s);
  }
  coils.setAttribute('seat',new T.Float32BufferAttribute(seats,3));
  const ribbon=material('#ffb95a',{vertex:spiral});
  ribbon.uniforms.edge=edge;
  place(vortex,coils,ribbon);
  // Silver ferrules and lacquered witness marks seated in the bridge.
  const seat=material('#f7ac59');
  for(let i=0;i<10;i++){
    const z=(i-4.5)*1.02;
    for(const x of [-6.3,4.9]){
      const ferrule=place(macro,new T.CylinderGeometry(.174,.174,.9,28),seat,x-.30,.065-.011*z*z,z);
      ferrule.rotation.z=Math.PI/2;
      for(let j=0;j<3;j++){
        const hoop=place(macro,new T.TorusGeometry(.176,.014,8,32),wood,x-.64+j*.088,.065-.011*z*z,z);
        hoop.rotation.y=Math.PI/2;
      }
    }
  }
  // Floating rosin in the shaft of light inside the vaulted soundbox.
  let seed=6194;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dustGeometry=new T.BufferGeometry(),particles=[];
  for(let i=0;i<1450;i++)particles.push(16*random()-8,12*random()-6,40*random()-20);
  dustGeometry.setAttribute('position',new T.Float32BufferAttribute(particles,3));
  const dust=new T.Points(dustGeometry,new T.PointsMaterial({size:.021,color:0xffc18a,transparent:true,depthWrite:false,opacity:.44}));
  scene.add(dust);
  const photo=lensPass(renderer,scene,camera,12);
  const aim=new T.Vector3();
  function frame(position,target,roll,fov){
    camera.position.fromArray(position);aim.fromArray(target);camera.up.set(0,1,0);camera.lookAt(aim);camera.rotateZ(roll);
    camera.fov=fov;camera.updateProjectionMatrix();
  }
  // Register the end of the dolly and the spiral shot in the same space.
  frame([.7,.75,5.3],[.22,.9,-19],.16,57);
  camera.updateMatrixWorld();
  const inverseEnd=camera.matrixWorldInverse.clone();
  frame([5.7,2.86,10.9],[.4,-1.02,.12],-.30,57);
  camera.updateMatrixWorld();
  const entry=camera.matrixWorld.clone().multiply(inverseEnd);
  const shift=new T.Vector3(),turn=new T.Quaternion(),unit=new T.Vector3();
  entry.decompose(shift,turn,unit);
  const stage=new T.Group();
  scene.add(stage);stage.add(vault);
  let formBell;
  return function render(localSeconds){
    const t=Math.max(0,Math.min(11.9999,localSeconds)),sec=t+12;
    const bar=Math.floor(t/3);
    play(sec,clarinet,0);play(sec,flute,2);
    const low=swell(sec,bass,.068,.48),high=swell(sec,snare,.05,.32);
    const fluteLine=swell(sec,flTimes,.073,.45);
    phrasing.value.set(low,high,fluteLine,swell(sec,[18,21,22.5],.06,.6));
    movement.value=t;macro.visible=bar<2;vault.visible=bar===2;vortex.visible=t>8.06;
    dust.visible=t>=6;dust.rotation.z=t*.091;
    dust.material.opacity=.37*(1-ease((t-11.58)/.41));
    let focus,stops;
    if(bar===0){
      const u=flow(sec,12,15,[...clTimes,...flTimes].sort((a,b)=>a-b),.51);
      frame([-9.85+7.7*u,2.23+3.02*u,1.53-4.93*u],[-2.1+3.4*u,.03,.16],.14-.43*u,46+4*u);
      focus=camera.position.distanceTo(aim)*(.90+.10*u);stops=6.2;
    }else if(bar===1){
      const u=flow(sec,15,18,[15.455,15.809,16.192,16.606,16.725,17.25],.68);
      frame([1.1+1.8*u,6.54-5.05*u,-2.2-5.57*u],[.21+1.06*u,.03,-.14],-.53+.62*u,53-8*u);
      focus=camera.position.distanceTo(aim)*.985;stops=8.2;
    }else if(bar===2){
      const u=flow(sec,18,21,flTimes,.57);
      const rise=ease((t-8.06)/.94);
      const opening=ease((t-8.19)/.86);
      const width=1+.95*opening+4.29*opening**3.7;
      vault.scale.set(width,width,1);
      vortex.rotation.set(.41,-.56,.30+.49*(1-rise));
      vortex.scale.setScalar(.001+.999*rise);
      stage.position.copy(shift).multiplyScalar(rise);
      stage.quaternion.identity().slerp(turn,rise);
      stage.updateMatrix();
      frame([-.8+1.5*u,.1+.65*u,18.8-13.5*u],[.22,.9,-15.-u*4],-.12+.28*u,62-5*u);
      camera.position.applyMatrix4(stage.matrix);
      camera.quaternion.premultiply(stage.quaternion);
      focus=10.2+1.4*rise;stops=3.1+1.4*rise;
    }else{
      // One uninterrupted turn across the changing chords; ease off before the horn.
      const u=flow(sec,21,24,[21.44,22.208,22.601,23.25,23.682],.72);
      const arc=Math.sin(Math.PI*u);
      vortex.scale.setScalar(1);
      vortex.rotation.set(.41+.5*arc-.36*u,-.56+1.08*u,.30-.69*u);
      frame([5.7+.47*u-4.2*arc,2.86-1.37*u+1.11*arc,10.9-.28*u+2.04*arc],
        [.4-.5*u,-.15-.87*(1-ease(u/.54)),.12],-.30+.11*u+.26*arc,57-2*u-6*arc);
      focus=11.6+1.2*arc;stops=4.5;
    }
    if(sec>=22.5){
      formBell??=codexFinale(canvas,{renderer,camera,vortex,dust,edge});
      return formBell(sec,focus,stops);
    }
    if(vortex.parent!==scene)scene.add(vortex,dust);
    edge.value=-1;
    renderer.toneMappingExposure=1;
    photo(t,focus,stops,bar<2?.97:bar===2?.73+.21*ease((t-6)/.4)-.09*ease((t-8.26)/.74):.85+.05*ease((t-9)/.95));
  };
};
