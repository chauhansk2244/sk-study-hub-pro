let tutor
self.onmessage=async({data})=>{
try{
 if(data==='start'){
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2')
 env.allowLocalModels=false
 env.backends.onnx.wasm.numThreads=1
 tutor=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{device:'wasm',dtype:'q4',progress_callback:p=>{if(p.status==='progress')postMessage({progress:Math.floor(p.progress)})}})
 postMessage({ready:true});return
 }
 const out=await tutor([{role:'system',content:'You are a concise study tutor. Explain clearly with one example. Match the student’s language.'},...data],{max_new_tokens:300,do_sample:false})
 postMessage({answer:out[0].generated_text.at(-1).content})
}catch(e){postMessage({error:true})}
}
