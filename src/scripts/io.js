"use strict";
const CSV_COLUMNS=["id","number","prompt","subject","subtopic","difficulty","discipline","block","origin","reference","basis","explanation","trap","bizu","correct",...LETTERS.flatMap(l=>["id","text","comment"].map(k=>l.toLowerCase()+"_"+k))];
const JSON_KINDS={question:["questions","questões",questionOf],material:["materials","materiais",materialOf],flash:["flashcards","flashcards",flashOf]};
function download(name,content,type="application/json") {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=d.createElement("a");
  a.href=url;a.download=name;d.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
const json=(data)=>JSON.stringify(data,null,2)+"\n";
const fileText=async(file)=>{
  assert(file && file.size,"Selecione um arquivo com conteúdo.");
  assert(file.size<=20_000_000,"O arquivo deve ter até 20 MB.");
  return (await file.text()).replace(/^\uFEFF/,"");
};
const jsonParse=text=>{
  try{return JSON.parse(text);}catch{throw new Error("O arquivo não contém JSON válido.");}
};
function csvWrite(records) {
  const escape=x=>`"${String(x??"").replace(/"/g,'""')}"`;
  const lines=records.map(q=>{
    const row={...q};
    q.options.forEach((a,i)=>Object.entries(a).forEach(([k,v])=>row[LETTERS[i].toLowerCase()+"_"+k]=v));
    return CSV_COLUMNS.map(k=>escape(row[k])).join(",");
  });
  return "\uFEFF"+[CSV_COLUMNS.join(","),...lines].join("\r\n")+"\r\n";
}
function csvRead(text) {
  const input=text.replace(/^\uFEFF/,"");
  const first=input.split(/\r?\n/)[0];
  const delimiter=first.includes(";")&&!first.includes(",")?";":",";
  const rows=[];
  let row=[], word="", quoted=false, ended=false;
  function cell() { row.push(word);word="";ended=false; }
  function line() { cell(); if(row.some(s=>clean(s))) rows.push(row);row=[]; }
  for(let i=0;i<input.length;i++) {
    const c=input[i];
    if(quoted) {
      if(c==='"' && input[i+1]==='"') {word+='"';i++;}
      else if(c==='"') {quoted=false;ended=true;}
      else word+=c;
    } else if(c===delimiter) cell();
    else if(c==="\r"||c==="\n") {if(c==="\r"&&input[i+1]==="\n") i++;line();}
    else {
      assert(!ended,"Texto após fechamento de aspas no CSV.");
      if(c==='"') {assert(!word,"Aspas inválidas no CSV.");quoted=true;}
      else word+=c;
    }
  }
  assert(!quoted,"Aspas sem fechamento no CSV.");
  if(row.length||word) line();
  const head=rows.shift()?.map(clean);
  const required=["id","number","prompt","subject","subtopic","difficulty","reference","basis","explanation","correct",...CSV_COLUMNS.slice(14)];
  assert(head && unique(head).length===head.length && required.every(k=>head.includes(k)) && head.every(k=>CSV_COLUMNS.includes(k)),"Cabeçalho CSV inválido. Confira o modelo.");
  return rows.map(row=>{
    if(row.length!==head.length) return {csvError:`Esperadas ${head.length} colunas e recebidas ${row.length}.`};
    const q=Object.fromEntries(head.map((k,i)=>[k,row[i]]));
    q.options=LETTERS.map(l=>Object.fromEntries(["id","text","comment"].map(k=>[k,q[l.toLowerCase()+"_"+k]])));
    return q;
  });
}
function template(kind,format) {
  if(format==="csv") return csvWrite([]);
  const q={id:"questao-001",number:1,prompt:"[Enunciado]",subject:"[Assunto]",subtopic:"[Subassunto]",difficulty:"Média",discipline:"",block:"",origin:"",
    reference:"[Referência]",basis:"[Fundamentação]",explanation:"[Resumo explicativo]",trap:"",bizu:"",correct:"alt-a",
    options:LETTERS.map(l=>({id:"alt-"+l.toLowerCase(),text:`[Texto ${l}]`,comment:`[Comentário ${l}]`}))};
  const m={id:"material-001",title:"[Título]",type:"Material",subject:"",block:"",discipline:"",reference:"",content:"[Conteúdo]"};
  const f={id:"cartao-001",front:"[Pergunta]",back:"[Resposta]",subject:""};
  return json({version:VERSION,[JSON_KINDS[kind][0]]:[{question:q,material:m,flash:f}[kind]]});
}
function importDialog(kind) {
  const [,label]=JSON_KINDS[kind];
  const formats={question:".json,.csv",material:".json,.txt,.md,.markdown",flash:".json"};
  dialog("Importar "+label,`<form data-form="import" ${val(kind)} class="stack">
  <p>${kind==="material"?"Importe JSON estruturado ou um texto TXT ou Markdown.":kind==="question"?"Importe questões em JSON ou CSV.":"Importe cartões em JSON."}
  Preencha os campos do modelo antes de importar.</p>
  <div class="toolbar">${btn("template","Modelo JSON","download","",`${val(kind)} ${encoded("kind","json")}`)}
  ${kind==="question"?btn("template","Modelo CSV","download","",`${val(kind)} ${encoded("kind","csv")}`):""}</div>
  <label class="field">Arquivo<input type="file" name="file" accept="${formats[kind]}" required></label>
  <div class="toolbar dialog-actions">${btn("close","Cancelar")}${submit("Validar arquivo")}</div></form>`);
}
async function importRecords(kind,file) {
  const [key,label,validator]=JSON_KINDS[kind];
  const text=await fileText(file);
  const filename=file.name.toLowerCase();
  if(kind==="material" && /\.(txt|md|markdown)$/.test(filename)) {
    materialForm({title:file.name.replace(/\.[^.]+$/,"")},text);
    return;
  }
  const isCSV=kind==="question"&&filename.endsWith(".csv");
  const parsed=isCSV?csvRead(text):jsonParse(text);
  if(!Array.isArray(parsed)) assert(object(parsed)&&(parsed.version===undefined||parsed.version===VERSION),"Versão ou estrutura de importação inválida.");
  const raw=Array.isArray(parsed)?parsed:parsed[key];
  assert(Array.isArray(raw),"A lista de registros está ausente no arquivo.");
  const accepted=[], rejected=[];
  const ids=new Set(state[key].map(r=>r.id));
  const numbers=new Set(state.questions.map(r=>r.number));
  const prompts=new Set(state.questions.map(r=>norm(r.prompt)));
  for(let i=0;i<raw.length;i++) {
    try {
      assert(!raw[i]?.csvError,raw[i]?.csvError);
      const record=validator(raw[i]);
      assert(!ids.has(record.id),"Identificador duplicado.");
      if(kind==="question") {
        assert(!numbers.has(record.number),"Número permanente duplicado.");
        assert(!prompts.has(norm(record.prompt)),"Enunciado duplicado.");
        assert(!/\[Enunciado\]|\[Texto [A-D]\]|\[Comentário [A-D]\]/i.test([record.prompt,...record.options.flatMap(a=>[a.text,a.comment])].join("\n")),"Preencha os campos do modelo.");
        numbers.add(record.number);prompts.add(norm(record.prompt));
      } else if(kind==="material") assert(record.content!=="[Conteúdo]","Preencha os campos do modelo.");
      else assert(record.front!=="[Pergunta]" && record.back!=="[Resposta]","Preencha os campos do modelo.");
      ids.add(record.id);accepted.push(record);
    } catch(error){rejected.push([i+1,error.message]);}
  }
  const el=dialog("Relatório de importação",`<div class="stack"><p><strong>${accepted.length} prontos para importar</strong> · ${rejected.length} rejeitados</p>
  ${rejected.length?table(["Registro","Motivo"],rejected.slice(0,100).map(([i,reason])=>[i,esc(reason)])):""}
  ${rejected.length>100?"<p>Primeiros 100 erros exibidos. Baixe o relatório para consultar todos.</p>":""}
  <div class="toolbar dialog-actions">${btn("download-report","Baixar relatório","download")}${btn("close","Fechar")}
  ${accepted.length?btn("commit-import",`Importar ${accepted.length} registros`,"upload","primary"):""}</div></div>`);
  qs('[data-action="download-report"]',el).onclick=()=>download("relatorio-importacao.json",json({arquivo:file.name,aceitos:accepted.map(r=>r.id),rejeitados:rejected.map(([registro,motivo])=>({registro,motivo}))}));
  const commit=qs('[data-action="commit-import"]',el);
  if(commit) commit.onclick=()=>run(()=>{
    state[key].push(...accepted);
    save();
    closeAndRender(`${accepted.length} registros de ${label} importados.`);
  });
}
function exportRecords(kind,format="json") {
  const [key]=JSON_KINDS[kind];
  if(format==="csv") download(key+".csv",csvWrite(state[key]),"text/csv;charset=utf-8");
  else download(key+".json",json({version:VERSION,[key]:state[key]}));
}
const BACKUP_PARTS={questions:"Banco de questões",materials:"Materiais",settings:"Configurações",progress:"Desempenho",all:"Backup completo"};
function packageBackup(part) {
  assert(Object.hasOwn(BACKUP_PARTS,part),"Tipo de backup inválido.");
  const parts={
    questions:{questions:state.questions},materials:{materials:state.materials},settings:{settings:state.settings},
    progress:Object.fromEntries(["attempts","active","revisions","favorites","marks","reviewed","errorSince"].map(k=>[k,state[k]])),
    all:state
  };
  download("estudio-backup-"+part+".json",json({type:"estudio-backup",version:VERSION,part,exportedAt:new Date().toISOString(),data:parts[part]}));
}
async function importBackup(file) {
  const raw=jsonParse(await fileText(file));
  assert(object(raw) && raw.type==="estudio-backup" && raw.version===VERSION && Object.hasOwn(BACKUP_PARTS,raw.part) && object(raw.data),"Formato ou versão de backup incompatível.");
  const keys={
    questions:["questions"],materials:["materials"],settings:["settings"],progress:["attempts","active","revisions","favorites","marks","reviewed","errorSince"]
  };
  const patch=raw.part==="all"?raw.data:Object.fromEntries(keys[raw.part].map(k=>[k,raw.data[k]]));
  const next=restoreState(clone(raw.part==="all"?patch:{...state,...patch}));
  confirmAction("Restaurar "+BACKUP_PARTS[raw.part]+"?",`O arquivo substituirá ${raw.part==="all"?"todos os dados da plataforma":BACKUP_PARTS[raw.part].toLowerCase()} neste navegador.`,()=>{
    const original=state;
    state=next;
    if(save(true)) closeAndRender("Backup restaurado.");
    else {state=original;showError(new Error("Falha ao gravar o backup. Os dados em memória foram preservados."));}
  },"Substituir dados");
}
function audit() {
  const questions=state.questions, n=questions.length;
  if(!n) {dialog("Auditoria de alternativas","<p>Cadastre questões para executar a auditoria estatística.</p>");return;}
  const words=(text)=>text.trim().split(/\s+/).length;
  const chars=(text)=>[...text].length;
  const details=(text)=>words(text)+(text.match(/[0-9;,:()]/g)??[]).length;
  const count=LETTERS.map(()=>0), runs=[];
  let previous=-1, run=0, correctWords=0, distractorWords=0, correctChars=0, distractorChars=0;
  const tests=[["Maior número de palavras",words,true],["Menor número de palavras",words,false],
    ["Maior número de caracteres",chars,true],["Menor número de caracteres",chars,false],["Maior detalhamento aproximado",details,true]];
  const results=tests.map(()=>0);
  const cues=[];
  const cueTypes=[
    ["Pontuação final exclusiva",text=>text.match(/[.!?]$/)?.[0]??""],
    ["Referência numérica exclusiva",text=>/\b(?:art(?:igo)?\.?|§|lei|súmula)\s*\d/i.test(text)],
    ["Expressão absoluta exclusiva",text=>/\b(?:sempre|nunca|jamais|somente|exclusivamente|todos|nenhum)\b/i.test(text)]
  ];
  for(const q of [...questions].sort((a,b)=>a.number-b.number)) {
    const index=q.options.findIndex(a=>a.id===q.correct);
    count[index]++;
    if(index!==previous) { if(run) runs.push(run);run=0;previous=index; }
    run++;
    q.options.forEach((a,i)=>{
      if(i===index){correctWords+=words(a.text);correctChars+=chars(a.text);}
      else {distractorWords+=words(a.text);distractorChars+=chars(a.text);}
    });
    for(const [i,[,metric,maximum]] of tests.entries()) {
      const scores=q.options.map(o=>metric(o.text));
      const best=(maximum?Math.max:Math.min)(...scores);
      if(scores[index]===best) results[i]+=1/scores.filter(v=>v===best).length;
    }
    for(const [label,predicate] of cueTypes) {
      const values=q.options.map(a=>predicate(a.text));
      if(values[index] && values.filter(v=>v===values[index]).length===1) cues.push([q.number,label]);
    }
    const overlap=q.options.map(a=>new Set(norm(a.text).split(/\W+/).filter(w=>w.length>4&&norm(q.prompt).includes(w))).size);
    if(overlap[index]>0 && overlap[index]>Math.max(...overlap.filter((_,i)=>i!==index))) cues.push([q.number,"Maior repetição de termos do enunciado"]);
  }
  runs.push(run);
  const rates=[...tests.map(([label],i)=>[label,(results[i]/n*100).toFixed(1)+"%"]),...LETTERS.map((l,i)=>["Sempre "+l,(count[i]/n*100).toFixed(1)+"%"])];
  dialog("Auditoria de alternativas",`<div class="stack"><p>${n} questões · ${n*4} alternativas · Referência aleatória de 25%.</p>
  ${table(["Estratégia","Acertos esperados"],rates)}
  ${table(["Média","Corretas","Distratores"],[["Palavras",(correctWords/n).toFixed(1),(distractorWords/(3*n)).toFixed(1)],["Caracteres",(correctChars/n).toFixed(1),(distractorChars/(3*n)).toFixed(1)]])}
  <p>Maior sequência no gabarito cadastrado: ${Math.max(...runs)}. Empates nos critérios de comprimento recebem crédito fracionado.</p>
  ${cues.length?`<details><summary>${cues.length} pistas candidatas</summary>${table(["Questão","Sinal"],cues.map(([num,message])=>[num,esc(message)]))}</details>`:""}
  <p class="note">São indícios para revisão editorial. A revisão humana deve avaliar gramática, formatação, plausibilidade e fidelidade às fontes. Variações pequenas podem ocorrer ao acaso.</p></div>`);
}
