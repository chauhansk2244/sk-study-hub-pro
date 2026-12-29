/* StudyHub announcement feed for the existing notification bell. */
(() => {
'use strict';
const style=document.createElement('style');
style.textContent='.sh-admin-dialog{width:min(520px,calc(100% - 24px));max-height:85vh;overflow:auto;background:#0b2130;color:#e9fafc;border:1px solid #2a6070;border-radius:14px;padding:18px;font:14px system-ui}.sh-admin-dialog::backdrop{background:#0009}.sh-admin-dialog h2{margin:0 0 12px}.sh-admin-dialog p{white-space:pre-wrap;overflow-wrap:anywhere}.sh-admin-dialog button,.sh-admin-dialog select,.sh-admin-dialog textarea{font:inherit;color:inherit;background:#143849;border:1px solid #427282;border-radius:7px;padding:9px;margin:5px 0}.sh-admin-dialog textarea{width:100%;box-sizing:border-box;min-height:80px}.sh-admin-dialog article{border:1px solid #345364;border-radius:8px;padding:12px;margin:9px 0;overflow-wrap:anywhere}.sh-admin-dialog small{color:#b2cdd6}.sh-admin-banner{position:fixed;top:58px;left:50%;transform:translateX(-50%);width:min(90%,680px);background:#604b1e;color:#fff0bf;border:1px solid #ac8b3d;border-radius:8px;z-index:9000;padding:10px 14px;font:14px system-ui;overflow-wrap:anywhere}.sh-admin-dialog[hidden],.sh-admin-banner[hidden]{display:none!important}';
document.head.append(style);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
const banner=el('div','','sh-admin-banner');banner.hidden=true;banner.setAttribute('role','status');document.body.append(banner);
const dlg=el('dialog','','sh-admin-dialog');document.body.append(dlg);
let current=null,db=null,stops=[],items=new Map(),lastBeat=0,runId=0,token=null,messaging=null,pushStatus='',seen=new Set();
const canPush=()=>typeof Notification!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in window;
function status(text){pushStatus=text;if(dlg.open)render()}
function seenKey(uid){return 'studyhub-announcements-seen-v1-'+uid}
const hiddenIds=new Set(), errors=new Map();
function refreshLabel(){window.dispatchEvent(new Event('studyhub-inbox'))}
function storeFlags(){
 if(!current)return;
 try{
 localStorage.setItem(seenKey(current.uid),JSON.stringify([...seen].slice(-500)));
 localStorage.setItem(seenKey(current.uid)+'-hidden',JSON.stringify([...hiddenIds].slice(-500)));
 }catch{}
}
window.studyHubFeed={
 user(){return current?.uid},
 rows(){const uid=current?.uid;if(!uid||firebase.auth().currentUser?.uid!==uid)return [];return [...items.values()].filter(m=>allowedMessage(m,uid)&&!hiddenIds.has(m.id)).map(m=>({
  id:'admin-'+encodeURIComponent(m.id),type:'admin',time:m.createdAt?.toMillis?.()||m.createdAt?.seconds*1000||0,
  title:m.title,text:m.body,read:seen.has(m.id),source:m.audience==='all'?'Admin':'Admin · Personal'
 }))},
 change(action,id){
 for(const key of items.keys()){
 if(id&&'admin-'+encodeURIComponent(key)!==id)continue;
 if(action==='toggle'&&seen.has(key))seen.delete(key);else seen.add(key);
 if(action==='hide')hiddenIds.add(key);
 }storeFlags();refreshLabel()
 },
 error(){return [...errors.values()].join(' · ')},
 settings(){render();dlg.showModal()}
};
function button(text,fn){const b=el('button',text);b.type='button';b.onclick=fn;return b}
function render(){dlg.replaceChildren();dlg.append(el('h2','Feedback & device alerts'),button('Close',()=>dlg.close()));
 if(!current){dlg.append(el('p','Sign in to your StudyHub account to see registered-user announcements and send feedback.'));return}
 if(!db){dlg.append(el('p','Updates are connecting. Please try again shortly.'));return}
 dlg.append(el('h3','Device notifications'),el('p',pushStatus||(canPush()?'Enable notifications to receive updates on this device.':'Push notifications are not supported in this browser.')));
 if(canPush()){dlg.append(button('Enable device push',enablePush),button('Disable device push',disablePush))}
 dlg.append(el('h3','Send feedback'));const form=el('form'),category=el('select');category.setAttribute('aria-label','Feedback type');for(const text of ['Issue','Suggestion','Other'])category.append(el('option',text));const message=el('textarea');message.placeholder='Describe your issue or suggestion (no passwords or private study data).';message.required=true;message.maxLength=1000;message.setAttribute('aria-label','Feedback message');const submit=el('button','Send feedback');submit.type='submit';const result=el('p');form.append(category,message,submit,result);form.onsubmit=async e=>{e.preventDefault();if(!current||!message.value.trim())return;submit.disabled=true;try{const now=Date.now();if(now-(+sessionStorage.getItem('studyhub-feedback-last')||0)<60000)throw Error('Please wait one minute before sending again.');await db.collection('studyhubFeedback').add({uid:current.uid,category:category.value,message:message.value.trim(),status:'new',createdAt:firebase.firestore.FieldValue.serverTimestamp()});sessionStorage.setItem('studyhub-feedback-last',String(now));message.value='';result.textContent='Feedback sent.'}catch(e){result.textContent='Unable to send feedback: '+(e.code==='permission-denied'?'Check updated Firestore rules.':e.message)}finally{submit.disabled=false}};dlg.append(form)}
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
async function beat(){if(!current||!db||document.visibilityState!=='visible'||Date.now()-lastBeat<240000)return;const uid=current.uid;lastBeat=Date.now();try{await db.collection('studyhubPresence').doc(uid).set({lastSeen:firebase.firestore.FieldValue.serverTimestamp()})}catch{lastBeat=0}}
// A personal announcement is visible only to the authenticated recipient.
// Fall back to a single-field query when the composite index is unavailable.
function allowedMessage(message,uid){
 if(!uid)return false
 return message.audience==='all'?!message.recipient||message.recipient==='all':message.recipient===uid
}
function listen(uid){
 const session=runId,base=db.collection('studyhubAnnouncements')
 const active=()=>session===runId && current?.uid===uid && firebase.auth().currentUser?.uid===uid
 for(const [kind,query] of [['all',base.where('audience','==','all')],['user',base.where('recipient','==',uid)]]){
  let ids=[]
  function receive(snapshot){
   if(!active())return
   errors.delete(kind)
   for(const id of ids)items.delete(id)
   ids=[]
   for(const doc of snapshot.docs){
    const m=doc.data()
    if(!allowedMessage(m,uid))continue
    items.set(doc.id,{...m,id:doc.id})
    ids.push(doc.id)
   }
   refreshLabel()
  }
  function fail(e){
   if(!active())return
   errors.set(kind,(kind==='all'?'Broadcast':'Personal')+' messages unavailable ('+(e.code||'connection')+')')
   refreshLabel()
  }
  const ordered=query.orderBy('createdAt','desc').limit(50)
  stops.push(ordered.onSnapshot(receive,e=>{
   if(!active())return
   if(e.code==='failed-precondition')stops.push(query.onSnapshot(receive,fail))
   else fail(e)
  }))
 }
}
function loadScript(src){return new Promise((ok,no)=>{const script=document.createElement('script');script.src=src;script.onload=ok;script.onerror=no;document.head.append(script)})}
let firestoreLoading;
async function ensureFirestore(){if(firebase.firestore)return firebase.firestore();if(!firestoreLoading)firestoreLoading=loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js').catch(e=>{firestoreLoading=null;throw e});await firestoreLoading;return firebase.firestore()}
async function ensureMessaging(){if(!firebase.messaging)await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');if(!await firebase.messaging.isSupported())throw Error('Push messaging unavailable.');return firebase.messaging()}
async function enablePush(){if(!current||!db)return;const uid=current.uid;try{if(!self.STUDYHUB_VAPID_KEY)throw Error('Owner must configure the public VAPID key first.');const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('Notification permission was not granted.');messaging=await ensureMessaging();const reg=await navigator.serviceWorker.register('./studyhub-push-sw.js',{scope:'./studyhub-push/'});if(reg.installing){await new Promise((resolve,reject)=>{const w=reg.installing;w.addEventListener('statechange',()=>{if(w.state==='activated')resolve();if(w.state==='redundant')reject(Error('Push worker could not activate.'))})})}const value=await messaging.getToken({vapidKey:self.STUDYHUB_VAPID_KEY,serviceWorkerRegistration:reg});if(!value||current?.uid!==uid)throw Error('Account changed or device token missing.');const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));const id=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');await db.collection('studyhubPush').doc(uid).collection('studyhubPushDevices').doc(id).set({token:value,enabled:true,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});token={id,uid};localStorage.setItem('studyhub-push-owner',uid);localStorage.setItem('studyhub-push-id',id);status('Device notifications enabled.');}catch(e){status(e.message||'Push setup failed.')}}
async function disablePush(){try{const uid=current?.uid,id=token?.id||(localStorage.getItem('studyhub-push-owner')===uid?localStorage.getItem('studyhub-push-id'):null);messaging=messaging||await ensureMessaging();await messaging.deleteToken();if(uid&&id)await db.collection('studyhubPush').doc(uid).collection('studyhubPushDevices').doc(id).delete();localStorage.removeItem('studyhub-push-owner');localStorage.removeItem('studyhub-push-id');token=null;status('Device notifications disabled.')}catch(e){status('Could not fully disable push. Check browser permissions and connection.')}}
async function switchUser(user){const n=++runId;for(const stop of stops)stop();stops=[];items.clear();errors.clear();hiddenIds.clear();seen=new Set();current=user;token=null;lastBeat=0;refreshLabel();pushStatus='';
 const owner=localStorage.getItem('studyhub-push-owner');if(owner&&owner!==user?.uid){try{messaging=messaging||await ensureMessaging();await messaging.deleteToken();localStorage.removeItem('studyhub-push-owner');localStorage.removeItem('studyhub-push-id');token=null}catch{pushStatus='Previous device registration could not be removed. Disable notifications in browser settings.'}}
 if(!user||n!==runId){if(dlg.open)render();return}
 try{for(const id of JSON.parse(localStorage.getItem(seenKey(user.uid)+'-hidden')||'[]'))hiddenIds.add(id)}catch{}
 try{seen=new Set(JSON.parse(localStorage.getItem(seenKey(user.uid))||'[]'))}catch{}
 if(!db){for(let i=0;i<50&&!firebase.firestore;i++)await new Promise(r=>setTimeout(r,200));db=await ensureFirestore()}
 if(n!==runId)return;listen(user.uid);beat();if(dlg.open)render()}
 async function start(){for(let i=0;i<150&&!(window.firebase?.apps?.length&&firebase.auth);i++)await new Promise(r=>setTimeout(r,200));if(!window.firebase?.apps?.length||!firebase.auth){status('Firebase connection unavailable.');return}
 firebase.auth().onAuthStateChanged(u=>switchUser(u).catch(()=>(errors.set('connect','Unable to connect to announcements.'),refreshLabel())));
 // The public maintenance notice is also available to guests.
 try{for(let i=0;i<40&&!firebase.firestore;i++)await new Promise(r=>setTimeout(r,200));db=await ensureFirestore();db.doc('studyhubPublic/settings').onSnapshot(s=>{let a=s.data();banner.hidden=!a?.maintenance;banner.textContent=a?.maintenance?(a.message||'StudyHub maintenance is in progress.'):''},()=>{});}catch{}
 }
 setInterval(beat,60000);document.addEventListener('visibilitychange',beat);start().catch(()=>status('Updates unavailable.'));
})();
