const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
(async()=>{const s=http.createServer((q,res)=>{const f=path.join(__dirname,q.url.split('?')[0]);res.setHeader('content-type',f.endsWith('.html')?'text/html':'text/javascript');fs.createReadStream(f).on('error',()=>res.end()).pipe(res)}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const [mode,hash,...ts]=process.argv.slice(2);const p=await b.newPage();p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log(e.message));
await p.goto(`http://localhost:${s.address().port}/morph.html${hash==='old'?'#old':''}`);await p.waitForFunction('window.READY',null,{timeout:60000});
const dir=mode==='all'?'f_'+hash:'s';fs.mkdirSync(dir,{recursive:true});const list=mode==='all'?[...Array(150).keys()].map(i=>i/30):ts.map(Number);
const t0=Date.now();for(let i=0;i<list.length;i++){const u=await p.evaluate(t=>frame(t),list[i]);fs.writeFileSync(`${dir}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64'))}
console.log('N',await p.evaluate('N'),'sn/kare',(Date.now()-t0)/1000/list.length);await b.close();s.close()})();
