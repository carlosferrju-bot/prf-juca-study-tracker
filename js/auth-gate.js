(()=>{"use strict";
const esc=v=>String(v??"").replace(/[&<>\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]));
const cfg=window.PRF_NEON||{};
let client=null,screenMode="login",busy=false,accessRequested=false,landingMedia="";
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
  .juca-landing{min-height:100vh;overflow:hidden;background:
    radial-gradient(900px 500px at 78% 8%,rgba(0,229,255,.13),transparent 58%),
    radial-gradient(700px 500px at 8% 80%,rgba(122,62,255,.12),transparent 60%),
    linear-gradient(180deg,#061522 0%,#04101c 100%);color:#eef8ff;font-family:Inter,Arial,sans-serif}
  .juca-nav{height:78px;max-width:1180px;margin:auto;padding:0 24px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(73,151,190,.16)}
  .juca-nav-brand{display:flex;align-items:center;gap:12px}.juca-nav-brand img{width:46px;height:46px;border-radius:14px;object-fit:cover}.juca-nav-brand b{display:block;font-size:18px}.juca-nav-brand span{display:block;color:#7994aa;font-size:11px;margin-top:2px}
  .juca-nav-btn,.juca-ghost{border:1px solid #24516d;background:rgba(8,28,44,.7);color:#dff8ff;border-radius:12px;padding:11px 18px;font-weight:900;cursor:pointer}
  .juca-hero{max-width:1180px;min-height:620px;margin:auto;padding:76px 24px 70px;display:grid;grid-template-columns:1.05fr .95fr;align-items:center;gap:50px}
  .juca-pill{display:inline-flex;border:1px solid rgba(0,229,255,.35);color:#00e5ff;background:rgba(0,229,255,.06);border-radius:999px;padding:7px 11px;font-size:10px;font-weight:950;letter-spacing:1.3px}
  .juca-hero h1{font-size:clamp(42px,5vw,70px);line-height:.98;letter-spacing:-3px;margin:18px 0}.juca-hero h1 em{font-style:normal;color:#00e5ff;text-shadow:0 0 24px rgba(0,229,255,.55)}.juca-hero h1 strong{color:#39ff14;text-shadow:0 0 22px rgba(57,255,20,.35)}
  .juca-hero-copy>p{max-width:650px;color:#8fa8bb;font-size:17px;line-height:1.7}.juca-actions{display:flex;gap:12px;margin:26px 0}.juca-primary{border:0;border-radius:13px;padding:14px 20px;background:linear-gradient(135deg,#00e5ff,#2979ff);color:#02101a;font-weight:950;box-shadow:0 0 28px rgba(0,229,255,.28);cursor:pointer}.juca-primary span{margin-left:10px}.juca-proof{display:flex;flex-wrap:wrap;gap:15px;color:#6f8da4;font-size:11px;font-weight:800}
  .juca-hero-visual{position:relative;height:510px;display:grid;place-items:center}.juca-glow{position:absolute;width:360px;height:360px;border-radius:50%;background:radial-gradient(circle,rgba(0,229,255,.2),rgba(0,229,255,.04) 45%,transparent 70%);filter:blur(8px);animation:jGlow 4s ease-in-out infinite}
  .juca-mascot-wrap{position:relative;z-index:3;cursor:pointer;animation:jFloat 4s ease-in-out infinite}.juca-mascot-wrap img{width:270px;filter:drop-shadow(0 0 25px rgba(0,229,255,.35));transition:.25s}.juca-mascot-wrap:hover img{transform:scale(1.05) rotate(-2deg);filter:drop-shadow(0 0 40px rgba(0,229,255,.65))}
  .juca-orbit{position:absolute;border:1px solid rgba(0,229,255,.22);border-radius:50%;transform:rotate(-18deg);animation:jSpin 15s linear infinite}.juca-orbit.o1{width:430px;height:190px}.juca-orbit.o2{width:500px;height:260px;transform:rotate(55deg);animation-duration:20s;border-color:rgba(57,255,20,.13)}
  .juca-float{position:absolute;z-index:4;padding:11px 14px;border:1px solid rgba(0,229,255,.28);border-radius:13px;background:rgba(5,22,35,.88);box-shadow:0 0 22px rgba(0,229,255,.1);backdrop-filter:blur(10px)}.juca-float b{display:block;font-size:20px;color:#00e5ff}.juca-float span{font-size:10px;color:#7e9aae}.juca-float.f1{top:75px;right:18px}.juca-float.f2{bottom:95px;left:20px}.juca-float.f3{bottom:35px;right:45px}
  .juca-bubble{position:absolute;z-index:5;left:50%;top:-35px;width:240px;transform:translateX(-10%);padding:13px 15px;border:1px solid rgba(0,229,255,.35);border-radius:14px;background:rgba(5,19,31,.94);color:#dff8ff;font-size:12px;line-height:1.45;box-shadow:0 0 30px rgba(0,229,255,.15);opacity:.92}.juca-bubble.show{box-shadow:0 0 35px rgba(0,229,255,.35)}
  .juca-section,.juca-how,.juca-final{max-width:1180px;margin:auto;padding:90px 24px}.juca-section-head{text-align:center;max-width:720px;margin:auto}.juca-section h2,.juca-how h2,.juca-final h2{font-size:38px;line-height:1.05;letter-spacing:-1.5px;margin:16px 0}.juca-section-head p,.juca-how p,.juca-final p{color:#829caf;line-height:1.7}
  .juca-features{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:40px}.juca-feature{min-height:190px;padding:22px;border:1px solid #14364b;border-radius:18px;background:linear-gradient(145deg,rgba(8,29,45,.9),rgba(5,19,31,.75));cursor:pointer;transition:.25s;position:relative;overflow:hidden}.juca-feature:hover{transform:translateY(-6px);border-color:#00e5ff;box-shadow:0 0 28px rgba(0,229,255,.13)}.juca-feature i{font-style:normal;font-size:26px;color:#00e5ff;text-shadow:0 0 15px #00e5ff}.juca-feature:nth-child(2n) i{color:#39ff14;text-shadow:0 0 15px #39ff14}.juca-feature:nth-child(3n) i{color:#ff2b6d;text-shadow:0 0 15px #ff2b6d}.juca-feature h3{margin:15px 0 7px;font-size:17px}.juca-feature p{margin:0;color:#7992a5;font-size:12px;line-height:1.6}
  .juca-how{display:grid;grid-template-columns:.8fr 1.2fr;gap:60px;align-items:center}.juca-steps{display:grid;grid-template-columns:1fr 1fr;gap:14px}.juca-steps>div{padding:24px;border:1px solid #153b52;border-radius:16px;background:#071a29}.juca-steps b{display:block;color:#00e5ff;font-size:12px}.juca-steps strong{display:block;margin:12px 0 5px;font-size:18px}.juca-steps span{color:#7891a5;font-size:12px}
  .juca-final{display:flex;align-items:center;justify-content:center;gap:50px;margin-bottom:40px;border:1px solid #153b52;border-radius:28px;background:radial-gradient(circle at 20% 50%,rgba(0,229,255,.1),transparent 40%),#071a29}.juca-final-mascot img{width:170px;filter:drop-shadow(0 0 25px rgba(0,229,255,.4))}.juca-footer{text-align:center;padding:30px;color:#526d82;font-size:10px;border-top:1px solid rgba(73,151,190,.12)}

  .juca-nav{position:sticky;top:0;z-index:20;background:rgba(4,16,28,.72);backdrop-filter:blur(16px);transition:.25s}
  .juca-nav.scrolled{border-bottom-color:rgba(0,229,255,.3);box-shadow:0 8px 35px rgba(0,0,0,.2)}
  .juca-scroll-progress{position:fixed;z-index:50;left:0;top:0;height:3px;width:0;background:linear-gradient(90deg,#00e5ff,#2979ff,#39ff14);box-shadow:0 0 14px #00e5ff;pointer-events:none}
  .juca-reveal{opacity:0;transform:translateY(35px);transition:opacity .7s ease,transform .7s ease}.juca-reveal.is-visible{opacity:1;transform:none}
  .juca-feature.is-active{border-color:#00e5ff;box-shadow:0 0 32px rgba(0,229,255,.16),inset 0 0 28px rgba(0,229,255,.025)}
  .juca-feature.is-active:after{content:"";position:absolute;inset:auto 18px 0;height:2px;background:linear-gradient(90deg,transparent,#00e5ff,transparent);box-shadow:0 0 14px #00e5ff}
  .juca-mascot-wrap.scroll-focus img{filter:drop-shadow(0 0 42px rgba(0,229,255,.7))}
  .juca-section,.juca-how,.juca-final{scroll-margin-top:95px}
  @media(prefers-reduced-motion:reduce){.juca-reveal{transition:none}.juca-glow,.juca-mascot-wrap,.juca-orbit{animation:none!important}}
  @keyframes jFloat{50%{transform:translateY(-12px)}}@keyframes jSpin{to{transform:rotate(342deg)}}@keyframes jGlow{50%{transform:scale(1.12);opacity:.75}}
  @media(max-width:850px){.juca-hero{grid-template-columns:1fr;text-align:center;padding-top:50px}.juca-hero-copy>p{margin:auto}.juca-actions,.juca-proof{justify-content:center}.juca-hero-visual{height:430px}.juca-features{grid-template-columns:repeat(2,1fr)}.juca-how{grid-template-columns:1fr}.juca-final{margin:0 18px 30px;padding:50px 25px}.juca-final-mascot{display:none}}
  @media(max-width:520px){.juca-features{grid-template-columns:1fr}.juca-steps{grid-template-columns:1fr}.juca-hero h1{letter-spacing:-2px}.juca-float{display:none}.juca-mascot-wrap img{width:210px}.juca-orbit.o1{width:300px}.juca-orbit.o2{width:340px}}
  `;
  document.head.appendChild(s);
}
function setBodyMode(){document.body.classList.add("auth-mode")}
async function loadLandingMedia(){
  try{
    const r=await fetch("/api/site-media?ts="+Date.now(),{cache:"no-store"});
    if(!r.ok)return "";
    const d=await r.json();
    landingMedia=d?.landing||"";
    return landingMedia;
  }catch(e){
    console.warn("PRF JUCA landing media:",e);
    return "";
  }
}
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
        <div class="juca-mascot-wrap" id="juca-mascot"><img data-landing-image src="${landingMedia||"/assets/juca-mentor.webp"}" alt="Juca Mentor"><span class="juca-bubble" id="juca-bubble">Fala, concurseiro! 👊<br>Eu vou te ajudar a transformar estudo em resultado.</span></div>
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
    <section class="juca-final"><div class="juca-final-mascot"><img data-landing-image src="${landingMedia||"/assets/juca-mentor.webp"}" alt="Juca Mentor"></div><div><span class="juca-pill">SEU PRÓXIMO PASSO</span><h2>Pronto para conhecer<br>seu novo centro de estudos?</h2><p>Entre na plataforma e comece a transformar preparação em progresso.</p><button class="juca-primary" id="landing-final">Entrar no PRF JUCA <span>→</span></button></div></section>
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

  const landing=root.querySelector(".juca-landing");
  if(landing){
    landing.insertAdjacentHTML("afterbegin",'<div class="juca-scroll-progress" id="juca-scroll-progress"></div>');
    const nav=root.querySelector(".juca-nav"), progress=root.querySelector("#juca-scroll-progress");
    const sections=[...root.querySelectorAll(".juca-section,.juca-how,.juca-final")];
    const reveal=[...root.querySelectorAll(".juca-section-head,.juca-feature,.juca-how>div,.juca-steps>div,.juca-final")];
    reveal.forEach((el,i)=>{el.classList.add("juca-reveal");el.style.transitionDelay=Math.min(i*45,360)+"ms"});
    const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)e.target.classList.add("is-visible")}),{threshold:.12});
    reveal.forEach(el=>io.observe(el));
    const onScroll=()=>{
      const max=document.documentElement.scrollHeight-innerHeight;
      const pct=max>0?(scrollY/max)*100:0;
      progress.style.width=pct+"%"; nav.classList.toggle("scrolled",scrollY>18);
      let active=null,best=-Infinity;
      sections.forEach(s=>{const d=Math.abs(s.getBoundingClientRect().top-120);if(d<best||best===-Infinity){best=d;active=s}});
      root.querySelectorAll(".juca-feature").forEach(f=>f.classList.remove("is-active"));
      if(active?.id==="funcionalidades"){const cards=[...root.querySelectorAll(".juca-feature")];const idx=Math.min(cards.length-1,Math.max(0,Math.floor((scrollY-(active.offsetTop-120))/Math.max(1,active.offsetHeight/cards.length))));cards[idx]?.classList.add("is-active")}
      const mascot=root.querySelector("#juca-mascot"); if(mascot) mascot.classList.toggle("scroll-focus",scrollY>120&&scrollY<document.documentElement.scrollHeight-innerHeight-80);
    };
    let ticking=false;window.addEventListener("scroll",()=>{if(!ticking){requestAnimationFrame(()=>{onScroll();ticking=false});ticking=true}},{passive:true});onScroll();
    const bubble=root.querySelector("#juca-bubble");
    const cues=[
      [0,"Comece pelo planejamento: eu te mostro o caminho. 🧭"],
      [1,"Agora conheça as ferramentas que organizam sua preparação. ⚡"],
      [2,"Registre suas questões e transforme erros em aprendizado. 🎯"],
      [3,"No desempenho, seus dados viram decisões. 📊"],
      [4,"Flashcards ajudam você a revisar no momento certo. 🧠"],
      [5,"No fim, você enxerga sua evolução em um só lugar. 🚀"]
    ];
    const cueObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)return;const card=e.target,idx=[...root.querySelectorAll(".juca-feature")].indexOf(card),msg=cues[idx]?.[1];if(msg&&bubble){bubble.innerHTML=msg;bubble.classList.add("show");setTimeout(()=>bubble.classList.remove("show"),2800)}}),{threshold:.65});
    root.querySelectorAll(".juca-feature").forEach(f=>cueObserver.observe(f));
  }
  if(status){setTimeout(()=>{const b=root.querySelector("#juca-bubble");if(b){b.textContent=status;b.classList.add("show")}},50)}
}

function getRecoveryToken(){
  try{
    const params=new URLSearchParams(location.search);
    const keys=["token","resetToken","recovery_token","code"];
    for(const k of keys){const v=params.get(k);if(v)return v}
    const hash=(location.hash||"").replace(/^#/,"");
    if(hash){
      const hp=new URLSearchParams(hash);
      for(const k of keys){const v=hp.get(k);if(v)return v}
    }
  }catch(e){}
  return null;
}
function renderResetPassword(token){
  screenMode="reset";setBodyMode();
  const root=document.getElementById("app");
  root.innerHTML=`<div class="auth-wrap"><section class="auth-card">
    <div class="auth-brand"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"><div><strong>PRF JUCA</strong><span>Recuperação de acesso</span></div></div>
    <span class="auth-kicker">NOVA SENHA</span>
    <h1 class="auth-title">Crie uma nova senha</h1>
    <p class="auth-sub">Digite sua nova senha para recuperar o acesso ao PRF JUCA.</p>
    <form id="reset-form" class="auth-grid">
      <div class="auth-field"><label>Nova senha</label><input id="reset-password" type="password" required minlength="8" autocomplete="new-password" placeholder="Mínimo: 8 caracteres"></div>
      <div class="auth-field"><label>Confirmar nova senha</label><input id="reset-password2" type="password" required minlength="8" autocomplete="new-password" placeholder="Repita a senha"></div>
      <button class="auth-submit" type="submit">Salvar nova senha</button>
    </form>
    <button class="auth-secondary" id="reset-back" type="button">Voltar para o login</button>
    <div id="auth-message" class="auth-msg" style="display:none"></div>
  </section></div>`;
  root.querySelector("#reset-back").onclick=()=>{history.replaceState({},document.title,location.pathname);renderAuth("login")};
  root.querySelector("#reset-form").onsubmit=async e=>{
    e.preventDefault();if(busy)return;busy=true;setMessage(root,"","");
    const password=root.querySelector("#reset-password").value;
    const password2=root.querySelector("#reset-password2").value;
    try{
      if(password.length<8)throw new Error("Use uma senha com pelo menos 8 caracteres.");
      if(password!==password2)throw new Error("As senhas não conferem.");
      await client.auth.resetPassword({newPassword:password,token});
      setMessage(root,"Senha alterada com sucesso. Você já pode entrar com a nova senha.","ok");
      root.querySelector("#reset-form").reset();
      setTimeout(()=>{history.replaceState({},document.title,location.pathname);renderAuth("login","Senha alterada com sucesso. Entre com sua nova senha.","ok")},900);
    }catch(err){
      setMessage(root,err?.message||"Não foi possível alterar a senha. Solicite uma nova recuperação.","error");
    }finally{busy=false}
  };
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
  root.querySelector("#forgot-form").onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const email=root.querySelector("#forgot-email").value.trim();try{await client.auth.requestPasswordReset({email,redirectTo:location.origin+location.pathname});setMessage(root,"Se o e-mail estiver cadastrado, a recuperação foi enviada.","ok")}catch(err){setMessage(root,err?.message||"Não foi possível solicitar a recuperação.","error")}finally{busy=false}};
}
async function submitAuth(e){
  e.preventDefault();if(busy)return;busy=true;const root=document.getElementById("app");
  setMessage(root,"","");const email=root.querySelector("#auth-email").value.trim().toLowerCase();const password=root.querySelector("#auth-password").value;
  try{
    if(screenMode==="signup"){
      const name=root.querySelector("#auth-name").value.trim();const password2=root.querySelector("#auth-password2").value;
      if(password.length<8)throw new Error("Use uma senha com pelo menos 8 caracteres.");
      if(password!==password2)throw new Error("As senhas não conferem.");
      const signup=await client.auth.signUp.email({email,password,name});
      const createdUser=signup?.data?.user||signup?.user||null;
      if(!createdUser)throw new Error("A conta não foi criada. Tente novamente.");
      await ensureProfile(createdUser);
      await hydrateSession();
      return;
    }else{
      await client.auth.signIn.email({email,password});
      await hydrateSession();
      return;
    }
    window.PRFCLOUD_READY=true;
  }catch(err){
    const msg=err?.message||"Não foi possível concluir o acesso.";
    const normalized=String(msg).toLowerCase();
    const alreadyExists=screenMode==="signup"&&(
      normalized.includes("user already exists")||
      normalized.includes("already exists")||
      normalized.includes("usuário já existe")||
      normalized.includes("usuario ja existe")||
      normalized.includes("email already")||
      normalized.includes("e-mail já")
    );
    if(alreadyExists){
      try{
        await client.auth.signIn.email({email,password});
        await hydrateSession();
        return;
      }catch(loginErr){
        setMessage(root,"Este e-mail já possui uma conta. Se você já havia solicitado acesso, toque em “Já tenho acesso” para entrar. Se não souber a senha, use a recuperação de senha.","error");
        return;
      }
    }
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
async function saveStudyState(state,attempt=0,options={}){
  const uid=window.PRFCLOUD?.profile?.id;if(!uid)throw new Error("Sessão não encontrada.");
  // Proteção contra perda de dados: um estado vazio/local não pode sobrescrever
  // um estado remoto já preenchido durante a hidratação ou troca de dispositivo.
  if(!options.allowShrink && !window.__prfAllowDestructiveCloudSave){
    try{
      const current=await getStudyState(uid);
      const remote=current?.state||null;
      const arr=(x,k)=>Array.isArray(x?.[k])?x[k]:[];
      const remoteCounts={records:arr(remote,"records").length,flashcards:arr(remote,"flashcards").length,questionRecords:arr(remote,"questionRecords").length};
      const incomingCounts={records:arr(state,"records").length,flashcards:arr(state,"flashcards").length,questionRecords:arr(state,"questionRecords").length};
      const shrinks=Object.keys(remoteCounts).some(k=>incomingCounts[k]<remoteCounts[k]);
      if(shrinks && (remoteCounts.records+remoteCounts.flashcards+remoteCounts.questionRecords)>0){
        window.PRFCLOUD.remoteState=remote;
        window.PRFCLOUD.remoteStateUpdatedAt=current?.updated_at||"";
        console.warn("[PRF JUCA CLOUD] Bloqueado overwrite destrutivo de dados remotos.",{remoteCounts,incomingCounts});
        return current;
      }
    }catch(checkErr){ console.warn("[PRF JUCA CLOUD] Falha ao validar proteção anti-perda; mantendo tentativa normal.",checkErr); }
  }
  const payload={user_id:uid,state,updated_at:new Date().toISOString()};
  const r=await client.from("study_state").upsert(payload,{onConflict:"user_id"}).select();
  if(r.error){
    if(attempt<3){await new Promise(resolve=>setTimeout(resolve,700*(attempt+1)));return saveStudyState(state,attempt+1,options)}
    throw r.error;
  }
  window.PRFCLOUD.remoteState=state;
  window.PRFCLOUD.remoteStateUpdatedAt=new Date().toISOString();
  // O cache local é apenas espelho da nuvem. Atualize-o somente depois que
  // o estado remoto tiver sido confirmado, evitando que um cache antigo
  // ressuscite itens que o usuário acabou de excluir em outro dispositivo.
  try{
    localStorage.setItem("prfJucaStudyV5",JSON.stringify(state));
    localStorage.setItem("prfJucaStudyV5:ownerUserId",uid);
    localStorage.removeItem("prfJucaStudyV5:pendingCloud");
  }catch(e){}
  return r.data?.[0]||payload;
}
function queueCloudSave(state){
  try{
    const uid=window.PRFCLOUD?.profile?.id||"";
    localStorage.setItem("prfJucaStudyV5:pendingCloud",JSON.stringify({userId:uid,state,savedAt:Date.now()}));
    if(uid)localStorage.setItem("prfJucaStudyV5:ownerUserId",uid);
  }catch(e){}
  clearTimeout(window.__prfCloudSaveTimer);
  window.__prfCloudSaveTimer=setTimeout(()=>saveStudyState(state).catch(err=>console.error("[PRF JUCA CLOUD SAVE]",err)),650);
}
async function flushPendingCloud(remoteSnapshot=null){
  try{
    const raw=localStorage.getItem("prfJucaStudyV5:pendingCloud");
    if(!raw)return null;
    const parsed=JSON.parse(raw);
    const currentUid=window.PRFCLOUD?.profile?.id||"";
    const pendingUid=String(parsed?.userId||"");
    const pending=parsed?.state||parsed;
    const pendingAt=Number(parsed?.savedAt)||0;
    const remoteAt=Date.parse(remoteSnapshot?.updated_at||"")||0;
    // O estado pendente é vinculado à conta que o criou. Nunca reutilizar
    // pendência/localStorage de outra conta no mesmo aparelho.
    if(!currentUid || (pendingUid && pendingUid!==currentUid)){
      localStorage.removeItem("prfJucaStudyV5:pendingCloud");
      return null;
    }
    // Um estado local antigo nunca pode sobrescrever o estado mais novo já salvo na nuvem.
    if(remoteSnapshot?.state && remoteAt>=pendingAt){
      localStorage.removeItem("prfJucaStudyV5:pendingCloud");
      return null;
    }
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
  window.PRFCLOUD.profile=profile;
  const pending=await flushPendingCloud(snap);
  window.PRFCLOUD.remoteState=pending||snap?.state||null;
  window.PRFCLOUD.remoteStateUpdatedAt=snap?.updated_at||"";
  // NÃO marcar o cache local como pertencente ao usuário aqui.
  // O cache pode ter sido deixado por outra conta neste aparelho. O app.js
  // só assume sua propriedade depois de validar a conta e a sincronização
  // com a nuvem. Assim, uma conta nova jamais herda dados locais de outra.
  if(pending) try{
    localStorage.setItem("prfJucaStudyV5",JSON.stringify(pending));
    localStorage.setItem("prfJucaStudyV5:ownerUserId",user.id);
  }catch(e){}
window.PRFCLOUD_READY=true;document.body.classList.remove("auth-mode");
  window.dispatchEvent(new CustomEvent("prf-auth-ready"));
}
function showBlockedState(profile){
  setBodyMode();const labels={pending:["Aguardando aprovação","Seu cadastro foi recebido. Aguarde a liberação pelo administrador do PRF JUCA."],suspended:["Acesso suspenso","Seu acesso foi suspenso temporariamente pelo administrador. Seus dados e estudos foram preservados."],denied:["Acesso negado","Seu cadastro não foi autorizado. Procure o administrador caso precise solicitar revisão."],blocked:["Acesso bloqueado","Seu acesso foi temporariamente bloqueado pelo administrador."]};
  const [title,text]=labels[profile.status]||labels.pending;document.getElementById("app").innerHTML=`<div class="auth-wrap"><section class="auth-card"><div class="auth-brand"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"><div><strong>PRF JUCA</strong><span>Central de Aprovação</span></div></div><span class="auth-kicker">STATUS DA CONTA</span><h1 class="auth-title">${title}</h1><div class="auth-status">${esc(text)}</div><button class="auth-secondary" id="auth-logout">Sair</button></section></div>`;
  document.getElementById("auth-logout").onclick=()=>client.auth.signOut().finally(()=>location.reload());
}
window.addEventListener("pagehide",()=>{try{
  const uid=window.PRFCLOUD?.profile?.id||"";
  const raw=localStorage.getItem("prfJucaStudyV5");
  const owner=localStorage.getItem("prfJucaStudyV5:ownerUserId")||"";
  if(uid && owner===uid && raw && !localStorage.getItem("prfJucaStudyV5:pendingCloud")){
    localStorage.setItem("prfJucaStudyV5:pendingCloud",JSON.stringify({userId:uid,state:JSON.parse(raw),savedAt:Date.now()}));
  }
}catch(e){}});
window.PRFCLOUD={
  client:null,profile:null,remoteState:null,
  async loadState(){return window.PRFCLOUD.remoteState},async refreshState(){const uid=window.PRFCLOUD?.profile?.id;if(!uid)throw new Error("Sessão não encontrada.");return getStudyState(uid)},
  async saveState(state,options={}){return saveStudyState(state,0,options)},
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
  injectStyles();setBodyMode();
  try{
    // Inicializa autenticação ANTES de renderizar a landing.
    // Assim, quem já possui uma sessão ativa vai direto para a plataforma
    // mesmo ao pressionar F5, sem passar pela página de apresentação.
    const [,mod]=await Promise.all([
      loadLandingMedia(),
      import("https://esm.sh/@neon/neon-js?bundle")
    ]);
    client=mod.createClient({auth:{url:cfg.authUrl},dataApi:{url:cfg.dataApiUrl}});
    window.PRFCLOUD.client=client;
    const recoveryToken=getRecoveryToken();
    if(recoveryToken){renderResetPassword(recoveryToken);return}
    const {data}=await client.auth.getSession();
    if(data?.user){
      await hydrateSession();
    }else{
      renderLanding();
    }
  }catch(err){
    document.getElementById("app").innerHTML=`<div class="auth-wrap"><section class="auth-card"><div class="auth-brand"><img src="/assets/juca-mentor.webp" alt="Juca Mentor"><div><strong>PRF JUCA</strong><span>Central de Estudos</span></div></div><span class="auth-kicker">ERRO DE CONFIGURAÇÃO</span><h1 class="auth-title">Não foi possível conectar ao banco</h1><div class="auth-status">${esc(err?.message||"Falha ao carregar o cliente de autenticação.")}</div></section></div>`;
  }
}
boot();
})();