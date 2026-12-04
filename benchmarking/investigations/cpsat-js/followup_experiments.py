"""Sequential follow-ups, run only after run_suite.py finishes.
Groups: public, diagnostics, asyncify, ablations, initialization, hard.
"""
import hashlib,json,os,pathlib,subprocess,sys,time
root=pathlib.Path(__file__).resolve().parent
cpus=os.environ.get('BENCH_CPUS','0,2,4,6,8,10,12,14')
group=sys.argv[1]
def run(name,cmd,env=None):
    dest=root/'results'/f'{name}.json'
    if dest.exists():return
    print(time.strftime('%H:%M:%S'),name,flush=True)
    metadata={'time':time.time(),'command':['taskset','-c',cpus]+cmd,'overrides':env or {},'load':os.getloadavg()}
    metadata['override_hashes']={k:hashlib.sha256(pathlib.Path(v).read_bytes()).hexdigest() for k,v in (env or {}).items() if k.endswith('_OVERRIDE')}
    (root/'results'/f'{name}.metadata.json').write_text(json.dumps(metadata,indent=2)+'\n')
    result=subprocess.run(['taskset','-c',cpus]+cmd,env={**os.environ,**(env or {})},capture_output=True,text=True,timeout=400)
    (root/'logs'/f'{name}.stderr').write_text(result.stderr)
    if result.returncode:raise RuntimeError(result.stderr[:4000])
    rows=json.loads(result.stdout)
    if group in ['ablations','portfolio']:
        for r in rows:r['engine']=name.split('--')[1]
    dest.write_text(json.dumps(rows,indent=2)+'\n')
    print([(r['run'],round(r['solver_ms'],2),r['status'],r['objective'],r['bound']) for r in rows],flush=True)
wasm=lambda e,p,w,n=5,logs=0:['node',str(root/'wasm_runner.mjs'),e,p,str(w),str(n),str(logs)]
if group=='public':
    for p in ['tiny','binary_mip_95x10']:
        for w in [1,8]:
            for e in ['ours','competitor']:
                run(f'public-{e}-{p}-{w}',['node',str(root/'public_runner.mjs'),e,p,str(w),'50' if p=='tiny' else '5'])
elif group=='diagnostics':
    for p in ['binary_mip_95x10','employee_scheduling','jobshop_10x10']:
        for w in [1,2,4,8]:
            for e in ['ours-jspi','competitor-threaded']:
                run(f'diagnostic-{e}-{p}-{w}',wasm(e,p,w,0,1))
elif group=='asyncify':
    for p in ['tiny','binary_mip_95x10','employee_scheduling','jobshop_10x10']:
        for w in [1,8]:run(f'asyncify-ours-{p}-{w}',wasm('ours-asyncify',p,w))
elif group=='ablations':
    for p in ['binary_mip_95x10','employee_scheduling']:
        for w in [1,8]:
            for variant in ['control','no-oz','dlmalloc','sync']:
                d=pathlib.Path('/tmp/cpsat-ablation')/variant
                # Always pair the generated JS with its WASM: EM_ASM addresses
                # change when the allocator or other linked objects change.
                env={'WASM_OVERRIDE':str(d/'cp_sat_runtime_node.wasm'),'GLUE_OVERRIDE':str(d/'cp_sat_runtime_node.js')}
                run(f'ablation--{variant}--{p}-{w}',wasm('ours-jspi',p,w),env)
elif group=='initialization':
    for repeat in range(5):
        for e in ['ours-jspi','competitor-threaded','competitor-portable']:
            for pool in ([8,32] if e.startswith('ours') else [10]):
                run(f'init-{e}-pool{pool}-{repeat}',wasm(e,'tiny',1,0),{'POOL_SIZE':str(pool)})
elif group=='portfolio':
    for e in ['ours-jspi','competitor-threaded']:
        run(f'ablation--{e}-maxlp--employee_scheduling-1',wasm(e,'employee_scheduling',1),{'PARAMS_OVERRIDE':str(root/'models/params_maxlp.pb')})
        for w in [1,8]:
            previous=cpus;cpus='0'
            run(f'ablation--{e}-onecore--employee_scheduling-{w}',wasm(e,'employee_scheduling',w),{'POOL_SIZE':'8'})
            cpus=previous
    for w in [1,8]:
        run(f'ablation--ours-legacy-defaults--binary_mip_95x10-{w}',wasm('ours-jspi','binary_mip_95x10',w),{'PARAMS_OVERRIDE':str(root/f'models/params_legacy_{w}.pb')})
elif group=='hard':
    for w in [1,2,4,8]:
        for e in ['ours-jspi','competitor-threaded','native-912','native-915']:
            cmd=([f'/tmp/cpsat-{e}/bin/python',str(root/'native_runner.py'),'jobshop_10x10',str(w),'5'] if e.startswith('native') else wasm(e,'jobshop_10x10',w))
            run(f'extra-{e}-jobshop_10x10-{w}',cmd)
    run('extra-competitor-portable-jobshop_10x10-1',wasm('competitor-portable','jobshop_10x10',1))
else:raise SystemExit('Unknown group')
