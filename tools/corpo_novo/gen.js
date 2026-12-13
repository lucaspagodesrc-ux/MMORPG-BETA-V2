const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const cls of process.argv.slice(2)){const p=await (await b.newContext()).newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('http://localhost:8766/nbgen.html');const t0=Date.now();
 const r=await p.evaluate(c=>run(c),cls).catch(e=>({err:String(e)}));console.log(cls,JSON.stringify(r),(Date.now()-t0)+'ms',errs.join(' | '));
 if(!r.err){const s=await p.evaluate(()=>JSON.stringify(OUT));fs.writeFileSync('out_'+cls+'.json',s);}
 await p.close();}
await b.close();})();
