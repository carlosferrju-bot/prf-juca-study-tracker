/* PRF JUCA — Professional UI layer */
(function(){
'use strict';
const $=id=>document.getElementById(id);
function setupNav(){
 const nav=document.querySelector('.nav'); if(!nav||nav.dataset.proReady)return;
 nav.dataset.proReady='1';
 const groups=[
  ['VISÃO GERAL',['dashboard']],
  ['PLANEJAMENTO',['prfplan','cronograma','timer']],
  ['EXECUÇÃO',['aulas','questoes','simulados','prfrevisoes','prferros','prfdiscursiva','prftaf']],
  ['CONTROLE',['historico','disciplinas','edital','prfmapa','config']]
 ];
 const buttons=[...nav.querySelectorAll('button')];
 nav.innerHTML='';
 groups.forEach(([label,ids])=>{
   const lab=document.createElement('div');lab.className='nav-group-label';lab.textContent=label;nav.appendChild(lab);
   ids.forEach(id=>{
     const b=buttons.find(x=>x.dataset.view===id);
     if(b) nav.appendChild(b);
   });
 });
}
function setupBrand(){
 const brand=document.querySelector('.brand');if(!brand)return;
 brand.innerHTML='📘 <span>PRF JUCA</span><small>APROVAÇÃO PRF</small>';
}
function setupTopbar(){
 const top=document.querySelector('.top');if(!top||top.dataset.proReady)return;
 top.dataset.proReady='1';
 const actions=top.querySelector('.actions'); if(!actions)return;
 const search=document.createElement('button');
 search.className='btn ghost';search.id='jucaCommandButton';search.type='button';search.innerHTML='⌘ Buscar <span style="opacity:.55">Ctrl K</span>';
 actions.insertBefore(search,actions.firstChild);
 search.onclick=openPalette;
}
function openPalette(){
 let p=$('jucaPalette');
 if(!p){
  p=document.createElement('div');p.id='jucaPalette';
  p.style.cssText='position:fixed;inset:0;background:rgba(16,24,40,.38);backdrop-filter:blur(4px);z-index:2000;display:flex;align-items:flex-start;justify-content:center;padding-top:12vh';
  p.innerHTML='<div style="width:min(620px,92vw);background:#fff;border:1px solid #e5eaf1;border-radius:16px;box-shadow:0 24px 80px rgba(16,24,40,.22);overflow:hidden"><div style="padding:14px;border-bottom:1px solid #e5eaf1"><input id="jucaPaletteInput" placeholder="Buscar uma área do PRF JUCA..." style="width:100%;padding:13px;border:1px solid #d0d5dd;border-radius:9px;font-size:14px;outline:none"></div><div id="jucaPaletteList" style="padding:8px;max-height:55vh;overflow:auto"></div></div>';
  document.body.appendChild(p);
  p.addEventListener('click',e=>{if(e.target===p)p.remove()});
  $('jucaPaletteInput').addEventListener('input',()=>renderPalette());
 }
 p.style.display='flex';renderPalette();setTimeout(()=>$('jucaPaletteInput')?.focus(),30);
}
function renderPalette(){
 const input=$('jucaPaletteInput');const list=$('jucaPaletteList');if(!input||!list)return;
 const q=input.value.toLowerCase();
 const items=[['dashboard','Dashboard','Visão geral e prioridades'],['prfplan','Plano PRF','Plano adaptativo de 7 dias'],['cronograma','Cronograma','Calendário operacional'],['questoes','Questões','Desempenho e C/E'],['simulados','Simulados','Provas e análise'],['prfrevisoes','Revisões','Fila de revisão'],['prferros','Caderno de Erros','Erros que precisam voltar'],['prfdiscursiva','Discursiva','Produção e evolução'],['prftaf','TAF','Preparação física'],['prfmapa','Mapa da Aprovação','Indicadores de prontidão'],['edital','Edital','Cobertura por tópico'],['config','Configurações','Dados e sincronização']];
 const filtered=items.filter(x=>(x[1]+' '+x[2]).toLowerCase().includes(q));
 list.innerHTML=filtered.length?filtered.map((x,i)=>'<button data-view="'+x[0]+'" style="display:flex;width:100%;text-align:left;border:0;background:#fff;padding:12px;border-radius:9px;cursor:pointer;gap:12px"><b style="color:#155eef;min-width:22px">'+(i+1)+'</b><span><strong style="display:block;color:#101828">'+x[1]+'</strong><small style="color:#667085">'+x[2]+'</small></span></button>').join(''):'<div style="padding:20px;color:#667085;text-align:center">Nenhuma área encontrada.</div>';
 list.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{pclose();window.showView?.(b.dataset.view)});
}
function pclose(){const p=$('jucaPalette');if(p)p.remove()}
function setupKeyboard(){document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPalette()}if(e.key==='Escape')pclose()})}
function run(){setupBrand();setupNav();setupTopbar();setupKeyboard()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(run,120));else setTimeout(run,120);
})();
