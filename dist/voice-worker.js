import speak from './vendor/espeak/dist/espeak-ng.js'
const binary=fetch('./vendor/espeak/dist/espeak-ng.wasm').then(r=>{
 if(!r.ok)throw Error('Speech engine missing')
 return r.arrayBuffer()
}).then(b=>new Uint8Array(b)).catch(()=>null)
self.onmessage=async ({data:{id,voice,lang,text}})=>{
 try{
  const wasmBinary=await binary
  if(!wasmBinary)throw Error('Missing voice files')
  // Read text from a file so punctuation and leading hyphens stay literal.
  const engine=await speak({wasmBinary,arguments:['-b','1','-s','156','-v',lang+'+'+voice,'-w','reply.wav','-f','input.txt'],
   preRun:[m=>m.FS.writeFile('input.txt',text)]})
  const wav=engine.FS.readFile('reply.wav')
  if(wav.length<=44)throw Error('No samples')
  self.postMessage({id,wav},[wav.buffer])
 }catch(e){self.postMessage({id,error:String(e)})}
}
