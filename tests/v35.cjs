const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync(__dirname+'/../dist/'+file+'.js','utf8')
const app=read('app'),extract=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)))
const ctx={structuredClone,TextEncoder}
vm.runInNewContext(extract('const names=',"let dataKey=")+extract('const dataFields=', 'function reportSync')+extract('const shift=', 'let week=') .split('\n')[0]+ '\n'+extract('const mondayFirst=', 'function weekCaption')+';this.empty=stateOf(base)',ctx)
let laptop=structuredClone(ctx.empty),phone=structuredClone(ctx.empty),tablet=structuredClone(ctx.empty)
const s=(id,date)=>({id,date,hour:9,minutes:60,subject:'HTML'})
const a=s('a','2026-12-28'),b=s('b','2026-12-29'),c=s('c','2026-12-30')
laptop.sessions=[a];phone.sessions=[a,c];tablet.sessions=[a,b,c]
phone.subjects=['HTML','CSS','JS'];tablet.subjects=['HTML','CSS','Node']
const merged=ctx.combine(laptop,phone,tablet)
assert.deepEqual(Array.from(merged.sessions,x=>x.id).sort(),['a','b','c'])
assert.deepEqual(Array.from(merged.subjects),['HTML','CSS','Node','JS'])
const deleted=ctx.combine(merged,{...merged,deletedSessions:['c'],sessions:[a,b]},tablet)
assert.equal(ctx.combine(laptop,phone,deleted).sessions.length,2)
for(let d of ['2026-12-28','2026-12-30','2027-01-03'])assert.equal(ctx.weekStart(d),'2026-12-28')
assert.equal(ctx.weekStart('2027-01-04'),'2027-01-04')
ctx.D={sessions:[],timer:{goal:1,ms:59999,noticeId:'x',buckets:{'2026-12-31@23':30000,'2027-01-01@0':29999}}}
ctx.sum=a=>a.reduce((s,x)=>s+x,0);ctx.find=(k,id)=>ctx.D[k].find(x=>x.id===id)
ctx.tools9=['Timer'];ctx.progressView=null;ctx.page=0
vm.runInNewContext(extract('function liveRows','const studyRows=')+extract('function archiveCompleted','function save('),ctx)
ctx.archiveCompleted()
assert.equal(ctx.D.sessions.length,0)
ctx.D.timer.ms++;ctx.D.timer.buckets['2027-01-01@0']++
ctx.archiveCompleted();ctx.archiveCompleted()
assert.equal(ctx.D.sessions.length,2);assert.equal(ctx.liveRows().length,0)
assert.ok(ctx.D.sessions.every(x=>x.minutes===.5))
const quiz=vm.runInNewContext(read('interview')+';Interview')
for(let hi of [true,false]){
 const list=quiz.get(['HTML id and class'],hi,a=>a)
 assert.ok(list.length>=10)
 for(const q of list){assert.equal(/[ऀ-ॿ]/.test(q.q),hi);assert.equal(new Set(q.options).size,4);assert.ok(q.options.includes(q.answer))}
}
console.log('Passed: three-device record merge, explicit deletion, subject order, year-crossing week, automatic completion, bilingual HTML.')
