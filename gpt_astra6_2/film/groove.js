// Seconds in the 80 BPM mix. Note attacks were measured from the rendered
// instruments (including their leading breaths), not snapped to a MIDI grid.
window.groove=(()=>{
  const keys=[.124,.476,.834,.91,1.403,2.244,2.588,2.75];
  const sax=[2.782,3.227,3.877,4.874,5.331,6.796,7.149,7.695,8.746,10.151,10.447,10.568,11.243,23.682,
    24.032,25.086,25.552,26.068,26.928,27.024,27.74,28.187,28.527,29.727,30.038,31.163,31.516,32.01,
    32.388,33.072,33.826,34.552];
  const bass=[0.834,2.588,2.978,4.136,4.84,5.674,6.011,7.154,7.497,8.7,8.997,10.035,10.501,11.136,
    11.671,11.985,13.203,13.489,14.719,15.004,16.248,16.502,17.514,18.005,19.082,19.518,20.673,21.004,
    22.124,22.498,23.589,24.013,25.143,25.486,26.682,27.003,28.135,28.5,29.714,29.982,31.001,31.484,
    32.243,33.01,33.92,34.5];
  const snare=[3.76,5.25,6.75,8.25,9.75,11.25,12.76,14.25,15.75,17.25,18.76,20.25,21.75,23.25,24.76,26.25,27.76,29.25,30.75,32.25,33.75];
  const horn=[24.002,25.532,27.028,28.522,30.014,31.585,32.251,33.014,34.533];
  const clarinet=[[12.034,62],[12.391,65],[12.826,69],[13.69,64],[15.035,60],[15.455,64],[15.809,67],[16.606,65]];
  const flute=[[13.227,74],[13.68,76],[14.113,74],[14.446,72],[16.192,72],[16.725,70],[18.112,67],[18.526,70],[18.936,74],[19.898,72],[20.297,70],[20.704,69],[22.208,65],[22.601,64]];
  function ease(x){ x=Math.min(1,Math.max(0,x));return x*x*(3-2*x); }
  // Independent eased envelopes retain the off-beat attacks and decay through rests.
  function swell(t,events,rise=.064,fall=.4){
    let value=0;
    for(const hit of events){
      const dt=t-hit;
      if(dt>=-rise&&dt<fall)value=Math.max(value,1-ease(dt<0?-dt/rise:dt/fall));
    }
    return value;
  }
  // Monotone path parameter: each landmark changes velocity without a camera jolt.
  function flow(t,start,end,accents,weight=.55){
    const stamps=accents.filter(x=>x>start+.17&&x<end-.17);
    const transport=s=>s+stamps.reduce((sum,at)=>sum+.21*weight*ease((s-at+.19)/.49),0);
    const u=(transport(Math.min(end,Math.max(start,t)))-transport(start))/(transport(end)-transport(start));
    return .55*u+.45*ease(u);
  }
  return {keys,sax,bass,snare,horn,clarinet,flute,swell,flow,ease};
})();
