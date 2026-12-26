"use strict";
const PROFILE_FIELDS=[
  ["name","Nome da plataforma"],["student","Nome do estudante"],["institution","Instituição"],["course","Curso"],
  ["discipline","Disciplina"],["teacher","Professor"],["period","Período acadêmico"],["semester","Semestre"],
  ["exam","Avaliação"],["examDate","Data da avaliação"]
];
function settingsPage() {
  const s=state.settings;
  return heading("Configurações","Personalize o ambiente, a distribuição de questões e o ritmo de estudo.",
    btn("reset-settings","Restaurar configurações originais","","danger"))+
  `<form class="stack" data-form="settings">
  <section class="panel"><h2 class="section-title">Identidade e perfil</h2><div class="form-grid">
  ${PROFILE_FIELDS.map(([k,l])=>field(l,k,s[k],{required:k==="name",type:k==="examDate"?"date":"text"})).join("")}
  ${field("Descrição do ambiente","description",s.description,{type:"textarea",wide:true})}
  ${field("Frase motivacional","motto",s.motto,{type:"textarea",wide:true})}
  ${field("Logomarca","logo","",{type:"file",hint:"PNG, JPG, WebP ou GIF · até 400 KB."})}
  ${field("Imagem de perfil","avatar","",{type:"file",hint:"PNG, JPG, WebP ou GIF · até 400 KB."})}
  ${s.logo?field("Remover logomarca","removeLogo",false,{type:"checkbox"}):""}
  ${s.avatar?field("Remover imagem de perfil","removeAvatar",false,{type:"checkbox"}):""}</div></section>
  <section class="panel"><h2 class="section-title">Aparência e acessibilidade</h2><div class="form-grid">
  ${picklist("Tema","theme",[["light","Claro"],["dark","Escuro"]],s.theme)}
  ${field("Azul-marinho / cor principal","navy",s.navy,{type:"color"})}
  ${field("Dourado / cor de destaque","gold",s.gold,{type:"color"})}
  ${field("Escala da fonte (%)","font",s.font,{type:"number",min:85,max:150,required:true})}</div></section>
  <section class="panel"><h2 class="section-title">Metas e referência de avaliação</h2><div class="form-grid">
  ${field("Quantidade de questões","count",s.count,{type:"number",min:1,max:100000,required:true,list:"counts"})}
  ${datalist("counts",COUNTS)}${field("Quantidade de blocos","blocks",s.blocks,{type:"number",min:1,max:10000,required:true})}
  ${[["easy","Fácil"],["medium","Média"],["hard","Difícil"]].map(([k,l])=>field(l+" (%)",k,s[k],{type:"number",min:0,max:100,required:true})).join("")}
  ${field("Assuntos prioritários","priority",s.priority,{type:"textarea",wide:true,hint:"Separe por vírgulas ou linhas."})}
  ${field("Metas de aprendizagem","goals",s.goals,{type:"textarea",wide:true})}</div></section>
  <section class="panel"><h2 class="section-title">Cronômetro e confirmação</h2><div class="form-grid">
  ${picklist("Limite de tempo","timer",[["question","Por questão"],["total","Total da tentativa"],["none","Sem limite"]],s.timer)}
  ${field("Por questão (segundos)","seconds",s.seconds,{type:"number",min:1,max:86400,required:true})}
  ${field("Tempo total (segundos)","total",s.total,{type:"number",min:1,max:604800,required:true})}
  ${field("Aviso de tempo restante (segundos)","warning",s.warning,{type:"number",min:0,max:86400,required:true})}
  ${picklist("Ao atingir zero","expiry",[["lock","Encerrar quando o tempo esgotar"],["warn","Exibir aviso e continuar"]],s.expiry)}
  ${field("Permitir pausa","pause",s.pause,{type:"checkbox"})}
  ${field("Confirmar ao selecionar alternativa","auto",s.auto,{type:"checkbox"})}</div></section>
  <section class="panel"><h2 class="section-title">Acesso administrativo</h2>
  <p class="muted">Gerencie a senha de proteção do Painel CRUD e encerre sua sessão quando terminar.</p>
  <div class="toolbar pager">${routeLink("admin?tab=acesso","Alterar senha do administrador","lock")}${btn("admin-logout","Sair do modo admin","logout","danger")}</div></section>
  <div class="toolbar">${submit("Salvar configurações")}</div></form>`;
}
function backupPage() {
  const kinds=[["all","Backup completo"],["questions","Banco de questões"],["materials","Materiais"],["settings","Configurações"],["progress","Desempenho"]];
  return heading("Backup e restauração","Exporte seus dados para transferi-los ou restaurá-los mais tarde.")+
  `<div class="stack"><section class="panel stack"><h2>Exportar backup</h2>
  <p class="muted">Os dados são salvos neste navegador. Limpar o armazenamento do navegador ou trocar de dispositivo pode apagar os registros locais.</p>
  <div class="toolbar">${kinds.map(([k,l])=>btn("backup-export",l,"download",k==="all"?"primary":"",val(k))).join("")}</div></section>
  <section class="panel stack"><h2>Restaurar dados</h2><p class="muted">A restauração valida o arquivo e pede confirmação antes de substituir dados.</p>
  <div>${btn("backup-import","Selecionar backup","upload","primary")}</div></section>
  <section class="panel stack"><h2>Reinicializar dados</h2><p class="muted">Escolha o que deseja limpar. Questões, materiais e gabaritos são preservados.</p>
  <div class="toolbar">${[
    ["answers","Todas as respostas"],["history","Histórico"],["stats","Estatísticas"],["favorites","Favoritos"],
    ["errors","Caderno de erros"],["flash","Flashcards"],["settings","Configurações"],["topic","Bloco ou assunto"]
  ].map(([k,l])=>btn("reset-"+k,l,"","danger")).join("")}</div></section></div>`;
}
function helpPage() {
  const faq=[
    ["Como começar?","Cadastre questões no banco ou importe um arquivo estruturado. Ajuste a quantidade, as dificuldades e os filtros em Quizzes ou Simulados."],
    ["Como os dados são armazenados?","Seus dados ficam no armazenamento local deste navegador. A plataforma não envia respostas nem arquivos para um servidor. Exporte um backup antes de trocar de dispositivo ou limpar os dados de navegação."],
    ["Como funciona o modo avaliação?","A interface só exibe o gabarito após finalizar a tentativa. Em uma aplicação local, os gabaritos podem ser acessados nos arquivos ou nos dados armazenados no navegador."],
    ["Quais arquivos posso importar?","Questões em JSON ou CSV, materiais em JSON, TXT ou Markdown, cartões em JSON e backups em JSON. TXT e Markdown são exibidos como texto. Os modelos estão nos diálogos de importação."],
    ["Como os cartões são reagendados?","Repetir agenda o dia seguinte. Bom domínio começa com três dias e dobra o intervalo após cada avaliação, limitado a 365 dias. Domínio alto começa com sete dias e triplica o intervalo até o mesmo limite."],
    ["Como o cronômetro se comporta ao sair?","O tempo continua correndo enquanto a tentativa estiver ativa. Se desejar interromper a contagem, use Pausar quando essa opção estiver ativada."],
    ["Como são calculadas as notas?","A nota é a proporção de acertos sobre todas as questões, multiplicada por dez. A taxa de acertos usa apenas as respostas confirmadas. Questões em branco e tempo esgotado são estados distintos."],
    ["Como o conteúdo é validado?","O formulário verifica a estrutura. A auditoria de alternativas sinaliza possíveis pistas para revisão editorial. A correção acadêmica das questões e a qualidade dos distratores exigem conferência com as fontes."],
    ["Quais recursos usam IA?","A revisão inteligente usa regras documentadas. O cadastro e a importação de conteúdos funcionam localmente."]
  ];
  return heading("Central de ajuda","Consulte as regras de estudo, os formatos suportados e a privacidade dos dados.")+
  `<div class="stack">${faq.map(([q,a])=>`<details class="panel"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`;
}
function getImage(file) {
  if(!file?.size) return Promise.resolve("");
  assert(file.size<=400000 && ["image/png","image/jpeg","image/webp","image/gif"].includes(file.type),"Selecione uma imagem PNG, JPEG, WebP ou GIF de até 400 KB.");
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>validImage(reader.result)?resolve(reader.result):reject(new Error("Imagem inválida."));
    reader.onerror=()=>reject(new Error("Não foi possível ler a imagem."));
    reader.readAsDataURL(file);
  });
}
function setResetMessage(kind,label,count,act) {
  confirmAction("Reiniciar "+label+"?",`${count}. Questões, materiais e gabaritos serão preservados.`,()=>{
    act();save();closeAndRender("Reinicialização concluída.");
  },"Reiniciar");
}
function unsetAnswer(e) {
  Object.assign(e,{pick:null,struck:[],status:"open",ms:0,answered:null});
}
function reset(kind,value) {
  const a=state.active;
  const behaviors={
    settings:["configurações","A identidade visual e as preferências serão restauradas",()=>{const keepHash=state.settings.adminHash;state.settings={...clone(DEFAULTS),adminHash:keepHash};}],
    history:["histórico",`${state.attempts.filter(a=>!a.noHistory).length} tentativas sairão da lista de histórico`,()=>state.attempts.forEach(a=>a.noHistory=true)],
    stats:["estatísticas",`${state.attempts.filter(a=>!a.noStats).length+(a&&!a.noStats?1:0)} tentativas sairão das métricas`,()=>[...state.attempts,...(a?[a]:[])].forEach(a=>a.noStats=true)],
    favorites:["favoritos",`${state.favorites.length} favoritos serão removidos`,()=>state.favorites=[]],
    errors:["caderno de erros",`${otherRows("errors").length} registros sairão do caderno`,()=>state.errorSince=Date.now()],
    flash:["flashcards",`O agendamento de ${state.flashcards.length} cartões será reiniciado`,()=>state.flashcards.forEach(f=>Object.assign(f,{last:0,due:0,interval:0}))]
  };
  if(Object.hasOwn(behaviors,kind)) {
    setResetMessage(kind,...behaviors[kind]); return;
  }
  if(kind==="topic") {
    dialog("Reiniciar respostas de bloco ou assunto",`<form data-form="reset-topic" class="form-grid">
      ${picklist("Tipo","kind",[["subject","Assunto"],["block","Bloco"]],"subject")}
      ${field("Nome exato","value","",{required:true,list:"topic-values"})}${datalist("topic-values",unique([...values("subject"),...values("block")]))}
      <div class="wide toolbar dialog-actions">${btn("close","Cancelar")}${submit("Continuar")}</div></form>`);
    return;
  }
  if(kind==="current"||kind==="quiz") {
    assert(a,"Nenhuma tentativa em andamento.");
    const entries=kind==="current"?[current(a)]:a.items;
    setResetMessage(kind,kind==="current"?"questão atual":"quiz atual",`${entries.length} questões desta tentativa perderão respostas e marcações riscadas`,()=>{
      checkpoint(a);entries.forEach(unsetAnswer);
      if(kind==="quiz"){a.index=0;a.used=0;a.noStats=false;}
      if(a.running!==null) a.running=Date.now();
    });
    return;
  }
  const records=rows().filter(({q,e})=>(kind==="answers"||q[kind]===value) && (e.status!=="open"||e.pick||e.ms));
  setResetMessage(kind,kind==="answers"?"todas as respostas":value,`${records.length} registros de resolução serão reiniciados`,()=>{
    if(a) checkpoint(a);
    records.forEach(({e})=>unsetAnswer(e));
    if(a && a.running!==null) a.running=Date.now();
  });
}
