/* An etched string, an ebony bridge, a resonant vault and a suspended spiral. */
window.codexResonance = function codexResonance(canvas) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance',preserveDrawingBuffer:true});
  renderer.setSize(canvas.width || 1920,canvas.height || 1080,false);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,canvas.width/canvas.height,.035,160);
  const movement={value:0};
  scene.background=new T.Color('#090b12');
  const macro=new T.Group(),vault=new T.Group(),vortex=new T.Group();scene.add(macro,vault,vortex);
  const surface=`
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
      float beat=time/.375;
      float bar=mod(beat,4.);
      float age=fract(beat);
      float pitch=bar<1.?1.:bar<2.?4.:bar<3.?8.:3.+min(3.,floor(beat/4.));
      if(time<4.5)pitch=clamp(pitch,1.,8.);
      float breath=1.-smoothstep(5.5,5.72,time)*(1.-smoothstep(5.97,6.,time));
      if(wire>.5){
        // The flute answers the clarinet .42 beats later, from the other side.
        float carrier=1.-smoothstep(.05,.22,abs(lane-pitch));
        float response=1.-smoothstep(.05,.22,abs(lane-9.+pitch));
        float first=exp(-pow(abs(wp.x+3.7-age*8.)*1.38,2.));
        float second=exp(-pow(abs(wp.x-4.+(age-.42)*12.)*1.45,2.))*step(.42,age);
        c+=vec3(5.,2.06,.43)*carrier*(first+.30*exp(-age*4.));
        c+=vec3(1.4,3.,4.)*response*(second+.14*step(.42,age)*exp(-max(0.,age-.42)*7.));
      }else if(lane>=0.){
        float speed=time<9.?1.:2.;
        float dist=abs(fract(coord*.83-beat*.25*speed+lane*.009)-.5);
        float chase=exp(-dist*48.);
        float bow=exp(-fract(beat*.5-lane*.024)*6.);
        float call=exp(-abs(lane-1.-42.*fract(beat/4.))*1.2);
        float roll=smoothstep(9.,11.7,time);
        c*=.63+.34*sin(lane*.23+time*2.);
        c+=base*(.57*bow+.024+.033*roll)+vec3(1.,.36,.066)*(2.4*chase+1.12*call);
        c+=vec3(.06,.24,.49)*pow(max(0.,sin(5.*coord+lane*.127+time*.7)),10.)*fres;
        c+=vec3(1.,.6,.24)*roll*exp(-fract(beat*2.)*5.)*.17;
      }
      float fog=1.-exp(-.0013*pow(distance(wp,cameraPosition),2.));
      c=mix(c,vec3(.008,.015,.024),fog*.84);
      c*=.17+.83*breath;
      c*=1.-.74*smoothstep(11.86,11.97,time);
      gl_FragColor=vec4(max(c,vec3(0.)),1.);
    }`;
  const ordinary=`
    varying vec3 wp;varying vec3 wn;varying float lane;varying float coord;
    uniform float time;uniform float isWire;
    void main(){
      vec3 p=position;vec3 n=normal;
      if(isWire>.5){
        float l=modelMatrix[3].z;
        float impulse=exp(-pow(abs(fract(p.x*.034-time/1.5+l*.018)-.5)*5.8,2.));
        float a=p.x*1.52-time*21.+l*.8;
        impulse*=1.-smoothstep(3.9,4.34,abs(p.x));
        p.y+=sin(a)*(.009+.056*impulse);p.z+=cos(a*.5)*impulse*.03;
        n.x-=cos(a)*(.022+.14*impulse)*n.y;
      }
      wp=(modelMatrix*vec4(p,1.)).xyz;wn=normalize(mat3(modelMatrix)*n);
      lane=isWire>.5?modelMatrix[3].z/1.02+4.5:-1.;coord=(p.x+32.)/56.;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  function material(color,options={}){
    return new T.ShaderMaterial({uniforms:{time:movement,tone:{value:new T.Color(color)},wire:{value:options.wire?1:0},blackness:{value:options.black?1:0},isWire:{value:options.wire?1:0}},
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
      q.x+=sin(a)*1.05*sin(z*.22+time*.83);
      q.y+=sin(a)*.72*cos(z*.31-time*1.8+u*2.);
      q=roll(.56*sin(z*.192+time*.83)+z*.033)*q;
      return vec3(q.x,q.y,z+1.24*sin(a*2.+time*.82+z*.18));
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
      q.x+=sin(a)*1.05*sin(z*.22+time*.83);q.y+=sin(a)*.72*cos(z*.31-time*1.8+a/PI*2.);
      q=roll(.56*sin(z*.192+time*.83)+z*.033)*q;
      return vec3(q,z+1.24*sin(a*2.+time*.82+z*.18));
    }
    void main(){
      float u=position.x,b=position.y*2.*PI;vec3 c=path(u,id),tan=normalize(path(u+.001,id)-path(u-.001,id));
      vec3 a=normalize(cross(tan,vec3(0.,1.,0.))),d=normalize(cross(tan,a));vec3 n=a*cos(b)+d*sin(b);
      wp=(modelMatrix*vec4(c+n*.026,1.)).xyz;wn=mat3(modelMatrix)*n;lane=id;coord=u;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  place(vault,parametric(13,120,5),material('#e89764',{vertex:ties}));
  const spiral=paramHeader+`
    vec3 profile(float u,float k){
      float s=(k-15.)/15.,a=u*PI*2.25;
      float ph=a+s*.84+time*.49;
      float radius=3.88+1.17*sin(a*1.35+.5+time*.38)+s*(.90+.36*sin(a));
      vec3 p=vec3(radius*cos(ph),radius*sin(ph)*.80,2.95*s+1.05*sin(a*1.7-time*.41)+1.65*(u-.5));
      p.xy+=vec2(.60*sin(a*.63),.38*cos(a*.77));
      p.yz=roll(.13*sin(a*1.65)+.24)*p.yz;
      return p;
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
      vec3 p=c+wa*width*cos(b)+da*thick*sin(b);
      vec3 n=normalize(wa*cos(b)/width+da*sin(b)/thick);
      wp=(modelMatrix*vec4(p,1.)).xyz;wn=mat3(modelMatrix)*n;lane=id;coord=u;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  place(vortex,parametric(31,120,12),material('#ffb95a',{vertex:spiral}));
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
  const photo=lensPass(renderer,scene,camera);
  const aim=new T.Vector3();
  function frame(position,target,roll,fov){
    camera.position.fromArray(position);aim.fromArray(target);camera.up.set(0,1,0);camera.lookAt(aim);camera.rotateZ(roll);
    camera.fov=fov;camera.updateProjectionMatrix();
  }
  return function render(localSeconds){
    const t=Math.max(0,Math.min(11.9999,localSeconds)),shot=Math.floor(t/1.5),u=t/1.5-shot;
    dust.visible=t>=4.5;dust.rotation.z=t*.135;
    dust.material.opacity=.37*(1-Math.max(0,Math.min(1,(t-11.82)*6)));
    movement.value=t;macro.visible=shot<3;vault.visible=shot>=3&&shot<6;vortex.visible=shot>=6;
    if(shot===0)frame([-9.8+5.9*u,2.37+.85*u,1.50-3.6*u],[-2.+4.*u,.04,.2],.23-.36*u,44);
    if(shot===1)frame([2.1-1.24*u,5.75+.61*u,3.22-3.48*u],[1.8-.66*u,-.05,.12],-.69+.46*u,49);
    if(shot===2)frame([-.15+2.05*u,1.2+1.18*u,-6.53+.4*u],[1.1+1.32*u,.1,-.68+1.68*u],.20-.36*u,48);
    if(shot===3)frame([-1.1+1.75*u,-.30+1.9*u,18.-15.9*u],[.45,1.09,-12.-u],-.17+u*.33,62-6*u);
    if(shot===4)frame([9.6+1.43*u,6.75-2.9*u,-6.+7.*u],[-.3,.95,-1.4+u*4.3],.62-.32*u,52);
    if(shot===5)frame([-.4+u*2.15,-1.95+u*3.0,-11.2+u*17.1],[1.1,4.0,7.1+u*4.3],-.54+u*.96,70-15*u);
    if(shot===6){vortex.rotation.set(.4+u*.53,-.56+u*.68,.30-u*.16);frame([5.7-3.93*u,2.86+u*.71,5.89+u*4.99],[.4,-.15,.12],-.30+u*.35,49)}
    if(shot===7){
      // Unwind toward the circular throat of the next shot.
      const k=u*u*(3.-2.*u);
      vortex.rotation.set(.93-.91*k,.12+.4*k,.14-.53*k);
      frame([1.77+4.4*k,3.57-2.08*k,10.88-1.55*k],[.4-.5*k,-.15,.12],.05-.24*k,49+11*k);
    }
    const distance=camera.position.distanceTo(aim);
    photo(t,[distance*.87,distance,distance*.94,10,8,8,6.8,9][shot],
      [6.5,11,8,3,4,3,4,5][shot],shot<3?.92:.87);
  };
};
