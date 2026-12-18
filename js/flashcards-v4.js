(()=>{"use strict";
const KEY="prfJucaStudyV5";
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const uid=()=>crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const today=()=>new Date().toISOString().slice(0,10);
const parseDate=d=>d?new Date(d+"T12:00:00"):null;
const cleanRich=html=>{
  const box=document.createElement("div"); box.innerHTML=String(html??"");
  box.querySelectorAll("script,style,iframe,object,embed,form,link,meta").forEach(n=>n.remove());
  box.querySelectorAll("*").forEach(n=>{
    [...n.attributes].forEach(a=>{if(a.name!=="href"&&a.name!=="src"&&![""].includes(a.name))n.removeAttribute(a.name)});
    if(n.tagName==="A"){n.removeAttribute("href");n.removeAttribute("target");}
  });
  const allowed=new Set(["B","STRONG","I","EM","U","S","UL","OL","LI","P","BR","DIV"]);
  box.querySelectorAll("*").forEach(n=>{if(!allowed.has(n.tagName)){const f=document.createDocumentFragment();while(n.firstChild)f.appendChild(n.firstChild);n.replaceWith(f)}});
  return box.innerHTML.trim();
};
const plainToHtml=s=>esc(String(s??"")).replace(/\r?\n/g,"<br>");
const load=()=>{
  try{
    const x=JSON.parse(localStorage.getItem(KEY)||"{}");
    x.flashcards=Array.isArray(x.flashcards)?x.flashcards:[];
    return x;
  }catch{return {flashcards:[]}}
};
const save=db=>{
  localStorage.setItem(KEY,JSON.stringify(db));
  try{const r=window.PRFCLOUD?.scheduleSave?.(db); if(r?.catch)r.catch(()=>{});}catch{}
};
function normalizeCard(x){
  const c={...x};
  c.id=String(c.id||uid());
  c.title=String(c.title||"Sem título").trim()||"Sem título";
  c.deck=String(c.deck||"Geral").trim()||"Geral";
  c.tags=String(c.tags||"").trim();
  c.front=cleanRich(c.front)||plainToHtml(c.front);
  c.back=cleanRich(c.back)||plainToHtml(c.back);
  c.status=c.status==="known"?"known":"review";
  c.reviews=Number(c.reviews)||0;
  c.createdAt=Number(c.createdAt)||Date.now();
  c.updatedAt=Number(c.updatedAt)||c.createdAt;
  c.due=c.due||today();
  c.interval=Number(c.interval)||0;
  return c;
}
function editor(card,onSave,onDelete){
  const m=document.createElement("div");m.className="jfc-modal";m.innerHTML=
  '<div class="jfc-editor" role="dialog" aria-modal="true">'+
  '<header><div><span>JUCA MENTOR · FLASHCARDS</span><h2>'+(card?"Editar flashcard":"Novo flashcard")+'</h2><p>Cole como texto limpo. A formatação externa do Word, navegador ou PDF não será importada.</p></div><button data-close>Fechar</button></header>'+
  '<div class="jfc-fields"><label>Título<input id="jfc-title" value="'+esc(card?.title||"")+'"></label><label>Baralho<input id="jfc-deck" value="'+esc(card?.deck||"Geral")+'"></label><label>Tags<input id="jfc-tags" value="'+esc(card?.tags||"")+'"></label></div>'+
  '<div class="jfc-editgrid">'+["front","back"].map((s,i)=>
  '<section><div class="jfc-label">'+(i?"RESPOSTA":"PERGUNTA")+'</div><div class="jfc-toolbar"><button data-c="bold"><b>B</b></button><button data-c="italic"><i>I</i></button><button data-c="underline"><u>U</u></button><button data-c="insertUnorderedList">• Lista</button><button data-c="removeFormat">Limpar estilo</button></div><div class="jfc-area" id="jfc-'+s+'" contenteditable="true" spellcheck="true" data-placeholder="'+(i?"Digite a resposta…":"Digite a pergunta…")+'">'+cleanRich(card?.[s]||"")+'</div></section>'
  ).join("")+'</div>'+
  '<footer><button class="danger" data-delete '+(card?"":"disabled")+'>Excluir</button><span></span><button data-cancel>Cancelar</button><button class="primary" data-save>Salvar flashcard</button></footer></div>';
  document.body.appendChild(m);
  const close=()=>m.remove();
  m.querySelector("[data-close]").onclick=close;m.querySelector("[data-cancel]").onclick=close;
  m.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{document.execCommand(b.dataset.c,false,null);});
  m.querySelectorAll(".jfc-area").forEach(a=>a.addEventListener("paste",e=>{
    e.preventDefault();
    const t=e.clipboardData?.getData("text/plain")||"";
    document.execCommand("insertText",false,t);
  }));
  m.querySelector("[data-delete]").onclick=()=>{if(card&&confirm("Excluir este flashcard definitivamente?")){onDelete(card.id);close();}};
  m.querySelector("[data-save]").onclick=()=>{
    const front=cleanRich(m.querySelector("#jfc-front").innerHTML);
    const back=cleanRich(m.querySelector("#jfc-back").innerHTML);
    if(!front||!back){alert("Preencha pergunta e resposta.");return;}
    const x=normalizeCard({...card,id:card?.id||uid(),title:m.querySelector("#jfc-title").value,deck:m.querySelector("#jfc-deck").value,tags:m.querySelector("#jfc-tags").value,front,back,updatedAt:Date.now()});
    onSave(x);close();
  };
  setTimeout(()=>m.querySelector("#jfc-title")?.focus(),30);
}
window.renderFlashcardsV3=function(root){
  if(!document.getElementById("jfc-v4-style")){
    const s=document.createElement("style");s.id="jfc-v4-style";s.textContent=
    '.jfc{--accent:#00e5ff;--gold:#ffd21a;display:grid;gap:18px;max-width:1500px;margin:0 auto;padding-bottom:50px}.jfc *{box-sizing:border-box}.jfc-head{display:flex;justify-content:space-between;gap:18px;align-items:flex-end;padding:6px 2px}.jfc-kicker{color:var(--accent);font-size:10px;letter-spacing:.22em;font-weight:950}.jfc h1{font-size:42px;line-height:1;margin:7px 0}.jfc p,.jfc-muted{color:#8ea4b7}.jfc-actions,.jfc-controls,.jfc-tools,.jfc-filter-actions{display:flex;gap:8px;flex-wrap:wrap}.jfc button{border:1px solid #214d69;background:#071a2a;color:#edf8ff;border-radius:10px;padding:10px 13px;font-weight:850;cursor:pointer;transition:.16s}.jfc button:hover{border-color:var(--accent);transform:translateY(-1px)}.jfc button.primary{background:linear-gradient(135deg,#ffe34d,#ffb800);border-color:#ffe34d;color:#07111b}.jfc button.danger{color:#ff9eb0;border-color:#6d3040;background:#180b12}.jfc-top{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.jfc-kpi{padding:16px;border:1px solid #173f59;border-radius:16px;background:linear-gradient(145deg,#081c2d,#06121f);min-width:0}.jfc-kpi small{display:block;color:#70889d;text-transform:uppercase;letter-spacing:.13em;font-size:9px}.jfc-kpi strong{display:block;font-size:28px;margin-top:5px}.jfc-kpi.accent strong{color:var(--accent)}.jfc-filters{display:grid;grid-template-columns:minmax(260px,1.5fr) 1fr 180px auto;gap:9px}.jfc-input,.jfc-select{width:100%;height:44px;background:#061522;border:1px solid #1b435c;border-radius:10px;color:#effaff;padding:0 12px;outline:none}.jfc-input:focus,.jfc-select:focus{border-color:var(--accent);box-shadow:0 0 0 3px #00e5ff18}.jfc-main{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(330px,.75fr);gap:16px}.jfc-panel{border:1px solid #173f59;border-radius:18px;background:linear-gradient(145deg,#071a2a,#04101b);padding:18px;min-width:0}.jfc-panel-head{display:flex;justify-content:space-between;align-items:center;gap:10px}.jfc-panel h2{margin:0}.jfc-progress{height:4px;background:#102c40;border-radius:9px;margin:12px 0 0;overflow:hidden}.jfc-progress i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),#247cff);border-radius:9px}.jfc-card{position:relative;min-height:480px;margin-top:14px;padding:56px;display:flex;align-items:center;justify-content:center;text-align:center;border:1px solid #17708d;border-radius:22px;background:radial-gradient(circle at 50% 0,#00e5ff18,transparent 42%),linear-gradient(145deg,#082338,#061523);box-shadow:inset 0 0 80px #00e5ff05,0 18px 55px #0008;cursor:pointer;overflow:auto}.jfc-card:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(120deg,transparent 0 48%,#ffffff05 50%,transparent 52%)}.jfc-card-content{--fc-scale:1;font-size:calc(25px * var(--fc-scale));line-height:1.55;max-width:1000px;overflow-wrap:anywhere}.jfc-card-content,.jfc-card-content *{font-family:inherit!important}.jfc-card-content *{font-size:inherit!important;line-height:inherit!important}.jfc-card-content ul,.jfc-card-content ol{text-align:left;display:inline-block}.jfc-hint{position:absolute;top:18px;left:50%;transform:translateX(-50%);font-size:9px;letter-spacing:.2em;color:var(--accent);font-weight:950;white-space:nowrap}.jfc-controls{margin-top:12px}.jfc-controls button{flex:1;min-width:110px}.jfc-bank{display:grid;gap:9px;max-height:540px;overflow:auto;padding-right:2px}.jfc-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:13px;border:1px solid #15364d;border-radius:12px;background:#061624}.jfc-row:hover{border-color:#2a6c8c}.jfc-row-title{font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jfc-row-meta{margin-top:4px;color:#71899e;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jfc-row-actions{display:flex;gap:6px}.jfc-row-actions button{padding:8px 10px}.jfc-empty{padding:55px 20px;text-align:center;color:#71899e;border:1px dashed #214b63;border-radius:14px}.jfc-modal{position:fixed;inset:0;z-index:100000;background:#02070eeF;backdrop-filter:blur(14px);overflow:auto;padding:24px;overscroll-behavior:contain}.jfc-editor{max-width:1150px;margin:0 auto;background:#081827;border:1px solid #24536c;border-radius:20px;padding:22px;box-shadow:0 30px 100px #000b}.jfc-editor>header{display:flex;justify-content:space-between;gap:18px}.jfc-editor header span{color:var(--accent);font-size:9px;letter-spacing:.2em;font-weight:950}.jfc-editor h2{margin:7px 0}.jfc-editor p{margin:0;max-width:700px;font-size:12px}.jfc-fields{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:10px;margin:18px 0}.jfc-fields label{font-size:9px;color:#8198aa;text-transform:uppercase;font-weight:900}.jfc-fields input{display:block;width:100%;height:44px;margin-top:5px;background:#061522;border:1px solid #1b435c;border-radius:10px;color:#fff;padding:0 12px;outline:none}.jfc-editgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.jfc-editgrid section{border:1px solid #183d55;border-radius:14px;overflow:hidden;background:#061522}.jfc-label{padding:11px 13px;color:var(--accent);font-size:9px;letter-spacing:.16em;font-weight:950}.jfc-toolbar{padding:8px;border-top:1px solid #183d55;border-bottom:1px solid #183d55}.jfc-toolbar button{padding:7px 9px}.jfc-area{min-height:300px;padding:16px;outline:none;line-height:1.6;color:#f2f8fb;overflow:auto}.jfc-area:empty:before{content:attr(data-placeholder);color:#5f788b}.jfc-editor>footer{display:grid;grid-template-columns:auto 1fr auto auto;gap:8px;margin-top:14px}@media(max-width:1100px){.jfc-top{grid-template-columns:repeat(3,1fr)}.jfc-main{grid-template-columns:1fr}.jfc-bank{max-height:none}}@media(max-width:760px){.jfc-head{display:block}.jfc-actions{margin-top:12px}.jfc-top{grid-template-columns:1fr 1fr}.jfc-filters,.jfc-fields,.jfc-editgrid{grid-template-columns:1fr}.jfc-card{min-height:400px;padding:35px 22px}.jfc-editor>footer{grid-template-columns:1fr}.jfc-editor>footer span{display:none}}@media(max-width:500px){.jfc-top{grid-template-columns:1fr}.jfc h1{font-size:34px}}';
    document.head.appendChild(s);
  }
  const db=load();db.flashcards=db.flashcards.map(normalizeCard);
  const q=window.__jfcQ||"",deck=window.__jfcDeck||"all",status=window.__jfcStatus||"due",scale=Number(localStorage.getItem("juca-fc-scale-v4")||1);
  const all=db.flashcards;
  const decks=[...new Set(all.map(x=>x.deck))].sort((a,b)=>a.localeCompare(b));
  const now=Date.now(),day=today();
  const due=x=>x.status!=="known"&&(x.due||day)<=day;
  let list=all.filter(x=>(!q||[x.title,x.front,x.back,x.tags,x.deck].join(" ").toLowerCase().includes(q.toLowerCase()))&&(deck==="all"||x.deck===deck)&&(status==="all"||(status==="due"&&due(x))||(status==="review"&&x.status==="review")||(status==="known"&&x.status==="known")));
  let i=Math.min(Number(window.__jfcI||0),Math.max(0,list.length-1));let card=list[i];let flipped=!!window.__jfcFlip;
  const dueCount=all.filter(due).length,known=all.filter(x=>x.status==="known").length;
  root.innerHTML='<div class="jfc"><header class="jfc-head"><div><span class="jfc-kicker">JUCA MENTOR · MEMORIZAÇÃO</span><h1>Flashcards</h1><p>Revisão rápida, conteúdo limpo e controle real do tamanho da leitura.</p></div><div class="jfc-actions"><button data-import>Importar</button><button data-export>Exportar</button><button data-full>⛶ Tela cheia</button><button class="primary" data-new>＋ Criar flashcard</button></div></header>'+
  '<section class="jfc-top"><div class="jfc-kpi"><small>Total</small><strong>'+all.length+'</strong></div><div class="jfc-kpi accent"><small>Para revisar agora</small><strong>'+dueCount+'</strong></div><div class="jfc-kpi"><small>Revisados</small><strong>'+all.filter(x=>x.reviews>0).length+'</strong></div><div class="jfc-kpi"><small>Baralhos</small><strong>'+decks.length+'</strong></div><div class="jfc-kpi"><small>Conhecidos</small><strong>'+known+'</strong></div></section>'+
  '<section class="jfc-filters"><input class="jfc-input" id="jfc-q" value="'+esc(q)+'" placeholder="Pesquisar pergunta, resposta, tag ou baralho…"><select class="jfc-select" id="jfc-deck"><option value="all">Todos os baralhos</option>'+decks.map(x=>'<option value="'+esc(x)+'" '+(deck===x?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select><select class="jfc-select" id="jfc-status"><option value="due" '+(status==="due"?"selected":"")+'>Para revisar agora</option><option value="all" '+(status==="all"?"selected":"")+'>Todos os cards</option><option value="review" '+(status==="review"?"selected":"")+'>Em revisão</option><option value="known" '+(status==="known"?"selected":"")+'>Conhecidos</option></select><div class="jfc-filter-actions"><button data-minus>A−</button><button data-scale>'+Math.round(scale*100)+'%</button><button data-plus>A+</button></div></section>'+
  '<section class="jfc-main"><section class="jfc-panel"><div class="jfc-panel-head"><div><h2>Revisão</h2><span class="jfc-muted">'+(card?("Card "+(i+1)+" de "+list.length+" · "+esc(card.deck)):"Nenhum card para este filtro")+'</span></div><button data-reset>↺ Reiniciar filtros</button></div><div class="jfc-progress"><i style="width:'+(list.length?Math.round((i+1)/list.length*100):0)+'%"></i></div>'+
  (card?'<div class="jfc-card" data-flip><span class="jfc-hint">'+(flipped?"RESPOSTA":"LEMBRE ANTES DE REVELAR")+'</span><div class="jfc-card-content" style="--fc-scale:'+scale+'">'+cleanRich(flipped?card.back:card.front)+'</div></div><div class="jfc-controls"><button data-prev>← Anterior</button><button data-again class="danger">↺ De novo</button><button data-known class="primary">✓ Sei</button><button data-next>Próximo →</button><button data-edit>Editar</button><button data-delete class="danger">Excluir</button></div>':'<div class="jfc-empty"><b>Nenhum flashcard nesta fila.</b><br><br>Crie um novo card ou altere o filtro de revisão.</div>')+
  '</section><section class="jfc-panel"><div class="jfc-panel-head"><div><h2>Biblioteca</h2><span class="jfc-muted">'+list.length+' card(s) nesta fila</span></div></div><div class="jfc-bank">'+(list.length?list.map(x=>'<article class="jfc-row"><div><div class="jfc-row-title">'+esc(x.title)+'</div><div class="jfc-row-meta">'+esc(x.deck)+' · '+esc((x.tags||"sem tags"))+'</div></div><div class="jfc-row-actions"><button data-edit-id="'+esc(x.id)+'">Editar</button><button class="danger" data-delete-id="'+esc(x.id)+'">Excluir</button></div></article>').join(""):'<div class="jfc-empty">A biblioteca está vazia.</div>')+'</div></section></section></div>';
  const rerender=()=>{window.__jfcI=i;window.__jfcFlip=false;window.renderFlashcardsV3(root)};
  const setFilter=(key,val)=>{window[key]=val;window.__jfcI=0;window.__jfcFlip=false;window.renderFlashcardsV3(root)};
  root.querySelector("#jfc-q").oninput=e=>{window.__jfcQ=e.target.value;window.__jfcI=0;window.__jfcFlip=false;window.renderFlashcardsV3(root)};
  root.querySelector("#jfc-deck").onchange=e=>setFilter("__jfcDeck",e.target.value);
  root.querySelector("#jfc-status").onchange=e=>setFilter("__jfcStatus",e.target.value);
  root.querySelector("[data-minus]").onclick=()=>{localStorage.setItem("juca-fc-scale-v4",Math.max(.55,Math.round((scale-.1)*100)/100));rerender()};
  root.querySelector("[data-plus]").onclick=()=>{localStorage.setItem("juca-fc-scale-v4",Math.min(1.6,Math.round((scale+.1)*100)/100));rerender()};
  root.querySelector("[data-scale]").onclick=()=>{localStorage.setItem("juca-fc-scale-v4",1);rerender()};
  root.querySelector("[data-reset]").onclick=()=>{window.__jfcQ="";window.__jfcDeck="all";window.__jfcStatus="due";window.__jfcI=0;window.__jfcFlip=false;window.renderFlashcardsV3(root)};
  root.querySelector("[data-flip]")?.addEventListener("click",e=>{if(e.target.closest("button"))return;window.__jfcFlip=!window.__jfcFlip;window.renderFlashcardsV3(root)});
  root.querySelector("[data-prev]")?.addEventListener("click",()=>{i=(i-1+list.length)%list.length;rerender()});
  root.querySelector("[data-next]")?.addEventListener("click",()=>{i=(i+1)%list.length;rerender()});
  const updateReview=(mode)=>{
    if(!card)return;
    const d=new Date();
    card.reviews=(Number(card.reviews)||0)+1;card.lastReview=day;card.updatedAt=Date.now();
    if(mode==="known"){card.status="known";card.interval=Math.max(7,(Number(card.interval)||1)*2);card.due=new Date(d.getTime()+card.interval*86400000).toISOString().slice(0,10);}
    else {card.status="review";card.interval=0;card.due=day;}
    save(db);window.__jfcI=Math.min(i,list.length-1);window.__jfcFlip=false;window.renderFlashcardsV3(root);
  };
  root.querySelector("[data-again]")?.addEventListener("click",()=>updateReview("again"));
  root.querySelector("[data-known]")?.addEventListener("click",()=>updateReview("known"));
  const remove=id=>{if(!id||!confirm("Excluir este flashcard definitivamente?"))return;db.flashcards=db.flashcards.filter(x=>String(x.id)!==String(id));save(db);window.__jfcI=0;window.__jfcFlip=false;window.renderFlashcardsV3(root)};
  root.querySelector("[data-delete]")?.addEventListener("click",()=>remove(card?.id));
  root.querySelectorAll("[data-delete-id]").forEach(b=>b.onclick=()=>remove(b.dataset.deleteId));
  root.querySelector("[data-edit]")?.addEventListener("click",()=>editor(card,x=>{const n=db.flashcards.find(z=>String(z.id)===String(x.id));if(n)Object.assign(n,x);save(db);rerender()},remove));
  root.querySelectorAll("[data-edit-id]").forEach(b=>b.onclick=()=>{const x=db.flashcards.find(z=>String(z.id)===String(b.dataset.editId));if(x)editor(x,y=>{const n=db.flashcards.find(z=>String(z.id)===String(y.id));if(n)Object.assign(n,y);save(db);window.renderFlashcardsV3(root)},remove)});
  root.querySelectorAll("[data-new]").forEach(b=>b.onclick=()=>editor(null,x=>{db.flashcards.push(x);save(db);window.__jfcI=db.flashcards.length-1;window.__jfcStatus="all";window.renderFlashcardsV3(root)},remove));
  root.querySelector("[data-export]").onclick=()=>{const blob=new Blob([JSON.stringify(all,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="juca-flashcards.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  root.querySelector("[data-import]").onclick=()=>{const input=document.createElement("input");input.type="file";input.accept=".json,application/json";input.onchange=async()=>{try{const raw=JSON.parse(await input.files[0].text());const arr=Array.isArray(raw)?raw:raw.flashcards;if(!Array.isArray(arr))throw new Error();const map=new Map(db.flashcards.map(x=>[String(x.id),x]));arr.map(normalizeCard).forEach(x=>map.set(String(x.id),x));db.flashcards=[...map.values()];save(db);window.__jfcI=0;window.renderFlashcardsV3(root)}catch{alert("Arquivo inválido. Use um JSON exportado pelo JUCA MENTOR.")}};input.click()};
  root.querySelector("[data-full]").onclick=()=>{const el=document.createElement("div");el.className="jfc-modal";el.innerHTML='<div class="jfc-editor" style="max-width:1400px;min-height:90vh;display:flex;flex-direction:column"><header><div><span>JUCA MENTOR · MODO FOCO</span><h2>Revisão em tela cheia</h2></div><button data-close>Fechar</button></header><div style="flex:1;display:grid;place-items:center;padding:30px"><div style="width:100%;max-width:1100px;min-height:55vh;display:grid;place-items:center;border:1px solid #17708d;border-radius:24px;background:radial-gradient(circle at 50% 0,#00e5ff18,transparent 45%),#061523;padding:60px;text-align:center"><div id="jfc-full-content" style="font-size:calc(32px * '+scale+');line-height:1.55">'+(flipped?cleanRich(card?.back):cleanRich(card?.front))+'</div></div></div><footer style="display:flex;justify-content:center;gap:10px"><button data-fprev>← Anterior</button><button data-fflip>Revelar</button><button class="primary" data-fnext>Próximo →</button></footer></div>';document.body.appendChild(el);el.querySelector("[data-close]").onclick=()=>el.remove();el.querySelector("[data-fflip]").onclick=()=>{window.__jfcFlip=!window.__jfcFlip;el.remove();window.renderFlashcardsV3(root);root.querySelector("[data-full]")?.click()};el.querySelector("[data-fprev]").onclick=()=>{i=(i-1+list.length)%list.length;el.remove();window.__jfcI=i;window.__jfcFlip=false;window.renderFlashcardsV3(root)};el.querySelector("[data-fnext]").onclick=()=>{i=(i+1)%list.length;el.remove();window.__jfcI=i;window.__jfcFlip=false;window.renderFlashcardsV3(root)}};
  window.onbeforeunload=()=>{};
};
})();