// Each item pairs two prompts with parallel answers. Code stays in its original syntax.
const Interview=(()=>{
const bank=[
['id','A list renders 50 cards. Which attribute can all cards share for styling?','50 कार्ड एक ही शैली में दिखाने के लिए कौन सा attribute सभी कार्ड में दोहरा सकते हैं?','class','id','for','src'],
['id','Which selector matches an element with both classes card and active?','जिस element में card और active दोनों classes हैं, उसका सही selector कौन सा है?','.card.active','.card .active','#card.active','.card, .active'],
['id','A label has for="email". Which input receives focus when it is clicked?','label में for="email" है। क्लिक करने पर किस input पर फोकस जाएगा?','<input id="email">','<input class="email">','<input name="email">','<input value="email">'],
['id','What does document.querySelectorAll(".tag").length return for <p class="tag tag"></p> alone?','सिर्फ <p class="tag tag"></p> हो तो document.querySelectorAll(".tag").length क्या देगा?','1','2','0','null'],
['id','Two elements accidentally share id="item". What does getElementById("item") return?','गलती से दो elements का id="item" है। getElementById("item") क्या देगा?', ['The first match in tree order','दस्तावेज़ क्रम में पहला मिलान'],['All matches','सभी मिलान'],['The last match','आखिरी मिलान'],'SyntaxError'],
['id','How do you add selected without deleting existing classes?','पहले की classes हटाए बिना selected कैसे जोड़ेंगे?','el.classList.add("selected")','el.className="selected"','el.id="selected"','el.classList.remove("selected")'],
['id','Which selector targets the element with id="menu" and class="open"?','id="menu" और class="open" वाले element का selector क्या होगा?','#menu.open','.menu#open','#menu .open','.menu.open'],
['id','Which fragment link jumps to <section id="faq">?','<section id="faq"> तक सीधे जाने के लिए कौन सा लिंक सही है?','href="#faq"','href=".faq"','href="faq"','href="?faq"'],
['id','Which HTML sets two classes on one element?','एक element में दो अलग-अलग classes कैसे लगाएंगे?','class="card active"','class="card,active"','class="card.active"','class="card-active"'],
['id','The same author layer has #cta{color:red} and .btn{color:blue}. What color is <button id="cta" class="btn">?','एक ही CSS layer में #cta{color:red} और .btn{color:blue} हैं। <button id="cta" class="btn"> का रंग क्या होगा?', ['Red','लाल'],['Blue','नीला'],['Transparent','पारदर्शी'],['Inherited','पैरेंट का रंग']],
['form','Which attribute determines the key sent with a successful form field?','फॉर्म सबमिट होने पर फ़ील्ड की कुंजी किस attribute से तय होती है?','name','id','class','placeholder'],
['form','A button inside a form must only open a preview. Which type avoids submission?','फॉर्म में बटन से केवल प्रीव्यू खोलना है। सबमिट रोकने के लिए कौन सा type सही है?','button','submit','reset','preview'],
['form','Which encoding sends file bytes in a native POST form?','POST फॉर्म से फ़ाइल भेजने के लिए सही encoding क्या है?','multipart/form-data','text/plain','application/json','text/html'],
['form','Which attribute excludes a text input from submission?','कौन सा attribute टेक्स्ट इनपुट को फॉर्म सबमिशन से बाहर रखता है?','disabled','readonly','required','autofocus'],
['form','Which input type performs built-in email syntax validation?','ईमेल का प्रारूप जाँचने के लिए कौन सा input type सही है?','email','text','url','mail'],
['html','Which element provides a native expandable disclosure without JavaScript?','JavaScript के बिना कौन सा HTML element खुलने-बंद होने वाला विवरण देता है?','<details>','<aside>','<section>','<dialog>'],
['html','Which attribute supplies fallback text for a meaningful image?','चित्र लोड न होने पर वैकल्पिक टेक्स्ट किस attribute से मिलेगा?','alt','title','srcset','role'],
['html','Which classic external script attribute preserves order and waits for parsing?','बाहरी क्लासिक scripts को क्रम में और HTML पार्स होने के बाद चलाने के लिए क्या लगाएँ?','defer','async','preload','rel'],
['html','Which element identifies the primary navigation links?','मुख्य नेविगेशन लिंक के लिए कौन सा element सही है?','<nav>','<header>','<menuitem>','<main>'],
['html','Which attribute lets the browser choose among different image resolutions?','ब्राउज़र को अलग-अलग रिज़ॉल्यूशन की इमेज में से चुनने के लिए क्या देंगे?','srcset','alt','loading','width'],
['array','What is [1,2,3].map(x=>x*2).filter(x=>x>2).length?','[1,2,3].map(x=>x*2).filter(x=>x>2).length का नतीजा क्या होगा?','2','1','3','6'],
['array','Which method mutates the original array?','कौन सा method मूल array को बदलता है?','splice','slice','map','filter'],
['array','What is [10,2,3].sort()[0] in JavaScript?','JavaScript में [10,2,3].sort()[0] क्या देगा?','10','2','3','undefined'],
['array','Which expression creates a shallow copy of array a?','array a की shallow copy किससे बनेगी?','[...a]','a.reverse()','a.sort()','a.fill(0)'],
['array','What does [1,2,3].reduce((s,n)=>s+n,10) return?','[1,2,3].reduce((s,n)=>s+n,10) क्या लौटाएगा?','16','6','10','123']
]
function get(terms,hi,shuffle){
 const types=new Set()
 for(const term of terms){
  if(/\b(id|class|classes|selector[s]?)\b/i.test(term)&&!/java(script)?\s+class/i.test(term))types.add('id')
  else if(/html.*(form|input)/i.test(term))types.add('form')
  else if(/^html( & css)?$/i.test(term.trim()))['html','form','id'].forEach(k=>types.add(k))
  else if(/html.*(semantic|attribute|image|script|tag)/i.test(term))types.add('html')
  else if(/(javascript|\bjs\b).*(array|map|filter|reduce)|^arrays?$/i.test(term))types.add('array')
 }
 return shuffle(bank.filter(row=>types.has(row[0]))).map(([type,en,h,...answers])=>{
  const options=answers.map(x=>typeof x==='string'?x:x[+hi])
  return {q:hi?h:en,options:shuffle(options),answer:options[0],origin:hi?'इंटरव्यू अभ्यास':'Interview practice',ref:type}
 })
}
async function online(terms,hi,shuffle){
 const language=hi?'hi':'en'
 const results=await Promise.all(terms.slice(0,5).map(async term=>{
  try{
   const params=new URLSearchParams({action:'query',generator:'search',gsrsearch:term,gsrlimit:9,prop:'extracts',exintro:1,explaintext:1,exlimit:9,format:'json',origin:'*'})
   const res=await fetch('https://'+language+'.wikipedia.org/w/api.php?'+params,{signal:AbortSignal.timeout(5200)})
   const pages=Object.values((await res.json()).query.pages).sort((a,b)=>a.index-b.index)
   const rows=[]
   for(const p of pages.slice(0,5)){
    const title=p.title.split(' (')[0],text=p.extract?.replace(/\s+/g,' ').trim()
    if(!text||!text.toLowerCase().includes(title.toLowerCase()))continue
    const sentence=text.split(/(?<=[.!?।])\s+/).find(s=>s.length>42&&s.length<310&&s.toLowerCase().includes(title.toLowerCase())&&!/may refer to/i.test(s))
    if(!sentence||hi&&!/[ऀ-ॿ]/.test(sentence))continue
    const masked=sentence.replaceAll(new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),'____')
    const choices=pages.filter(o=>o.title!==p.title&&!masked.includes(o.title)).slice(0,3).map(o=>o.title)
    if(choices.length>=2)rows.push({q:(hi?'इस विवरण से किस अवधारणा की पहचान होती है? ':'Which concept fits this technical description? ')+masked,answer:p.title,options:shuffle([...choices,p.title]),page:p.pageid,origin:'Wikipedia · '+term})
   }
   return rows
  }catch{return []}
 }))
 return results.flat()
}
async function examples(hi,shuffle){
 const rows=await Promise.all(['id','class'].map(async attr=>{
  try{
   const res=await fetch('https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/html/reference/global_attributes/'+attr+'/index.md',{signal:AbortSignal.timeout(4500)})
   if(!res.ok)return
   const text=await res.text()
   const value=text.match(new RegExp('\\s'+attr+'="([a-zA-Z][a-zA-Z0-9_-]{1,28})(?: [^"]*)?"'))?.[1]
   if(!value)return
   const answer=(attr==='id'?'#':'.')+value
   const question=hi?'इस HTML के लिए '+attr+' से मिलान करने वाला CSS selector कौन सा है? ':'Which CSS selector matches this element by '+attr+'? '
   return {q:question+'<div '+attr+'="'+value+'">',options:shuffle(['#'+value,'.'+value,':'+value,'::'+value]),answer,origin:'MDN Web Docs · HTML '+attr,ref:attr}
  }catch{}
 }))
 return rows.filter(Boolean)
}
return {get,online,examples}
})()
