const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const read=file=>fs.readFileSync(__dirname+'/../dist/'+file+'.js','utf8')
const app=read('app')
const progress=vm.runInNewContext(read('progress')+';StudyProgress')
const shift=(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10)
const today='2026-12-29'
const row=(minutes,date=today,hour=10,subject='JS')=>({minutes,date,hour,subject})
const halfHour=1800000
const records=[row(5,shift(today,-2)),row(3,shift(today,-1)),row(2,shift(today,1))]
const base=progress.recorded(records,today,shift)
const active=progress.preview(base,[row(30)])
assert.equal(active.time,halfHour)
assert.equal(active.days,3)
assert.equal(active.monthly,38*60000)
assert.equal(active.streak,3)
assert.equal(active.yesterday,3*60000)
assert.deepEqual(Array.from(active.slots),[0,halfHour,0,0])
assert.equal(active.bySubject.get('JS'),halfHour)
assert.equal(progress.ratio(active.time,3600000),50)
assert.equal(progress.preview(base).time,0)
assert.equal(base.days,2)
assert.equal(base.subjects.size,0)
assert.equal(progress.label(progress.ratio(1000,3600000)),'<0.1%')
assert.equal(progress.label(progress.ratio(3599999,3600000)),'99.9%')
assert.equal(progress.ratio(1,0),0)
assert.equal(progress.ratio(3600001,3600000),100)
const mixed=progress.preview(progress.recorded([row(45)],today,shift),[row(10,today,12),row(5,today,23)])
assert.deepEqual(Array.from(mixed.slots),[0,2700000,600000,300000])
assert.equal(mixed.days,1)
assert.equal(mixed.time,3600000)
const prior=progress.preview(progress.recorded(records,'2026-12-28',shift),[row(30)])
assert.equal(prior.time,180000)
assert.equal(prior.monthly,480000)
assert.equal(prior.streak,2)
const first=progress.preview(progress.recorded([row(1,'2026-12-30')],'2027-01-01',shift),[row(1,'2026-12-31',23),row(2,'2027-01-01',0)])
assert.equal(first.streak,3)
assert.equal(first.monthly,120000)
assert.equal(first.days,1)
assert.equal(first.slots[0],120000)
for(const length of [1,4,7,30,90,97,3650]){
 const buckets=progress.bins(base.totals,shift(today,1-length),length,Math.min(length,7),shift)
 const points=progress.series(buckets,active.extra)
 assert.equal(points.at(-1).end,today)
 assert.equal(points.filter(p=>p.live).length,1)
 assert.equal(Math.round(points.reduce((a,p)=>a+p.days*p.m,0)),length===1?30:38)
 for(let i=1;i<points.length;i++)assert.equal(shift(points[i-1].end,1),points[i].start)
 const scale=progress.scale(points,60)
 assert.ok(points.every(p=>p.m<=scale))
}
assert.equal(progress.axis(progress.scale([{m:1/60}],60),.25),'1s')
assert.equal(progress.axis(60,1),'60m')
assert.equal(progress.axis(120,.5),'1h')
console.log('Live goal, partial and held drafts, historical totals, month and year boundaries, chart ranges and axes passed.')

// Run the actual app timer with a deterministic monotonic clock.
let mono=0,notifications=0
const start=+new Date(2026,11,31,23,59,58)
const timer={start,subject:'JavaScript',noticeId:'run1',ms:0,goal:5/60,buckets:{}}
const D={timer,sessions:[]}
const capture=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i);assert.ok(i>=0&&j>i);return app.slice(i,j)}
const ctx={D,tool:0,tools9:['Timer','Stopwatch'],sum:a=>a.reduce((x,y)=>x+y,0),
 performance:{now:()=>mono},ownsClock:()=>true,shareTimer(){},timerBus:true,lastCheckpoint:start,
 inbox:{scan:()=>notifications++},save(){},toast:v=>v,uid:()=>'test',
 find:(type,id)=>D[type].find(x=>x.id===id),page:0}
vm.runInNewContext(capture('const hms=','function clock12')+capture('function liveRows','function unlock')+
 capture('function focusAction','function focusCard')+
 "function finish(){switch('finishTimer'){"+capture("case 'finishTimer':","case 'olderWeeks':")+"}};this.studyRows=studyRows",ctx)
ctx.pulse()
mono=4999
ctx.pulse()
assert.equal(ctx.focusAction(timer),'pause')
assert.equal(ctx.finish(),'Complete the timer first.')
assert.equal(ctx.studyRows().length,0)
assert.equal(ctx.liveRows().length,2)
assert.equal(timer.ms,4999)
mono=9000
ctx.pulse()
ctx.pulse()
assert.equal(timer.start,0)
assert.equal(timer.ms,5000)
assert.equal(ctx.focusAction(timer),'save')
assert.equal(notifications,1)
assert.equal(ctx.studyRows().length,0)
const draft=progress.preview(progress.recorded(D.sessions,'2027-01-01',shift),ctx.liveRows())
assert.equal(draft.time,3000)
assert.equal(draft.yesterday,2000)
ctx.finish()
assert.equal(ctx.focusAction(D.timer),'start')
assert.equal(D.sessions.length,2)
assert.equal(progress.preview(progress.recorded(D.sessions,'2027-01-01',shift)).time,draft.time)
D.timer=timer
ctx.finish()
assert.equal(D.sessions.length,2)
ctx.tool=1
D.timer={noticeId:'watch1',watch:true,start,ms:0,goal:0,buckets:{}}
ctx.pulse()
mono+=999
assert.equal(ctx.finish(),'Complete the timer first.')
mono+=1
ctx.finish()
assert.equal(D.sessions.length,3)
assert.equal(D.timer,null)
assert.equal(ctx.focusAction({ms:7000,start:0,goal:25}),'resume')
console.log('Countdown, disabled early finish, rollover, exact completion, duplicate guard and stopwatch passed.')

const observe=progress.observer()
const data={tasks:[],subjects:[],notes:[],topics:[],resources:[],revision:[],projects:[],sessions:[],attempts:[],bookmarks:[]}
const readDashboard=(account='one',activeQuiz=null)=>observe(data,account,today,activeQuiz)
assert.equal(readDashboard().changed,false)
for(const key of Object.keys(data)){
 const item=key==='subjects'?'React':{id:'id',title:'Study',subject:'React'}
 data[key].push(item)
 const result=readDashboard()
 assert.equal(result.changed,true)
 assert.equal(result.last.key,key)
 if(key==='tasks'||key==='topics'){
  item.status='In Progress'
  assert.equal(readDashboard().last.action,'started')
  item.status='Completed'
  assert.equal(readDashboard().last.action,'completed')
 }
 data[key].pop()
 assert.equal(readDashboard().last,null)
}
data.timer={noticeId:'focus',run:'start',ms:0}
assert.equal(readDashboard().timeChanged,true)
data.timer.ms=999
assert.equal(readDashboard().changed,false)
assert.equal(readDashboard('one',{}).changed,true)
data.notes.push({title:'Array methods',id:'js'})
assert.equal(readDashboard().last.key,'notes')
assert.equal(readDashboard('other').last,null)
assert.equal(progress.label(progress.ratio(2,676)),'0.3%')
console.log('Dashboard additions, status changes, deletions, account isolation, live start and tiny completion ratios passed.')
