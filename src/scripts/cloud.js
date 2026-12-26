"use strict";

const CLOUD_SESSION_KEY = "estudio-supabase-session-v1";
const CLOUD_PROFILE_KEY = "estudio-supabase-profile-v1";
const CLOUD_BUCKET = "materiais";
const CLOUD_MAX_FILE_SIZE = 100 * 1024 * 1024;
const CLOUD_ALLOWED_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg",
  "image/png",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/zip",
  "application/vnd.rar",
  "text/plain",
  "text/markdown"
]);
const CLOUD_ALLOWED_EXTENSIONS = /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|jpg|jpeg|png|gif|webp|mp4|webm|mov|avi|txt|md|zip|rar)$/i;

function cloudConfigured() {
  return /^https:\/\/.+\.supabase\.co\/?$/.test(SUPABASE_URL) && /^sb_(publishable|secret)_/.test(SUPABASE_ANON_KEY);
}

function cloudHeaders(session, json=true) {
  const headers = { apikey: SUPABASE_ANON_KEY };
  if(session?.access_token) headers.Authorization = "Bearer "+session.access_token;
  if(json) headers["Content-Type"] = "application/json";
  return headers;
}

async function cloudRequest(path, options={}) {
  const response = await fetch(SUPABASE_URL+path, options);
  const text = await response.text();
  let data = null;
  if(text) {
    try { data=JSON.parse(text); } catch { data=text; }
  }
  if(!response.ok) {
    const message=typeof data==="object" ? (data.message||data.msg||data.error_description||data.error) : data;
    throw new Error(message||"Erro de comunicacao com o Supabase.");
  }
  return data;
}

let cloudSession=null;
let cloudProfile=null;
let cloudProfiles=[];
try {
  cloudSession=JSON.parse(localStorage.getItem(CLOUD_SESSION_KEY)||"null");
  cloudProfile=JSON.parse(localStorage.getItem(CLOUD_PROFILE_KEY)||"null");
} catch {}

function cloudIsAdmin() {
  return cloudProfile?.role==="admin" || cloudProfile?.role==="publisher";
}

async function cloudSignIn(email,password) {
  assert(cloudConfigured(),"Configure SUPABASE_URL e SUPABASE_ANON_KEY antes de entrar.");
  const data=await cloudRequest("/auth/v1/token?grant_type=password",{
    method:"POST",
    headers:cloudHeaders(null),
    body:JSON.stringify({email,password})
  });
  cloudSession=data;
  localStorage.setItem(CLOUD_SESSION_KEY,JSON.stringify(data));
  await cloudLoadProfile();
  if(!cloudProfile) throw new Error("A conta entrou no Supabase, mas não possui perfil cadastrado.");
  if(cloudIsAdmin()) setAdminSession(true,true);
  else setAdminSession(false);
  return cloudProfile;
}

async function cloudLoadProfile() {
  if(!cloudSession?.access_token) return null;
  cloudProfile=await cloudRequest("/rest/v1/profiles?id=eq."+encodeURIComponent(cloudSession.user.id)+"&select=id,name,role",{
    headers:cloudHeaders(cloudSession)
  });
  cloudProfile=Array.isArray(cloudProfile)?cloudProfile[0]||null:cloudProfile;
  if(cloudProfile) localStorage.setItem(CLOUD_PROFILE_KEY,JSON.stringify(cloudProfile));
  else localStorage.removeItem(CLOUD_PROFILE_KEY);
  return cloudProfile;
}

function cloudSignOut() {
  cloudSession=null;
  cloudProfile=null;
  localStorage.removeItem(CLOUD_SESSION_KEY);
  localStorage.removeItem(CLOUD_PROFILE_KEY);
  setAdminSession(false);
}

async function cloudEnsureSession() {
  if(!cloudConfigured() || !cloudSession?.access_token) return false;
  const expiresAt=Number(cloudSession.expires_at||0);
  if(expiresAt && expiresAt*1000 > Date.now()+60000) return true;
  if(!cloudSession.refresh_token) {
    cloudSignOut();
    return false;
  }
  try {
    const data=await cloudRequest("/auth/v1/token?grant_type=refresh_token",{
      method:"POST",
      headers:cloudHeaders(null),
      body:JSON.stringify({refresh_token:cloudSession.refresh_token})
    });
    cloudSession=data;
    localStorage.setItem(CLOUD_SESSION_KEY,JSON.stringify(data));
    return true;
  } catch {
    cloudSignOut();
    return false;
  }
}

async function cloudSyncMaterials() {
  if(!await cloudEnsureSession()) return;
  const rows=await cloudRequest("/rest/v1/materiais?select=*&order=display_order.asc,published_at.desc",{
    headers:cloudHeaders(cloudSession)
  });
  state.materials=(rows||[]).map(row=>materialOf({
    id:row.id,
    title:row.title,
    content:row.content||"",
    subject:row.subject||"",
    block:row.block||"",
    discipline:row.discipline||"",
    reference:row.reference||"",
    type:row.type||"Material",
    file_name:row.file_name||"",
    file_path:row.file_path||"",
    file_type:row.file_type||"",
    file_size:String(row.file_size||0),
    published_at:row.published_at||"",
    updated_at:row.updated_at||"",
    category:row.category||"",
    description:row.description||"",
    display_order:row.display_order,
    status:row.status||"published"
  }));
  save(true);
  if(typeof render==="function") render();
}

function cloudValidateFile(file) {
  assert(file,"Selecione um arquivo.");
  assert(file.size>0,"O arquivo esta vazio.");
  assert(file.size<=CLOUD_MAX_FILE_SIZE,"O arquivo excede o limite de 100 MB.");
  assert(CLOUD_ALLOWED_EXTENSIONS.test(file.name||""),"Formato de arquivo nao permitido.");
  if(file.type && !CLOUD_ALLOWED_TYPES.has(file.type)) throw new Error("Tipo de arquivo nao permitido.");
}

async function cloudUploadMaterial(id,file) {
  if(!file) return null;
  cloudValidateFile(file);
  assert(cloudConfigured() && cloudSession?.access_token,"Faca login com uma conta autorizada.");
  const safeName=file.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9_.-]/g,"-");
  const path=cloudSession.user.id+"/"+id+"/"+safeName;
  await cloudRequest("/storage/v1/object/"+CLOUD_BUCKET+"/"+path,{
    method:"POST",
    headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+cloudSession.access_token,"Content-Type":file.type||"application/octet-stream","x-upsert":"false"},
    body:file
  });
  return {file_name:file.name,file_path:path,file_type:file.type||"application/octet-stream",file_size:file.size};
}

async function saveMaterialFromForm(obj,form) {
  const id=form.dataset.value;
  const existing=state.materials.find(m=>m.id===id);
  assert(cloudConfigured(),"A integracao com o Supabase nao esta configurada.");
  assert(await cloudEnsureSession(),"Entre novamente com uma conta autorizada.");
  assert(cloudIsAdmin(),"Sua conta nao possui permissao para publicar materiais.");
  const file=form.querySelector('input[type="file"]')?.files?.[0];
  if(file&&existing?.file_path) {
    assert(window.confirm("Substituir o arquivo publicado anteriormente? O arquivo anterior sera removido apos a confirmacao."),"Substituicao cancelada.");
  }
  const uploaded=await cloudUploadMaterial(id,file);
  const record=materialOf({...obj,id,...(uploaded||{
    file_name:existing?.file_name||"",
    file_path:existing?.file_path||"",
    file_type:existing?.file_type||"",
    file_size:existing?.file_size||"",
    published_at:existing?.published_at||""
  })});
  const row={
    id:record.id,title:record.title,content:record.content,type:record.type,
    discipline:record.discipline,subject:record.subject,block:record.block,reference:record.reference,
    category:record.category,description:record.description,display_order:record.display_order,
    status:record.status||"published",
    file_name:record.file_name,file_path:record.file_path,file_type:record.file_type,
    file_size:Number(record.file_size||0),published_at:record.published_at||new Date().toISOString(),
    created_by:cloudSession.user.id
  };
  await cloudRequest("/rest/v1/materiais",{
    method:"POST",
    headers:{...cloudHeaders(cloudSession),"Prefer":"resolution=merge-duplicates,return=minimal"},
    body:JSON.stringify(row)
  });
  if(uploaded&&existing?.file_path&&existing.file_path!==uploaded.file_path) {
    await cloudRequest("/storage/v1/object/"+CLOUD_BUCKET+"/"+encodeURI(existing.file_path),{
      method:"DELETE",
      headers:cloudHeaders(cloudSession,false)
    }).catch(()=>{});
  }
  await cloudSyncMaterials();
  closeAndRender("Material publicado para todos os usuarios autorizados.");
}

async function cloudOpenMaterial(m) {
  if(!m.file_path) return false;
  assert(await cloudEnsureSession(),"Entre com uma conta autorizada para visualizar o arquivo.");
  const objectPath=m.file_path.split("/").map(segment=>encodeURIComponent(segment)).join("/");
  const response=await fetch(SUPABASE_URL+"/storage/v1/object/authenticated/"+CLOUD_BUCKET+"/"+objectPath,{
    headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+cloudSession.access_token}
  });
  if(!response.ok) throw new Error(await cloudStorageError(response));
  const blob=await response.blob();
  const url=URL.createObjectURL(blob);
  const opened=window.open(url,"_blank","noopener");
  if(!opened) window.location.href=url;
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  return true;
}

async function cloudDownloadMaterial(m) {
  if(!m.file_path) return false;
  assert(await cloudEnsureSession(),"Entre com uma conta autorizada para baixar o arquivo.");
  const objectPath=m.file_path.split("/").map(segment=>encodeURIComponent(segment)).join("/");
  const response=await fetch(SUPABASE_URL+"/storage/v1/object/authenticated/"+CLOUD_BUCKET+"/"+objectPath,{
    headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+cloudSession.access_token}
  });
  if(!response.ok) throw new Error(await cloudStorageError(response));
  const blob=await response.blob();
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;
  link.download=m.file_name||"material";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  return true;
}

async function cloudStorageError(response) {
  try {
    const data=await response.json();
    return data.message||data.error||"Nao foi possivel acessar o arquivo no Storage.";
  } catch {
    return "Nao foi possivel acessar o arquivo no Storage.";
  }
}

async function cloudCheckBucket() {
  try {
    await cloudRequest("/storage/v1/bucket/"+CLOUD_BUCKET,{
      headers:cloudHeaders(cloudSession)
    });
  } catch(error) {
    throw new Error("O armazenamento 'materiais' ainda nao existe no Supabase Storage. Crie o bucket privado 'materiais' no painel do Supabase.");
  }
}

async function cloudLoadProfiles() {
  if(!await cloudEnsureSession() || !cloudIsAdmin()) return [];
  cloudProfiles=await cloudRequest("/rest/v1/profiles?select=id,name,role,created_at&order=created_at.asc",{
    headers:cloudHeaders(cloudSession)
  });
  return cloudProfiles;
}

async function cloudSetProfileRole(id,role) {
  assert(cloudIsAdmin(),"Somente o administrador pode alterar perfis.");
  assert(["member","publisher","admin"].includes(role),"Perfil invalido.");
  await cloudRequest("/rest/v1/profiles?id=eq."+encodeURIComponent(id),{
    method:"PATCH",
    headers:{...cloudHeaders(cloudSession),"Prefer":"return=minimal"},
    body:JSON.stringify({role})
  });
  await cloudLoadProfiles();
}

async function cloudDeleteMaterial(m) {
  assert(await cloudEnsureSession(),"Entre novamente com uma conta autorizada.");
  if(m.file_path) {
    await cloudRequest("/storage/v1/object/"+CLOUD_BUCKET+"/"+encodeURI(m.file_path),{
      method:"DELETE",
      headers:cloudHeaders(cloudSession,false)
    });
  }
  await cloudRequest("/rest/v1/materiais?id=eq."+encodeURIComponent(m.id),{
    method:"DELETE",
    headers:cloudHeaders(cloudSession,false)
  });
  await cloudSyncMaterials();
}
