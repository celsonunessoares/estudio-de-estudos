const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
(async()=>{
  const launchOptions={headless:true,args:["--no-sandbox"]};
  if(process.env.ESTUDIO_CHROMIUM) launchOptions.executablePath=process.env.ESTUDIO_CHROMIUM;
  const browser=await chromium.launch(launchOptions);
  const context=await browser.newContext({offline:true});
  const url="http://127.0.0.1:3000/offline-check";
  const source=fs.readFileSync("index.html","utf8");
  const assets=new Map([
    ["/src/styles/main.css","text/css"],
    ...["config","core","ui","content","study","settings","io","app"].map(name=>[`/src/scripts/${name}.js`,"text/javascript"])
  ]);
  const requests=[];
  await context.route("**/*",route=>{
    const requestUrl=new URL(route.request().url());
    if(requestUrl.origin!==new URL(url).origin) return route.abort();
    if(requestUrl.pathname==="/offline-check") {
      return route.fulfill({contentType:"text/html; charset=utf-8",body:source});
    }
    const contentType=assets.get(requestUrl.pathname);
    if(!contentType) return route.abort();
    const filePath=path.join(process.cwd(),requestUrl.pathname.slice(1));
    return route.fulfill({contentType,body:fs.readFileSync(filePath)});
  });
  const page=await context.newPage();
  page.on("request",request=>requests.push(request.url()));
  await page.goto(url);
  await page.locator("#main").getByRole("heading",{name:"Painel principal"}).waitFor();
  await page.locator('[data-action="theme"]').click();
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"),"dark");
  assert(requests.every(request=>new URL(request).origin===new URL(url).origin));
  for(const asset of assets.keys()) assert(requests.some(request=>new URL(request).pathname===asset),`Recurso local não carregado: ${asset}`);
  console.log("OK recursos separados carregados localmente sem acesso à rede externa");
  await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
