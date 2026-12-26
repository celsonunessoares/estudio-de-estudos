"use strict";
const titleMode=(mode,simulation)=>mode==="full"?modeName(mode):simulation?"Simulado personalizado":modeName(mode);
function builder() {
  const s=state.settings, simulation=page!=="quizzes", classic=page==="simulados";
  const mode=currentFilter("mode") || (classic?"full":simulation?"custom":"general");
  const chooseMode=simulation?MODES.filter(([k])=>["full","custom"].includes(k)):MODES.filter(([k])=>k!=="full");
  const disciplines=values("discipline"), subjects=values("subject"), blocksHere=values("block");
  const count=mode==="full"?120:Math.max(1,Math.min(simulation?s.count:10,state.questions.length));
  return heading(classic?"Simulados":simulation?"Simulado personalizado":"Quizzes","Monte sua prática com as questões cadastradas no banco.",
    state.active?routeLink("tentativa","Continuar tentativa","clock","btn primary"):"")+
    (state.questions.length?`<section class="panel"><form data-form="builder" class="form-grid" data-simulation="${simulation}">
    ${picklist("Modalidade","mode",chooseMode,mode)}
    ${field("Quantidade","count",count,{type:"number",min:1,max:100000,required:true,list:"counts"})}${datalist("counts",COUNTS)}
    ${select("Disciplina","discipline",disciplines,currentFilter("discipline"),"Todas")}
    ${select("Assunto","subject",subjects,currentFilter("subject"),"Todos")}
    ${select("Bloco","block",blocksHere,currentFilter("block"),"Todos")}
    ${select("Dificuldade","difficulty",LEVELS,currentFilter("difficulty"),"Todas")}
    <fieldset class="wide panel stack"><legend>Distribuição por dificuldade</legend><div class="form-grid">
    ${field("Fácil (%)","easy",s.easy,{type:"number",min:0,max:100,required:true})}
    ${field("Média (%)","medium",s.medium,{type:"number",min:0,max:100,required:true})}
    ${field("Difícil (%)","hard",s.hard,{type:"number",min:0,max:100,required:true})}</div>
    <div class="row"><label><input type="checkbox" name="distribution" ${mode==="full"?"checked":""}> Aplicar distribuição</label>
    <label><input type="checkbox" name="stratify"> Equilibrar pelos blocos cadastrados</label></div>
    <p class="note">Com 120 questões e quatro blocos, a referência de 20/60/20 reserva 6 fáceis, 18 médias e 6 difíceis por bloco.</p></fieldset>
    <fieldset class="wide panel stack"><legend>Correção</legend>
    <label><input type="checkbox" name="assessment"> Modo avaliação · Mostrar gabarito após finalizar</label>
    <p class="note">A correção imediata é o padrão.</p>
    <p class="note">Cronômetro ${s.timer==="none"?"sem limite":s.timer==="question"?duration(s.seconds*1000)+" por questão":duration(s.total*1000)+" no total"} · ${routeLink("configuracoes","Alterar preferências","","text-link")}</p></fieldset>
    <div id="builder-preview" class="wide builder-preview" role="status" aria-live="polite"></div>
    <div class="toolbar wide">${submit(simulation?"Iniciar simulado":"Iniciar quiz")}</div></form></section>`:
    empty("play","Seu banco ainda está vazio","Adicione questões para montar quizzes e simulados.",routeLink("gerenciar-questoes","Adicionar questões","plus","btn primary")));
}
function updateBuilderPreview(form) {
  const box=qs("#builder-preview",form);
  if(!box) return;
  const data=Object.fromEntries(new FormData(form));
  const pool=bankFor(data);
  const requested=data.mode==="full"?120:Number(data.count);
  try {
    const picked=chooseQuestions(data);
    box.className="wide builder-preview good";
    box.textContent=`Pronto para iniciar: ${picked.length} ${picked.length===1?"questão selecionada":"questões selecionadas"} (${pool.length} ${pool.length===1?"disponível":"disponíveis"} nos filtros atuais).`;
  } catch(error) {
    box.className="wide builder-preview "+(pool.length>0 && requested>pool.length?"warn":"bad");
    box.textContent=error.message;
  }
}
function chooseQuestions(data) {
  const mode=data.mode;
  const count=mode==="full"?120:Number(data.count);
  assert(Number.isInteger(count) && count>0,"Informe uma quantidade válida.");
  for(const [m,k,label] of [["subject","subject","assunto"],["block","block","bloco"],["difficulty","difficulty","dificuldade"]]) {
    if(mode===m) assert(data[k],`Selecione ${label} para esta modalidade.`);
  }
  const source=bankFor(data);
  assert(source.length>=count,`Disponíveis com os filtros atuais: ${source.length}. Quantidade solicitada: ${count}.`);
  const prioritize=mode==="priority"||mode==="smart";
  const choose=(pool,n)=> (prioritize?pool:shuffle(pool)).slice(0,n);
  const weights=[data.easy,data.medium,data.hard].map(Number);
  const distributed=data.distribution!==undefined || mode==="full";
  if(distributed) {
    assert(!data.difficulty,"Use todas as dificuldades para aplicar a distribuição.");
    assert(weights.every(v=>Number.isInteger(v)&&v>=0&&v<=100) && weights.reduce((a,b)=>a+b,0)===100,"A distribuição deve somar 100%.");
  }
  function pick(pool,n,label,quotas=allocation(n,weights)) {
    if(!distributed) {
      assert(pool.length>=n,`${label}: há ${pool.length} questões para ${n} vagas.`);
      return choose(pool,n);
    }
    return LEVELS.flatMap((level,i)=>{
      const batch=pool.filter(q=>q.difficulty===level);
      assert(batch.length>=quotas[i],`${label} · ${level}: há ${batch.length} questões para ${quotas[i]} vagas.`);
      return choose(batch,quotas[i]);
    });
  }
  if(data.stratify===undefined) return pick(source,count,"Banco filtrado");
  const blocks=unique(source.map(q=>q.block).filter(Boolean)).sort((a,b)=>a.localeCompare(b,"pt-BR"));
  assert(blocks.length && blocks.length===state.settings.blocks,`Há ${blocks.length} blocos nos filtros. Ajuste a quantidade de blocos de referência nas configurações.`);
  const sizes=blocks.map((_,i)=>Math.floor(count/blocks.length)+(i<count%blocks.length?1:0));
  const quotas=sizes.map(n=>allocation(n,weights));
  if(distributed) {
    const target=allocation(count,weights);
    const totals=LEVELS.map((_,i)=>quotas.reduce((sum,row)=>sum+row[i],0));
    for(let over=0;over<LEVELS.length;over++) {
      for(let under=0;under<LEVELS.length;under++) {
        for(let b=0;b<blocks.length && totals[over]>target[over] && totals[under]<target[under];b++) {
          if(quotas[b][over]<=0 || quotas[b][under]>=source.filter(q=>q.block===blocks[b]&&q.difficulty===LEVELS[under]).length) continue;
          quotas[b][over]--; quotas[b][under]++; totals[over]--; totals[under]++;
        }
      }
    }
    assert(totals.every((n,i)=>n===target[i]),"A distribuição global não cabe nos blocos selecionados.");
  }
  return blocks.flatMap((b,i)=>pick(source.filter(q=>q.block===b),sizes[i],b,quotas[i]));
}
function launch(questions,options) {
  const start=()=>{
    createAttempt(questions,options);
    pruneRevisions();
    save();
    navigate("tentativa");
  };
  if(state.active) confirmAction("Substituir tentativa em andamento?",`${state.active.items.length} questões da tentativa atual sairão do histórico em andamento.`,start,"Iniciar nova tentativa");
  else start();
}
function entryState(e,q,show) {
  if(e.status==="expired") return ["Tempo esgotado","warn"];
  if(e.status==="open") return ["Em branco",""];
  if(!show) return ["Resposta registrada",""];
  return e.pick===q.correct?["Correta","good"]:["Incorreta","bad"];
}
function answerMap(a,show,action) {
  return `<div class="map" aria-label="Mapa de navegação">${a.items.map((e,i)=>{
    const [text,tone]=entryState(e,revOf(e),show);
    const marked=state.marks.includes(revOf(e).id);
    return btn(action,`${i+1}${marked?" ⚑":""}`, "",tone+(action==="quiz-go"&&i===a.index?" active":""),`${val(i)} aria-label="Questão ${i+1}, ${text}${marked?", marcada para revisão":""}" title="${text}"`);
  }).join("")}</div>`;
}
function quiz() {
  const a=state.active;
  if(!a) return heading("Continuar tentativa")+empty("clock","Nenhuma tentativa em andamento","Monte um quiz para começar.",routeLink("quizzes","Iniciar quiz","play","btn primary"));
  const e=current(a), q=revOf(e), index=a.index, total=a.items.length;
  const show=e.status!=="open"&&!a.assessment, paused=a.running===null;
  const favorite=state.favorites.includes(q.id), mark=state.marks.includes(q.id);
  const progress=pct(a.items.filter(v=>v.status!=="open").length,total);
  const options=e.order.map((o,i)=>{
    const choice=q.options.find(item=>item.id===o), isSelected=e.pick===o, correct=show&&q.correct===o, wrong=show&&isSelected&&!correct;
    return `<div class="option"><button type="button" data-action="pick" ${val(o)} class="choice ${correct?"good":wrong?"bad":""}" ${pressed(isSelected)} ${e.status!=="open"||paused?"disabled":""}>
      <span class="letter">${LETTERS[i]}</span><span class="${e.struck.includes(o)?"struck":""}">${esc(choice.text)}</span>${correct?icon("check"):wrong?icon("close"):""}</button>
      ${e.status==="open"?iconButton("strike",`${e.struck.includes(o)?"Restaurar":"Riscar"} alternativa ${LETTERS[i]}`,"edit",`${val(o)} ${pressed(e.struck.includes(o))} ${paused?"disabled":""}`):""}</div>`;
  }).join("");
  const [status,tone]=entryState(e,q,show);
  return `<div class="quiz stack">${heading(a.title,a.assessment?"Modo avaliação":"Correção imediata",btn("quiz-finish","Finalizar tentativa","flag"))}
  <div class="panel stack"><div class="row spread"><strong>Questão ${index+1} de ${total}</strong><div class="row">
    <span class="timer" id="timer" aria-label="Cronômetro">${timerText(a)}</span>${a.config.pause?btn("quiz-pause",paused?"Retomar":"Pausar",paused?"play":"pause"):""}</div></div>${meter(progress)}
    <div id="timer-notice" role="status" hidden></div></div>
  <article class="panel stack"><div class="row spread">${chips(q.subject,q.subtopic,q.difficulty,q.block)}
    <div class="row">${iconButton("favorite","Favoritar questão","star",`${val(q.id)} ${pressed(favorite)}`)}
    ${iconButton("mark","Marcar para revisão","flag",`${val(q.id)} ${pressed(mark)}`)}</div></div>
    <h2 class="read-text">${esc(q.prompt)}</h2><div class="stack" role="group" aria-label="Alternativas">${options}</div>
    ${e.status==="open"?btn("answer","Confirmar resposta","check","primary",!e.pick||paused?"disabled":""):`<div class="feedback ${tone}" role="status"><strong>${status}</strong>${show?answerDetails(q,e.order,e.pick):""}</div>`}
    <div class="row spread">${btn("quiz-go","Anterior","left","",`${val(index-1)} ${index===0?"disabled":""}`)}
    ${index<total-1?btn("quiz-go","Próxima questão","right","",val(index+1)):btn("quiz-finish","Finalizar","flag")}</div></article>
  <div class="shortcut-bar" aria-label="Atalhos de teclado">
    <span><kbd>A</kbd>–<kbd>D</kbd> Selecionar</span>
    <span><kbd>Enter</kbd> Confirmar</span>
    <span><kbd>←</kbd><kbd>→</kbd> Navegar</span>
    <span><kbd>F</kbd> Favoritar</span>
    <span><kbd>R</kbd> Revisar</span>
    ${a.config.pause?`<span><kbd>P</kbd> Pausar</span>`:""}
  </div>
  <details class="panel" ${total<=16?"open":""}><summary>Mapa de questões · ${progress}% concluído</summary>${answerMap(a,!a.assessment,"quiz-go")}</details>
  <details class="panel"><summary>Reiniciar progresso</summary><div class="row">${btn("reset-current","Reiniciar questão atual","","danger")}${btn("reset-quiz","Reiniciar quiz atual","","danger")}</div></details></div>`;
}
function timerText(a) {
  if(a.running===null) return "Pausado";
  const left=remaining(a);
  return left===null?duration(questionElapsed(a,current(a))):duration(Math.ceil(Math.max(0,left)/1000)*1000);
}
function checkTimer() {
  const a=state.active;
  if(!a) return false;
  const expiry=processExpiry(a);
  if(expiry==="total") {
    if(page==="tentativa") navigate(`resultado?id=${a.id}`);
    toast("Tempo total esgotado. A tentativa foi finalizada.");
    return true;
  }
  if(expiry==="question" && page==="tentativa") render();
  return expiry==="question";
}
function timerTick() {
  checkTimer();
  const a=state.active, el=qs("#timer");
  if(!a || page!=="tentativa" || !el) return;
  el.textContent=timerText(a);
  const left=remaining(a);
  const warning=a.running!==null && left!==null && left<=a.config.warning*1000 && (a.config.timer==="total" || current(a).status==="open");
  el.classList.toggle("warn",warning);
  const notice=qs("#timer-notice");
  const message=left<=0?"Tempo previsto esgotado.":"Atenção ao tempo restante.";
  if(warning && notice.textContent!==message) notice.textContent=message;
  notice.hidden=!warning;
}
function recordAnswer(a,e) {
  if(!e.pick || e.status!=="open" || a.running===null || checkTimer()) return;
  checkpoint(a);
  e.status="answered";
  e.answered=Date.now();
  save();
  render();
  if(page==="tentativa") qs(".feedback")?.scrollIntoView({block:"nearest"});
}
function breakdown(records,key) {
  const groups=new Map();
  for(const {q,e} of records) {
    const label=q[key]||"Sem classificação";
    if(!groups.has(label)) groups.set(label,[]);
    groups.get(label).push(e);
  }
  return [...groups].map(([label,items])=>[label,tally(items)]).sort((a,b)=>a[0].localeCompare(b[0],"pt-BR"));
}
function graph(rows) {
  return rows.length?`<div class="stack">${rows.map(([label,n,txt])=>`<div class="chart-row"><span>${esc(label)}</span>${meter(n)}<strong title="${esc(txt??"")}">${n}%</strong></div>`).join("")}</div>`:"<p class='muted'>Nenhum dado para exibir.</p>";
}
function breakdownGraph(records,key) {
  return graph(breakdown(records,key).map(([label,s])=>[label,s.rate,`${s.correct} acertos em ${s.total} questões`]));
}
function evolution(attempts,selected) {
  if(!attempts.length) return "<p class='muted'>A evolução aparece após a primeira tentativa finalizada.</p>";
  const points=attempts.map((a,i)=>{
    const t=tally(selected?selected.filter(r=>r.a===a).map(r=>r.e):a.items);
    return {index:i+1,date:date(a.ended),title:a.title,rate:t.rate,correct:t.correct,total:t.total};
  });
  const W=440, H=168, padL=36, padR=16, padT=16, padB=28;
  const innerW=W-padL-padR, innerH=H-padT-padB;
  const xAt=(i)=>points.length===1 ? padL+innerW/2 : padL+(i/(points.length-1))*innerW;
  const yAt=(v)=>padT+innerH-(v/100)*innerH;
  const gradId="evo-grad-"+(selected?"perf":"dash");
  const coords=points.map((p,i)=>`${xAt(i).toFixed(1)},${yAt(p.rate).toFixed(1)}`);
  const areaD=points.length>1
    ? `M ${xAt(0).toFixed(1)},${(padT+innerH).toFixed(1)} L ${coords.join(" L ")} L ${xAt(points.length-1).toFixed(1)},${(padT+innerH).toFixed(1)} Z`
    : "";
  const grid=[100,70,50,0].map(v=>{
    const y=yAt(v).toFixed(1);
    return `<line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" class="${v===70?"evo-target":"evo-grid"}"/><text x="${padL-6}" y="${Number(y)+3}" class="evo-axis" text-anchor="end">${v}%</text>`;
  }).join("");
  const dots=points.map((p,i)=>{
    const x=xAt(i).toFixed(1), y=yAt(p.rate).toFixed(1);
    const label=`#${p.index} · ${p.date} — ${p.title}: ${p.rate}% (${p.correct}/${p.total})`;
    return `<g class="evo-point"><circle cx="${x}" cy="${y}" r="8" class="evo-halo"/><circle cx="${x}" cy="${y}" r="4" class="evo-dot"><title>${esc(label)}</title></circle><text x="${x}" y="${H-8}" class="evo-axis" text-anchor="middle">#${p.index}</text></g>`;
  }).join("");
  const last=points[points.length-1];
  const avg=Math.round(points.reduce((s,p)=>s+p.rate,0)/points.length);
  return `<div class="svg-chart">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução do desempenho nas últimas ${points.length} tentativas">
      <defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--gold)" stop-opacity="0.32"/><stop offset="100%" stop-color="var(--gold)" stop-opacity="0.02"/></linearGradient></defs>
      ${grid}
      ${areaD?`<path d="${areaD}" fill="url(#${gradId})"/>`:""}
      ${points.length>1?`<polyline points="${coords.join(" ")}" class="evo-line"/>`:""}
      ${dots}
    </svg>
    <div class="evo-summary"><span>Última: <strong>${last.rate}%</strong> (${last.correct}/${last.total})</span><span>Média: <strong>${avg}%</strong></span><span>Meta: <strong>70%</strong></span></div>
  </div>`;
}
function result() {
  const a=state.attempts.find(a=>a.id===params.get("id"));
  if(!a) return heading("Resultado")+empty("chart","Resultado indisponível","Consulte as tentativas salvas no histórico.",routeLink("historico","Abrir histórico","right","btn primary"));
  const t=tally(a.items), data=a.items.map(e=>({q:revOf(e),e}));
  const weak=breakdown(data,"subject").filter(([,s])=>s.rate<70).sort(([,x],[,y])=>x.rate-y.rate);
  return heading(`Resultado · ${a.title}`,date(a.ended),routeLink("historico","Histórico","files"))+
  `<div class="cards">
  ${metric("target","Nota estimada",t.grade+" / 10",`${t.rate}% de aproveitamento sobre o total`,"gold")}
  ${metric("check","Acertos",t.correct,`${t.accuracy}% das respostas confirmadas`,"green")}
  ${metric("close","Erros",t.wrong,`${t.blank} em branco · ${t.expired} esgotadas`,"red")}
  ${metric("clock","Tempo total",duration(a.used),`${duration(t.ms/t.total)} por questão em média`)}
  </div><section class="panel stack dashboard-section"><div class="row spread"><h2 class="section-title">Mapa de respostas</h2><strong>${t.answered} de ${t.total} respondidas · ${t.complete}%</strong></div>${answerMap(a,true,"result-question")}</section>
  <div class="dashboard-section two-col">${[["subject","Assunto"],["block","Bloco"],["difficulty","Dificuldade"]].map(([k,l])=>`<section class="panel"><h2 class="section-title">${l}</h2>${breakdownGraph(data,k)}</section>`).join("")}
    <section class="panel stack"><h2 class="section-title">Recomendações de revisão</h2>${weak.length?`<p>Reforce ${esc(weak.map(([l])=>l).join(", "))}.</p>`:"<p>Consulte as explicações no mapa de respostas.</p>"}${routeLink("inteligente","Abrir revisão inteligente","right","text-link")}</section></div>`;
}
function performancePage() {
  const history=page==="historico";
  const all=rows(false);
  const filtered=all.filter(({e,q,a})=>{
    const since=currentFilter("since"), until=currentFilter("until");
    return matches(q,["subject","discipline","block","difficulty"]) && (!currentFilter("mode")||a.mode===currentFilter("mode")) &&
      (!since||a.ended>=new Date(since+"T00:00:00").getTime())&&(!until||a.ended<=new Date(until+"T23:59:59.999").getTime()) &&
      (history?!a.noHistory:!a.noStats);
  });
  const attempts=unique(filtered.map(r=>r.a));
  const recordQuestions=all.map(r=>r.q);
  const t=tally(filtered.map(r=>r.e)), perf=breakdown(filtered,"subject");
  const strongest=perf.filter(([,x])=>x.total>0).sort(([,a],[,b])=>b.rate-a.rate)[0];
  const weakest=perf.filter(([,x])=>x.rate<70).sort(([,a],[,b])=>a.rate-b.rate)[0];
  return heading(history?"Histórico de avaliações":"Desempenho","Acompanhe resultados de tentativas finalizadas e filtre a análise.",history?routeLink("desempenho","Ver desempenho","chart"):routeLink("historico","Abrir histórico","files"))+
  (all.length?filters([field("Desde","since",currentFilter("since"),{type:"date"}),field("Até","until",currentFilter("until"),{type:"date"}),
    bySelect("Disciplina","discipline",recordQuestions),bySelect("Assunto","subject",recordQuestions),bySelect("Bloco","block",recordQuestions),
    select("Dificuldade","difficulty",LEVELS,currentFilter("difficulty"),"Todas"),picklist("Modalidade","mode",[["","Todas"],...MODES],currentFilter("mode"))]):"")+
  (!attempts.length?empty("chart","Nenhuma tentativa encontrada",all.length?"Altere ou limpe os filtros.":"Seus resultados aparecerão aqui depois de concluir um quiz ou simulado.",routeLink("quizzes","Abrir quizzes","play","btn primary")):
  (history?"":`<div class="cards">${metric("check","Acertos",t.correct,`${t.wrong} erros`,"green")}${metric("target","Aproveitamento",t.rate+"%",`${t.accuracy}% entre respostas`,"gold")}
  ${metric("clock","Tempo médio por resposta",duration(t.answered?filtered.filter(r=>r.e.status==="answered").reduce((n,r)=>n+r.e.ms,0)/t.answered:0))}${metric("clipboard","Tentativas",attempts.length,`${t.complete}% de conclusão`)}</div>
  <div class="dashboard-section two-col"><div class="panel"><h2 class="section-title">Evolução das tentativas</h2>${evolution(attempts,filtered)}</div>
  <div class="panel"><h2 class="section-title">Desempenho por assunto</h2>${breakdownGraph(filtered,"subject")}</div>
  <div class="panel"><h2 class="section-title">Desempenho por dificuldade</h2>${breakdownGraph(filtered,"difficulty")}</div>
  <div class="panel stack"><h2 class="section-title">Prioridades de estudo</h2>${strongest?`<p><strong>Maior domínio</strong> · ${esc(strongest[0])}</p>`:""}${weakest?`<p><strong>Reforce</strong> · ${esc(weakest[0])}</p>`:"<p class='muted'>Sem assunto abaixo de 70% no recorte atual.</p>"}</div></div>`)+
  `<section class="panel dashboard-section"><h2 class="section-title">Tentativas</h2>${table(["Data","Modalidade","Acertos no recorte","Nota no recorte","Resultado"],[...attempts].reverse().map(a=>{
    const s=tally(filtered.filter(r=>r.a===a).map(r=>r.e));
    return [date(a.ended),esc(a.title),`${s.correct} / ${s.total}`,s.grade,routeLink("resultado?id="+a.id,"Ver resultado","right","text-link")];
  }))}</section>`);
}
function review() {
  const config={
    "revisao-geral":["Revisão geral","general","Consulte o acervo e retome os assuntos já estudados."],
    prioritaria:["Revisão prioritária","priority","Questões marcadas e assuntos prioritários recebem mais peso."],
    erros:["Caderno de erros","errors","Reveja suas respostas incorretas e consulte o histórico de cada questão."],
    favoritos:["Favoritos","favorites","Reúna as questões que você quer consultar novamente."],
    pendentes:["Questões não respondidas","unanswered","Encontre questões sem resposta confirmada."],
    esgotadas:["Tempo esgotado","expired","Retome questões encerradas por limite de tempo."],
    inteligente:["Revisão inteligente","smart","As questões são priorizadas pelos seus resultados e pela atividade de revisão."]
  };
  const [title,mode,sub]=config[page];
  const data=new Map(bankFor({mode}).map(q=>[q.id,{q,history:[]}]));
  if(mode==="errors" || mode==="expired") {
    for(const row of otherRows(mode)) {
      const q=row.q;
      if(!data.has(q.id)) data.set(q.id,{q,history:[]});
      data.get(q.id).history.push(row);
    }
  }
  const all=[...data.values()].map(r=>{
    r.history.sort((a,b)=>(b.e.answered??b.a.ended??b.a.started)-(a.e.answered??a.a.ended??a.a.started));
    r.latest=r.history[0];
    return r;
  });
  const items=all.filter(({q})=>matches(q,["subject","difficulty"])&&searchMatches(q,["prompt","subject","subtopic","reference"]));
  const scores=mode==="priority"||mode==="smart"?priorityScores():null;
  return heading(title,sub,routeLink("quizzes?mode="+mode,"Criar quiz","play","btn primary")+(mode==="favorites"&&all.length?btn("clear-favorites","Limpar favoritos","","danger"):""))+
    (scores?'<details class="panel pager"><summary>Critérios de prioridade</summary><p>Some 8 pontos por erro, 5 por questão esgotada, 4 quando ainda não há resposta, 10 por marcação manual e 6 quando o assunto é prioritário. A taxa de erro do assunto soma até 8 pontos. A última revisão soma 1 ponto por semana completa, até 9, com 9 para questões nunca revisadas.</p></details>':"")+
    (all.length?filters([queryField(),bySelect("Assunto","subject",all.map(r=>r.q)),select("Dificuldade","difficulty",LEVELS,currentFilter("difficulty"),"Todas")])+pagination(items,({q,latest,history})=>{
      const stamp=latest?.e.answered??latest?.a.ended??latest?.a.started;
      const done=Boolean(state.reviewed[q.id] && (!stamp || state.reviewed[q.id]>=stamp));
      const extra=`${chips(history.length?`${history.length} ${mode==="errors"?(history.length===1?"erro registrado":"erros registrados"):(history.length===1?"tempo esgotado":"tempos esgotados")}`:"",stamp?`Última resolução em ${date(stamp)}`:"",scores?`Prioridade: ${scores.get(q.id)} pontos`:"",done?"Revisada":"")}
      ${history.length?`<details><summary>Histórico da questão</summary><div class="stack">${history.map(({a,e})=>btn("review-question",date(e.answered??a.ended??a.started)+" · "+a.title,"book","",val(a.id+"|"+a.items.indexOf(e)))).join("")}</div></details>`:""}
      <div class="row">${btn("reviewed",done?"Registrar nova revisão":"Marcar como revisada","check","",val(q.id))}
      ${q.block?btn("reset-block","Reiniciar bloco","","",val(q.block)):""}${btn("reset-subject","Reiniciar assunto","","",val(q.subject))}</div>`;
      return questionItem(latest?.q??q,{extra,review:latest?latest.a.id+"|"+latest.a.items.indexOf(latest.e):null});
    }):"")+
    (!items.length?empty("book","Nenhuma questão nesta revisão",all.length?"Altere os filtros para ver mais resultados.":"As questões aparecerão nesta área conforme você estudar.",routeLink("questoes","Abrir banco de questões","right","btn primary")):"");
}
function showEntry(a,index) {
  const e=a?.items[index];
  assert(e,"Questão indisponível.");
  const q=revOf(e), reveal=Boolean(a.ended || (!a.assessment && e.status!=="open"));
  dialog(`Questão ${index+1} · ${a.title}`,`<div class="stack">${chips(q.subject,q.difficulty)}<p class="read-text">${esc(q.prompt)}</p>
    <p><strong>${entryState(e,q,reveal)[0]}</strong></p>${reveal?answerDetails(q,e.order,e.pick):"<p class='muted'>O gabarito será exibido após finalizar a tentativa.</p>"}</div>`);
}
