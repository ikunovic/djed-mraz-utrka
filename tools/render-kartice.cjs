// node tools/render-kartice.cjs  (Playwright) -> kartice/*.pdf
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const dir=path.join(__dirname,'..','kartice');
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.html'))){const p=await b.newPage();await p.goto('file://'+path.join(dir,f));
await p.pdf({path:path.join(dir,f.replace('.html','.pdf')),format:'A4',landscape:true,printBackground:true,preferCSSPageSize:true});console.log(f)}
await b.close()})();
