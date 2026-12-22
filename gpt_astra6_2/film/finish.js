window.mountCodexAct = (act, output) => {
  const stage=document.createElement('canvas'),bloom=document.createElement('canvas');
  stage.width=1920;stage.height=1080;bloom.width=480;bloom.height=270;
  const draw=window[['codexNeedle','codexResonance','codexFinale'][act]](stage);
  const g=output.getContext('2d',{alpha:false}),b=bloom.getContext('2d');
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  function type(t) {
    const intro=act===0;
    if(!(intro&&t<3||act===2&&t>=9))return;
    const age=intro?t:t-9;
    const fade=intro?1-ease((age-2.57)/.40):ease((age-.49)/.89);
    g.save();g.globalAlpha=fade;
    const shade=g.createLinearGradient(0,0,960,0);
    for(const [x,a] of [[0,.91],[.34,.81],[.59,.65],[1,0]])shade.addColorStop(x,'rgba(6,8,14,'+a+')');
    g.fillStyle=shade;g.fillRect(0,0,960,1080);
    g.translate(122, (intro?53:78)+12*(1-ease((age-(intro?0:.52))/.73)));
    g.font='bold 68px "Helvetica Neue"';g.letterSpacing='7px';g.fillStyle='#ffcb88';
    g.fillText('GPT-6.2',2,320);
    const gold=g.createLinearGradient(0,364,0,622);
    gold.addColorStop(0,'#fff7e8');gold.addColorStop(.62,'#fff2d5');gold.addColorStop(1,'#ffd397');
    g.font='306px Instrument';g.letterSpacing='-4px';g.fillStyle=gold;
    g.fillText('Astra',7,608);
    g.restore();
  }
  return t=>{
    // Integrate the opening arches, closing gold coils and trumpet fly-through
    // at sub-frame times. Each exposure contributes to a running mean.
    const shutter=act===2?.64*ease((t-1.55)/.62)*(1-ease((t-2.68)/.18)):
      act===1?Math.max(.56*ease((t-8.33)/.35)*(1-ease((t-8.83)/.15)),
        .54*ease((t-10.84)/.4)*(1-ease((t-11.94)/.06))):0;
    const samples=shutter>.01?(act===1?3:5):1;
    for(let k=0;k<samples;k++){
      draw(t+((k+.5)/samples-.5)*shutter/60);
      g.globalAlpha=1/(k+1);
      g.drawImage(stage,0,0);
    }
    g.globalAlpha=1;
    b.filter='contrast(216%) brightness(67%) blur(6px)';
    b.drawImage(samples>1?output:stage,0,0,480,270);
    g.save();g.globalCompositeOperation='screen';g.globalAlpha=.193;
    g.drawImage(bloom,0,0,1920,1080);g.restore();
    type(t);
  };
};
