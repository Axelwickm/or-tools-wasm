// Run outside timed benchmarks: compression itself uses CPU.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync,brotliCompressSync,constants} from 'node:zlib';
import {execFileSync} from 'node:child_process';
const root=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(root,'../../..');
const competitor=process.env.CPSAT_COMPETITOR||'/tmp/cpsat-js-published';
const env={...process.env,npm_config_cache:'/tmp/cpsat-size-npm-cache'};
// Reuse the repository's exact packaging algorithm, redirecting its outputs only.
const previous=process.env.SIZES_REUSE==='1'?JSON.parse(fs.readFileSync(path.join(root,'results/sizes.json'),'utf8')):null;
const staging=previous?.staging||fs.mkdtempSync('/tmp/cpsat-size-');
let full;
if(previous)full=JSON.parse(fs.readFileSync(path.join(root,'evidence/full-package-manifest.json'),'utf8'));
else {
let packaging=fs.readFileSync(path.join(repo,'scripts/package_solvers.mjs'),'utf8');
packaging=packaging.replace("const root = path.resolve(import.meta.dirname, '..');",`const root = ${JSON.stringify(repo)};`)
 .replace("const outputRoot = path.join(packageRoot, 'build/solver-packages');",`const outputRoot = ${JSON.stringify(staging)};`)
 .replace(' of solvers) {'," of solvers.filter(s => s.entry === 'cp-sat')) {");
fs.writeFileSync(path.join(staging,'package.mjs'),packaging);
const packagingLog=execFileSync('node',[path.join(staging,'package.mjs')],{env,encoding:'utf8'});
fs.writeFileSync(path.join(root,'evidence/current-package-build.txt'),packagingLog);
full=JSON.parse(execFileSync('npm',['pack','--ignore-scripts','--json','--pack-destination',staging],{cwd:path.join(repo,'javascript'),env,encoding:'utf8'}))[0];
fs.writeFileSync(path.join(root,'evidence/full-package-manifest.json'),JSON.stringify(full,null,2)+'\n');
}
const files={
  'ours-jspi-wasm':'javascript/build/javascript/wasm/cp_sat_runtime.wasm',
  'ours-asyncify-wasm':'javascript/build/javascript/wasm/cp_sat_runtime_asyncify.wasm',
  'ours-jspi-browser-glue':'javascript/build/javascript/wasm/cp_sat_runtime.js',
  'ours-asyncify-browser-glue':'javascript/build/javascript/wasm/cp_sat_runtime_asyncify.js',
  'ours-browser-api':'javascript/build/javascript/browser/cp-sat.js',
  'ours-node-api':'javascript/build/javascript/node/cp-sat.js',
  'ours-browser-worker':'javascript/build/javascript/browser/cp_sat/worker.js',
  'ours-jspi-node-glue':'javascript/build/javascript/node-wasm/cp_sat_runtime_node.js',
  'competitor-threaded-wasm':path.join(competitor,'build/threaded/cpsat.wasm'),
  'competitor-portable-wasm':path.join(competitor,'build/portable/cpsat.wasm'),
  'competitor-threaded-glue':path.join(competitor,'build/threaded/cpsat.mjs'),
  'competitor-portable-glue':path.join(competitor,'build/portable/cpsat.mjs'),
};
const assets={};
for(const [name,relative] of Object.entries(files)){
  const p=path.resolve(repo,relative),data=fs.readFileSync(p);
  assets[name]=previous?.assets[name]?{...previous.assets[name],path:p}:{path:p,raw:data.length,gzip9:gzipSync(data,{level:9}).length,brotli11:brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).length};
}
// Resolve local static ESM imports, including dependencies, to count a cold import's
// unbundled module closure. This is transfer bytes, not a minified browser bundle.
function closure(entry){
 const seen=new Set();
 function visit(p){
  if(seen.has(p))return;seen.add(p);
  const source=fs.readFileSync(p,'utf8');
  const re=/(?:^|\n)(?:import|export)\s+(?:[^;'";]*?\s+from\s*)?['"]([^'"]+)['"]/g;
  for(const match of source.matchAll(re)){
   const spec=match[1];
   if(spec.startsWith('node:'))continue;
   let target;
   if(spec.startsWith('.'))target=path.resolve(path.dirname(p),spec);
   else if(spec.startsWith('@bufbuild/protobuf')){
    const sub=spec.slice('@bufbuild/protobuf'.length)||'/index';
    target=path.join(competitor,'node_modules/@bufbuild/protobuf/dist/esm',sub==='/'?'index.js':sub.slice(1)+(sub.endsWith('.js')?'':'.js'));
    if(!fs.existsSync(target))target=path.join(competitor,'node_modules/@bufbuild/protobuf/dist/esm',sub.slice(1),'index.js');
   }else throw Error('Unhandled external module '+spec);
   visit(target);
  }
 }
 visit(entry);
 const rows=[...seen].map(p=>{const b=fs.readFileSync(p);return {path:p,raw:b.length,gzip9:gzipSync(b,{level:9}).length,brotli11:brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).length};});
 return {files:rows,raw:rows.reduce((s,x)=>s+x.raw,0),gzip9:rows.reduce((s,x)=>s+x.gzip9,0),brotli11:rows.reduce((s,x)=>s+x.brotli11,0)};
}
const imports={ours:closure(path.join(repo,'javascript/build/javascript/browser/cp-sat.js')),competitor:closure(path.join(competitor,'dist/index.portable.js'))};
const result={staging,assets,imports,tarballs:{ours:path.join(staging,'cp-sat.tgz'),full:path.join(staging,full.filename),competitor:'/tmp/cpsat-js-1.5.1.tgz'}};
result.packages=previous?.packages||JSON.parse(execFileSync('python3',['-c',`
import sys,json,tarfile,pathlib,hashlib
out={}
for name,p in json.loads(sys.argv[1]).items():
 with tarfile.open(p) as t:
  files=[m for m in t if m.isfile()]
  manifest=json.load(t.extractfile('package/package.json'))
  out[name]={'name':manifest['name'],'version':manifest['version'],'packed':pathlib.Path(p).stat().st_size,'unpacked':sum(m.size for m in files),'files':len(files),'dependencies':manifest.get('dependencies',{}),'sha256':hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest(),'wasm_bytes':sum(m.size for m in files if m.name.endswith('.wasm')),'map_bytes':sum(m.size for m in files if m.name.endswith('.map'))}
print(json.dumps(out))
`,JSON.stringify(result.tarballs)],{encoding:'utf8'}));
fs.writeFileSync(path.join(root,'results/sizes.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({staging,assets,imports:Object.fromEntries(Object.entries(imports).map(([k,v])=>[k,{raw:v.raw,gzip9:v.gzip9,brotli11:v.brotli11,files:v.files.length}]))},null,2));
