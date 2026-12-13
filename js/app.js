(() => {
  "use strict";
  const D = window.PRF_EDITAL;
  const KEY = "prfJucaStudyV4";
  const $ = (s, r=document) => r.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
  const defaults = { examDate:"", dailyGoal:120, weeklyGoal:1200, monthlyGoal:4800 };
  let state = load();
  let view = "dashboard";
  let timer = loadTimer();

  function load(){
    try {
      const old = JSON.parse(localStorage.getItem(KEY) || "null");
      if (old && old.settings && Array.isArray(old.records)) return old;
    } catch(e){}
    return { settings:{...defaults}, records:[], topics:{}, overrides:{} };
  }
  function persist(){ localStorage.setItem(KEY, JSON.stringify(state)); }
  function loadTimer(){
    try { return JSON.parse(localStorage.getItem(KEY+":timer")) || {running:false,paused:false,subject:"",startedAt:0,elapsed:0}; }
    catch(e){ return {running:false,paused:false,subject:"",startedAt:0,elapsed:0}; }
  }
  function persistTimer(){ localStorage.setItem(KEY+":timer", JSON.stringify({...timer, interval:undefined})); }
  function today(){ return new Date().toISOString().slice(0,10); }
  function month(){ return today().slice(0,7); }
  function fmtMin(min){
    min = Math.max(0, Number(min)||0);
    const h=Math.floor(min/60), m=Math.round(min%60);
    return h+"h "+String(m).padStart(2,"0")+"min";
  }
  function fmtSec(sec){
    sec=Math.max(0,Math.floor(sec||0));
    return String(Math.floor(sec/3600)).padStart(2,"0")+":"+String(Math.floor(sec%3600/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");
  }
  function recSec(r){ return Number.isFinite(Number(r.seconds)) ? Number(r.seconds) : Math.round((Number(r.minutes)||0)*60); }
  function total(filter){ return state.records.reduce((a,r)=>a+(filter(r)?recSec(r):0),0); }
  function subj(id){ return D.subjects.find(s=>s.id===id); }
  function topicDone(s){ return s.topics.filter((_,i)=>state.topics[s.id+"_"+i]).length; }
  function pct(a,b){ return b ? Math.round(a/b*100) : 0; }
  function dateLabel(d){ return d ? new Date(d+"T12:00:00").toLocaleDateString("pt-BR") : "—"; }
  function examDays(){
    if(!state.settings.examDate) return null;
    const a=new Date(); a.setHours(0,0,0,0);
    const b=new Date(state.settings.examDate+"T00:00:00");
    return Math.ceil((b-a)/86400000);
  }
  function weekStart(){
    const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)); return d;
  }
  function isThisWeek(date){
    const d=new Date(date+"T12:00:00"), s=weekStart(), e=new Date(s); e.setDate(s.getDate()+7); return d>=s&&d<e;
  }
  function nav(){
    return [
      ["dashboard","Dashboard","⌂"],["registro","Registros","▤"],["plano","Plano de estudos","◈"],
      ["cronograma","Cronograma","◷"],["edital","Edital verticalizado","☷"],["config","Configurações","⚙"]
    ];
  }
  function shell(){
    $("#app").innerHTML =
      '<div class="app-shell">'+
        '<aside class="sidebar">'+
          '<div class="brand">'+
            '<img src="/assets/juca-mentor.webp" alt="Juca Mentor" class="brand-logo" onerror="this.style.display=\\'none\\'">'+
            '<div><b>PRF JUCA</b><span>Juca Mentor</span><small>Registro de Estudos</small></div>'+
          '</div>'+
          '<nav class="nav">'+nav().map(n=>'<button class="'+(view===n[0]?'active':'')+'" data-nav="'+n[0]+'"><i>'+n[2]+'</i><span>'+n[1]+'</span></button>').join("")+'</nav>'+
          '<div class="sidebar-footer"><span class="status-dot"></span> Dados salvos neste dispositivo</div>'+
        '</aside>'+
        '<main class="main">'+
          '<header class="topbar"><div><span class="top-kicker">PREPARAÇÃO PRF</span><strong>Juca Mentor</strong><small>'+D.edital.replace("Edital Concurso ","")+'</small></div><div class="top-actions"><button class="ghost" data-nav="config">⚙ Metas</button><button class="primary top-timer" data-action="timer-open">◷ Cronômetro</button></div></header>'+
          '<section id="content"></section>'+
        '</main>'+
      '</div>'+
      '<div id="timer-root"></div>';
  }
  function render(){
    shell();
    document.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>{view=b.dataset.nav;render();});
    const fn={dashboard,registro,plano,cronograma,edital,config}[view]||dashboard;
    fn($("#content"));
    renderTimer();
  }
  function cardStat(label,value,meta,progress){
    return '<div class="stat-card"><span>'+label+'</span><strong>'+value+'</strong><small>'+meta+'</small><div class="meter"><i style="width:'+Math.min(100,progress||0)+'%"></i></div></div>';
  }
  function dashboard(c){
    const day=total(r=>r.date===today()), wk=total(r=>isThisWeek(r.date)), mo=total(r=>r.date.slice(0,7)===month());
    const days=examDays(), done=D.subjects.reduce((a,s)=>a+topicDone(s),0), all=D.subjects.reduce((a,s)=>a+s.topics.length,0);
    const by=D.subjects.map(s=>({s,sec:total(r=>r.s===s.id)})).sort((a,b)=>b.sec-a.sec);
    c.innerHTML =
      '<div class="hero">'+
        '<div><span class="eyebrow light">CONTROLE DE APROVAÇÃO</span><h1>Estude. Registre. Evolua.</h1><p>Uma central profissional para controlar o tempo líquido, acompanhar o edital e manter o ritmo até a prova.</p><div class="hero-actions"><button class="primary" data-nav="registro">+ Registrar estudo</button><button class="outline" data-nav="plano">Ver plano por peso</button></div></div>'+
        '<div class="hero-mentor"><img src="/assets/juca-mentor.webp" alt="Juca Mentor" onerror="this.style.display=\\'none\\'"><span>JUCA MENTOR</span></div>'+
      '</div>'+
      '<div class="stats-grid">'+
        cardStat("Hoje",fmtMin(day),"Meta diária: "+fmtMin(state.settings.dailyGoal),state.settings.dailyGoal?day/60/state.settings.dailyGoal*100:0)+
        cardStat("Esta semana",fmtMin(wk),"Meta semanal: "+fmtMin(state.settings.weeklyGoal),state.settings.weeklyGoal?wk/60/state.settings.weeklyGoal*100:0)+
        cardStat("Este mês",fmtMin(mo),"Meta mensal: "+fmtMin(state.settings.monthlyGoal),state.settings.monthlyGoal?mo/60/state.settings.monthlyGoal*100:0)+
        '<div class="stat-card exam"><span>Contagem para a prova</span><strong>'+(days===null?'—':days<0?'0':days)+'</strong><small>'+(days===null?'Defina a data em Configurações':days===0?'É hoje!':days===1?'dia restante':'dias restantes')+'</small><button class="link-btn" data-nav="config">Definir data →</button></div>'+
      '</div>'+
      '<div class="content-grid">'+
        '<div class="panel"><div class="panel-head"><div><span class="section-kicker">EDITAL</span><h2>Progresso do conteúdo</h2></div><b>'+pct(done,all)+'%</b></div><div class="big-meter"><i style="width:'+pct(done,all)+'%"></i></div><div class="panel-foot"><span>'+done+' de '+all+' tópicos concluídos</span><button class="link-btn" data-nav="edital">Abrir edital →</button></div></div>'+
        '<div class="panel"><div class="panel-head"><div><span class="section-kicker">REGISTROS</span><h2>Atividade recente</h2></div><button class="link-btn" data-nav="registro">Ver planilha →</button></div>'+
          (state.records.length?'<div class="recent-list">'+state.records.slice().sort((a,b)=>b.createdAt-a.createdAt).slice(0,4).map(r=>'<div><span class="recent-date">'+dateLabel(r.date)+'</span><strong>'+esc(subj(r.s)?.name||r.s)+'</strong><b>'+fmtMin(recSec(r)/60)+'</b></div>').join("")+'</div>':'<div class="empty">Nenhum estudo registrado ainda.</div>')+
        '</div>'+
      '</div>'+
      '<div class="panel"><div class="panel-head"><div><span class="section-kicker">DISTRIBUIÇÃO</span><h2>Tempo por disciplina</h2></div><button class="link-btn" data-nav="cronograma">Ver cronograma →</button></div><div class="subject-bars">'+by.slice(0,8).map(x=>'<div class="bar-item"><div><span>'+esc(x.s.name)+'</span><b>'+fmtMin(x.sec/60)+'</b></div><div class="bar"><i style="width:'+Math.min(100,x.sec/(Math.max(1,by[0].sec))*100)+'%"></i></div></div>').join("")+'</div></div>';
    bindNavInside(c);
  }
  function registro(c){
    const rows=state.records.slice().sort((a,b)=>(b.date+a.createdAt)-(a.date+b.createdAt));
    c.innerHTML =
      '<div class="page-head"><div><span class="eyebrow">PLANILHA DE ESTUDOS</span><h1>Registro de estudos</h1><p>Registre o estudo líquido com data, disciplina, conteúdo e ponto de continuidade.</p></div><div class="page-actions"><button class="ghost" data-action="export">Exportar CSV</button><button class="ghost" data-action="backup">Backup JSON</button></div></div>'+
      '<div class="panel form-panel"><div class="form-grid">'+
        field("Data","<input id=\"r-date\" type=\"date\" value=\""+today()+"\">")+
        field("Disciplina","<select id=\"r-sub\">"+D.subjects.map(s=>'<option value="'+s.id+'">'+esc(s.name)+'</option>').join("")+"</select>")+
        field("Tempo líquido","<input id=\"r-min\" type=\"number\" min=\"0\" step=\"0.01\" value=\"60\"><small>aceita minutos e segundos, inclusive abaixo de 1 minuto</small>")+
        field("Início","<input id=\"r-start\" type=\"time\">")+
        field("Fim","<input id=\"r-end\" type=\"time\">")+
        field("Tipo","<select id=\"r-type\"><option>Aula</option><option>Teoria</option><option>Questões</option><option>Revisão</option><option>Lei seca</option><option>Simulado</option></select>")+
        fieldFull("Conteúdo estudado","<textarea id=\"r-content\" placeholder=\"Ex.: CTB — infrações, penalidades e medidas administrativas.\"></textarea>")+
        fieldFull("Continuar a partir de","<input id=\"r-next\" placeholder=\"Ex.: continuar em processo administrativo de trânsito...\"><div class=\"form-actions\"><button class=\"primary\" data-action=\"add-record\">Adicionar registro</button></div>")+
      '</div></div>'+
      '<div class="panel"><div class="panel-head"><div><span class="section-kicker">HISTÓRICO</span><h2>Seus registros</h2></div><span class="count-badge">'+rows.length+' registros</span></div>'+
      '<div class="table-wrap"><table class="sheet"><thead><tr><th>Data</th><th>Disciplina</th><th>Tempo líquido</th><th>Tipo</th><th>Conteúdo estudado</th><th>Continuar de</th><th>Ações</th></tr></thead><tbody>'+
      (rows.length?rows.map(r=>'<tr><td>'+dateLabel(r.date)+'</td><td><b>'+esc(subj(r.s)?.name||r.s)+'</b></td><td class="time">'+fmtMin(recSec(r)/60)+'</td><td>'+esc(r.type||"Aula")+'</td><td>'+esc(r.content||"—")+'</td><td>'+esc(r.next||"—")+'</td><td class="actions"><button class="small-btn" data-edit="'+r.id+'">Editar</button><button class="small-btn danger" data-delete="'+r.id+'">Excluir</button></td></tr>').join(""):'<tr><td colspan="7" class="empty">Nenhum registro. Use o formulário acima ou o cronômetro.</td></tr>')+
      '</tbody></table></div></div>';
    bindRecordActions(c);
  }
  function field(label,html){return '<div class="field"><label>'+label+'</label>'+html+'</div>'}
  function fieldFull(label,html){return '<div class="field full"><label>'+label+'</label>'+html+'</div>'}
  function bindRecordActions(c){
    c.querySelector('[data-action="add-record"]').onclick=addRecord;
    c.querySelector('[data-action="export"]').onclick=exportCSV;
    c.querySelector('[data-action="backup"]').onclick=backup;
    c.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editRecord(b.dataset.edit));
    c.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteRecord(b.dataset.delete));
  }
  function addRecord(){
    const min=Math.max(0,Number($("#r-min").value)||0);
    const r={id:uid(),date:$("#r-date").value,s:$("#r-sub").value,seconds:Math.round(min*60),start:$("#r-start").value,end:$("#r-end").value,type:$("#r-type").value,content:$("#r-content").value.trim(),next:$("#r-next").value.trim(),createdAt:Date.now()};
    if(!r.date){alert("Informe a data.");return}
    state.records.push(r); persist(); render(); toast("Estudo registrado.");
  }
  function editRecord(id){
    const r=state.records.find(x=>x.id===id); if(!r)return;
    const modal=document.createElement("div"); modal.className="modal-backdrop";
    modal.innerHTML='<div class="modal"><div class="modal-head"><div><span class="section-kicker">EDIÇÃO</span><h2>Editar registro</h2></div><button class="icon-btn" data-close>×</button></div><div class="form-grid">'+
      field("Data","<input id=\"e-date\" type=\"date\" value=\""+esc(r.date)+"\">")+
      field("Disciplina","<select id=\"e-sub\">"+D.subjects.map(s=>'<option value="'+s.id+'" '+(s.id===r.s?'selected':'')+'>'+esc(s.name)+'</option>').join("")+"</select>")+
      field("Tempo líquido (min)","<input id=\"e-min\" type=\"number\" min=\"0\" step=\"0.01\" value=\""+(recSec(r)/60)+"\">")+
      field("Início","<input id=\"e-start\" type=\"time\" value=\""+esc(r.start||"")+"\">")+
      field("Fim","<input id=\"e-end\" type=\"time\" value=\""+esc(r.end||"")+"\">")+
      field("Tipo","<select id=\"e-type\"><option>Aula</option><option>Teoria</option><option>Questões</option><option>Revisão</option><option>Lei seca</option><option>Simulado</option></select>")+
      fieldFull("Conteúdo estudado","<textarea id=\"e-content\">"+esc(r.content||"")+"</textarea>")+
      fieldFull("Continuar a partir de","<input id=\"e-next\" value=\""+esc(r.next||"")+"\">")+
      '</div><div class="modal-actions"><button class="ghost" data-close>Cancelar</button><button class="primary" data-save>Salvar alterações</button></div></div>';
    document.body.appendChild(modal); $("#e-type").value=r.type||"Aula";
    modal.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>modal.remove());
    modal.querySelector("[data-save]").onclick=()=>{Object.assign(r,{date:$("#e-date").value,s:$("#e-sub").value,seconds:Math.round(Math.max(0,Number($("#e-min").value)||0)*60),start:$("#e-start").value,end:$("#e-end").value,type:$("#e-type").value,content:$("#e-content").value.trim(),next:$("#e-next").value.trim()});persist();modal.remove();render();toast("Registro atualizado.");};
  }
  function deleteRecord(id){
    if(!confirm("Excluir este registro?"))return;
    state.records=state.records.filter(r=>r.id!==id);persist();render();toast("Registro excluído.");
  }
  function plano(c){
    const sum=D.subjects.reduce((a,s)=>a+s.strategicWeight,0), goal=state.settings.weeklyGoal;
    const rows=D.subjects.slice().sort((a,b)=>b.strategicWeight-a.strategicWeight).map(s=>{
      const target=Math.round(goal*s.strategicWeight/sum/5)*5, real=total(r=>r.s===s.id), done=topicDone(s);
      return '<div class="plan-row"><div><b>'+esc(s.name)+'</b><small>Bloco '+s.block+' · peso estratégico '+s.strategicWeight+(s.optional?' · opcional':'')+'</small></div><strong>'+fmtMin(target)+'</strong><span>'+fmtMin(real/60)+'</span><span>'+done+'/'+s.topics.length+'</span><div class="mini-progress"><i style="width:'+pct(done,s.topics.length)+'%"></i></div></div>';
    }).join("");
    c.innerHTML='<div class="page-head"><div><span class="eyebrow">DISTRIBUIÇÃO POR PESO</span><h1>Plano de estudos</h1><p>O tempo semanal é distribuído automaticamente pelos pesos estratégicos cadastrados.</p></div></div><div class="notice">O edital de 2021 define os blocos e o número de itens, mas não atribui peso individual oficial por disciplina. Os pesos abaixo são estratégicos para organizar sua rotina e podem ser ajustados no código futuramente.</div><div class="panel plan-panel"><div class="plan-summary"><div><span>Meta semanal</span><b>'+fmtMin(goal/60)+'</b></div><div><span>Maior prioridade</span><b>Legislação de Trânsito</b></div><div><span>Disciplinas</span><b>'+D.subjects.length+'</b></div></div><div class="plan-table"><div class="plan-row plan-header"><span>Disciplina</span><span>Meta</span><span>Real</span><span>Tópicos</span><span>Conteúdo</span></div>'+rows+'</div></div>';
  }
  function cronograma(c){
    const ordered=D.subjects.slice().sort((a,b)=>b.strategicWeight-a.strategicWeight), days=["Segunda","Terça","Quarta","Quinta","Sexta","Sábado","Domingo"], start=weekStart(), top=ordered.slice(0,7);
    c.innerHTML='<div class="page-head"><div><span class="eyebrow">ROTINA SEMANAL</span><h1>Cronograma</h1><p>Uma semana objetiva: teoria, questões, correção e revisão.</p></div><button class="primary" data-action="timer-open">◷ Iniciar cronômetro</button></div><div class="week-grid">'+days.map((day,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);const s=top[i%top.length], target=Math.round((state.settings.weeklyGoal*s.strategicWeight/top.reduce((a,x)=>a+x.strategicWeight,0))/5)*5;return '<article class="day-card '+(d.toISOString().slice(0,10)===today()?'today':'')+'"><div class="day-top"><span class="day-name">'+day+'</span>'+(d.toISOString().slice(0,10)===today()?'<em>HOJE</em>':'')+'</div><small>'+dateLabel(d.toISOString().slice(0,10))+'</small><h3>'+esc(s.name)+'</h3><div class="day-task"><b>'+target+' min</b><span>Teoria + lei seca</span></div><div class="day-task"><b>30–40 C/E</b><span>Questões e correção</span></div><div class="day-task"><b>D+1 / D+7</b><span>Revisão dos erros</span></div><button class="small-btn" data-action="timer-sub" data-sub="'+s.id+'">Estudar esta matéria</button></article>'}).join("")+'</div><div class="panel cycle"><span class="section-kicker">MÉTODO JUCA</span><h2>Teoria → Questões → Erros → Revisão</h2><p>O cronômetro registra somente o tempo líquido. O registro de aula guarda o conteúdo e o ponto exato para retomar no próximo estudo.</p></div>';
    c.querySelectorAll("[data-action=\"timer-sub\"]").forEach(b=>b.onclick=()=>startTimer(b.dataset.sub));
    c.querySelector('[data-action="timer-open"]').onclick=()=>openTimer();
  }
  function edital(c){
    const all=D.subjects.reduce((a,s)=>a+s.topics.length,0), done=D.subjects.reduce((a,s)=>a+topicDone(s),0);
    c.innerHTML='<div class="page-head"><div><span class="eyebrow">CONTEÚDO PROGRAMÁTICO</span><h1>Edital verticalizado</h1><p>'+D.edital+' · '+D.banca+' · '+D.prova.itens+' itens · '+D.prova.modelo+'</p></div><div class="count-badge">'+done+'/'+all+' tópicos</div></div><div class="edit-progress"><div><b>Progresso geral</b><span>'+pct(done,all)+'%</span></div><div class="big-meter"><i style="width:'+pct(done,all)+'%"></i></div></div><div class="subject-list">'+D.subjects.map(s=>'<details class="subject-block"><summary><div><b>'+esc(s.name)+'</b><small>Bloco '+s.block+' · peso estratégico '+s.strategicWeight+'</small></div><span>'+topicDone(s)+'/'+s.topics.length+'</span></summary><div class="topic-list">'+s.topics.map((t,i)=>{const k=s.id+"_"+i;return '<label><input type="checkbox" data-topic="'+k+'" '+(state.topics[k]?'checked':'')+'><span><b>'+String(i+1).padStart(2,"0")+'</b>'+esc(t)+'</span></label>'}).join("")+'</div></details>').join("")+'</div>';
    c.querySelectorAll("[data-topic]").forEach(x=>x.onchange=()=>{state.topics[x.dataset.topic]=x.checked;persist();render();toast(x.checked?"Tópico concluído.":"Tópico reaberto.");});
  }
  function config(c){
    c.innerHTML='<div class="page-head"><div><span class="eyebrow">PREFERÊNCIAS</span><h1>Configurações</h1><p>Defina a prova e suas metas. O dashboard e o plano usam estes valores.</p></div></div><div class="settings-grid"><div class="panel"><h2>Metas</h2><div class="form-grid">'+field("Data da prova","<input id=\"cfg-exam\" type=\"date\" value=\""+esc(state.settings.examDate)+"\">")+field("Meta diária (min)","<input id=\"cfg-day\" type=\"number\" min=\"0\" value=\""+state.settings.dailyGoal+"\">")+field("Meta semanal (min)","<input id=\"cfg-week\" type=\"number\" min=\"0\" value=\""+state.settings.weeklyGoal+"\">")+field("Meta mensal (min)","<input id=\"cfg-month\" type=\"number\" min=\"0\" value=\""+state.settings.monthlyGoal+"\">")+'</div><div class="form-actions"><button class="primary" data-action="save-settings">Salvar configurações</button></div></div><div class="panel"><h2>Sobre o sistema</h2><p class="sub">PRF JUCA foi desenhado como uma planilha de estudos profissional: tempo líquido, registros editáveis, metas, cronograma, edital verticalizado e indicadores.</p><div class="info-row"><span>Edital de referência</span><b>PRF 2021 · Cebraspe</b></div><div class="info-row"><span>Itens objetivos</span><b>120 · Certo/Errado</b></div><div class="info-row"><span>Dados</span><b>Salvos localmente no navegador</b></div></div></div>';
    c.querySelector('[data-action="save-settings"]').onclick=()=>{state.settings.examDate=$("#cfg-exam").value;state.settings.dailyGoal=Number($("#cfg-day").value)||0;state.settings.weeklyGoal=Number($("#cfg-week").value)||0;state.settings.monthlyGoal=Number($("#cfg-month").value)||0;persist();render();toast("Configurações salvas.");};
  }
  function bindNavInside(c){c.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>{view=b.dataset.nav;render();});}
  function openTimer(){renderTimer();$("#timer-root .timer-panel")?.classList.remove("hidden");$("#timer-root .timer-mini")?.classList.add("hidden");}
  function currentTimerSec(){
    if(timer.running&&!timer.paused&&timer.startedAt) return timer.elapsed+Math.floor((Date.now()-timer.startedAt)/1000);
    return timer.elapsed;
  }
  function startTimer(subjectId){
    if(subjectId) timer.subject=subjectId;
    if(!timer.subject){openTimer();return}
    if(timer.running&&!timer.paused)return;
    timer.running=true;timer.paused=false;timer.startedAt=Date.now();persistTimer();renderTimer();tick();
  }
  function pauseTimer(){
    if(!timer.running)return;
    timer.elapsed=currentTimerSec();timer.running=true;timer.paused=true;timer.startedAt=0;persistTimer();renderTimer();
  }
  function resetTimer(){
    if(!confirm("Zerar o cronômetro atual? O tempo não será registrado."))return;
    timer={running:false,paused:false,subject:"",startedAt:0,elapsed:0};persistTimer();renderTimer();
  }
  function finishTimer(){
    const sec=currentTimerSec();
    if(sec<=0){timer={running:false,paused:false,subject:"",startedAt:0,elapsed:0};persistTimer();renderTimer();toast("Cronômetro zerado.");return}
    const modal=document.createElement("div");modal.className="modal-backdrop";
    modal.innerHTML='<div class="modal"><div class="modal-head"><div><span class="section-kicker">REGISTRO DO CRONÔMETRO</span><h2>Salvar tempo líquido</h2></div><button class="icon-btn" data-close>×</button></div><div class="timer-save-summary"><strong>'+fmtSec(sec)+'</strong><span>'+esc(subj(timer.subject)?.name||"")+'</span></div><div class="form-grid">'+field("Data","<input id=\"t-date\" type=\"date\" value=\""+today()+"\">")+field("Tipo","<select id=\"t-type\"><option>Aula</option><option>Teoria</option><option>Questões</option><option>Revisão</option><option>Lei seca</option><option>Simulado</option></select>")+fieldFull("Conteúdo estudado","<textarea id=\"t-content\" placeholder=\"O que você estudou nesta sessão?\"></textarea>")+fieldFull("Continuar a partir de","<input id=\"t-next\" placeholder=\"Onde você deve retomar depois?\">")+'</div><div class="modal-actions"><button class="ghost" data-close>Cancelar</button><button class="primary" data-save-timer>Salvar estudo</button></div></div>';
    document.body.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>modal.remove());
    modal.querySelector("[data-save-timer]").onclick=()=>{state.records.push({id:uid(),date:$("#t-date").value,s:timer.subject,seconds:sec,type:$("#t-type").value,content:$("#t-content").value.trim(),next:$("#t-next").value.trim(),createdAt:Date.now()});persist();timer={running:false,paused:false,subject:"",startedAt:0,elapsed:0};persistTimer();modal.remove();render();toast("Tempo líquido registrado.");};
  }
  function renderTimer(){
    const root=$("#timer-root");if(!root)return;
    const sec=currentTimerSec(), running=timer.running&&!timer.paused;
    root.innerHTML='<div class="timer-mini '+(timer.minimized?'':'hidden')+'" data-action="timer-open"><span>◷</span><b>'+fmtSec(sec)+'</b></div><aside class="timer-panel '+(timer.minimized?'hidden':'')+'"><div class="timer-head"><div><b>CRONÔMETRO LÍQUIDO</b><small>Disponível em todas as abas</small></div><div class="timer-head-actions"><button class="timer-icon" data-action="timer-min">−</button><span>PRF</span></div></div><div class="timer-body"><select id="timer-sub">'+D.subjects.map(s=>'<option value="'+s.id+'" '+(s.id===timer.subject?'selected':'')+'>'+esc(s.name)+'</option>').join("")+'</select><div class="timer-display '+(running?'running':'')+'">'+fmtSec(sec)+'</div><div class="timer-controls">'+
      (running?'<button class="primary" data-action="timer-pause">Pausar</button>':'<button class="primary" data-action="timer-start">'+(timer.paused?'Continuar':'Iniciar')+'</button>')+
      '<button class="ghost" data-action="timer-finish">Finalizar</button><button class="danger-btn" data-action="timer-reset">Zerar</button></div><small class="timer-help">Finalizar abre o registro. Qualquer duração, inclusive segundos, pode ser salva.</small></div></aside>';
    root.querySelector("#timer-sub").onchange=e=>{timer.subject=e.target.value;persistTimer();};
    root.querySelector('[data-action="timer-open"]').onclick=()=>{timer.minimized=false;renderTimer();};
    root.querySelector('[data-action="timer-min"]').onclick=()=>{timer.minimized=true;persistTimer();renderTimer();};
    root.querySelector('[data-action="timer-start"]').onclick=()=>startTimer();
    root.querySelector('[data-action="timer-pause"]').onclick=pauseTimer;
    root.querySelector('[data-action="timer-finish"]').onclick=finishTimer;
    root.querySelector('[data-action="timer-reset"]').onclick=resetTimer;
  }
  function tick(){
    if(timer.running&&!timer.paused){renderTimer();setTimeout(tick,1000);}
  }
  function toast(msg){
    const x=document.createElement("div");x.className="toast";x.textContent=msg;document.body.appendChild(x);setTimeout(()=>x.remove(),2200);
  }
  function exportCSV(){
    const head=["Data","Disciplina","Tempo líquido (min)","Início","Fim","Tipo","Conteúdo estudado","Continuar de"];
    const rows=state.records.map(r=>[r.date,subj(r.s)?.name||r.s,(recSec(r)/60).toFixed(2),r.start||"",r.end||"",r.type||"",r.content||"",r.next||""]);
    const csv=[head,...rows].map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(";")).join("\\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\\ufeff"+csv],{type:"text/csv;charset=utf-8"}));a.download="prf-juca-estudos.csv";a.click();
  }
  function backup(){
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));a.download="prf-juca-backup.json";a.click();
  }
  document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelector(".modal-backdrop")?.remove();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openTimer();}});
  render();
  if(timer.running&&!timer.paused)tick();
})();