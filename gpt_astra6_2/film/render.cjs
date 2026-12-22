// From gpt_astra6_2: node film/render.cjs 0 work/print [render | seconds...]
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright-core');
const names=['needle','resonance','finale'], act=Number(process.argv[2]);
const outDir=process.argv[3], mode=process.argv[4] || 'proof';
const fps=60;
async function run(){
  const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling']});
  try {
    const page=await browser.newPage({viewport:{width:1920,height:1080}});
    let error;
    page.on('pageerror',e=>error=e);
    page.on('console',m=>{if(m.type()==='error')error=new Error(m.text());});
    await page.setContent('<html lang="ko"><style>*{margin:0}</style><canvas width="1920" height="1080"></canvas></html>');
    await page.addScriptTag({path:process.env.THREE_PATH || 'work/codex-orchestra-final/assets/three.min.js'});
    for(const asset of ['groove','optics',...(act===1?['finale']:[]),names[act],'finish'])await page.addScriptTag({path:path.join(__dirname,asset+'.js')});
    await page.evaluate(async ({a,font})=>{
      document.fonts.add(await new FontFace("Instrument", "url(data:font/woff2;base64,"+font+")").load());
      window.output=document.querySelector('canvas');window.draw=mountCodexAct(a,output);
    },{a:act,font:fs.readFileSync('assets/instrument-italic.woff2','base64')});
    async function frame(t,scale=1){
      const data=await page.evaluate(({t,scale})=>{
        draw(t);
        let canvas=output;
        if(scale!==1){canvas=document.createElement('canvas');canvas.width=1920*scale;canvas.height=1080*scale;canvas.getContext('2d').drawImage(output,0,0,canvas.width,canvas.height);}
        return canvas.toDataURL('image/jpeg',.99).split(',')[1];
      },{t,scale});
      if(error)throw error;
      return Buffer.from(data,'base64');
    }
    fs.mkdirSync(outDir,{recursive:true});
    if(mode!=='render'){
      for(const t of mode==='proof'?[.55,2.3,4.2,5.7,7.3,9.4,11.45]:process.argv.slice(4).map(Number))
        fs.writeFileSync(path.join(outDir,names[act]+'-'+t+'.jpg'),await frame(t,mode==='proof'?.375:1));
    } else {
      const proc=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-threads','6','-crf','15','-maxrate','21M','-bufsize','28M','-g','90','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',path.join(outDir,names[act]+'.mp4')],{stdio:['pipe','inherit','inherit']});
      const result=once(proc,'exit');
      for(let i=0;i<12*fps;i++){
        const data=await frame(i/fps);
        if(!proc.stdin.write(data))await once(proc.stdin,'drain');
        if(i%120===0)console.log(names[act],i+'/'+(12*fps),new Date().toISOString());
      }
      proc.stdin.end();const [code]=await result;if(code)throw new Error('ffmpeg exit '+code);
    }
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
