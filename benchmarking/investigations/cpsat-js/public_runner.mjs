// Public API overhead, measured separately from the identical-byte core suite.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
const root=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(root,'../../..');
const [engine,problem,ws='1',rs='5']=process.argv.slice(2),own=engine==='ours';
const competitor=process.env.CPSAT_COMPETITOR||'/tmp/cpsat-js-published';
const workers=Number(ws),reps=Number(rs);
const t0=performance.now();
const api=await import(pathToFileURL(own?path.join(repo,'javascript/build/javascript/node/cp-sat.js'):path.join(competitor,'dist/index.threaded.js')));
api.setCloudNoticeEnabled?.(false);
const imported=performance.now();
let solver;
if(own){
  const loader=await import(pathToFileURL(path.join(repo,'javascript/build/javascript/node/runtime_loader.js')));
  await loader.loadRuntime();solver=new api.CpSolver();
}else solver=await api.CpSolver.create();
const init=performance.now();
const proto=await import(pathToFileURL(path.join(competitor,'dist/proto.js')));
const canonical=proto.fromBinary(proto.CpModelProtoSchema,fs.readFileSync(path.join(root,'models',problem+'.pb')));
const val=(i,mod)=>(((Math.imul(i,1103515245)+12345)&0x7fffffff)%mod)+1;
const rows=[];
for(let run=-1;run<reps;run++){
  const a=performance.now();
  const m=new api.CpModel();
  if(problem==='tiny'){
    const x=m.newIntVar(0,10,'x'),y=m.newIntVar(0,10,'y');
    if(own){m.addLinearConstraint(api.sum([x,y]),-9223372036854775808n,10);m.maximize(api.weightedSum([x,y],[2,1]));}
    else {m.add(x.plus(y).le(10));m.maximize(x.times(2).plus(y.toLinearExpr()));}
  }else if(problem==='binary_mip_95x10'){
    const x=Array.from({length:95},(_,i)=>m.newBoolVar(`x${i}`));
    for(let r=0;r<10;r++){
      const weights=x.map((_,i)=>val(r*95+i,17));
      if(own)m.addLinearConstraint(api.weightedSum(x,weights),0,237);
      else {const e=x.reduce((s,v,i)=>s.plus(v.times(weights[i])),x[0].times(0));m.add(e.ge(0));m.add(e.le(237));}
    }
    if(own)m.maximize(api.weightedSum(x,x.map((_,i)=>val(i,101))));
    else m.maximize(x.reduce((s,v,i)=>s.plus(v.times(val(i,101))),x[0].times(0)));
  }else throw Error('Unsupported public API workload');
  const b=performance.now();
  const bytes=own?await m.exportModelProto():proto.toBinary(proto.CpModelProtoSchema,m.toProto());
  const c=performance.now();
  if(run===-1){
    const actual=proto.fromBinary(proto.CpModelProtoSchema,bytes);
    assert.deepEqual(actual.variables.map(v=>v.domain),canonical.variables.map(v=>v.domain));
    const normalize=o=>o.vars.map((v,i)=>[v,Number(o.coeffs[i])]).filter(v=>v[1]).sort((a,b)=>a[0]-b[0]);
    assert.deepEqual(normalize(actual.objective),normalize(canonical.objective));
    assert.equal(actual.objective.scalingFactor,canonical.objective.scalingFactor);
    // Competitor exposes bounded expressions as separate lower/upper rows.
    function rowsOf(model){
      const merged=new Map();
      for(const c of model.constraints){
        assert.equal(c.constraint.case,'linear');
        const row=c.constraint.value;assert.equal(row.domain.length,2);
        const terms=normalize(row),key=JSON.stringify(terms);
        // Different builders use different finite representations of infinity.
        // Clamp to the range implied by variable domains before comparing.
        let lo=0n,hi=0n;
        for(const [v,a] of terms){const d=model.variables[v].domain,c=BigInt(a);lo+=c*(c>=0n?d[0]:d.at(-1));hi+=c*(c>=0n?d.at(-1):d[0]);}
        const old=merged.get(key)||[lo,hi];
        merged.set(key,[row.domain[0]>old[0]?row.domain[0]:old[0],row.domain[1]<old[1]?row.domain[1]:old[1]]);
      }
      return [...merged].sort(([a],[b])=>a.localeCompare(b));
    }
    assert.deepEqual(rowsOf(actual),rowsOf(canonical));
    assert.equal(actual.objective.offset,canonical.objective.offset);
    fs.writeFileSync(path.join(root,'models',`public-${engine}-${problem}.pb`),bytes);
  }
  const d=performance.now();
  let response;
  if(own){await solver.solve(m,{executor:'direct',numWorkers:workers,randomSeed:1,maxTimeInSeconds:30});response=solver.response;}
  else response=solver.solve(m,{numWorkers:workers,randomSeed:1,maxTimeInSeconds:30}).response;
  const e=performance.now();
  const status=typeof response.status==='string'?{UNKNOWN:0,MODEL_INVALID:1,FEASIBLE:2,INFEASIBLE:3,OPTIMAL:4}[response.status]:Number(response.status);
  assert.equal(status,4);
  assert.equal(response.objectiveValue,problem==='tiny'?20:2127);
  rows.push({engine:'public-'+engine,problem,workers,run,warmup:run<0,import_ms:imported-t0,init_ms:init-imported,construction_ms:b-a,serialization_ms:c-b,call_ms:e-d,
    solver_ms:response.wallTime*1000,status,objective:response.objectiveValue,bound:response.bestObjectiveBound,solution:response.solution.map(Number)});
}
console.log(JSON.stringify(rows,(_k,v)=>typeof v==='bigint'?v.toString():v));
if(own)await api.terminateLoadedRuntimeThreads();
process.exit(0);
