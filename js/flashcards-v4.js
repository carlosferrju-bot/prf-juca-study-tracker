(()=>{"use strict";
const KEY="prfJucaStudyV5";
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const uid=()=>crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const day=()=>new Date().toISOString().slice(0,10);
const colors={cyan:["#00e5ff","rgba(0,229,255,.15)"],blue:["#4d8dff","rgba(77,141,255,.15)"],green:["#00f5a0","rgba(0,245,160,.14)"],purple:["#a970ff","rgba(169,112,255,.15)"],pink:["#ff4fd8","rgba(255,79,216,.14)"],yellow:["#ffd21a","rgba(255,210,26,.14)"]};
const clean=h=>{const d=document.createElement("div");d.innerHTML=String(h||"");d.querySelectorAll("script,style,iframe,object,embed,svg,canvas,form,link,meta").forEach(x=>x.remove());const ok=new Set(["B","STRONG","I","EM","U","S","DEL","UL","OL","LI","P","BR","DIV","H2","H3","H4","BLOCKQUOTE","FONT"]);const safeStyle=new Set(["color","background-color","font-size","font-weight","font-style","text-decoration","text-align"]);d.querySelectorAll("*").forEach(x=>{const attrs=[...x.attributes];for(const a of attrs){if(a.name==="style"){const kept=[];for(const part of a.value.split(";")){const [k,...vv]=part.split(":");const key=(k||"").trim().toLowerCase();const val=vv.join(":").trim();if(safeStyle.has(key)&&val&&!/[<>]/.test(val))kept.push(key+":"+val)}if(kept.length)x.setAttribute("style",kept.join(";"));else x.removeAttribute("style")}else if(x.tagName==="FONT"&&(a.name==="color"||a.name==="size")){const v=String(a.value||"");if(a.name==="color"&&!/^#[0-9a-f]{3,8}$/i.test(v)&&!/^rgba?\(/i.test(v)&&!/^hsl\(/i.test(v))x.removeAttribute(a.name);if(a.name==="size"&&!/^[1-7]$/.test(v))x.removeAttribute(a.name)}else x.removeAttribute(a.name)}if(!ok.has(x.tagName)){const f=document.createDocumentFragment();while(x.firstChild)f.appendChild(x.firstChild);x.replaceWith(f)}});return d.innerHTML.trim()};
const textHtml=s=>esc(String(s||"")).replace(/\r\n?/g,"\n").replace(/\n/g,"<br>");
const read=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||"{}");x.flashcards=Array.isArray(x.flashcards)?x.flashcards:[];return x}catch{return{flashcards:[]}}};
let cloudSaveQueue=Promise.resolve();
const save=(db,options={})=>{
  localStorage.setItem(KEY,JSON.stringify(db));
  try{
    const snapshot=JSON.parse(JSON.stringify(db));
    cloudSaveQueue=cloudSaveQueue.then(async()=>{
      if(!window.PRFCLOUD?.saveState)return;
      await window.PRFCLOUD.saveState(snapshot,options);
    }).catch(()=>{});
  }catch{}
};
const catalog=db=>{db.flashcardDecks=Array.isArray(db.flashcardDecks)?db.flashcardDecks:[];const names=new Set(db.flashcardDecks.map(x=>String(x.name||"").trim()).filter(Boolean));db.flashcards.forEach(x=>{const n=String(x.deck||"Geral").trim()||"Geral";if(!names.has(n)){db.flashcardDecks.push({id:uid(),name:n,subjects:["Geral"]});names.add(n)}});db.flashcardDecks=db.flashcardDecks.map(x=>({id:String(x.id||uid()),name:String(x.name||"").trim(),subjects:[...new Set((Array.isArray(x.subjects)?x.subjects:[]).map(s=>String(s).trim()).filter(Boolean))]})).filter(x=>x.name);db.flashcards.forEach(x=>{x.subject=String(x.subject||"Geral").trim()||"Geral";const d=db.flashcardDecks.find(d=>d.name===x.deck);if(d&&!d.subjects.includes(x.subject))d.subjects.push(x.subject)});return db};
const deckManager=(db,onChange)=>{catalog(db);const m=document.createElement("div");m.className="j5-modal";const draw=()=>{m.innerHTML='<div class="j5-editor j5-deck-manager"><header class="j5-eh"><div><span>JUCA MENTOR · ORGANIZAÇÃO</span><h2>Baralhos e disciplinas</h2><p>Crie os concursos/baralhos e, dentro de cada um, suas disciplinas.</p></div><button type="button" class="j5-close" data-dm-close>✕&nbsp; Fechar</button></header><div class="j5-deck-layout"><section class="j5-deck-list"><div class="j5-deck-toolbar"><b>BARALHOS / CONCURSOS</b><button type="button" class="primary" data-add-deck>＋ Novo baralho</button></div><div class="j5-deck-items">'+(db.flashcardDecks.length?db.flashcardDecks.map((d,i)=>'<button type="button" class="j5-deck-item '+(i===0?'sel':'')+'" data-dm-deck="'+esc(d.id)+'"><strong>'+esc(d.name)+'</strong><span>'+d.subjects.length+' disciplina(s)</span></button>').join(""):'<div class="j5-empty">Nenhum baralho criado.</div>')+'</div></section><section class="j5-subject-panel"><div class="j5-deck-toolbar"><div><b>DISCIPLINAS</b><span class="j5-muted" data-dm-current></span></div><button type="button" data-add-subject>＋ Nova disciplina</button></div><div class="j5-subject-list" data-dm-subjects></div></section></div></div>';document.body.appendChild(m);let active=db.flashcardDecks[0]?.id;const paintSubjects=()=>{const d=db.flashcardDecks.find(x=>x.id===active),box=m.querySelector("[data-dm-subjects]"),cur=m.querySelector("[data-dm-current]");if(cur)cur.textContent=d?"· "+d.name:"";if(box)box.innerHTML=d?(d.subjects.length?d.subjects.map(s=>'<div class="j5-subject-row"><span>◈ '+esc(s)+'</span><button type="button" data-del-subject="'+esc(s)+'">Excluir</button></div>').join(""):'<div class="j5-empty">Nenhuma disciplina neste baralho.</div>'):'<div class="j5-empty">Crie um baralho para começar.</div>'};const paintDecks=()=>{m.querySelectorAll("[data-dm-deck]").forEach(b=>b.classList.toggle("sel",b.dataset.dmDeck===active))};m.querySelectorAll("[data-dm-deck]").forEach(b=>b.onclick=()=>{active=b.dataset.dmDeck;paintDecks();paintSubjects()});m.querySelector("[data-add-deck]").onclick=()=>{const n=prompt("Nome do baralho/concurso:","PRF");if(!n?.trim())return;const name=n.trim();if(db.flashcardDecks.some(d=>d.name.toLowerCase()===name.toLowerCase()))return alert("Esse baralho já existe.");db.flashcardDecks.push({id:uid(),name,subjects:["Geral"]});save(db);active=db.flashcardDecks.at(-1).id;draw()};m.querySelector("[data-add-subject]").onclick=()=>{const d=db.flashcardDecks.find(x=>x.id===active);if(!d)return alert("Crie ou selecione um baralho primeiro.");const n=prompt("Nome da disciplina:","Direito Constitucional");if(!n?.trim())return;const name=n.trim();if(d.subjects.some(s=>s.toLowerCase()===name.toLowerCase()))return alert("Essa disciplina já existe neste baralho.");d.subjects.push(name);save(db);paintSubjects()};m.addEventListener("click",e=>{const b=e.target.closest("[data-del-subject]");if(b){const d=db.flashcardDecks.find(x=>x.id===active);if(!d)return;const s=b.dataset.delSubject;if(!confirm("Excluir a disciplina \""+s+"\"? Os cards serão mantidos."))return;d.subjects=d.subjects.filter(x=>x!==s);if(!d.subjects.length)d.subjects=["Geral"];save(db);paintSubjects();return}if(e.target===m)m.remove()});m.querySelector("[data-dm-close]").onclick=()=>{m.remove();onChange?.()};paintDecks();paintSubjects()};draw();};

const norm=c=>{const x={...c};x.id=String(x.id||uid());x.title=String(x.title||"Sem título").trim()||"Sem título";x.subtitle=String(x.subtitle||"").trim();x.deck=String(x.deck||"Geral").trim()||"Geral";x.subject=String(x.subject||"Geral").trim()||"Geral";x.tags=String(x.tags||"").trim();x.accent=colors[x.accent]?x.accent:"cyan";x.fontSize=Math.max(65,Math.min(160,Number(x.fontSize)||100));x.front=clean(x.front)||textHtml(x.frontText);x.back=clean(x.back)||textHtml(x.backText);x.status=x.status==="known"?"known":"review";x.reviews=Number(x.reviews)||0;x.interval=Number(x.interval)||0;x.due=x.due||day();x.createdAt=Number(x.createdAt)||Date.now();x.updatedAt=Number(x.updatedAt)||x.createdAt;return x};
const defaultReviewSettings=()=>({again:{value:10,unit:"minutes"},hard:{value:1,unit:"days"},good:{value:3,unit:"days"},easy:{value:7,unit:"days"}});const units={minutes:"min",hours:"h",days:"dia(s)",weeks:"semana(s)"};const reviewSettings=db=>{const d=defaultReviewSettings(),r=db.flashcardReviewSettings||{},out={};for(const k of ["again","hard","good","easy"])out[k]={value:Math.max(1,Number(r[k]?.value)||d[k].value),unit:units[r[k]?.unit]?r[k].unit:d[k].unit};return out};const intervalMs=x=>Math.max(1,Number(x?.value)||1)*({minutes:60000,hours:3600000,days:86400000,weeks:604800000}[x?.unit]||86400000);const intervalLabel=x=>{const n=Math.max(1,Number(x?.value)||1),u=units[x?.unit]||"dia(s)";return n+" "+u};const due=x=>{if(x?.dueAt)return Number(x.dueAt)<=Date.now();if(x?.due)return x.due<=day();return true};const nextReviewLabel=x=>{if(!x?.dueAt)return x?.due||"agora";const d=Number(x.dueAt)-Date.now();if(d<=0)return "agora";if(d<3600000)return "em "+Math.max(1,Math.ceil(d/60000))+" min";if(d<86400000)return "em "+Math.ceil(d/3600000)+" h";return "em "+Math.ceil(d/86400000)+" dia(s)"};
const CSS='.j5{width:100%;max-width:1540px;margin:auto;padding:8px 10px 60px;color:#f2f8ff;display:grid;gap:16px}.j5 *{box-sizing:border-box}.j5 button{border:1px solid #1b4b69;background:linear-gradient(180deg,#0b2235,#071827);color:#eaf8ff;border-radius:11px;padding:10px 13px;font-weight:850;cursor:pointer;transition:.18s}.j5 button:hover{border-color:#00e5ff;box-shadow:0 0 18px #00e5ff22;transform:translateY(-1px)}.j5 .primary{background:linear-gradient(135deg,#ffe34b,#ffb800);border-color:#ffe34b;color:#07111b}.j5 .danger{background:#180b12;border-color:#74374b;color:#ff9fb2}.j5-head{display:flex;justify-content:space-between;align-items:flex-end;gap:18px}.j5-kicker{color:#00e5ff;font-size:10px;letter-spacing:.22em;font-weight:950}.j5 h1{font-size:44px;line-height:1;margin:8px 0}.j5 p{margin:0;color:#8ea6ba}.j5-actions{display:flex;gap:8px;flex-wrap:wrap}.j5-stats{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}.j5-stat,.j5-panel{border:1px solid #173f59;border-radius:17px;background:linear-gradient(145deg,#081c2d,#06121f);box-shadow:0 18px 55px #0002}.j5-stat{padding:15px;min-height:92px;display:flex;flex-direction:column;justify-content:center}.j5-stat small{display:block;color:#7891a6;font-size:9px;text-transform:uppercase;letter-spacing:.14em}.j5-stat strong{display:block;font-size:30px;line-height:1;margin-top:7px}.j5-stat span{display:block;color:#7891a6;font-size:10px;margin-top:7px}.j5-accent{color:#00e5ff}.j5-alert{color:#ff7f98}.j5-new{color:#4d8dff}.j5-study-btn{background:linear-gradient(135deg,#00d9ff,#1677ff)!important;color:#03121d!important;border-color:#00d9ff!important;box-shadow:0 0 22px #00d9ff22!important}.j5-insights{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:10px}.j5-insight{border:1px solid #173f59;border-radius:15px;background:linear-gradient(145deg,#081c2d,#06121f);padding:14px}.j5-insight>div{display:flex;align-items:end;justify-content:space-between;gap:10px}.j5-insight small{color:#7891a6;text-transform:uppercase;letter-spacing:.12em;font-size:9px}.j5-insight strong{font-size:24px;color:#f2f8ff}.j5-insight span{display:block;color:#7891a6;font-size:10px;margin-top:8px}.j5-mini-bar{height:5px;background:#102c40;border-radius:10px;overflow:hidden;margin-top:10px}.j5-mini-bar i{display:block;height:100%;background:linear-gradient(90deg,#00e5ff,#2878ff);border-radius:10px}.j5-study-head-actions{display:flex;gap:8px;align-items:center}.j5-study-full{background:linear-gradient(135deg,#00d9ff,#1677ff)!important;color:#03121d!important;border-color:#00d9ff!important}.j5-study-shell{max-width:1380px}.j5-study-shell .j5-card{min-height:65vh;height:65vh}.j5-modal:fullscreen{padding:0;background:#020914}.j5-modal:fullscreen .j5-study-shell{width:100%;max-width:none;height:100vh;min-height:0;border:0;border-radius:0;padding:18px 4vw 10px;background:linear-gradient(145deg,#061827,#020b15);overflow:hidden}.j5-modal:fullscreen .j5-card{height:calc(100vh - 285px)!important;min-height:0}.j5-force-full{position:fixed!important;inset:0!important;z-index:999999!important;width:100vw!important;width:100dvw!important;height:100vh!important;height:100dvh!important;min-height:100vh!important;min-height:100dvh!important;background:#020914!important;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))!important;overflow:hidden!important;overscroll-behavior:none!important}.j5-force-full .j5-study-shell{width:100%;max-width:none;min-height:0;height:100%;border:0;border-radius:0;padding:6px 0 4px;background:linear-gradient(145deg,#061827,#020b15);overflow:hidden}.j5-force-full .j5-card{height:calc(100dvh - 285px)!important;min-height:0!important;margin-top:8px!important;padding:24px 14px!important;border-radius:18px!important}.j5-force-full .j5-content{max-height:calc(100% - 72px);overflow:auto}.j5-force-full .j5-focus-nav{margin-top:6px}.j5-force-full .j5-review-wrap{margin-top:6px}.j5-force-full .j5-study-head-actions{gap:6px}.j5-force-full .j5-study-full{display:none}.j5-force-full .j5-eh{gap:10px;padding-bottom:10px}.j5-force-full .j5-eh h2{font-size:20px;line-height:1.15}.j5-force-full .j5-eh p{font-size:10px}.j5-force-full .j5-focus-nav{gap:6px;margin-top:10px}.j5-force-full .j5-focus-nav button{min-width:0;flex:1;height:44px;padding:0 8px!important;font-size:12px}.j5-force-full .j5-focus-nav button[data-fflip]{flex:1.35}.j5-force-full .j5-content{font-size:calc(21px * var(--scale));max-height:none}.j5-force-full .j5-card-meta{gap:5px;margin-bottom:10px}.j5-force-full .j5-card-meta span{padding:5px 7px;font-size:7px}.j5-force-full .j5-hint{margin-top:14px;font-size:8px}.j5-filter{display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr auto;gap:8px}.j5-deck-manager{max-width:1050px}.j5-deck-layout{display:grid;grid-template-columns:.8fr 1.2fr;gap:14px;margin-top:18px}.j5-deck-list,.j5-subject-panel{border:1px solid #183d55;border-radius:16px;background:#061522;padding:14px}.j5-deck-toolbar{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.j5-deck-toolbar b{font-size:10px;letter-spacing:.15em;color:#00e5ff}.j5-deck-toolbar>div{display:flex;gap:8px;align-items:center}.j5-deck-items,.j5-subject-list{display:grid;gap:8px}.j5-deck-item{width:100%;text-align:left!important;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:13px!important;border-radius:12px!important}.j5-deck-item span{font-size:9px;color:#7891a6}.j5-deck-item.sel{border-color:#00e5ff!important;box-shadow:0 0 16px #00e5ff18!important;background:linear-gradient(135deg,#0a2a3d,#071827)!important}.j5-subject-row{display:flex;justify-content:space-between;align-items:center;padding:12px 13px;border:1px solid #183d55;border-radius:11px;background:#071a29}.j5-subject-row span{font-weight:800}.j5-subject-row button{padding:7px 9px;font-size:10px;background:#180b12!important;border-color:#74374b!important;color:#ff9fb2!important}@media(max-width:760px){.j5-deck-layout{grid-template-columns:1fr}}.j5-input,.j5-select,.j5-field input{width:100%;height:45px;background:#061522;border:1px solid #1b435c;border-radius:11px;color:#effaff;padding:0 12px;outline:none}.j5-input:focus,.j5-select:focus,.j5-field input:focus{border-color:#00e5ff;box-shadow:0 0 0 3px #00e5ff18}.j5-main{display:grid;grid-template-columns:1.55fr .75fr;gap:15px}.j5-panel{padding:18px;min-width:0}.j5-ph{display:flex;justify-content:space-between;align-items:center;gap:8px}.j5-ph h2{margin:0}.j5-muted{color:#7891a6;font-size:11px}.j5-progress{height:4px;background:#102c40;border-radius:9px;margin:12px 0;overflow:hidden}.j5-progress i{display:block;height:100%;background:linear-gradient(90deg,#00e5ff,#2878ff)}.j5-card{--a:#00e5ff;--soft:#00e5ff22;min-height:380px;height:clamp(380px,46vh,500px);position:relative;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:58px;border:1px solid var(--a);border-radius:22px;background:radial-gradient(circle at 50% 0,var(--soft),transparent 45%),linear-gradient(145deg,#082338,#061523);box-shadow:inset 0 0 90px #fff1,0 20px 65px #0004;cursor:pointer;overflow:auto}.j5-card-meta{display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap;margin:0 auto 18px;max-width:1000px}.j5-card-meta span{display:inline-flex;align-items:center;padding:6px 10px;border:1px solid #1b4b69;border-radius:999px;background:#071a2a;color:#9fb7c8;font-size:9px;letter-spacing:.1em;text-transform:uppercase;font-weight:850}.j5-card-meta .j5-meta-accent{color:var(--a);border-color:#246078}.j5-cardtop{position:absolute;top:17px;left:20px;right:20px;display:flex;justify-content:space-between}.j5-badge{font-size:9px;letter-spacing:.2em;font-weight:950;color:var(--a)}.j5-content{width:100%;font-size:calc(25px * var(--scale));line-height:1.55;overflow-wrap:anywhere}.j5-content h2{font-size:1.55em}.j5-content h3{font-size:1.25em}.j5-content p{color:inherit}.j5-hint{position:static;display:block;flex:0 0 auto;width:100%;margin-top:24px;color:var(--a);font-size:9px;line-height:1.4;letter-spacing:.18em;font-weight:950}.j5-review{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:9px}.j5-study-review{display:flex;gap:7px;align-items:stretch;margin-top:10px}.j5-study-review .j5-review{flex:1;margin-top:0}.j5-study-review .j5-review-gear{width:44px;flex:0 0 44px}.j5-study-review button{min-height:48px}.j5-bank{display:grid;gap:8px;max-height:560px;overflow:auto}.j5-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:center;padding:9px;border:1px solid #15364d;border-radius:11px;background:#061624;min-width:0}.j5-row>div:first-child{min-width:0}.j5-row-title{font-weight:900;font-size:13px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.j5-row-sub{font-size:9px;color:#7891a6;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.j5-row[data-select-id]{cursor:pointer;transition:transform .15s,border-color .15s,background .15s}.j5-row[data-select-id]:hover{transform:translateY(-1px);border-color:#18cfee;background:#071d2d}.j5-row[data-selected="true"]{border-color:var(--a);box-shadow:0 0 0 1px var(--a),0 0 18px rgba(0,229,255,.12)}.j5-row-actions{display:flex;gap:4px;flex:0 0 auto}.j5-row-actions button{padding:6px 7px!important;font-size:10px!important;line-height:1;white-space:nowrap}.j5-next{display:inline;margin-left:7px;font-size:9px;color:#7891a6}.j5-empty{text-align:center;padding:55px 18px;color:#7891a6;border:1px dashed #214b63;border-radius:14px}.j5-modal{position:fixed;inset:0;z-index:100000;background:#02070eee;backdrop-filter:blur(15px);overflow:auto;padding:22px}.j5-study-modal{overflow:hidden;padding:14px 22px}.j5-study-modal .j5-study-shell{width:min(1540px,100%);height:calc(100dvh - 28px);min-height:0;margin:auto;padding:16px 0 10px;overflow:hidden}.j5-study-modal .j5-eh{flex:0 0 auto;padding-bottom:10px}.j5-study-modal .j5-eh h2{font-size:30px;line-height:1.05;margin:5px 0}.j5-study-modal .j5-eh p{font-size:11px}.j5-study-modal .j5-card{height:calc(100dvh - 285px)!important;min-height:0!important;margin-top:10px!important;padding:28px 18px!important;overflow:auto}.j5-study-modal .j5-content{max-height:calc(100% - 85px);overflow:auto}.j5-study-modal .j5-focus-nav{flex:0 0 auto;margin-top:8px}.j5-study-modal .j5-review-wrap{flex:0 0 auto;margin-top:8px}.j5-study-modal .j5-review button{min-height:46px}.j5-study-modal .j5-hint{margin-top:12px}.j5-study-modal .j5-card-meta{margin-bottom:10px}.j5-editor{width:min(1280px,100%);margin:auto;min-height:calc(100vh - 44px);padding:24px;border:1px solid #24536c;border-radius:22px;background:linear-gradient(145deg,#081827,#06111d);box-shadow:0 30px 120px #000b}.j5-eh{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;padding-bottom:14px;border-bottom:1px solid #12364e}.j5-eh>div{min-width:0}.j5-eh>button{flex:0 0 auto}.j5-eh span{color:#00e5ff;font-size:9px;letter-spacing:.2em;font-weight:950}.j5-eh h2{font-size:32px;margin:7px 0}.j5-eh p{font-size:12px}.j5-fields{display:grid;grid-template-columns:1.3fr 1.2fr 1fr 1fr;gap:9px;margin:18px 0}.j5-field{font-size:9px;color:#8198aa;text-transform:uppercase;font-weight:900}.j5-field input{display:block;margin-top:6px}.j5-editgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.j5-editbox{border:1px solid #183d55;border-radius:15px;overflow:hidden;background:#061522}.j5-editlabel{padding:11px 13px;color:#00e5ff;font-size:9px;letter-spacing:.16em;font-weight:950;border-bottom:1px solid #183d55}.j5-tools{display:flex;gap:5px;flex-wrap:wrap;padding:8px;border-bottom:1px solid #183d55;background:#071a2a}.j5-tools button{padding:7px 9px;font-size:12px}.j5-area{min-height:340px;padding:16px;outline:none;line-height:1.65;color:#f2f8fb;overflow:auto}.j5-area:empty:before{content:attr(data-placeholder);color:#5f788b}.j5-colors,.j5-size{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px}.j5-colors b,.j5-size b{font-size:9px;color:#7891a6;text-transform:uppercase;letter-spacing:.12em}.j5-color{width:29px;height:29px;padding:0!important;border-radius:50%!important}.j5-color.cyan{background:#00e5ff}.j5-color.blue{background:#4d8dff}.j5-color.green{background:#00f5a0}.j5-color.purple{background:#a970ff}.j5-color.pink{background:#ff4fd8}.j5-color.yellow{background:#ffd21a}.j5-color.sel{outline:2px solid #fff;outline-offset:2px}.j5-size output{min-width:58px;text-align:center;color:#00e5ff;font-weight:900}.j5-preview{margin-top:12px;border:1px solid #183d55;border-radius:14px;padding:14px;background:#061522}.j5-previewbox{margin-top:8px;min-height:120px;padding:25px;border:1px solid var(--a);border-radius:14px;text-align:center;background:radial-gradient(circle at 50% 0,var(--soft),transparent 70%),#071827}.j5-foot{display:grid;grid-template-columns:auto 1fr auto auto;gap:8px;margin-top:14px}.j5-modal button{appearance:none!important;-webkit-appearance:none!important;font:inherit!important;background:linear-gradient(180deg,#0c2437,#071827)!important;color:#eaf8ff!important;border:1px solid #1b4f6d!important;box-shadow:inset 0 1px 0 #ffffff0a,0 8px 20px #0004!important}.j5-modal button:hover{border-color:#00e5ff!important;box-shadow:0 0 0 1px #00e5ff33,0 0 18px #00e5ff22!important;transform:translateY(-1px)}.j5-modal .j5-close{background:linear-gradient(180deg,#0b2235,#071827)!important;color:#dff7ff!important;border:1px solid #275773!important;border-radius:10px!important;padding:9px 14px!important;min-height:40px!important;height:40px!important;width:auto!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font-size:12px!important;font-weight:850!important;letter-spacing:.01em!important;box-shadow:0 8px 22px #0004!important}.j5-modal .j5-close:hover{border-color:#00e5ff!important;color:#fff!important;box-shadow:0 0 18px #00e5ff22,0 8px 22px #0005!important}.j5-modal .j5-focus-nav{display:flex;justify-content:center;align-items:center;gap:10px;margin-top:16px;padding:10px 0}.j5-modal .j5-focus-nav button{min-width:128px;height:42px;padding:0 18px!important;border-radius:11px!important;background:linear-gradient(180deg,#0b2032,#071624)!important;color:#cfe8f5!important;border:1px solid #234a62!important;box-shadow:0 5px 18px #0005!important;font-size:13px!important;font-weight:800!important;letter-spacing:.01em!important;transition:.18s ease!important}.j5-modal .j5-focus-nav button:hover{transform:translateY(-2px)!important;border-color:#00d9ff!important;color:#fff!important;box-shadow:0 0 0 1px #00d9ff22,0 8px 22px #0006!important}.j5-modal .j5-focus-nav button[data-fflip]{min-width:170px;background:linear-gradient(135deg,#00d9ff,#1677ff)!important;color:#03121d!important;border-color:#00d9ff!important;box-shadow:0 0 20px #00d9ff22!important}.j5-modal .j5-focus-nav button[data-fnext]{background:linear-gradient(180deg,#10283c,#0a1b2b)!important}.j5-modal .primary{background:linear-gradient(135deg,#00d9ff,#1677ff)!important;color:#03121d!important;border-color:#00d9ff!important;box-shadow:0 0 20px #00d9ff22!important}.j5-modal .danger{background:linear-gradient(180deg,#24101a,#150a11)!important;color:#ff9fb2!important;border-color:#71384d!important}.j5-card-palette{display:flex;gap:9px;margin-top:7px;align-items:center;padding:5px 2px}.j5-card-palette .j5-color{margin:0!important;width:30px!important;height:30px!important;min-width:30px!important;border-radius:50%!important;padding:0!important;display:block!important;position:relative}.j5-card-palette .j5-color.cyan{background:#00e5ff!important;box-shadow:0 0 12px #00e5ff66!important}.j5-card-palette .j5-color.blue{background:#4d8dff!important;box-shadow:0 0 12px #4d8dff55!important}.j5-card-palette .j5-color.green{background:#00f5a0!important;box-shadow:0 0 12px #00f5a055!important}.j5-card-palette .j5-color.purple{background:#a970ff!important;box-shadow:0 0 12px #a970ff55!important}.j5-card-palette .j5-color.pink{background:#ff4fd8!important;box-shadow:0 0 12px #ff4fd855!important}.j5-card-palette .j5-color.yellow{background:#ffd21a!important;box-shadow:0 0 12px #ffd21a55!important}.j5-card-palette .j5-color.sel{outline:2px solid #f4fbff!important;outline-offset:3px;transform:scale(1.08)}.j5-editlabel{display:flex;justify-content:space-between;align-items:center}.j5-editlabel em{font-size:9px;color:#607d91;font-style:normal;font-weight:500;letter-spacing:0}.j5-tools{gap:6px;padding:10px;background:linear-gradient(180deg,#081c2c,#061522);align-items:stretch}.j5-tools button{min-width:52px;height:44px;padding:6px 8px!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:9px!important}.j5-tools button small{font-size:7px;color:#7f9aad;font-weight:700;white-space:nowrap}.j5-tools button:hover small{color:#00e5ff}.j5-textcolors{display:flex;align-items:center;gap:7px;padding:7px 10px;border-bottom:1px solid #183d55;background:#061827}.j5-textcolors span{font-size:8px;text-transform:uppercase;letter-spacing:.12em;color:#7891a6;margin-right:2px}.j5-textcolor{width:18px!important;height:18px!important;min-width:18px!important;padding:0!important;border-radius:50%!important}.j5-textcolor.cyan{background:#00e5ff!important}.j5-textcolor.blue{background:#4d8dff!important}.j5-textcolor.green{background:#00f5a0!important}.j5-textcolor.purple{background:#a970ff!important}.j5-textcolor.pink{background:#ff4fd8!important}.j5-textcolor.yellow{background:#ffd21a!important}.j5-area{min-height:360px;font-size:16px}.j5-structured{display:grid;gap:0}.j5-structured-block{border-bottom:1px solid #183d55;background:#061522}.j5-structured-block:last-child{border-bottom:0}.j5-structured-label{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;font-size:8px;letter-spacing:.14em;text-transform:uppercase;color:#7891a6;font-weight:900;background:#071a2a}.j5-structured-label b{color:#00e5ff}.j5-structured-area{min-height:48px;padding:12px 14px;outline:none;line-height:1.55;color:#f2f8fb;overflow:auto}.j5-structured-area[data-role="body"]{min-height:190px}.j5-structured-area:empty:before{content:attr(data-placeholder);color:#5f788b}.j5-structured-area blockquote,.j5-area blockquote,.j5-preview-content blockquote{margin:12px 0;padding:10px 14px 10px 16px;border-left:4px solid var(--a);font-family:Georgia,"Times New Roman",serif;font-weight:800;color:#eaf6fb;background:#071a2a;border-radius:0 8px 8px 0;line-height:1.55}.j5-structured-area blockquote:before,.j5-area blockquote:before,.j5-preview-content blockquote:before{content:"“";color:var(--a);font-size:1.35em;margin-right:4px}.j5-structured-area blockquote>.j5-cite-line{display:block;margin:0;min-height:1.55em}.j5-structured-area h2{font-size:1.45em;line-height:1.2;margin:.1em 0}.j5-structured-area h3{font-size:1.15em;line-height:1.3;margin:.1em 0}.j5-structured-note{padding:7px 10px;color:#607d91;font-size:8px;border-top:1px solid #183d55;background:#061522}.j5-area h2{font-size:2em;line-height:1.2;color:#f7fbff;margin:.2em 0}.j5-area h3{font-size:1.35em;line-height:1.3;color:#dcecff;margin:.25em 0}.j5-editor-tools{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:12px;padding:11px 13px;border:1px solid #183d55;border-radius:13px;background:#061522;color:#7891a6;font-size:9px}.j5-editor-tools>div{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.j5-editor-tools b{text-transform:uppercase;letter-spacing:.1em;color:#8da6b8}.j5-editor-tools button{padding:7px 10px!important}.j5-editor-tools output{min-width:50px;text-align:center;color:#00e5ff;font-weight:900}.j5-editor-tools span{padding:4px 7px;border:1px solid #173b53;border-radius:6px;color:#6f899c}.j5-preview-head{display:flex;justify-content:space-between;align-items:center;gap:10px}.j5-preview-head b{font-size:9px;color:#00e5ff;letter-spacing:.16em}.j5-preview-head span{font-size:9px;color:#617d91}.j5-previewbox{padding:26px 32px!important;min-height:260px!important;max-height:520px;overflow:auto;text-align:left!important;display:block}.j5-preview-kicker{color:var(--a);font-size:9px;font-weight:950;letter-spacing:.18em;text-transform:uppercase;padding-bottom:10px;border-bottom:1px solid #173b53}.j5-preview-label{margin-top:18px;color:#617d91;font-size:8px;letter-spacing:.18em;font-weight:950}.j5-preview-content{margin:8px auto 0;color:#f1f7fb;line-height:1.6;overflow-wrap:anywhere;max-width:1000px}.j5-preview-content h2{margin:0 0 10px;text-align:center;font-size:1.65em;line-height:1.18;color:var(--a);font-weight:950}.j5-preview-content h3{margin:0 auto 16px;text-align:center;font-size:1.08em;line-height:1.35;color:#e8f4fb;font-weight:850}.j5-preview-content p,.j5-preview-content div{margin:0 0 9px}.j5-preview-content ul,.j5-preview-content ol{margin:8px 0 12px;padding-left:24px;text-align:left}.j5-preview-content li{margin:4px 0}.j5-preview-content span{color:#5f788b}.j5-preview-divider{height:1px;background:linear-gradient(90deg,transparent,var(--a),transparent);margin:24px 0}.j5-foot{align-items:center}.j5-study-shell .j5-card{padding:38px 48px!important}.j5-study-shell .j5-content{max-width:980px;margin:0 auto;padding:8px 14px 22px;line-height:1.65;text-align:left}.j5-study-shell .j5-content h2{margin:4px 0 12px;text-align:center;font-size:clamp(24px,3vw,38px);line-height:1.15;color:var(--a);font-weight:950}.j5-study-shell .j5-content h3{margin:0 0 22px;text-align:center;font-size:clamp(17px,1.7vw,24px);line-height:1.3;color:#edf7fb;font-weight:850}.j5-study-shell .j5-content p{margin:0 0 14px}.j5-study-shell .j5-content>div{margin:0 0 14px}.j5-study-shell .j5-content ul,.j5-study-shell .j5-content ol{margin:10px 0 16px;padding-left:28px}.j5-study-shell .j5-content li{margin:6px 0}.j5-study-shell .j5-content blockquote{margin:16px 0;padding:12px 18px;border-left:3px solid var(--a);background:#071a2a}.j5-study-shell .j5-content br+br{display:block;margin-bottom:10px}.j5-foot button{min-height:42px}@media(max-width:760px){.j5-fs-lock{overflow:hidden!important;position:fixed!important;width:100%!important;height:100%!important}.j5-modal{padding:10px}.j5-editor{padding:16px}.j5-tools button{min-width:46px}.j5-editlabel em{display:none}.j5-previewbox{padding:20px!important}}@media(max-width:1100px){.j5-stats{grid-template-columns:repeat(3,1fr)}.j5-main{grid-template-columns:1fr}.j5-filter{grid-template-columns:1fr 1fr}.j5-fields{grid-template-columns:1fr 1fr}}.j5-review-wrap{display:flex;align-items:stretch;gap:8px;margin-top:12px}.j5-review-wrap .j5-review{flex:1;margin-top:0}.j5-review-gear{width:54px;min-width:54px;border-radius:12px!important;border:1px solid #24536c!important;background:linear-gradient(180deg,#0c2437,#071827)!important;color:#00e5ff!important;font-size:22px!important;font-weight:900!important;cursor:pointer;box-shadow:0 0 0 1px #00e5ff10,0 8px 22px #0005!important;transition:.18s ease}.j5-review-gear:hover{transform:translateY(-2px) rotate(12deg)!important;border-color:#00e5ff!important;box-shadow:0 0 18px #00e5ff30,0 10px 24px #0006!important;color:#fff!important}@media(max-width:760px){.j5-review-wrap{gap:6px}.j5-review-gear{width:46px;min-width:46px}}.j5-review-settings{width:min(820px,100%);margin:auto;border-color:#12617b;box-shadow:0 0 0 1px #00e5ff18,0 0 55px #00e5ff16,0 30px 120px #000d}.j5-review-settings .j5-eh{padding-bottom:18px}.j5-review-settings .j5-eh h2{font-size:27px}.j5-settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.j5-setting-card{border:1px solid #19455f;border-radius:16px;padding:15px;background:linear-gradient(145deg,#081c2d,#061522);position:relative;overflow:hidden}.j5-setting-card header{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}.j5-setting-card header b{font-size:13px}.j5-setting-card header span{font-size:9px;color:#7891a6}.j5-setting-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}.j5-setting-row input,.j5-setting-row select{width:100%;height:44px;background:#061522;border:1px solid #1b435c;border-radius:10px;color:#effaff;padding:0 10px;font-weight:800}.j5-setting-card:nth-child(1){border-color:#a33b58;background:linear-gradient(145deg,#25101b,#081522)}.j5-setting-card:nth-child(2){border-color:#9b6b1c;background:linear-gradient(145deg,#241b0c,#081522)}.j5-setting-card:nth-child(3){border-color:#16b96a;background:linear-gradient(145deg,#09261b,#081522)}.j5-setting-card:nth-child(4){border-color:#009fc4;background:linear-gradient(145deg,#06232e,#081522)}.j5-setting-note{margin-top:12px;padding:12px;border:1px solid #173b53;border-radius:11px;background:#071827;color:#7891a6;font-size:10px;line-height:1.5}.j5-review-settings .j5-foot{margin-top:14px}.j5-review-settings .j5-foot button{min-width:150px}.j5-review-settings .j5-foot button.primary{box-shadow:0 0 20px #ffd21f22}.j5-next{display:block;margin-top:5px;font-size:9px;color:#7891a6}.j5-rating-label{display:block;font-size:8px;opacity:.75;margin-top:2px}@media(max-width:760px){.j5-insights{grid-template-columns:1fr}.j5-study-head-actions{flex-wrap:wrap}.j5-settings-grid{grid-template-columns:1fr}.j5-setting-row{grid-template-columns:1fr 1fr}}@media(max-width:760px){.j5-head{display:block}.j5-actions{margin-top:12px}.j5-stats,.j5-filter,.j5-fields,.j5-editgrid{grid-template-columns:1fr}.j5-card{min-height:420px;padding:55px 22px}.j5-review{grid-template-columns:1fr 1fr}.j5-foot{grid-template-columns:1fr}.j5-foot span{display:none}.j5 h1{font-size:36px}}';
function css(){if(document.getElementById("j5-css"))return;const s=document.createElement("style");s.id="j5-css";s.textContent=CSS;document.head.appendChild(s)}
function edit(old,onSave,onDelete){
 const c=old?norm(old):null,m=document.createElement("div");m.className="j5-modal";let accent=c?.accent||"cyan",size=c?.fontSize||100;
 m.innerHTML='<div class="j5-editor"><header class="j5-eh"><div><span>JUCA MENTOR · FLASHCARDS PRO</span><h2>'+(c?"Editar flashcard":"Novo flashcard")+'</h2><p>Editor visual completo. Selecione o texto e aplique título, subtítulo, cor neon, tamanho e estilo.</p></div><button class="j5-close" data-close aria-label="Fechar editor">✕&nbsp; Fechar</button></header><div class="j5-fields"><label class="j5-field">Título do flashcard<input id="j5t" value="'+esc(c?.title||"")+'" placeholder="Ex.: Poder Constituinte Originário"></label><label class="j5-field">Subtítulo<input id="j5sub" value="'+esc(c?.subtitle||"")+'" placeholder="Ex.: Conceito e características"></label><label class="j5-field">Concurso / Baralho<select id="j5d" class="j5-select">'+catalog(read()).flashcardDecks.map(d=>'<option value="'+esc(d.name)+'" '+(d.name===(c?.deck||"Geral")?"selected":"")+'>'+esc(d.name)+'</option>').join("")+'</select></label><label class="j5-field">Disciplina<select id="j5s" class="j5-select"></select></label><label class="j5-field">Tags<input id="j5g" value="'+esc(c?.tags||"")+'" placeholder="ex.: constitucional"></label><div class="j5-field"><span>Cor do cartão</span><div class="j5-card-palette">'+Object.keys(colors).map(k=>'<button type="button" class="j5-color '+k+(k===accent?" sel":"")+'" data-color="'+k+'" title="'+k+'"></button>').join("")+'</div></div></div><div class="j5-editgrid">'+["front","back"].map((x,i)=>'<section class="j5-editbox"><div class="j5-editlabel"><span>'+(i?"RESPOSTA":"PERGUNTA")+'</span><em>Selecione o texto para formatar</em></div><div class="j5-tools"><button type="button" data-c="bold"><b>B</b><small>Negrito</small></button><button type="button" data-c="italic"><i>I</i><small>Itálico</small></button><button type="button" data-c="underline"><u>U</u><small>Sublinhado</small></button><button type="button" data-c="formatBlock" data-v="h2"><strong>T</strong><small>Título</small></button><button type="button" data-c="formatBlock" data-v="h3"><strong>Tt</strong><small>Subtítulo</small></button><button type="button" data-c="fontSize" data-v="2">A−<small>Menor</small></button><button type="button" data-c="fontSize" data-v="5">A<small>Normal</small></button><button type="button" data-c="fontSize" data-v="6">A+<small>Maior</small></button><button type="button" data-c="insertUnorderedList">☷<small>Lista</small></button><button type="button" data-c="insertOrderedList">1.<small>Numerada</small></button><button type="button" data-c="justifyLeft">≡<small>Esquerda</small></button><button type="button" data-c="justifyCenter">≡<small>Centro</small></button><button type="button" data-c="formatBlock" data-v="blockquote">❝<small>Citação</small></button><button type="button" data-c="removeFormat">⌫<small>Limpar</small></button></div><div class="j5-textcolors"><span>Cor do texto</span>'+Object.keys(colors).map(k=>'<button type="button" class="j5-textcolor '+k+'" data-textcolor="'+colors[k][0]+'" title="'+k+'"></button>').join("")+'</div><div class="j5-structured" data-structured="'+x+'"><div class="j5-structured-block"><div class="j5-structured-label"><b>TÍTULO</b><span>Nome/ideia principal</span></div><div class="j5-structured-area" contenteditable="true" spellcheck="true" data-role="title" data-placeholder="'+(i?"Ex.: Qual é a resposta?":"Ex.: Poder Constituinte Originário")+'"></div></div><div class="j5-structured-block"><div class="j5-structured-label"><b>SUBTÍTULO</b><span>Complemento curto</span></div><div class="j5-structured-area" contenteditable="true" spellcheck="true" data-role="subtitle" data-placeholder="Ex.: Conceito, característica ou contexto"></div></div><div class="j5-structured-block"><div class="j5-structured-label"><b>TEXTO CORRIDO</b><span>Conteúdo principal</span></div><div class="j5-structured-area" contenteditable="true" spellcheck="true" data-role="body" data-placeholder="'+(i?"Digite a explicação da resposta…":"Digite a pergunta ou enunciado…")+'"></div></div><div class="j5-structured-note">Use os três espaços para manter todos os cards com a mesma organização visual.</div></div></section>').join("")+'</div><div class="j5-editor-tools"><div><b>Escala do cartão</b><button type="button" data-sm>A−</button><output id="j5out">'+size+'%</output><button type="button" data-sp>A+</button><button type="button" data-sreset>100%</button></div><div><b>Atalhos</b><span>Ctrl+B</span><span>Ctrl+I</span><span>Ctrl+U</span><span>Enter = novo parágrafo</span></div></div><div class="j5-preview"><div class="j5-preview-head"><b>PRÉ-VISUALIZAÇÃO</b><span>Como o card aparecerá na revisão</span></div><div class="j5-previewbox" id="j5prev"></div></div><footer class="j5-foot"><button type="button" class="danger" data-del '+(c?"":"disabled")+'>Excluir</button><span></span><button type="button" data-cancel>Cancelar</button><button type="button" class="primary" data-save>✓ Salvar flashcard</button></footer></div>';
 document.body.appendChild(m);
 const syncSubjects=()=>{
   const deckName=m.querySelector("#j5d")?.value||"Geral";
   const liveDb=catalog(read());
   const deck=liveDb.flashcardDecks.find(d=>d.name===deckName);
   const select=m.querySelector("#j5s");
   if(!select)return;
   const subjects=Array.isArray(deck?.subjects)&&deck.subjects.length?deck.subjects:["Geral"];
   const current=c?.subject||select.value||subjects[0];
   select.innerHTML=subjects.map(s=>'<option value="'+esc(s)+'">'+esc(s)+'</option>').join("");
   select.value=subjects.includes(current)?current:subjects[0];
 };
 syncSubjects();
 m.querySelector("#j5d")?.addEventListener("change",syncSubjects);
 const close=()=>m.remove();
 m.querySelector("[data-close]").onclick=close;
 m.querySelector("[data-cancel]").onclick=close;

 let active=m.querySelector('[data-structured="front"] [data-role="body"]');
 const focusArea=a=>{if(a){active=a;a.focus()}};
 const hydrateStructured=()=>{
   ["front","back"].forEach(side=>{
     const box=m.querySelector('[data-structured="'+side+'"]'); if(!box)return;
     const src=clean(c?.[side]||""),tmp=document.createElement("div"); tmp.innerHTML=src;
     const h2=tmp.querySelector("h2"),h3=tmp.querySelector("h3");
     const title=box.querySelector('[data-role="title"]'),sub=box.querySelector('[data-role="subtitle"]'),body=box.querySelector('[data-role="body"]');
     if(h2)title.innerHTML=h2.innerHTML; if(h3)sub.innerHTML=h3.innerHTML;
     if(h2||h3){tmp.querySelectorAll("h2,h3").forEach(n=>n.remove());body.innerHTML=tmp.innerHTML}else body.innerHTML=src;
   });
 };
 const structuredHtml=side=>{
   const box=m.querySelector('[data-structured="'+side+'"]');
   const t=clean(box?.querySelector('[data-role="title"]')?.innerHTML||"");
   const s=clean(box?.querySelector('[data-role="subtitle"]')?.innerHTML||"");
   const b=clean(box?.querySelector('[data-role="body"]')?.innerHTML||"");
   return (t?'<h2>'+t+'</h2>':"")+(s?'<h3>'+s+'</h3>':"")+(b?b:"");
 };
 hydrateStructured();
 const ensureCitationLines=q=>{
   if(!q)return;
   const direct=[...q.children];
   if(direct.length && direct.every(n=>n.classList.contains("j5-cite-line")))return;
   if(direct.length && direct.every(n=>n.tagName==="DIV")){
     direct.forEach(n=>n.classList.add("j5-cite-line"));
     return;
   }
   const frag=document.createDocumentFragment();
   let line=document.createElement("div");
   line.className="j5-cite-line";
   while(q.firstChild){
     const n=q.firstChild;
     q.removeChild(n);
     if(n.nodeType===1 && n.tagName==="BR"){
       frag.appendChild(line);
       line=document.createElement("div");
       line.className="j5-cite-line";
     }else line.appendChild(n);
   }
   if(line.hasChildNodes() || !frag.childNodes.length)frag.appendChild(line);
   q.appendChild(frag);
 };
 const selectionElement=()=>{
   const sel=window.getSelection();
   const node=sel?.anchorNode;
   return node?.nodeType===3?node.parentElement:node;
 };
 const currentCitationLine=()=>{
   const el=selectionElement();
   if(!el)return null;
   const direct=el.closest?.(".j5-cite-line");
   if(direct)return direct;
   const quote=el.closest?.("blockquote");
   if(!quote)return null;
   ensureCitationLines(quote);
   return [...quote.children].find(line=>line.contains(el)||line===el)||null;
 };
 const currentEditorLine=()=>{
   const sel=window.getSelection();
   if(!sel?.rangeCount)return null;
   const r=sel.getRangeAt(0);
   const node=r.startContainer?.nodeType===3?r.startContainer.parentElement:r.startContainer;
   const direct=node?.closest?.(".j5-cite-line,.j5-normal-line");
   if(direct)return direct;
   const area=node?.closest?.(".j5-structured-area");
   if(!area)return null;
   const all=[...area.querySelectorAll(".j5-cite-line,.j5-normal-line")];
   for(const line of all){
     try{
       const rr=document.createRange();
       rr.selectNodeContents(line);
       if(r.compareBoundaryPoints(Range.START_TO_END,rr)>=0 && r.compareBoundaryPoints(Range.END_TO_START,rr)<=0)return line;
     }catch{}
   }
   return null;
 };
 const caretAtStart=node=>{
   const sel=window.getSelection();
   if(!sel?.rangeCount||!sel.isCollapsed||!node)return false;
   const r=sel.getRangeAt(0);
   const start=document.createRange();
   start.selectNodeContents(node);
   start.collapse(true);
   return r.compareBoundaryPoints(Range.START_TO_START,start)===0;
 };
 const splitNormalLine=line=>{
   if(!line||!line.parentNode)return false;
   const range=window.getSelection()?.rangeCount?window.getSelection().getRangeAt(0).cloneRange():null;
   if(!range||!line.contains(range.startContainer))return false;
   if(!range.collapsed)range.deleteContents();
   const tail=range.cloneRange();
   tail.setEndAfter(line);
   const frag=tail.extractContents();
   const next=document.createElement("div");
   next.className="j5-normal-line";
   if(frag.childNodes.length)next.appendChild(frag);
   else next.appendChild(document.createElement("br"));
   line.after(next);
   placeCaretEnd(next);
   return next;
 };
 const currentEditableBlock=()=>{
   const line=currentEditorLine();
   if(line)return line;
   const el=selectionElement();
   if(!el)return null;
   const area=el.closest?.(".j5-structured-area");
   if(!area)return null;
   const block=el.closest?.("h2,h3,p,div,li");
   return block&&block!==area?block:area;
 };
 const placeCaretEnd=node=>{
   if(!node)return;
   const sel=window.getSelection(),r=document.createRange();
   r.selectNodeContents(node);
   r.collapse(false);
   sel?.removeAllRanges();
   sel?.addRange(r);
 };
 const splitCitationLine=line=>{
   const quote=line?.closest("blockquote");
   if(!quote||!line||!quote.parentNode)return false;
   const parent=quote.parentNode;
   const children=[...quote.children];
   const idx=children.indexOf(line);
   if(idx<0)return false;
   const before=children.slice(0,idx);
   const after=children.slice(idx+1);
   const normal=document.createElement("div");
   normal.className="j5-normal-line";
   while(line.firstChild)normal.appendChild(line.firstChild);
   let afterQuote=null;
   if(after.length){
     afterQuote=document.createElement("blockquote");
     after.forEach(n=>afterQuote.appendChild(n));
   }
   quote.removeChild(line);
   if(before.length){
     quote.after(normal);
   }else{
     parent.insertBefore(normal,quote);
   }
   if(afterQuote)normal.after(afterQuote);
   if(!quote.children.length)quote.remove();
   placeCaretEnd(normal);
   return normal;
 };
 const normalizeCitations=a=>{
   const quotes=[...a.querySelectorAll("blockquote")];
   quotes.forEach(q=>{
     ensureCitationLines(q);
     let next=q.nextElementSibling;
     while(next&&next.tagName==="BLOCKQUOTE"){
       ensureCitationLines(next);
       while(next.firstChild)q.appendChild(next.firstChild);
       next.remove();
       next=q.nextElementSibling;
     }
     if(!q.children.length)q.remove();
   });
 };
 const deactivateCitationLine=()=>{
   const line=currentCitationLine();
   if(!line)return null;
   return splitCitationLine(line);
 };
 const activateCitationLine=()=>{
   const existing=currentCitationLine();
   if(existing)return existing;
   const block=currentEditableBlock();
   if(!block)return null;
   const quote=document.createElement("blockquote");
   const line=document.createElement("div");
   line.className="j5-cite-line";
   while(block.firstChild)line.appendChild(block.firstChild);
   quote.appendChild(line);
   block.replaceWith(quote);
   placeCaretEnd(line);
   return line;
 };
 m.querySelectorAll(".j5-structured-area").forEach(a=>{
   a.addEventListener("focus",()=>active=a);
   a.addEventListener("keydown",e=>{
     const line=currentEditorLine();
     if(e.key==="Backspace" && !e.shiftKey && line?.classList.contains("j5-normal-line") && caretAtStart(line)){
       const quote=line.previousElementSibling?.tagName==="BLOCKQUOTE"?line.previousElementSibling:null;
       if(quote){
         ensureCitationLines(quote);
         const target=quote.lastElementChild;
         if(target?.classList.contains("j5-cite-line")){
           e.preventDefault();
           while(line.firstChild)target.appendChild(line.firstChild);
           line.remove();
           placeCaretEnd(target);
           preview();
           return;
         }
       }
     }
     if(e.key!=="Enter" || e.shiftKey)return;
     if(line?.classList.contains("j5-normal-line")){
       e.preventDefault();
       const next=splitNormalLine(line);
       if(next)preview();
       return;
     }
     if(!line?.classList.contains("j5-cite-line"))return;
     e.preventDefault();
     const sel=window.getSelection();
     if(!sel?.rangeCount)return;
     const range=sel.getRangeAt(0).cloneRange();
     if(!range.collapsed)range.deleteContents();
     const tail=range.cloneRange();
     tail.setEndAfter(line);
     const frag=tail.extractContents();
     const next=document.createElement("div");
     next.className="j5-cite-line";
     if(frag.childNodes.length)next.appendChild(frag);
     else next.appendChild(document.createElement("br"));
     line.after(next);
     placeCaretEnd(next);
     preview();
   });
   a.addEventListener("input",()=>{normalizeCitations(a);preview()});
   a.addEventListener("paste",e=>{
     e.preventDefault();
     document.execCommand("insertText",false,e.clipboardData?.getData("text/plain")||"");
     preview();
   });
 });
 m.querySelectorAll(".j5-tools button").forEach(b=>{
   b.addEventListener("mousedown",e=>e.preventDefault());
   b.onclick=()=>{
     const cmd=b.dataset.c,v=b.dataset.v||null;
     const sel=window.getSelection();
     const savedRange=sel?.rangeCount?sel.getRangeAt(0).cloneRange():null;
     const rangeElement=r=>{
       if(!r)return null;
       const n=r.startContainer;
       return n?.nodeType===3?n.parentElement:n;
     };
     const savedElement=rangeElement(savedRange);
     const savedLine=savedElement?.closest?.(".j5-cite-line,.j5-normal-line")||null;
     focusArea(active);
     if(savedRange){try{sel.removeAllRanges();sel.addRange(savedRange)}catch{}}
     if(cmd==="removeFormat"){
       const line=savedLine||currentEditorLine();
       if(line){
         let normal=line;
         if(line.classList.contains("j5-cite-line")){
           normal=splitCitationLine(line);
         }
         if(normal){
           normal.classList.add("j5-normal-line");
           normal.querySelectorAll("span,b,strong,i,em,u,s,del,font").forEach(n=>{
             while(n.firstChild)n.parentNode.insertBefore(n.firstChild,n);
             n.remove();
           });
           normal.querySelectorAll("h2,h3,p,blockquote").forEach(n=>{
             const wrap=document.createDocumentFragment();
             while(n.firstChild)wrap.appendChild(n.firstChild);
             n.replaceWith(wrap);
           });
           placeCaretEnd(normal);
           active?.focus();
         }
       }else{
         document.execCommand("removeFormat",false,null);
       }
     }else if(cmd==="formatBlock" && v==="blockquote"){
       const line=savedLine||currentCitationLine();
       if(line){
         const normal=splitCitationLine(line);
         if(normal)placeCaretEnd(normal);
       }else{
         activateCitationLine();
       }
       if(active)normalizeCitations(active);
     }else{
       document.execCommand(cmd,false,v);
     }
     active?.focus();
     preview();
   };
 });
 m.querySelectorAll("[data-textcolor]").forEach(b=>{
   b.addEventListener("mousedown",e=>e.preventDefault());
   b.onclick=()=>{focusArea(active);document.execCommand("foreColor",false,b.dataset.textcolor);active?.focus();preview()};
 });
 m.querySelectorAll("[data-color]").forEach(b=>b.onclick=()=>{accent=b.dataset.color;m.querySelectorAll("[data-color]").forEach(x=>x.classList.toggle("sel",x===b));preview()});

 function preview(){
   const q=structuredHtml("front"),r=structuredHtml("back"),t=esc(m.querySelector("#j5t").value||"Sem título"),a=colors[accent],p=m.querySelector("#j5prev");
   p.style.setProperty("--a",a[0]);p.style.setProperty("--soft",a[1]);
   p.innerHTML='<div class="j5-preview-kicker">'+t+'</div><div class="j5-preview-label">PERGUNTA</div><div class="j5-preview-content" style="font-size:'+(19*size/100)+'px">'+(q||'<span>Digite a pergunta…</span>')+'</div><div class="j5-preview-divider"></div><div class="j5-preview-label">RESPOSTA</div><div class="j5-preview-content" style="font-size:'+(17*size/100)+'px">'+(r||'<span>Digite a resposta…</span>')+'</div>'
 }
 m.querySelector("[data-sm]").onclick=()=>{size=Math.max(65,size-5);m.querySelector("#j5out").textContent=size+"%";preview()};
 m.querySelector("[data-sp]").onclick=()=>{size=Math.min(160,size+5);m.querySelector("#j5out").textContent=size+"%";preview()};
 m.querySelector("[data-sreset]").onclick=()=>{size=100;m.querySelector("#j5out").textContent="100%";preview()};
 m.querySelector("[data-del]").onclick=()=>{if(c&&confirm("Excluir este flashcard definitivamente?")){onDelete(c.id);close()}};
 m.querySelector("[data-save]").onclick=()=>{
   const front=structuredHtml("front"),back=structuredHtml("back");
   if(!front||!back)return alert("Preencha pergunta e resposta.");
   onSave(norm({...c,id:c?.id||uid(),title:m.querySelector("#j5t").value,subtitle:m.querySelector("#j5sub").value,deck:m.querySelector("#j5d").value,subject:m.querySelector("#j5s").value,tags:m.querySelector("#j5g").value,front,back,accent,fontSize:size,updatedAt:Date.now()}));close();
 };
 preview();setTimeout(()=>m.querySelector("#j5t")?.focus(),30);
}
function reviewSettingsModal(db){const current=reviewSettings(db),m=document.createElement("div");m.className="j5-modal";const item=(key,label,desc)=>'<section class="j5-setting-card"><header><b>'+label+'</b><span>'+desc+'</span></header><div class="j5-setting-row"><input id="j5rs-'+key+'" type="number" min="1" step="1" value="'+current[key].value+'"><select id="j5ru-'+key+'"><option value="minutes" '+(current[key].unit==="minutes"?"selected":"")+'>Minutos</option><option value="hours" '+(current[key].unit==="hours"?"selected":"")+'>Horas</option><option value="days" '+(current[key].unit==="days"?"selected":"")+'>Dias</option><option value="weeks" '+(current[key].unit==="weeks"?"selected":"")+'>Semanas</option></select></div></section>';m.innerHTML='<div class="j5-editor j5-review-settings"><header class="j5-eh"><div><span>JUCA MENTOR · SISTEMA DE REVISÃO</span><h2>Configurar modo de revisão</h2><p>Defina exatamente quanto tempo deve passar após cada avaliação. O card sai da sessão atual e volta automaticamente quando chegar o horário.</p></div><button class="j5-close" data-rs-close>✕&nbsp; Fechar</button></header><div class="j5-settings-grid">'+item("again","↺ Novamente","Revisar novamente")+item("hard","⚠ Difícil","Domínio baixo")+item("good","✓ Bom","Domínio adequado")+item("easy","★ Fácil","Domínio alto")+'</div><div class="j5-setting-note"><b>Como funciona:</b> minutos e horas permitem revisões no mesmo dia; dias e semanas programam a próxima revisão. Você pode alterar cada intervalo individualmente.</div><footer class="j5-foot"><button data-rs-restore>↻ Restaurar padrão</button><span></span><button data-rs-cancel>Cancelar</button><button class="primary" data-rs-save>▣ Salvar configurações</button></footer></div>';m.style.zIndex="999999";m.style.pointerEvents="auto";document.body.appendChild(m);const close=()=>m.remove();m.querySelector("[data-rs-close]").onclick=close;m.querySelector("[data-rs-cancel]").onclick=close;m.querySelector("[data-rs-restore]").onclick=()=>{const d=defaultReviewSettings();for(const k of ["again","hard","good","easy"]){m.querySelector("#j5rs-"+k).value=d[k].value;m.querySelector("#j5ru-"+k).value=d[k].unit}};m.querySelector("[data-rs-save]").onclick=()=>{const out={};for(const k of ["again","hard","good","easy"])out[k]={value:Math.max(1,Number(m.querySelector("#j5rs-"+k).value)||1),unit:m.querySelector("#j5ru-"+k).value};db.flashcardReviewSettings=out;save(db);close();window.__jfcReviewed=new Set();window.__jfcI=0;render(document.querySelector("#page"))};m.addEventListener("click",e=>{if(e.target===m)close();else e.stopPropagation()});m.addEventListener("pointerdown",e=>e.stopPropagation());}function render(root){
 css();const db=read();db.flashcards=db.flashcards.map(norm);catalog(db);const all=db.flashcards,q=String(window.__jfcQ||""),deck=String(window.__jfcDeck||"all"),subject=String(window.__jfcSubject||"all"),status=String(window.__jfcStatus||"all"),rs=reviewSettings(db),reviewed=window.__jfcReviewed instanceof Set?window.__jfcReviewed:new Set(),scale=Math.max(.65,Math.min(1.6,Number(localStorage.getItem("juca-fc-scale-v6")||1))),decks=db.flashcardDecks.map(x=>x.name).sort((a,b)=>a.localeCompare(b,"pt-BR")),subjects=[...new Set((deck==="all"?db.flashcardDecks.flatMap(x=>x.subjects||[]):(db.flashcardDecks.find(x=>x.name===deck)?.subjects||["Geral"])))].filter(Boolean).sort((a,b)=>a.localeCompare(b,"pt-BR")),list=all.filter(x=>!reviewed.has(String(x.id))&&(!q||[x.title,x.subtitle,x.front,x.back,x.tags,x.deck,x.subject].join(" ").toLowerCase().includes(q.toLowerCase()))&&(deck==="all"||x.deck===deck)&&(subject==="all"||x.subject===subject)&&(status==="all"||(status==="due"&&due(x))||(status==="review"&&x.status==="review")||(status==="known"&&x.status==="known")));let i=Math.min(Number(window.__jfcI||0),Math.max(0,list.length-1));const card=list[i],flip=!!window.__jfcFlip,a=colors[card?.accent||"cyan"];
 const today=day(),reviewsToday=all.filter(x=>x.reviews>0&&new Date(x.updatedAt||0).toISOString().slice(0,10)===today).length,overdueCount=all.filter(x=>x.reviews>0&&(x.dueAt?Number(x.dueAt)<Date.now():x.due<today)).length,newCount=all.filter(x=>x.reviews===0).length,todayCount=all.filter(x=>x.dueAt?new Date(Number(x.dueAt)).toISOString().slice(0,10)===today:x.due===today).length;
 root.innerHTML='<div class="j5"><header class="j5-head"><div><span class="j5-kicker">JUCA MENTOR · MEMORIZAÇÃO INTELIGENTE</span><h1>Flashcards</h1><p>Editor profissional, revisão espaçada e controle real da leitura.</p></div><div class="j5-actions"><button data-import>⇧ Importar</button><button data-export>⇩ Exportar</button><button class="j5-study-btn" data-full>▶ Estudar</button><button data-review-settings>⚙ Configurar revisão</button><button data-deck-manager>▦ Baralhos</button><button class="primary" data-new>＋ Criar flashcard</button></div></header><section class="j5-stats"><div class="j5-stat"><small>Flashcards</small><strong>'+all.length+'</strong><span>cards na biblioteca</span></div><div class="j5-stat"><small>Revisões hoje</small><strong class="j5-accent">'+todayCount+'</strong><span>programadas para hoje</span></div><div class="j5-stat"><small>Atrasadas</small><strong class="j5-alert">'+overdueCount+'</strong><span>precisam de atenção</span></div><div class="j5-stat"><small>Novos</small><strong class="j5-new">'+newCount+'</strong><span>ainda não estudados</span></div></section><section class="j5-insights"><div class="j5-insight"><div><small>Progresso da sessão</small><strong>'+(list.length?Math.round((i/list.length)*100):0)+'%</strong></div><div class="j5-mini-bar"><i style="width:'+(list.length?Math.round((i/list.length)*100):0)+'%"></i></div><span>'+i+' de '+list.length+' cards percorridos</span></div><div class="j5-insight"><div><small>Retenção</small><strong>'+(all.length?Math.round(all.filter(x=>x.status==="known").length/all.length*100):0)+'%</strong></div><span>baseada nos cards marcados como conhecidos</span></div><div class="j5-insight"><div><small>Baralhos ativos</small><strong>'+decks.length+'</strong></div><span>'+all.filter(x=>x.reviews>0).length+' cards já revisados</span></div></section><section class="j5-filter"><input class="j5-input" id="j5q" value="'+esc(q)+'" placeholder="Pesquisar título, pergunta, resposta, disciplina ou concurso…"><select class="j5-select" id="j5deck"><option value="all">Todos os concursos</option>'+decks.map(x=>'<option '+(x===deck?"selected":"")+' value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select><select class="j5-select" id="j5subject"><option value="all">Todas as disciplinas</option>'+subjects.map(x=>'<option '+(x===subject?"selected":"")+' value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select><select class="j5-select" id="j5status"><option value="all" '+(status==="all"?"selected":"")+'>Todos</option><option value="due" '+(status==="due"?"selected":"")+'>Vencidos agora</option><option value="review" '+(status==="review"?"selected":"")+'>Em revisão</option><option value="known" '+(status==="known"?"selected":"")+'>Conhecidos</option></select><button data-reset>↺ Nova sessão</button></section><section class="j5-main"><section class="j5-panel"><div class="j5-ph"><div><h2>Revisão</h2><span class="j5-muted">'+(card?"Card "+(i+1)+" de "+list.length+" · "+esc(card.deck)+" · "+esc(card.subject||"Geral"):"Nenhum card na fila")+'</span></div><div><button data-minus>A−</button> <button data-scale>'+Math.round(scale*100)+'%</button> <button data-plus>A+</button></div></div><div class="j5-progress"><i style="width:'+(list.length?Math.round((i+1)/list.length*100):0)+'%"></i></div>'+(card?'<div class="j5-card" data-flip style="--a:'+a[0]+';--soft:'+a[1]+'"><div class="j5-cardtop"><span class="j5-badge">'+(flip?"RESPOSTA":"PERGUNTA")+'</span><span class="j5-muted">'+esc(card.deck)+' · '+esc(card.subject||"Geral")+' · '+card.fontSize+'%</span></div><div><div class="j5-card-meta"><span class="j5-meta-accent">Concurso: '+esc(card.deck||"Geral")+'</span><span>Disciplina: '+esc(card.subject||"Geral")+'</span></div><div style="color:#7891a6;font-size:11px;letter-spacing:.18em;text-transform:uppercase">'+esc(card.title)+'</div>'+(card.subtitle?'<div style="color:#a9bdd0;font-size:13px;margin:9px 0 16px">'+esc(card.subtitle)+'</div>':'')+'<div class="j5-content" style="--scale:'+scale+'">'+clean(flip?card.back:card.front)+'</div></div><span class="j5-hint">'+(flip?"Clique para voltar":"Clique ou pressione Espaço para revelar")+'</span></div><div class="j5-review-wrap"><div class="j5-review"><button data-again class="danger">↺ Novamente<span class="j5-rating-label">'+intervalLabel(rs.again)+'</span></button><button data-hard>⚠ Difícil<span class="j5-rating-label">'+intervalLabel(rs.hard)+'</span></button><button data-good>✓ Bom<span class="j5-rating-label">'+intervalLabel(rs.good)+'</span></button><button data-easy class="primary">★ Fácil<span class="j5-rating-label">'+intervalLabel(rs.easy)+'</span></button></div><button type="button" class="j5-review-gear" data-review-settings title="Configurar intervalos de revisão" aria-label="Configurar intervalos de revisão" tabindex="0">⚙</button></div><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px;margin-top:8px"><button data-prev>← Anterior</button><button data-edit>✎ Editar</button><button data-delete class="danger">⌫ Excluir</button></div>':'<div class="j5-empty"><b>Nenhum flashcard nesta fila.</b><br><br>Crie um novo card ou altere o filtro.</div>')+'</section><section class="j5-panel"><div class="j5-ph"><div><h2>Banco de cards</h2><span class="j5-muted">'+list.length+' card(s) na fila</span></div></div><div class="j5-bank">'+(list.length?list.map(x=>'<article class="j5-row" data-select-id="'+esc(x.id)+'" data-selected="'+(card&&String(card.id)===String(x.id)?"true":"false")+'" title="Clique para selecionar este card na revisão"><div><div class="j5-row-title">'+esc(x.title)+'</div><div class="j5-row-sub">'+esc(x.deck)+' · '+esc(x.subject||"Geral")+' · '+esc(x.tags||"sem tags")+'<span class="j5-next">Próxima: '+esc(nextReviewLabel(x))+'</span></div></div><div class="j5-row-actions"><button data-edit-id="'+esc(x.id)+'">Editar</button><button class="danger" data-delete-id="'+esc(x.id)+'">Excluir</button></div></article>').join(""):'<div class="j5-empty">A biblioteca está vazia.</div>')+'</div></section></section></div>';
 const rr=()=>{window.__jfcI=i;window.__jfcFlip=false;render(root)},set=(k,v)=>{window[k]=v;window.__jfcI=0;window.__jfcFlip=false;render(root)};root.querySelector("#j5q").oninput=e=>{window.__jfcQ=e.target.value;window.__jfcI=0;render(root)};root.querySelector("#j5deck").onchange=e=>{window.__jfcDeck=e.target.value;window.__jfcSubject="all";window.__jfcI=0;window.__jfcFlip=false;render(root)};root.querySelector("#j5subject").onchange=e=>set("__jfcSubject",e.target.value);root.querySelector("#j5status").onchange=e=>set("__jfcStatus",e.target.value);root.querySelector("[data-deck-manager]").onclick=()=>deckManager(db,()=>render(root));root.querySelector("[data-reset]").onclick=()=>{window.__jfcQ="";window.__jfcDeck="all";window.__jfcSubject="all";window.__jfcStatus="all";window.__jfcI=0;window.__jfcReviewed=new Set();render(root)};root.querySelector("[data-minus]").onclick=()=>{localStorage.setItem("juca-fc-scale-v6",Math.max(.65,scale-.1));rr()};root.querySelector("[data-plus]").onclick=()=>{localStorage.setItem("juca-fc-scale-v6",Math.min(1.6,scale+.1));rr()};root.querySelector("[data-scale]").onclick=()=>{localStorage.setItem("juca-fc-scale-v6",1);rr()};root.querySelector("[data-flip]")?.addEventListener("click",()=>{window.__jfcFlip=!window.__jfcFlip;render(root)});
 root.querySelector("[data-prev]")?.addEventListener("click",()=>{i=(i-1+list.length)%list.length;rr()});
 const review=mode=>{if(!card)return;const cfg=rs[mode]||rs.good,ms=intervalMs(cfg),dueAt=Date.now()+ms;card.status=mode==="again"||mode==="hard"?"review":"known";card.interval=Math.max(1,Math.round(ms/86400000*1000)/1000);card.reviews=(card.reviews||0)+1;card.lastReview=day();card.lastRating=mode;card.dueAt=dueAt;card.due=new Date(dueAt).toISOString().slice(0,10);card.updatedAt=Date.now();save(db);if(!(window.__jfcReviewed instanceof Set))window.__jfcReviewed=new Set();window.__jfcReviewed.add(String(card.id));window.__jfcFlip=false;window.__jfcI=Math.min(i,Math.max(0,list.length-2));render(root)};root.querySelector("[data-again]")?.addEventListener("click",()=>review("again"));root.querySelector("[data-hard]")?.addEventListener("click",()=>review("hard"));root.querySelector("[data-good]")?.addEventListener("click",()=>review("good"));root.querySelector("[data-easy]")?.addEventListener("click",()=>review("easy"));const openReviewSettings=()=>reviewSettingsModal(db);root.querySelectorAll("[data-review-settings]").forEach(gear=>{gear.onclick=null;gear.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openReviewSettings()},true);gear.addEventListener("pointerup",e=>{e.preventDefault();e.stopImmediatePropagation();openReviewSettings()},true);gear.addEventListener("touchend",e=>{e.preventDefault();e.stopImmediatePropagation();openReviewSettings()},{capture:true,passive:false})});root.addEventListener("click",e=>{const gear=e.target.closest?.("[data-review-settings]");if(gear){e.preventDefault();e.stopImmediatePropagation();openReviewSettings()}},{capture:true});
 const remove=async id=>{const x=db.flashcards.find(c=>String(c.id)===String(id));if(!x||!confirm("Excluir \""+x.title.replace(/"/g,"'")+"\" definitivamente?"))return;db.flashcards=db.flashcards.filter(c=>String(c.id)!==String(id));try{await save(db,{allowShrink:true});window.__jfcI=0;render(root)}catch(e){alert("Não foi possível confirmar a exclusão na nuvem. O flashcard foi mantido.");console.error("[PRF JUCA FLASHCARD DELETE]",e)}};root.querySelector("[data-delete]")?.addEventListener("click",()=>remove(card?.id));root.querySelectorAll("[data-delete-id]").forEach(b=>b.onclick=()=>remove(b.dataset.deleteId));
 root.querySelectorAll("[data-select-id]").forEach(row=>row.onclick=e=>{if(e.target.closest("button"))return;const id=row.dataset.selectId;const pos=list.findIndex(x=>String(x.id)===String(id));if(pos<0)return;i=pos;window.__jfcI=pos;window.__jfcFlip=false;render(root)});
 root.querySelector("[data-edit]")?.addEventListener("click",()=>edit(card,x=>{const n=db.flashcards.find(c=>String(c.id)===String(x.id));if(n)Object.assign(n,x);save(db);rr()},remove));root.querySelectorAll("[data-edit-id]").forEach(b=>b.onclick=()=>{const x=db.flashcards.find(c=>String(c.id)===String(b.dataset.editId));if(x)edit(x,y=>{const n=db.flashcards.find(c=>String(c.id)===String(y.id));if(n)Object.assign(n,y);save(db);render(root)},remove)});
 root.querySelector("[data-new]").onclick=()=>edit(null,x=>{db.flashcards.push(x);save(db);window.__jfcStatus="all";window.__jfcReviewed=new Set();window.__jfcI=db.flashcards.length-1;render(root)},remove);
 root.querySelector("[data-export]").onclick=()=>{const b=new Blob([JSON.stringify({version:6,flashcards:all},null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="juca-flashcards-v6.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
 root.querySelector("[data-import]").onclick=()=>{const inp=document.createElement("input");inp.type="file";inp.accept=".json,application/json";inp.onchange=async()=>{try{const raw=JSON.parse(await inp.files[0].text()),arr=Array.isArray(raw)?raw:raw.flashcards;if(!Array.isArray(arr))throw 0;const map=new Map(db.flashcards.map(x=>[String(x.id),x]));arr.map(norm).forEach(x=>map.set(String(x.id),x));db.flashcards=[...map.values()];save(db);window.__jfcStatus="all";render(root)}catch{alert("Arquivo inválido.")}};inp.click()};
 root.querySelector("[data-full]").onclick=()=>{if(!card)return;let fullFlip=!!window.__jfcFlip;const f=document.createElement("div");f.className="j5-modal j5-study-modal";const unlockMobile=()=>{document.documentElement.classList.remove("j5-fs-lock");document.body.classList.remove("j5-fs-lock")};const draw=()=>{const current=list[i]||card;const ca=colors[current?.accent||"cyan"];f.innerHTML='<div class="j5-editor j5-study-shell" style="--a:'+ca[0]+';--soft:'+ca[1]+'"><header class="j5-eh"><div><span>JUCA MENTOR · MODO ESTUDO</span><h2>'+esc(current.title)+'</h2><p>'+esc(current.subtitle||current.deck)+'</p></div><div class="j5-study-head-actions"><button class="j5-study-full" data-fscreen>⛶ Tela cheia</button><button class="j5-close" data-fclose>✕&nbsp; Fechar</button></div></header><div class="j5-card" data-fcard style="--a:'+ca[0]+';--soft:'+ca[1]+';min-height:70vh;margin-top:14px;cursor:pointer"><div class="j5-cardtop"><span class="j5-badge">'+(fullFlip?"RESPOSTA":"PERGUNTA")+'</span><span class="j5-muted">'+esc(current.deck)+' · '+esc(current.subject||"Geral")+'</span></div><div class="j5-card-meta"><span class="j5-meta-accent">Concurso: '+esc(current.deck||"Geral")+'</span><span>Disciplina: '+esc(current.subject||"Geral")+'</span></div><div class="j5-content" style="--scale:'+Math.max(1.1,scale)+'">'+clean(fullFlip?current.back:current.front)+'</div><span class="j5-hint">'+(fullFlip?"Clique ou Espaço para voltar à pergunta":"Clique ou Espaço para revelar a resposta")+'</span></div><div class="j5-focus-nav"><button data-fprev>←&nbsp; Anterior</button><button data-fflip class="primary">'+(fullFlip?"↩ Voltar":"↻ Revelar resposta")+'</button><button data-fnext>Próximo&nbsp; →</button></div><div class="j5-review-wrap j5-study-review"><div class="j5-review"><button data-fagain class="danger">↺ Novamente<span class="j5-rating-label">'+intervalLabel(rs.again)+'</span></button><button data-fhard>⚠ Difícil<span class="j5-rating-label">'+intervalLabel(rs.hard)+'</span></button><button data-fgood>✓ Bom<span class="j5-rating-label">'+intervalLabel(rs.good)+'</span></button><button data-feasy class="primary">★ Fácil<span class="j5-rating-label">'+intervalLabel(rs.easy)+'</span></button></div><button type="button" class="j5-review-gear" data-freview-settings title="Configurar intervalos de revisão" aria-label="Configurar intervalos de revisão">⚙</button></div></div>';if(f.classList.contains("j5-force-full")){document.documentElement.classList.add("j5-fs-lock");document.body.classList.add("j5-fs-lock")};f.querySelector("[data-fclose]").onclick=async()=>{if(document.fullscreenElement===f)await document.exitFullscreen?.();f.classList.remove("j5-force-full");unlockMobile();f.remove()};f.querySelector("[data-fscreen]").onclick=async()=>{const mobile=window.matchMedia?.("(max-width: 760px)")?.matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");if(mobile){if(f.classList.contains("j5-force-full")){f.classList.remove("j5-force-full");unlockMobile()}else{f.classList.add("j5-force-full");document.documentElement.classList.add("j5-fs-lock");document.body.classList.add("j5-fs-lock")}return}try{if(document.fullscreenElement===f)await document.exitFullscreen?.();else if(typeof f.requestFullscreen==="function")await f.requestFullscreen({navigationUI:"hide"});else f.classList.toggle("j5-force-full")}catch{f.classList.add("j5-force-full")}};f.querySelector("[data-fflip]").onclick=()=>{fullFlip=!fullFlip;draw()};f.querySelector("[data-fcard]").onclick=()=>{fullFlip=!fullFlip;draw()};f.querySelector("[data-fprev]").onclick=()=>{i=(i-1+list.length)%list.length;window.__jfcI=i;fullFlip=false;draw()};f.querySelector("[data-fnext]").onclick=()=>{i=(i+1)%list.length;window.__jfcI=i;fullFlip=false;draw()};const rateCurrent=mode=>{const current=list[i]||card;if(!current)return;const keepNativeFullscreen=document.fullscreenElement===f;const keepMobileFullscreen=f.classList.contains("j5-force-full");const cfg=rs[mode]||rs.good,ms=intervalMs(cfg),dueAt=Date.now()+ms;current.status=mode==="again"||mode==="hard"?"review":"known";current.interval=Math.max(1,Math.round(ms/86400000*1000)/1000);current.reviews=(current.reviews||0)+1;current.lastReview=day();current.lastRating=mode;current.dueAt=dueAt;current.due=new Date(dueAt).toISOString().slice(0,10);current.updatedAt=Date.now();save(db);if(!(window.__jfcReviewed instanceof Set))window.__jfcReviewed=new Set();window.__jfcReviewed.add(String(current.id));window.__jfcI=i;fullFlip=false;if(list.length>1){i=(i+1)%list.length;window.__jfcI=i}draw();if(keepMobileFullscreen){f.classList.add("j5-force-full");document.documentElement.classList.add("j5-fs-lock");document.body.classList.add("j5-fs-lock")}if(keepNativeFullscreen&&document.fullscreenElement!==f&&typeof f.requestFullscreen==="function"){f.requestFullscreen({navigationUI:"hide"}).catch(()=>{})}};f.querySelector("[data-fagain]").onclick=()=>rateCurrent("again");f.querySelector("[data-fhard]").onclick=()=>rateCurrent("hard");f.querySelector("[data-fgood]").onclick=()=>rateCurrent("good");f.querySelector("[data-feasy]").onclick=()=>rateCurrent("easy");f.querySelector("[data-freview-settings]").onclick=e=>{e.preventDefault();e.stopPropagation();reviewSettingsModal(db)}};document.body.appendChild(f);draw();f.tabIndex=0;f.focus();f.onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();fullFlip=!fullFlip;draw()}else if(e.key==="ArrowLeft"){f.querySelector("[data-fprev]")?.click()}else if(e.key==="ArrowRight"){f.querySelector("[data-fnext]")?.click()}else if(e.key==="Escape"){f.remove()}}};
}
window.renderFlashcardsV3=render;window.renderFlashcardsV4=render;
})();