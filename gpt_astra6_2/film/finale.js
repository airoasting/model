/* A brass bell, an architectural iris, and the record the iris becomes. */
window.codexFinale = function codexFinale(canvas) {
  const T = THREE, tau = Math.PI * 2;
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(canvas.width || 1920, canvas.height || 1080, false);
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
  for(let i=0;i<=56;i++){
    const s=i/56,rad=.29+.28*s+3.21*Math.pow(s,4.27);
    profile.push(new T.Vector2(rad,-4.55+6.22*s));
  }
  const flare=mesh(new T.LatheGeometry(profile,144),brass,bellGroup);flare.rotation.x=Math.PI/2;
  torus(3.79,.089,polished,bellGroup,1.68);
  for(let i=1;i<7;i++){
    const s=.73+i*.035, r=.29+.28*s+3.21*Math.pow(s,4.27);
    torus(r+.007,.010, i%3===0?copper:polished,bellGroup,-4.55+6.22*s);
  }
  for(let i=0;i<3;i++){
    const off=(i-1)*.42;
    tube([v(-.55,off,-4.55),v(-1.8,off,-5.1),v(-3,off+.15,-4.5),v(-3.65,off+.3,-2.1),v(-3.36,off+1,-.8),v(-2.7,off+1.2,-.74),v(-2.15,off+1,-2.3),v(-2.17,off+.8,-4.1)],.13,i===1?steel:brass,bellGroup);
  }
  for(let i=0;i<4;i++){
    const p=mesh(new T.CylinderGeometry(.155,.155,.86,24),black,bellGroup);p.position.set(-2.65+i*.37,.75,-3.32);
    const cap=mesh(new T.CylinderGeometry(.215,.215,.06,24),polished,bellGroup);cap.position.copy(p.position).y+=.46;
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
  function articulate(t){
    const f=(t-3)/.375;
    for(let j=0;j<banks.length;j++){
      const {n,body,hubs,backing,grp,radius,depth}=banks[j];
      grp.rotation.z=(j%2?1:-1)*(.11*t+j*.31+.36*smooth((t-6)/1.6));
      for(let i=0;i<n;i++){
        const a=i*tau/n,travel=Math.cos(2*a-.78*f+j*.78);
        const downbeat=Math.pow(Math.max(0,Math.cos(f*Math.PI/2-j*.75-a)),3);
        const open=.30+(.50+.5*travel)*.55+.34*downbeat;
        const sz=.90+j*.133;
        mark.position.set(-Math.sin(a)*radius,Math.cos(a)*radius,depth);
        mark.rotation.order='ZXY';mark.rotation.set(-.16-open*(.63+.14*Math.sin(f*.33)),.19+.3*Math.sin(a+.6*f),a+.09*travel,'ZXY');
        mark.scale.set(sz*(1-.14*open),sz,sz);mark.updateMatrix();body.setMatrixAt(i,mark.matrix);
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
  const clock={value:0};
  const vinyl=new T.ShaderMaterial({
    uniforms:{clock},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float clock;
      void main(){
        float r=length(p), a=atan(p.y,p.x);
        float phase=clock*.48+1.85;
        float wave=.5+.5*cos(r*252.);
        float amber=pow(abs(cos(a-phase)),21.);
        float steel=pow(abs(cos(a-phase+1.55)),12.);
        float ring=.73+.27*cos(r*16.);
        float land=1.-.51*pow(max(0.,cos(r*15.+1.)),48.);
        float strike=exp(-pow(abs(clock-1.5)*4.8,2.));
        vec3 c=vec3(.006,.007,.009)+vec3(.28,.143,.054)*amber+vec3(.072,.139,.222)*steel;
        c*=land*ring*(.79+.39*wave)*(1.+.54*strike);
        c+=vec3(.004,.003,.003)*wave;
        c+=vec3(.55,.21,.042)*exp(-abs(r-1.04-4.9*(clock-1.5))*21.)*.38;
        gl_FragColor=vec4(c,1.);
      }`
  });
  const discFace=mesh(new T.RingGeometry(.81,3.30,256),vinyl,record);discFace.position.z=.072;
  torus(3.293,.032,polished,record,.035,256);torus(3.245,.010,copper,record,.085);
  const label=mesh(new T.RingGeometry(.074,1.02,160),pressing(),record);label.position.z=.087;
  torus(1.02,.012,polished,record,.098);torus(.078,.01,steel,record,.097);
  const darkHub=mesh(new T.CircleGeometry(.077,48),black,record);darkHub.position.z=.08;
  const photo=lensPass(renderer,scene,camera);
  const flareLight=new T.PointLight(0xffb452,0,14);
  scene.add(flareLight);
  const up=v(0,1,0), gaze=v(0,0,0);
  function shot(px,py,pz,tx,ty,tz,fov,roll=0){
    camera.position.set(px,py,pz);camera.up.copy(up);camera.lookAt(gaze.set(tx,ty,tz));camera.rotateZ(roll);
    camera.fov=fov;camera.updateProjectionMatrix();
  }
  return function render(t){
    t=Math.min(12,Math.max(0,t));
    bellGroup.visible=t<3; iris.visible=t>=3&&t<9; auditorium.visible=t<9;record.visible=t>8.52;
    auditorium.position.z=-90*smooth((t-8.1)/.87);
    flareLight.position.set(.2,.15, -.9+1.7*Math.sin(t*2.4));
    flareLight.intensity=t<3?1.2+2.8*Math.exp(-(t%.375)*7):0;
    record.position.set(0,0,0);record.rotation.set(0,0,0);
    record.scale.setScalar(1);clock.value=t-9;
    iris.position.z=0;
    renderer.toneMappingExposure=t<3?1.08:t<9?1.03:1.09;
    if(t<1.5){
      const u=smooth(t/1.5);
      shot(mix(7.75,4.90,u),mix(2.16,.65,u),mix(6.25,6.65,u),-.45,.1,-.38,43-.7*u,-.14+.22*u);
      bellGroup.rotation.z=-.24+.16*u;
    } else if(t<3){
      const u=(t-1.5)/1.5,k=Math.pow(u,1.48);
      bellGroup.rotation.z=-.08+.12*k;
      shot(lerpSafe(2.2,.02,u),mix(.81,.01,u),mix(8.9,-2.74,k),0,0,-5.15,48+31*k,-.08+.71*k);
    } else if(t<4.5){
      const u=smooth((t-3)/1.5);articulate(t);
      shot(mix(.3,8.7,u),mix(1.6,3.55,u),mix(24,17.4,u),0,0,-1.15,51,-.14+.28*u);
    } else if(t<6){
      const u=smooth((t-4.5)/1.5);articulate(t);
      shot(mix(9.2,4.7,u),mix(-3.2,-6.0,u),mix(7.2,2.55,u),.1,1.15,-3.3,57,-.46+.32*u);
    } else if(t<7.5){
      const u=smooth((t-6)/1.5);articulate(t);
      shot(mix(-14.7,-8.1,u),mix(8.1,11.2,u),mix(4.4,8.9,u),-.1,-.3,-.95,48,.44-.42*u);
    } else if(t<9){
      const u=smooth((t-7.5)/1.5);articulate(t);
      const close=smooth((t-8.18)/.81), seal=smooth((t-8.52)/.48);
      iris.scale.setScalar(1-.71*close);
      iris.position.z=-1.7*seal;
      record.scale.setScalar(.001+.999*seal);
      record.position.z=1.42*(1.-seal);
      label.rotation.z=1.7+(1.-seal)*1.8;
      shot(mix(1.1,0,u),mix(-2.4,0,u),mix(14,14.4,u),0,0,-1.7,mix(60,35,u),-.29+.29*u);
    } else {
      // Start on the axis of the closing iris. Settle the label on the final D major chord.
      const s=t-9;
      const u=smooth(s/1.5);
      const strike=Math.exp(-(((s-1.5)/.18)**2));
      record.rotation.set(-.065*u,-.14*u-.27*Math.sin(Math.PI*u),0,'YXZ');
      label.rotation.z=1.7*(1.-u);
      record.position.set(0,.10*Math.sin(u*Math.PI),0);
      shot(.15*u,.03*u,mix(14.4,12.94,u),-2.94*u,0,0,35,0);
      renderer.toneMappingExposure=1.09+.29*strike;
    }
    if(t<7.5)iris.scale.setScalar(1);
    const d=camera.position.distanceTo(gaze);
    const fd=t<1.5?d-1.3:t<3?Math.max(1.,d-3.95):t<4.5?d-3.3:t<6?d-5.4:t<7.5?d-5.2:t<9?d-2.5:d;
    photo(t,fd,t<1.5?6:t<3?4:t<4.5?4:t<6?6:t<7.5?5:t<9?4:1);
  };
  function lerpSafe(a,b,u){return mix(a,b,smooth(u));}
};
