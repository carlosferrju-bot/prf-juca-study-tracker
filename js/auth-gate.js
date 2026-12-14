(()=>{"use strict";
const esc=v=>String(v??"").replace(/[&<>\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]));
const cfg=window.PRF_NEON||{};
let client=null,screenMode="login",busy=false,accessRequested=false;
window.PRFCLOUD_READY=false;

function injectStyles(){
  if(document.getElementById("prf-auth-style"))return;
  const s=document.createElement("style");s.id="prf-auth-style";
  s.textContent=`
  body.auth-mode{margin:0;background:#06111f;color:#f5f8fc;min-height:100vh;font-family:Inter,Arial,sans-serif}
  body.auth-mode #app{min-height:100vh}
  .auth-wrap{min-height:100vh;display:grid;place-items:center;padding:28px;background:
    radial-gradient(900px 520px at 82% -10%,rgba(22,217,255,.12),transparent 55%),
    radial-gradient(700px 480px at 10% 100%,rgba(115,87,255,.11),transparent 60%),#06111f}
  .auth-card{width:min(460px,100%);background:rgba(8,24,39,.94);border:1px solid #173852;border-radius:22px;box-shadow:0 30px 90px rgba(0,0,0,.42);padding:28px}
  .auth-brand{display:flex;align-items:center;gap:14px;margin-bottom:22px}
  .auth-brand img{width:56px;height:56px;border-radius:16px;object-fit:cover;border:1px solid #244c69;background:#0b1b2d}
  .auth-brand strong{display:block;font-size:24px;letter-spacing:-.6px}.auth-brand span{display:block;color:#8ea4ba;font-size:12px;margin-top:3px}
  .auth-kicker{display:inline-flex;padding:5px 8px;border:1px solid #16475b;color:#16d9ff;background:#071a2b;border-radius:999px;font-size:10px;font-weight:900;letter-spacing:1px}
  .auth-title{margin:14px 0 6px;font-size:30px;line-height:1.04}.auth-sub{color:#8ea4ba;font-size:13px;line-height:1.55;margin-bottom:20px}
  .auth-grid{display:grid;gap:12px}.auth-field label{display:block;color:#8ea4ba;font-size:11px;font-weight:800;margin-bottom:6px;text-transform:uppercase;letter-spacing:.5px}
  .auth-field input{width:100%;height:46px;border-radius:11px;border:1px solid #244c69;background:#081827;color:#f5f8fc;padding:0 13px;outline:0}
  .auth-field input:focus{border-color:#16d9ff;box-shadow:0 0 0 3px rgba(22,217,255,.1)}
  .auth-submit{width:100%;height:48px;border:0;border-radius:11px;background:linear-gradient(135deg,#16d9ff,#2779ff);color:#03101b;font-weight:950;cursor:pointer;margin-top:5px}
  .auth-secondary{width:100%;margin-top:10px;background:transparent;border:1px solid #244c69;color:#dce8f2;border-radius:11px;height:44px;font-weight:800;cursor:pointer}
  .auth-links{display:flex;justify-content:space-between;gap:10px;margin-top:15px}.auth-link{border:0;background:none;color:#16d9ff;cursor:pointer;font-size:11px;font-weight:800;padding:0}
  .auth-msg{margin-top:13px;padding:11px 12px;border-radius:10px;background:#0a1e31;border:1px solid #21465c;color:#b9cfe0;font-size:12px;line-height:1.45}
  .auth-msg.error{border-color:#6b2d3b;background:#24121a;color:#ffb8c0}.auth-msg.ok{border-color:#1f684f;background:#0a261c;color:#a9f2cf}
  .auth-status{text-align:center;padding:16px;border:1px solid #173852;border-radius:13px;background:#081827;color:#b9cfe0;font-size:13px;line-height:1.5}
  .auth-footer{margin-top:18px;text-align:center;color:#647d95;font-size:10px}
  `;
  document.head.appendChild(s);
}
function setBodyMode(){document.body.classList.add("auth-mode")}
function openAccess(){
  accessRequested=true;
  if(!client){ renderLanding("Preparando seu acesso…"); return; }
  hydrateSession();
}
function renderLanding(status=""){
  setBodyMode();
  const root=document.getElementById("app");
  root.innerHTML=`<main class="juca-landing">
    <nav class="juca-nav">
      <div class="juca-nav-brand"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"><div><b>PRF JUCA</b><span>Central de Aprovação</span></div></div>
      <button class="juca-nav-btn" id="landing-login">Entrar</button>
    </nav>
    <section class="juca-hero" id="inicio">
      <div class="juca-hero-copy">
        <span class="juca-pill">PLATAFORMA INTELIGENTE DE ESTUDOS</span>
        <h1>Estude com <em>estratégia.</em><br>Avance com <strong>controle.</strong></h1>
        <p>O PRF JUCA reúne planejamento, edital, questões, flashcards, registros e desempenho em um único ambiente para você saber exatamente o que estudar e como está evoluindo.</p>
        <div class="juca-actions"><button class="juca-primary" id="landing-start">Conhecer a plataforma <span>→</span></button><button class="juca-ghost" id="landing-access">Já tenho acesso</button></div>
        <div class="juca-proof"><span>✓ Planejamento</span><span>✓ Questões</span><span>✓ Desempenho</span><span>✓ Flashcards</span></div>
      </div>
      <div class="juca-hero-visual">
        <div class="juca-glow"></div>
        <div class="juca-orbit o1"></div><div class="juca-orbit o2"></div>
        <div class="juca-mascot-wrap" id="juca-mascot"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"><span class="juca-bubble" id="juca-bubble">Fala, concurseiro! 👊<br>Eu vou te ajudar a transformar estudo em resultado.</span></div>
        <div class="juca-float f1"><b>90%</b><span>aproveitamento</span></div>
        <div class="juca-float f2"><b>+20</b><span>questões</span></div>
        <div class="juca-float f3"><b>7 dias</b><span>visão de estudo</span></div>
      </div>
    </section>
    <section class="juca-section" id="funcionalidades">
      <div class="juca-section-head"><span class="juca-pill">TUDO EM UM SÓ LUGAR</span><h2>Uma central feita para quem quer <strong>aprovação</strong>.</h2><p>Explore as principais ferramentas da plataforma.</p></div>
      <div class="juca-features">
        <article class="juca-feature" data-msg="Planeje sua rotina e saiba o que estudar em cada dia."><i>◈</i><h3>Planejamento</h3><p>Organize sua preparação por disciplinas, metas e prioridades.</p></article>
        <article class="juca-feature" data-msg="Seu edital deixa de ser uma lista e vira um mapa de preparação."><i>▣</i><h3>Edital</h3><p>Visualize conteúdos, acompanhe o que já estudou e encontre pendências.</p></article>
        <article class="juca-feature" data-msg="Questão feita também é dado. Use seus números para melhorar."><i>⚡</i><h3>Questões</h3><p>Registre questões, acertos e erros e acompanhe sua evolução.</p></article>
        <article class="juca-feature" data-msg="Seus erros mostram onde você precisa voltar."><i>◉</i><h3>Desempenho</h3><p>Veja gráficos de estudo e questões em visões semanal, mensal e anual.</p></article>
        <article class="juca-feature" data-msg="Revise no seu ritmo e mantenha o conteúdo vivo na memória."><i>▤</i><h3>Flashcards</h3><p>Crie cartões ricos, organize por assunto e revise de forma prática.</p></article>
        <article class="juca-feature" data-msg="Registre o que realmente aconteceu na sua rotina."><i>✓</i><h3>Registros</h3><p>Controle horas, matérias, sessões e questões realizadas.</p></article>
        <article class="juca-feature" data-msg="Sua agenda mostra o próximo passo sem deixar sua preparação perdida."><i>◷</i><h3>Agenda</h3><p>Visualize compromissos e sessões de estudo no calendário.</p></article>
        <article class="juca-feature" data-msg="Acompanhe sua preparação de forma simples, visual e objetiva."><i>▥</i><h3>Dashboard</h3><p>Tenha uma visão geral do seu ritmo, metas e evolução.</p></article>
      </div>
    </section>
    <section class="juca-how">
      <div><span class="juca-pill">COMO FUNCIONA</span><h2>Você estuda.<br>O JUCA organiza os dados.</h2><p>Quanto mais você registra, mais clara fica sua evolução. A plataforma transforma sua rotina em informações que ajudam você a decidir onde colocar seu próximo esforço.</p></div>
      <div class="juca-steps"><div><b>01</b><strong>Planeje</strong><span>Defina o que precisa estudar.</span></div><div><b>02</b><strong>Execute</strong><span>Estude e registre sua rotina.</span></div><div><b>03</b><strong>Analise</strong><span>Veja acertos, erros e desempenho.</span></div><div><b>04</b><strong>Ajuste</strong><span>Use os dados para melhorar.</span></div></div>
    </section>
    <section class="juca-final"><div class="juca-final-mascot"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"></div><div><span class="juca-pill">SEU PRÓXIMO PASSO</span><h2>Pronto para conhecer<br>seu novo centro de estudos?</h2><p>Entre na plataforma e comece a transformar preparação em progresso.</p><button class="juca-primary" id="landing-final">Entrar no PRF JUCA <span>→</span></button></div></section>
    <footer class="juca-footer">PRF JUCA · Central de Aprovação · Sua preparação, seus dados, sua evolução.</footer>
  </main>`;
  const msgs=["Fala, concurseiro! 👊","Seu próximo nível começa com consistência. 🚀","Não sabe o que estudar? Vamos organizar. 🧠","Questões erradas também são progresso — se você aprender com elas. 🎯"];
  let mi=0;
  const bubble=root.querySelector("#juca-bubble"), mascot=root.querySelector("#juca-mascot");
  const speak=()=>{mi=(mi+1)%msgs.length;if(bubble) bubble.innerHTML=msgs[mi]; mascot?.classList.remove("talk");void mascot?.offsetWidth;mascot?.classList.add("talk")};
  mascot?.addEventListener("click",speak); mascot?.addEventListener("mouseenter",()=>{if(bubble)bubble.classList.add("show")});
  mascot?.addEventListener("mouseleave",()=>{if(bubble)bubble.classList.remove("show")});
  root.querySelectorAll(".juca-feature").forEach(el=>el.addEventListener("click",()=>{if(bubble){bubble.innerHTML=el.dataset.msg;bubble.classList.add("show");setTimeout(()=>bubble.classList.remove("show"),3600)}}));
  root.querySelector("#landing-start")?.addEventListener("click",()=>document.getElementById("funcionalidades")?.scrollIntoView({behavior:"smooth"}));
  root.querySelector("#landing-login")?.addEventListener("click",openAccess);
  root.querySelector("#landing-access")?.addEventListener("click",openAccess);
  root.querySelector("#landing-final")?.addEventListener("click",openAccess);
  if(status){setTimeout(()=>{const b=root.querySelector("#juca-bubble");if(b){b.textContent=status;b.classList.add("show")}},50)}
}

function setMessage(root,msg,type=""){const el=root.querySelector("#auth-message");if(el){el.className="auth-msg"+(type?" "+type:"");el.textContent=msg||"";el.style.display=msg?"block":"none"}}
function renderAuth(mode="login",message="",type=""){
  screenMode=mode;setBodyMode();
  const root=document.getElementById("app");
  const title=mode==="signup"?"Criar acesso":"Entrar no PRF JUCA";
  const sub=mode==="signup"?"Solicite seu acesso. Sua conta ficará pendente até o administrador liberar o uso da plataforma.":"Acesse sua central de estudos, cronograma, edital e registros de desempenho.";
  root.innerHTML=`<div class="auth-wrap"><section class="auth-card">
    <div class="auth-brand"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"><div><strong>PRF JUCA</strong><span>Central de Aprovação</span></div></div>
    <span class="auth-kicker">ACESSO SEGURO</span>
    <h1 class="auth-title">${title}</h1><p class="auth-sub">${sub}</p>
    <form id="auth-form" class="auth-grid">
      ${mode==="signup"?'<div class="auth-field"><label>Nome</label><input id="auth-name" required autocomplete="name" placeholder="Seu nome"></div>':""}
      <div class="auth-field"><label>E-mail</label><input id="auth-email" type="email" required autocomplete="email" placeholder="voce@exemplo.com"></div>
      <div class="auth-field"><label>Senha</label><input id="auth-password" type="password" required autocomplete="${mode==="signup"?"new-password":"current-password"}" placeholder="${mode==="signup"?"Mínimo recomendado: 8 caracteres":"Sua senha"}"></div>
      ${mode==="signup"?'<div class="auth-field"><label>Confirmar senha</label><input id="auth-password2" type="password" required autocomplete="new-password" placeholder="Repita a senha"></div>':""}
      <button class="auth-submit" type="submit">${mode==="signup"?"Solicitar acesso":"Entrar"}</button>
    </form>
    <button class="auth-secondary" id="auth-toggle" type="button">${mode==="signup"?"Já tenho acesso":"Ainda não tenho acesso"}</button>
    ${mode==="login"?'<div class="auth-links"><button class="auth-link" id="auth-forgot" type="button">Esqueci minha senha</button><span></span></div>':""}
    <div id="auth-message" class="auth-msg" style="display:none"></div>
    <div class="auth-footer">PRF JUCA · Dados sincronizados com banco seguro</div>
  </section></div>`;
  setMessage(root,message,type);
  root.querySelector("#auth-toggle")?.addEventListener("click",()=>renderAuth(mode==="signup"?"login":"signup"));
  root.querySelector("#auth-forgot")?.addEventListener("click",()=>renderForgot());
  root.querySelector("#auth-form")?.addEventListener("submit",submitAuth);
}
function renderForgot(){
  setBodyMode();const root=document.getElementById("app");
  root.innerHTML=`<div class="auth-wrap"><section class="auth-card">
    <div class="auth-brand"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"><div><strong>PRF JUCA</strong><span>Recuperação de acesso</span></div></div>
    <span class="auth-kicker">RECUPERAR SENHA</span>
    <h1 class="auth-title">Redefina sua senha</h1><p class="auth-sub">Informe o e-mail cadastrado para receber o fluxo de recuperação.</p>
    <form id="forgot-form" class="auth-grid"><div class="auth-field"><label>E-mail</label><input id="forgot-email" type="email" required autocomplete="email"></div><button class="auth-submit">Enviar recuperação</button></form>
    <button class="auth-secondary" id="back-login" type="button">Voltar para o login</button>
    <div id="auth-message" class="auth-msg" style="display:none"></div>
  </section></div>`;
  root.querySelector("#back-login").onclick=()=>renderAuth("login");
  root.querySelector("#forgot-form").onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const email=root.querySelector("#forgot-email").value.trim();try{await client.auth.requestPasswordReset({email,redirectTo:location.origin});setMessage(root,"Se o e-mail estiver cadastrado, a recuperação foi enviada.","ok")}catch(err){setMessage(root,err?.message||"Não foi possível solicitar a recuperação.","error")}finally{busy=false}};
}
async function submitAuth(e){
  e.preventDefault();if(busy)return;busy=true;const root=document.getElementById("app");
  setMessage(root,"","");const email=root.querySelector("#auth-email").value.trim().toLowerCase();const password=root.querySelector("#auth-password").value;
  try{
    if(screenMode==="signup"){
      const name=root.querySelector("#auth-name").value.trim();const password2=root.querySelector("#auth-password2").value;
      if(password.length<8)throw new Error("Use uma senha com pelo menos 8 caracteres.");
      if(password!==password2)throw new Error("As senhas não conferem.");
      await client.auth.signUp.email({email,password,name});
    }else{
      await client.auth.signIn.email({email,password});
    }
    window.PRFCLOUD_READY=true;
  }catch(err){
    const msg=err?.message||"Não foi possível concluir o acesso.";
    setMessage(root,msg,"error");
  }finally{busy=false}
}
async function ensureProfile(user){
  let {data,error}=await client.from("profiles").select("*").eq("id",user.id).limit(1);
  if(error)throw error;
  if(!data?.length){
    const ins=await client.from("profiles").insert({id:user.id,email:user.email,name:user.name||""}).select();
    if(ins.error)throw ins.error;
    data=ins.data||[];
  }
  return data?.[0]||null;
}
async function getStudyState(userId){
  const {data,error}=await client.from("study_state").select("state,updated_at").eq("user_id",userId).limit(1);
  if(error)throw error;return data?.[0]||null;
}
async function saveStudyState(state,attempt=0){
  const uid=window.PRFCLOUD?.profile?.id;if(!uid)throw new Error("Sessão não encontrada.");
  const payload={user_id:uid,state,updated_at:new Date().toISOString()};
  const r=await client.from("study_state").upsert(payload,{onConflict:"user_id"}).select();
  if(r.error){
    if(attempt<3){await new Promise(resolve=>setTimeout(resolve,700*(attempt+1)));return saveStudyState(state,attempt+1)}
    throw r.error;
  }
  window.PRFCLOUD.remoteState=state;
  try{localStorage.removeItem("prfJucaStudyV5:pendingCloud")}catch(e){}
  return r.data?.[0]||payload;
}
function queueCloudSave(state){
  try{localStorage.setItem("prfJucaStudyV5:pendingCloud",JSON.stringify(state))}catch(e){}
  clearTimeout(window.__prfCloudSaveTimer);
  window.__prfCloudSaveTimer=setTimeout(()=>saveStudyState(state).catch(err=>console.error("[PRF JUCA CLOUD SAVE]",err)),650);
}
async function flushPendingCloud(){
  try{
    const raw=localStorage.getItem("prfJucaStudyV5:pendingCloud");
    if(!raw)return null;
    const pending=JSON.parse(raw);
    await saveStudyState(pending);
    return pending;
  }catch(e){console.error("[PRF JUCA CLOUD FLUSH]",e);return null}
}
async function hydrateSession(){
  const {data}=await client.auth.getSession();const user=data?.user;
  if(!user){renderAuth("login");return}
  const profile=await ensureProfile(user);window.PRFCLOUD.profile=profile;
  if(!profile){await client.auth.signOut();renderAuth("login","Não foi possível criar seu perfil.","error");return}
  if(profile.status!=="active"&&profile.role!=="admin"){
    showBlockedState(profile);return;
  }
  const snap=await getStudyState(user.id);
  window.PRFCLOUD.profile=profile;const pending=await flushPendingCloud();
window.PRFCLOUD.remoteState=pending||snap?.state||null;
if(pending) try{localStorage.setItem("prfJucaStudyV5",JSON.stringify(pending))}catch(e){}
window.PRFCLOUD_READY=true;document.body.classList.remove("auth-mode");
  window.dispatchEvent(new CustomEvent("prf-auth-ready"));
}
function showBlockedState(profile){
  setBodyMode();const labels={pending:["Aguardando aprovação","Seu cadastro foi recebido. Aguarde a liberação pelo administrador do PRF JUCA."],suspended:["Acesso suspenso","Seu acesso foi suspenso temporariamente pelo administrador. Seus dados e estudos foram preservados."],denied:["Acesso negado","Seu cadastro não foi autorizado. Procure o administrador caso precise solicitar revisão."],blocked:["Acesso bloqueado","Seu acesso foi temporariamente bloqueado pelo administrador."]};
  const [title,text]=labels[profile.status]||labels.pending;document.getElementById("app").innerHTML=`<div class="auth-wrap"><section class="auth-card"><div class="auth-brand"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"><div><strong>PRF JUCA</strong><span>Central de Aprovação</span></div></div><span class="auth-kicker">STATUS DA CONTA</span><h1 class="auth-title">${title}</h1><div class="auth-status">${esc(text)}</div><button class="auth-secondary" id="auth-logout">Sair</button></section></div>`;
  document.getElementById("auth-logout").onclick=()=>client.auth.signOut().finally(()=>location.reload());
}
window.addEventListener("pagehide",()=>{try{const raw=localStorage.getItem("prfJucaStudyV5");if(raw)localStorage.setItem("prfJucaStudyV5:pendingCloud",raw)}catch(e){}});
window.PRFCLOUD={
  client:null,profile:null,remoteState:null,
  async loadState(){return window.PRFCLOUD.remoteState},
  async saveState(state){return saveStudyState(state)},
  scheduleSave(state){queueCloudSave(state)},
  async listProfiles(){const r=await client.from("profiles").select("*").order("created_at",{ascending:false});if(r.error)throw r.error;return r.data||[]},
  async listAllStudyStates(){const r=await client.from("study_state").select("user_id,state,updated_at");if(r.error)throw r.error;return r.data||[]},
  async listCustomEditais(){const r=await client.from("custom_editais").select("*").eq("active",true).order("created_at",{ascending:true});if(r.error)throw r.error;return r.data||[]},
  async saveCustomEdital(edital){
    const me=window.PRFCLOUD?.profile;if(me?.role!=="admin")throw new Error("Apenas administradores podem cadastrar editais.");
    const payload={...edital,created_by:me.id,updated_at:new Date().toISOString(),active:true};
    const r=await client.from("custom_editais").upsert(payload,{onConflict:"id"}).select();
    if(r.error)throw r.error;return r.data?.[0]||payload;
  },
  async deleteCustomEdital(id){
    const me=window.PRFCLOUD?.profile;if(me?.role!=="admin")throw new Error("Apenas administradores podem remover editais.");
    const r=await client.from("custom_editais").update({active:false,updated_at:new Date().toISOString()}).eq("id",id).select();
    if(r.error)throw r.error;return r.data?.[0];
  },
  async setUserStatus(id,status){const r=await client.from("profiles").update({status}).eq("id",id).select();if(r.error)throw r.error;return r.data?.[0]},
  async signOut(){await client.auth.signOut();location.reload()}
};

async function boot(){
  injectStyles();setBodyMode();renderLanding();
  try{
    const mod=await import("https://esm.sh/@neon/neon-js?bundle");
    client=mod.createClient({auth:{url:cfg.authUrl},dataApi:{url:cfg.dataApiUrl}});
    window.PRFCLOUD.client=client;
    if(accessRequested) await hydrateSession();
  }catch(err){
    document.getElementById("app").innerHTML=`<div class="auth-wrap"><section class="auth-card"><div class="auth-brand"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"><div><strong>PRF JUCA</strong><span>Central de Estudos</span></div></div><span class="auth-kicker">ERRO DE CONFIGURAÇÃO</span><h1 class="auth-title">Não foi possível conectar ao banco</h1><div class="auth-status">${esc(err?.message||"Falha ao carregar o cliente de autenticação.")}</div></section></div>`;
  }
}
boot();
})();