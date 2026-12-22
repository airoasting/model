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
    const fade=intro?1-ease((age-2.57)/.40):ease(age/.46);
    g.save();g.globalAlpha=fade;
    const shade=g.createLinearGradient(0,0,960,0);
    for(const [x,a] of [[0,.87],[.34,.74],[.59,.54],[1,0]])shade.addColorStop(x,'rgba(6,8,14,'+a+')');
    g.fillStyle=shade;g.fillRect(0,0,960,1080);
    g.translate(122, (intro?0:-30)+16*(1-ease(age/.58)));
    g.font='bold 46px "Helvetica Neue"';g.letterSpacing='8px';g.fillStyle='#ffcb88';
    if(!intro){g.letterSpacing='1.2px';g.font='bold 58px "Helvetica Neue",sans-serif';}
    g.fillText(intro?'GPT-6.2':'GPT-6.2 Astra',2,329);
    const gold=g.createLinearGradient(0,364,0,622);
    gold.addColorStop(0,'#fff7e8');gold.addColorStop(.62,'#fff2d5');gold.addColorStop(1,'#ffd397');
    g.font=(intro?306:289)+'px Instrument';g.letterSpacing='-4px';g.fillStyle=gold;
    g.fillText(intro?'Astra':'Codex',intro?7:-9,608);
    g.restore();
  }
  return t=>{
    draw(t);
    g.drawImage(stage,0,0);
    b.filter='contrast(235%) brightness(70%) blur(4px)';
    b.drawImage(stage,0,0,480,270);
    g.save();g.globalCompositeOperation='screen';g.globalAlpha=.17;
    g.drawImage(bloom,0,0,1920,1080);g.restore();
    type(t);
  };
};
