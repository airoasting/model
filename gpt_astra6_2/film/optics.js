// Resolve the scene in linear light. The lens focuses at a distance measured
// along the camera axis. Keep near silhouettes out of the far bokeh.
window.lensPass = function(renderer, scene, camera, start=0) {
  const T=THREE, w=renderer.domElement.width, h=renderer.domElement.height;
  // A warm overhead key and a cooler edge light travel slowly over the metal.
  const key=new T.DirectionalLight(0xffc17d,1.08);
  const rim=new T.DirectionalLight(0x95c7f2,.72);
  scene.add(key,rim);
  const plate=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(w,h)});
  const screen=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={plate:{value:plate.texture},depth:{value:plate.depthTexture},clip:{value:new T.Vector2(camera.near,camera.far)},
    focus:{value:0},stops:{value:0},gain:{value:1},seconds:{value:0},time:{value:0}};
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D plate,depth;
      uniform float focus,stops,gain,time,seconds;
      uniform vec2 clip;
      varying vec2 st;
      float coc(vec2 p){
        float d=texture2D(depth,p).x;
        return clamp(stops*(1.-focus*mix(1./clip.x,1./clip.y,d)),-14.,14.);
      }
      void main(){
        vec3 c=texture2D(plate,st).rgb;
        float z=coc(st),rad=abs(z);
        if(rad>.6){
          float sum=1.;
          vec2 unit=vec2(1.,0.);
          for(int i=0;i<32;i++){
            unit=mat2(-.73737,.67549,-.67549,-.73737)*unit;
            vec2 p=st+unit*sqrt((float(i)+.5)/32.)*rad/vec2(1920.,1080.);
            float w=smoothstep(-2.5,-.25,coc(p)-min(0.,z));
            sum+=w;c+=texture2D(plate,p).rgb*w;
          }
          c/=sum;
        }
        vec2 q=st*2.-1.;
        float edge=smoothstep(.16,1.86,dot(q,q));
        // Feathered shafts in the stage haze. Linear depth limits the light
        // between the lens and each surface, including the grooves and wires.
        float dz=1./mix(1./clip.x,1./clip.y,texture2D(depth,st).x);
        float haze=1.-exp(-.56*dz/max(.65,focus));
        float x=st.x*1.77778, y=1.-st.y;
        float center=1.19+.22*sin(seconds*.341+.57)+.055*cos(seconds*.73);
        float b=(x-center+.46*y)/(.26+.46*y);
        float shaft=exp(-b*b*1.22)*exp(-2.55*y);
        float ray=exp(-pow(abs(b-.49)*3.2,2.))+.42*exp(-pow(abs(b+.46)*6.,2.));
        vec2 back=vec2(x-center+.28*y,(y+.082)*1.34);
        vec2 cool=vec2(x-1.69+.14*cos(seconds*.29),y-.61);
        vec3 amber=vec3(1.,.59,.267),blue=vec3(.23,.50,1.);
        float hot=exp(-3.65*dot(back,back));
        vec3 mist=amber*(.155*shaft+.039*ray*exp(-2.32*y)+.053*hot);
        mist+=blue*.030*exp(-4.1*dot(cool,cool))+vec3(.0035,.005,.008);
        float bg=smoothstep(1.08,2.35,dz/max(1.,focus));
        c*=gain*(1.-.26*edge);
        c*=1.+.26*hot*amber+.075*blue*smoothstep(.4,1.,st.x);
        c=c*(1.-.073*haze)+mist*haze*(.52+.48*bg);
        // Compress the shoulders of the bright reflectors and retain their hue.
        float peak=max(c.r,max(c.g,c.b));
        c*=1./(1.+.083*max(0.,peak-.83));
        c=ACESFilmicToneMapping(max(c,vec3(0.)));
        c=linearToOutputTexel(vec4(c,1.)).rgb;
        c=(c-.18)*1.036+.18+vec3(.002,.009,.019)*exp(-c*6.);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(time*24.),vec2(.06711,.005837))));
        gl_FragColor=vec4(c+.009*(grain-.5),1.);
      }`
  })));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  return (time,focus,stops,exposure=1)=>{
    const sec=time+start;
    key.position.set(-3.7+3.1*Math.sin(sec*.32),7,1.7+2.73*Math.cos(sec*.23));
    rim.position.set(5.4,2.4+Math.sin(sec*.37),-4.9);
    uniforms.seconds.value=sec;
    uniforms.time.value=time;uniforms.focus.value=focus;
    uniforms.stops.value=stops;uniforms.gain.value=exposure;
    renderer.setRenderTarget(plate);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(screen,lens);
  };
};

// The four notes D F A E form the maker's mark on both pressings.
window.pressing = function() {
  const c=document.createElement('canvas'); c.width=c.height=1024;
  const g=c.getContext('2d');g.translate(512,512);
  const ink=g.createRadialGradient(-150,-200,0,0,0,520);
  ink.addColorStop(0,'#e35329');ink.addColorStop(.72,'#af2718');ink.addColorStop(1,'#771917');
  g.fillStyle=ink;g.fillRect(-512,-512,1024,1024);
  g.fillStyle=g.strokeStyle='#ffe1a1';g.textAlign='center';
  for(const [r,w] of [[480,5],[465,2],[450,1],[122,2],[110,4]]){
    g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
  }
  g.font='295px Instrument';g.fillText('Astra',-12,-142);
  g.font='bold 51px Helvetica Neue';g.letterSpacing='9px';g.fillText('GPT-6.2',4,372);
  g.lineWidth=5;g.beginPath();
  const notes=[0,3,7,2].map((n,i)=>[i*105-157.5,263-13*n]);
  notes.forEach(([x,y])=>g.lineTo(x,y));g.stroke();
  for(const [x,y] of notes){
    g.beginPath();g.arc(x,y,23,0,2*Math.PI);g.fill();
  }
  for(const s of [-1,1]){
    g.save();g.translate(s*302,16);g.scale(1.5,1.5);
    g.beginPath();g.moveTo(0,-57);
    for(let i=0;i<4;i++){g.quadraticCurveTo(3,-3,57,0);g.rotate(Math.PI/2)}
    g.fill();g.restore();
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return new THREE.MeshStandardMaterial({color:0xffffff,map,roughness:.42,metalness:.22,envMapIntensity:.65});
};
