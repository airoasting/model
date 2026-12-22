// Resolve the scene in linear light. The lens focuses at a distance measured
// along the camera axis. Keep near silhouettes out of the far bokeh.
window.lensPass = function(renderer, scene, camera) {
  const T=THREE, w=renderer.domElement.width, h=renderer.domElement.height;
  const plate=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(w,h)});
  const screen=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={plate:{value:plate.texture},depth:{value:plate.depthTexture},clip:{value:new T.Vector2(camera.near,camera.far)},
    focus:{value:0},stops:{value:0},gain:{value:1},time:{value:0}};
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D plate,depth;
      uniform float focus,stops,gain,time;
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
        c*=gain*(1.-.39*edge);
        c=ACESFilmicToneMapping(max(c,vec3(0.)));
        c=linearToOutputTexel(vec4(c,1.)).rgb;
        c=(c-.18)*1.036+.18+vec3(.002,.009,.019)*exp(-c*6.);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(time*24.),vec2(.06711,.005837))));
        gl_FragColor=vec4(c+.009*(grain-.5),1.);
      }`
  })));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  return (time,focus,stops,exposure=1)=>{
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
