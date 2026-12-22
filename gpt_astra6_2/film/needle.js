/* Opening movement: lacquer, stylus, a single pressing, and bowed strings. */
window.codexNeedle = function codexNeedle(canvas) {
  const T = window.THREE, tau = Math.PI * 2;
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:"high-performance", preserveDrawingBuffer:true});
  renderer.setPixelRatio(1);
  renderer.setSize(canvas.width || 1920, canvas.height || 1080, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(39,16/9,.035,180);
  scene.background = new T.Color(0x0a0f16);
  scene.fog = new T.FogExp2(0x0a1018,.018);
  const v = (x,y,z)=>new T.Vector3(x,y,z);
  const clamp = x=>Math.max(0,Math.min(1,x));
  const smooth = x=>{x=clamp(x);return x*x*(3-2*x)};
  const mix = (a,b,p)=>a+(b-a)*p;
  const refl = document.createElement("canvas");refl.width=768;refl.height=384;
  const ec = refl.getContext("2d");
  const sky=ec.createLinearGradient(0,0,0,384);
  [[0,"#29221c"],[.23,"#292d32"],[.44,"#090b10"],[.53,"#29251e"],[.7,"#100e10"],[1,"#08090c"]].forEach(([t,c])=>sky.addColorStop(t,c));ec.fillStyle=sky;ec.fillRect(0,0,768,384);
  function box(x,y,w,h,c) {ec.fillStyle=c;ec.fillRect(x,y,w,h)}
  box(58,70,136,40,"#e5e6ea");box(72,114,109,4,"#eff6fb");box(230,108,31,120,"#fff1cd");
  box(330,44,119,21,"#ffd5a0");box(452,132,70,10,"#eb5c29");box(475,148,65,2,"#ffb464");box(554,72,62,88,"#bfccdf");box(665,50,22,144,"#fbfaed");box(721,126,42,22,"#4d6fdd");
  const tex=new T.CanvasTexture(refl);tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;
  const pm=new T.PMREMGenerator(renderer),target=pm.fromEquirectangular(tex);scene.environment=target.texture;pm.dispose();
  const metal=(color,rough=.2,metalness=1,level=2.4)=>new T.MeshStandardMaterial({color,roughness:rough,metalness,envMapIntensity:level});
  const chrome=metal(0xe6e9e9,.16,1,3.1), burnished=metal(0xbf8650,.24,.96,2.7),black=metal(0x292724,.19,.83),steel=metal(0x8d9097,.22,.99,2.8);
  const ebony=metal(0x151622,.32,.6), gold=metal(0xffaf46,.25,.95,3.2), blue=metal(0x2a43ab,.2,.85,2.5);
  function emission(color,intensity){return new T.MeshStandardMaterial({color,metalness:.52,roughness:.22,emissive:color,emissiveIntensity:intensity})}
  const scarlet=emission(0xc02d09,.8),hot=emission(0xfe7c1a,1.65),pearl=emission(0xffdfa2,.8);
  function mesh(parent,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m}
  function cyl(parent,r1,r2,h,mat,x,y,z,segments=48){return mesh(parent,new T.CylinderGeometry(r1,r2,h,segments),mat,x,y,z)}
  function sphere(parent,r,mat,x,y,z){return mesh(parent,new T.SphereGeometry(r,24,14),mat,x,y,z)}
  function rod(parent,a,b,r,mat,r2=r){const d=b.clone().sub(a),m=mesh(parent,new T.CylinderGeometry(r2,r,d.length(),10),mat);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return m}
  function tube(parent,points,r,mat,segments=46){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,8,false),mat)}
  function ring(parent,r,tubeRadius,mat,y=0){const m=mesh(parent,new T.TorusGeometry(r,tubeRadius,6,180),mat,0,y,0);m.rotation.x=Math.PI/2;return m}
  function arc(parent,r,height,a,b,thickness,mat,offsetX=0,offsetZ=0){
    const arr=[];for(let j=0;j<=32;j++){const theta=mix(a,b,j/32);arr.push(v(offsetX+r*Math.cos(theta),height,offsetZ+r*Math.sin(theta)))}
    return tube(parent,arr,thickness,mat,56)
  }
  function directional(col,energy,x,y,z){const l=new T.DirectionalLight(col,energy);l.position.set(x,y,z);scene.add(l)}
  directional(0xffdbb3,2.8,-5,9,8);directional(0xc7dbff,2.4,8,5,-5);directional(0xff5e22,1.75,-5,2,-2);
  scene.add(new T.HemisphereLight(0xc5d3df,0x473223,.45));
  // A modulated spiral normal field resolves into individual walls in the macro.
  // fwidth averages subpixel ridges instead of allowing them to shimmer.
  const lacquer=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{clock:{value:0},stylus:{value:new T.Vector2(2.497,2.298)},studio:{value:tex}},
    vertexShader:`
      varying vec3 worldP;varying vec3 localP;
      void main(){localP=position;vec4 w=modelMatrix*vec4(position,1.);worldP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}
    `,
    fragmentShader:`
      uniform float clock;uniform vec2 stylus;uniform sampler2D studio;varying vec3 worldP;varying vec3 localP;
      const float PI=3.14159265;
      float sat(float a){return clamp(a,0.,1.);}
      float lightStrip(vec3 d,vec3 dir,float f,float y,float softness){
        vec3 h=normalize(vec3(dir.x,0.,dir.z));
        return exp(-pow(abs(dot(d,vec3(-h.z,0.,h.x)))*f,2.))*exp(-pow((d.y-y)*softness,2.))*smoothstep(.0,.6,dot(d,h));
      }
      void main(){
        vec2 p=localP.xy;float radius=length(p);float a=atan(p.y,p.x);
        vec2 radial=normalize(vec2(p.x,-p.y)+.00001);
        float freq=48.;float spiral=radius*freq+a/6.28318+.125*sin(radius*29.+a*1.7+clock*.52)+.045*sin(a*32.+radius*3.-clock*.8);
        float smoothGroove=1.-smoothstep(.105,.32,fwidth(radius)*freq);float ridge=sin(spiral*6.28318)*smoothGroove;
        float cut=cos(spiral*6.28318)*smoothGroove;
        float grooveMask=smoothstep(1.48,1.57,radius)*(1.-smoothstep(5.49,5.57,radius));
        vec3 N=normalize(vec3(radial.x*.022*ridge*grooveMask,1.,radial.y*.022*ridge*grooveMask));if(!gl_FrontFacing)N=-N;
        vec3 V=normalize(cameraPosition-worldP),R=reflect(-V,N);
        vec2 uv=vec2(atan(R.z,R.x)/6.283185+.5,asin(clamp(R.y,-1.,1.))/PI+.5);
        vec3 lighting=texture2D(studio,uv).rgb;
        vec3 tangent=normalize(vec3(-radial.y,0.,radial.x));
        vec3 H=normalize(V+normalize(vec3(-.65,.95,-.33)));
        float sweep=pow(max(0.,1.-pow(abs(dot(tangent,H)),1.25)),6.);
        vec3 H2=normalize(V+normalize(vec3(.72,.62,-.5)));
        float blueSweep=pow(max(0.,1.-pow(abs(dot(tangent,H2)),1.23)),9.);
        float band=.82+.18*cos(radius*21.+.16*sin(a*3.)+clock*.15);
        vec3 c=vec3(.007,.009,.012)+pow(lighting,vec3(1.35))*.065;
        c+=grooveMask*band*(vec3(.13,.073,.032)*sweep+vec3(.045,.089,.142)*blueSweep)*(.80+.2*ridge);
        c+=vec3(1.,.62,.30)*lightStrip(R,vec3(-.8,0.,.48),4.3,.44,4.)*.55;
        c+=vec3(.79,.84,.97)*lightStrip(R,vec3(.7,0.,-.59),7.4,.6,5.)*.53;
        c+=vec3(.021,.016,.014)*grooveMask*ridge*(.45+.5*sweep);
        float land=pow(max(0.,cos(radius*7.2+sin(a+clock*.20)*.031)),165.);c*=1.-.28*land*grooveMask;
        float fres=pow(1.-abs(dot(N,V)),4.);c+=vec3(.09,.075,.062)*fres;
        float d=length(worldP.xz-stylus);
        float beat=mod(clock,.375);
        float impact=exp(-beat*6.);
        float wave=exp(-abs(d-beat*3.8)*45.)*exp(-beat*8.);
        float trail=exp(-abs(radius-length(stylus))*55.)*exp(-d*1.55);
        c+=vec3(1.,.32,.055)*(.55*wave+(.35+impact)*trail+exp(-d*14.)*(2.+5.*impact));
        c*=1.-.19*cut*grooveMask;
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  // The lacquer face, outer edge, label and spindle belong to one record.
  const record=new T.Group();scene.add(record);
  const radius=5.6;
  cyl(record,radius,radius-.013,.075,black,0,-.043,0,184);
  const face=mesh(record,new T.RingGeometry(.08,radius,208,1),lacquer,0,.001,0);
  face.rotation.x=-Math.PI/2;
  ring(record,radius-.016,.009,steel,-.023);
  cyl(record,1.45,1.45,.018,burnished,0,.012,0,110);
  const badge=mesh(record,new T.RingGeometry(.16,1.426,192),pressing(),0,.028,0);
  badge.rotation.x=-Math.PI/2;
  ring(record,1.43,.009,gold,.028);
  cyl(record,.145,.19,.16,chrome,0,.09,0);
  sphere(record,.14,chrome,0,.166,0).scale.y=.48;
  const arm=new T.Group();scene.add(arm);
  // Balanced arm and perforated magnesium headshell; the needle meets the groove.
  const pivot=v(4.23,.79,-3.60),elbow=v(3.60,.77,-.84),tip=v(2.34,.038,2.56);
  cyl(arm,.46,.51,.50,black,pivot.x,.275,pivot.z);
  cyl(arm,.39,.50,.20,burnished,pivot.x,.61,pivot.z);
  sphere(arm,.34,steel,pivot.x,.81,pivot.z);
  tube(arm,[v(4.78,.87,-5.10),pivot,v(4.08,.79,-2.60),elbow,v(3.60,.72,.20),v(3.00,.62,1.50)],.090,chrome);
  const backA=v(4.30,.82,-3.92),backB=v(4.62,.86,-4.88);rod(arm,backA,backB,.37,steel);
  for(let i=0;i<8;i++){const a=backA.clone().lerp(backB,i/8),b=backA.clone().lerp(backB,(i+.23)/8);rod(arm,a,b,.383,black)}
  const shell=new T.Group();arm.add(shell);shell.position.set(2.71,.58,1.78);shell.rotation.y=-.39;
  function outline(pts){let s=new T.Shape();s.moveTo(...pts[0]);for(const p of pts.slice(1))s.lineTo(...p);s.closePath();return s}
  const profile=outline([[-.31,-.69],[.21,-.76],[.35,-.40],[.34,.10],[.20,.67],[-.19,.68],[-.34,.46]]);
  for(let j=0;j<3;j++){const path=new T.Path();path.absellipse(.015,-.26+j*.25,.142,.065,0,tau,true);profile.holes.push(path)}
  const shellGeo=new T.ExtrudeGeometry(profile,{depth:.095,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.021,curveSegments:8});
  const top=mesh(shell,shellGeo,chrome);top.rotation.x=Math.PI/2;
  // The 2D plate's y axis turns into the world z axis.
  const cartridge=mesh(shell,new T.BoxGeometry(.41,.23,.72),ebony,0,-.22,.18);
  const pickup=mesh(shell,new T.BoxGeometry(.38,.10,.34),burnished,0,-.345,.42);
  for(const side of [-1,1]) {
    for(let j=0;j<11;j++){
      const fin=mesh(shell,new T.BoxGeometry(.009,.135,.014),steel,side*.206,-.212,-.082+j*.04);
    }
    const bolt=cyl(shell,.037,.037,.013,black,.117*side,-.343,.595,24);
    bolt.rotation.x=Math.PI/2;
    const cross=mesh(shell,new T.BoxGeometry(.049,.006,.005),chrome,.117*side,-.343,.603);
    cross.rotation.z=side*.55;
  }
  mesh(shell,new T.BoxGeometry(.42,.012,.72),burnished,0,-.141,.18);
  mesh(shell,new T.BoxGeometry(.39,.022,.35),black,0,-.392,.42);
  for(let j=0;j<4;j++){
    const h=[.042,.07,.104,.06][j];
    mesh(shell,new T.BoxGeometry(.026,h,.009),gold,(j-1.5)*.055,-.266+h*.5,.542);
  }
  const pin=v(0,-.51,.56);rod(shell,v(.02,-.33,.31),pin,.036,gold,.015);
  const gem=mesh(shell,new T.OctahedronGeometry(.087),metal(0xf9e8c8,.10,.54),pin.x,pin.y,pin.z);gem.scale.set(.56,1.1,.53);
  for(const x of [-.22,.23]){cyl(shell,.071,.061,.045,black,x,.05,-.48,20);mesh(shell,new T.BoxGeometry(.082,.006,.013),steel,x,.077,-.48)}
  tube(shell,[v(.27,0,-.05),v(.68,.09,.07),v(.84,.11,.10)],.025,chrome,14);
  [0xb72116,0x115c93,0xab8355].forEach((col,i)=>tube(arm,[v(3.07+i*.045,.64,1.22),v(3.14+i*.065,.56,1.62),v(2.92+i*.08,.44,1.81)],.016,metal(col,.34,.55),16));
  // Each wire follows a short groove arc, then leaves the rim on its tangent.
  function strand(distance, lane=0) {
    const r=3.85+lane*.095, theta=.66;
    if(distance<0){
      const a=theta+distance/r;
      return v(r*Math.cos(a),.013+.002*lane,r*Math.sin(a));
    }
    const spread=distance*distance*.0028*lane;
    return v((r+spread)*Math.cos(theta)-distance*Math.sin(theta),
             .013+.002*lane+(.057+.0016*lane)*distance*distance,
             (r+spread)*Math.sin(theta)+distance*Math.cos(theta));
  }
  const stringWorld=new T.Group();scene.add(stringWorld);
  for(let j=-8;j<=8;j++){
    const points=[];
    for(let k=0;k<=160;k++)points.push(strand(mix(-4.8,36,k/160),j));
    tube(stringWorld,points,j%4===0?.014:.009,j%5===0?chrome:gold,180);
  }
  const runners=Array.from({length:8},(_,i)=>{
    const mat=new T.MeshBasicMaterial({color:new T.Color(6,2.8,1.0)});
    const obj=sphere(stringWorld,.04,mat,0,0,0);
    return {obj,lane:([-5,0,5,-2][i%4]+(i>=4?1:0))};
  });
  const arches=new T.Group();scene.add(arches);
  // Out-of-focus sets of standing light bars shape a real three-dimensional background.
  for(let i=0;i<13;i++){
    const angle=2.7+i*.155,r=11.5+.65*Math.sin(i*.83),x=r*Math.cos(angle),z=r*Math.sin(angle);
    let p0=v(x,-6,z),p1=v(x+.9*Math.cos(angle),5+.7*Math.sin(i),z+.9*Math.sin(angle));rod(arches,p0,p1,i%3===0?.045:.021,i%5===0?blue:i%3===0?hot:burnished);
  }
  const floor=mesh(scene,new T.PlaneGeometry(180,180),metal(0x1d1917,.24,.74,1.25),0,-7.3,0);floor.rotation.x=-Math.PI/2;
  // Sparse floating filings catch the studio light at different depths.
  const dustGeo=new T.BufferGeometry(),coords=[];let seed=35178091;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<155;i++)coords.push((random()-.5)*33,(random()-.5)*14,(random()-.5)*24);
  dustGeo.setAttribute("position",new T.Float32BufferAttribute(coords,3));const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xab9473,size:.019,transparent:true,opacity:.61,depthWrite:false}));scene.add(dust);
  const key=new T.PointLight(0xff7629,.13,1.8);key.position.set(2.497,.09,2.298);scene.add(key);
  const photo=lensPass(renderer,scene,camera);
  const cpos=new T.Vector3(),tar=new T.Vector3();
  function lens(p0,p1,a0,a1,prog,fov,roll=0){
    cpos.copy(p0).lerp(p1,prog);tar.copy(a0).lerp(a1,prog);
    camera.position.copy(cpos);camera.up.set(0,1,0);camera.lookAt(tar);
    camera.rotateZ(roll);camera.fov=fov;camera.updateProjectionMatrix();
  }
  function render(t){
    
    lacquer.uniforms.clock.value=t;dust.rotation.y=t*.027;
    badge.rotation.z=-t*2.094395+4.3;
    const pulse=Math.exp(-((t+.001)%.375)*6);
    gem.material.emissive.setRGB(1,.29,.025);gem.material.emissiveIntensity=1.5+4*pulse;
    key.intensity=.046+.115*pulse;
    arm.position.y=.025*Math.exp(-t*5);
    stringWorld.visible=t>=7.5;
    if(t<3){
      const q=t/3,s=smooth(q);
      lens(v(6.95,6.40,10.3),v(4.8,5.65,9.95),v(-2.64,.15,2.55),v(-2.59,.15,2.64),s,40-.8*s,-.08+.068*s);
    }else if(t<4.5){
      const q=(t-3)/1.5;
      lens(v(3.84,.58,3.67),v(2.63,.34,3.59),v(2.59,.29,2.22),v(2.49,.17,2.3),q,39-5*q,-.13+.085*q);
    }else if(t<6){
      const q=(t-4.5)/1.5;
      lens(v(-3.59,1.15,4.8),v(-.89,1.62,3.18),v(.23,.16,-.50),v(.18,.13,-.18),smooth(q),55-8*q,.22-.12*q);
    }else if(t<7.5){
      const q=(t-6)/1.5;
      lens(v(-2.39,8.8,3.96),v(-1.14,6.51,2.24),v(.83,.02,-.55),v(.45,-.28,-.1),q,44+q*3,-.37+q*.72);
    }else {
      const u=(t-7.5)/4.5;
      const along=-4.15+12.6*(.60*u+.40*u*u);
      runners.forEach(({obj,lane},i)=>{
        const age=(t-7.5+3-.375*i)%3;
        const d=along-1+age*7.4;
        obj.position.copy(strand(d,lane));obj.position.y+=.024;
        obj.quaternion.setFromUnitVectors(v(0,0,1),strand(d+.05,lane).sub(strand(d,lane)).normalize());
        obj.scale.set(.7,.7,2.8).multiplyScalar(1.-smooth((age-1.0)/.75));
      });
      const eye=strand(along),aim=strand(along+2.6);
      eye.y+=mix(1.65,.73,smooth(u));
      eye.x+=mix(.95,.31,smooth(u));
      aim.y+=.10+.20*u;
      camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);
      camera.rotateZ(-.13+.61*smooth(u));camera.fov=47+10*smooth(u);
      camera.updateProjectionMatrix();
    }
    const point=t<3?v(1.8,.1,1.8):t<4.5?v(2.49,.08,2.3):t<7.5?v(0,.1,0):tar;
    camera.updateMatrixWorld();
    const focus=t<7.5?-point.applyMatrix4(camera.matrixWorldInverse).z:3.0;
    photo(t,focus,t<3?6:t<4.5?18:t<6?14:t<7.5?5:3.5);
  }
  return render;
};
