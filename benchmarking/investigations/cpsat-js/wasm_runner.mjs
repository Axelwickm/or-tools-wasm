// Raw protobuf benchmark: identical model AND parameter bytes at the C++ boundary.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
const root=path.dirname(fileURLToPath(import.meta.url));
const repo=path.resolve(root,'../../..');
const competitor=process.env.CPSAT_COMPETITOR || '/tmp/cpsat-js-investigation';
const [engine,problem,workerString,repsString='5',logsString='0']=process.argv.slice(2);
const workers=Number(workerString), reps=Number(repsString), logs=logsString==='1';
const {fromBinary,CpSolverResponseSchema}=await import(pathToFileURL(path.join(competitor,'dist/proto.js')));
const own=engine.startsWith('ours');
const suffix=engine==='ours-asyncify'?'_asyncify':'';
const glue=process.env.GLUE_OVERRIDE || (own?path.join(repo,`javascript/build/javascript/node-wasm/cp_sat_runtime_node${suffix}.js`):path.join(competitor,`build/${engine==='competitor-portable'?'portable':'threaded'}/cpsat.mjs`));
const wasm=process.env.WASM_OVERRIDE || (own?path.join(repo,`javascript/build/javascript/wasm/cp_sat_runtime${suffix}.wasm`):glue.replace('.mjs','.wasm'));
const t0=performance.now();
if(process.env.POOL_SIZE)Object.defineProperty(navigator,'hardwareConcurrency',{value:Number(process.env.POOL_SIZE)});
const {default:factory}=await import(pathToFileURL(glue));
const module=await factory({locateFile:p=>p.endsWith('.wasm')?wasm:p,print:()=>{},printErr:s=>process.stderr.write(s+'\n')});
const initMs=performance.now()-t0;
const initialHeap=module.HEAPU8.length;
const model=fs.readFileSync(path.join(root,'models',problem+'.pb'));
const params=fs.readFileSync(process.env.PARAMS_OVERRIDE || path.join(root,'models',`params_${workers}${problem==='proxy_512_mip'?'_proxy':''}${logs?'_logs':''}.pb`));
const rows=[];
for(let run=-1;run<reps;run++){
  const start=performance.now();
  const mp=module._malloc(model.length),pp=module._malloc(params.length),lp=own?module._malloc(4):0;
  module.HEAPU8.set(model,mp); module.HEAPU8.set(params,pp);
  const copied=performance.now();
  let ptr,len;
  if(own){
    ptr=await module.ccall('solve_model','number',['number','number','number','number','number'],[mp,model.length,pp,params.length,lp],{async:true});
    len=new DataView(module.HEAPU8.buffer).getUint32(lp,true);
  }else{
    len=module._solve(mp,model.length,pp,params.length,0);ptr=module._get_result_ptr();
  }
  const solved=performance.now();
  const bytes=module.HEAPU8.slice(ptr,ptr+len);
  if(own){module._free_buffer(ptr);module._free(lp);}else module._free_result();
  module._free(mp);module._free(pp);
  const response=fromBinary(CpSolverResponseSchema,bytes);
  const end=performance.now();
  const row={engine,problem,workers,run,warmup:run<0,init_ms:initMs,copy_ms:copied-start,call_ms:solved-copied,extract_ms:end-solved,total_ms:end-start,
    solver_ms:response.wallTime*1000,status:response.status,objective:response.objectiveValue,bound:response.bestObjectiveBound,
    deterministic_time:response.deterministicTime,branches:response.numBranches,conflicts:response.numConflicts,solution:response.solution.map(Number),
    solution_info:response.solutionInfo,initial_heap_bytes:initialHeap,heap_bytes:module.HEAPU8.length,pool_size:module.PThread?.unusedWorkers?.length,rss_bytes:process.memoryUsage().rss};
  if(logs)fs.writeFileSync(path.join(root,'logs',`${engine}-${problem}-${workers}-${run}.log`),response.solveLog);
  rows.push(row);
}
console.log(JSON.stringify(rows,(_k,v)=>typeof v==='bigint'?v.toString():v));
module.PThread?.terminateAllThreads?.();
process.exit(0);
