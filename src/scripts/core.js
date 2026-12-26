"use strict";
const blankState = () => ({
  settings:structuredClone(DEFAULTS), questions:[], materials:[], flashcards:[], catalog:{discipline:[],subject:[],block:[],reference:[],category:[]},
  favorites:[], marks:[], reviewed:{}, errorSince:0, attempts:[], revisions:{}, active:null
});
const id = () => globalThis.crypto?.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(36)).join("-");
const clean = value => String(value ?? "").trim();
const norm = value => clean(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR");
const pct = (n,d) => d ? Math.round(n/d*100) : 0;
const date = stamp => stamp ? new Date(stamp).toLocaleDateString("pt-BR") : "—";
const formatBytes = bytes => {
  if(!Number.isFinite(bytes)||bytes<=0) return "—";
  const units=["B","KB","MB","GB"];
  const index=Math.min(units.length-1,Math.floor(Math.log(bytes)/Math.log(1024)));
  return `${(bytes/Math.pow(1024,index)).toFixed(index?1:0)} ${units[index]}`;
};
const duration = ms => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const pair = n => String(n).padStart(2,"0");
  return seconds >= 3600 ? `${Math.floor(seconds/3600)}:${pair(Math.floor(seconds/60)%60)}:${pair(seconds%60)}` : `${pair(Math.floor(seconds/60))}:${pair(seconds%60)}`;
};
const clone = structuredClone;
const object = v => v !== null && typeof v === "object" && !Array.isArray(v);
const validId = v => typeof v === "string" && /^[A-Za-z0-9_-]{1,120}$/.test(v) && !["__proto__","prototype","constructor"].includes(v);
const validColor = v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const validImage = v => typeof v === "string" && (!v || (v.length <= 550000 && /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v)));
const unique = values => [...new Set(values)];
const assert = (ok,msg) => {if(!ok) throw new Error(msg);};
function settingsOf(value) {
  assert(object(value),"Configurações inválidas.");
  const s = {...clone(DEFAULTS),...Object.fromEntries(Object.keys(DEFAULTS).filter(k=>Object.hasOwn(value,k)).map(k=>[k,value[k]]))};
  for(const key of ["name","student","institution","course","discipline","teacher","period","semester","exam","examDate","description","motto","priority","goals"]) {
    assert(typeof s[key]==="string" && s[key].length<=5000,"Texto de configuração inválido.");
  }
  assert(clean(s.name) && validColor(s.navy) && validColor(s.gold) && validImage(s.logo) && validImage(s.avatar),"Identidade visual inválida.");
  assert(typeof s.adminHash==="string" && (!s.adminHash || /^[0-9a-f]{64}$/i.test(s.adminHash)),"Configuração de acesso inválida.");
  assert(["light","dark"].includes(s.theme) && ["none","question","total"].includes(s.timer) && ["warn","lock"].includes(s.expiry),"Tema ou cronômetro inválido.");
  for(const [k,min,max] of [["font",85,150],["count",1,100000],["blocks",1,10000],["seconds",1,86400],["total",1,604800],["warning",0,86400],["easy",0,100],["medium",0,100],["hard",0,100]]) {
    assert(Number.isInteger(s[k]) && s[k]>=min && s[k]<=max,`Valor inválido em ${k}.`);
  }
  assert(s.easy+s.medium+s.hard===100,"A distribuição de dificuldade deve somar 100%.");
  assert(["pause","auto","collapsed"].every(k=>typeof s[k]==="boolean") && object(s.nav),"Preferência inválida.");
  return s;
}
function questionOf(raw) {
  assert(object(raw),"A questão deve ser um objeto.");
  const fields = ["id","prompt","subject","subtopic","difficulty","discipline","block","origin","reference","basis","explanation","trap","bizu"];
  assert(fields.every(key=>raw[key]===undefined || typeof raw[key]==="string"),"Os campos de texto da questão devem conter texto.");
  const q = Object.fromEntries(fields.map(k=>[k,clean(raw[k])]));
  assert(validId(q.id),"Identificador de questão ausente ou inválido.");
  q.number = Number(raw.number);
  assert(Number.isSafeInteger(q.number) && q.number>0,"O número permanente deve ser inteiro positivo.");
  for(const [k,label] of [["prompt","enunciado"],["subject","assunto"],["subtopic","subassunto"],["reference","referência"],["basis","fundamentação"],["explanation","resumo explicativo"]]) {
    assert(q[k],`Preencha ${label}.`);
  }
  assert(LEVELS.includes(q.difficulty),"Dificuldade inválida.");
  assert(Array.isArray(raw.options) && raw.options.length===4,"São necessárias quatro alternativas.");
  q.options = raw.options.map(a=>{
    assert(object(a) && validId(a.id) && typeof a.text==="string" && typeof a.comment==="string" && clean(a.text) && clean(a.comment),"Cada alternativa precisa de ID, texto e comentário.");
    return {id:a.id,text:clean(a.text),comment:clean(a.comment)};
  });
  assert(unique(q.options.map(a=>a.id)).length===4 && unique(q.options.map(a=>norm(a.text))).length===4,"Alternativas ou identificadores duplicados.");
  assert(typeof raw.correct==="string","O gabarito deve conter o ID de uma alternativa.");
  q.correct = clean(raw.correct);
  assert(q.options.some(a=>a.id===q.correct),"Indique uma única alternativa correta pelo ID.");
  return q;
}
function materialOf(raw) {
  assert(object(raw) && validId(raw.id) && clean(raw.title) && (clean(raw.content) || clean(raw.file_name)),"Material exige ID, título e conteúdo ou arquivo.");
  const m = Object.fromEntries(["id","title","content","subject","block","discipline","category","description","reference","file_name","file_path","file_type","file_size","published_at","updated_at","status"].map(k=>[k,clean(raw[k])]));
  m.display_order=Number.isFinite(Number(raw.display_order))?Number(raw.display_order):0;
  m.type = clean(raw.type) || "Material";
  assert(MATERIAL_TYPES.includes(m.type),"Categoria de material inválida.");
  return m;
}
const MATERIAL_TYPES = ["Material","Resumo","Conceitos","Características","Classificações","Requisitos","Regras","Exceções","Prazos","Exemplos","Fundamentações","Quadros comparativos","Palavras-chave","Pegadinhas","BIZUS","Revisão rápida"];
function flashOf(raw) {
  assert(object(raw) && validId(raw.id) && clean(raw.front) && clean(raw.back),"Cartão exige ID, frente e verso.");
  const f = Object.fromEntries(["id","front","back","subject"].map(k=>[k,clean(raw[k])]));
  for(const k of ["last","due","interval"]) {
    f[k] = Number(raw[k] ?? 0);
    assert(Number.isFinite(f[k]) && f[k]>=0,"Data ou intervalo do cartão inválido.");
  }
  return f;
}
function collection(raw, validator, uniqueness=[]) {
  assert(Array.isArray(raw),"O arquivo deve conter uma lista.");
  const data = raw.map(validator);
  for(const key of ["id",...uniqueness]) assert(unique(data.map(record=>record[key])).length===data.length,`Valor duplicado em ${key}.`);
  return data;
}
function restoreState(raw) {
  assert(object(raw),"Dados inválidos.");
  const s = blankState();
  s.settings = settingsOf(raw.settings);
  s.questions = collection(raw.questions,questionOf,["number"]);
  s.materials = collection(raw.materials,materialOf);
  s.flashcards = collection(raw.flashcards,flashOf);
  assert(object(raw.catalog) && object(raw.revisions),"Catálogo ou versões de questões inválidos.");
  for(const k of Object.keys(s.catalog)) {
    const items=raw.catalog[k];
    assert(items===undefined || (Array.isArray(items)&&items.every(x=>typeof x==="string"&&clean(x))),"Lista de catálogo inválida.");
    s.catalog[k]=unique(Array.isArray(items)?items:[]);
  }
  for(const [k,q] of Object.entries(raw.revisions)) {
    assert(validId(k),"ID de versão inválido.");
    s.revisions[k]=questionOf(q);
  }
  for(const k of ["marks","favorites"]) {
    assert(Array.isArray(raw[k]) && raw[k].every(validId),"Lista de marcadores inválida.");
    s[k]=unique(raw[k]);
  }
  assert(object(raw.reviewed) && Object.entries(raw.reviewed).every(([k,v])=>validId(k) && Number.isFinite(v) && v>=0),"Registros de revisão inválidos.");
  s.reviewed=raw.reviewed;
  assert(Number.isFinite(raw.errorSince) && raw.errorSince>=0,"Data do caderno inválida.");
  s.errorSince=raw.errorSince;
  const timestamp = n => typeof n==="number" && Number.isFinite(n) && n>=0 && n<8.64e15;
  function verifyAttempt(a,isActive) {
    assert(object(a) && validId(a.id) && typeof a.title==="string" && MODES.some(([m])=>m===a.mode),"Tentativa inválida.");
    assert(timestamp(a.started) && timestamp(a.used) && (isActive ? a.ended===null : timestamp(a.ended)), "Datas da tentativa inválidas.");
    assert((a.running===null || timestamp(a.running)) && typeof a.assessment==="boolean" && typeof a.simulation==="boolean","Estado da tentativa inválido.");
    a.config=settingsOf(a.config);
    assert(Array.isArray(a.items) && a.items.length && Number.isInteger(a.index) && a.index>=0 && a.index<a.items.length,"Mapa da tentativa inválido.");
    const seen=new Set();
    for(const e of a.items) {
      assert(object(e) && validId(e.rev) && Object.hasOwn(s.revisions,e.rev),"Questão da tentativa ausente.");
      const q=s.revisions[e.rev], options=q.options.map(o=>o.id);
      assert(!seen.has(q.id),"Questão repetida na tentativa.");
      seen.add(q.id);
      assert(Array.isArray(e.order) && e.order.length===4 && unique(e.order).length===4 && e.order.every(v=>options.includes(v)),"Ordem de alternativas inválida.");
      assert(["open","answered","expired"].includes(e.status) && (e.pick===null || options.includes(e.pick)) &&
        (e.status!=="answered" || (options.includes(e.pick) && timestamp(e.answered))) &&
        Array.isArray(e.struck) && e.struck.every(v=>options.includes(v)) && timestamp(e.ms),"Resposta da tentativa inválida.");
    }
    return a;
  }
  assert(Array.isArray(raw.attempts),"Histórico inválido.");
  s.attempts=raw.attempts.map(a=>verifyAttempt(a,false));
  s.active=raw.active===null ? null : verifyAttempt(raw.active,true);
  assert(unique([...s.attempts,...(s.active?[s.active]:[])].map(a=>a.id)).length===s.attempts.length+(s.active?1:0),"Tentativa duplicada.");
  return s;
}
const KEY = STORAGE_KEY;
let state=blankState(), storageError="";
let pendingAdminAction=null;
async function hashAdminPassword(password) {
  assert(globalThis.crypto?.subtle,"Seu navegador não suporta criptografia local (SHA-256) neste endereço. Use http://127.0.0.1, localhost ou HTTPS.");
  const bytes=new TextEncoder().encode(AUTH_SALT+String(password??""));
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}
function isAdmin() {
  try {
    if(typeof cloudConfigured==="function" && cloudConfigured() && typeof cloudIsAdmin==="function") {
      if(cloudIsAdmin()) return true;
    }
    return sessionStorage.getItem(AUTH_SESSION_KEY)==="1" || localStorage.getItem(AUTH_SESSION_KEY)==="1";
  } catch {
    return false;
  }
}
function setAdminSession(active,remember=false) {
  try {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(AUTH_SESSION_KEY);
    if(active) (remember?localStorage:sessionStorage).setItem(AUTH_SESSION_KEY,"1");
  } catch {}
}
async function verifyAdminPassword(password) {
  const expected=(state.settings.adminHash||DEFAULT_ADMIN_HASH).toLowerCase();
  const actual=await hashAdminPassword(password);
  return actual===expected;
}
function requireAdmin(task) {
  if(isAdmin()) return task();
  pendingAdminAction=task;
  openLoginDialog();
}
try {
  const saved=localStorage.getItem(KEY);
  if(saved) {
    const data=JSON.parse(saved);
    assert(data.version===VERSION,"Versão local incompatível.");
    state=restoreState(data.data);
  }
} catch(error) {
  storageError="Os dados locais não puderam ser carregados. O registro anterior será preservado até que você confirme sua substituição.";
}
let protectStorage=Boolean(storageError);
let storedValue;
try { storedValue=localStorage.getItem(KEY); } catch {}
function save(force=false) {
  if(protectStorage && !force) return false;
  try {
    if(!force && localStorage.getItem(KEY)!==storedValue) {
      protectStorage=true;
      storageError="Outra aba alterou os dados. Recarregue para receber as alterações ou exporte um backup desta sessão.";
      showStorage();
      return false;
    }
    const next=JSON.stringify({version:VERSION,data:state});
    localStorage.setItem(KEY,next);
    storedValue=next;
    protectStorage=false;
    storageError="";
    showStorage();
    return true;
  } catch {
    storageError="Não foi possível salvar. Exporte um backup nesta sessão antes de fechar a página.";
    showStorage();
    return false;
  }
}
function showStorage() {
  const el=document.querySelector("#storage-warning");
  if(!el) return;
  el.textContent=storageError;
  el.hidden=!storageError;
}
function shuffle(items) {
  const output=[...items];
  for(let i=output.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [output[i],output[j]]=[output[j],output[i]];
  }
  return output;
}
const revOf = entry => state.revisions[entry.rev];
const current = attempt => attempt.items[attempt.index];
const modeName = mode => MODES.find(([key])=>key===mode)?.[1] ?? mode;
function allocation(count,weights) {
  const exact=weights.map(w=>count*w/100);
  const counts=exact.map(Math.floor);
  const residual=exact.map((v,i)=>[v-counts[i],i]).sort((a,b)=>b[0]-a[0]);
  const remaining=count-counts.reduce((a,b)=>a+b,0);
  for(let i=0;i<remaining;i++) counts[residual[i][1]]++;
  return counts;
}
function rows(includeActive=true) {
  const attempts=[...state.attempts,...(includeActive && state.active?[state.active]:[])];
  return attempts.flatMap(a=>a.items.map(e=>({a,e,q:revOf(e)})));
}
function otherRows(kind) {
  return rows().filter(({a,e,q})=>(a.ended || !a.assessment) && (kind==="errors" ? e.status==="answered" && e.pick!==q.correct && e.answered>state.errorSince : e.status==="expired"));
}
function priorityScores() {
  const result=new Map();
  const history=new Map(), topics=new Map();
  for(const {a,e,q} of rows()) {
    if(a.assessment && !a.ended) continue;
    const entry=history.get(q.id) ?? {wrong:0,expired:0,answered:0};
    const topic=topics.get(q.subject) ?? {answers:0,correct:0};
    if(e.status==="answered") {
      entry.answered++;
      topic.answers++;
      if(e.pick===q.correct) topic.correct++;
      else if(e.answered>state.errorSince) entry.wrong++;
    }
    if(e.status==="expired") entry.expired++;
    history.set(q.id,entry);
    topics.set(q.subject,topic);
  }
  const prioritized=state.settings.priority.split(/[,\n]/).map(norm).filter(Boolean);
  for(const q of state.questions) {
    const h=history.get(q.id) ?? {wrong:0,expired:0,answered:0};
    const topic=topics.get(q.subject);
    const reviewed=state.reviewed[q.id];
    const age=reviewed ? Math.min(9,Math.floor(Math.max(0,Date.now()-reviewed)/604800000)) : 9;
    result.set(q.id,h.wrong*8+h.expired*5+(h.answered?0:4)+(state.marks.includes(q.id)?10:0)+
      (prioritized.includes(norm(q.subject))?6:0)+(topic?.answers?Math.round(8*(1-topic.correct/topic.answers)):0)+age);
  }
  return result;
}
function bankFor(filters) {
  const {mode,subject,block,discipline,difficulty}=filters;
  const candidates = state.questions.filter(q=>(!subject || q.subject===subject) && (!block || q.block===block) &&
    (!discipline || q.discipline===discipline) && (!difficulty || q.difficulty===difficulty));
  if(mode==="favorites") return candidates.filter(q=>state.favorites.includes(q.id));
  if(mode==="errors" || mode==="expired") {
    const ids=new Set(otherRows(mode).map(r=>r.q.id));
    return candidates.filter(q=>ids.has(q.id));
  }
  if(mode==="unanswered") {
    const ids=new Set(rows().filter(r=>r.e.status==="answered").map(r=>r.q.id));
    return candidates.filter(q=>!ids.has(q.id));
  }
  const scores=priorityScores();
  if(mode==="priority" || mode==="smart") return shuffle(candidates).sort((a,b)=>scores.get(b.id)-scores.get(a.id));
  return candidates;
}
function pruneRevisions() {
  const used=new Set(rows().map(r=>r.e.rev));
  for(const k of Object.keys(state.revisions)) if(!used.has(k)) delete state.revisions[k];
}
function createAttempt(questions, options) {
  assert(questions.length && new Set(questions.map(q=>q.id)).size===questions.length,"A tentativa exige questões únicas.");
  const now=Date.now();
  const qOrder=shuffle(questions);
  const balanced=questions.length===120 ? shuffle(Array.from({length:120},(_,i)=>Math.floor(i/30))) : null;
  const known=new Map(Object.entries(state.revisions).map(([key,q])=>[JSON.stringify(q),key]));
  const items=qOrder.map((q,i)=>{
    const signature=JSON.stringify(q);
    const rev=known.get(signature) ?? id();
    state.revisions[rev]??=clone(q);
    const order=shuffle(q.options.map(o=>o.id));
    if(balanced) {
      const offset=order.indexOf(q.correct), position=balanced[i];
      [order[offset],order[position]]=[order[position],order[offset]];
    }
    return {rev,order,pick:null,struck:[],status:"open",ms:0,answered:null};
  });
  state.active={
    id:id(), started:now, ended:null, used:0, running:now, index:0, items, config:clone(state.settings),
    title:options.title, mode:options.mode, assessment:options.assessment, simulation:options.simulation
  };
  save();
  return state.active;
}
function elapsed(a,now=Date.now()) {
  return a.running===null ? 0 : Math.max(0,now-a.running);
}
function questionElapsed(a,e,now=Date.now()) {
  return e.ms+(e===current(a) && e.status==="open" ? elapsed(a,now) : 0);
}
function checkpoint(a,now=Date.now()) {
  const delta=elapsed(a,now);
  const e=current(a);
  a.used+=delta;
  if(e.status==="open") e.ms+=delta;
  if(a.running!==null) a.running=now;
}
function remaining(a,now=Date.now()) {
  if(a.config.timer==="none") return null;
  if(a.config.timer==="total") return a.config.total*1000-a.used-elapsed(a,now);
  return a.config.seconds*1000-questionElapsed(a,current(a),now);
}
function finishAttempt(a) {
  checkpoint(a);
  a.running=null;
  a.ended=Date.now();
  state.attempts.push(a);
  state.active=null;
  save();
}
function processExpiry(a,now=Date.now()) {
  if(a.running===null || a.config.expiry!=="lock" || a.config.timer==="none" || remaining(a,now)>0) return "";
  if(a.config.timer==="question" && current(a).status==="open") {
    const limit=a.config.seconds*1000-current(a).ms;
    const deadline=Math.max(a.running,a.running+limit);
    checkpoint(a,Math.min(deadline,now));
    current(a).status="expired";
    current(a).pick=null;
    save();
    return "question";
  }
  if(a.config.timer==="total") {
    const deadline=a.running+Math.max(0,a.config.total*1000-a.used);
    checkpoint(a,Math.min(deadline,now));
    a.running=null;
    for(const e of a.items) if(e.status==="open") { e.status="expired"; e.pick=null; }
    finishAttempt(a);
    return "total";
  }
  return "";
}
function tally(items) {
  let correct=0, wrong=0, expired=0, ms=0;
  for(const e of items) {
    ms+=e.ms;
    if(e.status==="expired") expired++;
    if(e.status==="answered") {
      if(e.pick===revOf(e).correct) correct++;
      else wrong++;
    }
  }
  const answered=correct+wrong;
  return {correct,wrong,expired,ms,answered,total:items.length,blank:items.length-answered-expired,
    accuracy:pct(correct,answered), rate:pct(correct,items.length), complete:pct(answered,items.length),
    grade:items.length?(correct/items.length*10).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}):"0,0"};
}
function stats(filter=()=>true) {
  const relevant=rows().filter(r=>!r.a.noStats && (r.a.ended || !r.a.assessment) && filter(r));
  const items=relevant.map(r=>r.e);
  const t=tally(items);
  const ids=new Set(relevant.filter(r=>r.e.status==="answered").map(r=>r.q.id));
  const bankAnswered=state.questions.filter(q=>ids.has(q.id)).length;
  const attempts=unique(relevant.map(r=>r.a)).filter(a=>a.ended);
  return {...t,bankAnswered,attempts,simulations:attempts.filter(a=>a.simulation).length,
    time:attempts.reduce((sum,a)=>sum+a.used,0)+(state.active && !state.active.noStats && relevant.some(r=>r.a===state.active)?(state.active.used+elapsed(state.active)):0)};
}
