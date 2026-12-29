// PDF.js also runs in a separate module worker.
if (!Uint8Array.prototype.toHex) {
  Object.defineProperty(Uint8Array.prototype, 'toHex', {
    configurable:true, writable:true,
    value(){return Array.from(this,n=>n.toString(16).padStart(2,'0')).join('')}
  })
}
if(!Uint8Array.fromBase64)Object.defineProperty(Uint8Array,'fromBase64',{configurable:true,writable:true,value:s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))})
if(!Uint8Array.prototype.toBase64)Object.defineProperty(Uint8Array.prototype,'toBase64',{configurable:true,writable:true,value(){
 let text=''
 for(let i=0;i<this.length;i+=16384)text+=String.fromCharCode(...this.subarray(i,i+16384))
 return btoa(text)
}})
for (const type of [Map,WeakMap]) {
 if(!type.prototype.getOrInsertComputed)Object.defineProperty(type.prototype,'getOrInsertComputed',{configurable:true,writable:true,value(key,compute){
   if(!this.has(key))this.set(key,compute(key))
   return this.get(key)
 }})
 if(!type.prototype.getOrInsert)Object.defineProperty(type.prototype,'getOrInsert',{configurable:true,writable:true,value(key,value){
   if(!this.has(key))this.set(key,value)
   return this.get(key)
 }})
}
