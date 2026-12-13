/* PRF JUCA — MOTOR DE APROVAÇÃO
   Camada de estratégia sobre o banco existente.
   Base de referência: edital PRF 2021/Cebraspe. Um novo edital deve substituir os pesos/objetos.
*/
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const min=v=>Math.max(0,Number(v)||0);
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const dateKey=d=>{const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return y+'-'+m+'-'+day};
const fmtDate=s=>{if(!s)return'—';const p=String(s).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:s};
const today=()=>dateKey(new Date());
const fmtMin=v=>{v=Math.round(min(v));return Math.floor(v/60)+'h '+String(v%60).padStart(2,'0')+'m'};
function ensure(){
  if(!window.db)return false;
  db.prf=db.prf||{};
  db.prf.examDate=db.prf.examDate||'';
  db.prf.weeklyHours=Number(db.prf.weeklyHours)||20;
  db.prf.dailyMinutes=Number(db.prf.dailyMinutes)||180;
  db.prf.targetAccuracy=Number(db.prf.targetAccuracy)||85;
  db.prf.targetQuestions=Number(db.prf.targetQuestions)||300;
  db.prf.lastPlan=db.prf.lastPlan||'';
  db.prf.errors=Array.isArray(db.prf.errors)?db.prf.errors:[];
  db.prf.reviews=Array.isArray(db.prf.reviews)?db.prf.reviews:[];
  db.prf.plan=Array.isArray(db.prf.plan)?db.prf.plan:[];
  db.prf.taf=Array.isArray(db.prf.taf)?db.prf.taf:[];
  db.prf.essays=Array.isArray(db.prf.essays)?db.prf.essays:[];
  return true;
}
const SUBJECTS=[
 ['Língua Portuguesa','I',8,'#38bdf8'],['Raciocínio Lógico-Matemático','I',7,'#60a5fa'],['Informática','I',5,'#818cf8'],
 ['Física','I',4,'#a78bfa'],['Ética e Cidadania','I',3,'#c084fc'],['Geopolítica','I',4,'#f472b6'],['Língua Estrangeira','I',2,'#fb7185'],
 ['Legislação de Trânsito','II',10,'#f59e0b'],['Direito Administrativo','III',6,'#22c55e'],['Direito Constitucional','III',6,'#14b8a6'],
 ['Direito Penal','III',6,'#10b981'],['Direito Processual Penal','III',5,'#84cc16'],['Legislação Especial','III',7,'#eab308'],['Direitos Humanos','III',4,'#f97316']
];
function seedPRF(){
  if(!ensure())return;
  const existing=new Set(db.disciplines.map(d=>String(d.name).toLowerCase()));
  let added=0;
  SUBJECTS.forEach(([name,block,weight,color])=>{
    if(!existing.has(name.toLowerCase())){db.disciplines.push({id:uid(),name,color,active:true,weight});added++}
  });
  if(!db.prf.seededAt)db.prf.seededAt=new Date().toISOString();
  if(typeof window.persist==='function')window.persist(added?'Base PRF configurada com '+added+' disciplinas.':'Base PRF já estava configurada.');
  return added;
}
function subjectStats(){
  const out={};
  (db.disciplines||[]).forEach(d=>out[d.name]={name:d.name,weight:Number(d.weight)||1,color:d.color||'#00e5ff',total:0,correct:0,minutes:0,topics:0,done:0});
  (db.questions||[]).forEach(q=>{const n=q.subject||q.discipline;if(!n)return;out[n]??={name:n,weight:1,color:'#00e5ff',total:0,correct:0,minutes:0,topics:0,done:0};out[n].total+=min(q.total);out[n].correct+=min(q.correct)});
  (db.sessions||[]).forEach(s=>{const n=s.subject||s.discipline;if(!n)return;out[n]??={name:n,weight:1,color:'#00e5ff',total:0,correct:0,minutes:0,topics:0,done:0};out[n].minutes+=min(s.minutes??s.duration)});
  (db.lessons||[]).forEach(s=>{const n=s.subject||s.discipline;if(!n)return;out[n]??={name:n,weight:1,color:'#00e5ff',total:0,correct:0,minutes:0,topics:0,done:0};out[n].minutes+=min(s.minutes)});
  (db.syllabus||[]).forEach(x=>{const n=x.discipline;if(!n)return;out[n]??={name:n,weight:1,color:'#00e5ff',total:0,correct:0,minutes:0,topics:0,done:0};out[n].topics++;if(x.completed)out[n].done++});
  return out;
}
function accuracy(s){return s.total?Math.round(s.correct/s.total*100):0}
function phase(){
  const d=db.prf.examDate;if(!d)return{key:'base',name:'Construção de base',desc:'Sem data de prova definida. O motor prioriza cobertura + questões + revisão.'};
  const days=Math.ceil((new Date(d+'T23:59:59')-new Date())/86400000);
  if(days<=30)return{key:'final',name:'Reta final',desc:'Questões, revisões, simulados e manutenção dos pontos fortes.'};
  if(days<=90)return{key:'consolidation',name:'Consolidação',desc:'Aumente questões, revisão e simulados; reduza teoria passiva.'};
  return{key:'base',name:'Construção de base',desc:'Cobertura do edital, teoria objetiva e prática desde o início.'};
}
function approvalScore(){
  const ss=Object.values(subjectStats()), q=(db.questions||[]).reduce((a,x)=>a+min(x.total),0), c=(db.questions||[]).reduce((a,x)=>a+min(x.correct),0);
  const acc=q?c/q*100:0;
  const syllabus=(db.syllabus||[]);const cov=syllabus.length?syllabus.filter(x=>x.completed).length/syllabus.length*100:0;
  const sim=db.simulados||[];const simScore=sim.length?sim.reduce((a,x)=>a+(min(x.correct)/Math.max(1,min(x.total))*100),0)/sim.length:0;
  const now=new Date(),start=new Date(now);start.setDate(now.getDate()-7);const minutes7=[...(db.sessions||[]),...(db.lessons||[])].filter(x=>new Date(String(x.date||'')+'T23:59:59')>=start).reduce((a,x)=>a+min(x.minutes),0);
  const consistency=Math.min(100,minutes7/Math.max(1,db.prf.weeklyHours*60)*100);
  const weak=ss.filter(s=>s.total>0&&accuracy(s)<70).length;
  const balance=ss.length?Math.max(0,100-(weak/ss.length*100)):0;
  return Math.max(0,Math.min(100,Math.round(acc*.30+cov*.20+simScore*.20+consistency*.15+balance*.15)));
}
function daysToExam(){if(!db.prf.examDate)return null;return Math.ceil((new Date(db.prf.examDate+'T23:59:59')-new Date())/86400000)}
function priorityRows(){
  const p=phase(), ss=Object.values(subjectStats());
  return ss.map(s=>{
    const acc=accuracy(s), cov=s.topics?s.done/s.topics*100:0, weak=acc?Math.max(0,(85-acc)/85):1, backlog=1-cov/100;
    const block=s.name==='Legislação de Trânsito'?1.35:1;
    const score=(s.weight||1)*(1+weak*1.5+backlog*.8)*block;
    return {...s,acc,cov,score,reason:acc&&acc<70?'baixo desempenho':s.topics&&cov<50?'edital atrasado':!s.total?'sem dados':'manutenção'};
  }).sort((a,b)=>b.score-a.score);
}
function taskFor(s,i){
  const p=phase(),a=s.acc;
  if(p.key==='final')return a<75?'Questões C/E + correção detalhada':'Revisão ativa + bateria C/E';
  if(a&&a<70)return'Questões C/E do ponto fraco';
  if(i%4===0)return'Revisão espaçada + lei seca';
  if(i%3===0)return'Bateria de questões C/E';
  return'Teoria objetiva + questões';
}
function generatePlan(){
  ensure();
  const rows=priorityRows(),days=[];
  for(let i=0;i<7;i++){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+i);days.push(d)}
  const total=Math.max(60,Number(db.prf.weeklyHours)*60),blocks=Math.max(7,Math.round(total/Math.max(45,Number(db.prf.dailyMinutes)||180)));
  const plan=[];
  for(let i=0;i<days.length;i++){
    const per=Math.max(1,Math.min(3,Math.round(blocks/7)+(i<blocks%7?1:0)));
    for(let j=0;j<per;j++){
      const s=rows[(i+j*2)%Math.max(1,rows.length)];if(!s)continue;
      const mins=Math.max(30,Math.round((total/Math.max(1,plan.length+7))/15)*15);
      plan.push({id:uid(),date:dateKey(days[i]),subject:s.name,minutes:mins,type:taskFor(s,i+j),status:'pending',priority:Math.round(s.score*10)/10,reason:s.reason});
    }
  }
  db.prf.plan=plan;db.prf.lastPlan=today();
  if(typeof window.persist==='function')window.persist('Plano PRF adaptativo regenerado.');
}
function planForDate(k){return (db.prf.plan||[]).filter(x=>x.date===k)}
function completePlan(id){
  const x=db.prf.plan.find(p=>p.id===id);if(!x)return;x.status=x.status==='done'?'pending':'done';
  if(typeof window.persist==='function')window.persist(x.status==='done'?'Tarefa concluída.':'Tarefa reaberta.');
}
function addError(e){
  db.prf.errors.unshift({id:uid(),createdAt:new Date().toISOString(),status:'open',reviewDate:e.reviewDate||today(),discipline:e.discipline,topic:e.topic,reason:e.reason,source:e.source,notes:e.notes||''});
  if(typeof window.persist==='function')window.persist('Erro adicionado ao Caderno de Erros.');
}
function closeError(id){const x=db.prf.errors.find(e=>e.id===id);if(!x)return;x.status=x.status==='done'?'open':'done';if(typeof window.persist==='function')window.persist(x.status==='done'?'Erro dominado.':'Erro reaberto.')}
function reviewItems(){
  const todayKey=today();
  const out=[];
  (db.prf.errors||[]).filter(e=>e.status!=='done'&&e.reviewDate<=todayKey).forEach(e=>out.push({kind:'erro',id:e.id,title:e.topic,sub:e.discipline,meta:'Caderno de erros • '+e.reason}));
  (db.questions||[]).forEach(q=>{
    if(!q.date)return;const dt=new Date(q.date+'T12:00:00');[1,7,30].forEach(n=>{const d=new Date(dt);d.setDate(d.getDate()+n);if(dateKey(d)<=todayKey)out.push({kind:'review',id:String(q.id)+'-'+n,title:q.topic||q.subject||'Questões',sub:q.subject||'',meta:'Revisão D+'+n+' • '+q.correct+'/'+q.total})});
  });
  return out.slice(0,30);
}
function renderHome(){
  const dash=$('dashboard');if(!dash)return;
  let box=$('prfCommandCenter');if(!box){box=document.createElement('section');box.id='prfCommandCenter';box.className='prf-engine-box';dash.insertBefore(box,dash.firstElementChild)}
  const score=approvalScore(),days=daysToExam(),p=phase(),rows=priorityRows(),todayPlan=planForDate(today()),done=todayPlan.filter(x=>x.status==='done').length;
  const next=rows[0];
  box.innerHTML='<div class="prf-engine-head"><div><span class="prf-kicker">PRF JUCA • MOTOR DE APROVAÇÃO</span><h2>Seu estudo precisa produzir pontuação.</h2><p>'+esc(p.desc)+'</p></div><div class="prf-score"><small>ÍNDICE JUCA</small><strong>'+score+'</strong><span>/100</span></div></div>'+
  '<div class="prf-kpis"><div><small>FASE</small><b>'+esc(p.name)+'</b></div><div><small>HOJE</small><b>'+done+'/'+todayPlan.length+' tarefas</b></div><div><small>PRÓXIMA PRIORIDADE</small><b>'+esc(next?.name||'Configure a base PRF')+'</b></div><div><small>PROVA</small><b>'+esc(days==null?'Data não definida':days+' dias')+'</b></div></div>'+
  '<div class="prf-command-actions"><button class="btn primary" data-prf-view="prfplan">⚡ Abrir Plano PRF</button><button class="btn ghost" data-prf-view="prfrevisao">🔁 Revisões</button><button class="btn ghost" data-prf-view="prferros">🧠 Caderno de Erros</button></div>';
  box.querySelectorAll('[data-prf-view]').forEach(b=>b.onclick=()=>window.showView&&window.showView(b.dataset.prfView));
}
function nav(){
  const n=document.querySelector('.nav');if(!n)return;
  const add=(id,label,before='config')=>{if(document.querySelector('.nav button[data-view="'+id+'"]'))return;const b=document.createElement('button');b.dataset.view=id;b.textContent=label;const ref=document.querySelector('.nav button[data-view="'+before+'"]');ref?n.insertBefore(b,ref):n.appendChild(b);b.onclick=()=>window.showView(id)};
  add('prfplan','⚡ Plano PRF');add('prfrevisao','🔁 Revisões');add('prferros','🧠 Caderno de Erros');add('prfdiscursiva','✍️ Discursiva');add('prftaf','🏃 TAF');add('prfmapa','🏁 Mapa da Aprovação');
  const cron=document.querySelector('.nav button[data-view="cronograma"]');if(cron)cron.textContent='📅 Cronograma Inteligente';
}
function sections(){
  if($('prfplan'))return;
  const main=document.querySelector('.main');
  const make=(id,title,sub)=>{const s=document.createElement('section');s.id=id;s.className='view';s.innerHTML='<div class="prf-page-head"><div><span class="prf-kicker">PRF JUCA</span><h2>'+title+'</h2><p>'+sub+'</p></div></div><div id="'+id+'Body"></div>';main.insertBefore(s,document.querySelector('#config'));return s};
  make('prfplan','Plano PRF','Cronograma adaptativo: distribuição de horas por prioridade, desempenho, edital e fase da preparação.');
  make('prfrevisao','Revisões','Fila diária de revisões baseada em repetição espaçada e no Caderno de Erros.');
  make('prferros','Caderno de Erros','Transforme erros em tarefas de recuperação até o ponto ser dominado.');
  make('prfdiscursiva','Discursiva PRF','Treine produção textual de forma recorrente e acompanhe evolução de nota, linhas e temas.');
  make('prftaf','TAF PRF','Acompanhe sua preparação física. Os índices abaixo são personalizados e devem ser atualizados quando houver novo edital.');
  make('prfmapa','Mapa da Aprovação','Visão estratégica da sua preparação para a prova objetiva, discursiva e etapas eliminatórias.');
}
function renderPlan(){
  const el=$('prfplanBody');if(!el)return;const rows=priorityRows(),p=phase(),plan=db.prf.plan||[],todayPlan=planForDate(today());
  el.innerHTML='<div class="prf-control-card"><div class="prf-controls"><div class="field"><label>Data provável da prova</label><input id="prfExamDate" type="date" value="'+esc(db.prf.examDate)+'"></div><div class="field"><label>Horas por semana</label><input id="prfWeeklyHours" type="number" min="1" max="80" value="'+db.prf.weeklyHours+'"></div><div class="field"><label>Minutos por bloco</label><input id="prfDailyMinutes" type="number" min="30" max="240" value="'+db.prf.dailyMinutes+'"></div><div class="field"><label>Meta de acerto</label><input id="prfTargetAccuracy" type="number" min="60" max="100" value="'+db.prf.targetAccuracy+'"></div></div><div class="prf-plan-actions"><button class="btn yellow" id="savePrfSettings">💾 Salvar e recalcular</button><button class="btn primary" id="generatePrfPlan">⚡ Gerar meu plano de 7 dias</button><button class="btn ghost" id="seedPrfBase">📚 Configurar base de disciplinas PRF</button></div><div class="prf-phase"><b>'+esc(p.name)+'</b><span>'+esc(p.desc)+'</span></div></div>'+
  '<div class="prf-grid-2"><div class="prf-panel"><div class="section"><h3>🎯 Prioridade das disciplinas</h3><span class="pill">motor adaptativo</span></div>'+rows.slice(0,8).map((s,i)=>'<div class="prf-priority-row"><div class="prf-rank">'+(i+1)+'</div><div><b>'+esc(s.name)+'</b><small>'+esc(s.reason)+' • '+(s.total?s.acc+'%':'sem desempenho')+' • '+(s.cov?Math.round(s.cov)+'% edital':'sem tópicos')+'</small></div><strong>'+Math.round(s.score)+'</strong></div>').join('')+'</div><div class="prf-panel"><div class="section"><h3>📅 Plano de hoje</h3><span class="pill">'+todayPlan.filter(x=>x.status==='done').length+'/'+todayPlan.length+'</span></div>'+ (todayPlan.length?todayPlan.map(x=>'<div class="prf-task '+(x.status==='done'?'done':'')+'"><button class="prf-check" data-plan-id="'+x.id+'">'+(x.status==='done'?'✓':'○')+'</button><div><b>'+esc(x.subject)+'</b><small>'+esc(x.type)+' • '+x.minutes+' min</small></div></div>').join(''):'<div class="empty">Gere o plano para começar.</div>')+'</div></div>'+
  '<div class="prf-panel" style="margin-top:16px"><div class="section"><h3>🗓 Próximos 7 dias</h3><span class="muted">'+plan.length+' blocos gerados</span></div><div class="prf-week-plan">'+Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i);const k=dateKey(d),a=planForDate(k);return '<div class="prf-day-card '+(k===today()?'today':'')+'"><b>'+d.toLocaleDateString('pt-BR',{weekday:'short'})+'</b><strong>'+d.getDate()+'</strong><span>'+a.length+' blocos</span><small>'+a.map(x=>esc(x.subject)).join(' • ')+'</small></div>'}).join('')+'</div></div>';
  $('savePrfSettings').onclick=()=>{db.prf.examDate=$('prfExamDate').value;db.prf.weeklyHours=Math.max(1,Number($('prfWeeklyHours').value)||20);db.prf.dailyMinutes=Math.max(30,Number($('prfDailyMinutes').value)||180);db.prf.targetAccuracy=Math.max(60,Math.min(100,Number($('prfTargetAccuracy').value)||85));if(window.persist)window.persist('Configuração PRF salva.');};
  $('generatePrfPlan').onclick=generatePlan;$('seedPrfBase').onclick=()=>{seedPRF();renderAllEngine()};
  el.querySelectorAll('[data-plan-id]').forEach(b=>b.onclick=()=>completePlan(b.dataset.planId));
}
function renderReviews(){
  const el=$('prfrevisaoBody');if(!el)return;const items=reviewItems();
  el.innerHTML='<div class="prf-review-summary"><div><small>REVISÕES VENCIDAS</small><b>'+items.length+'</b></div><div><small>MÉTODO</small><b>D+1 • D+7 • D+30</b></div><div><small>REGRA</small><b>Errou → volta para a fila</b></div></div><div class="prf-panel"><div class="section"><h3>🔁 Fila de revisão</h3><button class="btn primary" id="startReviewBtn">▶ Começar revisão</button></div>'+(items.length?items.map(x=>'<div class="prf-review-row"><span class="pill warn">'+x.kind+'</span><div><b>'+esc(x.title)+'</b><small>'+esc(x.sub)+' • '+esc(x.meta)+'</small></div><button class="btn ghost" data-review-focus="'+esc(x.sub)+'">Estudar</button></div>').join(''):'<div class="empty">Nenhuma revisão vencida. Excelente.</div>')+'</div>';
  $('startReviewBtn').onclick=()=>{const x=items[0];if(x&&window.showView)window.showView('questoes');else if(window.alert)window.alert('Fila de revisão vazia.')};
  el.querySelectorAll('[data-review-focus]').forEach(b=>b.onclick=()=>window.showView&&window.showView('questoes'));
}
function renderErrors(){
  const el=$('prferrosBody');if(!el)return;const a=db.prf.errors||[];
  el.innerHTML='<div class="prf-grid-2"><div class="prf-panel"><div class="section"><h3>➕ Registrar erro</h3><span class="pill">aprendizado ativo</span></div><form id="prfErrorForm" class="form"><div class="fg2"><div class="field"><label>Disciplina</label><select id="prfErrDisc">'+(db.disciplines||[]).map(d=>'<option>'+esc(d.name)+'</option>').join('')+'</select></div><div class="field"><label>Data da revisão</label><input id="prfErrDate" type="date" value="'+today()+'"></div></div><div class="field"><label>Assunto / tópico</label><input id="prfErrTopic" required placeholder="Ex.: competência, prisão em flagrante..."></div><div class="field"><label>Por que errou?</label><select id="prfErrReason"><option>Não sabia o conteúdo</option><option>Confundi conceitos</option><option>Desatenção / leitura</option><option>Interpretação C/E</option><option>Legislação desatualizada</option></select></div><div class="field"><label>Fonte</label><input id="prfErrSource" placeholder="Caderno, QConcursos, TEC..."></div><div class="field"><label>Anotação</label><textarea id="prfErrNotes" placeholder="O que precisa lembrar na próxima vez?"></textarea></div><button class="btn yellow" type="submit">🧠 Salvar no Caderno de Erros</button></form></div><div class="prf-panel"><div class="section"><h3>📌 Erros ativos</h3><span class="pill warn">'+a.filter(x=>x.status!=='done').length+'</span></div>'+(a.length?a.map(x=>'<div class="prf-error-row '+(x.status==='done'?'done':'')+'"><div><b>'+esc(x.topic)+'</b><small>'+esc(x.discipline)+' • '+esc(x.reason)+' • revisão '+fmtDate(x.reviewDate)+'</small><p>'+esc(x.notes||'')+'</p></div><button class="btn '+(x.status==='done'?'ghost':'primary')+'" data-error-id="'+x.id+'">'+(x.status==='done'?'Reabrir':'Dominei')+'</button></div>').join(''):'<div class="empty">Seu caderno ainda está vazio.</div>')+'</div></div>';
  $('prfErrorForm').onsubmit=e=>{e.preventDefault();addError({discipline:$('prfErrDisc').value,reviewDate:$('prfErrDate').value,topic:$('prfErrTopic').value.trim(),reason:$('prfErrReason').value,source:$('prfErrSource').value.trim(),notes:$('prfErrNotes').value.trim()});};
  el.querySelectorAll('[data-error-id]').forEach(b=>b.onclick=()=>closeError(b.dataset.errorId));
}
function renderEssay(){
  const el=$('prfdiscursivaBody');if(!el)return;const a=db.prf.essays||[];
  el.innerHTML='<div class="prf-grid-2"><div class="prf-panel"><div class="section"><h3>✍️ Registrar redação</h3><span class="pill">treino PRF</span></div><form id="prfEssayForm" class="form"><div class="fg2"><div class="field"><label>Data</label><input id="essayDate" type="date" value="'+today()+'" required></div><div class="field"><label>Nota</label><input id="essayScore" type="number" min="0" max="20" step="0.1" placeholder="0 a 20"></div></div><div class="field"><label>Tema</label><input id="essayTheme" required placeholder="Tema da redação"></div><div class="fg2"><div class="field"><label>Linhas</label><input id="essayLines" type="number" min="1" max="60"></div><div class="field"><label>Tempo (min)</label><input id="essayTime" type="number" min="1"></div></div><div class="field"><label>Pontos a melhorar</label><textarea id="essayNotes" placeholder="Coesão, argumentação, domínio da norma, repertório..."></textarea></div><button class="btn yellow" type="submit">💾 Registrar redação</button></form></div><div class="prf-panel"><div class="section"><h3>📈 Evolução</h3><span class="pill">'+a.length+' textos</span></div>'+(a.length?a.slice(0,12).map(x=>'<div class="prf-error-row"><div><b>'+esc(x.theme)+'</b><small>'+fmtDate(x.date)+' • '+(x.score===''?'Sem nota':x.score+'/20')+' • '+(x.lines||'—')+' linhas • '+(x.time||'—')+' min</small><p>'+esc(x.notes||'')+'</p></div></div>').join(''):'<div class="empty">Registre sua primeira redação.</div>')+'</div></div>';
  $('prfEssayForm').onsubmit=e=>{e.preventDefault();db.prf.essays.unshift({id:uid(),date:$('essayDate').value,theme:$('essayTheme').value.trim(),score:$('essayScore').value,lines:$('essayLines').value,time:$('essayTime').value,notes:$('essayNotes').value.trim()});if(window.persist)window.persist('Redação registrada.');};
}
function renderTaf(){
  const el=$('prftafBody');if(!el)return;const a=db.prf.taf||[],names=['Barra fixa','Shuttle run','Impulsão horizontal','Flexão abdominal','Corrida de 12 minutos'];
  el.innerHTML='<div class="prf-control-card"><div class="section"><div><span class="prf-kicker">TAF • REFERÊNCIA DE PREPARAÇÃO</span><h2 style="margin:5px 0">Não espere o edital para começar.</h2><div class="muted">O edital PRF 2021 previu 5 testes no EAF. Como critérios podem mudar, o JUCA guarda seus resultados e metas, mas não trata os índices antigos como regra atual.</div></div></div><div class="prf-grid-2"><form id="prfTafForm" class="prf-panel form"><div class="fg2"><div class="field"><label>Data</label><input id="tafDate" type="date" value="'+today()+'"></div><div class="field"><label>Teste</label><select id="tafTest">'+names.map(n=>'<option>'+n+'</option>').join('')+'</select></div></div><div class="fg2"><div class="field"><label>Resultado</label><input id="tafResult" required placeholder="Ex.: 9 rep, 12.40 s, 2450 m"></div><div class="field"><label>Meta pessoal</label><input id="tafTarget" placeholder="Seu alvo"></div></div><div class="field"><label>Observações</label><textarea id="tafNotes"></textarea></div><button class="btn yellow" type="submit">💾 Registrar TAF</button></form><div class="prf-panel"><h3>🎯 Últimos resultados</h3>'+(a.length?a.slice(0,10).map(x=>'<div class="prf-error-row"><div><b>'+esc(x.test)+'</b><small>'+fmtDate(x.date)+' • resultado: '+esc(x.result)+' • meta: '+esc(x.target||'—')+'</small><p>'+esc(x.notes||'')+'</p></div></div>').join(''):'<div class="empty">Registre seus primeiros testes.</div>')+'</div></div></div>';
  $('prfTafForm').onsubmit=e=>{e.preventDefault();db.prf.taf.unshift({id:uid(),date:$('tafDate').value,test:$('tafTest').value,result:$('tafResult').value.trim(),target:$('tafTarget').value.trim(),notes:$('tafNotes').value.trim()});if(window.persist)window.persist('Resultado do TAF registrado.');};
}
function renderMap(){
  const el=$('prfmapaBody');if(!el)return;
  const s=approvalScore(),d=daysToExam(),ss=priorityRows(),q=(db.questions||[]).reduce((a,x)=>a+min(x.total),0),acc=q?(db.questions||[]).reduce((a,x)=>a+min(x.correct),0)/q*100:0,sim=db.simulados||[],simAcc=sim.length?sim.reduce((a,x)=>a+min(x.correct)/Math.max(1,min(x.total))*100,0)/sim.length:0;
  el.innerHTML='<div class="prf-map-hero"><div><span class="prf-kicker">MAPA DA APROVAÇÃO</span><h3>'+s+'/100</h3><p>Índice composto de desempenho, cobertura, consistência, simulados e equilíbrio entre disciplinas.</p></div><div class="prf-map-days">'+(d==null?'—':d)+'<small>dias para a prova</small></div></div><div class="prf-grid-2"><div class="prf-panel"><h3>📊 Indicadores</h3><div class="prf-indicators"><div><b>'+Math.round(acc)+'%</b><span>Questões</span></div><div><b>'+Math.round(simAcc)+'%</b><span>Simulados</span></div><div><b>'+q+'</b><span>Questões feitas</span></div><div><b>'+((db.syllabus||[]).length?Math.round((db.syllabus||[]).filter(x=>x.completed).length/(db.syllabus||[]).length*100):0)+'%</b><span>Edital</span></div></div></div><div class="prf-panel"><h3>🚨 Onde agir agora</h3>'+ss.slice(0,5).map(x=>'<div class="prf-alert"><b>'+esc(x.name)+'</b><span>'+Math.round(x.acc||0)+'% • '+esc(x.reason)+'</span></div>').join('')+'</div></div><div class="prf-panel" style="margin-top:16px"><h3>🏁 Estratégia PRF</h3><div class="prf-strategy"><div><b>1. Cobertura</b><span>Edite o edital por tópicos e não trate disciplina como unidade única.</span></div><div><b>2. Questões C/E</b><span>Treine o padrão de julgamento e registre os motivos dos erros.</span></div><div><b>3. Revisão</b><span>Use D+1, D+7 e D+30; erros voltam para a fila.</span></div><div><b>4. Simulados</b><span>Faça provas completas com controle de tempo e análise por bloco.</span></div><div><b>5. Discursiva</b><span>Reserve rotina semanal para produção e correção de texto.</span></div><div><b>6. TAF e etapas</b><span>O estudo não é a única frente: acompanhe também condicionamento e requisitos do certame.</span></div></div></div>';
}
function enhanceCronograma(){
  const sec=$('cronograma');if(!sec||$('prfCronogramaBanner'))return;
  const card=document.createElement('div');card.id='prfCronogramaBanner';card.className='prf-control-card';card.style.marginBottom='16px';
  card.innerHTML='<div class="section"><div><span class="prf-kicker">CRONOGRAMA INTELIGENTE</span><h2 style="margin:5px 0">O calendário agora é consequência da estratégia.</h2><div class="muted">Use o Plano PRF para decidir o que estudar. Este calendário fica como visão operacional para executar e marcar o que foi cumprido.</div></div><button class="btn primary" id="openPrfPlanFromCalendar">⚡ Abrir Plano PRF</button></div><div class="prf-kpis"><div><small>PRIORIDADE</small><b>Desempenho + edital + peso</b></div><div><small>REVISÃO</small><b>D+1 • D+7 • D+30</b></div><div><small>QUESTÕES</small><b>Padrão C/E</b></div><div><small>FASE</small><b>Base → Consolidação → Reta final</b></div></div>';
  sec.insertBefore(card,sec.firstElementChild);
  $('openPrfPlanFromCalendar').onclick=()=>window.showView&&window.showView('prfplan');
}
function renderAllEngine(){ensure();enhanceCronograma();renderHome();renderPlan();renderReviews();renderErrors();renderEssay();renderTaf();renderMap()}
function install(){
  if(!ensure())return;
  nav();sections();
  if((db.disciplines||[]).length===0 && !db.prf.seededAt && !(db.sessions||[]).length && !(db.questions||[]).length)seedPRF();
  renderAllEngine();
}
window.prfEngine={generatePlan,seedPRF,approvalScore,renderAllEngine};
const style=document.createElement('style');style.textContent=`
.prf-engine-box{margin:0 0 20px;padding:22px;border:1px solid rgba(0,229,255,.30);border-radius:20px;background:linear-gradient(145deg,rgba(8,27,47,.96),rgba(5,14,27,.96));box-shadow:0 20px 60px rgba(0,0,0,.25)}
.prf-engine-head{display:flex;justify-content:space-between;gap:20px;align-items:flex-start}.prf-kicker{font-size:10px;letter-spacing:1.7px;font-weight:950;color:#00e5ff}.prf-engine-head h2{font-size:27px;margin:7px 0 5px}.prf-engine-head p{margin:0;color:#8da3c0;max-width:760px}.prf-score{text-align:center;min-width:110px}.prf-score small{display:block;color:#8da3c0;font-size:9px;font-weight:900}.prf-score strong{font-size:46px;color:#00f5a0;line-height:1}.prf-score span{color:#6f87a2}.prf-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:18px}.prf-kpis>div{padding:13px;border:1px solid #29455f;border-radius:12px;background:#071525}.prf-kpis small{display:block;color:#6f8ba5;font-size:9px;font-weight:900}.prf-kpis b{display:block;margin-top:6px;font-size:12px}.prf-command-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.prf-page-head{margin-bottom:16px}.prf-page-head h2{font-size:30px;margin:5px 0}.prf-page-head p{color:#8da3c0;margin:0}.prf-control-card,.prf-panel{border:1px solid #29455f;border-radius:17px;padding:18px;background:linear-gradient(145deg,rgba(8,19,33,.90),rgba(5,13,25,.86));box-shadow:0 14px 35px rgba(0,0,0,.20)}.prf-controls{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.prf-plan-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.prf-phase{margin-top:12px;padding:11px 13px;border-radius:10px;background:#071a29;border:1px solid #00e5ff25}.prf-phase b{color:#00e5ff;margin-right:8px}.prf-phase span{color:#8da3c0;font-size:12px}.prf-grid-2{display:grid;grid-template-columns:1.1fr .9fr;gap:16px;margin-top:16px}.prf-priority-row{display:grid;grid-template-columns:34px 1fr auto;gap:10px;align-items:center;padding:11px 0;border-bottom:1px solid #203957}.prf-priority-row:last-child{border-bottom:0}.prf-rank{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:#102a42;color:#00e5ff;font-weight:950}.prf-priority-row small,.prf-task small,.prf-review-row small,.prf-error-row small{display:block;color:#7189a4;font-size:10px;margin-top:4px}.prf-priority-row>strong{color:#00e5ff}.prf-task{display:flex;gap:10px;align-items:center;padding:12px 0;border-bottom:1px solid #203957}.prf-task.done{opacity:.55}.prf-task.done b{text-decoration:line-through}.prf-check{width:30px;height:30px;border-radius:50%;border:1px solid #3d6686;background:#0b1c2e;color:#00f5a0;font-weight:950;cursor:pointer}.prf-week-plan{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}.prf-day-card{min-height:125px;padding:12px;border:1px solid #29455f;border-radius:12px;background:#071525}.prf-day-card.today{border-color:#00e5ff;box-shadow:0 0 18px #00e5ff16}.prf-day-card>b{font-size:10px;color:#8da3c0;text-transform:uppercase}.prf-day-card>strong{display:block;font-size:26px;margin:4px 0}.prf-day-card>span{display:block;color:#00e5ff;font-size:10px;font-weight:900}.prf-day-card>small{display:block;color:#7892ad;font-size:9px;line-height:1.35;margin-top:8px}.prf-review-summary{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.prf-review-summary>div{padding:18px;border:1px solid #29455f;border-radius:15px;background:#071525}.prf-review-summary small{display:block;color:#7189a4;font-size:9px;font-weight:900}.prf-review-summary b{display:block;font-size:22px;margin-top:5px}.prf-review-row,.prf-error-row{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;padding:13px 0;border-bottom:1px solid #203957}.prf-review-row:last-child,.prf-error-row:last-child{border-bottom:0}.prf-error-row{grid-template-columns:1fr auto}.prf-error-row p{margin:5px 0 0;color:#8da3c0;font-size:11px}.prf-error-row.done{opacity:.55}.prf-error-row.done b{text-decoration:line-through}.prf-map-hero{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:22px;border-radius:18px;border:1px solid rgba(0,229,255,.25);background:linear-gradient(145deg,#0b2439,#071421)}.prf-map-hero h3{font-size:52px;margin:6px 0;color:#00f5a0}.prf-map-hero p{color:#8da3c0;max-width:720px}.prf-map-days{font-size:42px;font-weight:950;color:#00e5ff;text-align:center}.prf-map-days small{display:block;font-size:10px;color:#7892ad}.prf-indicators{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.prf-indicators>div{text-align:center;padding:13px;border:1px solid #203957;border-radius:10px;background:#071525}.prf-indicators b{display:block;font-size:24px}.prf-indicators span{font-size:9px;color:#7189a4}.prf-alert{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #203957}.prf-alert span{color:#ffb4c1;font-size:10px}.prf-strategy{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.prf-strategy>div{padding:14px;border:1px solid #29455f;border-radius:12px;background:#071525}.prf-strategy b{display:block;color:#00e5ff}.prf-strategy span{display:block;color:#8da3c0;font-size:11px;line-height:1.45;margin-top:5px}
@media(max-width:950px){.prf-kpis,.prf-controls{grid-template-columns:1fr 1fr}.prf-grid-2{grid-template-columns:1fr}.prf-week-plan{grid-template-columns:repeat(4,1fr)}.prf-strategy{grid-template-columns:1fr 1fr}}
@media(max-width:650px){.prf-engine-head,.prf-map-hero{flex-direction:column}.prf-score{text-align:left}.prf-kpis,.prf-controls,.prf-review-summary,.prf-indicators,.prf-strategy{grid-template-columns:1fr}.prf-week-plan{grid-template-columns:1fr 1fr}.prf-map-hero h3{font-size:42px}.prf-command-actions .btn{flex:1}}
`;document.head.appendChild(style);
const oldRenderAll=window.renderAll;
function patch(){
  install();
  const orig=window.renderAll;
  if(typeof orig==='function'&&!orig.__prfWrapped){window.renderAll=function(){orig();renderAllEngine()};window.renderAll.__prfWrapped=true}
  renderAllEngine();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(patch,80));else setTimeout(patch,80);
setInterval(()=>{if(window.db)renderHome()},1800);
})();