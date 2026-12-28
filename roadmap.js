const Roadmap=(()=>{
const norm=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
const names=['HTML|HTML5|HTML 5','CSS|CSS3|CSS 3','JavaScript|JS|Java Script|ES6','TypeScript|TS','React|React.js|ReactJS|React JS','Node.js|NodeJS|Node JS|Node','Express.js|Express JS|ExpressJS|Express','MongoDB|Mongo DB','SQL','MySQL','PostgreSQL','Git & GitHub|Git and GitHub|Git/GitHub','Git','GitHub','Bootstrap','Tailwind CSS|Tailwind','Redux Toolkit|Redux','Next.js|NextJS','Vue.js|Vue','Angular','Python','Java','C++','C#','C','DSA|Data Structures and Algorithms','DBMS','Operating Systems','Computer Networks','Docker','Kubernetes','AWS','DevOps','REST APIs|REST API','Authentication','Deployment','Projects','Mathematics|Maths','Physics','Chemistry','Biology','English','Hindi','History','Geography','Economics','Accounting','Statistics']
const aliases=new Map()
for(let group of names){let a=group.split('|');for(let n of a)aliases.set(norm(n),a[0])}
const clean=s=>s.normalize('NFKC').trim().replace(/^(?:(?:[•▪◦●✓✔☐☑▫►▶➤◆★*\-–—#\uF0B7]+\s*)|(?:\(?\d+(?:\.\d+)*[.)\]:-]\s*)|(?:\[\s*[xX]?\s*\]\s*))+/, '').trim()
const prefix=/^(?:(?:day|week|phase|month|module|part|section|unit|step|chapter|lesson|stage)s?\s*(?:\d+|[ivx]+)(?:\s*(?:to|[-–—])\s*\d+)?\s*[:.|\-–—]*\s*)/i
function identify(text){
let s=clean(text).replace(prefix,'').replace(/\s*\((?:days?|weeks?|phase|module)\s*[\d\s–—-]+\)$/i,'').replace(/^(?:subject|category|technology|language|topic)\s*[:–—-]\s*/i,'').replace(/[\s:–—-]+$/,'').replace(/\s*\((?:\d+\s*(?:days?|hours?|weeks?|hrs?)|beginner|intermediate|advanced)\)$/i,'').trim()
return aliases.get(norm(s))||aliases.get(norm(s.replace(/\s+(?:syllabus|roadmap|topics|fundamentals|basics|course|essentials|overview)$/i,'')))
}
function layout(items){
let rows=[]
for(let i of items.filter(i=>i.str?.trim()).sort((a,b)=>b.transform[5]-a.transform[5]||a.transform[4]-b.transform[4])){
 let [x,y]=i.transform.slice(4),h=Math.abs(i.height)||12,r=rows.at(-1)
 if(!r||Math.abs(r.y-y)>Math.max(2,h*.33)){r={y,parts:[]};rows.push(r)}
 r.parts.push({x,end:x+i.width,h,text:i.str.trim()})
}
let lines=rows.map(r=>{
 let cells=[]
 for(let p of r.parts.sort((a,b)=>a.x-b.x)){
 let prev=cells.at(-1),gap=p.x-(prev?.end||0)
 if(!prev||gap>Math.max(18,p.h*1.8))cells.push({...p})
 else{prev.text+=(gap>1?' ':'')+p.text;prev.end=p.end;prev.h=Math.max(p.h,prev.h)}
 }
 return cells
})
let output=[],columns=null
function flush(){if(columns)for(let c of columns)output.push(...c.lines);columns=null}
for(let row of lines){
 if(row.length>1&&row.every(c=>identify(c.text))){
 flush();columns=row.map(c=>({x:c.x,lines:[c]}));continue
 }
 if(columns&&row.length===1&&identify(row[0].text)&&row[0].h>=columns[0].lines[0].h)flush()
 if(columns){for(let c of row){let col=columns.filter(k=>k.x<=c.x+18).at(-1)||columns[0];col.lines.push(c)}}
 else if(row.length===1)output.push(row[0])
 else output.push({text:row.map(p=>p.text).join(' | '),h:row[0].h})
}
flush();return output
}
function parse(lines){
let blocks=[],current=null,chapter='General'
let sizes=lines.map(l=>l.h).filter(Boolean).sort((a,b)=>a-b),normal=sizes[Math.floor(sizes.length*.4)]||12
function start(name){current={subject:name,group:'General',topics:[]};chapter='General';blocks.push(current)}
function add(s){
 s=clean(s);if(!s||/^(?:topics?|subject|category|duration|days?)$/i.test(s))return
 if(!current)start('Unsorted')
 if(current.group!==chapter){current={subject:current.subject,group:chapter,topics:[]};blocks.push(current)}
 current.topics.push(s)
}
for(let item of lines){
 let original=(item.text??item).trim(),s=clean(original).replace(/\s+/g,' ')
 if(!s||/^(?:page\s*)?\d+(?:\s*(?:of|\/)\s*\d+)?$|^(?:subject|category|technology|day|week|module)\s*\||^(?:full[ -]?stack|web development|frontend|backend|mern|developer|study|learning|programming|course|my ).*(?:roadmap|syllabus|study plan)|^(?:roadmap|syllabus|table of contents|topics|front[ -]?end|back[ -]?end)\s*:?$/i.test(s))continue
 if(/^(?:full[ -]?stack|mern|front[ -]?end|back[ -]?end|web development|roadmap|syllabus|learning path|study plan)(?:\s*[-–—:|]\s*\d+.*)?$/i.test(s))continue
 s=s.replace(/^(\d+)\s*\|\s*/,'Day $1 | ')
 let period=s.match(prefix)?.[0],body=clean(s.replace(prefix,''))||s
 if(/^(?:frontend|backend|front end|back end|web development)\s*[:|–—-]\s*/i.test(body))body=body.replace(/^[^:|–—-]+[:|–—-]\s*/,'')
 let parts=body.split(/\s*(?:[:|–—→]|\s-\s)\s*/).filter(Boolean)
 let found=identify(body)||identify(parts[0]||'')
 let explicit=body.match(/^(?:subject|category|technology|language)\s*[:–—-]\s*([^:|]+)/i)
 if(explicit){found=identify(explicit[1])||explicit[1].trim();parts.shift()}
 if(found){
 start(found)
 if(period&&/^days?\b/i.test(period))chapter=period.replace(/[\s:.\-–—|]+$/,'')
 let tail=parts.slice(1).join(' | ')
 if(tail&&!/^(?:basics|fundamentals|beginner|advanced|\d+\s*(?:days?|hours?|weeks?))$/i.test(tail))tail.split(/\s*[,;•|]\s*/).forEach(add)
 continue
 }
 if(/^(?:html|css|javascript)\s*(?:&|and|\+|\/)\s*(?:html|css|javascript)/i.test(body)){start('Unsorted');continue}
 if(/^(?:html|css|javascript|react|node\.?js|python|sql)\s+/i.test(body)){
 let [key,...rest]=body.split(' '),subject=identify(key)
 if(subject&&current?.subject!==subject)start(subject)
 if(subject){add(rest.join(' '));continue}
 }
 if(/^(?:chapter|unit|lesson)\s+\d+/i.test(s)&&current){chapter=body;continue}
 if((!period&&s.endsWith(':')||item.h>normal*1.18||/^#{1,3}\s/.test(original))&&s.length<75&&!/[|,]/.test(s)){
 let name=body.replace(/:$/,'')
 if(!current||item.h>normal*1.45||/^#\s/.test(original))start(name)
 else chapter=name
 continue
 }
 if(period&&current)chapter=period.replace(/[\s:.\-–—|]+$/,'')
 if(/^(?:html|css|javascript)\s*(&|and|\+|\/)/i.test(body))continue
 if(!current||current.subject==='Unsorted'){
 let guess=/^(?:flexbox|css grid|grid|selectors?|media queries|box model|positioning|responsive design|animations?|transitions?)\b/i.test(body)?'CSS':/^(?:tags?|headings?|forms?|tables?|semantic tags?|links?|images?|attributes?|meta tags?|lists?)\b/i.test(body)?'HTML':/^(?:variables?|arrays?|functions?|loops?|promises?|dom|async|objects?|closures?)\b/i.test(body)?'JavaScript':null
 if(guess){let prev=current;start(guess);add(body);current=prev;continue}
 }
 body.split(/\s*[•▪●;|]\s*|,\s+(?![^()]*\))/).forEach(add)
}
let merged=new Map()
for(let b of blocks.filter(b=>b.topics.length)){
 let id=JSON.stringify([b.subject,b.group])
 if(!merged.has(id))merged.set(id,b)
 else merged.get(id).topics.push(...b.topics)
}
return [...merged.values()]
}
function prepare(blocks,subjects,topics){
let existing=new Map(),seen=new Set(),rows=[],skipped=0
let canonical=s=>norm(aliases.get(norm(s))||s)
for(let s of subjects)existing.set(canonical(s),s)
const key=(s,t)=>JSON.stringify([canonical(s),norm(t)])
for(let t of topics)seen.add(key(t.subject,t.title))
for(let b of blocks){
 let subject=b.subject.trim(),group=b.group.trim()||'General'
 if(!subject||!b.topics.length)continue
 let id=canonical(subject)
 if(!existing.has(id))existing.set(id,subject)
 subject=existing.get(id)
 for(let t of b.topics){let title=t.trim();if(!title)continue
 let k=key(subject,title);if(seen.has(k)){skipped++;continue}
 seen.add(k);rows.push({subject,group,title})}
}
return {rows,skipped}
}
return {parse,layout,prepare}
})()

