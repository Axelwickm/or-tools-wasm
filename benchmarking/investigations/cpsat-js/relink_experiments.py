"""Relink existing objects into /tmp only. No production source/artifact mutation.
Use only after benchmarks finish; compilation must not compete with measurements.
"""
import json,pathlib,shlex,subprocess
root=pathlib.Path(__file__).resolve().parent
repo=root.parents[2]
base=shlex.split((repo/'build/CMakeFiles/cp_sat_runtime_node.dir/link.txt').read_text())
for variant in ['control','no-oz','dlmalloc','sync']:
    dest=pathlib.Path('/tmp/cpsat-ablation')/variant;dest.mkdir(parents=True,exist_ok=True)
    cmd=base.copy()
    cmd[cmd.index('-o')+1]=str(dest/'cp_sat_runtime_node.js')
    if variant=='no-oz':cmd.remove('-sBINARYEN_EXTRA_PASSES=-Oz')
    if variant=='dlmalloc':cmd[cmd.index('-sMALLOC=mimalloc')]='-sMALLOC=dlmalloc'
    if variant=='sync':cmd=[x for x in cmd if not x.startswith('-sJSPI') and x!='-sASYNCIFY_IGNORE_INDIRECT=1']
    (root/'evidence'/f'relink-{variant}.json').write_text(json.dumps(cmd,indent=2)+'\n')
    with (root/'logs'/f'relink-{variant}.log').open('w') as log:
        subprocess.run(cmd,cwd=repo/'build',stdout=log,stderr=subprocess.STDOUT,check=True)
    # ESM module scope required for generated .js glue.
    (dest/'package.json').write_text('{"type":"module"}\n')
    subprocess.run(['node',str(root/'patch_experiment_glue.mjs'),variant],check=True)
    print(variant,(dest/'cp_sat_runtime_node.wasm').stat().st_size,flush=True)
