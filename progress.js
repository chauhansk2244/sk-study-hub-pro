// Calculations use integer milliseconds. Drafts are a temporary overlay on the
// recorded totals, never rows in history, exports or goal notifications.
const StudyProgress = (() => {
 const minute=60000
 const duration=row=>Number.isFinite(+row.minutes)&&+row.minutes>0?Math.round(+row.minutes*minute):0
 const slot=hour=>Math.floor(Math.max(0,Math.min(23,Number(hour)||0))/6)
 function ratio(value,target){
  if(!(target>0&&value>0))return 0
  if(value>=target)return 100
  return Math.min(99.999999,Math.max(.000001,+(value/target*100).toFixed(6)))
 }
 function label(p){
  if(!(p>0))return '0%'
  if(p<.1)return '<0.1%'
  return (p<100?Math.min(99.9,Math.round(p*10)/10):100)+'%'
 }
 function add(map,k,value){map.set(k,(map.get(k)||0)+value)}
 function recorded(rows,date,shift){
  const month=date.slice(0,7),totals=new Map(),slots=[0,0,0,0],subjects=new Map()
  let monthly=0,days=0,streak=0
  for(const row of rows){
   const ms=duration(row)
   if(!ms||typeof row.date!=='string')continue
   add(totals,row.date,ms)
   if(row.date===date){
    slots[slot(row.hour)]+=ms
    add(subjects,row.subject||'General',ms)
   }
  }
  for(const [key,ms] of totals){
   if(key<=date&&key.startsWith(month)){monthly+=ms;days++}
  }
  const prior=shift(date,-1)
  for(let d=prior;totals.has(d);d=shift(d,-1))streak++
  return {date,month,prior,totals,slots,subjects,monthly,days,streak,shift}
 }
 function preview(base,drafts=[]){
  const {date,month,totals}=base,extra=new Map(),bySubject=new Map(),slots=base.slots.slice()
  let {monthly,days,streak}=base
  for(const row of drafts){
   const ms=duration(row)
   if(!ms||typeof row.date!=='string'||row.date>date)continue
   if(row.date.startsWith(month)){
    if(!extra.has(row.date)&&!totals.has(row.date))days++
    monthly+=ms
   }
   add(extra,row.date,ms)
   if(row.date===date){
    slots[slot(row.hour)]+=ms
    add(bySubject,row.subject||'General',ms)
   }
  }
  const on=d=>(totals.get(d)||0)+(extra.get(d)||0)
  const time=on(date)
  if(!time)streak=0
  else{
   streak++
   if(extra.size>1||extra.size===1&&!extra.has(date)){
    for(let d=base.shift(date,-streak);on(d);d=base.shift(d,-1))streak++
   }
  }
  return {time,monthly,days,streak,slots,extra,bySubject,yesterday:on(base.prior),on}
 }
 // Each point holds a saved sum. At most the bins with a draft change per tick.
 function bins(totals,first,length,count,shift){
  const buckets=[]
  for(let i=0;i<count;i++){
   const l=Math.floor(i*length/count),r=Math.floor((i+1)*length/count)-1
   const start=shift(first,l),end=shift(first,r)
   let saved=0
   for(const [date,ms] of totals)if(date>=start&&date<=end)saved+=ms
   buckets.push({start,end,saved,days:r-l+1})
  }
  return buckets
 }
 function series(buckets,extra){
  return buckets.map(b=>{
   let draft=0
   for(const [date,ms] of extra)if(date>=b.start&&date<=b.end)draft+=ms
   return {...b,m:(b.saved+draft)/b.days/minute,live:draft>0}
  })
 }
 // Round the y-axis up in steps so a few seconds of work are visible, even
 // against a long daily goal. Draw the goal line only when it is in range.
 function scale(points,target){
  const peak=Math.max(0,...points.map(p=>p.m))
  if(!peak)return target||60
  if(target>=peak&&target<=peak*2)return target
  const steps=[1/15,1/5,1/3,2/3,1,2,4,8,12,20,30,45,60,90,120,180,240,360,480,720,960,1440]
  return steps.find(v=>v>=peak)||Math.ceil(peak/240)*240
 }
 function axis(max,k){
  const v=max*k
  if(max<1)return +(v*60).toFixed(2)+'s'
  if(max<120)return +v.toFixed(2)+'m'
  return +(v/60).toFixed(2)+'h'
 }
 // Compare the values used by the dashboard only when it is redrawn.
 // A timer tick does not scan records. Never retain another user's activity.
 function observer(){
  let previous,last
  const lists=['sessions','attempts','tasks','topics','projects','notes','revision','resources','bookmarks','subjects']
  return (d,scope,day,quiz)=>{
   const next={scope,day,goal:d.goal,timer:d.timer?.noticeId,run:d.timer?.run,quiz}
   if(!previous||previous.scope!==scope||previous.day!==day){previous=null;last=null}
   let change
   for(const key of lists){
    const old=previous?.[key],now=next[key]=new Map()
    for(const item of d[key]){
     const group=key==='subjects'
     const id=group?item:item.id??item.title
     const signature=group?item:JSON.stringify([item.title,item.subject,item.status,item.progress,item.minutes,item.date,item.time,item.group,item.score,item.priority,item.duration])
     now.set(id,signature)
     if(!old||change||old.get(id)===signature)continue
     const status=item.status
     const action=status==='In Progress'?'started':status==='Completed'?'completed':old.has(id)?'updated':'added'
     change={key,id,action}
    }
    if(old&&!change&&now.size<old.size)change={key,action:'removed'}
   }
   const timeChanged=!!previous&&(next.timer!==previous.timer||next.run!==previous.run||change?.key==='sessions')
   const changed=!!previous&&(timeChanged||!!change||next.goal!==previous.goal||quiz!==previous.quiz)
   if(change)last=change.action==='removed'?null:change
   previous=next
   return {last,changed,timeChanged}
  }
 }
 return {observer,ratio,label,recorded,preview,bins,series,scale,axis,slot}
})()
