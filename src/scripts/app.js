"use strict";
function removeRecord(key,record,label) {
  assert(record,"Registro indisponível.");
  confirmAction("Excluir "+label+"?",`O registro será removido. ${key==="questions"?"O histórico preserva a versão usada nas tentativas anteriores.":"A exclusão afeta este registro."}`,()=>{
    state[key]=state[key].filter(x=>x.id!==record.id);
    if(key==="questions"){state.favorites=state.favorites.filter(x=>x!==record.id);state.marks=state.marks.filter(x=>x!==record.id);}
    if(key==="materials" && typeof cloudConfigured==="function" && cloudConfigured()) {
      run(()=>cloudDeleteMaterial(record).then(()=>closeAndRender("Material excluído.")));
      return;
    }
    save();
    closeAndRender("Registro excluído.");
  },"Excluir");
}
function toggleList(key,value) {
  const list=state[key];
  if(list.includes(value)) state[key]=list.filter(x=>x!==value);
  else list.push(value);
  save();
  render();
}
function showQuestion(q) {
  assert(q,"Questão indisponível.");
  dialog(`Questão ${q.number}`,`<div class="stack">${chips(q.subject,q.subtopic,q.difficulty,q.block)}<p class="read-text">${esc(q.prompt)}</p>
  <ol type="A">${q.options.map(a=>`<li class="read-text">${esc(a.text)}</li>`).join("")}</ol>
  ${btn("retry-one","Resolver questão","play","primary",val(q.id))}</div>`);
}
function activeBeforeAction() {
  const a=state.active;
  return a&&!checkTimer()?a:null;
}
const actions={
  close:()=>qs("#dialog").close(),
  sidebar:()=>{
    if(matchMedia("(max-width:820px)").matches) mobileOpen=!mobileOpen;
    else {state.settings.collapsed=!state.settings.collapsed;save();}
    theme();
    qs('[data-action="sidebar"]').setAttribute("aria-expanded",matchMedia("(max-width:820px)").matches?mobileOpen:!state.settings.collapsed);
    if(mobileOpen) qs(".sidebar .nav-link")?.focus();
  },
  "mobile-close":()=>{mobileOpen=false;theme();qs('[data-action="sidebar"]').setAttribute("aria-expanded","false");},
  theme:()=>{state.settings.theme=state.settings.theme==="dark"?"light":"dark";save();render();},
  "admin-login":()=>openLoginDialog(),
  "admin-logout":()=>{if(typeof cloudConfigured==="function"&&cloudConfigured()) cloudSignOut();setAdminSession(false);toast("Sessão administrativa encerrada.");if(PROTECTED_ROUTES.has(page)) navigate("inicio");else render();},
  "toggle-password":()=>{
    const input=qs('#admin-pass-dlg, #admin-pass-page');
    const active=d.activeElement?.closest('.password-wrap')?.querySelector('input')||input;
    if(active) active.type=active.type==="password"?"text":"password";
  },
  "question-edit":v=>requireAdmin(()=>questionForm(state.questions.find(q=>q.id===v))),
  "question-duplicate":v=>requireAdmin(()=>questionForm(state.questions.find(q=>q.id===v),true)),
  "question-delete":v=>requireAdmin(()=>removeRecord("questions",state.questions.find(q=>q.id===v),"questão")),
  "see-question":v=>showQuestion(state.questions.find(q=>q.id===v)),
  "material-edit":v=>requireAdmin(()=>materialForm(state.materials.find(m=>m.id===v))),
  "material-read":v=>{
    const m=state.materials.find(m=>m.id===v);
    if(!m) return;
    if(m.file_path) run(()=>cloudOpenMaterial(m));
    else dialog(m.title,`<div class="stack">${chips(m.type,m.subject,m.block,m.discipline)}<div class="read-text">${esc(m.content)}</div>${m.reference?`<p><strong>Referência</strong> · ${esc(m.reference)}</p>`:""}</div>`);
  },
  "material-download":v=>{
    const m=state.materials.find(m=>m.id===v);
    if(m) run(()=>cloudDownloadMaterial(m));
  },
  "material-delete":v=>requireAdmin(()=>removeRecord("materials",state.materials.find(m=>m.id===v),"material")),
  catalog:()=>requireAdmin(catalog),
  "catalog-edit":(v,kind)=>requireAdmin(()=>dialog("Renomear item do catálogo",`<form class="stack" data-form="catalog-rename" ${val(v)} ${encoded("kind",kind)}>
    ${field("Novo nome","name",v,{required:true})}
    <p class="note">Todos os registros vinculados a “${esc(v)}” também serão atualizados.</p>
    <div class="toolbar dialog-actions">${btn("close","Cancelar")}${submit("Salvar nome")}</div></form>`)),
  "catalog-delete":(v,kind)=>requireAdmin(()=>confirmAction("Remover item do catálogo?",`“${v}” será removido da lista de sugestões. Registros existentes serão preservados.`,()=>{
    state.catalog[kind]=state.catalog[kind].filter(x=>x!==v);save();if(page==="admin") render();else catalog();render();
  },"Remover")),
  "flash-edit":v=>requireAdmin(()=>flashForm(state.flashcards.find(f=>f.id===v))),
  "flash-delete":v=>requireAdmin(()=>removeRecord("flashcards",state.flashcards.find(f=>f.id===v),"flashcard")),
  "flash-rate":(v,kind)=>{
    const f=state.flashcards.find(f=>f.id===v);
    if(!f) return;
    rateFlashcard(f,kind);
    save();render();toast("Próxima revisão em "+date(f.due)+".");
  },
  "flash-session":startFlashSession,
  "flash-session-flip":()=>{
    if(!flashSession) return;
    flashSession.revealed=true;
    renderFlashSession();
  },
  "flash-session-rate":(_,kind)=>{
    if(!flashSession||!flashSession.revealed) return;
    const f=state.flashcards.find(x=>x.id===flashSession.ids[flashSession.index]);
    if(f) {
      rateFlashcard(f,kind);
      flashSession.done++;
      flashSession.ratings[kind]=(flashSession.ratings[kind]??0)+1;
      save();
      render();
    }
    flashSession.index++;
    flashSession.revealed=false;
    renderFlashSession();
  },
  favorite:v=>toggleList("favorites",v),
  mark:v=>toggleList("marks",v),
  reviewed:v=>{state.reviewed[v]=Date.now();state.marks=state.marks.filter(x=>x!==v);save();render();toast("Revisão registrada.");},
  "clear-favorites":()=>reset("favorites"),
  "retry-one":v=>{
    const q=state.questions.find(q=>q.id===v);
    assert(q,"A questão original saiu do banco.");
    if(qs("#dialog").open) qs("#dialog").close();
    launch([q],{title:"Questão individual",mode:"custom",assessment:false,simulation:false});
  },
  pick:v=>{
    const a=activeBeforeAction(); if(!a||a.running===null) return;
    const e=current(a);if(e.status!=="open"||!e.order.includes(v)) return;
    e.pick=v;e.struck=e.struck.filter(x=>x!==v);
    if(a.config.auto) recordAnswer(a,e);else {save();render();}
  },
  strike:v=>{
    const a=activeBeforeAction(); if(!a||a.running===null) return;
    const e=current(a);if(e.status!=="open"||!e.order.includes(v)) return;
    e.struck=e.struck.includes(v)?e.struck.filter(x=>x!==v):[...e.struck,v];
    if(e.pick===v) e.pick=null;
    save();render();
  },
  answer:()=>{const a=activeBeforeAction();if(a) recordAnswer(a,current(a));},
  "quiz-go":v=>{
    const a=activeBeforeAction(), i=Number(v);
    if(!a||!Number.isInteger(i)||i<0||i>=a.items.length) return;
    checkpoint(a);a.index=i;save();render();
    qs(".quiz article h2")?.setAttribute("tabindex","-1");
    qs(".quiz article h2")?.focus({preventScroll:true});
    window.scrollTo(0,0);
  },
  "quiz-finish":()=>{
    const a=activeBeforeAction();if(!a) return;
    const unconfirmed=a.items.filter(e=>e.status==="open").length;
    confirmAction("Finalizar tentativa?",`${unconfirmed} questões ficarão em branco.`,()=>{
      if(state.active!==a||checkTimer()) return;
      finishAttempt(a);navigate("resultado?id="+a.id);
    },"Finalizar");
  },
  "quiz-pause":()=>{
    const a=activeBeforeAction();if(!a||!a.config.pause) return;
    if(a.running===null) a.running=Date.now();
    else {checkpoint(a);a.running=null;}
    save();render();
  },
  "result-question":v=>showEntry(state.attempts.find(a=>a.id===params.get("id")),Number(v)),
  "review-question":v=>{
    const [attempt,index]=v.split("|");
    showEntry([...state.attempts,state.active].find(a=>a?.id===attempt),Number(index));
  },
  "backup-export":v=>requireAdmin(()=>packageBackup(v)),
  "backup-import":()=>requireAdmin(()=>dialog("Restaurar backup",`<form class="stack" data-form="restore"><label class="field">Arquivo JSON<input type="file" name="file" accept=".json" required></label>
    <div class="toolbar dialog-actions">${btn("close","Cancelar")}${submit("Validar backup")}</div></form>`)),
  template:(v,kind)=>download("modelo-"+v+"."+kind,template(v,kind),kind==="csv"?"text/csv;charset=utf-8":"application/json"),
  audit:()=>requireAdmin(audit),
  "download-export":(v,kind)=>requireAdmin(()=>exportRecords(v,kind))
};
for(const [kind,[,label]] of Object.entries(JSON_KINDS)) {
  actions["import-"+kind]=()=>requireAdmin(()=>importDialog(kind));
  actions["export-"+kind]=()=>requireAdmin(()=>{
    if(kind!=="question") return exportRecords(kind);
    dialog("Exportar "+label,`<div class="toolbar">${btn("download-export","Baixar JSON","download","",`${val(kind)} data-kind="json"`)}${btn("download-export","Baixar CSV","download","",`${val(kind)} data-kind="csv"`)}</div>`);
  });
}
const forms={
  "admin-login":async obj=>{
    if(typeof cloudConfigured==="function"&&cloudConfigured()) {
      assert(clean(obj.email),"Informe o e-mail da conta autorizada.");
      await cloudSignIn(clean(obj.email),obj.password);
      if(qs("#dialog").open) qs("#dialog").close();
      await cloudSyncMaterials();
      render();
      if(cloudIsAdmin()) {
        await cloudLoadProfiles();
        navigate("admin?tab=materiais");
        toast("Modo administrativo conectado.");
      } else {
        navigate("materiais");
        toast("Biblioteca de materiais aberta.");
      }
      return;
    }
    const ok=await verifyAdminPassword(obj.password);
    assert(ok,"Senha incorreta. Tente novamente.");
    setAdminSession(true,obj.remember!==undefined);
    const next=pendingAdminAction;
    pendingAdminAction=null;
    if(qs("#dialog").open) qs("#dialog").close();
    render();
    toast("Modo administrador ativado.");
    if(next) next();
  },
  "admin-password":async obj=>{
    assert(isAdmin(),"Faça login como administrador.");
    assert(await verifyAdminPassword(obj.current),"A senha atual está incorreta.");
    assert(String(obj.next??"").length>=6,"A nova senha deve ter pelo menos 6 caracteres.");
    assert(obj.next===obj.confirm,"A confirmação da nova senha não confere.");
    state.settings.adminHash=await hashAdminPassword(obj.next);
    save();
    render();
    toast("Senha de administrador atualizada.");
  },
  "admin-search":obj=>{
    const q=new URLSearchParams({tab:obj.tab||"questoes"});
    if(clean(obj.q)) q.set("q",clean(obj.q));
    navigate("admin?"+q);
  },
  "profile-role":async (obj,form)=>{
    assert(cloudIsAdmin(),"Somente o administrador pode alterar perfis.");
    await cloudSetProfileRole(form.dataset.value,obj.role);
    render();
    toast("Permissao do usuario atualizada.");
  },
  search:obj=>navigate("questoes"+(clean(obj.q)?"?"+new URLSearchParams({q:clean(obj.q)}):"")),
  filters:obj=>{
    const search=new URLSearchParams(Object.entries(obj).filter(([,v])=>clean(v)));
    navigate(page+(search.size?"?"+search:""));
  },
  question:(obj,form)=>{
    assert(isAdmin(),"Faça login como administrador para salvar questões.");
    const q=questionOf({...obj,id:form.dataset.value,options:LETTERS.map((_,i)=>({id:obj["id"+i],text:obj["text"+i],comment:obj["comment"+i]}))});
    assert(!state.questions.some(x=>x.id!==q.id && x.number===q.number),"Esse número permanente já está cadastrado.");
    assert(!state.questions.some(x=>x.id!==q.id && norm(x.prompt)===norm(q.prompt)),"Edite o enunciado para evitar uma questão duplicada.");
    putRecord("questions",q);
  },
  material:(obj,form)=>{
    assert(isAdmin(),"Faça login como administrador para salvar materiais.");
    return saveMaterialFromForm(obj,form);
  },
  flash:(obj,form)=>{
    assert(isAdmin(),"Faça login como administrador para salvar flashcards.");
    const old=state.flashcards.find(f=>f.id===form.dataset.value);
    putRecord("flashcards",flashOf({...old,...obj,id:form.dataset.value}));
  },
  catalog:obj=>{
    assert(isAdmin(),"Faça login como administrador para alterar o catálogo.");
    const k=obj.kind,v=clean(obj.name);
    assert(Object.hasOwn(state.catalog,k)&&v,"Informe o item.");
    assert(!state.catalog[k].some(x=>norm(x)===norm(v)),"O item já existe.");
    state.catalog[k].push(v);save();if(page!=="admin") catalog();render();toast("Item cadastrado.");
  },
  "catalog-rename":(obj,form)=>{
    assert(isAdmin(),"Faça login como administrador para alterar o catálogo.");
    renameCatalogItem(form.dataset.kind,form.dataset.value,obj.name);
    if(qs("#dialog").open) qs("#dialog").close();
    if(page!=="admin") catalog();
    render();
    toast("Item renomeado com sucesso.");
  },
  builder:(obj,form)=>{
    const simulation=form.dataset.simulation==="true";
    assert(MODES.some(([k])=>k===obj.mode),"Modalidade inválida.");
    const questions=chooseQuestions(obj);
    launch(questions,{title:titleMode(obj.mode,simulation),mode:obj.mode,assessment:obj.assessment!==undefined,simulation});
  },
  settings:async obj=>{
    assert(isAdmin(),"Faça login como administrador para salvar configurações.");
    const old=state.settings;
    const [logo,avatar]=await Promise.all([getImage(obj.logo),getImage(obj.avatar)]);
    const settings={...old,...obj,name:clean(obj.name),logo:obj.removeLogo?"":logo||old.logo,avatar:obj.removeAvatar?"":avatar||old.avatar,adminHash:old.adminHash};
    for(const k of ["font","count","blocks","easy","medium","hard","seconds","total","warning"]) settings[k]=Number(obj[k]);
    for(const k of ["pause","auto"]) settings[k]=obj[k]!==undefined;
    for(const [k] of PROFILE_FIELDS) settings[k]=clean(settings[k]);
    state.settings=settingsOf(settings);save();closeAndRender("Configurações salvas.");
  },
  import:(obj,form)=>{assert(isAdmin(),"Faça login como administrador para importar arquivos.");return importRecords(form.dataset.value,obj.file);},
  restore:obj=>{assert(isAdmin(),"Faça login como administrador para restaurar backups.");return importBackup(obj.file);},
  "reset-topic":obj=>reset(obj.kind,clean(obj.value))
};
d.body.insertAdjacentHTML("beforeend",`<button class="mobile-overlay" data-action="mobile-close" aria-label="Fechar menu lateral"></button>`);
d.addEventListener("click",event=>{
  const control=event.target.closest("[data-action]");
  if(!control||control.disabled) return;
  const {action,value,kind}=control.dataset;
  if(action.startsWith("reset-")) {
    const k=action.slice(6);
    if(["settings","history","stats","flash","topic"].includes(k)) run(()=>requireAdmin(()=>reset(k,value)));
    else run(()=>reset(k,value));
  }
  else if(Object.hasOwn(actions,action)) run(()=>actions[action](value,kind));
});
d.addEventListener("submit",event=>{
  const form=event.target;
  if(!Object.hasOwn(forms,form.dataset.form)) return;
  event.preventDefault();
  const obj=Object.fromEntries(new FormData(form));
  const button=event.submitter;
  run(async()=>{
    const label=button?.textContent;
    const importing=["import","restore"].includes(form.dataset.form);
    if(button) {
      button.disabled=true;
      if(importing) button.textContent="Validando…";
    }
    form.setAttribute("aria-busy","true");
    try {await forms[form.dataset.form](obj,form);}
    finally {
      form.removeAttribute("aria-busy");
      if(button) {button.disabled=false;if(importing) button.textContent=label;}
    }
  });
});
d.addEventListener("input",event=>{
  const form=event.target.closest('[data-form="builder"]');
  if(form && typeof updateBuilderPreview==="function") updateBuilderPreview(form);
});
d.addEventListener("change",event=>{
  const form=event.target.closest('[data-form="builder"]');
  if(!form) return;
  if(event.target.name==="mode") {
    const full=event.target.value==="full";
    form.elements.distribution.checked=full;
    if(full) form.elements.count.value="120";
  }
  if(typeof updateBuilderPreview==="function") updateBuilderPreview(form);
});
qs("#sidebar").addEventListener("click",event=>{
  if(mobileOpen&&event.target.closest("a")) {mobileOpen=false;theme();qs('[data-action="sidebar"]').setAttribute("aria-expanded","false");}
});
qs("#sidebar").addEventListener("toggle",event=>{
  const details=event.target;
  if(!details.matches("details[data-group]")||!details.isConnected) return;
  if(details.dataset.initial===String(details.open)) return;
  details.dataset.initial=String(details.open);
  if(state.settings.nav[details.dataset.group]===details.open) return;
  state.settings.nav[details.dataset.group]=details.open;
  save();
},true);
d.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&mobileOpen&&!qs("#dialog").open) {
    actions["mobile-close"]();
    qs('[data-action="sidebar"]').focus();
    return;
  }
  if(event.ctrlKey||event.metaKey||event.altKey) return;
  const target=event.target;
  const typing=target && (target.matches("input,textarea,select") || target.isContentEditable);
  if(typing) return;

  // Atalhos da sessão focada de flashcards
  if(flashSession && qs("#dialog").open) {
    if(event.code==="Space" && !flashSession.revealed && (!target.closest("button,a") || target.closest('[data-action="flash-session-flip"]'))) {
      event.preventDefault();
      run(()=>actions["flash-session-flip"]());
    } else if(flashSession.revealed && ["1","2","3"].includes(event.key)) {
      const map={1:"again",2:"ok",3:"easy"};
      event.preventDefault();
      run(()=>actions["flash-session-rate"](undefined,map[event.key]));
    }
    return;
  }

  // Atalhos do quiz/simulado ativo
  if(page!=="tentativa" || qs("#dialog").open || !state.active) return;
  const a=state.active, e=current(a), key=event.key.toLowerCase();
  if(["a","b","c","d"].includes(key)) {
    const idx=key.charCodeAt(0)-97;
    if(e.status==="open" && a.running!==null && e.order[idx]) {
      event.preventDefault();
      run(()=>actions.pick(e.order[idx]));
    }
  } else if(event.key==="Enter" && !target.closest("button,a,summary")) {
    if(e.status==="open" && e.pick && a.running!==null) {
      event.preventDefault();
      run(()=>actions.answer());
    }
  } else if(event.key==="ArrowLeft") {
    if(a.index>0) {
      event.preventDefault();
      run(()=>actions["quiz-go"](String(a.index-1)));
    }
  } else if(event.key==="ArrowRight") {
    if(a.index<a.items.length-1) {
      event.preventDefault();
      run(()=>actions["quiz-go"](String(a.index+1)));
    }
  } else if(key==="f") {
    event.preventDefault();
    run(()=>actions.favorite(revOf(e).id));
  } else if(key==="r") {
    event.preventDefault();
    run(()=>actions.mark(revOf(e).id));
  } else if(key==="p" && a.config.pause) {
    event.preventDefault();
    run(()=>actions["quiz-pause"]());
  }
});
qs("#dialog").addEventListener("close",()=>{
  flashSession=null;
  if(!isAdmin()) pendingAdminAction=null;
  if(dialogTrigger?.isConnected) dialogTrigger.focus();
  dialogTrigger=null;
});
window.addEventListener("hashchange",()=>{mobileOpen=false;checkTimer();render(true);});
window.addEventListener("storage",event=>{
  if(event.key===KEY && event.newValue!==storedValue) {
    protectStorage=true;storageError="Outra aba alterou os dados. Recarregue para receber as alterações ou exporte um backup desta sessão.";
    showStorage();
  }
});
checkTimer();
render();
if(typeof cloudConfigured==="function" && cloudConfigured() && cloudSession?.access_token) {
  cloudEnsureSession()
    .then(ok=>ok?cloudLoadProfile():null)
    .then(()=>cloudSyncMaterials())
    .catch(error=>toast(error.message));
}
setInterval(timerTick,250);
setInterval(()=>{
  if(typeof cloudSyncMaterials==="function" && typeof cloudSession==="object" && cloudSession?.access_token) {
    cloudSyncMaterials().catch(()=>{});
  }
},30000);
document.addEventListener("visibilitychange",()=>{
  if(!document.hidden && typeof cloudSyncMaterials==="function" && cloudSession?.access_token) {
    cloudSyncMaterials().catch(()=>{});
  }
});
