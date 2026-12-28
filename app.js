;(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],dlg=$('dialog'),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;"),uid=()=>crypto.randomUUID(),day=(n=0)=>{let d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE')};let today=day();const fmt=d=>d==today?'Today':d==day(1)?'Tomorrow':d==day(-1)?'Yesterday':new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}),percent=(a,b)=>b?Math.round(a/b*100):0,sum=a=>a.reduce((x,y)=>x+y,0),hm=n=>Math.floor(Math.round(n)/60)+'h '+String(Math.round(n)%60).padStart(2,'0')+'m',done=a=>a.filter(x=>x.status=='Completed').length
const names=['Dashboard','Syllabus','Notes','Tasks','Revision','Quiz','Resources','Projects','Analytics','AI Assistant','Bookmarks','Settings','Study Timer','Calendar','Writing Pad'],glyph='House SquareChartGantt BookOpen SquareCheckBig RotateCw CircleHelp Folder Layers ChartColumnIncreasing BotMessageSquare Star Settings Timer CalendarDays PenTool'.split(' '),colors=['var(--a)','#009aff','#00e96a','#ffb000','#c276ff','#ff597f','#00c1d4','#ffc800'],subjects=['JavaScript','React','Node.js','DSA','HTML & CSS','MongoDB','General','Projects'],types=['Video','PDF','Note','Book','Code','Practice','PYQ','Link','Tool','Doc'],states=['Pending','In Progress','Completed'],base={name:'Guest',goal:0,monthly:0,theme:'Midnight',style:{},folders:[],categories:[],road:[],steps:[],topics:[],notes:[],tasks:[],revision:[],resources:[],projects:[],bookmarks:[],sessions:[],attempts:[],chats:[],subjects:[],groups:[],playlists:[],alerts:true}
let dataKey='studyhub4',pdfKey='studyhub4-files'
let D=JSON.parse(localStorage.getItem(dataKey)||'null')||structuredClone(base),page=0,filter='All',cat='',sort='',view='',chosen='',period=7,month=0,quiz,toastId,rangeEnd=today
let channel=null,syncLabel='Local workspace'
const dataFields=Object.keys(base).filter(k=>k!=='name')
const stateOf=d=>Object.fromEntries(dataFields.map(k=>[k,d[k]??base[k]]))
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function combine(old,local,remote){
 if(!remote)return local
 let out={}
 for(let k of dataFields){
 let a=old[k],b=local[k],c=remote[k]??base[k]
 if(equal(a,b)){out[k]=c;continue}
 if(equal(a,c)||!Array.isArray(b)||k==='road'||k==='steps'){out[k]=b;continue}
 let id=x=>typeof x==='string'?x:x.id,prior=new Map(a.map(x=>[id(x),x])),here=new Map(b.map(x=>[id(x),x])),there=new Map(c.map(x=>[id(x),x]))
 let result=[]
 for(let item of b){let key=id(item)
 if(!prior.has(key)||!equal(item,prior.get(key)))result.push(item)
 else if(there.has(key))result.push(there.get(key))}
 out[k]=[...c.filter(x=>!prior.has(id(x))&&!here.has(id(x))),...result]
 }
 return out
}
function reportSync(s){
 syncLabel=s
 all('.syncState').forEach(el=>el.textContent=s)
 let el=$('.profile');if(el)el.title=s
}
function queueSync(force=false){
 let c=channel;if(!c||c.key!==dataKey)return
 if(!force&&equal(c.last,stateOf(D)))return
 c.pending=true;clearTimeout(c.timeout);c.timeout=setTimeout(()=>runSync(c),force?0:240)
}
function startSync(user){
 if(channel){channel.stop?.();clearTimeout(channel.timeout)}
 channel=null;syncLabel=user?'Connecting…':'Local workspace'
 if(!user)return
 channel={key:dataKey,uid:user.uid,pending:true}
 queueSync(true)
}
async function encodeStudy(value){
 let text=JSON.stringify(value)
 if(!window.CompressionStream||!window.DecompressionStream)return text
 let stream=new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))
 return firebase.firestore.Blob.fromUint8Array(new Uint8Array(await new Response(stream).arrayBuffer()))
}
async function decodeStudy(value){
 if(!value)return null
 let text=typeof value==='string'?value:await new Response(new Blob([value.toUint8Array()]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 let d=JSON.parse(text)
 for(let k of dataFields)if(Array.isArray(base[k])&&!Array.isArray(d[k]))throw Error('Unsupported workspace')
 return stateOf(d)
}
function refreshStudy(){
 if(page===1&&!D.subjects.includes(cat))cat=D.subjects[0]||''
 if(dlg.open){dlg.addEventListener('close',()=>{if(!page&&!dlg.open)render()},{once:true});return}
 if(page!==14&&!quiz&&!$('main input:focus,main textarea:focus,main select:focus,main video,main #player'))render()
}
async function runSync(c){
 if(c!==channel||c.busy||!c.pending)return
 c.busy=true;c.pending=false;reportSync('Syncing…')
 try{
 let store=await cloud(),ref=store.collection('users').doc(c.uid)
 if(c!==channel)return
 c.ref=ref
 c.last??=await localFile('get','sync-base')||structuredClone(stateOf(base))
 if(c!==channel)return
 let before=structuredClone(stateOf(D)),prior=c.last
 let merged=await store.runTransaction(async tx=>{
 let snap=await tx.get(ref),remote=await decodeStudy(snap.data()?.studyV1)
 if(c!==channel)throw Error('Account changed')
 let result=combine(prior,before,remote)
 if(!equal(result,remote))tx.set(ref,{studyV1:await encodeStudy(result)},{merge:true})
 return result
 })
 if(c!==channel)return
 let latest=combine(before,stateOf(D),merged),changed=!equal(latest,stateOf(D))
 if(changed){
 let next={...D,...latest};localStorage.setItem(dataKey,JSON.stringify(next));D=next
 if(pad?.saved&&!pad.dirty)pad=null
 refreshStudy()
 }
 c.last=structuredClone(merged)
 await localFile('put','sync-base',merged)
 if(c!==channel)return
 c.warned=false;if(!c.stop)c.stop=ref.onSnapshot(s=>{if(channel!==c||s.metadata.hasPendingWrites||s.metadata.fromCache)return
 decodeStudy(s.data()?.studyV1).then(r=>{if(c===channel&&!equal(r,c.last))queueSync(true)}).catch(()=>{if(c===channel)reportSync('Could not read cloud records')})
 },()=>{if(c===channel){c.stop=null;reportSync('Live updates paused · Retry sync')}})
 reportSync('Records synced')
 await syncFiles(c)
 if(c!==channel)return
 let kept=new Set([...merged.notes,...merged.resources].map(x=>x.fileCloud))
 for(let x of [...prior.notes,...prior.resources])if(x.fileCloud&&!kept.has(x.fileCloud)){
 for(let i=0;i<x.fileParts&&c===channel;i++)await fileParts(c,x.fileCloud,i).delete()
 }
 }catch(e){if(c===channel){
 reportSync(e.code==='permission-denied'?'Sync blocked by Firestore permissions':e.code==='invalid-argument'?'Cloud record too large · Export a backup':'Saved locally · Sync pending')
 if(!c.warned){toast(syncLabel);c.warned=true}
 }}
 finally{c.busy=false;if(c===channel&&c.pending)queueSync(true)}
}
const chunkSize=650000
function fileParts(c,version,i){return c.ref.collection('studyFiles').doc(version+'-'+i)}
async function syncFiles(c){
 for(let item of [...D.notes,...D.resources]){
 if(c!==channel)return
 if(!item.hasPdf||item.fileCloud)continue
 let file=await localFile('get',item.id)
 if(!file){reportSync('Records synced · Missing local file');continue}
 let version=item.fileVersion||uid(),ink=item.pad?await localFile('get','ink:'+item.id):null
 let packed=new Blob([file,ink?JSON.stringify(ink):'']),count=Math.ceil(packed.size/chunkSize)
 try{
 for(let i=0;i<count;i++){
 if(c!==channel)return
 let data=await packed.slice(i*chunkSize,(i+1)*chunkSize).arrayBuffer()
 await fileParts(c,version,i).set({data:firebase.firestore.Blob.fromUint8Array(new Uint8Array(data))})
 }
 if(c!==channel)return
 if(D.notes.includes(item)||D.resources.includes(item)){
 item.fileCloud=version;item.fileParts=count;item.size=file.size
 await localFile('put','cached:'+item.id,version)
 if(c===channel)save()
 }
 }catch{if(c===channel)reportSync('Records synced · File sync pending');return}
 }
}
async function fileStore(action,id,file){
 let c=channel
 if(action!=='get'||!c)return localFile(action,id,file)
 let key=id.replace(/^ink:/,''),x=[...D.notes,...D.resources].find(t=>t.id===key)
 if(!x?.fileCloud)return localFile(action,id,file)
 if(await localFile('get','cached:'+key)===x.fileCloud)return localFile(action,id,file)
 if(!c.ref||c!==channel)throw Error('Wait for account sync, then reopen.')
 let chunks=[]
 for(let i=0;i<x.fileParts;i++){
 let doc=await fileParts(c,x.fileCloud,i).get()
 if(c!==channel||!doc.exists)throw Error('File unavailable')
 chunks.push(doc.data().data.toUint8Array())
 }
 let pack=new Blob(chunks),pdf=pack.slice(0,x.size,'application/pdf'),ink=pack.size>x.size?JSON.parse(await pack.slice(x.size).text()):null
 if(c!==channel)return
 await Promise.all([localFile('put',key,pdf),...(ink?[localFile('put','ink:'+key,ink)]:[])])
 if(c!==channel)return
 await localFile('put','cached:'+key,x.fileCloud)
 return id===key?pdf:ink
}
window.addEventListener('online',()=>queueSync(true))
window.addEventListener('storage',e=>{
 if(e.key===dataKey&&e.newValue){D=JSON.parse(e.newValue);refreshStudy();queueSync()}
})
window.addEventListener('focus',()=>{queueSync(true);if(!page&&!dlg.open)render()})


function save(){try{
 let text=JSON.stringify(D)
 if(localStorage.getItem(dataKey)!==text){localStorage.setItem(dataKey,text);queueSync();if(page===0)queueMicrotask(()=>{if(!page&&!dlg.open)render()})}
}catch{alert('Storage full. Export a backup before leaving.')}}

function toast(s){let el=$('output');el.textContent=s;el.hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>el.hidden=true,3400)}
function icon(i){return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${(icons[i]||icons.Circle).map(([k,a])=>'<'+k+' '+Object.entries(a).map(([p,v])=>p+'="'+v+'"').join(' ')+'/>').join('')}</svg>`}
const B=(label,cmd,cls='',ic='')=>`<button type="button" class="${cls}" data-do="${esc(cmd)}" aria-label="${esc(label||ic)}">${ic?icon(ic):''}${esc(label)}</button>`,plain=(i,c)=>B('',c,'plain',i),panel=(body,c='')=>`<section class="panel ${c}">${body}</section>`,title=(s,i='',right='')=>`<div class="title">${i?icon(i):''}<span class="grow">${esc(s)}</span>${right}</div>`,track=n=>`<div class="track"><div style="width:${Math.max(0,Math.min(+n,100))}%"></div></div>`,ring=(n,txt='',size=6,fill='')=>`<div class="ring" style="--size:${size}rem;--fill:conic-gradient(${fill||'var(--g), #00efde '+Math.min(n,100)+'%,var(--track) 0'})"><div><b>${n}%</b>${txt?'<small>'+txt+'</small>':''}</div></div>`,tag=(t,i=0)=>`<span class="tag" style="--c:${colors[i%8]}">${esc(t)}</span>`,tabs=(list,active,cmd='filter',big='')=>`<div class="tabs ${big}">${list.map((t,i)=>B(t,cmd+':'+i,t===active?'active':'')).join('')}</div>`,opts=(list,v)=>list.map(t=>`<option ${t==v?'selected':''}>${esc(t)}</option>`).join(''),square=(i,n=0)=>`<span class="square" style="--c:${colors[n%8]}">${icon(i)}</span>`
const metrics=(rows,progress)=>`<div class="metrics">${rows.map(([label,n,i,c],k)=>panel(square(i,c??k)+`<div><b>${esc(n)}</b>${esc(label)}</div>`,'metric')).join('')}${progress?panel(ring(progress[1],'',4.65)+`<div class="grow">${progress[0]}${track(progress[1])}</div>`,'metric wide'):''}</div>`
const dateBtn=()=>B(new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),'go:13','date pill','CalendarDays'),top=(desc,right='',name=names[page])=>`<div class="top">${icon(glyph[page])}<div class="grow"><h1>${name}</h1><p>${desc}</p></div><div class="flex">${right}</div></div>`
function modal(t,html,large=false){dlg.className=large?'large':'';dlg.innerHTML=title(t,'',plain('X','close'))+html;if(!dlg.open)dlg.showModal()}
function go(n){if(+n!==12&&focusMode){focusMode=false;document.body.classList.remove('focused');if(document.fullscreenElement)document.exitFullscreen()}dlg.close();page=+n;if(!page){period=7;rangeEnd=day()}cat=page==1?(D.subjects.includes('JavaScript')?'JavaScript':D.subjects[0]||''):'';filter=page==11?'Theme':'All';view=sort=chosen='';month=0;quiz=null;$('main').scrollTop=0;render()}
function theme(){let root=document.documentElement;root.className=D.theme=='Light'?'light':'';root.removeAttribute('style');Object.entries(D.style).forEach(([k,v])=>root.style.setProperty('--'+k,v))}
function render(){
const keep=page===1&&document.body.dataset.page==='1'&&$('main .tri')&&$('main .tri').dataset.subject===cat
const panels=()=>all('main,main .tri>*,aside')
const positions=keep&&panels().map(e=>e.scrollTop),query=keep&&$('#local')?.value
const opened=keep&&new Map(all('main details').map(e=>[e.querySelector('summary').firstChild.textContent,e.open]))
document.body.dataset.page=page;
theme();let light=D.theme=='Light',art=light?'-light':'',pending=D.tasks.filter(x=>x.status!='Completed').length
$('header').innerHTML=plain('Menu','menu').replace('plain','plain mobile')+`<button class="plain brand" data-do="go:0"><img src="art/cap${art}.webp"><div>StudyHub <span class="cyan">Pro</span> <span class="version">3.0</span><small>Learn · Plan · Track · Grow</small></div></button><div class="flex search">${icon('Search')}<input id="search" placeholder="Search syllabus, notes, tasks, resources..."><kbd>Ctrl + K</kbd></div>`+B('AI','go:9','ai end','Sparkles')+`<button class="plain" style="position:relative" data-do="alerts" aria-label="Notifications">${icon('Bell')}<span class="bubble">${D.alerts?D.tasks.filter(x=>x.date<today&&x.status!='Completed').length:0}</span></button>`+B('','mode','yellow',light?'Sun':'Moon')+`<button class="profile" data-do="profile"></button>`
paintProfile();$('.profile').title=syncLabel
$('aside').className=''
$('aside').innerHTML=[0,1,2,14,3,12,13,4,5,6,7,8,9,10,11].map(i=>B(names[i],'go:'+i,'nav '+(i==page?'active':''),glyph[i]).replace('</button>',i==3?'<span class="badge">'+pending+'</span></button>':'</button>')).join('')+`<img class="cardart" alt="StudyHub Learn Practice Grow" src="art/card${art}.webp">`
$('main').innerHTML=[dashboard,syllabus,library,library,library,quizzes,resources,projects,analytics,assistant,library,settings,timer,calendarPage,padPage][page]()
$('#search').oninput=e=>{if(e.target.value)searchAll(e.target.value)}
if(page==2)showPdf().catch(()=>toast('Unable to open this PDF in the current browser.'))
if(page===1&&$('main .tri')){
 $('main .tri').dataset.subject=cat
 if(keep){
 if(query&&$('#local')){$('#local').value=query;$('#local').dispatchEvent(new Event('input',{bubbles:true}))}
 for(let el of all('main details')){let key=el.querySelector('summary').firstChild.textContent;if(opened.has(key)&&filter==='All')el.open=opened.get(key)}
 panels().forEach((e,i)=>e.scrollTop=positions[i]||0)
 }
}
if(page===14)mountPad()
tick()
}
function totals(){let a=D.sessions.filter(s=>s.date==today),m=D.sessions.filter(s=>s.date.startsWith(today.slice(0,7))),minutes=sum(a.map(x=>+x.minutes)),streak=0;while(D.sessions.some(x=>x.date==day(-streak)))streak++;return {minutes,goal:D.goal?percent(minutes,D.goal*60):0,streak,monthly:sum(m.map(x=>+x.minutes)),days:new Set(m.map(x=>x.date)).size}}
function chart(line=false){
if(!D.sessions.some(x=>line?x.date===today:x.date>=shift(rangeEnd,1-period)&&x.date<=rangeEnd))return '<div class="chartEmpty">'+B(line?'Start study timer':'Log study time',line?'go:12':'new:sessions','pill','Timer')+'</div>'
let count=line?8:Math.min(period,$('main').clientWidth<560&&period>7?5:10),step=Math.ceil(period/count);if(!line)count=Math.ceil(period/step);let arr=Array.from({length:count},(_,i)=>{
let end=new Date(rangeEnd+'T12:00');end.setDate(end.getDate()-(count-1-i)*step);let start=new Date(end);start.setDate(start.getDate()-Math.min(step,period-(count-1-i)*step)+1)
let list=D.sessions.filter(s=>line?s.date==today&&Math.max(0,Math.min(7,Math.floor((+s.hour||0)/3)))==i:s.date>=start.toLocaleDateString('sv-SE')&&s.date<=end.toLocaleDateString('sv-SE'))
return [line?['00h','03h','06h','09h','12h','15h','18h','21h'][i]:period==7?end.toLocaleDateString('en',{weekday:'short'}):end.toLocaleDateString('en-GB',{day:'numeric',month:'short'}),sum(list.map(x=>+x.minutes))/60]})
let max=Math.max(...arr.map(x=>x[1])),scale=([4,12,20,40,60,120,180].find(m=>m>=max*60)||Math.ceil(max/4)*240)/60,w=line?550:670,h=line?80:107,dx=(w-45)/count,Y=n=>h+20-h*n/scale,points=arr.map(([,v],i)=>[39+(i+.5)*dx,Y(v)]),path=points.map(([x,y],i)=>i?`C${x-dx/2} ${points[i-1][1]} ${x-dx/2} ${y} ${x} ${y}`:`M${x} ${y}`).join(' ')
return `<svg class="chart" viewBox="0 0 ${w} ${h+42}" preserveAspectRatio="none" fill="currentColor" font-size="${count>7?12:15}" text-anchor="middle"><defs>${['#00fce6','#c8ff12','#00ed91'].map((c,i)=>`<linearGradient id="g${i}${line}" x2="0%" y2="100%"><stop stop-color="${c}"/><stop offset="100%" stop-color="${i?'#00fee2':'#0076be'}" stop-opacity="${i==2?.04:1}"/></linearGradient>`).join('')}</defs>${Array.from({length:5},(_,i)=>`<path d="M36 ${Y(scale*i/4)}H${w}" stroke="currentColor" opacity="${i?.16:.8}"/><text x="17" y="${Y(scale*i/4)+5}">${scale<=1?Math.round(scale*i*15)+'m':+(scale*i/4).toFixed(2)+'h'}</text>`).join('')}<path d="M36 20V${h+20}" stroke="currentColor"/>${line?`<path d="${path}V${h+20}H${points[0][0]}Z" fill="url(#g2true)" opacity=".55"/><path d="${path}" stroke="var(--g)" fill="none" stroke-width="3"/>`:''}${arr.map(([label,v],i)=>{let [x,y]=points[i];return `<g><title>${label} · ${hm(v*60)}</title>${line?`<circle cx="${x}" cy="${y}" r="4" stroke="var(--g)" stroke-width="3" fill="white"/>`:`<rect x="${x-dx*.38}" y="${y}" width="${dx*.76}" height="${h+20-y}" fill="url(#g${v==max?1:0}false)" rx="8"/><text x="${x}" y="${y-5}" font-weight="bold" font-size="${count>7?13:18}">${v===0?'0':v<1?Math.round(v*60)+'m':+(v.toFixed(2))+'h'}</text>`}<text x="${x}" y="${h+38}">${label}</text></g>`}).join('')}</svg>`}
function subjectChart(){let rows=D.subjects.map(s=>{let a=D.topics.filter(x=>x.subject==s);return [s,percent(done(a),a.length)]}).sort((a,b)=>b[1]-a[1]),n=percent(done(D.topics),D.topics.length)
if(!rows.length)return '<div class="flex blankChart">'+ring(0,'Overall',8.5)+'<div class="col"><p>No subjects yet</p>'+B('Add subject','groupAdd:subjects','pill cyan','Plus')+'</div></div>';return `<div class="flex" style="justify-content:space-evenly">${ring(n,'Overall',9.05)}<div class="legend">${rows.map(([t,v],i)=>`<div class="flex"><span class="dot" style="background:${colors[[1,0,2,7,5,4,3,6][i%8]]}"></span>${esc(t)}<b class="end">${v}%</b></div>`).join('')}</div></div>`}
const periods=['7 Days','30 Days','3 Months','Custom'],rangeTabs=()=>tabs(periods,periods[[7,30,90].indexOf(period)]||'Custom','period')
function dashboard(){
let {minutes,goal,monthly,streak,days}=totals(),cnt=done(D.tasks),delta=minutes-sum(D.sessions.filter(x=>x.date==day(-1)).map(x=>+x.minutes)),road=D.steps.length?Math.round(sum(D.steps.map(Number))/D.steps.length):percent(done(D.topics),D.topics.length),up=D.tasks.filter(x=>x.status!='Completed'&&x.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,2),h=new Date().getHours()
return `<div class="top welcome"><div class="grow"><h1>Good ${h<12?'Morning':h<17?'Afternoon':'Evening'}, <i>${esc(D.name)}</i> 👋</h1><p>Consistency builds mastery. Keep going!</p></div><div class="flex welcomeTools"><button class="weather" data-do="weather" aria-label="Local weather">${weatherInner()}</button>${dateBtn()}</div></div><div class="grid home"><div class="grid kpis">${panel(ring(goal,'Daily Goal',7)+`<div class="grow">${title('Study Goal','',plain('Target','goals'))}<strong>${hm(minutes)}</strong>${D.goal?' / '+D.goal+'h':B('Set goal','goals','plain small cyan')}${track(goal)}</div>`)}${[['Timer','Study Time',hm(minutes),(delta>=0?'+':'−')+hm(Math.abs(delta))+' vs yesterday',12],['SquareCheckBig','Tasks',cnt+' / '+D.tasks.length,percent(cnt,D.tasks.length)+'% completed',3],['Layers','Syllabus',percent(done(D.topics),D.topics.length)+'%',done(D.topics)+' of '+D.topics.length+' topics',1],['Flame','Streak',streak+' Days','Keep it up! 🔥',8]].map(([i,t,n,s,g],k)=>panel(`<div class="flex">${square(i,[0,2,1,3][k])}${t}</div><strong>${n}</strong><div class="${k<2?'green':''}">${s}</div>${k===1?track(percent(cnt,D.tasks.length)):k===2?track(percent(done(D.topics),D.topics.length)):''}`).replace('<section','<section style="cursor:pointer" data-do="go:'+g+'"')).join('')}</div>
<div class="grid overview">${panel(title('Study Overview','ChartNoAxesCombined',rangeTabs())+chart())}${panel(title('Subject Wise Progress','Layers',plain('ChartLine','go:1'))+subjectChart())}</div>
<div class="grid mid">${panel(title('Study Time Analytics','ChartColumnIncreasing',tag(hm(minutes),2))+chart(true))}${panel(title('Goal & Roadmap Progress','Target',B(D.road.length?'View Roadmap →':'Create roadmap →','road','pill green'))+`<div class="flex road" style="gap:1.55rem">${ring(road,'Roadmap',6.7)}<div class="grow"><b>${D.road.length?'My learning roadmap':D.topics.length?'Syllabus roadmap':'Add your first learning milestone'}</b><br><small>${D.steps.length?D.steps.filter(n=>n==100).length+" / "+D.steps.length+" stages":done(D.topics)+" / "+D.topics.length+" topics"} completed</small>${track(road)}<div class="flex wrap between" style="margin-top:.65rem">${D.road.map((s,i)=>B(s+(D.steps[i]==100?' ✓':' ○'),'road','pill small '+(D.steps[i]==100?'green':''))).join('')}</div></div></div>`)}</div>
<div class="grid low">${panel(title('Study Actions','Zap')+'<div class="actions">'+['Add Task','Add Note','Start Revision','Take Quiz','New Project'].map((s,i)=>B(s,['new:tasks','new:notes','go:4','go:5','new:projects'][i],'',['SquareCheckBig','NotebookPen','Timer','CircleHelp','Upload'][i])).join('')+'</div>')}
${panel(title('Upcoming','CalendarDays',B('View All →','go:3','plain'))+(!up.length?B('Plan a task','new:tasks','emptyLink','Plus'):'')+up.map(x=>`<button class="plain compact" data-do="edit:tasks:${x.id}"><div class="short">${fmt(x.date)}</div><div class="grow ellipsis"><b>${esc(x.title)}</b><small>${x.time} · ${hm(x.duration)}</small></div>${icon('Circle')}</button>`).join(''))}
${panel(title('Recent Notes','FileText',B('View All →','go:2','plain'))+(!D.notes.length?B('Create your first note','new:notes','emptyLink','Plus'):'')+D.notes.slice(0,3).map((x,i)=>`<button class="plain compact" data-do="show:notes:${x.id}"><span class="short" style="background:${colors[[7,1,2][i]]};color:#061526">${esc(x.subject.slice(0,3))}</span><div class="grow ellipsis"><b>${esc(x.title)}</b><small>Updated ${fmt(x.date)}</small></div>${icon('ChevronRight')}</button>`).join(''))}</div>
${panel(`<div class="flex between wrap">${[['Target','Your Progress This Month',D.monthly?percent(monthly,D.monthly*60)+'% of your monthly goal':B('Set monthly goal','goals','plain cyan')],['ChartColumnIncreasing',hm(monthly),'Total Study'],['Target',D.monthly+'h','Goal'],['Trophy',percent(monthly,D.monthly*60)+'%','Completion'],['TrendingUp',hm(Math.round(monthly/new Date().getDate())),'Avg. per Day'],['CalendarDays',percent(days,new Date().getDate())+'%','Consistency']].map(([i,n,s],k)=>`<div class="flex">${icon(i)}<div>${k?s+'<b>'+n+'</b>':'<b>'+n+'</b>'+s}</div></div>`).join('')}${B('View Detailed Analytics →','go:8','pill')}</div>`,'footer')}<div class="savedCounts">${[['Notes',2],['Resources',6],['Projects',7],['Revision',4],['Bookmarks',10],['Quizzes',5]].map(([label,i])=>B(label+' · '+(i===5?D.attempts:D[keys[i]]).length,'go:'+i,'',glyph[i])).join('')}</div></div>`}
let filters=[],groupList=[],menuList=[],db
const keys=['','topics','notes','tasks','revision','','resources','projects','','','bookmarks'],labels={topics:'Topic',notes:'Note',tasks:'Task',revision:'Revision',resources:'Resource',projects:'Project',bookmarks:'Bookmark',sessions:'Study Session'},arr=k=>D[k],find=(k,id)=>arr(k).find(x=>x.id==id),add=(k,l='Add '+labels[k])=>B(l,'new:'+k,'primary','Plus'),none='<div class="empty">No items here yet.</div>',more=(k,x)=>trash(k,x)+plain('EllipsisVertical','edit:'+k+':'+x.id),star=(k,x)=>B(x.fav?'★':'☆','fav:'+k+':'+x.id,'plain '+(x.fav?'yellow':'')),check=(k,x)=>B('','check:'+k+':'+x.id,'plain '+(x.status=='Completed'?'green':''),x.status=='Completed'?'SquareCheckBig':'Square'),latest=a=>a.slice().sort((a,b)=>b.date.localeCompare(a.date))
function field(n,t,v='',type='text',extra=''){return `<label>${esc(t)}${Array.isArray(type)?`<select name="${n}">${opts(type,v)}</select>`:type=='area'?`<textarea name="${n}" ${extra}>${esc(v)}</textarea>`:`<input name="${n}" type="${type}" value="${esc(v)}" ${extra}>`}</label>`}
function form(t,html,fn,action='Save',extra=''){modal(t,`<form id="editor" class="col">${html}<div class="flex">${extra}<button class="primary end">${esc(action)}</button></div></form>`);$('#editor').onsubmit=async e=>{e.preventDefault();let data=Object.fromEntries(new FormData(e.target));try{if(await fn(data)===false)return;dlg.close();save();render()}catch(err){alert(err.message)}}}
function addGroup(key){form('Add '+({subjects:'Subject',categories:'Category',playlists:'Playlist',folders:'Folder',groups:'Task Group'}[key]),field('title','Name','','text','required maxlength="60"'),({title})=>{title=title.trim();if(!title||D[key].includes(title))throw Error('Enter a new name.');D[key].push(title);if(key=='subjects'){if(page!=1)go(1);cat=title;filter='All'};if(key=='folders'&&!D.subjects.includes(title)&&page==4)D.subjects.push(title)})}
const groupsFor=k=>k=='topics'?D.subjects:k=='bookmarks'?D.categories:[...new Set([...D.folders,...D.subjects,...D[k].map(x=>x.subject).filter(Boolean),...(k=='tasks'?D.groups:[])])]
async function localFile(action,id,file){if(!db)db=await new Promise((ok,no)=>{let r=indexedDB.open(pdfKey,1);r.onupgradeneeded=()=>r.result.createObjectStore('pdf');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
return new Promise((ok,no)=>{let s=db.transaction('pdf','readwrite').objectStore('pdf'),r=action=='put'?s.put(file,id):s[action](id);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
let pdfSrc
async function showPdf(){if(pdfSrc&&!dlg.open)URL.revokeObjectURL(pdfSrc);let el=$('dialog[open] #pdf')||$('main #pdf');if(el){let blob=await fileStore('get',el.dataset.id);if(blob){let url=URL.createObjectURL(blob);el.src=url;if(dlg.open)dlg.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});else pdfSrc=url;}else el.replaceWith('PDF unavailable in this browser. Reattach the original file.')}}
function editor(k,id,init={}){
let scope=dataKey,old=find(k,id),x=old||init,sub=k=='sessions'?[...new Set([x.subject,...groupsFor(k),'General'].filter(Boolean))]:groupsFor(k),s=x.subject||cat||sub[0],f=field('title','Title',x.title,'text','required maxlength="160"')+field('subject',k=='notes'?'Folder':k=='bookmarks'?'Category':'Subject',s,sub.length?sub:['General'])
if(k=='topics'&&!D.subjects.length)return addGroup('subjects');if(k=='topics')f+=field('priority','Priority',x.priority||'Medium',['High','Medium','Low'])+field('group','Chapter',x.group||'General','text','required')
if(['tasks','topics','revision'].includes(k))f+=field('status','Status',x.status,states)
if(['tasks','revision','sessions'].includes(k))f+=field('date',k=='sessions'?'Study date':'Due date',x.date||today,'date','required'+(k=='sessions'?' max="'+today+'"':''))
if(k=='tasks')f+=field('priority','Priority',x.priority||'Medium',['High','Medium','Low'])+field('time','Start time',x.time||'09:00','time','required')+field('duration','Duration in minutes',x.duration||60,'number','min="1" max="1440" required')+field('tag','Tag',x.tag||'Practice')
if(k=='sessions')f+=field('minutes','Study minutes',x.minutes||25,'number','min="1" max="1440" required'+(x.fromTimer?' readonly':''))+field('hour','Start hour (0–23)',x.hour??new Date().getHours(),'number','min="0" max="23" required')
if(k=='projects')f+=field('progress','Progress (%)',x.progress||0,'number','required min="0" max="100"')+field('kind','Type',x.kind,projectFilters.slice(1))+field('level','Level',x.level,['Beginner','Intermediate','Advanced'])
if(k=='resources'||k=='bookmarks')f+=field('type','Type',x.type||(k=='resources'?'Video':'Link'),types)
if(k=='resources')f+=field('playlist','Playlist',x.playlist,['',...D.playlists])
if(['projects','resources','bookmarks'].includes(k))f+=field('url','URL',x.url,'url','pattern="https?://.+"')+field('tags','Tags separated by commas',x.tags)
if(k=='resources')f+='<div id="pdfUpload">'+field('pdf','Upload PDF (or use the URL above)','','file','accept="application/pdf,.pdf"')+'</div>';if(k=='notes'&&!x.pad)f+=field('pdf','Attach PDF','','file','accept="application/pdf"')
if(k!='sessions')f+=field('body',k=='topics'?'Explanation for quiz and revision':k=='notes'?'Note':'Description',x.body,'area')
form((old?'Edit ':'Add ')+labels[k],f,async data=>{
if(!data.title.trim())throw Error('Enter a title.');if(k=='topics'&&!data.group.trim())throw Error('Enter a chapter name.')
let entry={id:uid(),date:today,hour:new Date().getHours(),...x,...data}
if(k==='sessions'){
 entry.hour=Number(data.hour)
 if(init.fromTimer&&(!D.timer||D.timer.goal!==Number(data.minutes)||elapsed()<D.timer.goal*60000))throw Error('Complete the timer first.')
 delete entry.fromTimer
}
if(k==='resources'){
if(data.type!=='PDF'){delete data.pdf;delete entry.hasPdf;delete entry.size}
if(data.type==='PDF'&&!data.pdf?.size&&!data.url&&!entry.hasPdf)throw Error('Upload a PDF or enter its URL.')
if(data.type==='Video'&&!data.url)throw Error('Enter a video URL.')
}
if(data.pdf?.size){if(await data.pdf.slice(0,5).text()!=='%PDF-')throw Error('Choose a PDF');await fileStore('put',entry.id,data.pdf);entry.fileVersion=uid();delete entry.fileCloud;delete entry.fileParts;entry.hasPdf=true;entry.size=data.pdf.size}
if(scope!==dataKey)return false;delete entry.pdf
if(k=='resources')D.saved=false;if(k=='notes')entry.date=today
if(k=='tasks'||k=='sessions')entry[k=='tasks'?'duration':'minutes']=Number(data.duration||data.minutes)
if(['tasks','projects','revision'].includes(k)&&old&&!old.history&&old.date<today)entry.history=[{date:old.date,value:k==='projects'?+old.progress:old.status==='Completed'?100:0,legacy:true}];logChange(k,entry);if(old&&k=='topics'){Object.assign(old,entry);cat=entry.subject;return}if(old)D[k].splice(D[k].indexOf(old),1)
D[k].unshift(entry);chosen=page==13?entry.date:entry.id;filter='All';cat=k=='topics'?entry.subject:'';if(k=='sessions'&&!old&&init.fromTimer){D.timer=null}
},old?'Save Changes':'Add '+labels[k],old?B('Delete','delete:'+k+':'+id,'danger','Trash2'):'')
if(k==='resources'){let select=$('#editor [name=type]');select.onchange=()=>{$('#pdfUpload').hidden=select.value!=='PDF';if($('#pdfUpload').hidden)$('#pdfUpload input').value=''};select.onchange()}
}
const groupButtons=(a,k,allName)=>{groupList=['',...a];return groupList.map((s,i)=>`<button class="item ${cat==s?'selected':''}" data-do="group:${i}"><span style="color:${colors[i%8]}">${icon(k=='notes'?'FolderOpen':i?'Layers':'Folder')}</span><span class="grow ellipsis">${esc(s||allName)}</span><b class="short small">${D[k].filter(x=>!s||x.subject==s).length}</b></button>`).join('')}
function toolrow(a,label='Search...',mode=true){filters=a;return `<div class="tools"><input type="search" id="local" placeholder="${label}">${tabs(a,filter)}${mode?plain(view=='grid'?'List':'LayoutGrid','layout'):''}</div>`}
function roadmapImport(){
let scope=dataKey,job=0,reading=false,warnings=''
modal('Import Roadmap PDF',`<div id="roadImport" class="col">
<label class="roadFile">Choose a text-based roadmap PDF<input type="file" id="roadFile" accept=".pdf,application/pdf"></label>
<small>Read locally in this browser. Review subjects and chapters before adding them. Existing progress stays intact.</small>
<div id="roadStatus" role="status">Choose a PDF or paste the roadmap text below.</div>
<details id="roadRaw"><summary>Paste or correct extracted text</summary><textarea id="roadText" placeholder="HTML&#10;Headings&#10;Forms&#10;&#10;CSS&#10;Flexbox&#10;Grid"></textarea><button type="button" id="regroup">Group by subject</button></details>
<div id="roadBlocks" class="col"></div><div class="flex wrap roadFoot"><button type="button" id="roadAdd">+ Subject / chapter</button><small id="roadCount" class="grow"></small><button type="button" class="primary" id="roadSave" disabled>Add to Syllabus</button></div></div>`,true)
let root=$('#roadImport'),list=$('#roadBlocks'),status=$('#roadStatus'),input=$('#roadFile'),source=$('#roadText'),submit=$('#roadSave')
const active=n=>scope===dataKey&&root.isConnected&&dlg.open&&n===job
const collect=()=>[...list.children].map(el=>({subject:el.querySelector('.rs').value,group:el.querySelector('.rg').value,topics:el.querySelector('textarea').value.split('\n').map(x=>x.trim()).filter(Boolean)}))
function update(){
 let blocks=collect(),{rows,skipped}=Roadmap.prepare(blocks,D.subjects,D.topics),invalid=blocks.some(b=>b.topics.length&&!b.subject.trim())
 $('#roadCount').textContent=invalid?'Enter a subject for each group.':rows.length+' new topics · '+new Set(rows.map(x=>x.subject)).size+' subjects · '+skipped+' duplicates skipped'
 submit.disabled=reading||!rows.length||invalid
}
function block(b={subject:'',group:'General',topics:[]}){
 let el=document.createElement('section');el.className='panel roadBlock'
 el.innerHTML=`<div class="flex"><label>Subject<input class="rs" placeholder="Subject" value="${esc(b.subject)}"></label><label>Chapter<input class="rg" placeholder="General" value="${esc(b.group)}"></label><button type="button" class="plain red" aria-label="Remove group">${icon('Trash2')}</button></div><label>Topics · one per line<textarea rows="${Math.max(2,Math.min(8,b.topics.length))}">${esc(b.topics.join('\n'))}</textarea></label>`
 el.querySelector('button').onclick=()=>{el.remove();update()};list.append(el);return el
}
function preview(lines){
 let blocks=Roadmap.parse(lines)
 list.replaceChildren();blocks.forEach(block)
 status.textContent=warnings+(blocks.length?'Check the groups below. Rename subjects, move lines or remove unwanted groups.':'No topics detected. Paste text below or add a group manually.')
 $('#roadRaw').open=!blocks.length;update()
}
list.oninput=update
$('#roadAdd').onclick=()=>{let el=block();el.querySelector('input').focus();update()}
$('#regroup').onclick=()=>{if(!reading){warnings='';preview(source.value.split('\n'))}}
async function read(file){
 if(!file)return
 let n=++job,task;reading=true;$('#roadAdd').disabled=true;$('#regroup').disabled=true;status.textContent='Reading PDF…';warnings='';source.value='';list.replaceChildren();update()
 try{
 if(file.size>40*1024*1024)throw Error('Please choose a PDF under 40 MB.')
 const pdf=await import('./pdfjs/pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs',document.baseURI).href
 task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false})
 let doc=await task.promise,lines=[],empty=[]
 if(doc.numPages>250)throw Error('Split this roadmap into PDFs of 250 pages or fewer.')
 for(let i=1;i<=doc.numPages;i++){
 if(!active(n))return
 status.textContent='Reading page '+i+' of '+doc.numPages+'…'
 let p=await doc.getPage(i),text=await p.getTextContent(),part=Roadmap.layout(text.items)
 if(!part.length)empty.push(i)
 lines.push(...part.map((l,j)=>({...l,edge:j===0||j===part.length-1,page:i})));p.cleanup()
 }
 if(!active(n))return
 if(empty.length)warnings='No selectable text on page(s) '+empty.join(', ')+'. For scans, paste OCR text below. '
 source.value=lines.map(l=>l.text).join('\n')
 preview(lines)
 }catch(e){if(active(n)){status.textContent=e.name==='PasswordException'?'Choose an unlocked PDF.':e.message?.startsWith('Please choose')||e.message?.startsWith('Split this')?e.message:'Could not read this PDF. Try another file or paste the text below.';$('#roadRaw').open=true}}
 finally{if(active(n)){reading=false;$('#roadAdd').disabled=false;$('#regroup').disabled=false;update();input.value=''}if(task)await task.destroy().catch(()=>{})}
}
input.onchange=()=>read(input.files[0])
submit.onclick=()=>{
 if(!active(job)||reading)return
 let {rows,skipped}=Roadmap.prepare(collect(),D.subjects,D.topics)
 if(!rows.length)return update()
 let next={...D,subjects:[...new Set([...D.subjects,...rows.map(x=>x.subject)])],topics:[...D.topics,...rows.map(x=>({...x,id:uid(),status:'Pending',priority:'Medium',date:day(),body:''}))]}
 try{localStorage.setItem(scope,JSON.stringify(next))}catch{status.textContent='Storage is full. Nothing was added.';return}
 D=next;queueSync();cat=rows[0].subject;filter='All';dlg.close();render();$('main').scrollTop=0;toast(rows.length+' topics added · '+skipped+' duplicates skipped')
}
}


function syllabus(){
let roadmap=B('Import Roadmap PDF','roadmapPDF','','Upload')
if(!D.subjects.length)return top('Manage subjects, topics and track your syllabus progress',roadmap+B('Add Subject','groupAdd:subjects','primary','Plus'))+metrics([['Total Subjects',0,'Layers'],['Total Topics',0,'SquareCheckBig'],['Completed',0,'CircleCheck'],['In Progress',0,'Clock'],['Pending',0,'Circle']],['Overall Syllabus Progress',0])+panel('<div class="empty col"><h2>No subjects yet</h2><p>Add a subject, then create your first chapter and topics.</p><div class="flex wrap" style="justify-content:center">'+B('Add first subject','groupAdd:subjects','primary','Plus')+B('Import JSON','import:topics')+'</div></div>');let a=D.topics,l=a.filter(x=>x.subject==cat),n=percent(done(l),l.length),chapters=[...new Set(l.map(x=>x.group))],p=percent(done(a),a.length)
groupList=D.subjects
return top('Manage subjects, topics and track your syllabus progress',roadmap+B('Add Subject','groupAdd:subjects','primary','Plus')+plain('EllipsisVertical','backup'))+metrics([['Total Subjects',D.subjects.length,'Layers'],['Total Topics',a.length,'SquareCheckBig',2],['Completed',done(a),'CircleCheck',2],['In Progress',a.filter(x=>x.status==states[1]).length,'Clock'],['Pending',a.filter(x=>x.status==states[0]).length,'Circle',0]],['Overall Syllabus Progress',p])+`<div class="tri">${panel(title('Subjects ('+D.subjects.length+')','',plain('ListFilter','sortSubjects'))+D.subjects.map((s,i)=>{let r=a.filter(x=>x.subject==s),v=percent(done(r),r.length);return `<button class="item ${s==cat?'selected':''}" data-do="group:${i}"><b class="square" style="font-size:1rem;color:${colors[(i+3)%8]}">${esc(s=='JavaScript'?'JS':s.slice(0,2))}</b><div class="grow"><b>${esc(s)}</b><div class="flex between"><small>${r.length} Topics</small>${v}%</div>${track(v)}</div></button>`}).join(''))}
${panel(title(cat+' – Syllabus','BookOpen',tag('Progress: '+n+'%',2)+add('topics')+plain('Trash2','dropSubject'))+`<p class="small">Total: ${l.length} Topics　 |　 Completed: ${done(l)}　 |　 Pending: ${l.filter(x=>x.status==states[0]).length}</p><hr>`+toolrow(['All','Completed','In Progress','Pending'],'Search topics...',false)+chapters.map((g,i)=>{let t=l.filter(x=>x.group==g&&(filter=='All'||filter==x.status));return !t.length?'':`<details ${!i||filter!='All'?'open':''}><summary>${i+1}. ${esc(g)} <span style="float:right">${done(t)} / ${t.length} ✓</span></summary><div class="topicRows">${t.map(x=>`<div class="flex searchable">${check('topics',x)}<button class="plain small" data-do="edit:topics:${x.id}">${esc(x.title)}</button>${tag(x.priority||"Medium",x.priority==="High"?5:x.priority==="Low"?2:7)}${trash("topics",x)}</div>`).join('')}</div></details>`}).join(''))}
<div class="col">${panel(title(cat+' Progress','ChartPie')+`<div class="flex between">${ring(n,'Completed',9)}<div class="col">${states.map((s,i)=>tag(s+'  '+l.filter(x=>x.status==s).length,i)).join('')}<b>Total Topics　${l.length}</b></div></div>`)}${panel(title('Quick Actions','Zap')+'<div class="pair">'+B('Edit Subject','renameSubject','','Pencil')+B('Import JSON','import:topics','','Upload')+B('Export PDF','print','','Download')+'</div>') }${panel(title('Upcoming Targets','Target')+D.tasks.filter(x=>x.status!='Completed').slice(0,5).map(x=>`<div class="flex rowline">${check('tasks',x)}<span class="grow">${esc(x.title)}</span>${tag(fmt(x.date),2)}</div>`).join(''))}</div></div>`}
const descriptions={notes:'Create, manage and organize your study notes, PDFs and important materials.',tasks:'Plan, organize and track your study tasks, practice, revision and daily goals.',revision:'Revise, retain and strengthen your concepts with a smart revision system.',bookmarks:'Save and organize your important links, notes, videos, PDFs and resources in one place.'}
function library(){
let k=keys[page],a=D[k],t=k=='tasks',r=k=='revision',m=k=='notes',b=k=='bookmarks',name=names[page],q=a.filter(x=>x.date==today),late=a.filter(x=>x.date<today&&x.status!='Completed'),n=percent(done(a),a.length),groups=groupsFor(k),fav=a.filter(x=>x.fav).length,pc=a.filter(x=>x.hasPdf).length
let tabsList=t?['All','Today','Pending','Completed']:r?['All','Due Today','Overdue','Completed']:m?['All','PDF','Notes','Favorites']:['All','Link','Video','PDF','Note','Code','Favorites']
let rows=a.filter(x=>(!cat||x.subject==cat)&&(filter=='All'||filter==x.status||filter==x.type||filter=='Favorites'&&x.fav||filter=='PDF'&&x.hasPdf||filter=='Notes'&&!x.hasPdf||filter=='Today'&&q.includes(x)||filter=='Due Today'&&q.includes(x)&&x.status!='Completed'||filter=='Upcoming'&&x.date>today||filter=='Overdue'&&late.includes(x)))
if(sort=='Title')rows.sort((a,b)=>a.title.localeCompare(b.title));if(sort=='Due Date')rows.sort((a,b)=>a.date.localeCompare(b.date));if(sort=='Priority')rows.sort((a,b)=>['High','Medium','Low'].indexOf(a.priority)-['High','Medium','Low'].indexOf(b.priority))
let active=rows.find(x=>x.id==chosen)||rows[0]
let stats=t?[['Completed',done(a),'CircleCheck',2],['In Progress',a.filter(x=>x.status==states[1]).length,'FileText'],['Pending',a.filter(x=>x.status==states[0]).length,'Clock',5],['Total Tasks',a.length,'CalendarDays',0],['Completion',n+'%','Target']]:r?[['Revised',done(a),'CircleCheck',2],['To Revise',a.length-done(a),'BookOpen'],['Due Today',q.length-done(q),'RotateCw',5],['Overdue',late.length,'CalendarDays',0],['Revision Rate',n+'%','Target']]:m?[['Folders',D.folders.length,'FolderOpen',2],['Total Notes',a.length,'FileText'],['PDF Notes',pc,'File',5],['Text Notes',a.length-pc,'PenSquare',0],['Favorites',fav,'Star',7]]:[['Total Bookmarks',a.length,'Bookmark'],...['Link','Video','PDF','Note','Code'].map((s,i)=>[s+'s',a.filter(x=>x.type==s).length,['Link','Youtube','File','FileText','Code'][i],i]),['Favorites',fav,'Star',7]]
let left=title(t?'Task Groups':r?'Subjects':m?'My Folders':'My Categories','',plain('Plus','groupAdd:'+(b?'categories':t?'groups':'folders')))+(t?['Today','Upcoming','Overdue','Completed'].map(s=>B(s,'taskGroup:'+s,'item '+(filter==s?'selected':''),'CalendarDays')).join('')+'<hr><h3>Subjects</h3>':'')+groupButtons(groups,k,'All '+name)
let mid=title((cat||'All '+name)+' ('+rows.length+')',glyph[page],(m?add('notes'):'')+(t?plain('CalendarDays','go:13'):'')+`<select style="width:auto;font-size:.84rem" id="sorter">${opts(['Recent','Title',...t?['Priority','Due Date']:r?['Due Date']:[]],sort)}</select>`)+toolrow(tabsList,'Search '+k+'...')+`<div class="list ${view=='grid'?'pair':''}">${rows.map(x=>`<div class="record flex searchable">${t||r?check(k,x):square(m?'FileText':x.type=='Video'?'Youtube':'Link',x.hasPdf?5:1)}<button class="plain grow" style="text-align:left;display:block" data-do="${m?'select':'edit'}:${k}:${x.id}"><h3>${esc(x.title)}</h3>${tag(x.subject)} ${x.tag?tag(x.tag,4):''} <small>　${fmt(x.date)} ${t?' · '+hm(x.duration):''}</small></button>${b&&x.url?plain('ExternalLink','open:'+k+':'+x.id):''}${t?tag(x.priority,x.priority=='High'?5:x.priority=='Low'?2:7):r?tag(x.status=='Completed'?'Revised':x.date<today?'Overdue':x.date==today?'Due':'Upcoming',x.status=='Completed'?2:x.date<today?5:0):star(k,x)}${more(k,x)}</div>`).join('')||none}</div>`
let right=t?panel(title('Add New Task','Pencil')+`<form id="quick" class="col"><input required name="title" placeholder="Enter task title..."><div class="pair"><select name="subject">${opts(groups.length?groups:['General'],cat)}</select><select name="priority">${opts(['High','Medium','Low'])}</select><input name="date" type="date" required value="${today}"><input name="duration" aria-label="Minutes" type="number" min="1" max="1440" value="60" required></div><button class="primary">＋ Add Task</button></form>`)+panel(title("Today's Schedule ("+q.length+" tasks)",'CalendarDays')+q.sort((a,b)=>a.time.localeCompare(b.time)).map(x=>`<div class="flex small">${check(k,x)}${x.time} <span class="ellipsis">${esc(x.title)}</span></div>`).join('')+B('View Full Schedule →','go:13','plain full cyan'))+panel(title('Task Overview','ChartColumn')+`<div class="flex wrap">${tag(a.length+' Total')}${tag(done(a)+' Done',2)}${tag(late.length+' Overdue',5)}</div>`):r?panel(title('Quick Revision','Zap')+'<div class="pair">'+B('Quick Notes','go:2')+B('Revision Mode','cards')+B('Flashcards','cards')+B('Past Questions','go:5')+'</div>')+panel(title('Revision Calendar','CalendarDays')+calendar())+panel(title('Study Streak','Flame',tag(totals().streak+' Days',2))):m?notePreview(active):panel(title('Quick Actions','Zap')+'<div class="pair">'+add(k)+B('New Category','groupAdd:categories')+B('Import Bookmarks','import:bookmarks')+B('Export Bookmarks','export:bookmarks')+'</div>')+panel(title('Popular Tags','Tag')+'<div class="flex wrap">'+[...new Set(a.flatMap(x=>x.tags?.split(',')||[]))].map((s,i)=>B(s,'tag:'+s,'pill small')).join('')+'</div>')+panel(title('Recently Added','Clock')+a.slice(0,5).map(x=>B(x.title,'edit:bookmarks:'+x.id,'item','Bookmark')).join(''))
return top(descriptions[k],add(k,m?'New Note':'Add '+labels[k])+(m?B('Upload PDF','upload','','Upload')+B('New Folder','groupAdd:folders','','Folder'):B('Sync','sync','','RefreshCw'))+plain('EllipsisVertical','backup'))+metrics(stats,b?null:t?["Today's Progress",percent(done(q),q.length)]:r?['Overall Revision',n]:['Notes Progress',percent(a.length,Math.max(175,a.length))])+`<div class="tri">${panel(left)}${panel(mid)}<div class="col">${right}</div></div>`}
function notePreview(x){if(!x)return panel(none);return panel(title('Note Preview','FolderOpen')+(x.hasPdf?`<iframe id="pdf" data-id="${x.id}" title="PDF preview"></iframe>`:`<div class="book"><h3 class="center"><mark>${esc(x.title)}</mark></h3>\n${esc(x.body)}</div>`)+`<div class="flex rowline">${square('FileText')}<div><b>${esc(x.title)}</b><br><small>${esc(x.subject)} · Modified ${fmt(x.date)}</small></div></div><div class="flex wrap">${(x.hasPdf?B('Fullscreen','fullPDF:notes:'+x.id):'')+B(x.pad?'Open in Writing Pad':'Open','open:notes:'+x.id,'primary','BookOpen')}${B('Edit',(x.pad?'open':'edit')+':notes:'+x.id,'','Pencil')}${B('Share','share:notes:'+x.id,'','Share2')}</div><hr>${title('Quick Actions','Zap')}<div class="pair">${['Move To','Rename','Download','Delete'].map((s,i)=>B(s,['edit','edit','download','delete'][i]+':notes:'+x.id,i==3?'danger':'')).join('')}</div>`)}
function calendar(){
let now=new Date(),d=new Date(now.getFullYear(),now.getMonth()+month,1),a=[...D.tasks,...D.revision]
return `<div class="flex between">${plain('ArrowLeft','month:-1')}<b>${d.toLocaleDateString('en',{month:'long',year:'numeric'})}</b>${plain('ArrowRight','month:1')}</div><div class="calendar">${'Sun Mon Tue Wed Thu Fri Sat'.split(' ').map(s=>'<small>'+s+'</small>').join('')}${'<span></span>'.repeat(d.getDay())}${Array.from({length:new Date(d.getFullYear(),d.getMonth()+1,0).getDate()},(_,i)=>{d.setDate(i+1);let t=d.toLocaleDateString('sv-SE');return B(i+1,'date:'+t,t==today?'active':a.some(x=>x.date==t)?'due':'plain')}).join('')}</div>`}

function schedule(t){return title(fmt(t))+[...D.tasks,...D.revision].filter(x=>x.date==t).map(x=>B((x.time||'Revision')+' · '+x.title,'edit:'+(D.tasks.includes(x)?'tasks':'revision')+':'+x.id,'item','Clock')).join('')+B('Add Task','onDate:'+t,'primary','Plus')}
const projectFilters=['All','My Projects','Templates','Assignments','Group Projects','Community','Challenges']
function projects(){
let a=D.projects,n=a.filter(x=>x.progress==100).length,rows=a.filter(x=>(filter=='All'||filter==x.kind)&&(!cat||cat==x.subject)&&(!view||view==x.level)&&(!sort||sort==(x.progress==100?'Completed':'In Progress')))
filters=projectFilters
return top('Build, practice and manage projects for School, College, Competitive Exams and Professional Skills.',add('projects','New Project')+B('GitHub','github','','Github'))+metrics([['Total Projects',a.length,'Folder',7],['In Progress',a.length-n,'Play'],['Completed',n,'CircleCheck'],['Featured',a.filter(x=>x.fav).length,'Star',4],['Challenges',a.filter(x=>x.kind=='Challenges').length,'Trophy',7]],['Overall Progress',percent(n,a.length)])+`<div class="grid split" style="grid-template-columns:1fr 24%"><div class="col">${tabs(filters,filter,'filter','big')}<div class="tools"><input id="local" placeholder="Search projects...">${[groupsFor('projects'),['Beginner','Intermediate','Advanced'],['Completed','In Progress']].map((g,i)=>`<select data-proj="${i}"><option value="">All ${['Subjects','Levels','Status'][i]}</option>${opts(g,[cat,view,sort][i])}</select>`).join('')}${plain('List','projectList')}</div><div class="${D.vertical?'col':'tiles'}">${rows.map(x=>panel(`<div style="position:relative"><img src="art/p${Number(x.image)||1}.webp"><div class="flex" style="position:absolute;right:0;top:0;background:#000a;border-radius:.7rem;color:white">${star('projects',x)}${x.url?plain('ExternalLink','open:projects:'+x.id):''}${more('projects',x)}</div></div><button class="plain full" style="text-align:left;display:block" data-do="edit:projects:${x.id}"><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p>${x.tags.split(',').map((t,i)=>tag(t,i)).join(' ')}<div class="flex"><div class="grow">${track(x.progress)}</div><b>${+x.progress}%</b></div></button>`,'project searchable')).join('')||none}</div></div><div class="col">${panel(title('Quick Actions','Zap')+'<div class="pair small">'+add('projects','New Project')+B('Import (GitHub)','github')+B('Project Idea','idea')+B('Templates','filter:2')+B('Join Challenge','challenge')+B('Publish / Share','projectShare')+'</div>') }${panel(title('Projects for You','Target')+['School Students','College Students','Competitive Exams','Engineering','General Practice'].map((t,i)=>B(t+' →','idea:'+i,'item','BookOpen')).join(''))}${panel(title('Learning Roadmap','BookOpen',B('View All →','road','plain'))+D.road.map((s,i)=>B(s,'road','item',D.steps[i]==100?'SquareCheckBig':'Square')).join(''))}</div></div><br>${panel('<div class="flex between wrap"><b>🔥 Popular Project Categories</b>'+['Web Apps','Mobile Apps','Desktop Apps','AI/ML','Data Analysis','IoT','Games','Mini Projects'].map((s,i)=>B(s,'idea:'+i,'pill')).join('')+'</div>')}`}
function resources(){
let a=D.resources,rows=a.filter(x=>(!cat||cat===x.subject||cat===x.playlist)&&(filter==='All'||filter===x.type)&&(!D.saved||x.fav))
filters=['All',...types]
let subjects=groupsFor('resources'),cards=rows.map(x=>{
let i=types.indexOf(x.type),video=x.type==='Video'
return panel(`<div class="flex">${square(['Play','FileText','NotebookPen','BookOpen','Code','Target','CircleHelp','Link','Wrench','File'][i]||'File',i+1)}<span class="grow">${tag(x.type,i+1)}</span>${star('resources',x)}${more('resources',x)}</div><h3>${esc(x.title)}</h3><small>${esc(x.subject)} · ${fmt(x.date)} ${x.hasPdf?'· '+(x.size/1048576).toFixed(1)+' MB':''}</small><div class="flex">${B(video?'Play':'Open','play:'+x.id,'primary grow',video?'Play':'BookOpen')}${check('resources',x)}${plain('Share2','share:resources:'+x.id)}</div>`,'resCard searchable col')}).join('')
return top('Videos, books, PDFs, code and practice by subject.',add('resources')+B('Add PDF','resourcePDF','','FileText')+B('Sync','sync','','RefreshCw')+plain('EllipsisVertical','backup'))+metrics(['Video','PDF','Code','Book','Practice','PYQ','Link','Tool'].map((s,i)=>[s,a.filter(x=>x.type===s).length,['Youtube','File','Code','BookOpen','Clipboard','CircleHelp','Link','Wrench'][i],(i+4)%8]),['Learning Progress',percent(done(a),a.length)])+
panel(title('Subjects','Layers',B('New category','groupAdd:folders','','Plus'))+'<div class="resGroups">'+groupButtons(subjects,'resources','All Resources')+'</div>')+
`<div class="resGrid"><div class="col">${panel(title('Resources ('+rows.length+')','Folder',B('Saved only','saved',D.saved?'active':'','Bookmark'))+'<div class="tools"><input id="local" placeholder="Search in resources...">'+tabs(filters,filter)+'</div>')}<div class="resCards">${cards||panel(none)}</div></div><div class="col">${panel(title('Playlists','Layers',plain('Plus','groupAdd:playlists'))+D.playlists.map((t,i)=>B(t,'playlist:'+i,'item','Folder')).join(''))}${panel(title('External Resources')+['youtube.com','developer.mozilla.org','w3schools.com','stackoverflow.com'].map(t=>`<a href="https://${t}" target="_blank" rel="noopener" class="item">${t} ↗</a>`).join(''))}</div></div>`}
function play(id){
let x=find('resources',id)
if(x.type!=='Video')return openItem('resources',id)
if(!x.url)return editor('resources',id)
let u=new URL(x.url),host=u.hostname.replace(/^www\./,''),y=host==='youtu.be'?u.pathname.slice(1):['youtube.com','m.youtube.com','youtube-nocookie.com'].includes(host)?u.searchParams.get('v')||u.pathname.split('/').pop():null,v=host==='vimeo.com'?u.pathname.split('/').pop():null
if(!['http:','https:'].includes(u.protocol))return
let src=y&&/^[\w-]+$/.test(y)?'https://www.youtube-nocookie.com/embed/'+y+'?autoplay=1':v&&/^\d+$/.test(v)?'https://player.vimeo.com/video/'+v+'?autoplay=1':host==='drive.google.com'&&u.pathname.includes('/file/d/')?u.origin+u.pathname.split('/view')[0]+'/preview':''
modal(x.title,'<div id="player">'+(src?`<iframe title="Study video" allow="autoplay; fullscreen" allowfullscreen src="${esc(src)}"></iframe>`:`<video autoplay controls playsinline src="${esc(x.url)}"></video>`)+'</div>'+B('Open original ↗','open:resources:'+id,'plain cyan'),true)
dlg.addEventListener('close',()=>$('#player')?.remove(),{once:true})
}
async function pdfView(x,full=false){
modal(x.title,`<div class="flex wrap pdfActions">${B('Fullscreen','pdfSize')+B('Download','download:'+(D.notes.includes(x)?'notes':'resources')+':'+x.id,'','Download')}${x.pad?B('Edit in Writing Pad','open:notes:'+x.id,'primary'):''}</div><iframe title="PDF document" id="pdf" data-id="${esc(x.id)}"></iframe>`,true)
dlg.classList.add('reader')
if(full){await expandPDF();return}
await showPdf()
}
let stopReader
async function expandPDF(){
 let on=dlg.classList.toggle('expanded'),btn=dlg.querySelector('[data-do="pdfSize"]')
 btn.textContent=on?'Exit fullscreen':'Fullscreen';btn.setAttribute('aria-label',btn.textContent)
 if(!on){stopReader?.();if(!dlg.querySelector('iframe').src)await showPdf();return}
 let pages=document.createElement('div'),job,observer,closed=false
 pages.className='fullPages';pages.textContent='Opening PDF…';dlg.append(pages)
 const quit=()=>{closed=true;observer?.disconnect();job?.destroy().catch(()=>{});pages.remove();dlg.removeEventListener('close',quit);stopReader=null}
 stopReader=quit;dlg.addEventListener('close',quit)
 try{
 let id=dlg.querySelector('iframe').dataset.id
 let [pdf,file]=await Promise.all([import('./pdfjs/pdf.min.mjs'),fileStore('get',id)])
 if(closed)return
 pdf.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs',document.baseURI).href
 job=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false})
 let doc=await job.promise,first=await doc.getPage(1),view=first.getViewport({scale:1})
 if(closed)return
 pages.replaceChildren()
 async function draw(box){
 if(box.busy||box.firstChild)return
 box.busy=true
 try{
 let p=await doc.getPage(+box.dataset.page),v=p.getViewport({scale:1})
 if(closed||!box.near)return
 let canvas=document.createElement('canvas'),viewport=p.getViewport({scale:Math.min(2600,Math.max(1200,box.clientWidth*devicePixelRatio))/v.width})
 canvas.width=viewport.width;canvas.height=viewport.height;box.style.aspectRatio=v.width+'/'+v.height;box.append(canvas)
 await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise
 }catch{if(!closed)box.textContent='Unable to draw page '+box.dataset.page}
 finally{box.busy=false}
 }
 observer=new IntersectionObserver(entries=>entries.forEach(e=>{let b=e.target;b.near=e.isIntersecting;if(b.near)draw(b);else b.replaceChildren()}),{root:pages,rootMargin:'100% 0px'})
 for(let i=1;i<=doc.numPages;i++){let b=document.createElement('div');b.style.aspectRatio=view.width+'/'+view.height;b.dataset.page=i;pages.append(b);observer.observe(b)}
 }catch{if(!closed)pages.textContent='Cannot render this PDF. Exit fullscreen to use the browser viewer or download it.'}
}



function quizzes(){
let n=D.attempts.length,best=Math.max(0,...D.attempts.map(x=>percent(x.score,x.total)))
if(quiz){let x=quiz.list[quiz.i];return top(quiz.title,B('End Quiz','go:5'))+panel(`<div class="col" style="max-width:48rem;margin:3rem auto">${title('Question '+(quiz.i+1)+' / '+quiz.list.length,'CircleHelp',tag(quiz.score+' correct',2))}${track((quiz.i+1)*100/quiz.list.length)}<h2>${esc(x.q)}</h2>${x.options.map((s,i)=>B(s,'answer:'+i,quiz.response==null?'item panel':s==x.answer?'primary':i==quiz.response?'danger':'')).join('')}${quiz.response!=null?B(quiz.i+1==quiz.list.length?'Finish Quiz':'Next Question','next','primary'):''}</div>`)}
let topics=D.topics.filter(x=>!cat||x.subject==cat)
return top('Test your knowledge with quick practice questions.',dateBtn(),'Quiz Center')+metrics([['Question Source','Online','Globe',2],['Attempts',n,'Layers'],['Best Accuracy',best+'%','Target']])+panel(title('DAILY SYLLABUS QUIZ','CalendarDays',B('Open Syllabus & Select Topics','go:1','','Folder'))+'<h2>Practice Today’s Topics</h2><p>A fresh daily quiz is built from the topics and subjects saved in your Syllabus.</p><br><div class="grid" style="grid-template-columns:repeat(3,1fr);align-items:end"><select id="subject"><option value="">All Subjects</option>'+opts(D.subjects,cat)+'</select><select id="count">'+opts([5,10,15,20],10)+'</select>'+B('Start Daily Quiz','startQuiz','primary','Play')+'</div><br>'+title('Topics in your syllabus ('+topics.length+')')+'<div class="flex wrap" style="max-height:8rem;overflow:auto">'+(topics.map((x,i)=>tag(x.title,i)).join('')||B('Open Syllabus','go:1'))+'</div>')+'<br>'+metrics([['Syllabus Topics',D.topics.length,'BookOpen'],['Quiz Attempts',n,'ChartColumn'],['Best Score',best+'%','Award']])+panel(title('Online Trivia Quiz','Globe')+'Load additional general-knowledge questions from the Open Trivia Database.<br><br><div class="grid split" style="grid-template-columns:repeat(4,1fr)"><select id="category"><option value="">Any Category</option><option value="9">General Knowledge</option><option value="18">Computers</option><option value="17">Science</option><option value="21">Sports</option><option value="23">History</option></select><select id="diff">'+opts(['Any Difficulty','Easy','Medium','Hard'])+'</select><select id="amount">'+opts([5,10,15,20],10)+'</select>'+B('Load Online Trivia','trivia','primary','Download')+'</div>')+'<br>'+panel(title('Recent Quiz Attempts','Layers')+D.attempts.map(x=>`<div class="flex between rowline">${esc(x.title)}<span>${fmt(x.date)}</span>${x.score} / ${x.total}${tag(percent(x.score,x.total)+'%',2)}</div>`).join(''))}
function startQuiz(){
let a=D.topics.filter(x=>!cat||x.subject==cat);if(!a.length)return toast('Add syllabus topics first.')
let seed=Number(today.replaceAll('-','')),shuffle=items=>items.map(x=>[x,(seed=seed*16807%2147483647)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0])
let facts={'Map':'Which array method transforms each element into a new result?','Filter':'Which array method keeps only values that pass a test?','Reduce':'Which array method accumulates the elements into one result?','Hoisting':'What explains the availability of function declarations before their written position?','Scope':'What determines where a variable is accessible?','Grid':'Which CSS system handles rows and columns together?','Props':'How does a React parent pass data directly to a child?','useEffect':'Which Hook synchronizes a component with an external system?','CSS selectors':'What targets HTML elements for styling?','Binary search':'Which search halves the remaining sorted range at each step?','Callbacks':'What do we call functions passed into other functions for later invocation?','Events':'What do clicks and key presses trigger in the browser?'}
let list=shuffle(a).slice(0,+$('#count').value).map(x=>{let hint=x.body||facts[x.title],q=hint||'Which chapter contains “'+x.title+'” in '+x.subject+'?',answer=hint?x.title:x.group,pool=[...new Set([...D.topics.map(t=>hint?t.title:t.group),'None of these'])].filter(t=>t!=answer);return{q,answer,options:shuffle([answer,...shuffle(pool).slice(0,3)])}})
quiz={title:'Daily Syllabus',list,i:0,score:0};render()}
async function trivia(){let scope=dataKey,url='https://opentdb.com/api.php?type=multiple&encode=url3986&amount='+$('#amount').value+'&category='+$('#category').value+'&difficulty='+($('#diff').selectedIndex?$('#diff').value.toLowerCase():'');toast('Loading questions…')
let data=await(await fetch(url)).json();if(!data.results?.length)return toast('No questions available. Try another category or retry later.')
if(page!=5||dataKey!==scope)return;quiz={title:'Online Trivia',score:0,i:0,list:data.results.map(x=>({q:decodeURIComponent(x.question),answer:decodeURIComponent(x.correct_answer),options:[...x.incorrect_answers,x.correct_answer].map(decodeURIComponent).sort(()=>Math.random()-.5)}))};render()}
function overview(){
let start=new Date(rangeEnd+'T12:00');start.setDate(start.getDate()-period+1);let from=start.toLocaleDateString('sv-SE'),within=x=>x.date>=from&&x.date<=rangeEnd,a=D.sessions.filter(within),m=sum(a.map(x=>x.minutes)),days=new Set(a.map(x=>x.date)).size,t=D.tasks.filter(within),p=D.projects.filter(within),q=D.attempts.filter(within),r=D.revision.filter(within)
filters=['All','Study Time','Tasks','Projects','Quiz','Revision','Subject','History','Reports']
let sets=[a,a,t,p,q,r,a,a,a],rows=sets[filters.indexOf(filter)]||a
return top('Track, analyze and review your complete study journey.',rangeTabs()+B('Export','csv','','Download'))+metrics([['Total Study Time',hm(m),'Clock'],['Study Goal',D.goal*period+'h','Target'],['Active Days',days+' / '+period,'CalendarDays'],['Tasks',done(t)+' / '+t.length,'SquareCheckBig'],['Projects',p.filter(x=>x.progress==100).length+' / '+p.length,'Layers'],['Quizzes',q.length,'Target'],['Study Streak',totals().streak+' Days','Flame']])+tabs(filters,filter,'filter','big')+'<br>'+`<div class="grid split" style="grid-template-columns:1.3fr 1fr 1fr">${panel(title('Study Time Trend','ChartColumn')+chart())}${panel(title('Subject Wise Progress','Layers')+subjectChart())}${panel(title('Study History','CalendarDays',add('sessions','Log Time'))+'<div class="list" style="max-height:13rem">'+latest(a).map(x=>`<div class="flex between">${fmt(x.date)} ${esc(x.subject)}<b>${hm(x.minutes)}</b>${more('sessions',x)}</div>`).join('')+'</div>')}
${panel(title('Task & Project Progress','Layers')+`<div class="flex between">${ring(percent(done(t),t.length),'Tasks',8)}${ring(percent(p.filter(x=>x.progress==100).length,p.length),'Projects',8)}</div>`)}
${panel(title('Revision Activity','RefreshCw')+`<div class="flex between">${ring(percent(done(r),r.length),'Revised',7)}<div>Revised　${done(r)}<br>Pending　${r.length-done(r)}</div></div>`)}
${panel(title('Consistency','CalendarDays')+`<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:.35rem">${Array.from({length:35},(_,i)=>day(i-34)).map(t=>`<button class="plain" style="height:1.25rem;background:${D.sessions.some(x=>x.date==t)?'var(--g)':'var(--track)'}" title="${t}" data-do="date:${t}"></button>`).join('')}</div>`)}</div><br><div class="pair">${panel(title(filter=='All'?'Study Time Report':filter,'FileChartColumn')+'<div class="list">'+(latest(rows).map(x=>`<div class="flex between">${fmt(x.date)} <span>${esc(x.title||x.subject)}</span> <b>${esc(x.minutes?hm(x.minutes):x.status|| (x.total?x.score+'/'+x.total:x.progress+'%'))}</b></div>`).join('')||none)+'</div>') }${panel(title('Key Insights','Lightbulb')+`<p>Study time per active day　<b>${hm(Math.round(m/(days||1)))}</b></p><hr><p>${t.length-done(t)} tasks left in this period. ${r.length-done(r)} topics awaiting revision.</p><br>${B('Start Study Timer','go:12','primary','Timer')}`)}</div>`}
let fitWidth=false,pad=null,ink='Pen',inkColor='#173666',inkWidth=4,padBusy=false
const papers={A4:[1190,1684],A5:[840,1190],Letter:[1224,1584],Landscape:[1684,1190],Square:[1120,1120]}
const pageSheet=()=>pad.pages[pad.index],newSheet=()=>({lines:[],redo:[]})
function blankPad(){return {id:uid(),name:'',pages:[newSheet()],index:0,size:'A4',paper:'#fffdf8',guide:'Ruled',dirty:false}}
function padPage(){
pad??=blankPad()
let controls=['Pen','Highlighter','Eraser','Line','Rectangle','Circle','Text']
return `<div id="studio"><div class="flex padHead wrap">${icon('PenTool')}<strong>Writing Pad</strong><input id="inkTitle" class="grow" maxlength="140" placeholder="Untitled note" value="${esc(pad.name)}">${B('New','pad:new','','Plus')+B('Save to Notes','pad:save','primary','FileText')+B('Download','pad:download','','Download')+B('Hide tools','pad:tools')+B('Fullscreen','pad:full')}</div>
<div class="padTools flex wrap">${controls.map(t=>B(t,'pad:'+t,t===ink?'active':'',({Pen:'PenTool',Highlighter:'Highlighter',Eraser:'Eraser',Line:'Minus',Rectangle:'Square',Circle:'Circle',Text:'Type'})[t])).join('')}
<label>Ink <input aria-label="Ink colour" type="color" id="inkColor" value="${inkColor}"></label><label>Width <input id="inkWidth" type="range" min="1" max="24" value="${inkWidth}"></label>
${B('Undo','pad:undo','','Undo2')+B('Redo','pad:redo','','Redo2')}
<label>Paper <select id="inkSize">${opts(Object.keys(papers),pad.size)}</select></label><label>Page <input aria-label="Page colour" id="inkPaper" type="color" value="${pad.paper}"></label><select aria-label="Page pattern" id="inkGuide">${opts(['Ruled','Plain','Grid','Dots'],pad.guide)}</select>
${B(fitWidth?'Fit page':'Fit width','pad:zoom')+B('Clear page','pad:clear','danger')}</div>
<div class="sheetArea"><canvas id="sheet" aria-label="Writing surface"></canvas></div>
<div class="padFoot flex wrap">${B('‹','pad:prev')} Page ${pad.index+1} / ${pad.pages.length} ${B('›','pad:next')+B('Add page','pad:add','','Plus')}${pad.pages.length>1?B('Delete page','pad:delete','danger'):''}<small id="inkState" class="end">${pad.dirty?'Unsaved changes':pad.saved?'Saved in Notes':'Write with a mouse, pen or touch'}</small></div></div>`}
function dirty(){pad.dirty=true;if($('#inkState'))$('#inkState').textContent='Unsaved changes'}
function drawLine(c,l,w,h){
let pts=l.points.map(([x,y])=>[x*w,y*h]),[x,y]=pts[0],[a,b]=pts.at(-1)
c.save();c.strokeStyle=c.fillStyle=l.color;c.lineWidth=l.width;c.lineJoin=c.lineCap='round';c.beginPath()
if(l.kind==='Text'){c.font=(20+l.width*2)+'px sans-serif';l.text.split('\n').forEach((s,i)=>c.fillText(s,x,y+i*(26+l.width*2)))}
else if(l.kind==='Circle')c.ellipse((x+a)/2,(y+b)/2,Math.abs(a-x)/2,Math.abs(b-y)/2,0,0,Math.PI*2)
else if(l.kind==='Rectangle')c.rect(x,y,a-x,b-y)
else{if(l.kind==='Highlighter'){c.globalAlpha=.32;c.lineWidth+=24}
if(l.kind==='Eraser'){c.globalCompositeOperation='destination-out';c.lineWidth+=26}
c.moveTo(x,y);if(l.kind==='Line')c.lineTo(a,b);else for(let [u,v] of pts)c.lineTo(u,v);if(pts.length===1)c.lineTo(x+.1,y)}
c.stroke();c.restore()
}
function paintSheet(canvas,sheet,preview,doc=pad){
let [w,h]=papers[doc.size]
if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
let c=canvas.getContext('2d')
c.clearRect(0,0,w,h)
for(let line of sheet.lines)drawLine(c,line,w,h)
if(preview)drawLine(c,preview,w,h)
c.save();c.globalCompositeOperation='destination-over';c.fillStyle=c.strokeStyle='#6392c44a'
if(doc.guide==='Dots'){for(let i=30;i<w;i+=30)for(let j=30;j<h;j+=30)c.fillRect(i,j,3,3)}
else if(doc.guide!=='Plain'){c.beginPath();for(let j=50;j<h;j+=50){c.moveTo(0,j);c.lineTo(w,j)}if(doc.guide==='Grid')for(let i=50;i<w;i+=50){c.moveTo(i,0);c.lineTo(i,h)}c.stroke()}
c.fillStyle=doc.paper;c.fillRect(0,0,w,h);c.restore()
}
function mountPad(){
let canvas=$('#sheet'),sheet=pageSheet(),stroke,pointer,frame
canvas.classList.toggle('fitWidth',fitWidth);paintSheet(canvas,sheet)
$('#inkTitle').oninput=e=>{pad.name=e.target.value;dirty()}
$('#inkColor').oninput=e=>inkColor=e.target.value
$('#inkWidth').oninput=e=>inkWidth=+e.target.value
for(let [id,k] of [['inkPaper','paper'],['inkSize','size'],['inkGuide','guide']])$('#'+id).oninput=e=>{pad[k]=e.target.value;dirty();paintSheet(canvas,sheet)}
let point=e=>{let r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
let commit=l=>{sheet.lines.push(l);sheet.redo=[];dirty();paintSheet(canvas,sheet)}
canvas.onpointerdown=e=>{
if(pointer!=null||e.button!==0||padBusy)return
let l={kind:ink,width:inkWidth,color:inkColor,points:[point(e)]}
if(ink==='Text'){
modal('Insert text','<form id="typePad">'+field('text','Text','','area')+'<button class="primary">Insert</button></form>')
$('#typePad').onsubmit=ev=>{ev.preventDefault();let text=ev.target.elements.text.value;if(text.trim())commit({...l,text});dlg.close()};return
}
pointer=e.pointerId;canvas.setPointerCapture(pointer);stroke=l;paintSheet(canvas,sheet,stroke)
}
canvas.onpointermove=e=>{if(pointer!==e.pointerId)return
let samples=e.getCoalescedEvents?.()||[];for(let p of samples.length?samples:[e])stroke.points.push(point(p))
if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(stroke)paintSheet(canvas,sheet,stroke)})}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer!==e.pointerId)return;pointer=null;let l=stroke;stroke=null;commit(l)}
}
async function openPad(x){
if(padBusy)return
if(pad?.id===x.id&&!pad.dirty)pad.name=x.title;
if(pad?.id!==x.id){
if(pad?.dirty)return modal('Replace unsaved work?',B('Keep editing','go:14')+B('Discard and open','replacePad:notes:'+x.id,'danger'))
let scope=dataKey,doc=await fileStore('get','ink:'+x.id)
if(scope!==dataKey)return
if(!doc)return pdfView(x)
pad={...doc,id:x.id,name:x.title,saved:true,dirty:false}
}
go(14)
}
function padAction(k){
if(!pad||padBusy)return
let p=pageSheet(),studio=$('#studio')
if(k==='save'||k==='download')return writePad(k)
if(k==='tools'||k==='full'){
let el=$('[data-do="pad:'+k+'"]'),on=studio.classList.toggle(k==='tools'?'minimal':'widePad')
el.textContent=k==='tools'?(on?'Show tools':'Hide tools'):(on?'Exit fullscreen':'Fullscreen');el.setAttribute('aria-label',el.textContent);return
}
if(['clear','delete'].includes(k)||k==='new'&&pad.dirty)return modal(k==='new'?'Discard unsaved changes?':k==='clear'?'Clear this page?':'Delete this page?',B('Cancel','close')+B('Continue','pad:confirm'+k,'danger'))
if(k.startsWith('confirm')){dlg.close();k=k.slice(7)}
if(k==='new')pad=blankPad()
else if(k==='add'){pad.pages.push(newSheet());pad.index=pad.pages.length-1;dirty()}
else if(k==='delete'){pad.pages.splice(pad.index,1);pad.index=Math.max(0,pad.index-1);dirty()}
else if(k==='prev'||k==='next')pad.index=Math.max(0,Math.min(pad.pages.length-1,pad.index+(k==='prev'?-1:1)))
else if(k==='undo'||k==='redo'){let [a,b]=k==='undo'?[p.lines,p.redo]:[p.redo,p.lines];if(a.length){b.push(a.pop());dirty()}}
else if(k==='clear'){pad.pages[pad.index]=newSheet();dirty()}
else if(k==='zoom')fitWidth=!fitWidth;else ink=k
let previousScroll=$('.sheetArea').scrollTop;let wide=studio.classList.contains('widePad'),minimal=studio.classList.contains('minimal')
render();if(wide)padAction('full');if(minimal)padAction('tools');if(!['prev','next','new','add','delete'].includes(k))$('.sheetArea').scrollTop=previousScroll
}
window.addEventListener('beforeunload',e=>{if(pad?.dirty){e.preventDefault();e.returnValue=true}})
document.addEventListener('keydown',e=>{if(page===14&&!dlg.open){if(e.key==='Escape'&&$('#studio.widePad'))padAction('full');if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();padAction('save')}}})

async function buildPdf(doc){
let parts=[],offsets=[0],size=0,[w,h]=papers[doc.size],canvas=document.createElement('canvas')
function put(v){if(typeof v==='string')v=new TextEncoder().encode(v);parts.push(v);size+=v.size??v.length}
function object(n,v){offsets[n]=size;put(n+' 0 obj\n'+v+'\n')}
put('%PDF-1.4\n')
object(1,'<< /Type /Catalog /Pages 2 0 R >>\nendobj')
object(2,'<< /Type /Pages /Count '+doc.pages.length+' /Kids ['+doc.pages.map((s,i)=>(3+i*3)+' 0 R').join(' ')+'] >>\nendobj')
for(let [i,sheet] of doc.pages.entries()){
paintSheet(canvas,sheet,null,doc)
let jpeg=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.94)),n=3+i*3,ops=`q ${w/2} 0 0 ${h/2} 0 0 cm /Im Do Q\n`
object(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w/2} ${h/2}] /Resources << /XObject << /Im ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>\nendobj`)
object(n+1,`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream`)
put(jpeg);put('\nendstream\nendobj\n')
object(n+2,`<< /Length ${ops.length} >>\nstream\n${ops}endstream\nendobj`)
}
let start=size
put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
offsets.slice(1).forEach(n=>put(String(n).padStart(10,'0')+' 00000 n \n'))
put(`trailer\n<< /Root 1 0 R /Size ${offsets.length} >>\nstartxref\n${start}\n%%EOF\n`)
return new Blob(parts,{type:'application/pdf'})
}
async function writePad(mode){
let scope=dataKey,doc=structuredClone(pad),id=doc.id,name=doc.name.trim()||'Writing · '+today
padBusy=true
let studio=$('#studio');studio.inert=true
try{
let pdf=await buildPdf(doc)
if(dataKey!==scope)return
if(mode==='download')return download(name+'.pdf',pdf)
if(!db)await fileStore('get',id)
if(dataKey!==scope)return
await new Promise((ok,no)=>{let tr=db.transaction('pdf','readwrite'),s=tr.objectStore('pdf');tr.oncomplete=ok;tr.onabort=()=>no(tr.error);s.put(doc,'ink:'+id);s.put(pdf,id)})
if(dataKey!==scope)return
let old=find('notes',id),entry={...old,id,date:today,subject:old?.subject||'Writing Pad',title:name,hasPdf:true,fileCloud:undefined,fileVersion:uid(),size:pdf.size,pad:true,body:doc.pages.flatMap(p=>p.lines.map(l=>l.text).filter(Boolean)).join('\n')}
D.notes=[entry,...D.notes.filter(x=>x.id!==id)]
localStorage.setItem(dataKey,JSON.stringify(D));queueSync();pad.saved=true;pad.dirty=false;pad.name=name
if(page===14){go(2);chosen=id;render()}toast('Saved to Notes · '+name)
}finally{padBusy=false;studio.inert=false}
}

let activeReply=null,engine,ready=false,aiStatus='Smart uses Chrome AI when available, plus your notes and study tools. Optional local model requires a one-time download of several hundred MB. GPT and Gemini open separately.'
function aiInfo(s){aiStatus=s;if($('#aiInfo'))$('#aiInfo').textContent=s}
function installAI(){
D.model='Smart (Auto)';save();dlg.close();render()
if(engine)return
engine=new Worker('tutor.js',{type:'module'})
aiInfo('Loading the local tutor…')
let timeout=setTimeout(fail,600000)
function fail(){clearTimeout(timeout);engine?.terminate();engine=null;ready=false;aiInfo('Model could not load. Check your network or browser and retry. Study tools still work.')}
engine.onerror=fail
engine.onmessage=({data})=>{if(data.error)fail();else if(data.ready){clearTimeout(timeout);ready=true;aiInfo('On-device AI ready · Qwen 2.5 · 0.5B')}else if(data.progress!=null)aiInfo('Loading model files · '+data.progress+'%')}
engine.postMessage('start')
}
function localAnswer(messages){
return new Promise((resolve,reject)=>{
let worker=engine,timeout=setTimeout(()=>{worker.terminate();engine=null;ready=false;aiInfo('Local model timed out. Enable it to retry.');reject()},300000)
function reply({data}){clearTimeout(timeout);worker.removeEventListener('message',reply);if(data.answer)resolve(data.answer);else reject()}
worker.addEventListener('message',reply)
worker.postMessage(messages.slice(0,-1).map((s,i)=>({role:i%2?'assistant':'user',content:s.slice(0,1200)})).slice(-5))
})
}
function studyHelp(q){
let calc=q.trim().match(/^(?:solve|calculate|what is)?\s*(-?\d+(?:\.\d+)?)\s*([+*×/÷-])\s*(-?\d+(?:\.\d+)?)\s*\??$/i)
if(calc){let [,a,op,b]=calc;return a+' '+op+' '+b+' = '+(['÷','/'].includes(op)&&+b===0?'undefined':({'+':+a+(+b),'-':a-b,'*':a*b,'×':a*b,'/':a/b,'÷':a/b})[op])}
let library=[
[/\bdom\b/i,'DOM browser mein HTML ka tree hai. JavaScript se element select aur change kar sakte ho.\n\ndocument.querySelector("h1").textContent = "Hello";'],
[/\barrays?\b/i,'Array ek ordered list hai. Index 0 se shuru hota hai.\n\nconst marks = [60, 75, 90];\nconsole.log(marks[1]); // 75\n\nPractice: filter() se 70 se bade marks nikalo.'],
[/\bfunctions?\b/i,'Function reusable code hota hai. Parameters input lete hain aur return output deta hai.\n\nfunction add(a,b){ return a+b; }\nadd(3,4); // 7'],
[/\bcss\b/i,'CSS controls presentation. A selector chooses elements and declarations set their appearance.\n\n.card { display: grid; gap: 12px; }'],
[/\bhtml\b/i,'HTML stands for HyperText Markup Language. It gives a page structure.\n\n<main><h1>My study plan</h1></main>'],
[/\b(javascript|js)\b/i,'JavaScript adds behaviour to a page. Start with variables, conditions, loops, arrays, functions and DOM events.\n\nconst hours = 2;\nconsole.log(hours * 60); // 120'],
[/^(hello|hi|hey|namaste|bhai)[ !.]*$/i,'Hi! Ask about HTML, CSS, JavaScript or your notes. Type “study plan” to see pending tasks.']]
return library.find(([r])=>r.test(q))?.[1]
}


const shift=(s,n)=>{let d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE')}, monday=s=>shift(s,-(new Date(s+'T12:00').getDay()+6)%7),daysOf=(s,n=7)=>Array.from({length:n},(_,i)=>shift(s,i)),pretty=s=>new Date(s+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),weekLabel=s=>pretty(s)+' – '+pretty(shift(s,6))
let week=monday(today),detail='',focusMode=false,metric=0
const trash=(k,x)=>B('','delete:'+k+':'+x.id,'plain red','Trash2').replace('aria-label="Trash2"','aria-label="Delete '+esc(labels[k])+'"')
function logChange(k,x){if(['tasks','revision','projects'].includes(k)){if(!Array.isArray(x.history))x.history=[];x.history=x.history.filter(v=>v.date!==today);x.history.push({date:today,value:k=='projects'?+x.progress:x.status=='Completed'?100:x.status=='In Progress'?50:0})}}
function syncFocus(){let b=$('[data-do="focus"]');if(b){b.textContent=focusMode?'Exit fullscreen':'Fullscreen';b.setAttribute('aria-label',b.textContent)}}
function sky(){
let {reading:r,place,error}=weatherState
let scene='night',label='Set your location',info='Choose a city or use your location'
if(r){
let time=new Date(Date.now()+r.offset*1000).toISOString().slice(11,16),mins=t=>Number(t?.slice(0,2))*60+Number(t?.slice(3))
let code=r.weather_code
scene=code===45||code===48?'cloudy':code>3?'rain':Math.abs(mins(time)-mins(r.rise))<40?'sunrise':Math.abs(mins(time)-mins(r.set))<40?'sunset':r.is_day?code>1?'cloudy':'day':'night'
label=Math.round(r.temperature_2m)+'°C · '+weatherText(code)
info=esc(place?.name)+' · '+(error||Date.now()-r.at>1200000?'Last '+new Date(r.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' · ':'')+'Sunrise '+(r.rise||'—')+' · Sunset '+(r.set||'—')
}
return `<button class="sky ${scene}" data-do="weather">${icon(r?weatherIcon(r.weather_code,r.is_day):'CloudSun')}<span><b>${label}</b><br>${info}</span></button>`}
function sessionsList(list){return list.map(x=>`<div class="flex record"><div class="grow"><b>${esc(x.title)}</b><br><small>${esc(x.subject)} · ${pretty(x.date)}</small></div>${hm(+x.minutes)}${more('sessions',x)}</div>`).join('')||none}
function bySubject(list){let total=sum(list.map(x=>+x.minutes));return [...new Set(list.map(x=>x.subject))].map(s=>{let m=sum(list.filter(x=>x.subject==s).map(x=>+x.minutes));return `<p class="flex between">${esc(s)} <b>${hm(m)}</b></p>${track(percent(m,total))}`}).join('')||none}
function topicOptions(s){return opts(D.topics.filter(x=>x.subject==s).map(x=>x.title))}
function timer(){
let t=D.timer,subs=[...new Set([t?.subject,...D.subjects,...groupsFor('tasks'),'General'].filter(Boolean))],list=D.sessions.filter(x=>x.date===today),lock=t?'disabled':''
return top('Focus on one topic at a time.',B(focusMode?'Exit fullscreen':'Fullscreen','focus')+add('sessions','Log Time'))+`<div class="planner timerLayout"><div id="sky">${sky()}</div><div class="col">${panel(`<div class="dial"><small>${t?.start?'IN FOCUS':t?'PAUSED':'READY'}</small><strong id="clock"></strong><small id="dialLabel">Focus session</small></div><div class="pair"><label>Subject<select id="timerSub" ${lock}>${opts(subs,t?.subject)}</select></label><label>Focus goal<select id="duration" ${lock}>${[15,25,45,60,90,120].map(n=>'<option value="'+n+'" '+(n==(t?.goal||25)?'selected':'')+'>'+n+' minutes</option>').join('')}</select></label></div><label>Topic<input id="topicName" maxlength="160" list="suggest" placeholder="Select a syllabus topic or type here" value="${esc(t?.topic)}" ${lock}><datalist id="suggest">${topicOptions(subs[0])}</datalist></label><div class="flex wrap center">${B(t?.start?'Pause':t?'Resume':'Start','toggleTimer','primary','Timer')+B('Save Session','finishTimer')+B('Reset','resetTimer','danger')}</div>`,'focusPanel col')}</div><div class="col">${panel(title('Today · '+hm(totals().minutes),'Timer')+bySubject(list))}${panel(title('Recent sessions','Clock',B('History','go:8'))+sessionsList(latest(D.sessions).slice(0,5)))}</div></div>`}
function calendarPage(){
let d=chosen||today,first=d.slice(0,8)+'01',short=view==='week',days=daysOf(monday(short?d:first),short?7:42),tasks=s=>[...D.tasks,...D.revision].filter(x=>x.date===s),list=D.sessions.filter(x=>x.date===d)
return top('Plan your week and review study sessions.',B('Today','date:'+today)+B('Month','monthView',short?'':'active')+B('Week','weekView',short?'active':''))+`<div class="planner">${panel(title(short?weekLabel(days[0]):new Date(first+'T12:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'}),'CalendarDays',B('‹','slide:-1')+B('›','slide:1'))+`<div class="dates">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(x=>'<small>'+x+'</small>').join('')}${days.map(s=>{let n=tasks(s).length,m=sum(D.sessions.filter(x=>x.date===s).map(x=>+x.minutes));return `<button title="${pretty(s)} · ${n} planned · ${hm(m)}" data-do="date:${s}" class="${s==d?'active':s==today?'current':!short&&s.slice(0,7)!=d.slice(0,7)?'mutedDate':''}">${+s.slice(-2)}<small>${n?'● '+n:''} ${m?'◆':''}</small></button>`}).join('')}</div><p>● Tasks & revisions　◆ Study time</p>`)}<div class="col">${panel(title(pretty(d),'CalendarDays')+'<div class="flex wrap">'+add('tasks')+add('revision')+(d<=today?add('sessions','Log Time'):'')+'</div>'+ (tasks(d).sort((x,y)=>(x.time||'').localeCompare(y.time||'')).map(x=>{let k=D.tasks.includes(x)?'tasks':'revision';return '<div class="record flex">'+check(k,x)+'<div class="grow">'+esc(x.title)+'<br><small>'+labels[k]+' '+esc(x.time)+'</small></div>'+more(k,x)+'</div>'}).join('')||none))}${panel(title('Study · '+hm(sum(list.map(x=>+x.minutes))),'Timer')+sessionsList(list))}</div></div>`}

function analytics(){
if(view==='range')return B('Weekly history','weekly')+overview()
let fields=['Study time','Tasks','Projects','Revision','Consistency'],records=new Map()
function put(s,k,x){if(!/^\d{4}-\d\d-\d\d$/.test(s)||s>today)return;if(!records.has(s))records.set(s,[[],[],[],[]]);records.get(s)[k].push(x)}
D.sessions.forEach(x=>put(x.date,0,x))
;['tasks','projects','revision'].forEach((k,i)=>D[k].forEach(x=>{
let events=Array.isArray(x.history)&&x.history.length?x.history:[{date:x.date,value:k==='projects'?+x.progress:x.status==='Completed'?100:0,legacy:true}]
events.forEach(v=>put(v.date,i+1,{title:x.title,...v}))
}))
function stats(days){
let [a,t,p,r]=[0,1,2,3].map(i=>days.flatMap(s=>records.get(s)?.[i]||[])),m=sum(a.map(x=>+x.minutes)),active=new Set(a.map(x=>x.date)).size
let counts=[m,t.filter(x=>x.value===100).length,p.length?Math.round(sum(p.map(x=>+x.value))/p.length):0,r.filter(x=>x.value===100).length,percent(active,days.length)]
return {a,t,p,r,counts,active,m}}
let dates=daysOf(week),focus=stats(detail?[detail]:dates),daily=dates.map(s=>stats([s]).counts[metric]),max=Math.max(1,...daily),weeks=[...new Set([week,monday(today),...[...records.keys()].map(monday)])].sort().reverse(),total=stats(dates),goal=+D.goal*420
let format=n=>metric===0?hm(n):n+([2,4].includes(metric)?'%':'')
let lines=rows=>rows.map(x=>'<div class="record flex"><div class="grow">'+esc(x.title)+'<br><small>'+pretty(x.date)+(x.legacy?' · Record date':'')+'</small></div>'+tag(+x.value+'%',2)+'</div>').join('')||none
return top('Explore each week or select a day for details.',B('Date ranges & export','range')+B('This week','week:'+monday(today)))+
`<div class="planner"><div class="col">${panel(title(weekLabel(week),'CalendarDays',B('‹','week:'+shift(week,-7))+(week<monday(today)?B('›','week:'+shift(week,7)):'')+'<input aria-label="Jump to date" type="date" id="jump" value="'+(detail||week)+'" max="'+today+'">')+tabs(fields,fields[metric],'metric')+'<div class="bars">'+dates.map((s,i)=>`<button data-do="detail:${s}" class="${detail==s?'selected':''}"><small>${format(daily[i])}</small><i style="height:${daily[i]*94/max}px"></i>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]} ${+s.slice(-2)}</button>`).join('')+'</div><p>'+hm(total.m)+' studied · '+total.active+' / 7 active days · '+(goal?'Weekly goal '+hm(goal):'Set a daily target in Settings')+'</p>'+track(goal?percent(total.m,goal):total.counts[4]))}
${panel(title(detail?pretty(detail):'Weekly activity','ChartColumnIncreasing',detail?B('Full week','week:'+week):'')+`<div class="summary">${fields.map((f,i)=>'<div>'+f+'<h2>'+[hm(focus.m),focus.counts[1]+' / '+focus.t.length,focus.counts[2]+'%',focus.counts[3]+' / '+focus.r.length,focus.counts[4]+'%'][i]+'</h2></div>').join('')}</div><small>Daily status snapshots · Project % averages recorded updates. Older items use record dates.</small>`)}
${panel(title('Study history','Clock')+sessionsList(latest(focus.a)))}
${['Task progress','Project progress','Revision activity'].map((s,i)=>panel(title(s)+lines([focus.t,focus.p,focus.r][i]))).join('')}</div>
<div class="col">${panel(title('All weeks','CalendarDays')+'<div class="weekList">'+weeks.map(s=>{let v=stats(daysOf(s)),p=goal?percent(v.m,goal):v.counts[4];return `<button class="weekRow ${s==week?'selected':''}" data-do="week:${s}">${weekLabel(s)}${track(p)}<small>${hm(v.m)} · ${p}% ${goal?'of goal':'consistency'}</small></button>`}).join('')+'</div>')+panel(title('By subject','BookOpen')+bySubject(focus.a))}</div></div>`}
document.addEventListener('change',e=>{let t=e.target;if(t.id==='timerSub'){$('#suggest').innerHTML=topicOptions(t.value);$('#topicName').value=''}if(t.id==='jump'&&t.value&&t.value<=today){week=monday(t.value);detail=t.value;render()}})
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&focusMode){focusMode=false;document.body.classList.remove('focused');syncFocus()}})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open){$('aside').classList.remove('open');if(focusMode&&!document.fullscreenElement)act('focus')}})
document.addEventListener('click',e=>{
if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}
if(!e.target.closest('aside,[data-do="menu"]'))$('aside').classList.remove('open')
},true)


function elapsed(){let x=D.timer;return x?Math.min(x.goal*60000,(x.ms||0)+(x.start?Math.max(0,Date.now()-x.start):0)):0}
function tick(){
 if(D.timer?.start&&elapsed()>=D.timer.goal*60000){D.timer.ms=D.timer.goal*60000;D.timer.start=0;save();if(page===12)toast('Goal reached. Save your session.')}
 let el=$('#clock');if(el){let n=Math.floor(elapsed()/1000);let limit=D.timer?.goal||+$('#duration').value;$('.dial').style.setProperty('--arc',Math.min(100,n/(limit*60)*100)+'%');let ready=!!D.timer&&n>=limit*60
 $('[data-do="finishTimer"]').disabled=!ready
 $('[data-do="toggleTimer"]').disabled=ready
 if(ready)$('.dial small').textContent='COMPLETE'
 $('#dialLabel').textContent=ready?'Goal reached · Save session':limit+' min goal';el.textContent=[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,0)).join(':')}}
function updateDay(){
 let next=day()
 if(today===next)return
 if(rangeEnd===today)rangeEnd=next
 today=next
 if(!page&&!dlg.open)render()
}
setInterval(updateDay,15000)
setInterval(tick,500)
const tools=['Explain a topic','Create notes','Generate quiz','Solve a question','Write code','Fix this error','Summarize PDF','Create study plan','PDF Chat','Video Summary','Image to Text','Notes Generator','Mind Map','Flashcards','Study Plan','Concept Explain','Question Solver','MCQ Generator','Notes from PDF','YouTube to Notes','Code Assistant','Grammar & English'],toolIcons=['BookOpen','FileText','Trophy','Calculator','Code','Bug','File','CalendarDays','File','Youtube','ScanText','Notebook','Brain','Layers','CalendarDays','BookOpen','Sigma','List','File','Youtube','Code','Type']
function assistant(){
let x=D.chats.find(t=>t.id==chosen),buttons=(i,n)=>tools.slice(i,n).map((s,k)=>B(s,'prompt:'+(i+k),i?'tool':'pill',toolIcons[i+k])).join('')
return top('Your personal AI study partner — Ask, Learn, Create, Solve and Boost your productivity.','','AI Assistant ✨')+'<div class="metrics">'+['Study questions','Explain Topics','Write & Debug Code','Summarize & Notes','Practice & Quiz','Create Content'].map((s,i)=>panel(square(['MessageCircle','BookOpen','Code','FileText','Brain','Image'][i],(i+1)%8)+'<b>'+s+'</b>','metric')).join('')+'</div>'+`<div class="grid split" style="grid-template-columns:1fr 28%"><div class="col">${panel(title('Chat with StudyHub AI','MessageCircle',B('New Chat','chat:new','pill')+B('Model: '+(D.model||'Smart (Auto)'),'models','pill'))+`<div class="grow chatlog">${x?x.messages.map((s,i)=>'<p><b class="cyan">'+(i%2?'StudyHub':'You')+'</b>\n'+esc(s)+'</p>').join(''):`<div class="center"><img src="art/robot.webp" style="width:8.5rem;border-radius:50%"><h2>Hi ${esc(D.name)}! 👋</h2>How can I help you today?</div><br><div class="flex wrap" style="justify-content:center;max-width:47rem;margin:auto">${buttons(0,8)}</div>`}</div><form id="ask" class="flex search" style="max-width:100%;flex:none">${plain('Paperclip','attach')}<input id="question" placeholder="Ask anything... (e.g. Explain DOM, Create a study plan, Generate MCQs, etc.)" required>${plain('Mic','mic')}<button class="primary pill">${icon('Send')}</button></form>`,'chat col') }${panel(title('AI Study Tools','Sparkles')+'<div class="tiles">'+buttons(14,22)+'</div>')}</div><div class="col">${panel(title('Quick Tools','Sparkles')+'<div class="grid" style="grid-template-columns:repeat(3,1fr)">'+buttons(8,14)+'</div>') }${panel(title('Recent Chats','MessageCircle')+'<div class="list">'+(D.chats.map(c=>B(c.title,'chat:'+c.id,'item','MessageCircle')).join('')||none)+'</div>') }${panel(title('AI Models','Cpu')+modelButtons())}</div></div>`}
function modelButtons(){return ['Smart (Auto)','GPT Mode','Gemini Mode'].map((s,i)=>B(s,'model:'+i,'item '+((D.model||'Smart (Auto)')==s?'selected':''),i?'ExternalLink':'Bot')).join('')+B('Enable on-device AI','localAI','item','Cpu')+'<small id="aiInfo">'+esc(aiStatus)+'</small>'}
async function ask(q){
if(D.model&&D.model!='Smart (Auto)')return modal('Continue in '+D.model,`<textarea readonly>${esc(q)}</textarea><a target="_blank" rel="noopener" href="https://${D.model=='GPT Mode'?'chatgpt.com':'gemini.google.com'}">Copy the question above and open ${D.model} ↗</a>`)
if(!q.trim())return;if(activeReply===dataKey)return toast('Please wait for the current answer.');let x=D.chats.find(t=>t.id==chosen);if(!x){x={title:q.slice(0,45),id:uid(),messages:[]};D.chats.unshift(x);chosen=x.id}
let words=q.toLowerCase().split(/\W+/).filter(w=>w.length>2&&!['explain','the','how','what','are','topic','and','notes','for'].includes(w)),answers=D.notes.filter(n=>words.some(w=>(n.title+' '+n.body).toLowerCase().includes(w)))
let answer=answers.length?'From your notes\n\n'+answers.map(n=>n.title+'\n'+n.body).join('\n\n'):/study plan/i.test(q)?D.tasks.filter(t=>t.status!='Completed').map(t=>t.date+' · '+t.title+' — '+hm(t.duration)).join('\n')||'Add a pending task to build your study plan.':'No matching notes. Browser AI is unavailable. Add notes or choose GPT or Gemini to continue externally.'
activeReply=dataKey;x.messages.push(q,'Checking study tools…');render()
let scope=dataKey
try{
let result
if(/^\s*[-0-9]/.test(q)&&studyHelp(q))result=studyHelp(q);else if(ready)result=await localAnswer(x.messages)
else if(window.LanguageModel&&await LanguageModel.availability()==='available'){
let m=await LanguageModel.create()
try{result=await m.prompt(q)}finally{m.destroy()}
}
if(result)answer=result
else if(!answers.length&&!/study plan/i.test(q))answer=studyHelp(q)||'Enable on-device AI under AI Models for open-ended questions. I can also search saved notes, show your study plan or explain HTML, CSS, JavaScript, arrays and functions.'
}catch{answer=studyHelp(q)||answer}

if(activeReply===scope)activeReply=null;if(scope!==dataKey)return;x.messages[x.messages.length-1]=answer;save();if(page==9){render();$('.chatlog').scrollTop=1e6}}
const settingsTabs=['General','Theme','Account','Notifications','Data & Storage','Backup & Sync','Privacy','About'],presets=['Midnight','Light','Ocean','Forest','Sunset','Purple'],palettes=[{}, {},{a:'#00cfff',bg:'#001736',card:'#052447'},{a:'#00fd86',bg:'#001808',card:'#052918',b:'#00d680'},{a:'#ffad54',bg:'#240a14',card:'#381c26',b:'#fc4266'},{a:'#d584ff',bg:'#130829',card:'#25103d',b:'#9355ff'}]
function settings(){
let row=(t,i,p,buttons)=>panel(`<div class="flex wrap">${square(i)}<div class="grow"><h2>${t}</h2><small>${p}</small></div>${buttons}</div>`)
let list=[row('Daily Study Progress Target','Target','Set your own daily study target.',B(D.goal?D.goal+' hours/day':'Not set','goals')+B('Save Target','goals','primary')),row('Appearance & Theme','Palette','Change app theme, colors, background, text, cards, logo and more.',B('Change Theme →','custom','primary')),row('Account','User',account?esc(account.email):'Guest workspace',B('Edit profile','editProfile')+B(account?'Manage account':'Log in',account?'profile':'auth:login','primary')+(account?'':B('Sign up','auth:signup'))),row('Notifications','Bell','Show overdue tasks on your dashboard',B(D.alerts?'On':'Off','alertsToggle')),row('Data & Storage','Database','This browser keeps a local copy of your study records.',B('Export Data','export:all')),row('Backup & Sync','Cloud',account?syncLabel:'Sign in for sync. JSON backups exclude PDF files.',B('Export','export:all')+B('Restore','import:all')+(!account&&localStorage.getItem('studyhub3')?B('Download previous data','legacy'):'')),row('Privacy','Shield','No automatic cloud sync. External services open only when you use their controls.',B('Clear data','clear','danger')),row('StudyHub Pro 3.0','GraduationCap','Learn · Plan · Track · Grow',B('View dashboard','go:0'))]
filters=settingsTabs
return top('Customize your StudyHub experience, appearance and preferences.',dateBtn())+tabs(settingsTabs,filter,'filter','big')+'<br><div class="col">'+list[settingsTabs.indexOf(filter)]+(filter=='Theme'||filter=='General'?list[filter=='Theme'?0:1]+row('Dashboard Information','Info','Manage study goals and roadmap progress.',B('Manage →','road'))+row('Display','Monitor','Responsive laptop, tablet and mobile layout',B('Light / Dark','mode'))+row('Clear All Settings and Dashboard','Trash2','Remove saved study data from this browser.',B('Clear All Settings and Dashboard','clear','danger')):'')+'</div>'}
function custom(){
let keys=['a','bg','text','card','nav','side','button','line','g','logo','b'],labels=['Theme Color','Background','Text Color','Card Color','Navbar','Sidebar','Buttons','Borders','Effects','Logo Color','Gradient'],symbols=['Palette','Image','Type','Layers','PanelTop','LayoutGrid','RectangleHorizontal','SquareDashed','Sparkles','GraduationCap','Blend']
let preview={...D.style},mode=D.theme,index=0
modal('🎨 Theme Customizer',`<div class="col"><p>Personalize the look and feel of StudyHub. Change colors, background, text, cards, logo and more.</p><div class="flex customTabs">${labels.map((s,i)=>'<button data-tab="'+i+'">'+icon(symbols[i])+s+'</button>').join('')}</div><div class="pair">
<section class="panel col"><b id="currentLabel"></b><div class="flex"><input type="color" id="color" style="width:4rem"><input id="hex" maxlength="7" style="width:7rem">${['#00eedd','#0085ff','#c93deb','#ff70aa','#ffbb11','#74ff04'].map(v=>'<button aria-label="'+v+'" data-swatch="'+v+'" style="background:'+v+';border-radius:50%;padding:.6rem"></button>').join('')}</div>
<b>RGB Customization</b>${['R','G','B'].map((v,i)=>'<label class="flex rgb">'+v+'<input type="range" min="0" max="255"><b style="min-width:2rem"></b></label>').join('')}
<b>Gradient Theme</b><div class="pair"><input aria-label="Start color" type="color" data-color="a"><input aria-label="End color" type="color" data-color="b"></div>
<b>Quick Presets</b><div class="flex wrap">${presets.map((t,i)=>'<button class="preset" data-preset="'+i+'" style="--color:'+(palettes[i].a||(i?'#eeeeff':'#00ffe8'))+'"><i></i>'+t+'</button>').join('')}</div></section>
<div class="col">${panel(title('Logo Color Customization','GraduationCap')+'<h2 class="brand">StudyHub <span class="cyan">Pro</span></h2><div class="pair"><label>Logo accent<input type="color" data-color="logo"></label><label>Text<input type="color" data-color="text"></label></div>')}
${panel(title('Live Preview','Monitor')+'<div class="mini"><b>StudyHub</b><hr><div class="flex"><div class="col"><span class="primary pill" style="padding:.38rem">Dashboard</span>Notes<br>Tasks<br>Resources</div><div class="grow">'+panel('Study Goal'+track(62))+panel('Progress'+track(80))+'</div></div></div>')}</div></div><div class="flex wrap">${B('Reset to Default','defaultColors','','RotateCcw')}${B('Cancel','close','end')}<button id="apply" class="primary">✓ Apply Theme</button></div></div>`,true)
function update(){
let r=document.documentElement;r.className=mode=='Light'?'light':'';r.removeAttribute('style')
Object.entries(preview).forEach(([k,v])=>r.style.setProperty('--'+k,v))
let read=k=>getComputedStyle(r).getPropertyValue('--'+k).trim()||read(k=='button'?'b':'a'),hex=read(keys[index])
$('#currentLabel').textContent=labels[index];$('#color').value=hex;$('#hex').value=hex.toUpperCase()
all('.rgb input').forEach((el,i)=>el.nextElementSibling.textContent=el.value=parseInt(hex.slice(1+i*2,3+i*2),16))
all('[data-color]').forEach(x=>x.value=read(x.dataset.color))
all('[data-tab]').forEach((x,i)=>x.className=i==index?'active':'')
}
function set(v){preview[keys[index]]=v;update()}
all('[data-tab]').forEach((el,i)=>el.onclick=()=>{index=i;update()})
all('.rgb input').forEach(el=>el.oninput=()=>set('#'+all('.rgb input').map(e=>(+e.value).toString(16).padStart(2,'0')).join('')))
$('#color').oninput=e=>set(e.target.value)
$('#hex').onchange=e=>/^#[a-f0-9]{6}$/i.test(e.target.value)?set(e.target.value):update()
all('[data-swatch]').forEach(el=>el.onclick=()=>set(el.dataset.swatch))
all('[data-color]').forEach(el=>el.oninput=()=>{preview[el.dataset.color]=el.value;update()})
all('[data-preset]').forEach(x=>x.onclick=()=>{mode=presets[x.dataset.preset];preview={...palettes[x.dataset.preset]};update()})
$('#apply').onclick=()=>{D.theme=mode;D.style=preview;save();dlg.close();render()};dlg.onclose=()=>{theme();dlg.onclose=null};update()
}
function download(name,blob){let el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),30000)}
async function openItem(k,id){let x=find(k,id);if(x.pad)return openPad(x);if(x.hasPdf)return pdfView(x);if(x.url&&/^https?:\/\//i.test(x.url))return window.open(x.url,'_blank','noopener');modal(x.title,x.hasPdf?`<iframe data-id="${x.id}" id="pdf" style="height:65vh"></iframe>`:`<div class="book">${esc(x.body)}</div>`,true);if(x.hasPdf)showPdf()}
function searchAll(q=''){modal('Search StudyHub','<input id="lookup" type="search" placeholder="Search pages, topics, tasks, notes..." value="'+esc(q)+'"><div class="list" id="results"></div>');$('#lookup').oninput=e=>{let s=e.target.value.toLowerCase();$('#results').innerHTML=names.map((n,i)=>n.toLowerCase().includes(s)?B(n,'go:'+i,'item',glyph[i]):'').join('')+keys.filter(Boolean).map(k=>D[k].filter(x=>(x.title+' '+x.subject+' '+(x.body||'')).toLowerCase().includes(s)).slice(0,6).map(x=>B(labels[k]+' · '+x.title,'show:'+k+':'+x.id,'item')).join('')).join('')||none};$('#lookup').oninput({target:$('#lookup')});$('#lookup').focus();$('#lookup').setSelectionRange(q.length,q.length);$('#search').value=''}
function backup(){modal('Backup & Sync',`<div class="col"><p>JSON backups exclude PDFs and Writing Pad drawings. Sign in for account sync.</p><small class="syncState">${esc(syncLabel)}</small>${account?B("Sync now","sync"):""}<p></p>${B('Export all records','export:all') }${B('Restore backup','import:all')}${page==1?B('Export syllabus JSON','export:topics'):''}</div>`)}
function importData(k){form('Import '+k,field('file','StudyHub JSON file','','file','accept=".json" required'),async({file})=>{let data=JSON.parse(await file.text()),rows=k=='all'?data:{[k]:data}
if(!Object.keys(rows).every(key=>Object.hasOwn(base,key)||['timer','temp','saved','model','vertical'].includes(key)))throw Error('Invalid backup.')
if(k=='all'&&!Object.keys(base).every(key=>Object.hasOwn(data,key)))throw Error('Incomplete backup.')
for(let key of Object.keys(base))if(Array.isArray(base[key])&&(k=='all'||k==key)){
if(!Array.isArray(rows[key]))throw Error('Invalid list.')
if([...keys.filter(Boolean),'sessions','attempts','chats'].includes(key)){
 for(let rec of rows[key]){
 if(!rec||typeof rec!=='object'||typeof rec.title!=='string'&&key!='sessions')throw Error('Invalid record.')
 if(key=='chats'){if(!Array.isArray(rec.messages))throw Error('Invalid chat.');continue}
 if(!/^\d{4}-\d{2}-\d{2}$/.test(rec.date)&&key!='topics')throw Error('Invalid record date.')
 if(key!='attempts'&&typeof rec.subject!='string')throw Error('Invalid subject.')
 if(key=='projects'&&typeof rec.tags!='string')rec.tags=''
 if(key=='tasks'&&typeof rec.time!='string')rec.time='09:00'
 }
}
for(let x of rows[key]){if(!x||typeof x!='object'){if(key=='steps'?!Number.isFinite(x):typeof x!='string')throw Error('Invalid value.');continue}
if(key!='attempts'&&!/^[a-z0-9-]+$/i.test(x.id))throw Error('Invalid record.')
for(let [prop,v] of Object.entries(x))if(prop==='history'&&Array.isArray(v)&&v.every(e=>/^\d{4}-\d\d-\d\d$/.test(e?.date)&&Number.isFinite(e.value)))continue;else if(!['title','body','subject','tags','group','tag','playlist','url','messages','level','kind'].includes(prop)&&!/^[-+%:°\w .]*$/.test(String(v)))throw Error('Invalid field.')
}}
if(k=='all'&&(!data.style||typeof data.style!='object'||!Number.isFinite(data.goal)||!Number.isFinite(data.monthly)||data.temp&& !/^-?[0-9]+°C$/.test(data.temp)))throw Error('Invalid settings.')
if(rows.style&&!Object.entries(rows.style).every(([key,v])=>/^[a-z]+$/.test(key)&&/^#[a-f0-9]{6}$/i.test(v)))throw Error('Invalid theme.')
if(k=='all'){
for(let key of ['road','groups','categories','subjects','playlists','folders'])if(rows[key].some(x=>typeof x!='string'))throw Error('Bad group data.')
if(rows.road.length!==rows.steps.length||rows.steps.some(x=>!Number.isFinite(x)))throw Error('Invalid progress.')
if(typeof rows.name!='string'||typeof rows.theme!='string')throw Error('Invalid profile.')
}
if(k=='all'&&!['Midnight','Light','Ocean','Forest','Sunset','Purple'].includes(rows.theme))throw Error('Invalid theme.')
if(rows.model&&!['Smart (Auto)','GPT Mode','Gemini Mode'].includes(rows.model))throw Error('Unknown model.')
if(!confirm('Replace current '+k+' records?'))return false
if(k=='all'){D=rows;if(account)D.name=account.displayName||'Student'}else D[k]=data
if(k=='topics')D.subjects=[...new Set(data.map(x=>x.subject))]
go(0)},'Restore')}
async function act(c){
let [a,k,id]=c.split(':'),x=id&&Array.isArray(D[k])?find(k,id):null
switch(a){
case 'roadmapPDF':return roadmapImport()
case 'fullPDF':return pdfView(x,true)
case 'replacePad':pad=null;return openPad(x)
case 'pdfSize':return expandPDF()
case 'resourcePDF':return editor('resources',null,{type:'PDF'})
case 'pad':return padAction(k)
case 'localAI':return installAI()
case 'go':return go(k)
case 'menu':return $('aside').classList.toggle('open')
case 'close':return dlg.close()
case 'new':return editor(k,null,k==='resources'&&types.includes(filter)?{type:filter}:page==13&&chosen?{date:chosen}:{})
case 'edit':return editor(k,id)
case 'show':go(keys.indexOf(k));if(k=='notes'){chosen=id;render()}else editor(k,id);return
case 'select':chosen=id;if(x?.pad)return openPad(x);if(x?.hasPdf){render();return pdfView(x)}break
case 'weekly':view='';break
case 'range':view='range';filter='All';break
case 'metric':metric=+k;break
case 'week':week=k;detail='';break
case 'detail':detail=detail===k?'':k;break
case 'monthView':view='';break
case 'weekView':view='week';break
case 'slide':{let d=chosen||today;if(view==='week')chosen=shift(d,+k*7);else{let dt=new Date(d.slice(0,8)+'01T12:00');dt.setMonth(dt.getMonth()+Number(k));chosen=dt.toLocaleDateString('sv-SE')}break}
case 'focus':{focusMode=!focusMode;document.body.classList.toggle('focused',focusMode);try{if(focusMode)await document.documentElement.requestFullscreen();else if(document.fullscreenElement)await document.exitFullscreen()}catch{}return syncFocus()}
case 'dropSubject':return modal('Delete subject?', '<p>'+esc(cat)+' and its syllabus topics will be removed. Study logs will remain.</p>'+B('Cancel','close')+B('Delete','removeSubject','danger'))
case 'removeSubject':D.subjects=D.subjects.filter(s=>s!==cat);D.topics=D.topics.filter(x=>x.subject!==cat);cat=D.subjects[0]||'';dlg.close();break
case 'delete':return modal('Delete '+labels[k]+'?', '<p>'+esc(x.title)+'</p>'+B('Cancel','close')+B('Delete','remove:'+k+':'+id,'danger'))
case 'clearTimer':D.timer=null;dlg.close();break

case 'remove':D[k]=D[k].filter(t=>t.id!=id);if(x.hasPdf)await fileStore('delete',id);if(x.pad){await fileStore('delete','ink:'+id);if(pad?.id===id)pad=null}dlg.close();break
case 'check':if(k!=='topics'&&!x.history&&x.date<today)x.history=[{date:x.date,value:x.status==='Completed'?100:0,legacy:true}];if(k=='topics'){x.status=x.status=='Completed'?'Pending':'Completed';save();render();return}x.status=x.status=='Completed'?'Pending':'Completed';logChange(k,x);if(k=='revision')x.last=today;break
case 'fav':x.fav=!x.fav;break
case 'group':cat=groupList[k];if(page!=6)filter='All';break
case 'groupAdd':return addGroup(k)
case 'taskGroup':cat='';filter=k;break
case 'layout':view=view?'':'grid';break
case 'filter':filter=filters[k];break
case 'period':if(+k==3)return form('Custom date range',field('from','From',day(-6),'date','required')+field('to','To',today,'date','required'),v=>{let diff=(Date.parse(v.to)-Date.parse(v.from))/86400000;if(diff<0||diff>3650)throw Error('Select up to ten years, with the end after the start.');rangeEnd=v.to;period=diff+1})
period=[7,30,90][k];rangeEnd=today;break
case 'tag':$('#local').value=c.slice(4);$('#local').dispatchEvent(new Event('input',{bubbles:true}));return
case 'sync':if(channel){reportSync('Syncing…');queueSync(true);return toast('Checking cloud records…')}D=JSON.parse(localStorage.getItem(dataKey))||D;toast('Guest data is local. Sign in for account sync.');break
case 'sortSubjects':D.subjects.reverse();break
case 'renameSubject':if(!cat)return addGroup('subjects');return form('Edit Subject',field('name','Subject name',cat,'text','required'),v=>{if(v.name!=cat&&D.subjects.includes(v.name))throw Error('Subject already exists');for(let key of keys.filter(Boolean))D[key].forEach(x=>{if(x.subject==cat)x.subject=v.name});D.subjects[D.subjects.indexOf(cat)]=v.name;cat=v.name})
case 'road':return form('Learning roadmap',D.road.map((s,i)=>'<div class="flex">'+field('m'+i,'Milestone',s,'text','maxlength="45"')+field('s'+i,'Progress (%)',D.steps[i],'number','min="0" max="100" required')+'</div>').join('')+field('add','New milestones, one per line','','area')+'<small>Clear a milestone name to remove that row.</small>',v=>{let pairs=D.road.map((s,i)=>[v['m'+i].trim(),+v['s'+i]]).concat(v.add.split('\n').map(s=>[s.trim().slice(0,45),0])).filter(x=>x[0]);D.road=pairs.map(x=>x[0]);D.steps=pairs.map(x=>x[1])})
case 'month':month+=+k;break
case 'date':if(page==13)chosen=k;else return modal('Schedule',schedule(k));break
case 'onDate':return editor('tasks',null,{date:k})
case 'cards':{let list=D.revision.filter(x=>!cat||x.subject==cat),i=Number(k)||0;if(!list.length)return toast('Add a revision topic.');let t=list[i];return modal('Flashcards · '+(i+1)+' / '+list.length,`<div class="col"><h1>${esc(t.title)}</h1><details><summary>Reveal answer</summary><p>${esc(t.body||t.subject)}</p></details>${B('Next','cards:'+((i+1)%list.length),'primary')}</div>`)}
case 'upload':editor('notes');$('dialog input[type=file]').onchange=e=>{$('dialog input[name=title]').value=e.target.files[0]?.name||''};$('dialog input[type=file]').click();return
case 'open':return openItem(k,id)
case 'share':await navigator.clipboard.writeText(x.url||x.title+'\n'+x.body);return toast('Copied to clipboard.')
case 'download':return download(x.title+(x.hasPdf?'.pdf':'.txt'),x.hasPdf?await fileStore('get',id):new Blob([x.body],{type:'text/plain'}))
case 'print':all('details').forEach(t=>t.open=true);return window.print()
case 'backup':return backup()
case 'export':return download('StudyHub-'+k+'.json',new Blob([JSON.stringify(k=='all'?D:D[k],null,2)],{type:'application/json'}))
case 'import':return importData(k)
case 'csv':{let first=new Date(rangeEnd+'T12:00');first.setDate(first.getDate()-period+1);let from=first.toLocaleDateString('sv-SE');return download('StudyTime.csv',new Blob(['Date,Subject,Minutes\n'+D.sessions.filter(x=>x.date>=from&&x.date<=rangeEnd).map(x=>[x.date,'"'+x.subject.replace(/^[=+@-]/,"'").replaceAll('"','""')+'"',x.minutes].join(',')).join('\n')],{type:'text/csv'}))}
case 'projectList':D.vertical=!D.vertical;break
case 'projectShare':return modal('Copy a project link or description',D.projects.map(x=>B(x.title,'share:projects:'+x.id,'item','Copy')).join(''))
case 'github':return form('Import a public GitHub project',field('path','Owner / repository','','text','placeholder="owner/repository" required pattern="[A-Za-z0-9._\\x2d]+/[A-Za-z0-9._\\x2d]+"'),async v=>{let r=await fetch('https://api.github.com/repos/'+v.path);if(!r.ok)throw Error('Check the repository or API limit.');let p=await r.json();if(!dlg.open)return false;D.projects.unshift({id:uid(),date:today,title:p.name,body:p.description||'',url:p.html_url,tags:p.language||'Code',progress:0,subject:'Projects',kind:'My Projects',level:'Intermediate'});filter='All'},'Import')
case 'idea':case 'challenge':return editor('projects',null,{title:['Science Quiz App','Campus Task Manager','Exam Tracker','Circuit Simulator','Interview Flashcards','IoT Dashboard','Memory Game','Pomodoro Timer'][+k||0],kind:a=='challenge'?'Challenges':'My Projects',body:'Build a working prototype, test on mobile and add a README.'})
case 'playlist':cat=D.playlists[k];filter='All';break
case 'saved':D.saved=!D.saved;break
case 'play':return play(k)
case 'startQuiz':return startQuiz()
case 'trivia':return trivia()
case 'answer':if(quiz.response!=null)return;quiz.response=+k;if(quiz.list[quiz.i].options[k]==quiz.list[quiz.i].answer)quiz.score++;break
case 'next':quiz.response=null;if(++quiz.i>=quiz.list.length){let {score,title,list}=quiz;D.attempts.unshift({score,title,total:list.length,date:today});quiz=null;modal('Quiz complete',`<div class="center"><strong>${score} / ${list.length}</strong><br>${percent(score,list.length)}% accuracy</div>`)}break
case 'toggleTimer':if(D.timer&&elapsed()>=D.timer.goal*60000)return tick();D.timer={date:D.timer?.date||today,hour:D.timer?.hour??new Date().getHours(),start:D.timer?.start?0:Date.now(),ms:elapsed(),subject:$('#timerSub').value,goal:+$('#duration').value,topic:$('#topicName').value.trim()};break
case 'resetTimer':return modal('Reset timer?',B('Cancel','close')+B('Reset','clearTimer','danger'))
case 'finishTimer':if(!D.timer||!D.timer.goal||elapsed()<D.timer.goal*60000)return toast('Complete your focus goal first.');D.timer.ms=elapsed();D.timer.start=0;save();render();return editor('sessions',null,{fromTimer:true,date:D.timer.date||today,subject:D.timer.subject,title:D.timer.topic||'Focus session',minutes:D.timer.goal,hour:D.timer.hour??new Date().getHours()})
case 'mode':D.style={};D.theme=D.theme=='Light'?'Midnight':'Light';break
case 'custom':return custom()
case 'defaultColors':$('[data-preset="0"]').click();return
case 'profile':return profileMenu()
case 'auth':return authPage(k,$('#authForm')?.elements.email.value||account?.email||'')
case 'editProfile':return editProfile()
case 'accountSettings':go(11);filter='Account';return render()
case 'verify':await account.sendEmailVerification();dlg.close();return toast('Verification email sent. Refresh after verifying.')
case 'logout':await auth.signOut();if(account)switchUser(null);return toast('Logged out. Guest workspace restored.')
case 'goals':return form('Study goals',field('goal','Daily hours',D.goal||'','number','required min="1" max="24"')+field('monthly','Monthly hours',D.monthly||'','number','required min="1" max="744"'),v=>{D.goal=+v.goal;D.monthly=+v.monthly})
case 'alertsToggle':D.alerts=!D.alerts;break
case 'alerts':return modal('Notifications',D.alerts?D.tasks.filter(x=>x.date<=today&&x.status!='Completed').map(x=>B(fmt(x.date)+' · '+x.title,'edit:tasks:'+x.id,'item','Bell')).join('')||'You’re all caught up.':'Reminders are off.')
case 'clear':{
if(!confirm('Clear all study records, PDFs and preferences from this workspace and synced devices? This cannot be undone.'))return
pad=null;let name=D.name;if(db){db.close();db=null}
await new Promise((ok,no)=>{let req=indexedDB.deleteDatabase(pdfKey);req.onsuccess=ok;req.onerror=()=>no(req.error);req.onblocked=()=>toast('Close other StudyHub tabs to finish clearing PDFs.')})
D=structuredClone(base);D.name=name;localStorage.removeItem(dataKey+'.location');localStorage.removeItem(dataKey+'.manualCity');sessionStorage.removeItem(dataKey+'.lastWeather');resetWeather();save();return go(0)}
case 'legacy':return download('StudyHub-previous-workspace.json',new Blob([localStorage.getItem('studyhub3')],{type:'application/json'}))
case 'weather':return weatherDialog()
case 'locate':localStorage.removeItem(dataKey+'.manualCity');localStorage.setItem(dataKey+'.location','gps');weatherState.reading=null;weatherState.place=null;return requestWeather('gps')
case 'refreshWeather':{let pref=localStorage.getItem(dataKey+'.location');return pref&&pref!=='gps'?requestWeather('city',JSON.parse(pref)):requestWeather('gps')}
case 'city':localStorage.setItem(dataKey+'.manualCity','1');return requestWeather('city',weatherState.results[k])
case 'models':return modal('AI Models',modelButtons())
case 'model':D.model=['Smart (Auto)','GPT Mode','Gemini Mode'][k];dlg.close();break
case 'chat':chosen=k;break
case 'prompt':if([2,17].includes(+k))return go(5);if(+k==13)return go(4);if([6,8,9,10,18,19].includes(+k))return modal(tools[k],'<p>Media extraction requires an external AI service. Upload your file or transcript there directly.</p><br><a href="https://chatgpt.com/" target="_blank" rel="noopener">Open ChatGPT ↗</a>');if([1,11].includes(+k))return editor('notes');$('#question').value=tools[k]+': ';$('#question').focus();return
case 'attach':return modal('Insert a note',D.notes.map(x=>B(x.title,'insert:'+x.id,'item')).join('')||none)
case 'insert':$('#question').value=find('notes',k).body;return dlg.close()
case 'mic':{let S=window.SpeechRecognition||window.webkitSpeechRecognition;if(!S)return toast('Voice input is unavailable.');let s=new S();s.lang='en-IN';s.onresult=e=>$('#question').value=e.results[0][0].transcript;s.onerror=()=>toast('Voice input unavailable.');return s.start()}
}
save();render()}
document.addEventListener('click',e=>{let el=e.target.closest('[data-do]');if(el)act(el.dataset.do).catch(err=>toast(err.message))})
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();searchAll()}if(e.key=='Escape')$('aside').className=''})
document.addEventListener('input',e=>{if(e.target.id=='local'){let s=e.target.value.toLowerCase();all('.searchable').forEach(x=>x.style.display=x.textContent.toLowerCase().includes(s)?'':'none');if(page==1)all('details').forEach(x=>x.open=true)}})
document.addEventListener('change',e=>{let t=e.target;if(t.id=='sorter')sort=t.value;else if(t.id=='subject')cat=t.value;else if(t.dataset.proj!=null){if(t.dataset.proj==0)cat=t.value;else if(t.dataset.proj==1)view=t.value;else sort=t.value}else return;render()})
document.addEventListener('submit',e=>{e.preventDefault();if(!['quick','ask','resource'].includes(e.target.id))return;if(e.target.id=='ask')return ask($('#question').value);let x=Object.fromEntries(new FormData(e.target));if(!x.title.trim())return toast('Enter a title.');if(e.target.id=='quick')D.tasks.unshift({id:uid(),...x,duration:+x.duration,history:[{date:today,value:0}],tag:'Study',time:'09:00',status:'Pending'});else if(e.target.id=='resource')D.resources.unshift({id:uid(),date:today,tags:'',...x});cat='';filter='All';D.saved=false;chosen='';save();render()})
// Location stays in memory. Only rounded coordinates go to the forecast service.
const weatherState={place:null,reading:null,busy:false,error:'',seq:0,results:[]}
function weatherIcon(code,daytime){
 if(code===0)return daytime?'Sun':'Moon'
 if(code<=3)return code===3?'Cloud':daytime?'CloudSun':'CloudMoon'
 if(code<=48)return 'CloudFog'
 if(code>=95)return 'CloudLightning'
 if((code>=71&&code<=77)||code===85||code===86)return 'Snowflake'
 return 'CloudRain'
}
function weatherText(code){
 if(code===0)return 'Clear'
 if(code<=3)return ['','Mostly clear','Partly cloudy','Overcast'][code]
 if(code<=48)return 'Fog'
 if(code>=95)return 'Thunderstorms'
 if(code>=71&&code<=77||code===85||code===86)return 'Snow'
 return code<60?'Drizzle':'Rain'
}
function weatherInner(){
 let {place,reading:r,busy,error}=weatherState
 let stale=r&&(Date.now()-r.at>1200000||error)
 return icon(busy?'LoaderCircle':r?weatherIcon(r.weather_code,r.is_day):'CloudSun')+`<div><b>${busy?'Updating…':r?Math.round(r.temperature_2m)+'°C':error?'Retry':'Weather'}</b><small class="ellipsis">${esc(stale?(place?.name||'')+' · Last '+new Date(r.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):place?.name||'Set location')}</small></div>`
}
async function placeLabel(latitude,longitude){
 const pin='GPS · '+latitude.toFixed(3)+'°, '+longitude.toFixed(3)+'°'
 try{
 let data=await weatherJSON('https://photon.komoot.io/reverse?'+new URLSearchParams({lat:latitude,lon:longitude,lang:'en',limit:5}))
 let places=data.features.map(f=>f.properties)
 let village=places.find(a=>['village','hamlet'].includes(a.osm_value))
 let a=village||places.find(a=>a.district||a.locality||a.city)
 let name=village?.name||a?.locality||a?.district||a?.city
 if(name&&name!==a.county)return [...new Set([name,a.county||a.city].filter(Boolean))].join(', ')
 }catch{}
 try{
 let d=await weatherJSON('https://api.bigdatacloud.net/data/reverse-geocode-client?'+new URLSearchParams({latitude,longitude,localityLanguage:'en'}))
 let areas=d.localityInfo?.administrative||[],district=areas.find(a=>/district/i.test(a.description||'')||/ district$/i.test(a.name||''))?.name?.replace(/ district$/i,'')
 let name=areas.find(a=>/village|hamlet/i.test(a.description))?.name||d.locality
 if(name&&name!==district&&name!==d.city)return [name,district||d.city].filter(Boolean).join(', ')
 }catch{}
 return pin
}
function paintWeather(){if($('#sky'))$('#sky').innerHTML=sky()
 let el=$('.weather');if(el)el.innerHTML=weatherInner()
 if(!dlg.open||!$('#weatherInfo'))return
 let {place,reading:r,busy,error,results}=weatherState
 $('#weatherInfo').innerHTML=(busy?'<p role="status">Getting the latest weather…</p>':'')+(error?'<p role="alert" class="danger">'+esc(error)+'</p>':'')+(r?`<div class="weatherData"><div class="flex">${icon(weatherIcon(r.weather_code,r.is_day))}<strong>${Math.round(r.temperature_2m)}°C</strong><div>${esc(place.name)}<br>${weatherText(r.weather_code)}</div></div><div class="flex between wrap"><span>Feels like ${Math.round(r.apparent_temperature)}°C</span><span>Humidity ${r.relative_humidity_2m}%</span><span>Wind ${r.wind_speed_10m} km/h</span></div><small>${place.gps?'GPS ±'+place.accuracy+' m · ':''}${place.latitude}°, ${place.longitude}°</small><small>${error?'Last successful update':'Updated'} · ${new Date(r.at).toLocaleString()}</small></div>`:'')
 $('#cityMatches').innerHTML=results.map((x,i)=>B(x.name,'city:'+i,'item','MapPin')).join('')
 all('#weatherForm button, [data-do="locate"], [data-do="refreshWeather"]').forEach(x=>x.disabled=busy)
}
function weatherDialog(){
 modal('Local weather',`<div class="col"><div id="weatherInfo" aria-live="polite"></div><div class="flex">${B('Use current location','locate','primary grow','LocateFixed')}${weatherState.reading||localStorage.getItem(dataKey+'.location')?B('Refresh','refreshWeather','','RefreshCw'):''}</div><form id="weatherForm" class="flex"><input id="cityName" aria-label="Village or city" required minlength="2" maxlength="80" placeholder="Village, district or city"><button>Search</button></form><div id="cityMatches" class="list"></div><small>For village forecasts, search by village and district if GPS is approximate. Open-Meteo provides a regional grid estimate. Searches and rounded coordinates may reach Open-Meteo, Photon (© OpenStreetMap contributors) and BigDataCloud. Automatic updates run every 15 minutes while this tab is active.</small><a href="https://open-meteo.com/" rel="noopener" target="_blank" class="plain cyan">Weather by Open-Meteo ↗</a></div>`)
 $('#weatherForm').onsubmit=e=>{e.preventDefault();e.stopPropagation();requestWeather('search',$('#cityName').value.trim())};paintWeather()
}
async function weatherJSON(url){
 let response=await fetch(url,{signal:AbortSignal.timeout?.(url.includes('forecast')?13000:5500),referrerPolicy:'no-referrer'})
 if(!response.ok)throw Error('forecast')
 return response.json()
}
async function requestWeather(mode,value){
 let w=weatherState;if(w.busy)return
 let seq=++w.seq;w.busy=true;w.error='';w.results=[];paintWeather()
 try{
 if(mode==='search'){
 let matches=[]
 try{
 let data=await weatherJSON('https://photon.komoot.io/api/?limit=12&lang=en&q='+encodeURIComponent(value))
 for(let f of data.features){
 let a=f.properties,[longitude,latitude]=f.geometry.coordinates
 if(!a.name||!['city','district','locality','village','hamlet','town'].includes(a.type)&&a.osm_key!=='place')continue
 matches.push({name:[...new Set([a.name,a.county||a.city,a.state,a.country].filter(Boolean))].join(', '),latitude,longitude})
 }
 }catch{}
 if(!matches.length){
 let data=await weatherJSON('https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name='+encodeURIComponent(value))
 matches=(data.results||[]).map(p=>({name:[p.name,p.admin2,p.admin1,p.country].filter(Boolean).join(', '),latitude:p.latitude,longitude:p.longitude}))
 }
 if(seq!==w.seq)return
 w.results=matches
 w.results=w.results.filter((x,i,list)=>list.findIndex(p=>p.name==x.name)===i);if(!w.results.length)w.error='No matches. Try a nearby town.'
 return
 }
 let p=value||w.place
 if(mode==='gps'){
 if(!navigator.geolocation||!window.isSecureContext)throw {code:2}
 let {coords}=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{timeout:18000,maximumAge:0,enableHighAccuracy:true}))
 p={latitude:coords.latitude,longitude:coords.longitude,accuracy:Math.round(coords.accuracy),name:'Finding place…',gps:true}
 }
 if(!p||seq!==w.seq)return
 let latitude=+p.latitude.toFixed(3),longitude=+p.longitude.toFixed(3)
 let label=p.gps?placeLabel(latitude,longitude):null;let data=await weatherJSON('https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude,longitude,current:'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',daily:'sunrise,sunset',timezone:'auto'}))
 if(label){let name=await label;p={...p,name}};if(seq!==w.seq)return
 let r=data.current
 if(!r||!['temperature_2m','relative_humidity_2m','apparent_temperature','weather_code','wind_speed_10m','is_day'].every(k=>Number.isFinite(r[k])))throw Error('forecast')
 w.place={...p,latitude,longitude};w.reading={...r,offset:data.utc_offset_seconds||0,rise:data.daily?.sunrise?.[0]?.slice(11,16),set:data.daily?.sunset?.[0]?.slice(11,16),at:Date.now()}
 localStorage.setItem(dataKey+'.location',p.gps?'gps':JSON.stringify(w.place));try{sessionStorage.setItem(dataKey+'.lastWeather',JSON.stringify({name:w.place.name,reading:w.reading,gps:!!p.gps}))}catch{}
 if(dlg.open&&$('#weatherInfo'))weatherDialog()
 }catch(e){if(seq!==w.seq)return
 w.error=e.code===1?'Location permission is off. Allow it in browser settings or search for a city.':e.code===2||e.code===3?'Location unavailable. Try again or search by city.':'Weather service unavailable. Check your connection and retry.'
 }finally{if(seq===w.seq){w.busy=false;paintWeather()}}
}
async function autoWeather(){
 if(document.hidden||weatherState.busy)return
 let key=dataKey,pref=localStorage.getItem(dataKey+'.location'),mode
 try{mode=(await navigator.permissions.query({name:'geolocation'})).state}catch{}
 if(key!==dataKey||weatherState.busy||document.hidden)return
 if(!weatherState.reading&&pref&&pref!=='gps'&&localStorage.getItem(key+'.manualCity'))try{
 let last=JSON.parse(sessionStorage.getItem(key+'.lastWeather'))
 if(last&&!last.gps&&last.name===JSON.parse(pref).name&&Date.now()-last.reading.at<21600000){weatherState.reading=last.reading;weatherState.place=JSON.parse(pref);paintWeather()}
 }catch{}
 if(weatherState.reading&&Date.now()-weatherState.reading.at<900000&&!weatherState.error&&(mode!=='granted'||weatherState.place?.gps||localStorage.getItem(key+'.manualCity')))return
 if(mode==='granted'&&(!pref||pref==='gps'||!localStorage.getItem(dataKey+'.manualCity')))return requestWeather('gps')
 if(pref==='gps'&&mode!=='denied')return requestWeather('gps')
 if(pref&&pref!=='gps'&&localStorage.getItem(key+'.manualCity')){try{return requestWeather('city',JSON.parse(pref))}catch{}}
 if(mode==='denied'){weatherState.error='Location permission is off. Allow location in your browser or search for a city.';paintWeather()}
}





function resetWeather(){Object.assign(weatherState,{seq:weatherState.seq+1,results:[],reading:null,error:'',place:null,busy:false});autoWeather()}
setInterval(autoWeather,900000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){autoWeather();updateDay()}})

const studyHubFirebaseConfig = {
  apiKey: "AIzaSyDfm1l5ZKLRB9T03IaEnc479VjW9DBVDjI",
  authDomain: "studyhub-7c95b.firebaseapp.com",
  projectId: "studyhub-7c95b",
  storageBucket: "studyhub-7c95b.firebasestorage.app",
  messagingSenderId: "347406033560",
  appId: "1:347406033560:web:697df5b70c514568efe6ed"
};

let auth,authLoading,account=null,photo='',registration=false,profileWarning='',cloudInit
const photoOK=s=>typeof s=='string'&&/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(s)&&s.length<950000
function avatar(){return photoOK(photo)?`<img class="avatar" src="${photo}" alt="">`:account?`<span class="avatar initials">${esc(D.name.slice(0,1).toUpperCase())}</span>`:icon('CircleUserRound')}
function paintProfile(){
 let p=$('.profile');if(!p)return
 p.innerHTML=avatar()+`<span class="userName ellipsis">${esc(account?D.name:'Log in')}</span>`+icon('ChevronDown')
 p.setAttribute('aria-label',account?'Profile settings':'Log in or sign up')
}
function sdk(name){return new Promise((ok,no)=>{
 let script=document.createElement('script');script.src='https://www.gstatic.com/firebasejs/10.14.1/firebase-'+name+'-compat.js'
 script.onload=ok;script.onerror=()=>{script.remove();no(Error('Firebase could not load. Check your internet connection and allow gstatic.com.'))}
 document.head.append(script)
})}
async function cloud(){
 if(!window.firebase?.firestore){if(!cloudInit)cloudInit=sdk('firestore').catch(e=>{cloudInit=null;throw e});await cloudInit}
 return firebase.firestore()
}
function initAuth(){
 if(authLoading)return authLoading
 authLoading=(async()=>{
 if(!window.firebase)await sdk('app')
 if(!firebase.apps.length)firebase.initializeApp(studyHubFirebaseConfig)
 if(!firebase.auth)await sdk('auth')
 auth=firebase.auth()
 await new Promise((resolve,reject)=>auth.onAuthStateChanged(user=>{
 profileWarning='';if(!registration&&account?.uid!==user?.uid)switchUser(user)
 resolve()
 },reject))
 })().catch(e=>{authLoading=null;throw e})
 return authLoading
}
function switchUser(user){
 if(db){db.close();db=null}
 if(pdfSrc){URL.revokeObjectURL(pdfSrc);pdfSrc=null}
 pad=null;account=user;dataKey=user?'studyhub4.'+user.uid:'studyhub4';pdfKey=user?'studyhub4-files.'+user.uid:'studyhub4-files'
 photo=localStorage.getItem(dataKey+'.avatar')||'';profileWarning=''
 D=JSON.parse(localStorage.getItem(dataKey)||'null')||structuredClone(base)
 if(user)D.name=user.displayName||user.email?.split('@')[0].slice(0,15)||'Student'
 startSync(user);period=7;rangeEnd=today;save();go(0);resetWeather()
 if(user)readProfile(user)
}
async function readProfile(user){
 let key=dataKey
 try{
 let ref=(await cloud()).collection('users').doc(user.uid),doc=await ref.get()
 if(key!=dataKey||!doc.exists)return
 let info=doc.data(),src=info.photoData??info.photo
 if(photoOK(src)||src===''){photo=src;localStorage.setItem(dataKey+'.avatar',photo)}
 if(!user.displayName&&info.name){D.name=String(info.name).slice(0,15);save();if(!page&&!dlg.open)render()}
 paintProfile()
 }catch{if(key==dataKey)profileWarning='Cloud profile unavailable. Check Firestore permissions.'}
}
function authMessage(e){return ({
 'auth/invalid-email':'Check your email address.',
 'auth/invalid-credential':'Check your email and password.',
 'auth/wrong-password':'Check your email and password.',
 'auth/user-not-found':'Check your email and password.',
 'auth/email-already-in-use':'This address is already registered. Try logging in.',
 'auth/weak-password':'Choose a stronger password.',
 'auth/network-request-failed':'Cannot connect to Firebase. Check your network.',
 'auth/operation-not-allowed':'Enable Email/Password sign-in in Firebase Authentication.',
 'auth/too-many-requests':'Too many requests. Please try again later.',
 'auth/unauthorized-domain':'Authorize this website domain in Firebase Authentication.',
 'auth/invalid-api-key':'Firebase configuration unavailable.',
 'auth/user-disabled':'This account is disabled.'
})[e.code]||e.message||'Please try again.'}
function profileMenu(){
 modal('My account',`<div class="col"><div class="flex userHero">${avatar()}<div class="grow"><h2>${esc(D.name)}</h2><p class="ellipsis">${esc(account?.email||'Guest workspace')}</p><small>${account?(account.emailVerified?'Email verified':'Email not verified'):'Study records are saved in this browser.'}</small></div></div>
 ${!account?'<div class="pair">'+B('Log in','auth:login','primary','LogIn')+B('Sign up','auth:signup','','UserPlus')+'</div>':''}
 ${B(account?'Edit profile':'Edit guest profile','editProfile','item','UserRoundPen')}
 ${B('Account settings','accountSettings','item','Settings')}
 ${account&&!account.emailVerified?B('Send verification email','verify','item','MailCheck'):''}
 ${B(account?'Reset password':'Forgot password?','auth:reset','item','KeyRound')}
 ${account?B('Log out','logout','danger','LogOut'):''}
 ${account?'<small class="syncState">'+esc(syncLabel)+'</small>'+B('Sync now','sync','item','RefreshCw'):''}<small>${esc(profileWarning||'Guest records stay separate from your signed-in account.')}</small></div>`)
}
function authPage(mode,email=''){
 let signup=mode=='signup',reset=mode=='reset',heading=signup?'Create account':reset?'Reset password':'Welcome back'
 modal(heading,`<form id="authForm" class="col"><img class="loginLogo" src="art/study.webp" alt="StudyHub"><p class="center small">${reset?'Request a password reset link by email.':signup?'Create your personal StudyHub workspace.':'Log in to your StudyHub account.'}</p>
 ${signup?field('name','Display name','','text','minlength="2" maxlength="15" required autocomplete="nickname" placeholder="2–15 characters"'):''}
 ${field('email','Email address',email,'email','autocomplete="email" required placeholder="you@example.com"')}
 ${reset?'':`<div class="pass">${field('password','Password','','password','required autocomplete="'+(signup?'new-password':'current-password')+'" '+(signup?'minlength="8" placeholder="At least 8 characters"':'placeholder="Your password"'))}<button type="button" aria-label="Show password" class="plain" id="eye">${icon('Eye')}</button></div>`}
 ${mode=='login'?B('Forgot password?','auth:reset','plain cyan end'):''}
 <small role="status" id="authStatus"></small><button class="primary">${reset?'Send reset link':signup?'Create account':'Log in'}</button>
 ${B(mode=='login'?'New here? Sign up':'Back to login',mode=='login'?'auth:signup':'auth:login','plain cyan')}
 <small class="center">Email sign-in via Firebase · Study files stay on this device</small></form>`)
 let form=$('#authForm'),status=$('#authStatus'),eye=$('#eye')
 if(eye)eye.onclick=()=>{let p=form.elements.password,show=p.type=='password';p.type=show?'text':'password';eye.innerHTML=icon(show?'EyeOff':'Eye');eye.setAttribute('aria-label',show?'Hide password':'Show password')}
 form.onsubmit=async e=>{
 e.preventDefault();e.stopPropagation()
 let email=form.elements.email.value.trim(),name=form.elements.name?.value.trim(),submitter=form.querySelector('.primary')
 if(signup&&name.length<2){status.textContent='Enter at least two characters.';return}
 if(submitter.disabled)return
 submitter.disabled=true;status.textContent='Connecting…'
 try{
 await initAuth()
 if(!form.isConnected||!dlg.open)return
 if(reset){await auth.sendPasswordResetEmail(email);status.textContent='If the address is registered, check your inbox and spam folder.';return}
 if(signup){
 registration=true
 let {user}=await auth.createUserWithEmailAndPassword(email,form.elements.password.value)
 try{await user.updateProfile({displayName:name})}finally{switchUser(user)}
 toast('Your account is ready.')
 }else{
 let {user}=await auth.signInWithEmailAndPassword(email,form.elements.password.value)
 if(account?.uid!==user.uid)switchUser(user)
 dlg.close();toast('Signed in.')
 }
 }catch(err){status.textContent=authMessage(err);if(!dlg.open)toast(authMessage(err))}finally{registration=false;submitter.disabled=false}
 }
}
async function avatarData(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Choose a JPG, PNG or WebP smaller than 8 MB.')
 let image=await createImageBitmap(file),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=canvas.height=240;let side=Math.min(image.width,image.height)
 ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,240,240);image.close()
 return canvas.toDataURL('image/jpeg',.8)
}
function editProfile(){
 let next=photo,key=dataKey,person=account
 modal('Edit profile',`<form class="col" id="editPerson"><div class="flex userHero"><div id="face">${avatar()}</div><label class="grow">Change photo<input type="file" id="portrait" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="plain" id="removeFace">Remove</button></div>${field('name','Display name',D.name,'text','required minlength="2" maxlength="15" autocomplete="nickname"')}${person?field('email','Email address',person.email,'email','readonly'):''}<small>2–15 characters · JPG, PNG or WebP up to 8 MB</small><small role="status" id="editStatus"></small><div class="flex">${B('Cancel','close')}<button class="primary grow">Save changes</button></div></form>`)
 let editor=$('#editPerson'),status=$('#editStatus'),face=$('#face'),submit=editor.querySelector('.primary')
 $('#portrait').onchange=async e=>{let file=e.target.files[0];if(!file)return
 submit.disabled=true;try{next=await avatarData(file);face.innerHTML=`<img class="avatar" src="${next}" alt="Preview">`;status.textContent=''}catch(e){status.textContent=e.message}finally{submit.disabled=false}}
 $('#removeFace').onclick=()=>{next='';face.innerHTML=icon('CircleUserRound');$('#portrait').value=''}
 editor.onsubmit=async e=>{
 e.preventDefault();e.stopPropagation()
 let name=editor.elements.name.value.trim()
 if(name.length<2||name.length>15){status.textContent='Enter 2–15 characters.';return}
 submit.disabled=true;status.textContent='Saving…'
 try{
 if(person)await person.updateProfile({displayName:name})
 if(key!==dataKey)return
 let changed=next!==photo
 photo=next;localStorage.setItem(key+'.avatar',photo);D.name=name;save()
 if(person){
 let patch={name,email:person.email};if(changed)patch.photoData=photo
 try{let store=await cloud();patch.updatedAt=firebase.firestore.FieldValue.serverTimestamp()
 await Promise.race([store.collection('users').doc(person.uid).set(patch,{merge:true}),new Promise((_,no)=>setTimeout(()=>no(Error('timeout')),9000))]);profileWarning=''}
 catch{profileWarning='Saved on this device. Cloud photo sync could not be confirmed.'}
 }
 if(dataKey===key){dlg.close();render();toast(profileWarning||'Profile updated.')}
 }catch(e){status.textContent=authMessage(e)}finally{submit.disabled=false}
 }
}


photo=localStorage.getItem(dataKey+'.avatar')||''
render()
autoWeather()
initAuth().catch(()=>{profileWarning='Firebase unavailable. Check your connection and retry sign-in.'})
})();
