(function(){
  'use strict';
  const E=FocusFlow,$=id=>document.getElementById(id),key='focusflow-workspace-v1';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths={
    dashboard:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
    tasks:'<path d="M9 6h12M9 12h12M9 18h12M3 6l1.5 1.5L7 4M3 12l1.5 1.5L7 10M3 18l1.5 1.5L7 16"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h3m3 0h3m-9 4h3"/>',
    chart:'<path d="M4 20h17M7 16v-4m5 4V6m5 10V9"/>',
    settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="2.5" fill="currentColor" stroke="none"/>',
    timer:'<circle cx="12" cy="13" r="8"/><path d="M9 2h6m-3 3v2m0 6 3-3"/>',
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    spark:'<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    alert:'<path d="m12 3 10 18H2zM12 9v5m0 3h.01"/>',
    book:'<path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v13"/>',
    edit:'<path d="m4 20 4-1 12-12-3-3L5 16zM14 7l3 3"/>',
    play:'<path d="m8 5 11 7-11 7z"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
    refresh:'<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>'
  };
  const ico=name=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+(paths[name]||'')+'</svg>';
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=ico(el.dataset.icon));
  let data=E.sample(),context=E.todayContext(),plan=null,view='dashboard',weekOffset=0,editing=null,toastTimer,filter='',statusFilter='all';
  let timerSeconds=E.WORK*60,timerEnd=null,timerTask='',timerStarted=false;
  const names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const labels={dashboard:'Dashboard',tasks:'Task library',planner:'Study planner',insights:'Insights'};
  function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500);}
  function save(){try{localStorage.setItem(key,JSON.stringify(data));}catch(e){toast('Storage unavailable. Download a workspace backup.');}}
  function rebuild(){
    context=E.todayContext();plan=E.makePlan(data,context);
    const errors=E.validate(data,plan,context);
    if(errors.length||plan.errors.length){plan={blocks:[],unplanned:[],weightedUnplanned:0,errors:[...plan.errors,...errors]};toast('Plan validation failed. Check workspace settings.');}
  }
  function commit(next){const errors=E.check(next);if(errors.length){const el=document.querySelector('dialog[open] .formerror');if(el)el.textContent=errors[0];else toast(errors[0]);return false;}data=next;save();rebuild();render();return true;}
  function clearError(id){const el=$(id).querySelector('.formerror');if(el)el.textContent='';}
  function dateLabel(s,opts={weekday:'short',month:'short',day:'numeric'}){
    return new Date(s+'T12:00:00').toLocaleDateString('en-US',opts);
  }
  function task(id){return data.tasks.find(t=>t.id===id);}
  function doneToday(){return data.activity.filter(a=>a.date===context.today).length;}
  function dayBlocks(date){return plan.blocks.filter(b=>b.date===date);}
  function dueSoon(t){return t.done<t.blocks&&t.due>=context.today&&E.dayDiff(context.today,t.due)<7;}
  function pill(t){const n=['','low','medium','high'][t.priority];return '<span class="pill '+n+'">'+n[0].toUpperCase()+n.slice(1)+'</span>';}
  function progress(t){return Math.round(t.done/t.blocks*100);}
  function metric(icon,color,value,label,hint){
    return '<div class="metric"><div class="metric-top"><span class="metric-icon '+color+'">'+ico(icon)+'</span></div><b>'+esc(value)+'</b><span class="label">'+esc(label)+'</span><small class="hint">'+esc(hint)+'</small></div>';
  }
  function head(k,title,button=''){return '<div class="panelhead"><div><div class="eyebrow">'+k+'</div><h2>'+title+'</h2></div>'+button+'</div>';}
  function link(viewName,label){return '<button class="textbtn" data-go="'+viewName+'">'+label+' '+ico('arrow')+'</button>';}
  function focusRow(b){
    const t=task(b.taskId);
    return '<div class="focusrow"><span class="timechip">'+E.clock(b.start)+'<br>'+E.clock(b.end)+'</span><div class="rowtext"><b>'+esc(t.title)+'</b><small>'+esc(t.course)+' · Block '+b.ordinal+'</small></div><button class="mini" data-complete="'+esc(t.id)+'" title="Mark one block complete" aria-label="Complete one block of '+esc(t.title)+'">'+ico('check')+'</button></div>';
  }
  function taskRow(t){
    const pct=progress(t);
    return '<div class="taskrow"><span class="taskicon">'+ico('book')+'</span><div class="rowtext"><b>'+esc(t.title)+'</b><small>'+esc(t.course)+' · Due '+dateLabel(t.due)+'</small></div>'+
      (pct===100?'<span class="pill low">Complete</span>':pill(t))+
      '<div class="progress"><small class="subtle">'+t.done+'/'+t.blocks+' blocks</small><div class="progressbar"><i style="width:'+pct+'%"></i></div></div>'+
      '<button class="mini" data-edit="'+esc(t.id)+'" aria-label="Edit '+esc(t.title)+'">'+ico('edit')+'</button></div>';
  }
  function chart(){
    const days=Array.from({length:7},(_,i)=>E.addDays(context.today,i));
    const values=days.map(date=>({date,planned:dayBlocks(date).length,done:data.activity.filter(a=>a.date===date).length}));
    const max=Math.max(4,...values.map(v=>v.planned+v.done));
    return '<div class="chart" aria-label="Study blocks over the next seven days">'+values.map((v,i)=>{
      const p=Math.round(v.planned/max*140),d=Math.round(v.done/max*140);
      return '<div class="barcol '+(i===0?'current':'')+'" title="'+esc(dateLabel(v.date))+': '+v.planned+' planned, '+v.done+' completed"><span class="barvalue">'+(v.planned+v.done)+'</span><div class="barstack"><div class="barplan" style="height:'+p+'px"></div><div class="bardone" style="height:'+d+'px"></div></div></div>';
    }).join('')+'</div><div class="chartlabels">'+values.map((v,i)=>'<span class="'+(i===0?'current':'')+'">'+(i===0?'Today':dateLabel(v.date,{weekday:'short'}))+'</span>').join('')+'</div><div class="legend"><span><i class="planned"></i>Planned</span><span><i class="done"></i>Completed</span></div>';
  }
  function dashboard(){
    const done=doneToday(),goal=data.settings.days[E.weekday(context.today)].enabled?data.settings.days[E.weekday(context.today)].maxBlocks:0;
    const ratio=goal?Math.min(1,done/goal):0,atRisk=plan.unplanned.length;
    const next=plan.blocks.filter(b=>b.date>=context.today).slice(0,4);
    const urgent=data.tasks.filter(t=>t.done<t.blocks).sort((a,b)=>a.due.localeCompare(b.due)||b.priority-a.priority).slice(0,4);
    return '<section class="hero"><div class="hero-copy"><div class="hero-tag">'+ico('spark')+' STUDY OVERVIEW</div><h2>Make time for what matters.</h2><p>Your deadlines, priorities and study windows come together in one focused plan.</p><div class="actions"><button class="primary" data-action="build">'+ico('refresh')+' Rebuild plan</button><button class="ghost" data-go="planner">View planner '+ico('arrow')+'</button></div></div>'+
      '<div class="hero-art" aria-label="'+done+' of '+goal+' daily blocks completed"><svg class="orbit" viewBox="0 0 195 170" aria-hidden="true"><ellipse cx="98" cy="82" rx="91" ry="60" fill="none" stroke="#ffffff20" transform="rotate(-24 98 82)"/><ellipse cx="98" cy="82" rx="84" ry="66" fill="none" stroke="#ffffff13" transform="rotate(23 98 82)"/><circle cx="17" cy="101" r="4" fill="#ff987f"/><circle cx="164" cy="30" r="3" fill="#a9a5e9"/></svg>'+
      '<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51" stroke="#ffffff20" stroke-width="8" fill="#303453"/><circle cx="60" cy="60" r="51" stroke="#ff9077" stroke-width="8" stroke-linecap="round" fill="none" stroke-dasharray="'+(ratio*320.44)+' 320.44"/></svg><div class="ringtext"><b>'+done+'/'+goal+'</b><small>blocks</small></div></div><span class="artlabel">TODAY’S GOAL</span></div></section>'+
      '<section class="metrics">'+metric('timer','coral',done*E.WORK+'m','Focused today',done+' completed blocks')+
      metric('calendar','lav',dayBlocks(context.today).length,'Planned today','25-minute blocks')+
      metric('book','teal',data.tasks.filter(dueSoon).length,'Due this week','Next 7 days')+
      metric('alert','gold',atRisk,'Needs attention',atRisk?'Tasks with unplanned blocks':'No unplanned tasks')+'</section>'+
      '<div class="dashgrid"><section class="panel">'+head('WORKLOAD','Next 7 days',link('insights','Insights'))+chart()+'</section>'+
      '<section class="panel">'+head('UP NEXT','Focus blocks',link('planner','All blocks'))+'<div class="focuslist">'+
      (next.length?next.map(b=>'<div><div class="subtle" style="margin:0 0 4px 2px">'+dateLabel(b.date,{weekday:'short',month:'short',day:'numeric'})+'</div>'+focusRow(b)+'</div>').join(''):'<div class="empty">No blocks planned. Check your availability or add a task.</div>')+'</div></section></div>'+
      '<section class="panel bottompanel">'+head('DEADLINES','Upcoming tasks',link('tasks','Task library'))+'<div class="tasklist">'+(urgent.map(taskRow).join('')||'<div class="empty">No active tasks yet.</div>')+'</div></section>';
  }
  function pageHead(k,title,desc,action=''){return '<div class="pagehead"><div><div class="eyebrow">'+k+'</div><h1>'+title+'</h1><p>'+desc+'</p></div>'+action+'</div>';}
  function tasksView(){
    const filtered=data.tasks.filter(t=>(t.title+' '+t.course).toLowerCase().includes(filter.toLowerCase())&&
      (statusFilter==='all'||(statusFilter==='active'&&t.done<t.blocks)||(statusFilter==='done'&&t.done===t.blocks)));
    return pageHead('WORKSPACE','Task library','Manage courses, deadlines and the work you need to finish.','<button class="primary" data-action="add">'+ico('plus')+' Add task</button>')+
      '<section class="panel"><div class="toolbar"><input id="searchTasks" placeholder="Search tasks or courses" value="'+esc(filter)+'" aria-label="Search tasks"><select id="filterStatus" aria-label="Filter task status">'+
      [['all','All tasks'],['active','Active'],['done','Completed']].map(([v,l])=>'<option value="'+v+'" '+(v===statusFilter?'selected':'')+'>'+l+'</option>').join('')+
      '</select></div><div class="tasklist" id="filteredTasks">'+(filtered.map(taskRow).join('')||'<div class="empty">No matching tasks.</div>')+'</div></section>';
  }
  function plannerView(){
    const start=E.addDays(context.today,weekOffset*7),dates=Array.from({length:7},(_,i)=>E.addDays(start,i));
    const unplanned=plan.unplanned.map(u=>'<div class="riskrow"><b>'+esc(task(u.taskId).title)+'</b><div class="subtle">'+u.count+' blocks · '+esc(u.reason)+'</div></div>').join('');
    return pageHead('TIMETABLE','Study planner','A day-by-day view of your available study blocks.','<button data-action="build">'+ico('refresh')+' Rebuild plan</button>')+
      '<section class="panel"><div class="panelhead"><div><div class="eyebrow">WEEK '+(weekOffset+1)+'</div><h2>'+dateLabel(start,{month:'short',day:'numeric'})+' – '+dateLabel(dates[6],{month:'short',day:'numeric'})+'</h2></div>'+
      '<div class="actions"><button data-action="prev" '+(weekOffset===0?'disabled':'')+'>‹</button><button data-action="next" '+(weekOffset>=12?'disabled':'')+'>›</button></div></div>'+
      '<div class="daygrid">'+dates.map(d=>'<div class="daycard"><h3>'+dateLabel(d)+' · '+dayBlocks(d).length+' blocks</h3>'+(dayBlocks(d).map(focusRow).join('')||'<div class="empty">No planned blocks</div>')+'</div>').join('')+'</div></section>'+
      (unplanned?'<section class="panel bottompanel">'+head('REVIEW','Unplanned work')+unplanned+'</section>':'');
  }
  function insightsView(){
    const rows=['balanced','deadline'].map(s=>{
      const p=E.makePlan(data,context,s);
      return '<tr><td>'+(s==='balanced'?'Balanced':'Deadline first')+'</td><td>'+p.blocks.length+'</td><td>'+p.weightedUnplanned+'</td><td>'+new Set(p.blocks.map(b=>b.date)).size+'</td></tr>';
    }).join('');
    return pageHead('ANALYTICS','Study insights','Review workload and compare scheduling approaches.')+
      '<div class="insightgrid"><section class="panel">'+head('WORKLOAD','Next 7 days')+chart()+'</section><section class="panel">'+head('STRATEGIES','Plan comparison')+
      '<table class="comparison"><thead><tr><th>Strategy</th><th>Blocks</th><th>Risk score</th><th>Days</th></tr></thead><tbody>'+rows+'</tbody></table><p class="muted" style="margin-top:12px">Risk score is unplanned blocks weighted by priority. Lower is better.</p></section></div>'+
      '<section class="panel bottompanel">'+head('ATTENTION','Unplanned work')+(plan.unplanned.map(u=>'<div class="riskrow"><b>'+esc(task(u.taskId).title)+'</b><div class="subtle">'+u.count+' blocks · '+esc(u.reason)+'</div></div>').join('')||'<div class="empty">All remaining work fits in the current plan.</div>')+'</section>';
  }
  function render(){
    $('crumbPage').textContent=labels[view];
    $('dateBadge').innerHTML=ico('calendar')+esc(dateLabel(context.today,{weekday:'short',month:'short',day:'numeric',year:'numeric'}));
    document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-current',b.dataset.view===view?'page':'false');});
    $('content').innerHTML=({dashboard,tasks:tasksView,planner:plannerView,insights:insightsView}[view])();
    if(view==='tasks'){
      $('searchTasks').oninput=e=>{
        filter=e.target.value;
        const list=data.tasks.filter(t=>(t.title+' '+t.course).toLowerCase().includes(filter.toLowerCase())&&(statusFilter==='all'||(statusFilter==='active'&&t.done<t.blocks)||(statusFilter==='done'&&t.done===t.blocks)));
        $('filteredTasks').innerHTML=list.map(taskRow).join('')||'<div class="empty">No matching tasks.</div>';
      };
      $('filterStatus').onchange=e=>{statusFilter=e.target.value;render();};
    }
  }
  function navigate(v){if(!labels[v])return;view=v;render();window.scrollTo(0,0);}
  function openTask(id){
    editing=id||null;const t=task(id);
    $('taskHeading').textContent=t?'Edit task':'Add task';
    $('taskTitle').value=t?.title||'';$('taskCourse').value=t?.course||'';
    $('taskDue').value=t?.due||E.addDays(context.today,7);$('taskPriority').value=t?.priority||2;$('taskBlocks').value=t?.blocks||2;
    $('taskBlocks').min=t?Math.max(1,t.done):1;$('deleteTask').hidden=!t;
    $('depList').innerHTML=data.tasks.filter(x=>x.id!==id).map(x=>'<label><input type="checkbox" value="'+esc(x.id)+'" '+(t?.deps.includes(x.id)?'checked':'')+'> '+esc(x.title)+'</label>').join('')||'<span class="subtle">No other tasks yet.</span>';
    clearError('taskDialog');$('taskDialog').showModal();
  }
  $('taskForm').onsubmit=e=>{
    e.preventDefault();const next=E.clone(data),old=task(editing);
    const t={id:editing||('t'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)),title:$('taskTitle').value.trim(),course:$('taskCourse').value.trim(),due:$('taskDue').value,priority:Number($('taskPriority').value),blocks:Number($('taskBlocks').value),done:old?.done||0,deps:[...$('depList').querySelectorAll('input:checked')].map(x=>x.value)};
    if(old)next.tasks=next.tasks.map(x=>x.id===editing?t:x);else next.tasks.push(t);
    if(commit(next)){$('taskDialog').close();toast('Task saved and plan rebuilt.');}
  };
  $('deleteTask').onclick=()=>{
    if(data.tasks.some(t=>t.deps.includes(editing))){toast('Remove this task from other prerequisites first.');return;}
    if(!confirm('Delete this task and its activity history?'))return;
    const next=E.clone(data);next.tasks=next.tasks.filter(t=>t.id!==editing);next.activity=next.activity.filter(a=>a.taskId!==editing);
    if(commit(next)){$('taskDialog').close();toast('Task deleted.');}
  };
  function complete(id){
    const result=E.complete(data,id,context.today);
    if(result.errors.length){toast(result.errors[0]);return false;}
    if(commit(result.data)){toast('Focus block completed.');return true;}return false;
  }
  function availability(){
    $('daysForm').innerHTML='<div class="dayform head"><span>Day</span><span>Start</span><span>End</span><span>Max</span></div>'+data.settings.days.map((d,i)=>
      '<div class="dayform"><label class="daycheck"><input type="checkbox" data-enable="'+i+'" '+(d.enabled?'checked':'')+'> '+names[i].slice(0,3)+'</label>'+
      '<input aria-label="'+names[i]+' start" type="time" data-start="'+i+'" value="'+E.clock(d.start)+'" required>'+
      '<input aria-label="'+names[i]+' end" type="time" data-end="'+i+'" value="'+E.clock(d.end===1440?1439:d.end)+'" required>'+
      '<input aria-label="'+names[i]+' maximum blocks" type="number" min="1" max="24" data-max="'+i+'" value="'+d.maxBlocks+'" required></div>').join('');
    $('strategy').value=data.settings.strategy;clearError('availabilityDialog');$('availabilityDialog').showModal();
  }
  $('availabilityForm').onsubmit=e=>{
    e.preventDefault();const next=E.clone(data);
    next.settings.days=Array.from({length:7},(_,i)=>({enabled:document.querySelector('[data-enable="'+i+'"]').checked,start:E.minutes(document.querySelector('[data-start="'+i+'"]').value),end:E.minutes(document.querySelector('[data-end="'+i+'"]').value),maxBlocks:Number(document.querySelector('[data-max="'+i+'"]').value)}));
    next.settings.strategy=$('strategy').value;
    if(commit(next)){$('availabilityDialog').close();toast('Availability saved and plan rebuilt.');}
  };
  function timerDisplay(){
    if(timerEnd!==null)timerSeconds=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));
    if(timerEnd!==null&&timerSeconds===0){timerEnd=null;toast('Focus session finished. Mark the block complete when ready.');}
    const s=String(Math.floor(timerSeconds/60)).padStart(2,'0')+':'+String(timerSeconds%60).padStart(2,'0');
    $('sideTime').textContent=s;$('bigTime').textContent=s;
    $('timerToggle').textContent=timerEnd!==null?'Pause timer':timerStarted&&timerSeconds>0?'Resume timer':'Start timer';
    $('timerStatus').textContent=timerEnd!==null?'Focusing':timerSeconds===0?'Session finished':timerStarted?'Paused':'Ready to focus';
  }
  function openTimer(id){
    if(id&&id!==timerTask&&timerEnd===null)timerTask=id;
    const active=data.tasks.filter(t=>t.done<t.blocks);
    if(!active.some(t=>t.id===timerTask))timerTask=active[0]?.id||'';
    $('timerTask').innerHTML=active.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+'</option>').join('')||'<option value="">No active tasks</option>';
    $('timerTask').value=timerTask;$('timerComplete').disabled=!timerTask;$('timerToggle').disabled=!timerTask;
    timerDisplay();$('timerDialog').showModal();
  }
  $('timerTask').onchange=e=>{timerTask=e.target.value;timerEnd=null;timerStarted=false;timerSeconds=E.WORK*60;timerDisplay();};
  $('timerToggle').onclick=()=>{if(timerEnd!==null){timerDisplay();timerEnd=null;}else{if(timerSeconds<=0)timerSeconds=E.WORK*60;timerStarted=true;timerEnd=Date.now()+timerSeconds*1000;}timerDisplay();};
  $('timerReset').onclick=()=>{timerEnd=null;timerStarted=false;timerSeconds=E.WORK*60;timerDisplay();};
  $('timerComplete').onclick=()=>{if(complete(timerTask)){timerEnd=null;timerStarted=false;timerSeconds=E.WORK*60;$('timerDialog').close();timerDisplay();}};
  function download(name,content,type){
    const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('exportJson').onclick=()=>download('focusflow-workspace.json',JSON.stringify(data,null,2),'application/json');
  $('exportCsv').onclick=()=>download('focusflow-study-plan.csv',E.csv(data,plan),'text/csv;charset=utf-8');
  $('importJson').onclick=()=>$('importFile').click();
  $('importFile').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      if(f.size>2000000)throw Error('Workspace file is too large.');
      const next=JSON.parse(await f.text()),errors=E.check(next);if(errors.length)throw Error(errors[0]);
      if(confirm('Replace the current workspace with this file?')&&commit(next)){$('dataDialog').close();toast('Workspace imported.');}
    }catch(err){$('dataDialog').querySelector('.formerror').textContent=err.message||'Invalid workspace file.';}
    finally{e.target.value='';}
  };
  $('resetDemo').onclick=()=>{if(confirm('Replace your workspace with sample data?')&&commit(E.sample())){$('dataDialog').close();navigate('dashboard');toast('Sample workspace restored.');}};
  $('clearTasks').onclick=()=>{if(confirm('Clear all tasks and activity history?')){const next=E.clone(data);next.tasks=[];next.activity=[];if(commit(next)){$('dataDialog').close();navigate('tasks');toast('Workspace cleared.');}}};
  $('addTop').onclick=()=>openTask();$('settingsBtn').onclick=availability;$('timerOpen').onclick=()=>openTimer();$('mobileTimer').onclick=()=>openTimer();$('dataBtn').onclick=()=>{clearError('dataDialog');$('dataDialog').showModal();};
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.view)navigate(b.dataset.view);
    if(b.dataset.go)navigate(b.dataset.go);
    if(b.dataset.close)$(b.dataset.close).close();
    if(b.dataset.edit)openTask(b.dataset.edit);
    if(b.dataset.complete)complete(b.dataset.complete);
    if(b.dataset.action==='add')openTask();
    if(b.dataset.action==='build'){rebuild();render();toast('Study plan rebuilt.');}
    if(b.dataset.action==='prev'){weekOffset=Math.max(0,weekOffset-1);render();}
    if(b.dataset.action==='next'){weekOffset=Math.min(12,weekOffset+1);render();}
  });
  document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='n'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!document.querySelector('dialog[open]')&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();openTask();}});
  try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&!E.check(saved).length)data=saved;}catch(e){}
  rebuild();render();timerDisplay();setInterval(timerDisplay,500);
})();
