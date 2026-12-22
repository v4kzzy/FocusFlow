const assert=require('node:assert/strict');
const E=require('./engine.js');
const ctx={today:'2026-12-21',minute:0};
let passed=0,failed=0;
function test(name,fn){
  try{fn();passed++;console.log('PASS '+name);}
  catch(e){failed++;console.error('FAIL '+name+': '+e.message);}
}
function fixture(){
  return {version:1,activity:[],settings:{strategy:'balanced',days:Array.from({length:7},()=>({enabled:true,start:600,end:720,maxBlocks:4}))},
    tasks:[
      {id:'a',title:'Read',course:'Math',blocks:2,done:0,due:'2026-12-22',priority:3,deps:[]},
      {id:'b',title:'Solve',course:'Math',blocks:2,done:0,due:'2026-12-24',priority:2,deps:['a']}
    ]};
}
function validPlan(d,c=ctx,strategy=d.settings.strategy){
  const p=E.makePlan(d,c,strategy);
  assert.deepEqual(p.errors,[]);
  assert.deepEqual(E.validate(d,p,c),[]);
  assert.equal(p.blocks.length+p.unplanned.reduce((n,u)=>n+u.count,0),d.tasks.reduce((n,t)=>n+t.blocks-t.done,0));
  return p;
}
test('sample data is valid',()=>assert.deepEqual(E.check(E.sample(ctx.today)),[]));
test('sample schedule validates',()=>validPlan(E.sample(ctx.today)));
test('both strategies validate',()=>{for(const s of ['balanced','deadline'])validPlan(fixture(),ctx,s);});
test('schedule is deterministic',()=>assert.deepEqual(E.makePlan(fixture(),ctx),E.makePlan(fixture(),ctx)));
test('date validation rejects rollover',()=>{assert.equal(E.validDate('2026-02-31'),false);assert.equal(E.validDate('2028-02-29'),true);});
test('date arithmetic crosses month and year',()=>{assert.equal(E.addDays('2026-12-31',1),'2027-01-01');assert.equal(E.dayDiff('2026-12-31','2027-01-02'),2);});
test('missing project is rejected',()=>assert.ok(E.check(null).length));
test('duplicate task IDs rejected',()=>{const d=fixture();d.tasks[1].id='a';assert.ok(E.check(d).length);});
test('missing prerequisite rejected',()=>{const d=fixture();d.tasks[0].deps=['missing'];assert.ok(E.check(d).length);});
test('dependency cycle rejected',()=>{const d=fixture();d.tasks[0].deps=['b'];assert.ok(E.check(d).some(x=>x.includes('cycle')));});
test('self-dependency rejected',()=>{const d=fixture();d.tasks[0].deps=['a'];assert.ok(E.check(d).some(x=>x.includes('cycle')));});
test('invalid completion counts rejected',()=>{const d=fixture();d.tasks[0].done=3;assert.ok(E.check(d).length);});
test('invalid availability rejected',()=>{const d=fixture();d.settings.days[0].end=500;assert.ok(E.check(d).length);});
test('invalid strategy rejected',()=>{const d=fixture();d.settings.strategy='unknown';assert.ok(E.check(d).length);});
test('invalid context rejected',()=>assert.ok(E.makePlan(fixture(),{today:'bad',minute:0}).errors.length));
test('past deadlines are reported',()=>{const d=fixture();d.tasks[0].due='2026-12-20';const p=validPlan(d);assert.ok(p.unplanned.some(u=>u.taskId==='a'&&u.reason==='Deadline passed'));});
test('disabled days produce no blocks',()=>{const d=fixture();d.settings.days.forEach(x=>x.enabled=false);assert.equal(validPlan(d).blocks.length,0);});
test('daily maximum is respected',()=>{const d=fixture();d.settings.days.forEach(x=>x.maxBlocks=1);const p=validPlan(d);const counts={};for(const b of p.blocks)counts[b.date]=(counts[b.date]||0)+1;assert.ok(Object.values(counts).every(n=>n<=1));});
test('time window respects current time and breaks',()=>{const p=validPlan(fixture(),{today:ctx.today,minute:655},'deadline');for(const b of p.blocks.filter(x=>x.date===ctx.today))assert.ok(b.start>=655);for(let i=1;i<p.blocks.length;i++)if(p.blocks[i].date===p.blocks[i-1].date)assert.ok(p.blocks[i].start>=p.blocks[i-1].end+E.BREAK);});
test('short windows cannot fit a block',()=>{const d=fixture();d.settings.days.forEach(x=>x.end=x.start+24);assert.equal(validPlan(d).blocks.length,0);});
test('prerequisites finish before dependent blocks',()=>{const p=validPlan(fixture(),ctx,'deadline');const a=p.blocks.map(b=>b.taskId);assert.ok(a.lastIndexOf('a')<a.indexOf('b'));});
test('completed prerequisites unlock dependent work',()=>{const d=fixture();d.tasks[0].done=2;const p=validPlan(d);assert.ok(p.blocks.every(b=>b.taskId==='b'));});
test('balanced strategy spreads flexible work',()=>{const d=fixture();d.tasks=[{id:'x',title:'Essay',course:'Writing',blocks:4,done:0,due:'2026-12-24',priority:2,deps:[]}];const p=validPlan(d);assert.equal(new Set(p.blocks.map(b=>b.date)).size,4);});
test('deadline strategy can front-load work',()=>{const d=fixture();d.tasks=[{id:'x',title:'Essay',course:'Writing',blocks:4,done:0,due:'2026-12-24',priority:2,deps:[]}];const p=validPlan(d,ctx,'deadline');assert.equal(new Set(p.blocks.map(b=>b.date)).size,1);});
test('validator detects overlap',()=>{const d=fixture(),p=validPlan(d,ctx,'deadline');p.blocks[1].start=p.blocks[0].start;p.blocks[1].end=p.blocks[0].end;assert.ok(E.validate(d,p,ctx).some(x=>x.includes('Overlapping')));});
test('validator detects deadline violations',()=>{const d=fixture(),p=validPlan(d,ctx,'deadline');p.blocks[0].date='2026-12-30';assert.ok(E.validate(d,p,ctx).some(x=>x.includes('deadline')));});
test('validator detects missing prerequisites',()=>{const d=fixture(),p=validPlan(d,ctx,'deadline');p.blocks=p.blocks.filter(b=>b.taskId!=='a');assert.ok(E.validate(d,p,ctx).some(x=>x.includes('Prerequisite')));});
test('completion updates progress and history',()=>{const r=E.complete(fixture(),'a',ctx.today);assert.deepEqual(r.errors,[]);assert.equal(r.data.tasks[0].done,1);assert.equal(r.data.activity.length,1);assert.deepEqual(E.check(r.data),[]);});
test('completion enforces prerequisites',()=>assert.ok(E.complete(fixture(),'b',ctx.today).errors.length));
test('completion rejects finished tasks',()=>{const d=fixture();d.tasks[0].done=2;assert.ok(E.complete(d,'a',ctx.today).errors.length);});
test('activity cannot exceed completed blocks',()=>{const d=fixture();d.activity.push({taskId:'a',date:ctx.today});assert.ok(E.check(d).length);});
test('CSV escapes quotes and spreadsheet formulas',()=>{const d=fixture();d.tasks[0].title='=SUM("x")';const csv=E.csv(d,validPlan(d,ctx,'deadline'));assert.ok(csv.includes("\"'=SUM(\"\"x\"\")\""));});
test('empty workspace is valid',()=>{const d=fixture();d.tasks=[];assert.equal(validPlan(d).blocks.length,0);});
test('150 seeded randomized workspaces validate under both strategies',()=>{
  let seed=73;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let n=0;n<150;n++){
    const d=fixture();d.tasks=[];
    d.settings.days.forEach(x=>{x.enabled=rand()>.2;x.maxBlocks=1+Math.floor(rand()*5);});
    const count=1+Math.floor(rand()*12);
    for(let i=0;i<count;i++)d.tasks.push({id:'t'+i,title:'Task '+i,course:'Course',blocks:1+Math.floor(rand()*6),done:0,
      due:E.addDays(ctx.today,Math.floor(rand()*12)-1),priority:1+Math.floor(rand()*3),
      deps:i>0&&rand()<.35?['t'+Math.floor(rand()*i)]:[]});
    for(const strategy of ['balanced','deadline'])validPlan(d,ctx,strategy);
  }
});
console.log('\n'+passed+'/'+(passed+failed)+' tests passed.');
if(failed)process.exitCode=1;
