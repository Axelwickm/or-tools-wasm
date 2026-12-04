"""Sequential processes pinned to the eight physical P cores, no SMT siblings.
Usage: python3 run_suite.py [pilot|main|diagnostics|asyncify]
Environment: BENCH_CPUS, BENCH_REPS, CPSAT_COMPETITOR, NATIVE_912, NATIVE_915.
"""
import hashlib,json,os,pathlib,subprocess,sys,time
root=pathlib.Path(__file__).resolve().parent
mode=sys.argv[1] if len(sys.argv)>1 else 'main'
reps=int(os.environ.get('BENCH_REPS','5'))
cpus=os.environ.get('BENCH_CPUS','0,2,4,6,8,10,12,14')
engines=['ours-jspi','competitor-threaded','native-912','native-915']
problems=[x['name'] for x in json.loads((root/'models/manifest.json').read_text())]
if mode=='pilot':engines=['native-915'];reps=0
if mode=='asyncify':engines=['ours-asyncify']
jobs=[]
for p in problems:
    for wi,w in enumerate([1,2,4,8]):
        ordered=engines[wi%len(engines):]+engines[:wi%len(engines)]
        if mode=='main' and w==1:ordered=ordered+['competitor-portable']
        for e in ordered: jobs.append((e,p,w))
for engine,problem,workers in jobs:
    output=root/'results'/f'{mode}-{engine}-{problem}-{workers}.json'
    if output.exists():continue
    cmd=['taskset','-c',cpus]
    if engine.startswith('native'):
        version=engine.split('-')[1]
        cmd += [os.environ.get('NATIVE_'+version,f'/tmp/cpsat-native-{version}/bin/python'),str(root/'native_runner.py'),problem,str(workers)]
    else:cmd += ['node',str(root/'wasm_runner.mjs'),engine,problem,str(workers)]
    cmd += [str(0 if mode=='diagnostics' else reps),'1' if mode=='diagnostics' else '0']
    print(time.strftime('%H:%M:%S'),mode,engine,problem,workers,flush=True)
    param_path=root/'models'/f'params_{workers}{"_proxy" if problem=="proxy_512_mip" else ""}{"_logs" if mode=="diagnostics" else ""}.pb'
    before={'time':time.time(),'load':os.getloadavg(),'command':cmd,'parameters_sha256':hashlib.sha256(param_path.read_bytes()).hexdigest(),'parameters_hex':param_path.read_bytes().hex(),'affinity':cpus}
    result=subprocess.run(cmd,capture_output=True,text=True,timeout=60+(reps+1)*45)
    (root/'logs'/f'{mode}-{engine}-{problem}-{workers}.stderr').write_text(result.stderr)
    if result.returncode:
        print(result.stderr);raise SystemExit(result.returncode)
    rows=json.loads(result.stdout)
    for r in rows:
        if r['status'] not in [2,4]:raise RuntimeError(f'Unexpected status: {r}')
    output.write_text(json.dumps(rows,indent=2)+'\n')
    (root/'results'/f'{mode}-{engine}-{problem}-{workers}.metadata.json').write_text(json.dumps(before,indent=2)+'\n')
    print([(r['run'],round(r['solver_ms'],2),r['status'],r['objective'],r['bound']) for r in rows],flush=True)
