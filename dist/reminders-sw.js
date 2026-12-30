self.addEventListener('push',event=>{
 const {type,silent}=event.data.json()
 const body={study:'Time for your daily study session.',tasks:'A task is due.',revision:'Time to revise.',weekly:'Your weekly study report is ready.'}[type]
 event.waitUntil(self.registration.showNotification('StudyHub Pro',{body:body||'Open your notifications.',icon:'art/cap-clean.png',silent:!!silent,tag:'studyhub-'+type}))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const target=new URL('index.html',self.registration.scope)
  for(const page of await self.clients.matchAll({type:'window',includeUncontrolled:true})){
   if([target.href,self.registration.scope].includes(page.url.split(/[?#]/)[0])){
    await page.focus();page.postMessage('open-inbox');return
   }
  }
  await self.clients.openWindow(target.href+'#notifications')
 })())
})
