"use strict";
const VERSION = 1;
const STORAGE_KEY = "estudio-de-estudos-v1";
const AUTH_SESSION_KEY = "estudio-de-estudos-auth-v1";
const AUTH_SALT = "estudio-auth-v1:";
const DEFAULT_ADMIN_HASH = "d3761895bac04238c40d36a283d23f2585d654e0719b2c55e610df4b03018a0e";
const SUPABASE_URL = "https://kcwkarwtqoaratqxhcpn.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Xe3vp6GNqiQ1AYYh-GAbYQ_C5i_XqQX";
const LEVELS = ["Fácil", "Média", "Difícil"];
const LETTERS = ["A", "B", "C", "D"];
const COUNTS = [10,20,30,40,50,60,90,100,120];
const MODES = [
  ["general","Quiz geral"],["subject","Por assunto"],["block","Por bloco"],["difficulty","Por dificuldade"],
  ["random","Quiz aleatório"],["custom","Personalizado"],["errors","Questões erradas"],["favorites","Favoritas"],
  ["unanswered","Não respondidas"],["priority","Revisão prioritária"],["smart","Quiz de reforço"],
  ["expired","Tempo esgotado"],["full","Simulado completo"]
];
const DEFAULTS = {
  name:"Estúdio de Estudos", student:"", institution:"", course:"", discipline:"", teacher:"", period:"",
  semester:"", exam:"", examDate:"", description:"", motto:"", logo:"", avatar:"", theme:"light",
  navy:"#111e35", gold:"#cfaa62", font:100, count:120, easy:20, medium:60, hard:20, blocks:4,
  timer:"question", seconds:192, total:14400, warning:30, expiry:"lock", pause:true, auto:false,
  priority:"", goals:"", collapsed:false, nav:{}, adminHash:""
};
