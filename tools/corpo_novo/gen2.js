const {chromium}=require('playwright');const fs=require('fs');
/* uso: node gen2.js jobs.json — cada job {cls, opt} (regex como texto em opt.imp.re / opt.drop) */
(async()=>{const jobs=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const j of jobs){const p=await (await b.newContext()).newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://localhost:8766/nbgen.html');const t0=Date.now();
 const r=await p.evaluate(j=>{const o=j.opt||{};if(o.imp)o.imp.re=new RegExp(o.imp.re);if(o.drop)o.drop=new RegExp(o.drop);return run(j.cls,o);},j).catch(e=>({err:String(e)}));
 console.log(j.cls,JSON.stringify(r),(Date.now()-t0)+'ms',errs.join(' | '));
 if(!r.err)fs.writeFileSync('out_'+j.cls+'.json',await p.evaluate(()=>JSON.stringify(OUT)));await p.close();}
await b.close();})();
