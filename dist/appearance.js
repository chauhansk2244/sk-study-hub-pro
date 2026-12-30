// Visual preferences are independent of the light/dark switch and study records.
const StudyLooks = (() => {
 const choices = [
  ['skeuo','Skeuomorphism','Library'],
  ['neo','Neumorphism','SunMedium'],
  ['glass','Glassmorphism','Layers'],
  ['clay','Claymorphism','Shapes'],
  ['brutal','Brutalism','SquareDashed'],
  ['minimal','Minimalism','Minus'],
  ['maximal','Maximalism','Sparkles'],
  ['liquid','Liquid Glass','Droplets'],
  ['spatial','Spatial UI','Box'],
  ['bento','Bento Grid','LayoutGrid']
 ]
 function select(root,id){
  if(choices.some(([key])=>key===id))root.dataset.design=id
  else delete root.dataset.design
 }
 function gallery(icon,selected){
  const tiles=choices.map(([id,name,glyph])=>
   `<button type="button" class="chooseLook" data-do="look:${id}" aria-label="${name}" aria-pressed="${id===selected}">
    <span class="sample" data-design="${id}" aria-hidden="true">
     <span class="studySheet"><i>${icon(glyph)}</i><b></b><b></b><em></em></span>
    </span><span class="lookLabel">${name}${icon('CircleCheck')}</span>
   </button>`).join('')
  return `<section class="looks"><div class="flex"><h2 class="grow">Theme</h2>
   <button class="plain" type="button" aria-label="Previous themes" data-do="slideLooks:-1">${icon('ChevronLeft')}</button>
   <button class="plain" type="button" aria-label="Next themes" data-do="slideLooks:1">${icon('ChevronRight')}</button>
   </div><div class="lookRail" role="group" aria-label="Theme">${tiles}</div></section>`
 }
 function init(rail){
  const [prev,next]=rail.parentNode.querySelectorAll('[data-do^="slideLooks:"]')
  const edges=()=>{
   const max=rail.scrollWidth-rail.clientWidth
   prev.hidden=next.hidden=max<2
   prev.disabled=rail.scrollLeft<2
   next.disabled=rail.scrollLeft>=max-2
  }
  rail.addEventListener('scroll',edges,{passive:true})
  rail.querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'nearest',block:'nearest'})
  edges()
  return edges
 }
 return {choices,select,gallery,init}
})()

// visualViewport also supports browsers which overlay the soft keyboard.
;(()=>{
 const vv=window.visualViewport
 if(!vv)return
 const body=document.body
 let frame,blurDelay
 // Keep a tapped action in place until its click has been dispatched.
 let pressing=false
 document.addEventListener('pointerdown',e=>{pressing=!!e.target.closest('button,[role=button],a,summary')},true)
 function release(){pressing=false;clearTimeout(blurDelay);blurDelay=setTimeout(resize,120)}
 for(const event of ['pointerup','pointercancel'])document.addEventListener(event,release,true)
 function resize(){
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{
   const field=document.activeElement
   const editing=field?.matches('input,textarea,select,[contenteditable=true]')
   const overlap=Math.max(0,innerHeight-vv.height-vv.offsetTop)
   const compact=editing&&vv.scale<1.15&&(overlap>90||vv.height<500)
   if(pressing&&!compact)return
   body.toggleAttribute('data-editing',!!compact)
   if(!compact)return
   body.style.setProperty('--visible-height',vv.height+'px')
   body.style.setProperty('--visible-top',vv.offsetTop+'px')
   body.style.setProperty('--obscured',overlap+'px')
   const rect=field.getBoundingClientRect()
   if(rect.bottom>vv.height+vv.offsetTop-68||rect.top<vv.offsetTop+10)
    field.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  })
 }
 for(const name of ['resize','scroll'])vv.addEventListener(name,resize,{passive:true})
 for(const name of ['focusin','focusout'])document.addEventListener(name,resize)
 document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('section[data-do][role=button]')){
   e.preventDefault()
   if(!e.repeat)e.target.click()
  }
 })
})()
