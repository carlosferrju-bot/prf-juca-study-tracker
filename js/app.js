(()=>{"use strict";
let D=window.PRF_EDITAL;
const KEY="prfJucaStudyV5",TKEY=KEY+":timer";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const richHTML=v=>{
  const raw=String(v??"");
  const ta=document.createElement("textarea");ta.innerHTML=raw;
  const tpl=document.createElement("template");tpl.innerHTML=ta.value;
  tpl.content.querySelectorAll("script,style,iframe,object,embed,form,link,meta").forEach(n=>n.remove());
  tpl.content.querySelectorAll("*").forEach(n=>{[...n.attributes].forEach(a=>{if(/^on/i.test(a.name)||((a.name==="href"||a.name==="src")&&/^javascript:/i.test(a.value)))n.removeAttribute(a.name)})});
  return tpl.innerHTML||esc(raw).split(String.fromCharCode(10)).join("<br>");
};
const uid=()=>crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const today=()=>new Date().toISOString().slice(0,10);
const moneyTime=m=>{m=Math.max(0,Number(m)||0);return Math.floor(m/60)+"h "+String(Math.round(m%60)).padStart(2,"0")+"min"};
const secTime=s=>{s=Math.max(0,Math.floor(Number(s)||0));return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(n=>String(n).padStart(2,"0")).join(":")};
const dateBR=d=>d?new Date(d+"T12:00:00").toLocaleDateString("pt-BR"):"—";
const pct=(a,b)=>b?Math.min(100,Math.round(a/b*100)):0;
const sub=id=>D.subjects.find(s=>s.id===id);
const defaults={examDate:"",dailyGoal:120,weeklyGoal:1200,monthlyGoal:4800};
let db=loadDB();
function activateContest(id,save=true){
  const catalog={...(window.PRF_EDITAIS||{prf:window.PRF_EDITAL}),...(window.PRF_CUSTOM_EDITAIS||{})};
  const key=catalog[id]?id:"prf";
  if(!db.contestTopics) db.contestTopics={};
  if(db.settings?.contestId && db.settings.contestId!==key) db.contestTopics[db.settings.contestId]=db.topics||{};
  D=catalog[key]||window.PRF_EDITAL;
  db.settings=db.settings||{...defaults};
  db.settings.contestId=key;
  db.topics=db.contestTopics[key]||db.topics||{};
  if(save) saveDB();
}
activateContest(db.settings?.contestId||"prf",false);
let view="dashboard",editing=null,modal=null,timer=loadTimer(),timerTick=null,flashIndex=0,flashFlipped=false,flashFilter="all",flashFontScale=1;
function loadDB(){try{const x=JSON.parse(localStorage.getItem(KEY)||"null");if(x?.settings&&Array.isArray(x.records)){x.topics=x.topics||{};x.flashcards=Array.isArray(x.flashcards)?x.flashcards:[];x.questionRecords=Array.isArray(x.questionRecords)?x.questionRecords:[];x.contestTopics=x.contestTopics||{};return x}}catch(e){}return{settings:{...defaults,contestId:"prf"},records:[],questionRecords:[],topics:{},contestTopics:{},flashcards:[]}}
function saveDB(){
  try{
    localStorage.setItem(KEY,JSON.stringify(db));
    if(window.PRFCLOUD?.profile?.id) localStorage.setItem(KEY+":ownerUserId",window.PRFCLOUD.profile.id);
  }catch(e){
    console.error("JUCA MENTOR: falha ao salvar localmente",e);
    throw new Error("Não foi possível salvar o registro neste navegador.");
  }
  try{
    if(window.PRFCLOUD?.scheduleSave){
      const result=window.PRFCLOUD.scheduleSave(db);
      if(result&&typeof result.catch==="function") result.catch(e=>console.warn("JUCA MENTOR: sincronização em nuvem falhou; registro mantido localmente.",e));
    }
  }catch(e){
    console.warn("JUCA MENTOR: sincronização em nuvem falhou; registro mantido localmente.",e);
  }
}
function loadTimer(){try{const x=JSON.parse(localStorage.getItem(TKEY))||{};return{running:false,paused:false,subject:D.subjects[0]?.id||"",startedAt:0,elapsed:0,mode:"stopwatch",countdownMinutes:25,remaining:0,duration:0,minimized:false,intervalEnabled:false,intervalMinutes:25,intervalLastMark:0,alarmStartedAt:0,alarmLastMark:0,syncAt:0,...x}}catch(e){return{running:false,paused:false,subject:D.subjects[0]?.id||"",startedAt:0,elapsed:0,mode:"stopwatch",countdownMinutes:25,remaining:0,duration:0,minimized:false,intervalEnabled:false,intervalMinutes:25,intervalLastMark:0,alarmStartedAt:0,alarmLastMark:0,syncAt:0}}}
function saveTimer(cloud=true){const x={...timer,syncAt:Date.now()};delete x.interval;timer=x;localStorage.setItem(TKEY,JSON.stringify(x));db.timer=x;if(cloud){try{window.PRFCLOUD?.scheduleSave?.(db)}catch(e){console.warn("JUCA MENTOR: sincronização do cronômetro falhou.",e)}}}
function adoptRemoteTimer(remoteTimer,remoteUpdatedAt){
  if(!remoteTimer||typeof remoteTimer!=="object")return false;
  const remoteAt=Number(remoteTimer.syncAt)||0;
  const localAt=Number(timer.syncAt)||0;
  const serverAt=Date.parse(remoteUpdatedAt||"")||0;
  const seenAt=Number(timer.remoteServerAt)||0;
  if(serverAt<=seenAt&&remoteAt<=localAt)return false;
  if(serverAt<=seenAt&&remoteAt<localAt)return false;
  timer={...timer,...remoteTimer,remoteServerAt:Math.max(serverAt,seenAt)};
  localStorage.setItem(TKEY,JSON.stringify(timer));
  return true;
}
let timerCloudPoll=null;
async function pollRemoteTimer(){
  try{
    if(!window.PRFCLOUD?.refreshState)return;
    const snap=await window.PRFCLOUD.refreshState();
    const state=snap?.state||snap;
    if(state?.timer&&adoptRemoteTimer(state.timer,snap?.updated_at))renderTimer();
  }catch(e){
    console.warn("JUCA MENTOR: não foi possível atualizar o cronômetro entre dispositivos.",e);
  }
}
function startTimerCloudSync(){
  if(timerCloudPoll)return;
  timerCloudPoll=setInterval(()=>{pollRemoteTimer()},2000);
}
let cloudStatePoll=null;
let cloudStateRefreshing=false;
async function refreshCloudState(force=false){
  try{
    const uid=window.PRFCLOUD?.profile?.id||"";
    if(!uid||!window.PRFCLOUD?.refreshState||cloudStateRefreshing)return;
    // Nunca substitua uma alteração local que ainda está aguardando envio.
    if(!force&&localStorage.getItem(KEY+":pendingCloud"))return;
    cloudStateRefreshing=true;
    const snap=await window.PRFCLOUD.refreshState();
    const remote=snap?.state||snap;
    if(!remote||typeof remote!=="object"||Array.isArray(remote))return;
    const remoteAt=Date.parse(snap?.updated_at||"")||0;
    const seenAt=Number(window.__prfCloudStateSeenAt||0);
    if(!force&&remoteAt&&remoteAt<=seenAt)return;
    window.__prfCloudStateSeenAt=Math.max(seenAt,remoteAt);
    db=remote;
    db.records=Array.isArray(db.records)?db.records:[];
    db.flashcards=Array.isArray(db.flashcards)?db.flashcards:[];
    db.questionRecords=Array.isArray(db.questionRecords)?db.questionRecords:[];
    db.topics=db.topics||{};
    db.contestTopics=db.contestTopics||{};
    activateContest(db.settings?.contestId||"prf",false);
    if(remote.timer){
      timer={...timer,...remote.timer};
      localStorage.setItem(TKEY,JSON.stringify(timer));
    }
    localStorage.setItem(KEY,JSON.stringify(db));
    localStorage.setItem(KEY+":ownerUserId",uid);
    render();
  }catch(e){
    console.warn("JUCA MENTOR: atualização da nuvem falhou.",e);
  }finally{
    cloudStateRefreshing=false;
  }
}
function startCloudStateSync(){
  if(cloudStatePoll)return;
  cloudStatePoll=setInterval(()=>refreshCloudState(false),5000);
  window.addEventListener("focus",()=>refreshCloudState(true));
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshCloudState(true)});
}
function timerSeconds(){const started=Number(timer.startedAt)||0;const elapsed=Math.max(0,Number(timer.elapsed)||0);const active=!!timer.running&&!timer.paused&&started>0;const delta=active?Math.max(0,Math.floor((Date.now()-started)/1000)):0;if(timer.mode==="countdown"){const base=Math.max(0,Number(timer.remaining)||0);return active?Math.max(0,base-delta):base}return elapsed+delta}
function timerStudySeconds(){if(timer.mode==="countdown"){const total=Math.max(0,Number(timer.duration)||Math.round((Number(timer.countdownMinutes)||0)*60));return Math.max(0,total-timerSeconds())}return Math.max(0,timerSeconds())}
function total(fn=()=>true){return db.records.reduce((a,r)=>a+(fn(r)?Number(r.seconds||0):0),0)}
function weekStart(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d}
function inWeek(s){const d=new Date(s+"T12:00:00"),a=weekStart(),b=new Date(a);b.setDate(a.getDate()+7);return d>=a&&d<b}
function examDays(){if(!db.settings.examDate)return null;const a=new Date();a.setHours(0,0,0,0);return Math.ceil((new Date(db.settings.examDate+"T00:00:00")-a)/86400000)}
function doneTopics(){return D.subjects.reduce((n,s)=>n+s.topics.filter((_,i)=>db.topics[s.id+"_"+i]).length,0)}
function allTopics(){return D.subjects.reduce((n,s)=>n+s.topics.length,0)}
function contestOptions(){return Object.entries({...window.PRF_EDITAIS,...(window.PRF_CUSTOM_EDITAIS||{})}).map(([id,x])=>({id,name:x.nome||id,edital:x.edital||"",banca:x.banca||"",custom:!!x.custom}))}
function navItems(){
  const n=[
    ["dashboard","Dashboard","⌂"],["registro","Registro de estudos","▤"],["flashcards","Flashcards","▣"],
    ["plano","Plano de estudos","◈"],["cronograma","Cronograma semanal","◷"],["edital","Conteúdo do edital","☷"],
    ["desempenho","Desempenho","◉"],["config","Configurações","⚙"]
  ];
  if(window.PRFCLOUD?.profile?.role==="admin") n.push(["admin","Gerenciar acessos","♛"],["editais-admin","Banco de editais","▤"],["media","Mídia do site","▧"]);
  return n;
}
function renderShell(){
const cloud=window.PRFCLOUD?.profile;
// O shell é criado uma única vez. As páginas são trocadas dentro de #page.
// Isso preserva modais/editores e o cronômetro que estão montados diretamente no body.
if(document.querySelector(".app")&&document.getElementById("page")){
  bindShellNav();
  $$(".nav [data-nav]").forEach(b=>b.classList.toggle("active",b.dataset.nav===view));
  return;
}
document.body.innerHTML='<div class="app"><aside class="sidebar"><nav class="nav">'+navItems().map(n=>'<button class="'+(view===n[0]?"active":"")+'" data-nav="'+n[0]+'"><span class="ico">'+n[2]+'</span><span>'+n[1]+'</span></button>').join("")+'</nav><div class="sidebar-bottom"><span class="online"></span>Dados sincronizados na nuvem</div></aside><main class="main"><header class="topbar"><div></div><div class="top-actions"><span class="cloud-session">☁ '+esc(cloud?.name||cloud?.email||"")+'</span><button class="btn" data-nav="config">⚙ Metas</button><button class="btn" data-action="cloud-signout">Sair</button><button class="btn btn-primary" data-action="timer-open">◷ Cronômetro</button></div></header><section id="page"></section></main><div id="timer-root"></div><div id="modal-root"></div></div>';
bindShellNav();
}

let siteMedia={};
async function loadSiteMedia(){
  try{
    const r=await fetch("/api/site-media?ts="+Date.now(),{cache:"no-store"});
    if(!r.ok) throw new Error("Falha ao carregar mídias: "+r.status);
    const data=await r.json();
    siteMedia=(data&&typeof data==="object")?data:{};
    applySiteMedia();
  }catch(e){console.warn("PRF JUCA media:",e)}
}
function applySiteMedia(){
  let bg=document.getElementById("site-background-media");
  if(!bg){
    bg=document.createElement("div");
    bg.id="site-background-media";
    bg.setAttribute("aria-hidden","true");
    document.body.insertBefore(bg,document.body.firstChild);
  }
  const app=document.querySelector(".app");
  if(siteMedia.background){
    const imageUrl=siteMedia.background;
    const layers='linear-gradient(rgba(2,9,18,.72),rgba(2,9,18,.86)),url("'+imageUrl+'")';
    bg.style.cssText='position:fixed;inset:0;z-index:0;pointer-events:none;background-image:'+layers+';background-size:cover;background-position:center center;background-repeat:no-repeat;background-attachment:fixed;opacity:1;';
    document.body.classList.add("has-site-background");
    document.body.style.backgroundImage=layers;
    document.body.style.backgroundSize="cover";
    document.body.style.backgroundPosition="center center";
    document.body.style.backgroundAttachment="fixed";
    if(app){app.style.position="relative";app.style.zIndex="1";app.style.background="transparent";}
  }else{
    bg.style.cssText='display:none;';
    document.body.classList.remove("has-site-background");
    document.body.style.removeProperty("background-image");
    document.body.style.removeProperty("background-size");
    document.body.style.removeProperty("background-position");
    document.body.style.removeProperty("background-attachment");
    if(app){app.style.position="";app.style.zIndex="";app.style.background="";}
  }
  const hero=$("#page .hero-visual img");
  // O personagem principal do Dashboard usa sempre o asset oficial de alta
  // qualidade. A mídia administrável não substitui esta imagem, evitando que
  // um upload comprimido/pequeno deixe o Juca desfocado.
  if(hero) hero.src=siteMedia.hero||"/assets/juca-mentor.webp";
  const banner=$("#page .site-promo");
  if(banner&&siteMedia.banner){
    banner.style.backgroundImage="linear-gradient(90deg,rgba(3,12,24,.96),rgba(3,12,24,.48)),url(\""+siteMedia.banner+"\")";
    banner.classList.add("has-media");
  }
}
function media(c){
  const me=window.PRFCLOUD?.profile;
  if(me?.role!=="admin"){c.innerHTML='<section class="section-card"><h2>Acesso restrito</h2><p class="muted">Esta área é exclusiva do administrador.</p></section>';return}
  const slots=[
    {id:"background",name:"Background do site",desc:"Imagem de fundo geral da plataforma. Recomendo 1920×1080 ou maior.",accept:"image/*"},
    {id:"landing",name:"Página de apresentação",desc:"Imagem/personagem principal exibido na página de apresentação antes do login.",accept:"image/*"},
    {id:"hero",name:"Imagem principal",desc:"Imagem/personagem usada no destaque do Dashboard.",accept:"image/*"},
    {id:"banner",name:"Banner promocional",desc:"Arte para divulgação, personagens, campanhas e chamadas do JUCA.",accept:"image/*"}
  ];
  c.innerHTML='<div class="page-head"><div><span class="eyebrow">ADMINISTRAÇÃO</span><h1>Mídia do site</h1><p>Envie imagens e escolha onde elas aparecerão na plataforma. Esta área só aparece para administradores.</p></div></div><section class="media-admin-grid">'+slots.map(s=>'<article class="media-admin-card"><div class="media-admin-preview '+(siteMedia[s.id]?'filled':'')+'">'+(siteMedia[s.id]?'<img src="'+esc(siteMedia[s.id])+'" alt="'+esc(s.name)+'">':'<span>Sem imagem</span>')+'</div><div class="media-admin-body"><span class="section-kicker">'+esc(s.id)+'</span><h2>'+esc(s.name)+'</h2><p>'+esc(s.desc)+'</p><input type="file" accept="'+s.accept+'" data-media-file="'+s.id+'"><small class="media-file-status">Nenhum arquivo escolhido</small><button class="btn btn-primary" data-media-upload="'+s.id+'">Enviar imagem</button></div></article>').join("")+'</section><section class="panel media-help"><div class="panel-head"><div><span class="section-kicker">RECOMENDAÇÕES</span><h2>Área de mídia</h2></div></div><p class="muted">Use PNG, JPG, WEBP ou GIF. Para banners, prefira imagens horizontais; para personagens, PNG com fundo transparente funciona melhor.</p><p class="muted">As imagens são armazenadas no Vercel Blob e carregadas pelo site através da CDN.</p></section>';
  const selectedFiles=new Map();
  const uploadMedia=async(btn,file)=>{
    const slot=btn.dataset.mediaUpload;
    if(!file)return toast("Selecione uma imagem primeiro.");
    if(!file.type.startsWith("image/"))return toast("Envie somente imagens.");
    if(file.size>10*1024*1024)return toast("A imagem deve ter no máximo 10 MB.");
    btn.disabled=true;btn.textContent="Enviando...";
    try{
      const fd=new FormData();fd.append("slot",slot);fd.append("file",file,file.name);
      const r=await fetch("/api/site-media",{method:"POST",body:fd});
      const j=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(j.error||"Falha no upload.");
      selectedFiles.delete(slot);
      siteMedia=j.media||siteMedia;applySiteMedia();toast("Imagem enviada com sucesso.");media(c);
    }catch(e){
      toast(e?.message||"Não foi possível enviar a imagem.");
      btn.disabled=false;btn.textContent="Enviar imagem";
    }
  };
  c.querySelectorAll("[data-media-file]").forEach(input=>{
    input.addEventListener("change",()=>{
      const slot=input.dataset.mediaFile;
      const file=input.files?.[0];
      if(!file)return;
      selectedFiles.set(slot,file);
      const card=input.closest(".media-admin-card");
      const btn=card?.querySelector("[data-media-upload=\""+slot+"\"]");
      const status=card?.querySelector(".media-file-status");
      if(status)status.textContent=file.name;
      if(btn)uploadMedia(btn,file);
    });
  });
  c.querySelectorAll("[data-media-upload]").forEach(btn=>btn.onclick=()=>{
    const slot=btn.dataset.mediaUpload;
    const card=btn.closest(".media-admin-card");
    const input=card?.querySelector('input[type="file"][data-media-file="'+slot+'"]');
    uploadMedia(btn,selectedFiles.get(slot)||input?.files?.[0]);
  });
  applySiteMedia();
}
function admin(c){
  const me=window.PRFCLOUD?.profile;
  if(me?.role!=="admin"){c.innerHTML='<section class="section-card"><h2>Acesso restrito</h2><p class="muted">Esta área é exclusiva do administrador.</p></section>';return}
  c.innerHTML='<section class="section-card admin-head"><div><span class="eyebrow">ADMINISTRAÇÃO</span><h2>Gerenciar acessos</h2><p class="muted">Aprove, negue ou bloqueie usuários do PRF JUCA. Os dados de cada estudante permanecem separados por conta.</p></div><button class="btn" data-admin-refresh>Atualizar</button></section><div class="admin-grid" id="admin-grid"><div class="empty">Carregando usuários...</div></div>';
  Promise.all([window.PRFCLOUD.listProfiles(),window.PRFCLOUD.listAllStudyStates()]).then(([users,states])=>{
    const stateMap=new Map((states||[]).map(x=>[x.user_id,x.state||{}]));
    const order={pending:0,active:1,suspended:2,blocked:3,denied:4};
    users.sort((a,b)=>(order[a.status]??9)-(order[b.status]??9)||String(a.created_at).localeCompare(String(b.created_at)));
    const cards=users.map(u=>{
      const st=stateMap.get(u.id)||{}, records=Array.isArray(st.records)?st.records:[], secs=records.reduce((n,r)=>n+Number(r.seconds||0),0), flash=Array.isArray(st.flashcards)?st.flashcards.length:0, topics=Object.keys(st.topics||{}).length;
      const label={pending:"Pendente",active:"Ativo",suspended:"Suspenso",blocked:"Bloqueado",denied:"Negado"}[u.status]||u.status;
      const actions=u.role==="admin"?'<span class="admin-badge">ADMIN</span>':
        u.status==="pending"?'<button class="btn btn-sm btn-primary" data-admin-status="active" data-user-id="'+u.id+'">Aprovar</button><button class="btn btn-sm btn-warning" data-admin-status="suspended" data-user-id="'+u.id+'">Suspender acesso</button><button class="btn btn-sm btn-danger" data-admin-status="denied" data-user-id="'+u.id+'">Negar</button>':
        u.status==="active"?'<button class="btn btn-sm btn-warning" data-admin-status="suspended" data-user-id="'+u.id+'">Suspender acesso</button><button class="btn btn-sm btn-danger" data-admin-status="blocked" data-user-id="'+u.id+'">Bloquear</button>':
        u.status==="suspended"?'<button class="btn btn-sm btn-primary" data-admin-status="active" data-user-id="'+u.id+'">Reativar acesso</button>':
        '<button class="btn btn-sm btn-primary" data-admin-status="active" data-user-id="'+u.id+'">Liberar acesso</button>';
      return '<article class="admin-user"><div class="admin-user-main"><div class="admin-avatar">'+esc((u.name||u.email||"?").slice(0,1).toUpperCase())+'</div><div><strong>'+esc(u.name||"Sem nome")+'</strong><div class="admin-email">'+esc(u.email)+'</div><div class="admin-meta">Cadastro: '+dateBR(String(u.created_at).slice(0,10))+' · Último acesso: '+(u.last_seen_at?dateBR(String(u.last_seen_at).slice(0,10)):"—")+'</div></div></div><div class="admin-status '+u.status+'">'+esc(label)+'</div><div class="admin-stats"><span><b>'+moneyTime(secs/60)+'</b><small>estudo</small></span><span><b>'+records.length+'</b><small>registros</small></span><span><b>'+flash+'</b><small>flashcards</small></span><span><b>'+topics+'</b><small>tópicos</small></span></div><div class="admin-actions">'+actions+'</div></article>';
    }).join("");
    c.querySelector("#admin-grid").innerHTML=users.length?cards:'<div class="empty">Nenhum usuário cadastrado.</div>';
    c.querySelectorAll("[data-admin-status]").forEach(btn=>btn.onclick=async()=>{
      btn.disabled=true;try{await window.PRFCLOUD.setUserStatus(btn.dataset.userId,btn.dataset.adminStatus);toast("Acesso atualizado.");admin(c)}catch(e){toast(e?.message||"Não foi possível alterar o acesso.");btn.disabled=false}
    });
    c.querySelector("[data-admin-refresh]")?.addEventListener("click",()=>admin(c),{once:true});
  }).catch(err=>{c.querySelector("#admin-grid").innerHTML='<div class="empty">Falha ao carregar usuários: '+esc(err?.message||"erro desconhecido")+'</div>'});
}
function editaisAdmin(c){
  const me=window.PRFCLOUD?.profile;
  if(me?.role!=="admin"){c.innerHTML='<section class="section-card"><h2>Acesso restrito</h2><p class="muted">Esta área é exclusiva do administrador.</p></section>';return}
  const custom=Object.entries(window.PRF_CUSTOM_EDITAIS||{});
  c.innerHTML='<div class="page-head"><div><span class="eyebrow">ADMINISTRAÇÃO</span><h1>Banco de editais</h1><p>Cadastre novos concursos e disponibilize-os para todos os usuários da plataforma.</p></div></div>'+
  '<section class="panel edital-admin-form"><div class="panel-head"><div><span class="section-kicker">NOVO CONCURSO</span><h2>Adicionar outro edital</h2><p class="muted">O concurso cadastrado aparecerá automaticamente no seletor da área Conteúdo do edital.</p></div></div>'+
  '<div class="form-grid">'+field("Nome do concurso",'<input id="ce-nome" placeholder="Ex.: Polícia Civil da Bahia">')+
  field("Cargo",'<input id="ce-cargo" placeholder="Ex.: Investigador">')+
  field("Banca",'<input id="ce-banca" placeholder="Ex.: Cebraspe">')+
  field("Edital / referência",'<input id="ce-edital" placeholder="Ex.: Edital nº 01/2026">')+
  field("Quantidade de questões",'<input id="ce-itens" type="number" min="0" placeholder="Ex.: 120">')+
  field("Duração da prova",'<input id="ce-duracao" placeholder="Ex.: 4h30">')+
  field("Modelo da prova",'<input id="ce-modelo" placeholder="Ex.: Múltipla escolha">')+
  field("Disciplinas e tópicos",'<textarea id="ce-subjects" rows="10" placeholder="Uma disciplina por linha, neste formato:\\nPortuguês|8|Interpretação de texto;Gramática;Redação oficial\\nDireito Penal|7|Princípios;Aplicação da lei penal;Crimes contra a Administração\\nInformática|4|Windows;Internet;Segurança da informação"></textarea>',true)+'</div>'+
  '<div class="notice">Formato: <b>Disciplina | Peso | Tópico 1;Tópico 2;Tópico 3</b>. O peso é usado pelo plano de estudos.</div>'+
  '<div class="form-actions"><button class="btn btn-primary" data-save-custom-edital>Salvar e publicar edital</button></div></section>'+
  '<section class="panel"><div class="panel-head"><div><span class="section-kicker">EDITAIS CADASTRADOS</span><h2>Banco de concursos</h2></div></div>'+
  '<div class="custom-editais-list">'+
  '<article class="custom-edital-row"><div><b>PRF — Policial Rodoviário Federal</b><small>Edital integrado ao sistema · '+(window.PRF_EDITAL.banca||"Cebraspe")+'</small></div><span class="badge">INTEGRADO</span></article>'+
  '<article class="custom-edital-row"><div><b>PMBA — Soldado</b><small>Edital integrado ao sistema · FCC</small></div><span class="badge">INTEGRADO</span></article>'+
  (custom.length?custom.map(([id,x])=>'<article class="custom-edital-row"><div><b>'+esc(x.nome)+'</b><small>'+esc(x.cargo||"")+' · '+esc(x.banca||"")+' · '+esc(x.edital||"")+'</small></div><div class="custom-edital-actions"><span class="badge">PERSONALIZADO</span><button class="btn btn-sm btn-danger" data-delete-custom="'+esc(id)+'">Remover</button></div></article>').join(""):'')+
  '</div></section>';
  c.querySelector("[data-save-custom-edital]").onclick=async()=>{
    const nome=$("#ce-nome",c).value.trim(),cargo=$("#ce-cargo",c).value.trim(),banca=$("#ce-banca",c).value.trim(),edital=$("#ce-edital",c).value.trim();
    const itens=Math.max(0,Number($("#ce-itens",c).value)||0),duracao=$("#ce-duracao",c).value.trim(),modelo=$("#ce-modelo",c).value.trim(),raw=$("#ce-subjects",c).value.trim();
    if(!nome)return toast("Informe o nome do concurso.");
    const subjects=raw.split(/\\n+/).map(x=>x.trim()).filter(Boolean).map((line,i)=>{
      const p=line.split("|"),name=(p[0]||"").trim(),weight=Math.max(1,Number((p[1]||"5").trim())||5),topics=(p[2]||"").split(";").map(t=>t.trim()).filter(Boolean);
      return {id:slug(name)+"-"+i,name,block:1,strategicWeight:weight,topics};
    }).filter(x=>x.name&&x.topics.length);
    if(!subjects.length)return toast("Cadastre pelo menos uma disciplina com tópicos.");
    const id="custom-"+slug(nome)+"-"+Date.now().toString(36);
    try{
      const saved=await window.PRFCLOUD.saveCustomEdital({id,nome,cargo,edital,banca,prova:{itens,duracao,modelo},subjects,custom:true});
      window.PRF_CUSTOM_EDITAIS[id]={...saved,custom:true};
      toast("Edital cadastrado e publicado para os usuários.");render();
    }catch(e){toast(e?.message||"Não foi possível salvar o edital.")}
  };
  c.querySelectorAll("[data-delete-custom]").forEach(btn=>btn.onclick=async()=>{
    if(!confirm("Remover este edital do seletor dos usuários?"))return;
    try{await window.PRFCLOUD.deleteCustomEdital(btn.dataset.deleteCustom);delete window.PRF_CUSTOM_EDITAIS[btn.dataset.deleteCustom];toast("Edital removido.");render()}catch(e){toast(e?.message||"Não foi possível remover.")}
  });
}
function slug(v){return String(v||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)}
function render(){renderShell();if(view==="flashcards"&&window.renderFlashcardsV3){window.renderFlashcardsV3($("#page"))}else{({dashboard,registro,flashcards,plano,cronograma,edital,desempenho,config,admin,media,"editais-admin":editaisAdmin}[view]||dashboard)($("#page"))}applySiteMedia();renderTimer();if(modal&&!window.__jucaPreservedModal)openModal(modal);window.__jucaPreservedModal=false}
function stat(label,value,meta,p){return '<article class="stat"><label>'+label+'</label><strong>'+value+'</strong><small>'+meta+'</small><div class="meter"><i style="width:'+p+'%"></i></div></article>'}
function dashboard(c){
const day=total(r=>r.date===today()),wk=total(r=>inWeek(r.date)),mo=total(r=>r.date?.slice(0,7)===today().slice(0,7)),ed=doneTopics(),all=allTopics(),days=examDays();
const by=D.subjects.map(s=>({s,sec:total(r=>r.s===s.id)})).sort((a,b)=>b.sec-a.sec),recent=[...db.records].sort((a,b)=>b.createdAt-a.createdAt).slice(0,5);
const priority=[...D.subjects].sort((a,b)=>b.strategicWeight-a.strategicWeight).slice(0,3);
const quick=[["edital","◫","Editar conteúdo"],["plano","▱","Plano de estudos"],["cronograma","◷","Cronograma"],["flashcards","◇","Flashcards"],["desempenho","▥","Desempenho"],["config","◎","Metas"]];
c.innerHTML='<div class="hero"><div class="hero-copy"><span class="eyebrow">CENTRAL DE APROVAÇÃO</span><h1>Planeje melhor.<br><span style="color:var(--juca-gold)">Estude com constância.</span></h1><p>Uma plataforma completa para transformar o edital, seu tempo e suas metas em uma rotina de estudos eficiente para a sua aprovação.</p><div class="hero-actions"><button class="btn btn-primary" data-nav="registro">▶ Registrar estudo</button><button class="btn" data-nav="plano">▱ Ver plano por peso</button></div></div><div class="hero-visual"><div class="hero-media-slot"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"></div><span class="hero-badge">JUCA MENTOR</span></div></div>'+
'<div class="stats">'+stat("Tempo de estudo (hoje)",moneyTime(day/60),"Meta diária: "+moneyTime(db.settings.dailyGoal),db.settings.dailyGoal?day/60/db.settings.dailyGoal*100:0)+stat("Meta semanal",moneyTime(wk/60),"Meta: "+moneyTime(db.settings.weeklyGoal),db.settings.weeklyGoal?wk/60/db.settings.weeklyGoal*100:0)+stat("Estudos realizados",String(db.records.length),"Nesta semana: "+Math.round(wk/60)+"h",Math.min(100,db.records.length))+stat("Progresso do edital",pct(ed,all)+"%","Conteúdo concluído",pct(ed,all))+'</div>'+
'<div class="grid2"><section class="panel"><div class="panel-head"><div><span class="section-kicker">MEU CONCURSO</span><h2>'+esc(D.nome||"PRF — Policial Rodoviário Federal")+'</h2></div><button class="link" data-nav="edital">Alterar →</button></div><div class="contest-dashboard"><div class="contest-line"><b>▣</b><span>Edital: '+esc(D.edital||"—")+'</span></div><div class="contest-line"><b>◇</b><span>Cargo: '+esc(D.cargo||"Policial Rodoviário Federal")+'</span></div><div class="contest-line"><b>▤</b><span>Prova: '+(D.prova?.itens||"—")+' questões &nbsp;|&nbsp; Duração: '+esc(D.prova?.duracao||"—")+'</span></div></div></section><section class="panel"><div class="panel-head"><div><span class="section-kicker">ACESSO RÁPIDO</span><h2>Ferramentas de estudo</h2></div></div><div class="quick-grid">'+quick.map(x=>'<button class="quick-card" data-nav="'+x[0]+'"><span>'+x[1]+'</span><b>'+x[2]+'</b></button>').join("")+'</div></section></div>'+
'<div class="grid2"><section class="panel"><div class="panel-head"><div><span class="section-kicker">PRÓXIMA AÇÃO</span><h2>Onde atacar agora</h2></div></div><div class="action-list">'+priority.map((s,i)=>'<div class="action-card"><div><span class="num">'+(i+1)+'</span><div><strong>'+esc(s.name)+'</strong><small>Peso estratégico '+s.strategicWeight+' · '+s.topics.length+' tópicos</small></div></div><button class="btn btn-sm" data-nav="plano">Estudar</button></div>').join("")+'</div></section><section class="panel"><div class="panel-head"><div><span class="section-kicker">HISTÓRICO</span><h2>Últimos registros</h2></div><button class="link" data-nav="registro">Ver todos →</button></div><div class="recent">'+(recent.length?recent.map(r=>'<div class="recent-row"><time>'+dateBR(r.date)+'</time><span>'+esc(sub(r.s)?.name||r.s)+'</span><b>'+moneyTime(Number(r.seconds||0)/60)+'</b></div>').join(""):'<div class="empty">Seu histórico aparecerá aqui.</div>')+'</div></section></div>';
bindNav(c)}

function navigate(next){
  const target=String(next||"").trim();
  if(!target||target===view)return;
  view=target;
  render();
}
function bindShellNav(){
  // Navegação global em fase de captura: nenhuma página/componente pode
  // bloquear acidentalmente os botões da barra lateral.
  if(window.__jucaGlobalNavBound)return;
  window.__jucaGlobalNavBound=true;
  document.addEventListener("click",e=>{
    const b=e.target?.closest?.("[data-nav]");
    if(!b)return;
    const target=String(b.dataset.nav||"").trim();
    if(!target)return;
    e.preventDefault();
    e.stopPropagation();
    navigate(target);
  },true);
  // Reforço direto nos botões do shell para manter a navegação funcional
  // mesmo se algum componente interno instalar listeners próprios.
  const nav=$(".nav");
  if(nav){
    nav.querySelectorAll("[data-nav]").forEach(b=>{
      if(b.__jucaDirectNavBound)return;
      b.__jucaDirectNavBound=true;
      b.addEventListener("click",e=>{
        e.preventDefault();
        e.stopPropagation();
        navigate(b.dataset.nav);
      });
    });
  }
}
function bindNav(c){
  // A delegação global acima atende também os botões internos das páginas.
  // Mantemos este ponto de ligação por compatibilidade com componentes antigos.
  if(!c)return;
  c.querySelectorAll("[data-nav]").forEach(b=>{
    if(b.__jucaDirectNavBound)return;
    b.__jucaDirectNavBound=true;
    b.addEventListener("click",e=>{
      e.preventDefault();
      e.stopPropagation();
      navigate(b.dataset.nav);
    });
  });
}
function field(label,html,full=false){return '<div class="field'+(full?" full":"")+'"><label>'+label+'</label>'+html+'</div>'}
function registro(c){
const rows=[...db.records].sort((a,b)=>b.createdAt-a.createdAt);
const qRows=[...(db.questionRecords||[])].sort((a,b)=>b.createdAt-a.createdAt);
const qTotal=qRows.reduce((n,r)=>n+Number(r.total||0),0),qHits=qRows.reduce((n,r)=>n+Number(r.correct||0),0),qErrors=qRows.reduce((n,r)=>n+Number(r.errors||0),0);
const qRate=qTotal?Math.round(qHits/qTotal*1000)/10:0;
c.innerHTML='<div class="page-head"><div><span class="eyebrow">REGISTRO</span><h1>Planilha de estudos</h1><p>Registre seus estudos normalmente e, separadamente, acompanhe seu desempenho nas questões.</p></div><div class="page-actions"><button class="btn" data-action="export">Exportar CSV</button><button class="btn" data-action="backup">Backup JSON</button></div></div>'+
'<section class="panel form-panel"><div class="panel-head"><div><span class="section-kicker">REGISTRO DE ESTUDO</span><h2>Adicionar sessão de estudo</h2><p class="muted">Este é o registro tradicional e permanece separado do controle de questões.</p></div></div><div class="form-grid">'+field("Data",'<input id="rf-date" type="date" value="'+today()+'">')+field("Disciplina",'<select id="rf-sub">'+D.subjects.map(s=>'<option value="'+s.id+'">'+esc(s.name)+'</option>').join("")+'</select>')+field("Tempo líquido (min)",'<input id="rf-min" type="number" min="0" step="0.01" value="60"><small>aceita menos de 1 minuto</small>')+field("Início",'<input id="rf-start" type="time">')+field("Fim",'<input id="rf-end" type="time">')+field("Tipo",'<select id="rf-type"><option>Aula</option><option>Teoria</option><option>Questões</option><option>Revisão</option><option>Lei seca</option><option>Simulado</option><option>Leitura</option></select>')+field("Conteúdo estudado",'<textarea id="rf-content" placeholder="Ex.: CTB — infrações, penalidades e medidas administrativas."></textarea>',true)+field("Continuar a partir de",'<input id="rf-next" placeholder="Ex.: continuar em processo administrativo de trânsito...">',true)+'</div><div class="form-actions"><button class="btn btn-primary" data-action="add-record">Adicionar registro</button></div></section>'+
'<section class="panel form-panel question-record-panel"><div class="panel-head"><div><span class="section-kicker">CONTROLE DE QUESTÕES</span><h2>Registrar questões</h2><p class="muted">Registro independente do estudo: informe quantas questões fez, quantas acertou e quantas errou.</p></div><span class="badge">OPCIONAL</span></div><div class="form-grid">'+field("Data",'<input id="qr-date" type="date" value="'+today()+'">')+field("Disciplina",'<select id="qr-sub">'+D.subjects.map(s=>'<option value="'+s.id+'">'+esc(s.name)+'</option>').join("")+'</select>')+field("Questões feitas",'<input id="qr-total" type="number" min="1" step="1" placeholder="Ex.: 50">')+field("Acertos",'<input id="qr-correct" type="number" min="0" step="1" placeholder="Ex.: 38">')+field("Erros",'<input id="qr-errors" type="number" min="0" step="1" placeholder="Ex.: 12">')+field("Origem / assunto",'<input id="qr-source" placeholder="Ex.: CTB — infrações">',true)+'</div><div class="question-record-summary"><span><b>'+qTotal+'</b> questões</span><span><b>'+qHits+'</b> acertos</span><span><b>'+qErrors+'</b> erros</span><span><b>'+qRate.toFixed(1).replace(".",",")+'%</b> aproveitamento</span></div><div class="form-actions"><button class="btn btn-primary" data-action="add-question-record">Adicionar registro de questões</button></div></section>'+
'<section class="panel"><div class="panel-head"><div><span class="section-kicker">HISTÓRICO DE ESTUDOS</span><h2>'+rows.length+' registro(s)</h2></div></div><div class="table-wrap"><table class="sheet"><thead><tr><th>Data</th><th>Disciplina</th><th>Tempo</th><th>Tipo</th><th>Conteúdo estudado</th><th>Continuar de</th><th>Ações</th></tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr><td>'+dateBR(r.date)+'</td><td><b>'+esc(sub(r.s)?.name||r.s)+'</b></td><td class="time">'+moneyTime(Number(r.seconds||0)/60)+'</td><td>'+esc(r.type)+'</td><td>'+esc(r.content||"—")+'</td><td>'+esc(r.next||"—")+'</td><td class="actions"><button class="btn btn-sm" data-edit="'+r.id+'">Editar</button> <button class="btn btn-sm btn-danger" data-delete="'+r.id+'">Excluir</button></td></tr>').join(""):'<tr><td colspan="7" class="empty">Nenhum registro ainda.</td></tr>')+'</tbody></table></div></section>'+
'<section class="panel"><div class="panel-head"><div><span class="section-kicker">HISTÓRICO DE QUESTÕES</span><h2>'+qRows.length+' registro(s)</h2></div></div><div class="table-wrap"><table class="sheet"><thead><tr><th>Data</th><th>Disciplina</th><th>Questões</th><th>Acertos</th><th>Erros</th><th>Aproveitamento</th><th>Origem / assunto</th><th>Ações</th></tr></thead><tbody>'+(qRows.length?qRows.map(r=>{const rate=Number(r.total||0)?Math.round(Number(r.correct||0)/Number(r.total||0)*1000)/10:0;return '<tr><td>'+dateBR(r.date)+'</td><td><b>'+esc(sub(r.s)?.name||r.s)+'</b></td><td>'+Number(r.total||0)+'</td><td><b>'+Number(r.correct||0)+'</b></td><td>'+Number(r.errors||0)+'</td><td>'+rate.toFixed(1).replace(".",",")+'%</td><td>'+esc(r.source||"—")+'</td><td class="actions"><button class="btn btn-sm" data-qedit="'+r.id+'">Editar</button> <button class="btn btn-sm btn-danger" data-qdelete="'+r.id+'">Excluir</button></td></tr>'}).join(""):'<tr><td colspan="8" class="empty">Nenhum registro de questões ainda.</td></tr>')+'</tbody></table></div></section>';
c.onclick=recordEvents;
}
function recordEvents(e){const a=e.target.closest("[data-action]");if(a){const x=a.dataset.action;if(x==="add-record")addRecord();if(x==="add-question-record")addQuestionRecord();if(x==="export")exportCSV();if(x==="backup")backup()}const ed=e.target.closest("[data-edit]");if(ed)editRecord(ed.dataset.edit);const del=e.target.closest("[data-delete]");if(del)deleteRecord(del.dataset.delete);const qed=e.target.closest("[data-qedit]");if(qed)editQuestionRecord(qed.dataset.qedit);const qdel=e.target.closest("[data-qdelete]");if(qdel)deleteQuestionRecord(qdel.dataset.qdelete)}
function addRecord(){
const min=Number($("#rf-min").value);if(!Number.isFinite(min)||min<0)return toast("Informe um tempo válido.");
const r={id:uid(),date:$("#rf-date").value,s:$("#rf-sub").value,seconds:Math.round(min*60),start:$("#rf-start").value,end:$("#rf-end").value,type:$("#rf-type").value,content:$("#rf-content").value.trim(),next:$("#rf-next").value.trim(),createdAt:Date.now()};
if(!r.date)return toast("Informe a data.");
db.records.push(r);
try{
  saveDB();
  toast("Estudo registrado.");
  render();
}catch(e){
  db.records.pop();
  toast(e?.message||"Não foi possível registrar o estudo.");
}
}
function addQuestionRecord(){
const date=$("#qr-date").value,total=Math.max(0,Math.floor(Number($("#qr-total").value)||0)),correct=Math.max(0,Math.floor(Number($("#qr-correct").value)||0)),errors=Math.max(0,Math.floor(Number($("#qr-errors").value)||0));
if(!date)return toast("Informe a data.");
if(total<1)return toast("Informe a quantidade de questões feitas.");
if(correct+errors!==total)return toast("Acertos + erros deve ser igual ao total de questões.");
const r={id:uid(),date,s:$("#qr-sub").value,total,correct,errors,source:$("#qr-source").value.trim(),createdAt:Date.now()};
db.questionRecords=db.questionRecords||[];db.questionRecords.push(r);
try{saveDB();toast("Registro de questões adicionado.");render()}catch(e){db.questionRecords.pop();toast(e?.message||"Não foi possível registrar as questões.")}
}
function editQuestionRecord(id){
const r=(db.questionRecords||[]).find(x=>x.id===id);if(!r)return;
const total=prompt("Quantidade de questões:",r.total);if(total===null)return;
const correct=prompt("Quantidade de acertos:",r.correct);if(correct===null)return;
const errors=prompt("Quantidade de erros:",r.errors);if(errors===null)return;
const t=Math.max(0,Math.floor(Number(total)||0)),a=Math.max(0,Math.floor(Number(correct)||0)),e=Math.max(0,Math.floor(Number(errors)||0));
if(t<1||a+e!==t)return toast("Dados inválidos. Acertos + erros deve ser igual ao total.");
r.total=t;r.correct=a;r.errors=e;saveDB();toast("Registro de questões atualizado.");render();
}
function deleteQuestionRecord(id){if(!confirm("Excluir este registro de questões?"))return;db.questionRecords=(db.questionRecords||[]).filter(r=>r.id!==id);saveDB();toast("Registro de questões excluído.");render()}
function editRecord(id){const r=db.records.find(x=>x.id===id);if(!r)return;editing=r;modal="edit";renderModal()}
function renderModal(){const r=editing;$("#modal-root").innerHTML='<div class="modal-backdrop" data-modal-close><div class="modal" onclick="event.stopPropagation()"><h2>Editar registro</h2><p>Você pode corrigir o tempo, a disciplina e o conteúdo sem perder o histórico.</p><div class="form-grid">'+field("Data",'<input id="ef-date" type="date" value="'+esc(r.date)+'">')+field("Disciplina",'<select id="ef-sub">'+D.subjects.map(s=>'<option value="'+s.id+'" '+(s.id===r.s?"selected":"")+'>'+esc(s.name)+'</option>').join("")+'</select>')+field("Tempo líquido (min)",'<input id="ef-min" type="number" min="0" step="0.01" value="'+(Number(r.seconds||0)/60)+'">')+field("Início",'<input id="ef-start" type="time" value="'+esc(r.start||"")+'">')+field("Fim",'<input id="ef-end" type="time" value="'+esc(r.end||"")+'">')+field("Tipo",'<select id="ef-type">'+["Aula","Teoria","Questões","Revisão","Lei seca","Simulado","Leitura"].map(x=>'<option '+(x===r.type?"selected":"")+'>'+x+'</option>').join("")+'</select>')+field("Conteúdo estudado",'<textarea id="ef-content">'+esc(r.content||"")+'</textarea>',true)+field("Continuar a partir de",'<input id="ef-next" value="'+esc(r.next||"")+'">',true)+'</div><div class="form-actions"><button class="btn" data-modal-cancel>Cancelar</button><button class="btn btn-primary" data-modal-save>Salvar alterações</button></div></div></div>';$("#modal-root").querySelector("[data-modal-close]").onclick=()=>{modal=null;editing=null;$("#modal-root").innerHTML=""};$("#modal-root").querySelector("[data-modal-cancel]").onclick=()=>{modal=null;editing=null;$("#modal-root").innerHTML=""};$("#modal-root").querySelector("[data-modal-save]").onclick=saveEdit}
function saveEdit(){const r=db.records.find(x=>x.id===editing.id);r.date=$("#ef-date").value;r.s=$("#ef-sub").value;r.seconds=Math.round(Math.max(0,Number($("#ef-min").value)||0)*60);r.start=$("#ef-start").value;r.end=$("#ef-end").value;r.type=$("#ef-type").value;r.content=$("#ef-content").value.trim();r.next=$("#ef-next").value.trim();saveDB();modal=null;editing=null;toast("Registro atualizado.");render()}
function deleteRecord(id){if(!confirm("Excluir este registro?"))return;db.records=db.records.filter(r=>r.id!==id);saveDB();toast("Registro excluído.");render()}
function exportCSV(){const head=["Data","Disciplina","Tempo líquido (min)","Tipo","Conteúdo estudado","Continuar de"];const rows=db.records.map(r=>[r.date,sub(r.s)?.name||r.s,(Number(r.seconds||0)/60).toFixed(2),r.type,r.content||"",r.next||""]);const csv=[head,...rows].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(";")).join("\\n");download("prf-juca-registros.csv","text/csv;charset=utf-8",csv);toast("CSV exportado.")}
function backup(){download("prf-juca-backup.json","application/json",JSON.stringify(db,null,2));toast("Backup criado.")}
function download(name,type,text){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff",text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function openFlashFullscreen(){
const cards=flashFilter==="all"?db.flashcards:db.flashcards.filter(x=>(x.deck||"Geral")===flashFilter);if(!cards.length)return toast("Adicione um flashcard antes de abrir a tela cheia.");
const old=document.querySelector(".flash-fullscreen");if(old)old.remove();
const el=document.createElement("div");el.className="flash-fullscreen";el.innerHTML="<div class=\"flash-fs-shell\" id=\"flash-fs-shell\"></div>";document.body.appendChild(el);renderFlashFullscreen();
const req=el.requestFullscreen?.();if(req?.catch)req.catch(()=>{});
}
function closeFlashFullscreen(){const el=document.querySelector(".flash-fullscreen");if(document.fullscreenElement===el&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});if(el)el.remove();flashFlipped=false;}
function renderFlashFullscreen(){
const el=document.querySelector(".flash-fullscreen"),shell=document.querySelector("#flash-fs-shell");if(!el||!shell)return;
const cards=flashFilter==="all"?db.flashcards:db.flashcards.filter(x=>(x.deck||"Geral")===flashFilter);if(!cards.length){closeFlashFullscreen();return;}
if(flashIndex>=cards.length)flashIndex=0;const x=cards[flashIndex];
shell.style.setProperty("--fs-scale",flashFontScale);shell.innerHTML="<header class=\"flash-fs-head\"><div><span>PRF JUCA · JUCA MENTOR</span><b>Modo de estudo em tela cheia</b></div><div class=\"flash-fs-head-tools\"><div class=\"flash-fs-font-tools\"><span>Fonte</span><button class=\"flash-fs-font-btn\" data-fs-font-minus aria-label=\"Reduzir fonte\">A−</button><b>"+Math.round(flashFontScale*100)+"%</b><button class=\"flash-fs-font-btn\" data-fs-font-plus aria-label=\"Aumentar fonte\">A+</button></div><button class=\"flash-fs-exit\" data-fs-exit>✕ Sair</button></div></header><main class=\"flash-fs-main\"><div class=\"flash-fs-counter\">CARD "+(flashIndex+1)+" DE "+cards.length+" · "+esc(x.deck||"GERAL")+"</div><button class=\"flash-fs-card "+(flashFlipped?"flipped":"")+"\" data-fs-flip><span class=\"flash-fs-face flash-fs-front\"><small>FRENTE</small><div class=\"flash-fs-content\"><div class=\"flash-fs-rich\">"+richHTML(x.front)+"</div></div><em>Clique ou pressione ESPAÇO para virar</em></span><span class=\"flash-fs-face flash-fs-back\"><small>VERSO</small><div class=\"flash-fs-content\"><div class=\"flash-fs-rich\">"+richHTML(x.back)+"</div></div><em>Agora avalie sua memória</em></span></button><div class=\"flash-fs-actions\"><button class=\"btn\" data-fs-prev>← Anterior</button><button class=\"btn btn-danger\" data-fs-review>↻ Revisar</button><button class=\"btn btn-primary\" data-fs-known>✓ Sei</button><button class=\"btn\" data-fs-next>Próximo →</button></div><div class=\"flash-fs-hint\">Atalhos: <b>Espaço</b> vira o card · <b>←/→</b> navegam · <b>R</b> revisar · <b>K</b> sei · <b>Esc</b> sair</div></main>";
shell.querySelector("[data-fs-exit]").onclick=e=>{e.preventDefault();e.stopPropagation();closeFlashFullscreen()};shell.querySelector("[data-fs-font-minus]").onclick=e=>{e.preventDefault();e.stopPropagation();flashFontScale=Math.max(.65,Math.round((flashFontScale-.1)*10)/10);renderFlashFullscreen()};shell.querySelector("[data-fs-font-plus]").onclick=e=>{e.preventDefault();e.stopPropagation();flashFontScale=Math.min(1.7,Math.round((flashFontScale+.1)*10)/10);renderFlashFullscreen()};shell.querySelector("[data-fs-flip]").onclick=e=>{if(e.target.closest(".flash-fs-content"))return;flashFlipped=!flashFlipped;renderFlashFullscreen()};shell.querySelector("[data-fs-prev]").onclick=()=>{flashIndex=Math.max(0,flashIndex-1);flashFlipped=false;renderFlashFullscreen()};shell.querySelector("[data-fs-next]").onclick=()=>{flashIndex=(flashIndex+1)%cards.length;flashFlipped=false;renderFlashFullscreen()};shell.querySelector("[data-fs-known]").onclick=()=>{markFlash("known");renderFlashFullscreen()};shell.querySelector("[data-fs-review]").onclick=()=>{markFlash("review");renderFlashFullscreen()};
}
if(!window.__jucaFlashKeys){window.__jucaFlashKeys=true;document.addEventListener("keydown",e=>{if(!document.querySelector(".flash-fullscreen"))return;if(e.key==="Escape"){closeFlashFullscreen();return}if(e.target.matches("input,textarea,select"))return;if(e.code==="Space"){e.preventDefault();flashFlipped=!flashFlipped;renderFlashFullscreen()}else if(e.key==="ArrowLeft"){flashIndex=Math.max(0,flashIndex-1);flashFlipped=false;renderFlashFullscreen()}else if(e.key==="ArrowRight"){const n=(flashFilter==="all"?db.flashcards:db.flashcards.filter(x=>(x.deck||"Geral")===flashFilter)).length;flashIndex=n?((flashIndex+1)%n):0;flashFlipped=false;renderFlashFullscreen()}else if(e.key.toLowerCase()==="r"){markFlash("review");renderFlashFullscreen()}else if(e.key.toLowerCase()==="k"){markFlash("known");renderFlashFullscreen()}});document.addEventListener("fullscreenchange",()=>{const el=document.querySelector(".flash-fullscreen");if(el&&document.fullscreenElement!==el){el.remove();flashFlipped=false}})}

function flashV2Clean(v){
  const raw=String(v??"");
  const tpl=document.createElement("template");
  tpl.innerHTML=raw;
  tpl.content.querySelectorAll("script,style,iframe,object,embed,form,link,meta").forEach(n=>n.remove());
  const allowed=new Set(["B","STRONG","I","EM","U","S","BR","P","DIV","H1","H2","H3","UL","OL","LI","MARK","SPAN"]);
  tpl.content.querySelectorAll("*").forEach(n=>{
    [...n.attributes].forEach(a=>{
      const name=a.name.toLowerCase();
      if(name==="style"){
        const color=a.value.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i)?.[1]?.trim();
        if(color&&/^(#[0-9a-f]{3,8}|rgb[a]?\([^)]*\))$/i.test(color))n.setAttribute("style","color:"+color);
        else n.removeAttribute(a.name);
      }else if(name!=="data-fsize")n.removeAttribute(a.name);
    });
    if(!allowed.has(n.tagName))n.replaceWith(...[...n.childNodes]);
  });
  return tpl.innerHTML;
}
function flashV2Text(v){
  const d=document.createElement("div");d.innerHTML=flashV2Clean(v);return (d.textContent||"").replace(/\s+/g," ").trim();
}
function flashV2InsertPlain(editor,text){
  const sel=window.getSelection();
  if(!sel||!sel.rangeCount){editor.appendChild(document.createTextNode(text));return}
  const range=sel.getRangeAt(0);range.deleteContents();
  const frag=document.createDocumentFragment();
  const parts=String(text||"").replace(/\r\n?/g,"\n").split("\n");
  parts.forEach((part,i)=>{if(i)frag.appendChild(document.createElement("br"));frag.appendChild(document.createTextNode(part));});
  range.insertNode(frag);range.collapse(false);sel.removeAllRanges();sel.addRange(range);
}
function flashV2Remember(editor){
  const sel=window.getSelection();if(!sel||!sel.rangeCount)return;
  const range=sel.getRangeAt(0);if(editor.contains(range.commonAncestorContainer)){editor.__jucaRange=range.cloneRange();editor.__jucaHasRange=true;}
}
function flashV2Restore(editor){
  if(!editor.__jucaHasRange)return;
  try{const sel=window.getSelection();sel.removeAllRanges();sel.addRange(editor.__jucaRange)}catch(e){}
}
function flashV2Cmd(editor,cmd,value){
  editor.focus();flashV2Restore(editor);
  try{document.execCommand(cmd,false,value||null)}catch(e){}
  flashV2Remember(editor);
}
function flashV2Editor(id){
  const card=id?db.flashcards.find(x=>x.id===id):null;
  const x=card||{title:"",subtitle:"",deck:flashFilter==="all"?"Geral":flashFilter,tags:"",source:"",hint:"",note:"",front:"",back:""};
  const root=$("#modal-root");
  root.innerHTML='<div class="f2-editor-backdrop"><div class="f2-editor-wrap"><header class="f2-editor-head"><div><span class="f2-eyebrow">JUCA MENTOR · EDITOR</span><h2>'+esc(card?"Editar flashcard":"Novo flashcard")+'</h2><p class="f2-muted">Cole o conteúdo normalmente. A colagem é limpa para impedir fontes e tamanhos externos de deformarem o card.</p></div><button class="f2-btn icon" data-f2-close>✕</button></header>'+
  '<div class="f2-meta">'+
  '<div class="f2-field"><label>Título</label><input class="f2-input" id="f2-title" value="'+esc(x.title||"")+'" placeholder="Ex.: Poder constituinte originário"></div>'+
  '<div class="f2-field"><label>Subtítulo</label><input class="f2-input" id="f2-subtitle" value="'+esc(x.subtitle||"")+'" placeholder="Ex.: Pegadinha de concurso"></div>'+
  '<div class="f2-field"><label>Baralho</label><input class="f2-input" id="f2-deck" value="'+esc(x.deck||"Geral")+'" placeholder="Direito Constitucional"></div>'+
  '<div class="f2-field"><label>Tags</label><input class="f2-input" id="f2-tags" value="'+esc(x.tags||"")+'" placeholder="constitucional, concurso"></div></div>'+
  '<div class="f2-editor-grid">'+flashV2Pane("FRENTE / PERGUNTA","f2-front",x.front||"","Pergunta objetiva, sem excesso de texto.")+flashV2Pane("VERSO / RESPOSTA","f2-back",x.back||"","Resposta, fundamento e pegadinha.")+'</div>'+
  '<div class="f2-meta"><div class="f2-field"><label>Fonte</label><input class="f2-input" id="f2-source" value="'+esc(x.source||"")+'" placeholder="Lei, artigo, página..."></div><div class="f2-field"><label>Dica</label><input class="f2-input" id="f2-hint" value="'+esc(x.hint||"")+'" placeholder="Pista sem entregar a resposta"></div><div class="f2-field"><label>Nota pessoal</label><input class="f2-input" id="f2-note" value="'+esc(x.note||"")+'" placeholder="Pegadinha, associação..."></div><div class="f2-field"><label>Colagem</label><div class="f2-muted" style="padding:12px;border:1px solid #173d55;border-radius:11px">Sempre limpa: fonte, tamanho, classe e estilos externos.</div></div></div>'+
  '<footer class="f2-editor-footer"><button class="f2-btn danger" data-f2-close>Cancelar</button><div><button class="f2-btn primary" data-f2-save>Salvar flashcard</button></div></footer></div></div>';
  const close=()=>{root.innerHTML="";document.body.style.removeProperty("overflow")};
  root.querySelectorAll("[data-f2-close]").forEach(b=>b.onclick=e=>{e.preventDefault();close()});
  root.querySelector(".f2-editor-backdrop").onclick=e=>{if(e.target===e.currentTarget)close()};
  root.querySelectorAll(".f2-editor").forEach(ed=>{
    ed.addEventListener("mouseup",()=>flashV2Remember(ed));
    ed.addEventListener("keyup",()=>flashV2Remember(ed));
    ed.addEventListener("input",()=>flashV2Remember(ed));
    ed.addEventListener("paste",e=>{e.preventDefault();flashV2InsertPlain(ed,e.clipboardData?.getData("text/plain")||"")});
    ed.addEventListener("keydown",e=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="b"){e.preventDefault();flashV2Cmd(ed,"bold")}
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="i"){e.preventDefault();flashV2Cmd(ed,"italic")}
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="u"){e.preventDefault();flashV2Cmd(ed,"underline")}
      if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();root.querySelector("[data-f2-save]")?.click()}
    });
  });
  root.querySelectorAll("[data-f2-cmd]").forEach(b=>b.onclick=e=>{e.preventDefault();const ed=b.closest(".f2-editor-pane")?.querySelector(".f2-editor");if(ed)flashV2Cmd(ed,b.dataset.f2Cmd,b.dataset.f2Value||null)});
  root.querySelector("[data-f2-save]").onclick=()=>{
    const front=flashV2Clean(root.querySelector("#f2-front").innerHTML);
    const back=flashV2Clean(root.querySelector("#f2-back").innerHTML);
    if(!flashV2Text(front)||!flashV2Text(back)){toast("Preencha frente e verso.");return}
    const payload={...(card||{}),id:card?.id||uid(),title:root.querySelector("#f2-title").value.trim(),subtitle:root.querySelector("#f2-subtitle").value.trim(),deck:root.querySelector("#f2-deck").value.trim()||"Geral",tags:root.querySelector("#f2-tags").value.trim(),front,back,source:root.querySelector("#f2-source").value.trim(),hint:root.querySelector("#f2-hint").value.trim(),note:root.querySelector("#f2-note").value.trim(),status:card?.status||"review",reviews:Number(card?.reviews||0),createdAt:card?.createdAt||Date.now(),updatedAt:Date.now()};
    if(card){const i=db.flashcards.findIndex(v=>v.id===card.id);if(i>=0)db.flashcards[i]=payload}else db.flashcards.push(payload);
    saveDB();close();toast(card?"Flashcard atualizado.":"Flashcard criado.");render();
  };
  document.body.style.overflow="hidden";
}
function flashV2Pane(label,id,value,placeholder){
  const colors=["#00E5FF","#FF2BD6","#39FF14","#F7FF00","#FF6B00","#B026FF"];
  return '<section class="f2-editor-pane"><div class="f2-pane-head"><div><span>'+label+'</span><b>Conteúdo</b></div></div><div class="f2-toolbar"><button type="button" data-f2-cmd="bold"><b>B</b></button><button type="button" data-f2-cmd="italic"><i>I</i></button><button type="button" data-f2-cmd="underline"><u>U</u></button><button type="button" data-f2-cmd="formatBlock" data-f2-value="h2">Título</button><button type="button" data-f2-cmd="formatBlock" data-f2-value="h3">Subtítulo</button><button type="button" data-f2-cmd="insertUnorderedList">• Lista</button>'+colors.map(col=>'<button type="button" data-f2-cmd="foreColor" data-f2-value="'+col+'" style="color:'+col+'">●</button>').join("")+'</div><div id="'+id+'" class="f2-editor" contenteditable="true" spellcheck="true" data-placeholder="'+esc(placeholder)+'">'+flashV2Clean(value)+'</div><div class="f2-help">Colagem limpa · Ctrl+B / Ctrl+I / Ctrl+U · use a barra para destacar apenas o essencial.</div></section>';
}
function flashV2Delete(id){
  const card=db.flashcards.find(x=>x.id===id);if(!card)return;
  if(!confirm("Excluir este flashcard permanentemente?"))return;
  db.flashcards=db.flashcards.filter(x=>x.id!==id);
  flashIndex=0;flashFlipped=false;saveDB();toast("Flashcard excluído.");render();
}
function flashV2Full(cards){
  if(!cards.length){toast("Nenhum flashcard para estudar.");return}
  const root=document.createElement("div");root.className="f2-fullscreen";let i=0,flip=false,scale=Number(localStorage.getItem("jucaFlashV2:scale")||1);root.innerHTML='<div class="f2-full-inner"></div>';document.body.appendChild(root);
  const draw=()=>{
    const x=cards[i];root.querySelector(".f2-full-inner").innerHTML='<div class="f2-full-top"><div><span class="f2-eyebrow">JUCA MENTOR · MODO FOCO</span><div class="f2-muted">'+(i+1)+' / '+cards.length+'</div></div><div class="f2-actions"><div class="f2-scale"><button data-f2m>A−</button><output>'+Math.round(scale*100)+'%</output><button data-f2p>A+</button></div><button class="f2-btn" data-f2x>✕ Sair</button></div></div><div class="f2-full-card" style="--f2-scale:'+scale+'"><div class="f2-full-content">'+flashV2Clean(flip?x.back:x.front)+'</div></div><div class="f2-controls"><button class="f2-btn" data-f2prev>← Anterior</button><button class="f2-btn danger" data-f2rev>↻ Revisar</button><button class="f2-btn primary" data-f2know>✓ Sei</button><button class="f2-btn" data-f2next>Próximo →</button></div>';
    root.querySelector("[data-f2x]").onclick=()=>root.remove();
    root.querySelector("[data-f2m]").onclick=()=>{scale=Math.max(.75,scale-.1);localStorage.setItem("jucaFlashV2:scale",scale);draw()};
    root.querySelector("[data-f2p]").onclick=()=>{scale=Math.min(1.5,scale+.1);localStorage.setItem("jucaFlashV2:scale",scale);draw()};
    root.querySelector("[data-f2prev]").onclick=()=>{i=(i-1+cards.length)%cards.length;flip=false;draw()};
    root.querySelector("[data-f2next]").onclick=()=>{i=(i+1)%cards.length;flip=false;draw()};
    root.querySelector(".f2-full-card").onclick=()=>{flip=!flip;draw()};
    root.querySelector("[data-f2rev]").onclick=()=>{x.status="review";x.reviews=(x.reviews||0)+1;saveDB();flip=false;draw()};
    root.querySelector("[data-f2know]").onclick=()=>{x.status="known";x.reviews=(x.reviews||0)+1;saveDB();i=(i+1)%cards.length;flip=false;draw()};
  };
  draw();
}
function flashcards(c){
  if(!document.getElementById("f2-style")){
    const s=document.createElement("style");s.id="f2-style";s.textContent='.f2{display:grid;gap:18px}.f2 *{box-sizing:border-box}.f2-head{display:flex;justify-content:space-between;gap:18px;align-items:flex-start}.f2-eyebrow{color:#18d8ff;font-size:10px;letter-spacing:.18em;font-weight:900}.f2-head h1{font-size:38px;margin:5px 0 4px}.f2-head p{margin:0;color:#8095aa}.f2-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.f2-btn{border:1px solid #20445c;background:#071827;color:#eaf7ff;border-radius:11px;padding:10px 14px;font-weight:800;cursor:pointer}.f2-btn:hover{border-color:#18d8ff;box-shadow:0 0 20px #18d8ff18}.f2-btn.primary{background:linear-gradient(135deg,#ffd329,#ffb300);color:#07111b;border-color:#ffd329}.f2-btn.danger{color:#ff8096;border-color:#713346;background:#1a0b12}.f2-btn.icon{min-width:42px;padding:10px}.f2-kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}.f2-kpi{padding:16px;border:1px solid #173a52;border-radius:15px;background:linear-gradient(145deg,#071a2a,#06121e)}.f2-kpi small{display:block;color:#71899e;text-transform:uppercase;letter-spacing:.12em;font-size:9px}.f2-kpi b{display:block;font-size:27px;margin-top:7px}.f2-toolbar-main{display:grid;grid-template-columns:1.8fr 1fr 180px auto;gap:9px}.f2-input,.f2-select{width:100%;background:#061522;color:#eef8ff;border:1px solid #1a435d;border-radius:11px;padding:12px 13px;outline:none}.f2-input:focus,.f2-select:focus{border-color:#18d8ff;box-shadow:0 0 0 3px #18d8ff12}.f2-main{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(360px,.85fr);gap:16px}.f2-panel{background:linear-gradient(145deg,#081a2b,#06131f);border:1px solid #173a52;border-radius:18px;padding:18px;min-width:0}.f2-panel-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.f2-panel h2{margin:0;font-size:18px}.f2-muted{color:#7891a5}.f2-study-card{margin-top:14px;min-height:430px;border:1px solid #1d7893;border-radius:20px;background:radial-gradient(circle at 50% 15%,#16d9ff20,transparent 42%),linear-gradient(145deg,#092238,#06131f);position:relative;overflow:auto;cursor:pointer;padding:46px;display:flex;align-items:center;justify-content:center;text-align:center}.f2-study-inner{width:min(900px,100%);display:grid;gap:18px}.f2-study-inner small{color:#18d8ff;letter-spacing:.18em;font-weight:900}.f2-study-content{font-size:calc(28px * var(--f2-scale,1));line-height:1.45;overflow-wrap:anywhere}.f2-study-content *{font-size:inherit!important;line-height:inherit!important}.f2-study-content h1,.f2-study-content h2,.f2-study-content h3{font-weight:900;margin:.15em 0}.f2-study-content ul,.f2-study-content ol{text-align:left;display:inline-block}.f2-study-card em{color:#7990a4;font-size:13px}.f2-controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}.f2-rate{flex:1}.f2-scale{display:flex;align-items:center;gap:6px;border:1px solid #1b4057;border-radius:11px;padding:4px;background:#071827}.f2-scale button{height:34px;min-width:38px;border:1px solid #254c64;background:#0a1d2d;color:#fff;border-radius:8px;cursor:pointer;font-weight:900}.f2-scale output{min-width:46px;text-align:center;font-size:10px;color:#8ba4b8;font-weight:900}.f2-bank{max-height:510px;overflow:auto;display:grid;gap:8px;margin-top:13px;padding-right:3px}.f2-card-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:12px;border:1px solid #15364c;border-radius:12px;background:#071624}.f2-card-row:hover{border-color:#25627e}.f2-card-title{font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.f2-card-meta{font-size:10px;color:#71899d;margin-top:4px}.f2-badge{font-size:8px;font-weight:900;letter-spacing:.08em;padding:6px 8px;border-radius:999px;background:#102d40;color:#8ee7f7}.f2-badge.known{background:#0c3329;color:#67f4bb}.f2-row-actions{display:flex;gap:6px}.f2-empty{padding:55px 20px;text-align:center;color:#748da2;border:1px dashed #21485f;border-radius:14px}.f2-editor-backdrop,.f2-fullscreen{position:fixed;inset:0;z-index:50000;background:rgba(1,7,13,.9);backdrop-filter:blur(14px);overflow:auto}.f2-editor-wrap{width:min(1180px,94vw);margin:30px auto;background:#081827;border:1px solid #21516b;border-radius:20px;box-shadow:0 40px 120px #000;padding:22px}.f2-editor-head{display:flex;justify-content:space-between;gap:15px;align-items:flex-start}.f2-editor-head h2{margin:4px 0}.f2-meta{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0}.f2-field label{display:block;font-size:9px;color:#829aae;font-weight:900;text-transform:uppercase;margin-bottom:5px}.f2-editor-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.f2-editor-pane{border:1px solid #173d55;border-radius:15px;overflow:hidden;background:#061522}.f2-pane-head{padding:12px 14px;border-bottom:1px solid #173d55}.f2-pane-head span{display:block;color:#18d8ff;font-size:9px;letter-spacing:.14em;font-weight:900}.f2-pane-head b{display:block;margin-top:4px}.f2-toolbar{display:flex;flex-wrap:wrap;gap:5px;padding:8px;border-bottom:1px solid #173d55}.f2-toolbar button{height:31px;min-width:31px;border:1px solid #244d65;background:#0a1e30;color:#edf8ff;border-radius:7px;cursor:pointer;font-weight:900}.f2-toolbar button:hover{border-color:#18d8ff}.f2-editor{min-height:260px;padding:16px;outline:none;color:#eef8ff;line-height:1.6;overflow:auto;caret-color:#18d8ff}.f2-editor:empty:before{content:attr(data-placeholder);color:#597388}.f2-help{font-size:9px;color:#6f899e;padding:8px 12px;border-top:1px solid #173d55}.f2-editor-footer{display:flex;justify-content:space-between;gap:10px;margin-top:15px}.f2-fullscreen{padding:20px}.f2-full-inner{width:min(1200px,94vw);margin:auto;min-height:100%;display:flex;flex-direction:column}.f2-full-top{padding:10px 0 18px;display:flex;justify-content:space-between;gap:12px;align-items:center}.f2-full-card{flex:1;min-height:65vh;display:flex;align-items:center;justify-content:center;border:1px solid #1d7893;border-radius:24px;background:radial-gradient(circle at 50% 15%,#16d9ff20,transparent 45%),#061523;padding:60px;overflow:auto}.f2-full-content{font-size:calc(42px * var(--f2-scale,1));line-height:1.45;text-align:center;max-width:1000px}.f2-full-content *{font-size:inherit!important;line-height:inherit!important}@media(max-width:1050px){.f2-kpis{grid-template-columns:repeat(3,1fr)}.f2-main{grid-template-columns:1fr}.f2-meta{grid-template-columns:1fr 1fr}.f2-toolbar-main{grid-template-columns:1fr 1fr}}@media(max-width:700px){.f2-head{flex-direction:column}.f2-actions{justify-content:flex-start}.f2-kpis{grid-template-columns:1fr 1fr}.f2-toolbar-main{grid-template-columns:1fr}.f2-editor-grid{grid-template-columns:1fr}.f2-meta{grid-template-columns:1fr}.f2-card-row{grid-template-columns:1fr}.f2-row-actions{justify-content:flex-start}.f2-study-card{padding:28px;min-height:360px}.f2-study-content{font-size:calc(23px * var(--f2-scale,1))}.f2-full-card{padding:30px}}';document.head.appendChild(s);
  }
  let scale=Number(localStorage.getItem("jucaFlashV2:scale")||"1");if(!Number.isFinite(scale))scale=1;scale=Math.min(1.5,Math.max(.75,scale));
  const q=String(window.__jucaFlashV2Q||""),deck=String(window.__jucaFlashV2Deck||"all"),status=String(window.__jucaFlashV2Status||"all");
  const all=db.flashcards||[],decks=[...new Set(all.map(x=>String(x.deck||"Geral").trim()||"Geral"))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  const filtered=all.filter(x=>{const hay=[x.title,x.subtitle,x.front,x.back,x.deck,x.tags,x.source,x.note].map(v=>String(v||"")).join(" ").toLowerCase();return(!q||hay.includes(q.toLowerCase()))&&(deck==="all"||String(x.deck||"Geral")===deck)&&(status==="all"||String(x.status||"review")===status)});
  if(flashIndex>=filtered.length)flashIndex=Math.max(0,filtered.length-1);
  const active=filtered[flashIndex]||null,known=all.filter(x=>x.status==="known").length,review=all.length-known;
  c.innerHTML='<div class="f2"><header class="f2-head"><div><span class="f2-eyebrow">JUCA MENTOR · MEMORIZAÇÃO INTELIGENTE</span><h1>Flashcards</h1><p>Crie, organize e revise seus cards com leitura estável e formatação controlada.</p></div><div class="f2-actions"><button class="f2-btn" data-f2-import>Importar</button><button class="f2-btn" data-f2-export>Exportar</button><button class="f2-btn" data-f2-full>Tela cheia</button><button class="f2-btn primary" data-f2-new>+ Novo flashcard</button><input id="f2-file" type="file" hidden accept=".json,.csv,.tsv,.txt"></div></header>'+
  '<section class="f2-kpis"><div class="f2-kpi"><small>Total</small><b>'+all.length+'</b></div><div class="f2-kpi"><small>Conhecidos</small><b>'+known+'</b></div><div class="f2-kpi"><small>Para revisar</small><b>'+review+'</b></div><div class="f2-kpi"><small>Baralhos</small><b>'+decks.length+'</b></div><div class="f2-kpi"><small>Taxa conhecida</small><b>'+(all.length?Math.round(known/all.length*100):0)+'%</b></div></section>'+
  '<section class="f2-toolbar-main"><input class="f2-input" id="f2-q" value="'+esc(q)+'" placeholder="Buscar pergunta, resposta, fonte ou tag..."><select class="f2-select" id="f2-deck"><option value="all">Todos os baralhos</option>'+decks.map(x=>'<option value="'+esc(x)+'" '+(deck===x?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select><select class="f2-select" id="f2-status"><option value="all" '+(status==="all"?"selected":"")+'>Todos os status</option><option value="known" '+(status==="known"?"selected":"")+'>Conhecidos</option><option value="review" '+(status==="review"?"selected":"")+'>Para revisar</option></select><div class="f2-scale"><button data-f2-minus>A−</button><output>'+Math.round(scale*100)+'%</output><button data-f2-plus>A+</button></div></section>'+
  '<section class="f2-main"><section class="f2-panel"><div class="f2-panel-head"><div><h2>'+(active?"Card "+(flashIndex+1)+" de "+filtered.length:"Fila vazia")+'</h2><span class="f2-muted">'+(active?esc(active.deck||"Geral"):"Nenhum resultado")+'</span></div><div class="f2-controls"><button class="f2-btn" data-f2-prev '+(!active?"disabled":"")+'>←</button><button class="f2-btn" data-f2-next '+(!active?"disabled":"")+'>→</button></div></div>'+
  (active?'<div class="f2-study-card" data-f2-flip style="--f2-scale:'+scale+'"><div class="f2-study-inner"><small>'+ (flashFlipped?"RESPOSTA":"PERGUNTA") +'</small><div class="f2-study-content">'+flashV2Clean(flashFlipped?active.back:active.front)+'</div><em>'+ (flashFlipped?"Clique para voltar":"Clique ou pressione ESPAÇO para revelar") +'</em></div></div><div class="f2-controls"><button class="f2-btn danger f2-rate" data-f2-review>↻ Revisar</button><button class="f2-btn primary f2-rate" data-f2-known>✓ Sei</button><button class="f2-btn" data-f2-edit="'+active.id+'">Editar</button><button class="f2-btn danger" data-f2-delete="'+active.id+'">Excluir</button></div>':'<div class="f2-empty">Nenhum card encontrado.<br><br><button class="f2-btn primary" data-f2-new>Criar flashcard</button></div>')+
  '</section><section class="f2-panel"><div class="f2-panel-head"><div><h2>Banco de cards</h2><span class="f2-muted">'+filtered.length+' resultado(s)</span></div></div><div class="f2-bank">'+(filtered.length?filtered.map(x=>'<article class="f2-card-row"><div><div class="f2-card-title">'+esc(x.title||flashV2Text(x.front).slice(0,90)||"Sem título")+'</div><div class="f2-card-meta">'+esc(x.deck||"Geral")+' · '+esc(flashV2Text(x.front).slice(0,100))+'</div></div><span class="f2-badge '+(x.status==="known"?"known":"")+'">'+(x.status==="known"?"SEI":"REVISAR")+'</span><div class="f2-row-actions"><button class="f2-btn icon" data-f2-edit="'+x.id+'" title="Editar">✎</button><button class="f2-btn icon danger" data-f2-delete="'+x.id+'" title="Excluir">🗑</button></div></article>').join(""):'<div class="f2-empty">Nenhum resultado.</div>')+'</div></section></section></div>';
  const file=c.querySelector("#f2-file");
  c.querySelector("#f2-q").oninput=e=>{window.__jucaFlashV2Q=e.target.value;flashIndex=0;render()};
  c.querySelector("#f2-deck").onchange=e=>{window.__jucaFlashV2Deck=e.target.value;flashIndex=0;flashFlipped=false;render()};
  c.querySelector("#f2-status").onchange=e=>{window.__jucaFlashV2Status=e.target.value;flashIndex=0;flashFlipped=false;render()};
  c.querySelector("[data-f2-minus]").onclick=()=>{scale=Math.max(.75,Math.round((scale-.1)*20)/20);localStorage.setItem("jucaFlashV2:scale",scale);render()};
  c.querySelector("[data-f2-plus]").onclick=()=>{scale=Math.min(1.5,Math.round((scale+.1)*20)/20);localStorage.setItem("jucaFlashV2:scale",scale);render()};
  c.querySelector("[data-f2-flip]")?.addEventListener("click",()=>{flashFlipped=!flashFlipped;render()});
  c.querySelector("[data-f2-prev]")?.addEventListener("click",()=>{if(!filtered.length)return;flashIndex=(flashIndex-1+filtered.length)%filtered.length;flashFlipped=false;render()});
  c.querySelector("[data-f2-next]")?.addEventListener("click",()=>{if(!filtered.length)return;flashIndex=(flashIndex+1)%filtered.length;flashFlipped=false;render()});
  c.querySelector("[data-f2-known]")?.addEventListener("click",()=>{if(!active)return;active.status="known";active.reviews=(active.reviews||0)+1;saveDB();flashFlipped=false;render()});
  c.querySelector("[data-f2-review]")?.addEventListener("click",()=>{if(!active)return;active.status="review";active.reviews=(active.reviews||0)+1;saveDB();flashFlipped=false;render()});
  c.querySelectorAll("[data-f2-edit]").forEach(b=>b.onclick=()=>flashV2Editor(b.dataset.f2Edit));
  c.querySelectorAll("[data-f2-delete]").forEach(b=>b.onclick=()=>flashV2Delete(b.dataset.f2Delete));
  c.querySelectorAll("[data-f2-new]").forEach(b=>b.onclick=()=>flashV2Editor());
  c.querySelector("[data-f2-import]").onclick=()=>file.click();
  file.onchange=e=>{const f=e.target.files?.[0];if(f)importFlashFile(f);e.target.value=""};
  c.querySelector("[data-f2-export]").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(all,null,2)],{type:"application/json"}));a.download="juca-flashcards.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)};
  c.querySelector("[data-f2-full]").onclick=()=>flashV2Full(filtered.length?filtered:all);
}

function bindFlashEvents(c){
const file=c.querySelector("#flash-file");
file?.addEventListener("change",e=>{const f=e.target.files?.[0];if(f)importFlashFile(f);e.target.value=""});
c.querySelector("#flash-deck")?.addEventListener("change",e=>{flashFilter=e.target.value;flashIndex=0;flashFlipped=false;render()});
}
if(!window.__jucaFlashEditorDelegation){
window.__jucaFlashEditorDelegation=true;
document.addEventListener("click",e=>{
  const target=e.target.closest?.("[data-action], [data-flash-editor-close], [data-flash-editor-cancel], [data-flash-editor-save], [data-flash-preview], [data-flash-delete], [data-flash-edit]");
  if(!target)return;
  const action=target.dataset.action;
  if(action==="flash-new"){e.preventDefault();openFlashEditor();return}
  if(action==="flash-import"){e.preventDefault();document.querySelector("#flash-file")?.click();return}
  if(action==="flash-fullscreen"){e.preventDefault();openFlashFullscreen();return}
  if(action==="flash-flip"){e.preventDefault();flashFlipped=!flashFlipped;render();return}
  if(action==="flash-prev"){e.preventDefault();flashIndex=Math.max(0,flashIndex-1);flashFlipped=false;render();return}
  if(action==="flash-next"){e.preventDefault();const n=(flashFilter==="all"?db.flashcards:db.flashcards.filter(x=>(x.deck||"Geral")===flashFilter)).length;flashIndex=n?((flashIndex+1)%n):0;flashFlipped=false;render();return}
  if(action==="flash-known"){e.preventDefault();markFlash("known");return}
  if(action==="flash-review"){e.preventDefault();markFlash("review");return}
  if(action==="flash-clear"){e.preventDefault();if(db.flashcards.length&&confirm("Excluir todos os flashcards?")){db.flashcards=[];flashIndex=0;saveDB();render()}return}
  if(target.matches("[data-flash-delete]")){e.preventDefault();deleteFlashcard(target.dataset.flashDelete);return}
  if(target.matches("[data-flash-edit]")){e.preventDefault();editFlashcard(target.dataset.flashEdit);return}
  if(target.matches("[data-flash-editor-close], [data-flash-editor-cancel]")){e.preventDefault();closeFlashEditor();return}
  if(target.matches("[data-flash-editor-save]")){e.preventDefault();saveFlashEditor();return}
  if(target.matches("[data-flash-preview]")){e.preventDefault();document.querySelector(".flash-editor-modal")?.classList.toggle("previewing");return}
});
}
function openFlashEditor(id=null){
const x=id?db.flashcards.find(c=>c.id===id):null;
editing=x?{...x}:null;modal={type:"flash-editor",id};renderFlashEditor();
}
function flashEditorContent(id){const el=$("#"+id);return el?el.innerHTML.trim():"";}
let flashSavedRange=null,flashSavedEditor=null;
function flashRememberSelection(){
  const sel=window.getSelection();
  if(!sel||!sel.rangeCount)return;
  let editor=sel.anchorNode?.parentElement?.closest?.("[contenteditable=true]");
  if(!editor) editor=document.querySelector(".flash-editor-modal [contenteditable=true]:focus");
  if(!editor)return;
  const range=sel.getRangeAt(0);
  if(editor.contains(range.commonAncestorContainer)){
    flashSavedEditor=editor;
    flashSavedRange=range.cloneRange();
  }
}
function flashRestoreSelection(editor){
  if(!flashSavedRange||flashSavedEditor!==editor)return false;
  try{const sel=window.getSelection();sel.removeAllRanges();sel.addRange(flashSavedRange);return true}catch(e){return false}
}
function flashFormat(cmd,value=null){
  const editor=flashSavedEditor||document.querySelector(".flash-editor-modal [contenteditable=true]:focus")||document.querySelector(".flash-editor-modal [contenteditable=true]");
  if(!editor)return;
  editor.focus();
  flashRestoreSelection(editor);
  const map={bold:"bold",italic:"italic",underline:"underline",ul:"insertUnorderedList",highlight:"hiliteColor",foreColor:"foreColor",fontSize:"fontSize",formatBlock:"formatBlock"};
  try{document.execCommand(map[cmd]||cmd,false,value||null)}catch(e){}
  flashRememberSelection();
  editor.dispatchEvent(new Event("input",{bubbles:true}));
}function renderFlashEditor(){
const x=editing||{deck:flashFilter==="all"?"Geral":flashFilter,title:"",subtitle:"",front:"",back:"",hint:"",source:"",tags:"",note:""},root=$("#modal-root");
root.innerHTML='<div class="modal-backdrop flash-editor-backdrop"><div class="flash-editor-modal"><header class="flash-editor-head"><div><span class="eyebrow">EDITOR PROFISSIONAL</span><h2>'+(x.id?"Editar flashcard":"Criar flashcard")+'</h2><p>Crie cards rápidos de revisar, com pergunta objetiva, resposta clara e contexto apenas quando necessário.</p></div><button class="btn btn-icon" data-flash-editor-close>×</button></header><div class="flash-editor-meta-main">'+field("Título",'<input id="fe-title" value="'+esc(x.title||"")+'" placeholder="Ex.: Infrações de trânsito">')+field("Subtítulo",'<input id="fe-subtitle" value="'+esc(x.subtitle||"")+'" placeholder="Ex.: Penalidades e medidas administrativas">')+field("Baralho",'<input id="fe-deck" value="'+esc(x.deck||"Geral")+'" placeholder="Ex.: Legislação de Trânsito">')+field("Tags",'<input id="fe-tags" value="'+esc(x.tags||"")+'" placeholder="Ex.: CTB, infrações, penalidades">')+field("Fonte",'<input id="fe-source" value="'+esc(x.source||"")+'" placeholder="Ex.: CTB art. 256 / página / lei">')+'</div><div class="flash-editor-grid"><section class="flash-editor-pane"><div class="flash-editor-pane-head"><div><span>FRENTE</span><b>Pergunta / gatilho de memória</b></div><small>Uma ideia por card</small></div><div class="flash-toolbar"><button type="button" data-fe-cmd="formatBlock" data-fe-value="h2" title="Título">TÍTULO</button><button type="button" data-fe-cmd="formatBlock" data-fe-value="h3" title="Subtítulo">SUBTÍTULO</button><button type="button" data-fe-cmd="fontSize" data-fe-value="2" title="Diminuir fonte">A−</button><button type="button" data-fe-cmd="fontSize" data-fe-value="5" title="Aumentar fonte">A+</button><button type="button" data-fe-cmd="bold"><b>B</b></button><button type="button" data-fe-cmd="italic"><i>I</i></button><button type="button" data-fe-cmd="underline"><u>U</u></button><button type="button" data-fe-cmd="ul">• Lista</button><button type="button" data-fe-cmd="highlight">▰</button><span class="flash-neon-colors"><button type="button" class="neon-cyan" data-fe-cmd="foreColor" data-fe-value="#00E5FF" title="Ciano neon"></button><button type="button" class="neon-pink" data-fe-cmd="foreColor" data-fe-value="#FF2BD6" title="Rosa neon"></button><button type="button" class="neon-green" data-fe-cmd="foreColor" data-fe-value="#39FF14" title="Verde neon"></button><button type="button" class="neon-yellow" data-fe-cmd="foreColor" data-fe-value="#F7FF00" title="Amarelo neon"></button><button type="button" class="neon-orange" data-fe-cmd="foreColor" data-fe-value="#FF6B00" title="Laranja neon"></button><button type="button" class="neon-purple" data-fe-cmd="foreColor" data-fe-value="#B026FF" title="Roxo neon"></button></span></div><div id="fe-front" class="flash-rich-editor" contenteditable="true" spellcheck="true">'+(x.front||"")+'</div><small class="flash-editor-tip">Transforme o tema em uma pergunta específica que exija lembrança ativa.</small></section><section class="flash-editor-pane"><div class="flash-editor-pane-head"><div><span>VERSO</span><b>Resposta + explicação</b></div><small>Objetiva e verificável</small></div><div class="flash-toolbar"><button type="button" data-fe-cmd="formatBlock" data-fe-value="h2" title="Título">TÍTULO</button><button type="button" data-fe-cmd="formatBlock" data-fe-value="h3" title="Subtítulo">SUBTÍTULO</button><button type="button" data-fe-cmd="fontSize" data-fe-value="2" title="Diminuir fonte">A−</button><button type="button" data-fe-cmd="fontSize" data-fe-value="5" title="Aumentar fonte">A+</button><button type="button" data-fe-cmd="bold"><b>B</b></button><button type="button" data-fe-cmd="italic"><i>I</i></button><button type="button" data-fe-cmd="underline"><u>U</u></button><button type="button" data-fe-cmd="ul">• Lista</button><button type="button" data-fe-cmd="highlight">▰</button><span class="flash-neon-colors"><button type="button" class="neon-cyan" data-fe-cmd="foreColor" data-fe-value="#00E5FF" title="Ciano neon"></button><button type="button" class="neon-pink" data-fe-cmd="foreColor" data-fe-value="#FF2BD6" title="Rosa neon"></button><button type="button" class="neon-green" data-fe-cmd="foreColor" data-fe-value="#39FF14" title="Verde neon"></button><button type="button" class="neon-yellow" data-fe-cmd="foreColor" data-fe-value="#F7FF00" title="Amarelo neon"></button><button type="button" class="neon-orange" data-fe-cmd="foreColor" data-fe-value="#FF6B00" title="Laranja neon"></button><button type="button" class="neon-purple" data-fe-cmd="foreColor" data-fe-value="#B026FF" title="Roxo neon"></button></span></div><div id="fe-back" class="flash-rich-editor" contenteditable="true" spellcheck="true">'+(x.back||"")+'</div><small class="flash-editor-tip">Use uma resposta curta; acrescente explicação ou exemplo somente se ajudar.</small></section></div><div class="flash-editor-extra">'+field("Dica",'<input id="fe-hint" value="'+esc(x.hint||"")+'" placeholder="Pista sem entregar a resposta">')+field("Nota pessoal",'<input id="fe-note" value="'+esc(x.note||"")+'" placeholder="Associação, pegadinha, erro comum...">')+'</div><div class="flash-editor-guidance"><b>Princípios:</b> uma ideia por card, pergunta inequívoca, resposta curta, contexto apenas quando necessário. Use formatação somente para destacar o essencial.</div><footer class="flash-editor-actions"><button class="btn btn-danger" data-flash-editor-cancel>Cancelar</button><div><button class="btn" data-flash-preview>Pré-visualizar</button><button class="btn btn-primary" data-flash-editor-save>Salvar card</button></div></footer></div></div>';
const backdrop=root.querySelector(".flash-editor-backdrop");const closeBtn=root.querySelector("[data-flash-editor-close]");const cancelBtn=root.querySelector("[data-flash-editor-cancel]");const saveBtn=root.querySelector("[data-flash-editor-save]");const previewBtn=root.querySelector("[data-flash-preview]");backdrop?.addEventListener("click",e=>{if(e.target===backdrop)closeFlashEditor()});closeBtn?.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();closeFlashEditor()});cancelBtn?.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();closeFlashEditor()});saveBtn?.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();saveFlashEditor()});previewBtn?.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();document.querySelector(".flash-editor-modal")?.classList.toggle("previewing")});
$$("[data-fe-cmd]",root).forEach(button=>{
  button.addEventListener("mousedown",ev=>{ev.preventDefault();ev.stopPropagation();flashRememberSelection()});
  button.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();flashFormat(button.dataset.feCmd,button.dataset.feValue||(button.dataset.feCmd==="highlight"?"#173d55":null))});
});
root.querySelectorAll("[contenteditable=true]").forEach(e=>{
  e.addEventListener("mouseup",flashRememberSelection);
  e.addEventListener("keyup",flashRememberSelection);
  e.addEventListener("input",flashRememberSelection);
  e.addEventListener("keydown",ev=>{
    if((ev.ctrlKey||ev.metaKey)&&ev.key==="Enter"){ev.preventDefault();saveFlashEditor()}
    if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="b"){ev.preventDefault();flashFormat("bold")}
    if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="i"){ev.preventDefault();flashFormat("italic")}
    if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="u"){ev.preventDefault();flashFormat("underline")}
  });
});
setTimeout(()=>root.querySelector("#fe-front")?.focus(),40);
}
if(!window.__jucaFlashEditorEscape){window.__jucaFlashEditorEscape=true;document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.querySelector(".flash-editor-modal")){e.preventDefault();e.stopPropagation();closeFlashEditor()}})}
function closeFlashEditor(){modal=null;editing=null;$("#modal-root").innerHTML="";render()}
function saveFlashEditor(){
const front=flashEditorContent("fe-front"),back=flashEditorContent("fe-back"),deck=$("#fe-deck")?.value.trim()||"Geral";
if(!front.replace(/<[^>]*>/g,"").trim()||!back.replace(/<[^>]*>/g,"").trim())return toast("Preencha frente e verso.");
const payload={deck,title:$("#fe-title")?.value.trim()||"",subtitle:$("#fe-subtitle")?.value.trim()||"",front,back,tags:$("#fe-tags")?.value.trim()||"",source:$("#fe-source")?.value.trim()||"",hint:$("#fe-hint")?.value.trim()||"",note:$("#fe-note")?.value.trim()||"",updatedAt:Date.now()},editingId=editing?.id;
if(editingId){const target=db.flashcards.find(c=>c.id===editingId);if(target)Object.assign(target,payload)}else{payload.id=uid();payload.status="review";payload.reviews=0;payload.createdAt=Date.now();db.flashcards.push(payload);flashIndex=db.flashcards.length-1}
saveDB();flashFilter=deck;flashFlipped=false;toast(editingId?"Flashcard atualizado.":"Flashcard criado.");closeFlashEditor();
}
function createFlashcard(){openFlashEditor()}
function markFlash(status){
const cards=flashFilter==="all"?db.flashcards:db.flashcards.filter(x=>(x.deck||"Geral")===flashFilter),x=cards[flashIndex];
if(!x)return;
x.status=status;x.reviews=(x.reviews||0)+1;x.updatedAt=Date.now();saveDB();
if(status==="known"){const n=cards.length;flashIndex=n?((flashIndex+1)%n):0}flashFlipped=false;render();
}
function deleteFlashcard(id){if(!confirm("Excluir este flashcard?"))return;db.flashcards=db.flashcards.filter(x=>x.id!==id);flashIndex=0;saveDB();toast("Flashcard excluído.");render()}
function editFlashcard(id){openFlashEditor(id)}
function parseCSVLine(line,sep){
const out=[];let cur="",q=false;
for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(q&&line[i+1]==='"'){cur+='"';i++}else q=!q}else if(ch===sep&&!q){out.push(cur.trim());cur=""}else cur+=ch}
out.push(cur.trim());return out;
}
function importFlashFile(file){
const reader=new FileReader();
reader.onload=()=>{try{
const text=String(reader.result||"").replace(/^\uFEFF/,""),name=file.name.toLowerCase();let imported=[];
if(name.endsWith(".json")){
const data=JSON.parse(text),arr=Array.isArray(data)?data:(Array.isArray(data.cards)?data.cards:[]);
imported=arr.map(x=>({title:String(x.title??x.titulo??"").trim(),subtitle:String(x.subtitle??x.subtitulo??"").trim(),front:String(x.front??x.pergunta??x.question??"").trim(),back:String(x.back??x.resposta??x.answer??"").trim(),deck:String(x.deck??x.baralho??"Geral").trim()||"Geral"})).filter(x=>x.front&&x.back);
}else if(name.endsWith(".csv")||name.endsWith(".tsv")){
const lines=text.split(/\r?\\n/).filter(Boolean),sep=name.endsWith(".tsv")?"\t":(lines[0]?.includes(";")?";":",");
const header=parseCSVLine(lines.shift()||"",sep).map(x=>x.toLowerCase());
let fi=header.findIndex(x=>["front","frente","pergunta","question"].includes(x)),bi=header.findIndex(x=>["back","verso","resposta","answer"].includes(x)),di=header.findIndex(x=>["deck","baralho"].includes(x));
if(fi<0)fi=0;if(bi<0)bi=1;
const ti=header.findIndex(x=>["title","titulo"].includes(x)),si=header.findIndex(x=>["subtitle","subtitulo"].includes(x));imported=lines.map(line=>{const a=parseCSVLine(line,sep);return{title:String(ti>=0?a[ti]:"").trim(),subtitle:String(si>=0?a[si]:"").trim(),front:String(a[fi]||"").trim(),back:String(a[bi]||"").trim(),deck:String(di>=0?a[di]:"Geral").trim()||"Geral"}}).filter(x=>x.front&&x.back);
}else{
imported=text.split(/\r?\\n/).map(line=>line.trim()).filter(Boolean).map(line=>{let p=line.split("||");if(p.length<2)p=line.split("\t");return{title:"",subtitle:"",front:(p[0]||"").trim(),back:(p.slice(1).join("||")||"").trim(),deck:"Geral"}}).filter(x=>x.front&&x.back);
}
if(!imported.length)return toast("Nenhum flashcard válido foi encontrado.");
const now=Date.now();db.flashcards.push(...imported.map(x=>({...x,id:uid(),status:"review",reviews:0,createdAt:now,updatedAt:now})));
saveDB();flashFilter="all";flashIndex=Math.max(0,db.flashcards.length-imported.length);toast(imported.length+" flashcard(s) importado(s).");render();
}catch(err){toast("Não foi possível importar o arquivo. Confira o formato.")}};
reader.readAsText(file);
}
function plano(c){
const totalWeight=D.subjects.reduce((a,s)=>a+s.strategicWeight,0),week=db.settings.weeklyGoal;
const rows=[...D.subjects].sort((a,b)=>b.strategicWeight-a.strategicWeight).map(s=>{const planned=Math.round(week*s.strategicWeight/totalWeight),actual=total(r=>r.s===s.id)/60,td=s.topics.filter((_,i)=>db.topics[s.id+"_"+i]).length;return{s,planned,actual,td}});
c.innerHTML='<div class="page-head"><div><span class="eyebrow">PLANEJAMENTO</span><h1>Plano de estudos</h1><p>A carga semanal é distribuída automaticamente pelo peso estratégico do edital. Você pode ajustar a meta em Configurações.</p></div><button class="btn btn-primary" data-nav="cronograma">Gerar meu cronograma →</button></div><div class="kpis"><div class="kpi"><span>Meta semanal</span><b>'+moneyTime(week)+'</b></div><div class="kpi"><span>Disciplinas</span><b>'+D.subjects.length+'</b></div><div class="kpi"><span>Critério</span><b>Peso + cobertura</b></div></div><section class="panel"><div class="plan-list"><div class="plan-row plan-head"><span>Disciplina</span><span>Peso</span><span>Meta/sem.</span><span>Estudo</span><span>Progresso</span></div>'+rows.map(x=>'<div class="plan-row"><div class="name"><b>'+esc(x.s.name)+'</b><small>Bloco '+x.s.block+' · '+x.s.topics.length+' tópicos</small></div><strong>'+x.s.strategicWeight+'</strong><span>'+moneyTime(x.planned)+'</span><span>'+moneyTime(x.actual)+'</span><div><div class="mini"><i style="width:'+pct(x.td,x.s.topics.length)+'%"></i></div><small class="subtle">'+x.td+'/'+x.s.topics.length+' tópicos</small></div></div>').join("")+'</div></section>';
bindNav(c)}
function scheduleSubjects(){return[...D.subjects].sort((a,b)=>b.strategicWeight-a.strategicWeight)}
function cronograma(c){
const names=["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"],mon=weekStart(),subs=scheduleSubjects();
const days=Array.from({length:7},(_,i)=>{const d=new Date(mon);d.setDate(mon.getDate()+i);return d});
c.innerHTML=`
<div class="page-head">
  <div><span class="eyebrow">ROTINA EXECUTÁVEL</span><h1>Cronograma semanal</h1><p>O sistema distribui as disciplinas pelo peso do edital e alterna conteúdo, questões e revisão.</p></div>
  <div class="page-actions"><button class="btn" data-nav="plano">Ver pesos</button><button class="btn btn-primary" data-action="timer-open">Iniciar cronômetro</button></div>
</div>
<div class="notice">Regra do JUCA: <b>conteúdo → questões C/E → correção → revisão</b>. O cronograma é uma sugestão operacional; seus registros reais continuam sendo a fonte da verdade.</div>
<section class="panel"><div class="week">
${days.map((d,i)=>{
  const iso=d.toISOString().slice(0,10),s=subs[i%subs.length],s2=subs[(i+2)%subs.length],todayFlag=iso===today();
  return `<article class="day ${todayFlag?"today":""}">
    <div class="day-top"><span class="day-name">${names[d.getDay()]}</span>${todayFlag?'<em>HOJE</em>':""}</div>
    <small>${dateBR(iso)}</small>
    <div class="study-block"><b>${esc(s.name)}</b><span>Conteúdo novo · ${Math.round(90*s.strategicWeight/10)} min</span><button class="btn btn-sm" data-study="${s.id}">Estudar</button></div>
    <div class="study-block"><b>${esc(s2.name)}</b><span>Questões C/E · 45 min</span><button class="btn btn-sm" data-study="${s2.id}">Questões</button></div>
    <div class="study-block"><b>Revisão</b><span>Retomar erros e pontos fracos</span><button class="btn btn-sm" data-nav="registro">Registrar</button></div>
  </article>`;
}).join("")}
</div></section>`;
bindNav(c);
$$("[data-study]",c).forEach(b=>b.onclick=()=>{timer.subject=b.dataset.study;startTimer()});
const t=c.querySelector('[data-action="timer-open"]');if(t)t.onclick=()=>scrollTimer();
}
function edital(c){
const all=allTopics(),done=doneTopics(),opts=contestOptions();
c.innerHTML='<div class="page-head"><div><span class="eyebrow">EDITAL VERTICALIZADO</span><h1>Conteúdo do edital</h1><p>'+esc(D.edital)+' · '+esc(D.banca)+' · '+D.prova.itens+' itens · '+D.prova.modelo+'</p></div><span class="btn">'+D.subjects.length+' disciplinas</span></div>'+
'<section class="panel contest-selector"><div class="panel-head"><div><span class="section-kicker">MEU CONCURSO</span><h2>Selecione o edital</h2><p class="muted">Cada concurso possui disciplinas, tópicos e progresso próprios.</p></div></div>'+
'<div class="contest-select-row"><select id="contest-select">'+opts.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===db.settings.contestId?"selected":"")+'>'+esc(x.name)+'</option>').join("")+'</select><div class="contest-meta"><b>'+esc(D.banca)+'</b><span>'+esc(D.edital)+'</span></div></div></section>'+
'<div class="notice">'+(D.id==="pmba"?"⚠ Referência: último edital disponível para Soldado PMBA. O novo concurso pode alterar conteúdo, banca, número de questões e etapas.":"Base de referência: edital PRF 2021 e estrutura verticalizada oficial.")+' O progresso é salvo separadamente para cada concurso.</div>'+
'<section class="edital-progress"><div class="edital-progress-head"><span>Progresso geral</span><b>'+done+'/'+all+' · '+pct(done,all)+'%</b></div><div class="progress-lg" style="margin-top:10px"><i style="width:'+pct(done,all)+'%"></i></div></section><div class="subjects">'+
D.subjects.map(s=>{const n=s.topics.filter((_,i)=>db.topics[s.id+"_"+i]).length;return'<details class="subject-card" '+(n?"open":"")+'><summary><div><b>'+esc(s.name)+'</b><small>'+((D.id==="pmba"?(s.block===1?"Conhecimentos Gerais":"Conhecimentos Específicos"):"Bloco "+s.block))+' · Peso '+s.strategicWeight+(s.optional?" · opcional":"")+'</small></div><span class="badge">'+n+'/'+s.topics.length+'</span></summary><div class="topics">'+s.topics.map((t,i)=>{const k=s.id+"_"+i;return'<label class="topic"><input type="checkbox" data-topic="'+k+'" '+(db.topics[k]?"checked":"")+'><span><span class="idx">'+String(i+1).padStart(2,"0")+'</span> '+esc(t)+'</span><span class="topic-state">'+(db.topics[k]?"CONCLUÍDO":"PENDENTE")+'</span></label>'}).join("")+'</div></details>'}).join("")+'</div>';
const sel=$("#contest-select",c);
if(sel) sel.onchange=()=>{const next=sel.value;if(next===db.settings.contestId)return;activateContest(next);toast("Edital alterado. Progresso separado para este concurso.");render()};
$$("[data-topic]",c).forEach(x=>x.onchange=()=>{db.topics[x.dataset.topic]=x.checked;saveDB();render()})
}
function desempenho(c){
  c.className="performance-page";
  const records=[...db.records];
  const questionRecords=[...(db.questionRecords||[])];
  const totalQuestions=questionRecords.reduce((n,r)=>n+Number(r.total||0),0);
  const totalCorrect=questionRecords.reduce((n,r)=>n+Number(r.correct||0),0);
  const totalErrors=questionRecords.reduce((n,r)=>n+Number(r.errors||0),0);
  const avgAcc=totalQuestions?totalCorrect/totalQuestions*100:null;
  const totalSec=records.reduce((n,r)=>n+Number(r.seconds||0),0);
  const studiedSubjects=D.subjects.filter(x=>records.some(r=>r.s===x.id)).length;
  const topicDone=D.subjects.reduce((n,x)=>n+x.topics.filter((_,i)=>db.topics[x.id+"_"+i]).length,0);
  const topicTotal=allTopics();
  const coverage=topicTotal?pct(topicDone,topicTotal):0;
  const bySubject=D.subjects.map(x=>{
    const rs=records.filter(r=>r.s===x.id);
    const sec=rs.reduce((n,r)=>n+Number(r.seconds||0),0);
    const topics=x.topics.filter((_,i)=>db.topics[x.id+"_"+i]).length;
    const qs=questionRecords.filter(r=>r.s===x.id);
    const qTotal=qs.reduce((n,r)=>n+Number(r.total||0),0);
    const qCorrect=qs.reduce((n,r)=>n+Number(r.correct||0),0);
    const qErrors=qs.reduce((n,r)=>n+Number(r.errors||0),0);
    const qAcc=qTotal?qCorrect/qTotal*100:null;
    return {s:x,rs,sec,topics,cov:pct(topics,x.topics.length),qs,qTotal,qCorrect,qErrors,qAcc};
  }).sort((a,b)=>b.sec-a.sec);
  const months=[];
  for(let i=5;i>=0;i--){
    const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);
    const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
    const label=d.toLocaleDateString("pt-BR",{month:"short"}).replace(".","");
    const sec=records.filter(r=>String(r.date||"").startsWith(key)).reduce((n,r)=>n+Number(r.seconds||0),0);
    months.push({key,label,sec});
  }
  // EVOLUÇÃO REAL: um ponto para cada registro de estudo ou questões.
  // Assim, vários registros no mesmo mês/dia também aparecem como evolução.
  // Índice = 50% tempo acumulado + 50% questões acumuladas.
  const events=[
    ...records.map(r=>({date:String(r.date||"").slice(0,10),createdAt:Number(r.createdAt)||0,sec:Number(r.seconds||0),questions:0,type:"study"})),
    ...questionRecords.map(r=>({date:String(r.date||"").slice(0,10),createdAt:Number(r.createdAt)||0,sec:0,questions:Number(r.total||0),type:"questions"}))
  ].filter(e=>e.date).sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt-b.createdAt);
  let finalSec=events.reduce((n,e)=>n+e.sec,0);
  let finalQuestions=events.reduce((n,e)=>n+e.questions,0);
  let cumulativeSec=0,cumulativeQuestions=0;
  const performanceTimeline=events.map((e,i)=>{
    cumulativeSec+=e.sec;
    cumulativeQuestions+=e.questions;
    const timeScore=finalSec>0?cumulativeSec/finalSec*100:0;
    const questionScore=finalQuestions>0?cumulativeQuestions/finalQuestions*100:0;
    return {
      ...e,index:i+1,cumulativeSec,cumulativeQuestions,
      timeScore,questionScore,rate:(timeScore+questionScore)/2,
      label:e.date.split("-").reverse().slice(0,2).join("/")
    };
  });
  const validPerformance=performanceTimeline;
  const currentPerf=validPerformance.length?validPerformance[validPerformance.length-1].rate:null;
  const previousPerf=validPerformance.length>1?validPerformance[validPerformance.length-2].rate:null;
  const trend=currentPerf!==null&&previousPerf!==null?Math.round(currentPerf-previousPerf):null;
  const currentMonthSec=months[months.length-1]?.sec||0;
  const previousMonthSec=months.length>1?(months[months.length-2]?.sec||0):0;
  const timeTrend=previousMonthSec>0?Math.round((currentMonthSec-previousMonthSec)/previousMonthSec*100):null;
  const perfPoints=performanceTimeline.map((m,i)=>{
    const x=20+i*(575-20)/Math.max(1,performanceTimeline.length-1);
    const y=165-(m.rate/100)*130;
    return x.toFixed(1)+","+Math.max(35,Math.min(165,y)).toFixed(1);
  }).join(" ");
  const perfPointLabels=performanceTimeline.map((m,i)=>{const x=20+i*(575-20)/Math.max(1,performanceTimeline.length-1);const y=Math.max(35,Math.min(165,165-(m.rate/100)*130));const label=m.rate.toFixed(0)+"%";return '<text x="'+x.toFixed(1)+'" y="'+Math.max(16,y-12).toFixed(1)+'" text-anchor="middle" class="perf-neon-label">'+label+'</text>';}).join("");
  const strongest=[...bySubject].filter(x=>x.qTotal>0).sort((a,b)=>(b.qAcc||0)-(a.qAcc||0)||b.qTotal-a.qTotal)[0]||[...bySubject].filter(x=>x.sec>0).sort((a,b)=>b.cov-a.cov||b.sec-a.sec)[0];
  const weakest=[...bySubject].filter(x=>x.qTotal>0).sort((a,b)=>(a.qAcc||0)-(b.qAcc||0)||b.qTotal-a.qTotal)[0]||[...bySubject].filter(x=>x.s.topics.length).sort((a,b)=>a.cov-b.cov||a.sec-b.sec)[0];
  const palette=["blue","gold","green","purple","gray"];
  const donut=bySubject.filter(x=>x.sec>0).slice(0,4);
  const otherSec=Math.max(0,totalSec-donut.reduce((n,x)=>n+x.sec,0));
  if(otherSec) donut.push({s:{name:"Outras disciplinas"},sec:otherSec,rs:[],cov:0,topics:0});
  const donutTotal=donut.reduce((n,x)=>n+x.sec,0)||1;
  let acc=0;
  const conic=donut.length?donut.map((x,i)=>{const a=acc/donutTotal*100;acc+=x.sec;return palette[i]+" "+a+"% "+acc/donutTotal*100+"%"}).join(","):"gray 0% 100%";
   // trend já é calculado acima com base no aproveitamento real das questões.
    const questionChartData=(mode)=>{
    const now=new Date(),out=[];
    if(mode==="week"){for(let i=6;i>=0;i--){const d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()-i);const key=d.toISOString().slice(0,10),rows=questionRecords.filter(r=>String(r.date||"")===key);out.push({label:d.toLocaleDateString("pt-BR",{weekday:"short"}).replace(".",""),total:rows.reduce((n,r)=>n+Number(r.total||0),0),correct:rows.reduce((n,r)=>n+Number(r.correct||0),0),errors:rows.reduce((n,r)=>n+Number(r.errors||0),0)})}}
    else if(mode==="month"){for(let i=4;i>=0;i--){const end=new Date(now);end.setHours(0,0,0,0);end.setDate(end.getDate()-i*7);const start=new Date(end);start.setDate(start.getDate()-6);const rows=questionRecords.filter(r=>{const d=new Date(String(r.date||"")+"T00:00:00");return d>=start&&d<=end});out.push({label:start.getDate()+"/"+(start.getMonth()+1),total:rows.reduce((n,r)=>n+Number(r.total||0),0),correct:rows.reduce((n,r)=>n+Number(r.correct||0),0),errors:rows.reduce((n,r)=>n+Number(r.errors||0),0)})}}
    else {for(let i=11;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1),key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"),rows=questionRecords.filter(r=>String(r.date||"").startsWith(key));out.push({label:d.toLocaleDateString("pt-BR",{month:"short"}).replace(".",""),total:rows.reduce((n,r)=>n+Number(r.total||0),0),correct:rows.reduce((n,r)=>n+Number(r.correct||0),0),errors:rows.reduce((n,r)=>n+Number(r.errors||0),0)})}}
    return out;
  };
  const renderQuestionChart=(mode="week")=>{
    const data=questionChartData(mode);
    const total=data.reduce((n,x)=>n+x.total,0),correct=data.reduce((n,x)=>n+x.correct,0),errors=data.reduce((n,x)=>n+x.errors,0);
    const acc=total?correct/total*100:0, max=Math.max(1,...data.flatMap(x=>[x.total,x.correct,x.errors])),w=900,h=310,pad={l:48,r:22,t:24,b:46},iw=w-pad.l-pad.r,ih=h-pad.t-pad.b;
    const desc=mode==="week"?"Últimos 7 dias • visão diária":mode==="month"?"Últimas 5 semanas • visão semanal":"Últimos 12 meses • visão mensal";
    const avg=data.length?total/data.length:0;
    const pts=key=>data.map((x,i)=>{const xx=pad.l+(data.length===1?iw/2:i*iw/(data.length-1)),yy=pad.t+ih-(x[key]/max)*ih;return {x:xx,y:yy,v:x[key]}}).map(p=>p.x.toFixed(1)+","+p.y.toFixed(1)).join(" ");
    const points=(key,cls)=>data.map((x,i)=>{const xx=pad.l+(data.length===1?iw/2:i*iw/(data.length-1)),yy=pad.t+ih-(x[key]/max)*ih;return '<circle class="qpoint '+cls+'" cx="'+xx+'" cy="'+yy+'" r="4.5"><title>'+esc(x.label)+': '+x[key]+'</title></circle>'}).join("");
    const labels=data.map((x,i)=>{const xx=pad.l+(data.length===1?iw/2:i*iw/(data.length-1));return '<text x="'+xx+'" y="'+(h-12)+'" text-anchor="middle">'+esc(x.label)+'</text>'}).join("");
    const grid=[0,.25,.5,.75,1].map(v=>{const y=pad.t+ih-v*ih;const value=Math.round(max*v);return '<line x1="'+pad.l+'" y1="'+y+'" x2="'+(w-pad.r)+'" y2="'+y+'"/><text class="qaxis" x="'+(pad.l-9)+'" y="'+(y+3)+'" text-anchor="end">'+value+'</text>'}).join("");
    const fillPts=pad.l+','+(pad.t+ih)+' '+pts("total")+' '+(w-pad.r)+','+(pad.t+ih);
    const insight=total===0?"Comece registrando suas questões para acompanhar sua evolução aqui.":acc>=85?"Excelente aproveitamento. Mantenha a constância e aumente o volume gradualmente.":acc>=70?"Bom desempenho. Revise principalmente os erros para transformar pontos fracos em acertos.":"Seu principal foco agora deve ser revisar os erros e identificar os assuntos que mais estão gerando dificuldades.";
    return '<div class="qchart-summary"><div class="qstat qstat-total"><span>QUESTÕES</span><strong>'+total+'</strong><small>'+desc+'</small></div><div class="qstat qstat-correct"><span>ACERTOS</span><strong>'+correct+'</strong><small>'+acc.toFixed(1).replace(".",",")+'% de aproveitamento</small></div><div class="qstat qstat-errors"><span>ERROS</span><strong>'+errors+'</strong><small>'+(total?((errors/total)*100).toFixed(1).replace(".",","):'0,0')+'% do total</small></div><div class="qstat qstat-average"><span>MÉDIA POR PERÍODO</span><strong>'+avg.toFixed(1).replace(".",",")+'</strong><small>questões</small></div></div><div class="qchart-guide"><div><b>Como interpretar</b><span>Quanto mais alta a linha, maior o volume de questões. A linha verde neon mostra seus acertos e a vermelha neon mostra seus erros.</span></div><div class="qchart-insight"><b>💡 Leitura rápida</b><span>'+insight+'</span></div></div><div class="qchart-legend"><span><i class="qdot qtotal"></i>Questões realizadas</span><span><i class="qdot qcorrect"></i>Acertos</span><span><i class="qdot qerrors"></i>Erros</span><b>'+total+' questões no período</b></div><div class="qchart-svg"><svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><defs><linearGradient id="qNeonFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#00A8FF" stop-opacity=".20"/><stop offset="100%" stop-color="#00A8FF" stop-opacity="0"/></linearGradient><filter id="qGlow"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g class="qgrid">'+grid+'</g><polygon class="qarea" points="'+fillPts+'"/><g class="qlabels">'+labels+'</g><polyline class="qline qtotal qglow" points="'+pts("total")+'"/><polyline class="qline qcorrect qglow" points="'+pts("correct")+'"/><polyline class="qline qerrors qglow" points="'+pts("errors")+'"/>'+points("total","qtotal")+points("correct","qcorrect")+points("errors","qerrors")+'</svg></div>';
  };
const dateFilter="Últimos 30 dias";
  const tableRows=(mode="subject")=>{
    if(mode==="topic"){
      return bySubject.slice(0,5).map(x=>'<tr><td><b>'+esc(x.s.name)+'</b></td><td>'+x.topics+' / '+x.s.topics.length+'</td><td>'+x.cov+'%</td><td>'+x.rs.length+'</td><td><div class="perf-progress"><i style="width:'+x.cov+'%"></i></div></td></tr>').join("");
    }
    if(mode==="sim"){
      return questionRecords.length?questionRecords.slice().sort((a,b)=>b.createdAt-a.createdAt).slice(0,8).map(r=>{const rate=Number(r.total||0)?Number(r.correct||0)/Number(r.total||0)*100:0;return '<tr><td><b>'+dateBR(r.date)+'</b></td><td>'+esc(sub(r.s)?.name||r.s||"—")+'</td><td>'+Number(r.total||0)+'</td><td>'+Number(r.correct||0)+'</td><td>'+rate.toFixed(1).replace(".",",")+"%"+'</td></tr>'}).join(""):'<tr><td colspan="5" class="perf-empty-row">Nenhum registro de questões ainda.</td></tr>';
    }
    return bySubject.slice(0,5).map(x=>'<tr><td><b>'+esc(x.s.name)+'</b></td><td>'+moneyTime(x.sec/60)+'</td><td>'+x.rs.length+'</td><td>'+x.qTotal+'</td><td>'+x.qCorrect+'</td><td>'+(x.qAcc===null?"—":x.qAcc.toFixed(1).replace(".",",")+"%")+'</td></tr>').join("");
  };
  const renderTable=(mode="subject")=>{
    const head=mode==="topic"?'<tr><th>Disciplina</th><th>Tópicos</th><th>Cobertura</th><th>Registros</th><th>Execução</th></tr>':mode==="sim"?'<tr><th>Data</th><th>Disciplina</th><th>Questões</th><th>Acertos</th><th>Aproveitamento</th></tr>':'<tr><th>Disciplina</th><th>Horas estudadas</th><th>Registros</th><th>Questões</th><th>Acertos</th><th>Aproveitamento</th></tr>';
    return '<table><thead>'+head+'</thead><tbody>'+tableRows(mode)+'</tbody></table>';
  };
  const perfInlineStyle="<style data-performance-fix>\\n#page.performance-page{display:block!important;width:100%!important;max-width:none!important;padding:0!important}\\n#page.performance-page .perf-hero{display:flex!important;align-items:center!important;justify-content:space-between!important;min-height:150px!important;margin:0 0 16px!important;padding:28px 24px!important;border:1px solid #1b5577!important;border-radius:18px!important;background:linear-gradient(110deg,#061a2d,#092c46 62%,#03121f)!important;overflow:hidden!important}\\n#page.performance-page .perf-hero-copy h1{display:block!important;font-size:42px!important;line-height:1!important;margin:8px 0!important;color:#f5fbff!important}\\n#page.performance-page .perf-hero-copy p{display:block!important;margin:0!important;color:#9fb6c8!important}\\n#page.performance-page .eyebrow{display:block!important;color:#ffd000!important;font-weight:900!important;letter-spacing:2px!important;font-size:11px!important}\\n#page.performance-page .perf-kpis{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:14px!important;margin:0 0 16px!important}\\n#page.performance-page .perf-kpi{display:flex!important;align-items:center!important;gap:14px!important;min-height:100px!important;padding:18px!important;border:1px solid #20506c!important;border-radius:16px!important;background:#071c2d!important;color:#eef8ff!important}\\n#page.performance-page .perf-kpi small,#page.performance-page .perf-kpi b,#page.performance-page .perf-kpi em{display:block!important}\\n#page.performance-page .perf-kpi small{color:#9ab0c0!important;font-size:11px!important}\\n#page.performance-page .perf-kpi b{font-size:25px!important;line-height:1.2!important;margin:5px 0!important}\\n#page.performance-page .perf-kpi em{font-style:normal!important;color:#52e878!important;font-size:10px!important}\\n#page.performance-page .perf-main-grid{display:grid!important;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)!important;gap:14px!important;margin-bottom:16px!important}\\n#page.performance-page .perf-chart,#page.performance-page .perf-donut,#page.performance-page .perf-table,#page.performance-page .perf-insight{min-width:0!important;background:#061b2b!important;border:1px solid #1b4d69!important;border-radius:18px!important;padding:18px!important}\\n#page.performance-page .panel-head{display:flex!important;justify-content:space-between!important;align-items:center!important;margin-bottom:12px!important}\\n#page.performance-page .panel-head h2{margin:0!important;font-size:17px!important;color:#edf7fc!important}\\n#page.performance-page .perf-line-chart{display:flex!important;height:220px!important}\\n#page.performance-page .perf-chart-area{position:relative!important;flex:1!important}\\n#page.performance-page .perf-ylabels{display:flex!important;flex-direction:column!important;justify-content:space-between!important;width:38px!important;color:#8299aa!important;font-size:10px!important;padding:10px 0 35px!important}\\n#page.performance-page .perf-gridlines{position:absolute!important;inset:10px 0 35px!important;background:repeating-linear-gradient(to bottom,rgba(100,150,180,.12) 0 1px,transparent 1px 45px)!important}\\n#page.performance-page .perf-xlabels{position:absolute!important;bottom:5px!important;left:0!important;right:0!important;display:flex!important;justify-content:space-between!important;color:#8da5b6!important;font-size:10px!important}\\n#page.performance-page .perf-no-data{position:absolute!important;left:50%!important;top:50%!important;transform:translate(-50%,-50%)!important;text-align:center!important;color:#9eb5c5!important;width:70%!important}\\n#page.performance-page .perf-no-data strong,#page.performance-page .perf-no-data span{display:block!important}\\n#page.performance-page .perf-no-data strong{color:#e9f5fb!important;margin:5px 0!important}\\n#page.performance-page .donut-row{display:flex!important;align-items:center!important;gap:22px!important;min-height:220px!important}\\n#page.performance-page .donut{flex:0 0 175px!important;width:175px!important;height:175px!important;border-radius:50%!important;display:grid!important;place-items:center!important}\\n#page.performance-page .donut>div{width:105px!important;height:105px!important;border-radius:50%!important;background:#061b2b!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important}\\n#page.performance-page .legend{display:grid!important;gap:10px!important;min-width:0!important}\\n#page.performance-page .legend div{display:grid!important;grid-template-columns:10px minmax(80px,1fr) auto!important;gap:8px!important;align-items:center!important}\\n#page.performance-page .qperf-panel{margin:0 0 16px!important;background:linear-gradient(145deg,#041827,#06263b 55%,#041522)!important;border:1px solid rgba(32,217,255,.35)!important;border-radius:20px!important;padding:20px!important;box-shadow:0 0 0 1px rgba(176,38,255,.08),0 0 32px rgba(0,229,255,.08),inset 0 0 28px rgba(0,229,255,.035)!important}#page.performance-page .qperf-panel .panel-head{margin-bottom:18px!important}#page.performance-page .qperf-panel h2{font-size:20px!important;letter-spacing:-.3px!important}.qperf-tabs{display:flex!important;gap:7px!important}.qperf-tabs button{border:1px solid rgba(80,150,185,.45)!important;background:rgba(5,25,40,.85)!important;color:#a9bdca!important;border-radius:11px!important;padding:9px 15px!important;font-weight:900!important;cursor:pointer!important;transition:.2s!important;box-shadow:inset 0 0 10px rgba(32,217,255,.025)!important}.qperf-tabs button:hover{border-color:#00A8FF!important;color:#e9fbff!important;box-shadow:0 0 14px rgba(32,217,255,.18)!important}.qperf-tabs button.active{background:linear-gradient(135deg,#00d9ff,#278bff)!important;color:#04121d!important;border-color:#52eaff!important;box-shadow:0 0 16px rgba(32,217,255,.42),inset 0 0 12px rgba(255,255,255,.18)!important}.qchart-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 14px}.qstat{position:relative;overflow:hidden;border:1px solid rgba(100,150,180,.22);border-radius:14px;padding:13px 14px;background:rgba(4,19,31,.72);box-shadow:inset 0 0 18px rgba(255,255,255,.015)}.qstat:after{content:\"\";position:absolute;left:0;right:0;bottom:0;height:2px;box-shadow:0 0 12px currentColor}.qstat span{display:block;font-size:9px;font-weight:900;letter-spacing:1.3px;color:#7f9aac}.qstat strong{display:block;font-size:25px;line-height:1.1;margin:5px 0;color:#f4fbff}.qstat small{display:block;font-size:10px;color:#8fa8b8}.qstat-total{color:#00A8FF}.qstat-correct{color:#39FF14}.qstat-errors{color:#FF1744}.qstat-average{color:#b026ff}.qchart-guide{display:grid;grid-template-columns:1fr 1.15fr;gap:10px;margin:0 0 12px}.qchart-guide>div{padding:10px 12px;border-radius:12px;background:rgba(6,27,43,.75);border:1px solid rgba(76,129,158,.2)}.qchart-guide b{display:block;color:#eaf7fc;font-size:10px;margin-bottom:4px}.qchart-guide span{display:block;color:#8ea8b8;font-size:10px;line-height:1.45}.qchart-insight{border-color:rgba(255,208,0,.22)!important;box-shadow:inset 3px 0 0 #ffd000}.qchart-legend{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin:4px 0 7px;color:#a9bdca;font-size:11px}.qchart-legend span{display:flex;align-items:center;gap:6px}.qchart-legend b{margin-left:auto;color:#f0f8fc}.qdot{width:9px;height:9px;border-radius:50%;display:inline-block;box-shadow:0 0 9px currentColor}.qdot.qtotal{background:#00A8FF;color:#00A8FF}.qdot.qcorrect{background:#39FF14;color:#39FF14}.qdot.qerrors{background:#FF1744;color:#FF1744}.qchart-svg{height:310px;position:relative;border-radius:14px;background:linear-gradient(180deg,rgba(0,229,255,.025),rgba(0,0,0,.05));overflow:hidden}.qchart-svg svg{width:100%;height:100%;overflow:visible}.qgrid line{stroke:rgba(130,170,195,.13);stroke-width:1}.qaxis,.qlabels text{fill:#7893a5;font-size:10px}.qarea{fill:url(#qNeonFill)}.qline{fill:none;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}.qline.qtotal{stroke:#00A8FF}.qline.qcorrect{stroke:#39FF14}.qline.qerrors{stroke:#FF1744}.qglow{filter:url(#qGlow)}.qpoint{stroke:#071725;stroke-width:2;filter:url(#qGlow)}.qpoint.qtotal{fill:#00A8FF}.qpoint.qcorrect{fill:#39FF14}.qpoint.qerrors{fill:#FF1744}#page.performance-page .perf-evolution-guide{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:10px!important;margin-top:12px!important;padding-top:12px!important;border-top:1px solid rgba(80,130,160,.16)!important}.perf-evolution-guide>div{padding:10px 12px!important;border-radius:10px!important;background:rgba(7,25,40,.62)!important;border:1px solid rgba(80,130,160,.16)!important}.perf-evolution-guide b{display:block!important;color:#eaf5fa!important;font-size:10px!important;margin-bottom:4px!important}.perf-evolution-guide span{display:block!important;color:#8ea8b8!important;font-size:9px!important;line-height:1.4!important}@media(max-width:700px){#page.performance-page .perf-evolution-guide{grid-template-columns:1fr!important}}@media(max-width:800px){.qchart-summary{grid-template-columns:repeat(2,minmax(0,1fr))}.qchart-guide{grid-template-columns:1fr}.qchart-legend b{width:100%;margin-left:0}}@media(max-width:650px){#page.performance-page .qperf-panel .panel-head{align-items:flex-start!important;flex-direction:column!important;gap:12px!important}.qperf-tabs{width:100%}.qperf-tabs button{flex:1}.qchart-svg{height:250px}}#page.performance-page .perf-toolbar{display:flex!important;gap:10px!important;align-items:center!important;margin-bottom:14px!important}\\n#page.performance-page .perf-tabs{display:flex!important;flex:1!important}\\n#page.performance-page .perf-range{height:40px!important}\\n#page.performance-page .perf-bottom-grid{display:grid!important;grid-template-columns:minmax(0,1.55fr) minmax(280px,.65fr)!important;gap:14px!important}\\n#page.performance-page .perf-table-wrap{overflow:auto!important}\\n#page.performance-page .perf-table-wrap table{width:100%!important;border-collapse:collapse!important}\\n#page.performance-page .perf-table-wrap th,#page.performance-page .perf-table-wrap td{padding:11px!important;text-align:left!important;border-bottom:1px solid rgba(80,130,160,.16)!important}\\n#page.performance-page .perf-table-wrap th{font-size:10px!important;color:#a9bdca!important}\\n#page.performance-page .perf-table-wrap td{font-size:11px!important;color:#e4f0f6!important}\\n#page.performance-page .perf-progress{height:7px!important;background:#193246!important;border-radius:9px!important;overflow:hidden!important}\\n#page.performance-page .perf-progress i{display:block!important;height:100%!important;background:#1fe46b!important;border-radius:9px!important}\\n@media(max-width:1100px){#page.performance-page .perf-kpis{grid-template-columns:repeat(2,minmax(0,1fr))!important}#page.performance-page .perf-main-grid,#page.performance-page .perf-bottom-grid{grid-template-columns:1fr!important}}\\n@media(max-width:650px){#page.performance-page .perf-kpis{grid-template-columns:1fr!important}#page.performance-page .perf-toolbar{flex-wrap:wrap!important}#page.performance-page .perf-tabs{width:100%!important;overflow:auto!important}.performance-page .perf-hero-copy h1{font-size:34px!important}.performance-page .donut-row{flex-direction:column!important}}\\n</style>";
  c.innerHTML=
  perfInlineStyle+
  '<div class="perf-hero"><div class="perf-hero-copy"><span class="eyebrow">INTELIGÊNCIA DE ESTUDO</span><h1>Desempenho</h1><p>Acompanhe sua evolução, identifique pontos fortes e o que precisa reforçar.</p></div><div class="perf-hero-mark">↗</div></div>'+
  '<div class="perf-kpis"><div class="perf-kpi blue"><span class="perf-icon">◷</span><div><small>Tempo total de estudo</small><b>'+moneyTime(totalSec/60)+'</b><em>'+(timeTrend===null?'—':(timeTrend>=0?"+":"")+timeTrend)+'% <span>vs. mês anterior</span></em></div></div>'+
  '<div class="perf-kpi gold"><span class="perf-icon">▱</span><div><small>Registros de estudo</small><b>'+records.length+'</b><em>sessões registradas</em></div></div>'+
  '<div class="perf-kpi green"><span class="perf-icon">◎</span><div><small>Disciplinas estudadas</small><b>'+studiedSubjects+' de '+D.subjects.length+'</b><em>'+coverage+'% do edital coberto</em></div></div>'+
  '<div class="perf-kpi purple"><span class="perf-icon">▥</span><div><small>Média geral de acertos</small><b>'+(avgAcc===null?'—':avgAcc.toFixed(1).replace(".",",")+'%')+'</b><em>'+totalQuestions+' questões · '+totalCorrect+' acertos · '+totalErrors+' erros</em></div></div></div>'+
  '<div class="perf-main-grid"><section class="panel perf-chart"><div class="panel-head"><div><h2>📈 Evolução dos estudos</h2><small class="perf-chart-subtitle">Cada ponto representa um registro · 50% tempo de estudo + 50% questões resolvidas</small></div><span class="perf-badge">'+(validPerformance.length?"Índice atual: "+validPerformance[validPerformance.length-1].rate.toFixed(0)+"%":"—")+'</span></div><div class="perf-line-chart"><div class="perf-ylabels"><span>100%</span><span>75%</span><span>50%</span></div><div class="perf-chart-area"><div class="perf-gridlines"></div>'+(validPerformance.length?'<svg viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true"><defs><filter id="perfNeonGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><polyline points="'+perfPoints+'" fill="none" stroke="#ffd000" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><polyline points="'+perfPoints+'" fill="none" stroke="rgba(255,208,0,.18)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>'+performanceTimeline.map((m,i)=>{const x=20+i*(575-20)/Math.max(1,performanceTimeline.length-1);const y=Math.max(35,Math.min(165,165-(m.rate/100)*130));return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="4.5" fill="#ffd000" filter="url(#perfNeonGlow)"><title>'+esc(m.label)+' · Índice '+m.rate.toFixed(1).replace(".",",")+"% · "+moneyTime(m.cumulativeSec/60)+" estudadas · "+m.cumulativeQuestions+" questões acumuladas</title></circle>';}).join("")+perfPointLabels+'</svg>':'<div class="perf-no-data"><b>ⓘ</b><strong>Sem dados de questões</strong><span>Registre questões para visualizar sua evolução de desempenho.</span></div>')+'<div class="perf-xlabels">'+performanceTimeline.map(x=>'<span>'+esc(x.label)+'</span>').join("")+'</div></div></div></section>'+
  '<section class="panel perf-donut"><div class="panel-head"><div><h2>◷ Distribuição do tempo</h2></div></div><div class="donut-row"><div class="donut" style="background:conic-gradient('+conic+')"><div><b>'+moneyTime(totalSec/60)+'</b><span>Total</span></div></div><div class="legend">'+(donut.length?donut.map((x,i)=>'<div><i class="dot '+palette[i]+'"></i><span>'+esc(x.s.name)+'</span><b>'+Math.round(x.sec/donutTotal*100)+'% <small>('+moneyTime(x.sec/60)+')</small></b></div>').join(""):'<div class="perf-muted">Nenhum tempo registrado ainda.</div>')+'</div></div><div class="perf-evolution-guide"><div><b>🟡 Índice de evolução</b><span>Combina tempo estudado e questões resolvidas.</span></div><div><b>⏱️ Tempo de estudo</b><span>Mostra o tempo acumulado até cada registro.</span></div><div><b>📝 Questões resolvidas</b><span>Mostra o total acumulado até cada registro.</span></div></div></section></div>'+
  '<section class="panel qperf-panel"><div class="panel-head"><div><span class="section-kicker">DESEMPENHO POR QUESTÕES</span><h2>Questões, acertos e erros</h2><p class="muted">Acompanhe sua evolução por período.</p></div><div class="qperf-tabs"><button class="active" data-qchart="week">Semanal</button><button data-qchart="month">Mensal</button><button data-qchart="year">Anual</button></div></div><div id="question-performance-chart">'+renderQuestionChart("week")+'</div></section>'+'<div class="perf-toolbar"><div class="perf-tabs"><button class="active" data-perf-tab="subject">▱ &nbsp;Por disciplina</button><button data-perf-tab="topic">☷ &nbsp;Por assunto</button><button data-perf-tab="sim">▤ &nbsp;Por simulado</button><button data-perf-tab="month">↗ &nbsp;Evolução mensal</button></div><select class="perf-range"><option>'+dateFilter+'</option><option>Últimos 7 dias</option><option>Últimos 90 dias</option></select><button class="btn perf-refresh" data-action="perf-refresh">↻</button></div>'+
  '<div class="perf-bottom-grid"><section class="panel perf-table"><div class="panel-head"><div><h2 class="perf-table-title">Por disciplina</h2></div></div><div class="perf-table-wrap" id="perf-table-wrap">'+renderTable("subject")+'</div></section>'+
  '<aside class="panel perf-insight"><div class="panel-head"><div><h2>◉ Análise rápida</h2></div></div><div class="insight positive"><span>✓</span><div><b>Ponto forte</b><p>'+(strongest?strongest.qTotal?esc(strongest.s.name)+" ("+strongest.qAcc.toFixed(1).replace(".",",")+"% em "+strongest.qTotal+" questões).":esc(strongest.s.name)+" ("+strongest.cov+"% de cobertura).":"Registre questões para identificar.")+'</p></div></div><div class="insight warning"><span>!</span><div><b>Atenção</b><p>'+(weakest?weakest.qTotal?esc(weakest.s.name)+" ("+weakest.qAcc.toFixed(1).replace(".",",")+"% em "+weakest.qTotal+" questões).":esc(weakest.s.name)+" ("+weakest.cov+"% de cobertura).":"Ainda não há dados suficientes.")+'</p></div></div><div class="insight info"><span>↗</span><div><b>Evolução</b><p>'+(trend!==null?(trend>0?"Seu aproveitamento subiu "+trend+" ponto"+(Math.abs(trend)===1?"":"s")+" percentuais no último mês.":trend<0?"Seu aproveitamento caiu "+Math.abs(trend)+" ponto"+(Math.abs(trend)===1?"":"s")+" percentuais no último mês.":"Seu aproveitamento permaneceu estável no último mês."):"Registre questões em pelo menos dois meses para acompanhar a evolução.")+'</p></div></div></aside></div>';
  const qchartRoot=$("#question-performance-chart",c),qchartTabs=$$("[data-qchart]",c);qchartTabs.forEach(btn=>btn.onclick=()=>{qchartTabs.forEach(x=>x.classList.remove("active"));btn.classList.add("active");qchartRoot.innerHTML=renderQuestionChart(btn.dataset.qchart)});
   const tabs=$$("[data-perf-tab]",c), wrap=$("#perf-table-wrap",c), title=$(".perf-table-title",c);
  tabs.forEach(btn=>btn.onclick=()=>{tabs.forEach(x=>x.classList.remove("active"));btn.classList.add("active");const m=btn.dataset.perfTab;if(m==="month"){title.textContent="Evolução mensal";wrap.innerHTML='<div class="perf-month-list">'+months.map(x=>'<div><b>'+esc(x.label)+'</b><span>'+moneyTime(x.sec/60)+'</span><i><em style="width:'+Math.max(2,x.sec/maxMonth*100)+'%"></em></i></div>').join("")+'</div>'}else{title.textContent=m==="topic"?"Por assunto":m==="sim"?"Por simulado":"Por disciplina";wrap.innerHTML=renderTable(m)}});
  const refresh=c.querySelector('[data-action="perf-refresh"]');if(refresh)refresh.onclick=()=>{render();toast("Desempenho atualizado.")};
}
function config(c){
c.innerHTML='<div class="page-head"><div><span class="eyebrow">CONFIGURAÇÕES</span><h1>Metas e prova</h1><p>Defina os parâmetros que orientam o plano e a contagem regressiva.</p></div></div><div class="settings"><section class="panel"><div class="panel-head"><div><span class="section-kicker">OBJETIVO</span><h2>Minha preparação</h2></div></div><div class="setting-row"><div><b>Data da prova</b><span>Atualiza automaticamente os dias restantes.</span></div><input id="set-exam" type="date" value="'+esc(db.settings.examDate)+'"></div><div class="setting-row"><div><b>Meta diária</b><span>Minutos líquidos por dia.</span></div><input id="set-day" type="number" min="0" value="'+db.settings.dailyGoal+'"></div><div class="setting-row"><div><b>Meta semanal</b><span>Usada para distribuir o plano por peso.</span></div><input id="set-week" type="number" min="0" value="'+db.settings.weeklyGoal+'"></div><div class="setting-row"><div><b>Meta mensal</b><span>Referência para o dashboard.</span></div><input id="set-month" type="number" min="0" value="'+db.settings.monthlyGoal+'"></div><div class="form-actions"><button class="btn btn-primary" data-action="save-settings">Salvar configurações</button></div></section><section class="panel"><div class="panel-head"><div><span class="section-kicker">REFERÊNCIA</span><h2>Concurso</h2></div></div><div class="setting-row"><div><b>Edital</b><span>'+esc(D.edital)+'</span></div><strong>Cebraspe</strong></div><div class="setting-row"><div><b>Prova objetiva</b><span>'+D.prova.itens+' itens · '+D.prova.duracao+'</span></div><strong>C/E</strong></div><div class="setting-row"><div><b>Blocos</b><span>55 + 30 + 35 itens</span></div><strong>120</strong></div><div class="notice">O edital oficial é a fonte de referência. O PRF JUCA organiza sua rotina; não substitui publicações oficiais.</div></section></div>';
const b=c.querySelector('[data-action="save-settings"]');b.onclick=()=>{db.settings.examDate=$("#set-exam").value;db.settings.dailyGoal=Math.max(0,Number($("#set-day").value)||0);db.settings.weeklyGoal=Math.max(0,Number($("#set-week").value)||0);db.settings.monthlyGoal=Math.max(0,Number($("#set-month").value)||0);saveDB();toast("Configurações salvas.");render()}
}
let timerAudioCtx=null,intervalSiren={master:null,osc1:null,osc2:null,noise:null,noiseGain:null,keepAlive:null,timer:null,phaseTimer:null,startedAt:0,phase:"normal"},intervalAlarmWorker=null;
function ensureTimerAudio(){try{if(!timerAudioCtx)timerAudioCtx=new(window.AudioContext||window.webkitAudioContext)();if(timerAudioCtx.state==="suspended")timerAudioCtx.resume();return timerAudioCtx}catch(e){console.warn("JUCA MENTOR: áudio do temporizador indisponível",e);return null}}
function stopIntervalSiren(){
  const x=intervalSiren;
  try{if(x.timer)clearInterval(x.timer)}catch(e){}
  try{if(x.phaseTimer)clearTimeout(x.phaseTimer)}catch(e){}
  [x.osc1,x.osc2,x.noise,x.keepAlive].forEach(n=>{try{n?.stop()}catch(e){}});
  [x.master,x.noiseGain,x.keepAlive].forEach(n=>{try{n?.disconnect()}catch(e){}});
  intervalSiren={master:null,osc1:null,osc2:null,noise:null,noiseGain:null,keepAlive:null,timer:null,phaseTimer:null,startedAt:0,phase:"normal"};
}
function stopTimerAudio(){stopIntervalSiren();try{if(timerAudioCtx)timerAudioCtx.close()}catch(e){}timerAudioCtx=null}
function setSirenSweep(speed){
  const x=intervalSiren,ctx=timerAudioCtx;if(!x.osc1||!x.osc2||!ctx)return;
  const now=ctx.currentTime;
  const high=speed==="normal"?1120:1280;
  const low=speed==="normal"?560:680;
  const dur=speed==="normal"?0.72:0.24;
  const mid=speed==="normal"?0.36:0.12;
  [x.osc1,x.osc2].forEach((osc,i)=>{
    const offset=i?80:0;
    osc.frequency.cancelScheduledValues(now);
    osc.frequency.setValueAtTime(i?low+offset:high+offset,now);
    osc.frequency.linearRampToValueAtTime(i?high+offset:low+offset,now+mid);
    osc.frequency.linearRampToValueAtTime(i?low+offset:high+offset,now+dur);
  });
}
function startDisplacementPhase(){
  const x=intervalSiren,ctx=timerAudioCtx;if(!x.osc1||!ctx)return;
  x.phase="deslocamento";
  const now=ctx.currentTime;
  x.master.gain.cancelScheduledValues(now);
  x.master.gain.setValueAtTime(0.15,now);
  try{if(x.timer)clearInterval(x.timer)}catch(e){}
  setSirenSweep("deslocamento");
  x.timer=setInterval(()=>setSirenSweep("deslocamento"),240);
}
function playIntervalAlert(){
  if(intervalSiren.osc1)return;
  const ctx=ensureTimerAudio();if(!ctx)return;
  const start=ctx.currentTime;
  const keepAlive=intervalSiren.keepAlive||null;
  const master=ctx.createGain();
  const osc1=ctx.createOscillator(),osc2=ctx.createOscillator();
  const noise=ctx.createBufferSource(),noiseGain=ctx.createGain();
  const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1);
  noise.buffer=buffer;noise.loop=true;
  intervalSiren={master,osc1,osc2,noise,noiseGain,keepAlive,timer:null,phaseTimer:null,startedAt:Date.now(),phase:"normal"};
  master.gain.setValueAtTime(0.30,start);
  master.connect(ctx.destination);
  osc1.type="sawtooth";osc2.type="square";
  osc1.connect(master);osc2.connect(master);
  osc2.detune.value=7;
  noiseGain.gain.setValueAtTime(0.012,start);
  noise.connect(noiseGain);noiseGain.connect(master);
  osc1.start(start);osc2.start(start);noise.start(start);
  setSirenSweep("normal");
  intervalSiren.timer=setInterval(()=>setSirenSweep("normal"),720);
  intervalSiren.phaseTimer=setTimeout(()=>{
    if(intervalSiren.osc1!==osc1)return;
    startDisplacementPhase();
  },50000);
}
function stopIntervalAlarmWorker(){try{intervalAlarmWorker?.postMessage({type:"stop"})}catch(e){}try{intervalAlarmWorker?.terminate()}catch(e){}intervalAlarmWorker=null}
function startIntervalAlarmWorker(){
  stopIntervalAlarmWorker();
  try{
    const code='let id=null;self.onmessage=e=>{const m=e.data||{};if(m.type==="start"){if(id)clearInterval(id);const started=Number(m.startedAt)||Date.now(),every=Math.max(1,Number(m.every)||60);id=setInterval(()=>{const elapsed=Math.max(0,Math.floor((Date.now()-started)/1000));const mark=Math.floor(elapsed/every);if(mark>0)self.postMessage({type:"mark",mark,elapsed})},500)}else if(m.type==="stop"){if(id)clearInterval(id);id=null}};';
    const blob=new Blob([code],{type:"application/javascript"});
    intervalAlarmWorker=new Worker(URL.createObjectURL(blob));
    const started=Number(timer.alarmStartedAt)||Date.now();
    const every=Math.max(1,Math.round(Number(timer.intervalMinutes)||25))*60;
    intervalAlarmWorker.onmessage=e=>{
      const m=e.data||{};
      if(m.type==="mark"&&timer.intervalEnabled&&m.mark>(Number(timer.alarmLastMark)||0)){
        timer.alarmLastMark=m.mark;
        playIntervalAlert();
        toast("🔊 Sonorizador: "+Math.round(m.elapsed/60)+" min.");
        saveTimer();
      }
    };
    intervalAlarmWorker.postMessage({type:"start",startedAt:started,every});
  }catch(e){console.warn("JUCA MENTOR: worker do sonorizador indisponível.",e)}
}
function resetIntervalAlarm(){timer.alarmStartedAt=0;timer.alarmLastMark=0;stopIntervalAlarmWorker();stopIntervalSiren()}
function startIntervalAlarm(){
  if(!timer.intervalEnabled){resetIntervalAlarm();return}
  timer.alarmStartedAt=Date.now();
  timer.alarmLastMark=0;
  stopIntervalSiren();
  const ctx=ensureTimerAudio();
  if(ctx){
    try{
      const keep=ctx.createOscillator(),gain=ctx.createGain();
      gain.gain.setValueAtTime(0.000001,ctx.currentTime);
      keep.connect(gain);gain.connect(ctx.destination);keep.start();
      intervalSiren.keepAlive=keep;
      intervalSiren.noiseGain=intervalSiren.noiseGain||null;
    }catch(e){}
  }
  startIntervalAlarmWorker();
}
function checkTimerIntervalAlert(){if(!timer.intervalEnabled)return;const started=Number(timer.alarmStartedAt)||0;if(!started){startIntervalAlarm();return}const every=Math.max(1,Math.round(Number(timer.intervalMinutes)||25))*60;const elapsed=Math.max(0,Math.floor((Date.now()-started)/1000));const mark=Math.floor(elapsed/every);if(mark>0&&mark>(Number(timer.alarmLastMark)||0)){timer.alarmLastMark=mark;playIntervalAlert();toast("🔊 Sonorizador: "+Math.round(elapsed/60)+" min.");saveTimer()}}
function playPoliceAlarm(){
  const ctx=ensureTimerAudio();if(!ctx)return;
  const master=ctx.createGain();master.gain.setValueAtTime(0.0001,ctx.currentTime);master.gain.exponentialRampToValueAtTime(0.22,ctx.currentTime+0.08);master.connect(ctx.destination);
  const start=ctx.currentTime,total=12;
  const osc=ctx.createOscillator();osc.type="sawtooth";osc.connect(master);osc.start(start);osc.stop(start+total+0.3);
  for(let i=0;i<7;i++){const t=start+i*0.85;osc.frequency.setValueAtTime(620,t);osc.frequency.linearRampToValueAtTime(1080,t+0.42);osc.frequency.linearRampToValueAtTime(620,t+0.84)}
  const p2=start+6;
  for(let i=0;i<18;i++){const t=p2+i*0.32;osc.frequency.setValueAtTime(i%2?1180:760,t);osc.frequency.linearRampToValueAtTime(i%2?760:1180,t+0.16)}
  for(let i=0;i<3;i++){const b=ctx.createOscillator(),g=ctx.createGain(),t=start+12.15+i*0.28;b.type="square";b.frequency.setValueAtTime(1350,t);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.18,t+0.015);g.gain.exponentialRampToValueAtTime(0.0001,t+0.14);b.connect(g);g.connect(ctx.destination);b.start(t);b.stop(t+0.16)}
  master.gain.setValueAtTime(0.22,start+12);master.gain.exponentialRampToValueAtTime(0.0001,start+12.5);
  setTimeout(()=>{try{master.disconnect()}catch(e){}},14000);
}
function completeCountdown(){
  const subject=timer.subject||D.subjects[0]?.id||"",sec=Math.max(1,timerStudySeconds()),duration=Math.max(1,Number(timer.duration)||Math.round((Number(timer.countdownMinutes)||25)*60));
  timer={running:false,paused:false,subject,startedAt:0,elapsed:0,mode:"countdown",countdownMinutes:Math.max(1,Math.round(duration/60)),remaining:0,duration:duration,minimized:false};
  saveTimer();renderTimer();playPoliceAlarm();toast("Tempo concluído! A sirene foi acionada.");openTimerRecord(sec);
}
function renderTimer(){
const root=$("#timer-root");if(!root)return;
root.innerHTML='<style id="juca-timer-style">.timer-mode{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}.timer-mode button{border:1px solid rgba(0,229,255,.22);background:rgba(5,20,33,.78);color:#9db4c2;border-radius:10px;padding:9px 10px;font-weight:800;cursor:pointer}.timer-mode button.active{color:#06131d;background:linear-gradient(135deg,#00e5ff,#1685ff);box-shadow:0 0 18px rgba(0,229,255,.35)}.timer-countdown{margin:10px 0;padding:10px;border:1px solid rgba(255,208,0,.25);border-radius:12px;background:rgba(20,25,12,.38)}.timer-countdown label{display:block;font-size:10px;font-weight:900;letter-spacing:1px;color:#a9bdca;margin-bottom:6px}.timer-countdown input{width:100%;box-sizing:border-box;background:#071725;border:1px solid rgba(255,208,0,.28);color:#f5fbff;border-radius:9px;padding:10px;font-size:18px;font-weight:900;outline:none}.timer-countdown input:focus{border-color:#ffd000;box-shadow:0 0 14px rgba(255,208,0,.22)}.timer-countdown small{display:block;margin-top:6px;color:#849dac;font-size:10px}.timer-alarm-note{font-size:10px;color:#8fa8b8;line-height:1.4;margin-top:8px}.timer-alarm-note b{color:#00e5ff}.timer-interval{margin:10px 0;padding:11px;border:1px solid rgba(0,229,255,.22);border-radius:12px;background:linear-gradient(135deg,rgba(0,229,255,.07),rgba(5,20,33,.62))}.timer-interval-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.timer-interval-title{font-size:11px;font-weight:950;letter-spacing:.7px;color:#eafcff}.timer-interval-sub{display:block;margin-top:3px;font-size:10px;color:#819aaa;line-height:1.35}.timer-interval-toggle{display:flex;align-items:center;gap:8px;cursor:pointer;white-space:nowrap}.timer-interval-toggle input{accent-color:#00e5ff;width:17px;height:17px}.timer-interval-fields{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end;margin-top:9px}.timer-interval-fields label{display:block;font-size:9px;font-weight:900;letter-spacing:1px;color:#8ea8b8}.timer-interval-fields input{width:100%;box-sizing:border-box;margin-top:5px;background:#071725;border:1px solid rgba(0,229,255,.25);color:#f5fbff;border-radius:9px;padding:9px;font-size:16px;font-weight:900;outline:none}.timer-interval-fields input:focus{border-color:#00e5ff;box-shadow:0 0 14px rgba(0,229,255,.22)}.timer-interval-presets{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}.timer-interval-presets button{border:1px solid rgba(0,229,255,.22);background:#071725;color:#9fc0cf;border-radius:7px;padding:5px 8px;font-size:9px;font-weight:900;cursor:pointer}.timer-interval-presets button:hover{border-color:#00e5ff;color:#00e5ff;box-shadow:0 0 10px rgba(0,229,255,.18)}.timer-interval-status{margin-top:10px;padding:9px 10px;border-radius:9px;background:rgba(0,229,255,.055);border:1px solid rgba(0,229,255,.16);display:flex;align-items:center;justify-content:space-between;gap:8px}.timer-interval-status .status-main{display:flex;align-items:center;gap:7px;min-width:0}.timer-interval-dot{width:8px;height:8px;border-radius:50%;background:#536875;flex:0 0 auto}.timer-interval-status.active .timer-interval-dot{background:#00e5ff;box-shadow:0 0 10px #00e5ff;animation:jucaPulse 1.4s infinite}.timer-interval-status .status-label{font-size:9px;font-weight:900;letter-spacing:.6px;color:#8fa8b8}.timer-interval-status.active .status-label{color:#c9faff}.timer-interval-next{font-size:12px;font-weight:950;color:#f5fbff;font-variant-numeric:tabular-nums;white-space:nowrap}.timer-interval-progress{height:3px;margin-top:7px;border-radius:99px;background:rgba(255,255,255,.07);overflow:hidden}.timer-interval-progress>i{display:block;height:100%;width:0;background:#00e5ff;box-shadow:0 0 8px rgba(0,229,255,.7);transition:width .2s linear}.timer-interval-flash{animation:jucaAlarmFlash .8s ease}.timer-interval-hint{display:block;margin-top:5px;font-size:9px;color:#718996}.timer .clock{font-variant-numeric:tabular-nums}@keyframes jucaPulse{50%{opacity:.35;transform:scale(.72)}}@keyframes jucaAlarmFlash{0%,100%{box-shadow:none}35%{box-shadow:0 0 22px rgba(0,229,255,.45)}}</style><div class="timer '+(timer.minimized?"minimized":"")+'" id="study-timer"><div class="timer-mini">◷</div><div class="timer-head"><div class="timer-title"><b>'+((timer.mode==="countdown")?"TEMPORIZADOR":"CRONÔMETRO LÍQUIDO")+'</b><small>'+((timer.mode==="countdown")?"contagem regressiva com alerta sonoro":"disponível em todas as abas")+'</small></div><div class="timer-head-actions"><button class="btn btn-icon btn-sm" data-timer="min">−</button><button class="btn btn-sm" data-timer="close">PRF</button></div></div><div class="timer-body"><select id="timer-sub">'+D.subjects.map(s=>'<option value="'+s.id+'" '+(s.id===timer.subject?"selected":"")+'>'+esc(s.name)+'</option>').join("")+'</select><div class="timer-mode"><button class="'+(timer.mode!=="countdown"?"active":"")+'" data-timer="mode-stopwatch">Cronômetro</button><button class="'+(timer.mode==="countdown"?"active":"")+'" data-timer="mode-countdown">Temporizador</button></div>'+(timer.mode==="countdown"?'<div class="timer-countdown"><label>MINUTOS</label><input id="timer-minutes" type="number" min="1" max="1440" step="1" value="'+Math.max(1,Math.round(Number(timer.countdownMinutes)||25))+'"><small>Ao chegar a 00:00, o JUCA toca uma sirene de viatura: primeiro o padrão comum e depois um padrão mais rápido de deslocamento.</small></div>':'')+(timer.mode==="stopwatch"?'<div class="timer-interval"><div class="timer-interval-head"><div><div class="timer-interval-title">🔊 AVISAR INTERVALOS</div><span class="timer-interval-sub">Marque um tempo e o sonorizador emitirá um alerta sonoro a cada intervalo.</span></div><label class="timer-interval-toggle"><input id="timer-interval-enabled" type="checkbox" '+(timer.intervalEnabled?'checked':'')+'> Ativar</label></div><div class="timer-interval-fields"><div><label>INTERVALO EM MINUTOS</label><input id="timer-interval-minutes" type="number" min="1" max="1440" step="1" value="'+Math.max(1,Math.round(Number(timer.intervalMinutes)||25))+'"></div><div class="timer-interval-presets"><button type="button" data-interval-preset="15">15 min</button><button type="button" data-interval-preset="25">25 min</button><button type="button" data-interval-preset="30">30 min</button><button type="button" data-interval-preset="50">50 min</button><button type="button" data-interval-preset="60">60 min</button></div></div><div class="timer-interval-status '+(timer.intervalEnabled?'active':'')+'" id="timer-interval-status"><div class="status-main"><span class="timer-interval-dot"></span><span class="status-label">'+(timer.intervalEnabled?'SINALIZADOR ATIVO':'SINALIZADOR DESATIVADO')+'</span></div><strong class="timer-interval-next" id="timer-interval-next">'+(timer.intervalEnabled?'--:--':'Pronto para ativar')+'</strong></div><div class="timer-interval-progress"><i id="timer-interval-progress"></i></div><span class="timer-interval-hint">O aviso toca no intervalo definido e reinicia a contagem automaticamente.</span></div>':'')+'<div class="clock">'+secTime(timerSeconds())+'</div><div class="timer-actions">'+(timer.running&&!timer.paused?'<button class="btn" data-timer="pause">Pausar</button>':timer.running&&timer.paused?'<button class="btn btn-primary" data-timer="resume">Continuar</button>':'<button class="btn btn-primary" data-timer="start">Iniciar</button>')+'<button class="btn btn-primary" data-timer="finish">Finalizar</button><button class="btn btn-danger" data-timer="reset">Zerar</button></div><p class="timer-note">Finalizar abre o registro com o tempo líquido. '+(timer.mode==="countdown"?"O temporizador não substitui o cronômetro: os dois modos permanecem disponíveis.":"O sonorizador funciona de forma independente do cronômetro.")+'</p><p class="timer-alarm-note">🔊 <b>Alerta sonoro:</b> sirene sintetizada localmente pelo navegador.</p></div></div>';
const el=$("#study-timer");if(timer.minimized){el.onclick=e=>{if(!e.target.closest("button")){timer.minimized=false;saveTimer();renderTimer()}}}
// Controles do timer via delegação no document.

$("#timer-sub",el).onchange=e=>{timer.subject=e.target.value;saveTimer()};
const mins=$("#timer-minutes",el);
if(mins)mins.onchange=e=>{if(timer.running)return;timer.countdownMinutes=Math.min(1440,Math.max(1,Math.round(Number(e.target.value)||25)));timer.remaining=timer.countdownMinutes*60;timer.duration=timer.countdownMinutes*60;saveTimer();renderTimer()};
const intervalEnabled=$("#timer-interval-enabled",el),intervalMinutes=$("#timer-interval-minutes",el);
if(intervalEnabled)intervalEnabled.onchange=e=>{timer.intervalEnabled=!!e.target.checked;if(timer.intervalEnabled)startIntervalAlarm();else resetIntervalAlarm();saveTimer();renderTimer()};
if(intervalMinutes)intervalMinutes.onchange=e=>{timer.intervalMinutes=Math.min(1440,Math.max(1,Math.round(Number(e.target.value)||25)));resetIntervalAlarm();if(timer.intervalEnabled)startIntervalAlarm();saveTimer();renderTimer()};el.querySelectorAll("[data-interval-preset]").forEach(b=>b.onclick=e=>{timer.intervalMinutes=Math.min(1440,Math.max(1,Math.round(Number(b.dataset.intervalPreset)||25)));resetIntervalAlarm();if(timer.intervalEnabled)startIntervalAlarm();saveTimer();renderTimer()});
// Liga os controles diretamente no DOM atual. Isso evita depender da delegação global e garante que Iniciar/Pausar/Continuar/Zerar/Finalizar respondam mesmo após re-renderizações.
el.querySelectorAll("[data-timer]").forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();timerAction(b.dataset.timer)});

}
function updateIntervalIndicator(){
  if(timer.mode!=="stopwatch")return;
  const box=document.querySelector("#timer-interval-status"),next=document.querySelector("#timer-interval-next"),bar=document.querySelector("#timer-interval-progress");
  if(!box||!next||!bar)return;
  if(!timer.intervalEnabled){box.classList.remove("active","timer-interval-flash");next.textContent="Pronto para ativar";bar.style.width="0%";return}
  box.classList.add("active");
  const every=Math.max(1,Math.round(Number(timer.intervalMinutes)||25))*60;
  const started=Number(timer.alarmStartedAt)||0;
  if(!started){next.textContent="Iniciando…";bar.style.width="0%";return}
  const elapsed=Math.max(0,Math.floor((Date.now()-started)/1000));
  const rem=every-(elapsed%every);
  const mm=String(Math.floor(rem/60)).padStart(2,"0"),ss=String(rem%60).padStart(2,"0");
  next.textContent=mm+":"+ss;
  bar.style.width=Math.min(100,Math.max(0,((elapsed%every)/every)*100))+"%";
}
document.addEventListener("visibilitychange",()=>{
  if(timerAudioCtx){
    try{if(timerAudioCtx.state==="suspended")timerAudioCtx.resume()}catch(e){}
  }
  if(timer.intervalEnabled)checkTimerIntervalAlert();
});
window.addEventListener("pageshow",()=>{
  if(timerAudioCtx){try{if(timerAudioCtx.state==="suspended")timerAudioCtx.resume()}catch(e){}}
  if(timer.intervalEnabled)checkTimerIntervalAlert();
});
function updateTimerClock(){
  const cl=document.querySelector("#study-timer .clock");
  if(timer.running&&!timer.paused){
    const seconds=timerSeconds();
    if(cl)cl.textContent=secTime(seconds);
    if(timer.mode==="countdown"&&seconds<=0)completeCountdown();
  }else if(cl){
    cl.textContent=secTime(timerSeconds());
  }
  checkTimerIntervalAlert();
  updateIntervalIndicator();
  timerTick=(window.requestAnimationFrame||((fn)=>window.setTimeout(fn,100)))(updateTimerClock);
}
function startTimerClockLoop(){
  if(timerTick!==null)return;
  timerTick=(window.requestAnimationFrame||((fn)=>window.setTimeout(fn,100)))(updateTimerClock);
}
function timerAction(a){
if(a==="min"){timer.minimized=!timer.minimized;saveTimer();renderTimer();return}
if(a==="close"){timer.minimized=true;saveTimer();renderTimer();return}
if(a==="mode-stopwatch"){if(timer.running)return toast("Pause ou finalize o temporizador antes de trocar o modo.");timer.mode="stopwatch";timer.remaining=0;timer.duration=0;saveTimer();renderTimer();return}
if(a==="mode-countdown"){if(timer.running)return toast("Pause ou finalize o cronômetro antes de trocar o modo.");timer.mode="countdown";timer.countdownMinutes=Math.max(1,Math.round(Number(timer.countdownMinutes)||25));timer.remaining=timer.countdownMinutes*60;timer.duration=timer.remaining;saveTimer();renderTimer();return}
if(a==="start")startTimer();if(a==="pause")pauseTimer();if(a==="resume")resumeTimer();if(a==="reset")resetTimer();if(a==="finish")finishTimer()
}
function startTimer(){
timer.subject=timer.subject||D.subjects[0]?.id||"";
ensureTimerAudio();
if(timer.mode==="countdown"){const minutes=Math.min(1440,Math.max(1,Math.round(Number(timer.countdownMinutes)||25)));if(!timer.remaining||timer.remaining<=0){timer.remaining=minutes*60;timer.duration=minutes*60}timer.countdownMinutes=Math.max(1,Math.round((timer.duration||minutes*60)/60))}else{timer.elapsed=Math.max(0,Number(timer.elapsed)||0)}
timer.running=true;timer.paused=false;timer.startedAt=Date.now();timer.minimized=false;
if(timer.mode==="stopwatch"&&timer.intervalEnabled)timer.intervalLastMark=Math.floor(timerSeconds()/(Math.max(1,Math.round(Number(timer.intervalMinutes)||25))*60));
saveTimer();renderTimer();toast(timer.mode==="countdown"?"Temporizador iniciado.":(timer.intervalEnabled?"Cronômetro iniciado com alerta de intervalo.":"Cronômetro iniciado."))
}
function pauseTimer(){
if(timer.mode==="countdown")timer.remaining=timerSeconds();else timer.elapsed=timerSeconds();
timer.running=true;timer.paused=true;saveTimer();renderTimer();toast("Cronômetro pausado.")
}
function resumeTimer(){
if(timer.mode==="countdown"&&timerSeconds()<=0)return startTimer();
timer.startedAt=Date.now();timer.running=true;timer.paused=false;timer.elapsed=Math.max(0,Number(timer.elapsed)||0);ensureTimerAudio();saveTimer();renderTimer();toast("Cronômetro retomado.")
}
function resetTimer(){
if(!confirm("Zerar o cronômetro? O tempo atual será perdido."))return;
const subject=timer.subject||D.subjects[0]?.id||"",mode=timer.mode==="countdown"?"countdown":"stopwatch",minutes=Math.max(1,Math.round(Number(timer.countdownMinutes)||25));
timer={running:false,paused:false,subject,startedAt:0,elapsed:0,mode,countdownMinutes:minutes,remaining:mode==="countdown"?minutes*60:0,duration:mode==="countdown"?minutes*60:0,minimized:false,intervalEnabled:!!timer.intervalEnabled,intervalMinutes:Math.max(1,Math.round(Number(timer.intervalMinutes)||25)),intervalLastMark:0,alarmStartedAt:0,alarmLastMark:0};
saveTimer();renderTimer();stopTimerAudio();toast("Cronômetro zerado.")
}
function finishTimer(){
const sec=Math.max(0,Math.floor(timerStudySeconds())),subject=timer.subject||D.subjects[0]?.id||"";
timer={running:false,paused:false,subject,startedAt:0,elapsed:0,mode:timer.mode==="countdown"?"countdown":"stopwatch",countdownMinutes:Math.max(1,Math.round(Number(timer.countdownMinutes)||25)),remaining:timer.mode==="countdown"?Math.max(1,Math.round(Number(timer.countdownMinutes)||25))*60:0,duration:timer.mode==="countdown"?Math.max(1,Math.round(Number(timer.countdownMinutes)||25))*60:0,minimized:false,alarmStartedAt:0,alarmLastMark:0};
saveTimer();renderTimer();stopTimerAudio();openTimerRecord(sec)
}
function openTimerRecord(sec){editing=null;modal={type:"timer",sec,subject:timer.subject||D.subjects[0]?.id||""};renderModalTimer()}
function renderModalTimer(){const x=modal;$("#modal-root").innerHTML='<div class="modal-backdrop" data-mclose><div class="modal" onclick="event.stopPropagation()"><h2>Registrar estudo</h2><p>Tempo líquido capturado: <b>'+secTime(x.sec)+'</b>. Preencha o conteúdo e salve. Não existe tempo mínimo.</p><div class="form-grid">'+field("Data",'<input id="tf-date" type="date" value="'+today()+'">')+field("Disciplina",'<select id="tf-sub">'+D.subjects.map(s=>'<option value="'+s.id+'" '+(s.id===timer.subject?"selected":"")+'>'+esc(s.name)+'</option>').join("")+'</select>')+field("Tipo",'<select id="tf-type"><option>Aula</option><option>Teoria</option><option>Questões</option><option>Revisão</option><option>Lei seca</option><option>Simulado</option></select>')+field("Conteúdo estudado",'<textarea id="tf-content" placeholder="O que você estudou?"></textarea>',true)+field("Continuar a partir de",'<input id="tf-next" placeholder="Onde retomar na próxima sessão?">',true)+'</div><div class="form-actions"><button class="btn" data-tcancel>Cancelar</button><button class="btn btn-primary" data-tsave>Salvar registro</button></div></div></div>';$("#modal-root").querySelector("[data-mclose]").onclick=()=>{modal=null;$("#modal-root").innerHTML=""};$("#modal-root").querySelector("[data-tcancel]").onclick=()=>{modal=null;$("#modal-root").innerHTML=""};$("#modal-root").querySelector("[data-tsave]").onclick=()=>{db.records.push({id:uid(),date:$("#tf-date").value,s:$("#tf-sub").value,seconds:x.sec,start:"",end:"",type:$("#tf-type").value,content:$("#tf-content").value.trim(),next:$("#tf-next").value.trim(),createdAt:Date.now()});saveDB();modal=null;toast("Tempo registrado.");render()}}
function openModal(){if(modal==="edit")renderModal();else if(modal?.type==="flash-editor")renderFlashEditor()}
function scrollTimer(){const el=$("#study-timer");if(el){timer.minimized=false;saveTimer();renderTimer()}}
function toast(msg){const old=$(".toast");old?.remove();const d=document.createElement("div");d.className="toast";d.textContent=msg;document.body.appendChild(d);setTimeout(()=>d.remove(),2400)}
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();scrollTimer()}});
document.addEventListener("click",e=>{
  const timerControl=e.target.closest?.("[data-timer]");
  if(timerControl && document.getElementById("study-timer")?.contains(timerControl)){
    e.preventDefault();e.stopPropagation();
    timerAction(timerControl.dataset.timer);
    return;
  }
  const timerBtn=e.target.closest?.('[data-action="timer-open"]');
  if(timerBtn){e.preventDefault();e.stopPropagation();scrollTimer();return}
  const a=e.target.closest?.('[data-action="cloud-signout"]');
  if(a){e.preventDefault();window.PRFCLOUD?.signOut?.()}
});

startTimerClockLoop();
startTimerCloudSync();
startCloudStateSync();
if(timer.intervalEnabled&&!timer.alarmStartedAt)startIntervalAlarm();
async function bootCloudApp(){
  try{
    await loadSiteMedia();
    window.PRF_CUSTOM_EDITAIS={};
    if(window.PRFCLOUD?.listCustomEditais){
      const rows=await window.PRFCLOUD.listCustomEditais();
      (rows||[]).forEach(x=>{window.PRF_CUSTOM_EDITAIS[x.id]={...x,custom:true}});
    }
    const remote=await window.PRFCLOUD.loadState();
    const uid=window.PRFCLOUD?.profile?.id||"";
    const localOwner=localStorage.getItem(KEY+":ownerUserId")||"";
    const hasLocal=localOwner===uid && (
      (Array.isArray(db.records)&&db.records.length) ||
      (Array.isArray(db.flashcards)&&db.flashcards.length) ||
      Object.keys(db.topics||{}).length>0 ||
      db.settings?.examDate
    );
    if(remote&&typeof remote==="object"&&!Array.isArray(remote)){
      // A nuvem é a fonte oficial. Nunca fazemos união automática por quantidade
      // com o cache local: isso poderia ressuscitar um flashcard que o usuário
      // acabou de excluir em outro dispositivo.
      db=remote;
      window.__prfCloudStateSeenAt=Date.parse(window.PRFCLOUD?.remoteStateUpdatedAt||"")||Date.now();
      if(db.timer){timer={...timer,...db.timer};localStorage.setItem(TKEY,JSON.stringify(timer))}
      localStorage.setItem(KEY,JSON.stringify(db));
      localStorage.setItem(KEY+":ownerUserId",uid);
    }else if(hasLocal){
      // Só migrar cache local se ele pertencer explicitamente à mesma conta.
      db.timer=timer;
      await window.PRFCLOUD.saveState(db);
      localStorage.setItem(KEY+":ownerUserId",uid);
    }else{
      // Não existe estado remoto para esta conta. Só podemos recuperar um
      // cache local se ele estiver comprovadamente vinculado ao mesmo usuário.
      // Caso contrário, começamos um estado novo e o registramos imediatamente
      // na nuvem para que a conta passe a ter uma fonte persistente própria.
      db={settings:{...defaults,contestId:"prf"},records:[],questionRecords:[],topics:{},contestTopics:{},flashcards:[]};
      activateContest("prf",false);
      if(hasLocal){
        try{
          const localSnapshot=JSON.parse(localStorage.getItem(KEY)||"null");
          if(localSnapshot?.settings&&Array.isArray(localSnapshot.records)){
            db=localSnapshot;
            db.topics=db.topics||{};
            db.flashcards=Array.isArray(db.flashcards)?db.flashcards:[];
            db.questionRecords=Array.isArray(db.questionRecords)?db.questionRecords:[];
            db.contestTopics=db.contestTopics||{};
          }
        }catch{}
      }
      localStorage.setItem(KEY,JSON.stringify(db));
      localStorage.setItem(KEY+":ownerUserId",uid);
      await window.PRFCLOUD.saveState(db);
    }
  }catch(e){console.error("PRF JUCA cloud bootstrap",e)}
  document.body.classList.remove("auth-mode");
  render();
}
window.addEventListener("prf-auth-ready",bootCloudApp,{once:true});
if(window.PRFCLOUD_READY) bootCloudApp();
})();