const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
  const launchOptions={headless:true,args:["--no-sandbox"]};
  if(process.env.ESTUDIO_CHROMIUM) launchOptions.executablePath=process.env.ESTUDIO_CHROMIUM;
  const browser=await chromium.launch(launchOptions);
  const page=await browser.newPage({viewport:{width:320,height:740}});
  await page.clock.install();
  await page.goto(process.env.ESTUDIO_URL||"http://127.0.0.1:3000/");
  const checks=await page.evaluate(()=>{
    const bank=Array.from({length:240},(_,i)=>{
      const options=Array.from({length:4},(_,j)=>({id:"option-"+j,text:"Texto "+j,comment:"Comentário "+j}));
      return questionOf({id:"q-"+i,number:i+1,prompt:"Teste "+i,subject:"Assunto",subtopic:"Subassunto",difficulty:LEVELS[i%3],discipline:"Disciplina",block:"Bloco",reference:"Referência",basis:"Base",explanation:"Explicação",correct:options[i%4].id,options});
    });
    state.questions=bank;
    state.settings.font=150;
    state.settings.timer="total";
    state.settings.total=2;
    state.settings.warning=1;
    const options={title:"Teste",mode:"custom",assessment:false,simulation:true};
    const first=createAttempt(bank,options);
    const key=first.items.map(e=>e.rev).join(",");
    const second=createAttempt(bank,options);
    const differs=key!==second.items.map(e=>e.rev).join(",");
    const unchanged=second.items.every(e=>e.order.includes(revOf(e).correct));
    const num=second.items.length;
    save();
    return {differs,unchanged,num};
  });
  assert.deepEqual(checks,{differs:true,unchanged:true,num:240});
  const go=async route=>{
    await page.evaluate(route=>location.hash=route,route);
    await page.waitForFunction(route=>page===route,route);
  };
  await go("tentativa");
  await page.clock.fastForward(5000);
  await page.waitForFunction(()=>page==="resultado");
  const counts=await page.evaluate(()=>{const t=tally(state.attempts[0].items);return [t.total,t.expired,t.wrong,t.blank];});
  assert.deepEqual(counts,[240,240,0,0]);
  console.log("OK conjunto de 240, novo embaralhamento e encerramento pelo limite total");
  const spill=[];
  for(const route of ["inicio","gerenciar-questoes","quizzes","configuracoes","historico","materiais","inteligente","flashcards","backup","ajuda"]){
    await go(route);
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)){
      spill.push([route,await page.evaluate(()=>[...document.querySelectorAll("*")].filter(el=>el.getBoundingClientRect().right>innerWidth+1 && !el.closest(".table-scroll")&&getComputedStyle(el).position!=="absolute").slice(0,10).map(el=>el.className.baseVal??el.className??el.tagName))]);
    }
  }
  assert.deepEqual(spill,[]);
  console.log("OK dez rotas a 320 px com fonte a 150%");
  await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
