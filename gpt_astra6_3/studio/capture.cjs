const {chromium}=require("playwright-core"),fs=require("fs"),{pathToFileURL}=require('url'),{spawn}=require('child_process')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--disable-background-timer-throttling']})
 try{
 const p=await browser.newPage()
 let failed=false
 p.on('pageerror',e=>{console.error(e);failed=true})
 p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text());failed=true}})
 const [,,w,...list]=process.argv
 await p.goto(pathToFileURL(__dirname+'/capture.html')+'?'+w)
 const get=async(t,q)=>{const data=await p.evaluate(([t,q])=>frame(t,q),[t,q]);if(failed)throw Error('render failed');return Buffer.from(data,'base64')}
 if(list[0]==='movie'){
 const out=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-i','-','-i','assets/score.m4a','-map','0:v','-map','1:a','-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','16','-maxrate','15800k','-bufsize','22800k','-threads','6','-c:a','copy','-movflags','+faststart','Astra-6.3.mp4'],{stdio:['pipe','ignore','inherit']})
 const st=Date.now()
 for(let i=0;i<1320;i++){
  let b=await get(i/30,.979)
  if(!out.stdin.write(b))await new Promise(r=>out.stdin.once('drain',r))
  if(i%60===0)console.log(i,(Date.now()-st)/1000)
 }
 out.stdin.end();await new Promise((res,rej)=>out.on('exit',code=>code?rej(code):res()))
 }else for(let s of list)fs.writeFileSync('work/'+s+'.jpg',await get(+s,.96))
 }finally{await browser.close()}
})()
