const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const root=__dirname;const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.otf':'font/otf','.ttf':'font/ttf'};
(async()=>{
 /* last intro frame, used to cross-fade into the first story (no black frame) */
 try{const intro=path.join(root,'..','out','intro_holo.mp4'),jpg=path.join(root,'assets','intro_last.jpg');
  if(fs.existsSync(intro))require('child_process').execFileSync('ffmpeg',['-v','error','-y','-sseof','-0.05','-i',intro,'-frames:v','1','-q:v','2',jpg]);}catch(e){console.log('intro_last.jpg not made:',e.message);}
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u=='/episode.json'?path.join(root,'..','episode.json'):path.join(root,u);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});r.end(d);});});
 await new Promise(r=>srv.listen(0,r));
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage();p.on('console',m=>console.log('PAGE',m.text()));p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});
 await p.goto(`http://localhost:${srv.address().port}/index.html`);await p.waitForFunction('window.READY');
 const info=await p.evaluate(()=>window.init());console.log(JSON.stringify(info));
 const grab=async(i,fmt)=>Buffer.from((await p.evaluate(([i,f])=>window.frame(i,f),[i,fmt])).split(',')[1],'base64');
 const [cmd,...a]=process.argv.slice(2);
 if(cmd=='still'){for(const s of a){const t0=Date.now();const d=await grab(Number(s),'image/jpeg');fs.writeFileSync(`${root}/../out/f${s}.jpg`,d);console.log(s,Date.now()-t0,'ms');}}
 else{const [from,to,outf]=[Number(a[0]),Number(a[1]),a[2]];
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','18','-threads','1','-movflags','+faststart',outf],{stdio:['pipe','inherit','inherit']});
  const t0=Date.now();for(let i=from;i<to;i++){const d=await grab(i,'image/jpeg');if(!ff.stdin.write(d))await new Promise(r=>ff.stdin.once('drain',r));if((i-from)%100==0)console.log(i,((Date.now()-t0)/1000).toFixed(0)+'s');}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('DONE',((Date.now()-t0)/1000)+'s');}
 await b.close();srv.close();
})();
