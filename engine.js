(function(root,factory){
  if(typeof module==='object'&&module.exports) module.exports=factory();
  else root.FocusFlow=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const WORK=25, BREAK=5, HORIZON=90;
  const clone=x=>JSON.parse(JSON.stringify(x));
  function dateKey(d=new Date()){
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function validDate(s){
    if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
    const d=new Date(s+'T12:00:00');
    return !Number.isNaN(d.getTime())&&dateKey(d)===s;
  }
  function addDays(s,n){const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dateKey(d);}
  function dayDiff(a,b){return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);}
  function weekday(s){return new Date(s+'T12:00:00').getDay();}
  function minutes(s){const [h,m]=s.split(':').map(Number);return h*60+m;}
  function clock(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
  function todayContext(now=new Date()){return {today:dateKey(now),minute:now.getHours()*60+now.getMinutes()};}
  function sample(today=dateKey()){
    const task=(id,title,course,blocks,done,due,priority,deps=[])=>({id,title,course,blocks,done,due:addDays(today,due),priority,deps});
    return {version:1,activity:[{taskId:'t3',date:today},{taskId:'t8',date:today}],settings:{days:Array.from({length:7},(_,i)=>({
      enabled:true,start:i===0||i===6?600:960,end:i===0||i===6?960:1260,maxBlocks:i===0||i===6?6:5
    })),strategy:'balanced'},tasks:[
      task('t1','Read chapter 4','Data Structures',2,0,1,3),
      task('t2','Practice linked lists','Data Structures',3,0,3,3,['t1']),
      task('t3','Draft lab report','Physics',3,1,3,2),
      task('t4','Review lecture notes','Calculus',2,0,5,2),
      task('t5','Solve practice problems','Calculus',4,0,7,3,['t4']),
      task('t6','Outline research essay','Writing',2,0,8,1),
      task('t7','Prepare presentation','Writing',3,0,10,2,['t6']),
      task('t8','Review flashcards','Data Structures',1,1,2,1)
    ]};
  }
  function check(data){
    const errors=[];
    if(!data||data.version!==1||!data.settings||!Array.isArray(data.tasks)||!Array.isArray(data.settings.days))return ['Invalid FocusFlow project.'];
    if(data.tasks.length>120||data.settings.days.length!==7)return ['Use up to 120 tasks and exactly seven daily settings.'];
    if(!['balanced','deadline'].includes(data.settings.strategy))errors.push('Invalid scheduling strategy.');
    for(const d of data.settings.days){
      if(!d||typeof d.enabled!=='boolean'||!Number.isInteger(d.start)||!Number.isInteger(d.end)||d.start<0||d.end>1440||d.end<=d.start||!Number.isInteger(d.maxBlocks)||d.maxBlocks<1||d.maxBlocks>24)errors.push('Invalid daily availability.');
    }
    const ids=new Set();
    for(const t of data.tasks){
      if(!t||typeof t.id!=='string'||!t.id||ids.has(t.id)||typeof t.title!=='string'||!t.title.trim()||t.title.length>100||typeof t.course!=='string'||!t.course.trim()||t.course.length>60||
        !Number.isInteger(t.blocks)||t.blocks<1||t.blocks>100||!Number.isInteger(t.done)||t.done<0||t.done>t.blocks||
        !validDate(t.due)||![1,2,3].includes(t.priority)||!Array.isArray(t.deps)||t.deps.some(x=>typeof x!=='string')||new Set(t.deps).size!==t.deps.length){
        errors.push('Invalid or duplicate task.');continue;
      }
      ids.add(t.id);
    }
    if(errors.length)return errors;
    const map=new Map(data.tasks.map(t=>[t.id,t]));
    if(!Array.isArray(data.activity)||data.activity.some(a=>!a||!map.has(a.taskId)||!validDate(a.date)))errors.push('Invalid activity history.');
    else for(const t of data.tasks)if(data.activity.filter(a=>a.taskId===t.id).length>t.done)errors.push('Activity exceeds completed blocks.');
    const visiting=new Set(),visited=new Set();
    function visit(id){
      if(visiting.has(id)){errors.push('Task dependencies contain a cycle.');return;}
      if(visited.has(id))return;
      const t=map.get(id);
      if(!t){errors.push('A prerequisite task is missing.');return;}
      visiting.add(id);for(const dep of t.deps)visit(dep);visiting.delete(id);visited.add(id);
    }
    for(const t of data.tasks)visit(t.id);
    return [...new Set(errors)];
  }
  function slots(settings,context){
    const result=[];
    for(let offset=0;offset<HORIZON;offset++){
      const date=addDays(context.today,offset),d=settings.days[weekday(date)];
      if(!d.enabled)continue;
      let start=d.start;
      if(offset===0)start=Math.max(start,Math.ceil(context.minute/5)*5);
      for(let count=0;count<d.maxBlocks&&start+WORK<=d.end;count++,start+=WORK+BREAK)
        result.push({date,start,end:start+WORK});
    }
    return result;
  }
  function makePlan(data,context=todayContext(),strategy=data?.settings?.strategy){
    const errors=check(data);
    if(errors.length||!validDate(context.today)||!Number.isInteger(context.minute)||context.minute<0||context.minute>1440||!['balanced','deadline'].includes(strategy))
      return {blocks:[],unplanned:[],errors:errors.length?errors:['Invalid planning context.']};
    const all=slots(data.settings,context),map=new Map(data.tasks.map(t=>[t.id,t]));
    const allocated=new Map(data.tasks.map(t=>[t.id,t.done]));
    const opportunities=new Map(data.tasks.map(t=>[t.id,all.filter(s=>s.date<=t.due).length]));
    const dates=[...new Set(all.map(s=>s.date))];
    const children=new Map(data.tasks.map(t=>[t.id,0]));
    for(const t of data.tasks)for(const id of t.deps)children.set(id,children.get(id)+1);
    const blocks=[];
    function eligible(t,date){
      return allocated.get(t.id)<t.blocks&&t.due>=date&&t.deps.every(id=>allocated.get(id)===map.get(id).blocks);
    }
    function rank(t,date){
      const remaining=t.blocks-allocated.get(t.id);
      const days=Math.max(0,dayDiff(date,t.due));
      const capacity=Math.max(1,opportunities.get(t.id));
      return 4*t.priority+12*remaining/capacity+3/(days+1)+Math.min(3,children.get(t.id));
    }
    let currentDate='',quotas=new Map(),todayCounts=new Map();
    for(const s of all){
      if(s.date!==currentDate){
        currentDate=s.date;todayCounts=new Map();quotas=new Map();
        for(const t of data.tasks){
          const remaining=t.blocks-allocated.get(t.id);
          const days=Math.max(1,dates.filter(d=>d>=s.date&&d<=t.due).length);
          quotas.set(t.id,Math.min(remaining,Math.ceil(remaining/days)+(children.get(t.id)>0&&days>1?1:0)));
        }
      }
      const candidates=data.tasks.filter(t=>eligible(t,s.date)&&
        (strategy==='deadline'||(todayCounts.get(t.id)||0)<quotas.get(t.id)));
      if(!candidates.length)continue;
      candidates.sort((a,b)=>{
        if(strategy==='deadline')return a.due.localeCompare(b.due)||b.priority-a.priority||a.id.localeCompare(b.id);
        return rank(b,s.date)-rank(a,s.date)||a.due.localeCompare(b.due)||a.id.localeCompare(b.id);
      });
      const t=candidates[0],ordinal=allocated.get(t.id)+1;
      blocks.push({...s,taskId:t.id,ordinal});
      allocated.set(t.id,ordinal);
      todayCounts.set(t.id,(todayCounts.get(t.id)||0)+1);
    }
    const unplanned=data.tasks.filter(t=>allocated.get(t.id)<t.blocks).map(t=>({
      taskId:t.id,count:t.blocks-allocated.get(t.id),
      reason:t.due<context.today?'Deadline passed':dayDiff(context.today,t.due)>=HORIZON?'Outside planning window':
        t.deps.some(id=>allocated.get(id)<map.get(id).blocks)?'Prerequisite needs more time':'Planner could not fit before deadline'
    }));
    const weightedUnplanned=unplanned.reduce((n,u)=>n+u.count*map.get(u.taskId).priority,0);
    return {blocks,unplanned,weightedUnplanned,errors:[]};
  }
  function validate(data,plan,context){
    const errors=check(data);
    if(errors.length)return errors;
    if(!plan||!Array.isArray(plan.blocks))return ['Invalid plan.'];
    const map=new Map(data.tasks.map(t=>[t.id,t])),counts=new Map(data.tasks.map(t=>[t.id,t.done]));
    let previous=null;const daily=new Map();
    for(const b of plan.blocks){
      const t=map.get(b.taskId);
      if(!t||!validDate(b.date)||!Number.isInteger(b.start)||!Number.isInteger(b.end)||b.end-b.start!==WORK){errors.push('Invalid block.');continue;}
      const d=data.settings.days[weekday(b.date)];
      if(!d.enabled||b.start<d.start||b.end>d.end)errors.push('Outside availability.');
      if(b.date<context.today||(b.date===context.today&&b.start<context.minute)||b.date>=addDays(context.today,HORIZON))errors.push('Outside planning window.');
      if(b.date>t.due)errors.push('After deadline.');
      if(previous&&(b.date<previous.date||(b.date===previous.date&&b.start<previous.end+BREAK)))errors.push('Overlapping blocks or missing break.');
      if(b.ordinal!==counts.get(t.id)+1||b.ordinal>t.blocks)errors.push('Invalid block ordinal.');
      if(t.deps.some(id=>counts.get(id)<map.get(id).blocks))errors.push('Prerequisite not completed or scheduled earlier.');
      counts.set(t.id,counts.get(t.id)+1);
      daily.set(b.date,(daily.get(b.date)||0)+1);
      if(daily.get(b.date)>d.maxBlocks)errors.push('Daily limit exceeded.');
      previous=b;
    }
    return [...new Set(errors)];
  }
  function csv(data,plan){
    const quote=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const map=new Map(data.tasks.map(t=>[t.id,t]));
    return [['Date','Start','End','Task','Course','Block','Priority','Deadline'],...plan.blocks.map(b=>{
      const t=map.get(b.taskId);return [b.date,clock(b.start),clock(b.end),t.title,t.course,b.ordinal,t.priority,t.due];
    })].map(row=>row.map(quote).join(',')).join('\r\n');
  }
  function complete(data,id,date){
    const errors=check(data);if(errors.length||!validDate(date))return {errors:errors.length?errors:['Invalid date.']};
    const next=clone(data),t=next.tasks.find(x=>x.id===id);
    if(!t||t.done>=t.blocks)return {errors:['Task is already complete or missing.']};
    if(t.deps.some(id=>{const p=next.tasks.find(x=>x.id===id);return p.done<p.blocks;}))return {errors:['Complete prerequisite tasks first.']};
    t.done++;next.activity.push({taskId:id,date});
    return {data:next,errors:[]};
  }
  return {WORK,BREAK,HORIZON,clone,dateKey,validDate,addDays,dayDiff,weekday,minutes,clock,todayContext,sample,check,slots,makePlan,validate,csv,complete};
});
