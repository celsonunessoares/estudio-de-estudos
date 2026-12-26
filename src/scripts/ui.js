"use strict";
const PATHS={
  book:'<path d="M12 6C9 4 5 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-3-1-7-1-10 1zm0 0v14"/>',
  home:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  files:'<path d="M8 3h10l3 3v12H8zM5 6H3v15h15v-1m-7-9h7m-7 3h7"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h2m-2 6h2m-2 6h2"/>',
  flash:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
  play:'<path d="M8 5v14l12-7z"/>', clipboard:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2m-6 6h6m-6 4h6m-6 4h3"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  refresh:'<path d="M20 7v5h-5M4 17v-5h5m-4-3a8 8 0 0 1 14-2l1 5M4 12l1 5a8 8 0 0 0 14-2"/>',
  star:'<path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.6-5.8-3.1-5.8 3.1 1.1-6.6-4.7-4.6 6.5-.9z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  chart:'<path d="M4 4v16h17M8 15l4-5 4 2 5-6"/>',
  check:'<path d="m5 12 4 4L19 6"/>', circlecheck:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  settings:'<path d="M10 3h4l1 3 3 1 3 3v4l-3 1-1 3-3 3h-4l-1-3-3-1-3-3v-4l3-1 1-3z"/><circle cx="12" cy="12" r="3"/>',
  archive:'<path d="M4 8h16v13H4zM3 3h18v5H3zm6 9h6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 2v1"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
  moon:'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10z"/>',
  user:'<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
  right:'<path d="M4 12h15m-6-6 6 6-6 6"/>', left:'<path d="M20 12H5m6-6-6 6 6 6"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>', plus:'<path d="M12 4v16M4 12h16"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  flag:'<path d="M5 22V3m0 1h11l-2 4 2 4H5"/>',
  edit:'<path d="m4 16 13-13 4 4L8 20l-5 1zM14 6l4 4"/>',
  upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  download:'<path d="M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  balance:'<path d="M12 3v17m-6 1h12M4 6h16M4 6l-3 7h6zm16 0-3 7h6z"/>',
  pause:'<path d="M8 5v14m8-14v14"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  logout:'<path d="M10 17l5-5-5-5m5 5H3m12-9h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'
};
const icon=(name)=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${PATHS[name]??PATHS.list}</svg>`;
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const routeLink=(route,label,i,cls="btn")=>`<a class="${cls}" href="#${route}">${i?icon(i):""}${esc(label)}</a>`;
const btn=(action,label,i="",cls="",extra="")=>`<button type="button" class="btn ${cls}" data-action="${action}" ${extra}>${i?icon(i):""}${esc(label)}</button>`;
const iconButton=(action,label,i,extra="")=>`<button type="button" class="icon-btn" data-action="${action}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${icon(i)}</button>`;
const chips=(...vals)=>`<div class="tags">${vals.filter(Boolean).map(v=>`<span class="tag">${esc(v)}</span>`).join("")}</div>`;
const iconBox=(i,theme="")=>`<span class="icon-box ${theme}">${icon(i)}</span>`;
const heading=(title,description="",actions="")=>`<div class="heading"><div><h1>${esc(title)}</h1>${description?`<p>${esc(description)}</p>`:""}</div>${actions?`<div class="toolbar">${actions}</div>`:""}</div>`;
const empty=(i,title,detail,action="")=>`<section class="panel empty">${iconBox(i,"gold")}<h2>${esc(title)}</h2><p>${esc(detail)}</p>${action}</section>`;
const metric=(i,label,value,note="",color="")=>`<div class="metric"><div class="metric-top">${iconBox(i,color)}<span>${esc(label)}</span></div><strong>${esc(value)}</strong>${note?`<small>${esc(note)}</small>`:""}</div>`;
const opt=(value,name,selected)=>`<option value="${esc(value)}"${String(selected)===String(value)?" selected":""}>${esc(name)}</option>`;
const menuOpts=(values,selected,all)=> (all!==undefined?opt("",all,selected):"")+values.map(v=>opt(v,v,selected)).join("");
const field=(label,name,value="",options={})=>{
  const {type="text",wide=false,required=false,min,max,list,hint,choices}=options;
  let element;
  if(type==="textarea") element=`<textarea name="${name}" ${required?"required":""}>${esc(value)}</textarea>`;
  else if(type==="select") element=`<select name="${name}" ${required?"required":""}>${choices}</select>`;
  else if(type==="checkbox") element=`<input type="checkbox" name="${name}" ${value?"checked":""}>`;
  else element=`<input type="${type}" name="${name}" ${type==="file"?"":`value="${esc(value)}"`} ${required?"required":""} ${min!==undefined?`min="${min}"`:""} ${max!==undefined?`max="${max}"`:""} ${list?`list="${list}"`:""} ${type==="file"?'accept="image/png,image/jpeg,image/webp,image/gif"':""}>`;
  return `<label class="field ${wide?"wide":""}"><span>${esc(label)}</span>${element}${hint?`<small>${esc(hint)}</small>`:""}</label>`;
};
const select=(label,name,values,value,all)=>field(label,name,value,{type:"select",choices:menuOpts(values,value,all)});
const picklist=(label,name,values,value)=>field(label,name,value,{type:"select",choices:values.map(([k,v])=>opt(k,v,value)).join("")});
const meter=n=>`<div class="meter" role="progressbar" aria-label="Percentual" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100"><span style="width:${n}%"></span></div>`;
const datalist=(name,values)=>`<datalist id="${name}">${values.map(v=>opt(v,v)).join("")}</datalist>`;
const submit=label=>`<button class="btn primary" type="submit">${esc(label)}</button>`;
const table=(heads,rows)=>`<div class="table-scroll"><table class="data-table"><thead><tr>${heads.map(h=>`<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const d=document;
const qs=(s,el=d)=>el.querySelector(s);
const values=(k,records=state.questions)=>unique([...(state.catalog[k]??[]),...records.map(q=>q[k])].filter(Boolean)).sort((a,b)=>a.localeCompare(b,"pt-BR"));
const encoded=(key,value)=>`data-${key}="${esc(value)}"`;
const links=[
  ["Área de estudos",[
    ["inicio","Painel principal","home"],["materiais","Meus materiais","book"],["resumos","Resumos","files"],
    ["revisao-geral","Revisão geral","refresh"],["prioritaria","Revisão prioritária","flag"],
    ["blocos","Blocos de conteúdo","layers"],["questoes","Banco de questões","list"],["concursos","Questões de concursos","balance"],["flashcards","Flashcards","flash"]
  ]],
  ["Avaliações",[
    ["quizzes","Iniciar quiz","play"],["simulados","Simulados","clipboard"],["simulado-personalizado","Simulado personalizado","settings"],["tentativa","Continuar tentativa","clock"],["historico","Histórico de avaliações","files"]
  ]],
  ["Revisão",[
    ["erros","Caderno de erros","book"],["favoritos","Favoritos","star"],["pendentes","Questões não respondidas","list"],
    ["esgotadas","Tempo esgotado","clock"],["inteligente","Revisão inteligente","target"]
  ]],
  ["Gerenciamento",[
    ["admin","Painel CRUD","lock"],["desempenho","Meu desempenho","chart"],["gerenciar-questoes","Gerenciar questões","edit"],["gerenciar-materiais","Gerenciar materiais","files"],
    ["configuracoes","Configurações","settings"],["backup","Backup e restauração","archive"],["ajuda","Central de ajuda","help"]
  ]]
];
const PROTECTED_ROUTES=new Set(["admin","gerenciar-questoes","gerenciar-materiais","configuracoes","backup"]);
function adminLoginFormMarkup(inDialog=false) {
  return `<form class="stack auth-form" data-form="admin-login">
    ${typeof cloudConfigured==="function"&&cloudConfigured()?`<label class="field">E-mail autorizado<input type="email" name="email" autocomplete="username" required></label>`:""}
    <div class="field">
      <label for="admin-pass-${inDialog?"dlg":"page"}">Senha de administrador</label>
      <div class="password-wrap">
        <input id="admin-pass-${inDialog?"dlg":"page"}" name="password" type="password" autocomplete="current-password" placeholder="Digite a senha para continuar" required>
        <button type="button" class="icon-btn" data-action="toggle-password" aria-label="Mostrar ou ocultar senha" title="Mostrar ou ocultar senha">${icon("eye")}</button>
      </div>
    </div>
    <label class="auth-remember"><input type="checkbox" name="remember" checked> Manter sessão ativa neste navegador</label>
    <div class="toolbar ${inDialog?"dialog-actions":""}">
      ${inDialog?btn("close","Cancelar"):""}
      ${submit("Entrar no modo CRUD")}
    </div>
  </form>`;
}
function adminLoginCard() {
  const label=titleFor(page)||"Área administrativa";
  return heading(label,"Acesso restrito para cadastrar, editar ou excluir registros.")+
    `<section class="panel auth-card stack">
      <div class="auth-head">${iconBox("lock","gold")}<div><h2>Área protegida</h2><p class="muted">Informe a senha de administrador para liberar o gerenciamento e o CRUD completo.</p></div></div>
      ${adminLoginFormMarkup(false)}
      <p class="note">O modo de estudo (leitura, quizzes, simulados e revisão de flashcards) continua aberto sem senha.</p>
    </section>`;
}
function openLoginDialog() {
  const dlg=dialog("Acesso administrativo",`<p class="muted">Entre com o e-mail e a senha da conta configurada como administrador no Supabase.</p>${adminLoginFormMarkup(true)}`);
  qs('input[type="password"]',dlg)?.focus({preventScroll:true});
}
const titleFor=route=>links.flatMap(([,items])=>items).find(([r])=>r===route)?.[1]??"";
let page="inicio", params=new URLSearchParams(), mobileOpen=false, toastTimer, dialogTrigger;
const navigate=(target)=>{if(location.hash==="#"+target) render(true); else location.hash=target;};
const dataRoute=()=> {
  const [p,query=""]=(location.hash.slice(1)||"inicio").split("?");
  return [titleFor(p)||p==="resultado"?p:"inicio",new URLSearchParams(query)];
};
function toast(message) {
  qs("#toast").textContent=message;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>qs("#toast").textContent="",4800);
}
function dialog(title,body) {
  const el=qs("#dialog");
  if(!el.open) dialogTrigger=d.activeElement;
  el.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${iconButton("close","Fechar","close")}</div>${body}`;
  if(!el.open) el.showModal();
  return el;
}
function confirmAction(title,message,act,label="Confirmar") {
  const el=dialog(title,`<p>${esc(message)}</p><div class="toolbar dialog-actions">${btn("close","Cancelar")}${btn("confirm-modal",label,"","primary")}</div>`);
  qs('[data-action="confirm-modal"]',el).onclick=()=>{el.close();run(act);};
}
function run(task) {
  try {
    Promise.resolve(task()).catch(error=>showError(error));
  } catch(error){ showError(error); }
}
function showError(error) {
  const form=qs("#dialog[open] form");
  if(form) {
    form.querySelector(".form-error")?.remove();
    form.insertAdjacentHTML("beforeend",`<p class="wide feedback bad form-error" role="alert">${esc(error.message)}</p>`);
  } else {
    toast(error.message);
  }
}
function contrast(hex) {
  const values=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return values[0]*.2126+values[1]*.7152+values[2]*.0722>.179?"#000":"#fff";
}
function theme() {
  const s=state.settings, root=d.documentElement;
  root.dataset.theme=s.theme;
  root.dataset.largeText=String(s.font>=130);
  root.style.setProperty("--navy",s.navy);
  root.style.setProperty("--gold",s.gold);
  root.style.setProperty("--navy-ink",contrast(s.navy));
  root.style.setProperty("--gold-ink",contrast(s.gold));
  root.style.setProperty("--scale",s.font/100);
  root.classList.toggle("folded",s.collapsed);
  root.classList.toggle("mobile-open",mobileOpen);
}
function sidebarBadges() {
  const now=Date.now();
  const dueFlash=state.flashcards.filter(f=>f.due<=now).length;
  const pendingErrors=new Set(otherRows("errors").filter(r=>(state.reviewed[r.q.id]??0)<r.e.answered).map(r=>r.q.id)).size;
  const activeLeft=state.active?state.active.items.filter(e=>e.status==="open").length:0;
  return {
    tentativa: state.active ? `${activeLeft}` : "",
    erros: pendingErrors ? `${pendingErrors}` : "",
    favoritos: state.favorites.length ? `${state.favorites.length}` : "",
    flashcards: dueFlash ? `${dueFlash}` : ""
  };
}
function shell() {
  const s=state.settings;
  const t=stats();
  const badges=sidebarBadges();
  const complete=pct(t.bankAnswered,state.questions.length);
  d.title=`${page==="resultado"?"Resultado":titleFor(page)} · ${s.name}`;
  qs("#sidebar").innerHTML=`<a class="brand" href="#inicio"><span class="brand-mark">${s.logo?`<img src="${esc(s.logo)}" alt="">`:icon("book")}</span><span class="brand-name">${esc(s.name)}</span></a>
  <nav aria-label="Navegação principal">${links.map(([group,items],i)=>`<details class="nav-group" data-group="${i}" data-initial="${s.nav[i]!==false||items.some(([r])=>r===page)}" ${s.nav[i]!==false||items.some(([r])=>r===page)?"open":""}><summary>${group}</summary>${items.map(([r,l,ic])=>{
    const badge=badges[r];
    return `<a class="nav-link" href="#${r}" ${r===page?'aria-current="page"':""}>${icon(ic)}<span class="nav-label">${esc(l)}</span>${badge?`<span class="nav-badge ${r==="tentativa"?"gold":r==="erros"?"red":""}" aria-label="${esc(badge)}">${esc(badge)}</span>`:""}</a>`;
  }).join("")}</details>`).join("")}</nav>`;
  const academics=[s.institution,s.course,s.discipline,s.teacher,s.period,s.semester,s.exam,s.examDate?s.examDate.split("-").reverse().join("/"):""].filter(Boolean);
  qs("#topbar").innerHTML=`${iconButton("sidebar","Alternar menu lateral","menu",`aria-controls="sidebar" aria-expanded="${matchMedia("(max-width:820px)").matches?mobileOpen:!s.collapsed}"`)}
    <span class="top-context" title="${esc(academics.join(" · "))}">${esc(page==="resultado"?"Resultado":titleFor(page))}</span>
    <form class="top-search" data-form="search">${icon("search")}<input aria-label="Pesquisar no banco de questões" name="q" type="search" value="${esc(params.get("q")??"")}" placeholder="Pesquisar questões…"></form>
    <span class="top-progress">Progresso <b>${complete}%</b></span>
    ${isAdmin()
      ? `<a class="btn admin-pill" href="#admin" title="Abrir Painel CRUD">${icon("lock")}<span class="admin-pill-label">CRUD</span></a>${iconButton("admin-logout","Sair do modo administrador","logout")}`
      : `<button type="button" class="icon-btn" data-action="admin-login" aria-label="Entrar como administrador" title="Entrar como administrador">${icon("lock")}</button>`}
    ${iconButton("theme",s.theme==="dark"?"Ativar modo claro":"Ativar modo escuro",s.theme==="dark"?"sun":"moon")}
    <a class="icon-btn" href="#configuracoes" aria-label="Configurações" title="Configurações">${icon("settings")}</a>
    <a class="avatar" href="#configuracoes" aria-label="${esc(s.student?"Perfil de "+s.student:"Perfil do estudante")}" title="${esc(s.student||"Perfil do estudante")}">${s.avatar?`<img src="${esc(s.avatar)}" alt="">`:s.student?esc(s.student[0].toLocaleUpperCase("pt-BR")):icon("user")}</a>`;
  qs("#footer").innerHTML=`<span>${esc(s.name)} · Ambiente de estudos</span><span><a href="#backup">Exportar backup</a> · <a href="#ajuda">Ajuda e privacidade</a> · v1.0.0 · 2026</span>`;
}
function render(focus=false) {
  const previous=d.activeElement;
  const oldAction=previous?.dataset?.action;
  const oldValue=previous?.dataset?.value;
  [page,params]=dataRoute();
  theme();
  shell();
  const renderers={
    inicio: dashboard, admin: adminPanel, materiais: materials, resumos: materials, "gerenciar-materiais":materials, blocos:blocks,
    questoes: bank, concursos:bank, "gerenciar-questoes":bank, quizzes:builder, simulados:builder, "simulado-personalizado":builder,
    tentativa:quiz, resultado:result, historico:performancePage, desempenho:performancePage, flashcards:flashcards,
    "revisao-geral":review, prioritaria:review, erros:review, favoritos:review, pendentes:review, esgotadas:review, inteligente:review,
    configuracoes:settingsPage, backup:backupPage, ajuda:helpPage
  };
  qs("#main").innerHTML=PROTECTED_ROUTES.has(page)&&!isAdmin()?adminLoginCard():renderers[page]();
  const builderForm=qs('#main [data-form="builder"]');
  if(builderForm && typeof updateBuilderPreview==="function") updateBuilderPreview(builderForm);
  showStorage();
  if(focus) {
    window.scrollTo(0,0);
    qs("#main").focus({preventScroll:true});
  } else if(oldAction && !previous.isConnected && !qs("#dialog").open) {
    const replacement=[...d.querySelectorAll("[data-action]")].find(el=>el.dataset.action===oldAction && el.dataset.value===oldValue && !el.disabled);
    replacement?.focus({preventScroll:true});
  }
}
const quick=(r,label,i,tone="")=>`<a class="quick" href="#${r}">${iconBox(i,tone)}<span>${esc(label)}</span>${icon("chevron")}</a>`;
function dashboard() {
  const s=state.settings, total=state.questions.length, t=stats(), percent=pct(t.bankAnswered,total);
  const hasAttempt=Boolean(state.active);
  const first=total===0?"gerenciar-questoes":hasAttempt?"tentativa":"quizzes";
  const academic=[s.institution,s.course,s.discipline,s.teacher,s.period,s.semester,s.exam,s.examDate?s.examDate.split("-").reverse().join("/"):""].filter(Boolean);
  const pending=new Set([...state.marks,...otherRows("errors").filter(r=>(state.reviewed[r.q.id]??0)<r.e.answered).map(r=>r.q.id)]).size;
  return `<div class="dashboard-intro">${heading(s.student?`Olá, ${s.student}`:"Painel principal",s.description||"Organize seus estudos, pratique e acompanhe sua evolução.")}${academic.length?chips(...academic):""}</div>
  <section class="hero-grid" aria-label="Próximo passo e progresso"><div class="hero"><div class="hero-watermark" aria-hidden="true">${icon("book")}</div>
  <div class="hero-copy"><div class="eyebrow">${esc(s.discipline||"Seu espaço de aprendizagem")}</div><h2>${esc(s.motto||(total===0?"Comece a organizar seus estudos":hasAttempt?"Retome de onde parou":"Transforme estudo em progresso"))}</h2>
  <p>${total===0?"Cadastre ou importe suas questões para montar o primeiro quiz.":hasAttempt?"Continue a tentativa salva e reveja as explicações no seu ritmo.":"Pratique com correção comentada e retome os assuntos que precisam de atenção."}</p>
  ${routeLink(first,total===0?"Adicionar questões":hasAttempt?"Continuar tentativa":"Iniciar quiz","right","btn primary")}</div></div>
  <div class="panel progress-panel"><div><h2>Progresso de estudo</h2><p>Questões do banco respondidas</p></div><div class="progress-ring" style="--progress:${percent}%"><div class="ring-center"><strong>${percent}%</strong><span>concluído</span></div></div>
  <p>${t.bankAnswered} de ${total} questões</p>${routeLink("desempenho","Ver desempenho","right","text-link")}</div></section>
  <section class="dashboard-section"><h2 class="section-title">Visão geral</h2><div class="cards">
  ${metric("list","Banco de questões",total,`${total-t.bankAnswered} não respondidas`)}
  ${metric("circlecheck","Respostas confirmadas",t.answered,`${t.correct} acertos · ${t.wrong} erros`,"green")}
  ${metric("target","Taxa de acertos",t.answered?`${t.accuracy}%`:"—",t.total?`Nota estimada ${t.grade} / 10`:"Sem respostas confirmadas","gold")}
  ${metric("clipboard","Simulados concluídos",t.simulations,`${duration(t.time)} em tentativas`)}
  </div></section>
  <section class="dashboard-section"><h2 class="section-title">Acesso rápido</h2><div class="cards">
  ${quick("quizzes","Iniciar quiz","play","gold")}${quick("simulado-personalizado","Criar simulado","clipboard")}
  ${quick("erros","Revisar erros","refresh","red")}${quick("materiais","Meus materiais","book")}
  </div></section>
  <section class="dashboard-section two-col"><div class="panel stack"><h2 class="section-title">Evolução do desempenho</h2>${evolution(t.attempts.slice(-6))}</div>
  <div class="panel stack"><h2 class="section-title">Atividade de revisão</h2><div class="row spread"><span>Pendentes de revisão</span><strong>${pending}</strong></div><div class="row spread"><span>Questões favoritas</span><strong>${state.favorites.length}</strong></div><div class="row spread"><span>Tempo médio por resposta</span><strong>${duration(t.answered?rows().filter(r=>!r.a.noStats&&(r.a.ended||!r.a.assessment)&&r.e.status==="answered").reduce((n,r)=>n+r.e.ms,0)/t.answered:0)}</strong></div>${routeLink("inteligente","Abrir revisão inteligente","right","text-link")}</div></section>${s.goals?`<section class="panel dashboard-section"><h2 class="section-title">Metas de aprendizagem</h2><p class="read-text">${esc(s.goals)}</p></section>`:""}`;
}
