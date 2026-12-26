"use strict";
const management=()=>page.startsWith("gerenciar-");
function filters(fields) {
  return `<div class="panel filters"><form data-form="filters">${fields.join("")}<div class="row wide">${submit("Aplicar filtros")}${routeLink(page,"Limpar filtros")}</div></form></div>`;
}
const currentFilter=name=>params.get(name)??"";
const queryField=()=>field("Pesquisar","q",currentFilter("q"),{type:"search"});
const bySelect=(label,k,records)=>select(label,k,values(k,records),currentFilter(k),"Todos");
const matches=(r,keys)=>keys.every(k=>!currentFilter(k) || currentFilter(k)===r[k]);
const searchMatches=(r,keys)=> {
  const query=norm(currentFilter("q"));
  return !query || query.split(/\s+/).every(word=>keys.some(k=>norm(r[k]).includes(word)));
};
function pagination(records,renderItem,perPage=12) {
  const total=Math.max(1,Math.ceil(records.length/perPage));
  const n=Math.max(1,Math.min(total,Number(params.get("p"))||1));
  const controls=(p,label,i)=>{
    const query=new URLSearchParams(params);
    query.set("p",p);
    return routeLink(`${page}?${query}`,label,i);
  };
  return `<p class="muted pager">${records.length} ${records.length===1?"resultado":"resultados"}</p><div class="stack">${records.slice((n-1)*perPage,n*perPage).map(renderItem).join("")}</div>${total>1?`<nav class="row spread pager" aria-label="Paginação">${n>1?controls(n-1,"Anterior","left"):"<span></span>"}<span>Página ${n} de ${total}</span>${n<total?controls(n+1,"Próxima","right"):"<span></span>"}</nav>`:""}`;
}
const val=(v)=>encoded("value",v);
const pressed=(flag)=>`aria-pressed="${flag}"`;
function questionItem(q,options={}) {
  const favorite=state.favorites.includes(q.id);
  const manage=options.manage;
  return `<article class="item"><div class="row spread">${chips(`Questão ${q.number}`,q.subject,q.difficulty,q.block,q.discipline,q.origin)}
    <div class="row">${iconButton("favorite",favorite?"Remover dos favoritos":"Adicionar aos favoritos","star",`${val(q.id)} ${pressed(favorite)}`)}</div></div>
    <h2>${esc(q.prompt)}</h2>${options.extra??""}
    <div class="toolbar">${options.review?btn("review-question","Ver gabarito comentado","book","",val(options.review)):btn("see-question","Ver questão","book","",val(q.id))}
    ${state.questions.some(x=>x.id===q.id)?btn("retry-one","Resolver","play","",val(q.id)):""}
    ${manage?btn("question-edit","Editar","edit","",val(q.id))+btn("question-duplicate","Duplicar","","",val(q.id))+btn("question-delete","Excluir","","danger",val(q.id)):""}</div></article>`;
}
function bank() {
  const manage=management(), concurso=page==="concursos";
  const all=concurso?state.questions.filter(q=>q.origin):state.questions;
  const items=[...all].filter(q=>matches(q,["subject","subtopic","discipline","block","difficulty","origin","reference"]) &&
    searchMatches(q,["number","prompt","subject","subtopic","difficulty","block","discipline","origin","reference"])).sort((a,b)=>a.number-b.number);
  const actions=manage?btn("question-edit","Nova questão","plus","primary")+btn("import-question","Importar","upload")+btn("export-question","Exportar","download"):routeLink("gerenciar-questoes","Gerenciar questões","edit");
  const title=concurso?"Questões de concursos":manage?"Gerenciar questões":"Banco de questões";
  return heading(title,concurso?"Questões com origem cadastrada no banco.":"Pesquise, organize e pratique com seu próprio acervo.",actions)+
    (manage?`<div class="toolbar pager">${btn("catalog","Disciplinas, assuntos, blocos e referências")}${btn("audit","Auditar alternativas")}${routeLink("simulado-personalizado","Configurar simulado")}</div>`:"")+
    (all.length?filters([queryField(),bySelect("Assunto","subject",all),bySelect("Subassunto","subtopic",all),bySelect("Disciplina","discipline",all),
      bySelect("Bloco","block",all),select("Dificuldade","difficulty",LEVELS,currentFilter("difficulty"),"Todas"),
      bySelect("Origem","origin",all),bySelect("Referência","reference",all)])+pagination(items,q=>questionItem(q,{manage})):"")+
    (!items.length?empty("list",all.length?"Nenhuma questão encontrada":concurso?"Nenhuma questão com origem cadastrada":"Banco de questões vazio",
      all.length?"Altere ou limpe os filtros.":concurso?"Preencha o campo Origem nas questões de concurso.":"Cadastre uma questão ou use o modelo para importar seu banco.",
      all.length?routeLink(page,"Limpar filtros"):manage?btn("question-edit","Cadastrar primeira questão","plus","primary")+btn("import-question","Importar e ver modelos","upload"):routeLink("gerenciar-questoes","Gerenciar questões","right","btn primary")):"");
}
function nextNumber() {
  const nums=[...state.questions,...Object.values(state.revisions)].map(q=>q.number);
  return nums.reduce((max,n)=>Math.max(max,n),0)+1;
}
function questionForm(source,duplicate=false) {
  const q=source??{difficulty:"Média",options:LETTERS.map(()=>({id:id(),text:"",comment:""}))};
  const newId=source&&!duplicate?q.id:id();
  const number=source&&!duplicate?q.number:nextNumber();
  dialog(source?(duplicate?"Duplicar questão":"Editar questão"):"Nova questão",`<form class="form-grid" data-form="question" ${val(newId)}>
    ${field("Número permanente","number",number,{type:"number",min:1,required:true})}
    ${field("Enunciado","prompt",q.prompt,{type:"textarea",wide:true,required:true})}
    ${field("Assunto","subject",q.subject,{list:"subjects",required:true})}${field("Subassunto","subtopic",q.subtopic,{required:true})}
    ${select("Dificuldade","difficulty",LEVELS,q.difficulty)}
    ${field("Disciplina","discipline",q.discipline,{list:"disciplines"})}${field("Bloco","block",q.block,{list:"blocks"})}${field("Origem","origin",q.origin)}
    ${datalist("subjects",values("subject"))}${datalist("disciplines",values("discipline"))}${datalist("blocks",values("block"))}${datalist("references",values("reference"))}
    ${q.options.map((a,i)=>{
      const optionId=duplicate?id():a.id;
      return `<fieldset class="wide panel stack"><legend>Alternativa ${LETTERS[i]}</legend>
        <input type="hidden" name="id${i}" value="${esc(optionId)}">
        ${field("Texto","text"+i,a.text,{type:"textarea",required:true})}
        ${field("Comentário","comment"+i,a.comment,{type:"textarea",required:true})}
        <label><input type="radio" name="correct" value="${esc(optionId)}" ${a.id===q.correct?"checked":""} required> Alternativa correta</label></fieldset>`;
    }).join("")}
    ${field("Resumo explicativo","explanation",q.explanation,{type:"textarea",wide:true,required:true,hint:"Em geral, 40 a 100 palavras."})}
    ${field("Fundamentação","basis",q.basis,{type:"textarea",wide:true,required:true})}
    ${field("Referência","reference",q.reference,{wide:true,required:true,list:"references"})}
    ${field("Pegadinha","trap",q.trap,{type:"textarea"})}${field("BIZU","bizu",q.bizu,{type:"textarea"})}
    <div class="wide toolbar dialog-actions">${btn("close","Cancelar")}${submit("Salvar questão")}</div></form>`);
}
function putRecord(key,record) {
  const offset=state[key].findIndex(x=>x.id===record.id);
  if(offset<0) state[key].push(record);
  else state[key][offset]=record;
  save();
  closeAndRender("Registro salvo.");
}
function closeAndRender(message) {
  if(qs("#dialog").open) qs("#dialog").close();
  render();
  if(message) toast(storageError?"Alteração aplicada nesta sessão. Exporte um backup antes de fechar.":message);
}
function materials() {
  const options=state.materials;
  const manage=management(), summary=page==="resumos";
  const records=options.filter(m=>(m.status!=="archived" || manage) && (!summary || m.type==="Resumo" || m.type==="Revisão rápida") &&
    matches(m,["subject","block","discipline","type"]) && searchMatches(m,["title","content","subject","block","discipline","reference"]));
  const loginNeeded=typeof cloudConfigured==="function"&&cloudConfigured()&&!cloudSession?.access_token;
  return heading(summary?"Resumos":manage?"Gerenciamento de materiais":"Biblioteca de materiais","Consulte materiais, documentos e referências compartilhados pela turma.",
    manage?btn("material-edit","Novo material","plus","primary")+btn("import-material","Importar","upload")+btn("export-material","Exportar","download"):loginNeeded?btn("admin-login","Entrar como usuario","lock","primary"):routeLink("gerenciar-materiais","Gerenciar materiais","edit"))+
    (options.length?filters([queryField(),bySelect("Assunto","subject",options),bySelect("Bloco","block",options),bySelect("Disciplina","discipline",options),
      select("Categoria","type",MATERIAL_TYPES,currentFilter("type"),"Todas")])+pagination(records,m=>`<article class="item">
      ${chips(m.category||m.type,m.subject,m.discipline,m.block)}<h2>${esc(m.title)}</h2>
      ${m.description?`<p class="muted">${esc(m.description)}</p>`:""}<p class="muted">${esc(m.file_name||m.content).slice(0,145)}</p>
      ${m.file_name?`<p class="muted">${esc((m.file_type||"Arquivo").split("/").pop().toUpperCase())} · ${m.file_size?formatBytes(Number(m.file_size)):"—"} · ${m.published_at?date(m.published_at):"—"}</p>`:""}
      <div class="row">
      ${btn("material-read","Ler material","book","",val(m.id))}
      ${m.file_path?btn("material-download","Baixar","download","",val(m.id)):""}
      ${manage?btn("material-edit","Editar","edit","",val(m.id))+btn("material-delete","Excluir","","danger",val(m.id)):""}</div></article>`):"")+
    (!records.length?empty("book",summary?"Nenhum resumo encontrado":"Nenhum material encontrado",options.length?"Altere os filtros ou cadastre um novo conteúdo.":"Adicione um texto ou importe um arquivo TXT, Markdown ou JSON.",
      manage?btn("material-edit","Cadastrar material","plus","primary"):routeLink("gerenciar-materiais","Gerenciar materiais","right","btn primary")):"");
}
function materialForm(m={},txt) {
  dialog(m.id?"Editar material":"Novo material",`<form class="form-grid" data-form="material" ${val(m.id??id())}>
  ${field("Título","title",m.title,{wide:true,required:true})}
  ${select("Categoria","type",MATERIAL_TYPES,m.type??"Material")}
  ${field("Categoria acadêmica","category",m.category,{list:"categories"})}
  ${field("Disciplina","discipline",m.discipline,{list:"disciplines"})}
  ${field("Assunto","subject",m.subject,{list:"subjects"})}
  ${field("Bloco","block",m.block,{list:"blocks"})}
  ${field("Referência","reference",m.reference,{list:"references"})}
  ${field("Descrição","description",m.description,{type:"textarea",wide:true})}
  ${field("Ordem de exibição","display_order",m.display_order??0,{type:"number",min:0,max:9999,wide:false})}
  ${picklist("Situação","status",[["published","Publicado"],["archived","Fora de circulação"]],m.status||"published")}
  ${datalist("subjects",values("subject",state.materials))}${datalist("disciplines",values("discipline",state.materials))}${datalist("blocks",values("block",state.materials))}${datalist("references",values("reference",state.materials))}${datalist("categories",state.catalog.category)}
  ${field("Conteúdo","content",txt??m.content,{type:"textarea",wide:true})}
  ${m.file_name?`<div class="wide note"><strong>Arquivo publicado:</strong> ${esc(m.file_name)}</div>`:""}
  <label class="field wide">Enviar arquivo PDF, Word, PowerPoint ou imagem
    <input type="file" name="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.mov,.avi,.txt,.md,.zip,.rar">
  </label>
  <div class="wide toolbar dialog-actions">${btn("close","Cancelar")}${submit("Salvar material")}</div></form>`);
}
function blocks() {
  const all=values("block",[...state.questions,...state.materials]);
  const cards=all.map(b=>{
    const k=encodeURIComponent(b);
    return `<article class="item"><h2>${esc(b)}</h2>${chips(`${state.questions.filter(q=>q.block===b).length} questões`,`${state.materials.filter(q=>q.block===b).length} materiais`)}
      <div class="row">${routeLink("materiais?block="+k,"Materiais","book")}${routeLink("questoes?block="+k,"Questões","list")}${routeLink("quizzes?mode=block&block="+k,"Quiz","play")}${btn("reset-block","Reiniciar respostas","","danger",val(b))}</div></article>`;
  });
  return heading("Blocos de conteúdo",`${state.settings.blocks} blocos na configuração de referência.`,btn("catalog","Gerenciar blocos","edit"))+
    (all.length?`<div class="two-col">${cards.join("")}</div>`:empty("layers","Nenhum bloco cadastrado","Cadastre os blocos do seu conteúdo ou informe um bloco nas questões e nos materiais.",btn("catalog","Abrir catálogo","plus","primary")));
}
function catalog() {
  const labels={discipline:"Disciplina",subject:"Assunto",block:"Bloco",reference:"Referência",category:"Categoria acadêmica"};
  dialog("Catálogo acadêmico",`<form data-form="catalog" class="form-grid">${picklist("Tipo","kind",Object.entries(labels),"discipline")}${field("Nome ou referência","name","",{required:true})}<div class="row">${submit("Adicionar")}</div></form>
    <div class="stack pager">${Object.entries(labels).map(([k,label])=>`<details class="panel" open><summary>${label} · ${state.catalog[k].length}</summary><div class="stack">${state.catalog[k].map(value=>`<div class="catalog-row"><span>${esc(value)}</span><div class="row">${btn("catalog-edit","Renomear","edit","",`${val(value)} ${encoded("kind",k)}`)}${btn("catalog-delete","Remover","","danger",`${val(value)} ${encoded("kind",k)}`)}</div></div>`).join("")||'<p class="muted">Nenhum item cadastrado.</p>'}</div></details>`).join("")}</div>`);
}
function renameCatalogItem(kind,oldValue,newValue) {
  const next=clean(newValue);
  assert(Object.hasOwn(state.catalog,kind)&&oldValue&&next,"Informe um nome válido.");
  if(oldValue===next) return;
  assert(!state.catalog[kind].some(x=>x!==oldValue && norm(x)===norm(next)),"Já existe um item com esse nome.");
  state.catalog[kind]=state.catalog[kind].map(x=>x===oldValue?next:x);
  for(const q of state.questions) if(q[kind]===oldValue) q[kind]=next;
  for(const m of state.materials) if(kind!=="origin" && m[kind]===oldValue) m[kind]=next;
  if(kind==="subject") for(const f of state.flashcards) if(f.subject===oldValue) f.subject=next;
  save();
}
function adminPanel() {
  const tab=params.get("tab")||"questoes";
  const tabs=[
    ["questoes","Questões",state.questions.length,"list"],
    ["materiais","Materiais",state.materials.length,"book"],
    ["flashcards","Flashcards",state.flashcards.length,"flash"],
    ["catalogo","Catálogo",Object.values(state.catalog).reduce((n,arr)=>n+arr.length,0),"layers"],
    ["acesso","Acesso e senha",null,"lock"]
  ];
  const catalogLabels={discipline:"Disciplina",subject:"Assunto",block:"Bloco",reference:"Referência"};
  const qQuery=norm(params.get("q")??"");
  const filterByQ=(item,fields)=>!qQuery||fields.some(k=>norm(item[k]).includes(qQuery));
  const searchBar=(placeholder)=>`<form class="admin-search" data-form="admin-search"><input type="hidden" name="tab" value="${esc(tab)}"><input type="search" name="q" value="${esc(params.get("q")??"")}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}">${submit("Buscar")}${qQuery?routeLink("admin?tab="+tab,"Limpar"):""}</form>`;
  let body="";
  if(tab==="questoes") {
    const items=state.questions.filter(q=>filterByQ(q,["number","prompt","subject","subtopic","discipline","block","origin"])).sort((a,b)=>a.number-b.number);
    body=`<div class="toolbar spread">${searchBar("Buscar questões...")}<div class="toolbar">${btn("question-edit","Nova questão","plus","primary")}${btn("import-question","Importar","upload")}${btn("export-question","Exportar","download")}${btn("audit","Auditar")}</div></div>
      ${items.length?`<div class="panel">${table(["#","Enunciado","Assunto","Dificuldade","Ações"],items.slice(0,80).map(q=>[
        `<strong>${q.number}</strong>`,
        `<span class="admin-cell-main">${esc(q.prompt.length>95?q.prompt.slice(0,95)+"…":q.prompt)}</span>`,
        esc(q.subject||"—"),
        `<span class="tag">${esc(q.difficulty)}</span>`,
        `<div class="row admin-row-actions">${iconButton("see-question","Visualizar","eye",val(q.id))}${iconButton("question-edit","Editar","edit",val(q.id))}${iconButton("question-duplicate","Duplicar","copy",val(q.id))}${iconButton("question-delete","Excluir","close",val(q.id))}</div>`
      ]))}${items.length>80?`<p class="note pager">Exibindo as primeiras 80 de ${items.length} questões. Use a busca para filtrar ou abra ${routeLink("gerenciar-questoes","Gerenciar questões")} para paginação completa.</p>`:""}</div>`:empty("list","Nenhuma questão encontrada",qQuery?"Tente outro termo de busca.":"Cadastre sua primeira questão ou importe um arquivo JSON/CSV.",btn("question-edit","Nova questão","plus","primary"))}`;
  } else if(tab==="materiais") {
    const items=state.materials.filter(m=>filterByQ(m,["title","type","subject","discipline","block","reference","content"]));
    body=`<div class="toolbar spread">${searchBar("Buscar materiais...")}<div class="toolbar">${btn("material-edit","Novo material","plus","primary")}${btn("import-material","Importar","upload")}${btn("export-material","Exportar","download")}</div></div>
      ${items.length?`<div class="panel">${table(["Título","Categoria","Formato","Publicação","Situação","Ações"],items.sort((a,b)=>(a.display_order||0)-(b.display_order||0)).map(m=>[
        `<strong>${esc(m.title)}</strong>`,
        `<span class="tag">${esc(m.category||m.type)}</span>`,
        esc(m.file_name?((m.file_name.split(".").pop()||"Arquivo").toUpperCase()):"Texto"),
        m.published_at?date(m.published_at):"—",
        m.status==="archived"?`<span class="tag warn">Fora de circulacao</span>`:`<span class="tag">Publicado</span>`,
        `<div class="row admin-row-actions">${iconButton("material-read","Ler","eye",val(m.id))}${iconButton("material-edit","Editar","edit",val(m.id))}${iconButton("material-delete","Excluir","close",val(m.id))}</div>`
      ]))}</div>`:empty("book","Nenhum material encontrado",qQuery?"Tente outro termo de busca.":"Crie um material ou importe TXT, Markdown ou JSON.",btn("material-edit","Novo material","plus","primary"))}`;
  } else if(tab==="flashcards") {
    const items=state.flashcards.filter(f=>filterByQ(f,["front","back","subject"]));
    body=`<div class="toolbar spread">${searchBar("Buscar flashcards...")}<div class="toolbar">${btn("flash-edit","Novo flashcard","plus","primary")}${btn("import-flash","Importar","upload")}${btn("export-flash","Exportar","download")}</div></div>
      ${items.length?`<div class="panel">${table(["Frente","Assunto","Próx. revisão","Ações"],items.map(f=>[
        `<strong>${esc(f.front.length>85?f.front.slice(0,85)+"…":f.front)}</strong>`,
        esc(f.subject||"—"),
        f.due>Date.now()?date(f.due):`<span class="tag warn">Pendente</span>`,
        `<div class="row admin-row-actions">${iconButton("flash-edit","Editar","edit",val(f.id))}${iconButton("flash-delete","Excluir","close",val(f.id))}</div>`
      ]))}</div>`:empty("flash","Nenhum flashcard encontrado",qQuery?"Tente outro termo de busca.":"Crie seu primeiro flashcard ou importe um arquivo JSON.",btn("flash-edit","Novo flashcard","plus","primary"))}`;
  } else if(tab==="catalogo") {
    body=`<section class="panel stack"><h2 class="section-title">Adicionar ao catálogo</h2>
      <form data-form="catalog" class="form-grid">${picklist("Tipo","kind",Object.entries(catalogLabels),"discipline")}${field("Nome ou referência","name","",{required:true})}<div class="row">${submit("Adicionar item")}</div></form></section>
      <div class="two-col">${Object.entries(catalogLabels).map(([k,label])=>`<section class="panel stack"><div class="row spread"><h2 class="section-title">${label}</h2><span class="tag">${state.catalog[k].length}</span></div>
        ${state.catalog[k].length?`<div class="stack">${state.catalog[k].map(value=>`<div class="catalog-row"><span>${esc(value)}</span><div class="row">${iconButton("catalog-edit","Renomear","edit",`${val(value)} ${encoded("kind",k)}`)}${iconButton("catalog-delete","Remover","close",`${val(value)} ${encoded("kind",k)}`)}</div></div>`).join("")}</div>`:`<p class="muted">Nenhum item cadastrado.</p>`}</section>`).join("")}</div>`;
  } else {
    body=`<div class="two-col">
      <section class="panel stack"><h2 class="section-title">Usuarios e permissoes</h2>
        ${typeof cloudProfiles==="object"&&cloudProfiles.length?`<div class="stack">${cloudProfiles.map(p=>`<form data-form="profile-role" ${val(p.id)} class="catalog-row">
          <span><strong>${esc(p.name||p.id)}</strong><br><small>${esc(p.role)}</small></span>
          <div class="row"><select name="role" aria-label="Perfil do usuario"><option value="member" ${p.role==="member"?"selected":""}>Aluno</option><option value="publisher" ${p.role==="publisher"?"selected":""}>Publicador</option><option value="admin" ${p.role==="admin"?"selected":""}>Administrador</option></select>${submit("Salvar")}</div>
        </form>`).join("")}</div>`:"<p class=\"muted\">Entre novamente para carregar os usuarios cadastrados.</p>"}
      </section>
      <section class="panel stack"><h2 class="section-title">Alterar senha do administrador</h2>
        <form data-form="admin-password" class="stack">
          ${field("Senha atual","current","",{type:"password",required:true})}
          ${field("Nova senha","next","",{type:"password",required:true,hint:"Mínimo de 6 caracteres."})}
          ${field("Confirmar nova senha","confirm","",{type:"password",required:true})}
          <div class="toolbar">${submit("Atualizar senha")}</div>
        </form>
      </section>
      <section class="panel stack"><h2 class="section-title">Sessão e segurança local</h2>
        <p class="muted">A senha é armazenada apenas como hash SHA-256 com salt neste navegador. Alterações feitas aqui ficam salvas localmente e incluídas no backup completo.</p>
        <p class="note">Em aplicações estáticas sem servidor, a autenticação protege a interface contra edições acidentais no mesmo navegador — não substitui controle de acesso em backend para uso multiusuário.</p>
        <div class="toolbar">${routeLink("backup","Backup e restauração","archive")}${btn("admin-logout","Sair do modo admin","logout","danger")}</div>
      </section>
    </div>`;
  }
  return heading("Painel CRUD","Cadastre, edite, organize e remova questões, materiais, flashcards e categorias em um só lugar.",btn("admin-logout","Sair","logout"))+
    `<div class="cards">${metric("list","Questões",state.questions.length,"no banco")}${metric("book","Materiais",state.materials.length,"cadastrados","gold")}${metric("flash","Flashcards",state.flashcards.length,"para revisão","green")}${metric("layers","Catálogo",tabs[3][2],"itens cadastrados")}</div>
    <nav class="admin-tabs dashboard-section" aria-label="Seções do Painel CRUD">${tabs.map(([k,label,count,ic])=>`<a class="btn ${tab===k?"primary":""}" href="#admin?tab=${k}" ${tab===k?'aria-current="page"':""}>${icon(ic)}<span>${esc(label)}</span>${count!==null?`<span class="tab-count">${count}</span>`:""}</a>`).join("")}</nav>
    <div class="dashboard-section stack">${body}</div>`;
}
let flashSession=null;
function rateFlashcard(f,kind) {
  const days=kind==="again"?1:kind==="ok"?Math.max(3,f.interval*2):Math.max(7,f.interval*3);
  f.interval=Math.min(365,days);f.last=Date.now();f.due=f.last+86400000*f.interval;
  return f;
}
function startFlashSession() {
  const now=Date.now();
  const base=state.flashcards.filter(f=>matches(f,["subject"])&&searchMatches(f,["front","back","subject"])).sort((a,b)=>a.due-b.due);
  const due=base.filter(f=>f.due<=now);
  const queue=(due.length?due:base).map(f=>f.id);
  assert(queue.length,"Cadastre ao menos um flashcard para iniciar a sessão.");
  flashSession={ids:queue,index:0,revealed:false,done:0,ratings:{again:0,ok:0,easy:0}};
  renderFlashSession();
}
function renderFlashSession() {
  if(!flashSession) return;
  const total=flashSession.ids.length;
  if(flashSession.index>=total) {
    const r=flashSession.ratings;
    dialog("Sessão concluída",`<div class="stack flash-session">
      ${chips(`${flashSession.done} revisados`,r.again?`${r.again} para repetir`:"",r.ok?`${r.ok} bom domínio`:"",r.easy?`${r.easy} domínio alto`:"")}
      <p class="read-text">Todos os cartões desta fila foram reagendados conforme o seu nível de domínio.</p>
      <div class="toolbar dialog-actions">${btn("close","Fechar","","primary")}</div>
    </div>`);
    return;
  }
  const f=state.flashcards.find(x=>x.id===flashSession.ids[flashSession.index]);
  if(!f) {
    flashSession.index++;
    renderFlashSession();
    return;
  }
  const progress=pct(flashSession.index,total);
  const dlg=dialog(`Revisão focada · ${flashSession.index+1} de ${total}`,`<div class="stack flash-session">
    ${meter(progress)}
    ${chips(f.subject||"Geral",f.due<=Date.now()?"Pronto para revisar":`Agendado para ${date(f.due)}`)}
    <div class="flash-card-face">
      <span class="flash-side-label">Pergunta</span>
      <p class="read-text flash-front-text">${esc(f.front)}</p>
    </div>
    ${flashSession.revealed
      ? `<div class="flash-card-face answer">
          <span class="flash-side-label">Resposta</span>
          <p class="read-text">${esc(f.back)}</p>
        </div>
        <div class="toolbar flash-rate-row">
          ${[["again","Repetir amanhã","1"],["ok","Bom domínio","2"],["easy","Domínio alto","3"]].map(([k,label,key])=>`<button type="button" class="btn ${k==="ok"?"primary":""}" data-action="flash-session-rate" ${encoded("kind",k)}><kbd>${key}</kbd>${esc(label)}</button>`).join("")}
        </div>`
      : `<div class="toolbar spread"><span class="flash-hint"><kbd>Espaço</kbd> para revelar</span>${btn("flash-session-flip","Mostrar resposta","eye","primary")}</div>`}
  </div>`);
  if(!flashSession.revealed) qs('[data-action="flash-session-flip"]',dlg)?.focus({preventScroll:true});
  else qs('[data-action="flash-session-rate"][data-kind="ok"]',dlg)?.focus({preventScroll:true});
}
function flashcards() {
  const now=Date.now();
  const dueCount=state.flashcards.filter(f=>f.due<=now).length;
  const records=state.flashcards.filter(f=>matches(f,["subject"])&&searchMatches(f,["front","back","subject"])&&(!currentFilter("due")||f.due<=now)).sort((a,b)=>a.due-b.due);
  const sessionBtn=state.flashcards.length?btn("flash-session",dueCount>0?`Revisar ${dueCount} ${dueCount===1?"pendente":"pendentes"}`:"Sessão de revisão","play","primary"):"";
  return heading("Flashcards","Revise cartões e agende a próxima revisão pelo nível de domínio.",sessionBtn+btn("flash-edit","Novo cartão","plus",state.flashcards.length?"":"primary")+btn("import-flash","Importar","upload")+btn("export-flash","Exportar","download"))+
    (state.flashcards.length?filters([queryField(),bySelect("Assunto","subject",state.flashcards),picklist("Disponibilidade","due",[["","Todos"],["1","Prontos para revisar"]],currentFilter("due"))])+pagination(records,f=>`<article class="item">
    ${chips(f.subject,f.due>now?`Próxima revisão em ${date(f.due)}`:"Pronto para revisar",f.last?`Última revisão em ${date(f.last)}`:"")}
    <h2>${esc(f.front)}</h2><details><summary>Mostrar resposta</summary><div class="stack"><p class="read-text">${esc(f.back)}</p>
    <div class="toolbar">${[["again","Repetir amanhã"],["ok","Bom domínio"],["easy","Domínio alto"]].map(([k,label])=>btn("flash-rate",label,"","",`${val(f.id)} ${encoded("kind",k)}`)).join("")}</div></div></details>
    <div class="toolbar">${btn("flash-edit","Editar","edit","",val(f.id))}${btn("flash-delete","Excluir","","danger",val(f.id))}</div></article>`):"")+
    (!records.length?empty("flash","Nenhum cartão encontrado",state.flashcards.length?"Altere os filtros para ver mais cartões.":"Crie um cartão para começar a revisar.",btn("flash-edit","Criar cartão","plus","primary")):"");
}
function flashForm(f={}) {
  dialog(f.id?"Editar flashcard":"Novo flashcard",`<form class="form-grid" data-form="flash" ${val(f.id??id())}>
    ${field("Assunto","subject",f.subject,{list:"subjects"})}${datalist("subjects",values("subject",state.flashcards))}
    ${field("Frente","front",f.front,{type:"textarea",wide:true,required:true})}
    ${field("Verso","back",f.back,{type:"textarea",wide:true,required:true})}
    <div class="wide toolbar dialog-actions">${btn("close","Cancelar")}${submit("Salvar cartão")}</div></form>`);
}
function answerDetails(q,order=q.options.map(o=>o.id),pick=null) {
  const correct=order.indexOf(q.correct);
  const wrong=pick && pick!==q.correct?q.options.find(o=>o.id===pick):null;
  return `<div class="stack"><p><strong>Correta · ${LETTERS[correct]}</strong> ${esc(q.options.find(a=>a.id===q.correct).text)}</p>
  ${wrong?`<p><strong>Sua escolha · ${LETTERS[order.indexOf(pick)]}</strong> ${esc(wrong.text)}</p><p class="read-text">${esc(wrong.comment)}</p>`:""}
  <p class="read-text">${esc(q.explanation)}</p><p class="read-text"><strong>Fundamentação</strong><br>${esc(q.basis)}</p>
  ${q.trap?`<p class="read-text"><strong>Pegadinha</strong><br>${esc(q.trap)}</p>`:""}
  ${q.bizu?`<p class="read-text"><strong>BIZU</strong><br>${esc(q.bizu)}</p>`:""}
  <details><summary>Comentário completo</summary><div class="stack">${order.map((key,i)=>{
    const a=q.options.find(o=>o.id===key);
    return `<div><strong>${LETTERS[i]} · ${key===q.correct?"Correta":"Incorreta"}</strong><p class="read-text">${esc(a.text)}</p><p class="read-text muted">${esc(a.comment)}</p></div>`;
  }).join("")}</div></details><p class="read-text"><strong>Referência</strong><br>${esc(q.reference)}</p></div>`;
}
