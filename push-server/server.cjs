// Optional single-user reminder service. Run behind HTTPS on a dedicated origin.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const push=require('web-push'),random=()=>require('node:crypto').randomBytes(24).toString('hex')
const dir=path.join(require('node:os').homedir(),'.studyhub16'),file=path.join(dir,'devices.json')
fs.mkdirSync(dir,{recursive:true,mode:0o700})
const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{keys:push.generateVAPIDKeys(),code:random(),devices:{}}
const devices=state.devices
function save(){
 fs.writeFileSync(file+'.tmp',JSON.stringify(state),{mode:0o600})
 fs.renameSync(file+'.tmp',file)
}
save()
push.setVapidDetails(process.env.VAPID_SUBJECT||'mailto:admin@example.org',state.keys.publicKey,state.keys.privateKey)
function deliver(){
 let changed=false,now=Date.now()
 for(const [token,d] of Object.entries(devices)){
  if(d.expires<now){delete devices[token];changed=true;continue}
  const due=d.events.filter(x=>x.time<=now)
  if(!due.length)continue
  changed=true;d.events=d.events.filter(x=>x.time>now)
  for(const type of new Set(due.filter(x=>now-x.time<900000).map(x=>x.type))){
   push.sendNotification(d.subscription,JSON.stringify({type,silent:d.silent}),{TTL:900,urgency:'high',timeout:10000}).catch(e=>{
    if([404,410].includes(e.statusCode)){delete devices[token];save()}
    else console.warn('Reminder delivery failed',e.statusCode||'offline')
   })
  }
 }
 if(changed)save()
}
setInterval(deliver,3000)
function update(b,reply){
 if(b.subscription){
  if(b.code!==state.code)return reply(403)
  let {endpoint,keys}=b.subscription,u=new URL(endpoint)
  if(u.protocol!=='https:'||u.port||u.username||u.password||!['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(u.hostname)&&!u.hostname.endsWith('.notify.windows.com'))return reply(400)
  if(typeof keys?.auth!=='string'||typeof keys?.p256dh!=='string'||typeof endpoint!=='string')return reply(400)
  for(let [k,v] of Object.entries(devices))if(v.subscription.endpoint===endpoint)delete devices[k]
  const token=random()
  devices[token]={subscription:{endpoint,keys:{auth:keys.auth,p256dh:keys.p256dh}},events:[],expires:Date.now()+35*864e5}
  save();return reply(200,{token})
 }
 if(typeof b.token!=='string'||!Object.hasOwn(devices,b.token))return reply(403)
 deliver()
 if(b.remove)delete devices[b.token]
 else{
  if(!Array.isArray(b.events)||b.events.length>500)return reply(400)
  const d=devices[b.token],now=Date.now()
  if(!d)return reply(403)
  d.events=b.events.filter(x=>Number.isSafeInteger(x.time)&&x.time>now&&x.time<=now+31*864e5&&['weekly','study','revision','tasks'].includes(x.type)).map(({type,time})=>({type,time}))
  d.silent=!!b.silent;d.expires=now+35*864e5
 }
 save();reply(200)
}
const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',webp:'image/webp',webmanifest:'application/manifest+json'}
const port=Number(process.env.PORT||8787)
http.createServer(async(req,res)=>{
 const reply=(code,value={})=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
 try{
  let name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
  if(req.method==='POST'&&name==='reminders'){
   if(req.headers['content-type']!=='application/json'||['cross-site','same-site'].includes(req.headers['sec-fetch-site']))return reply(403)
   let body=''
   for await(const buf of req){body+=buf;if(body.length>65536)return reply(413)}
   return update(JSON.parse(body),reply)
  }
  if(req.method!=='GET'||! /^(index\.html|manifest\.webmanifest|[a-z-]+\.(css|js)|art\/[a-zA-Z0-9_-]+\.webp|pdfjs\/[a-z.]+\.mjs)$/.test(name))return reply(404)
  let data=await fs.promises.readFile(path.join(__dirname,'..',name))
  if(name==='index.html')data=data.toString().replace('</head>',`<meta name="study-push" content="${state.keys.publicKey}"></head>`)
  res.writeHead(200,{'Content-Type':mime[name.split('.').pop()],'Cache-Control':'no-cache'})
  res.end(data)
 }catch(e){reply(e.code==='ENOENT'?404:400)}
}).listen(port,process.env.HOST||'127.0.0.1',()=>{
 console.log('StudyHub running on port',port)
 console.log('Private pairing code:',state.code)
})
