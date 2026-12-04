"""Summarize warm samples. Never combine timed-out and optimal timing claims."""
import csv,json,pathlib,statistics,collections
root=pathlib.Path(__file__).resolve().parent
groups=collections.defaultdict(list)
for p in (root/'results').glob('*.json'):
    if p.name.endswith('metadata.json') or not p.name.startswith(('main-','asyncify-','ablation-','public-','extra-')):continue
    rows=json.loads(p.read_text())
    for r in rows:
        if not r['warmup']:groups[(p.name.split('-')[0],r['engine'],r['problem'],r['workers'])].append(r)
def q(a,f):
    a=sorted(a);i=(len(a)-1)*f;l=int(i);u=min(l+1,len(a)-1)
    return a[l]+(a[u]-a[l])*(i-l)
summary=[]
for (suite,engine,problem,workers),rows in sorted(groups.items()):
    r=dict(suite=suite,engine=engine,problem=problem,workers=workers,n=len(rows),statuses=','.join(str(s) for s in sorted({r['status'] for r in rows})))
    for key in ['solver_ms','call_ms','copy_ms','extract_ms','total_ms','init_ms','import_ms','construction_ms','serialization_ms','heap_bytes','initial_heap_bytes','rss_bytes']:
        a=[x[key] for x in rows if key in x]
        if not a:continue
        r[key+'_median']=statistics.median(a)
        if key in ['solver_ms','call_ms']:r.update({key+'_min':min(a),key+'_q25':q(a,.25),key+'_q75':q(a,.75),key+'_max':max(a)})
    for key in ['objective','bound']:
        a=[x[key] for x in rows];r.update({key+'_min':min(a),key+'_median':statistics.median(a),key+'_max':max(a)})
    summary.append(r)
(root/'results/summary.json').write_text(json.dumps(summary,indent=2)+'\n')
with (root/'results/summary.csv').open('w') as f:
    writer=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for r in summary for k in r)))
    writer.writeheader();writer.writerows(summary)
out=['| Workload | Engine | Workers | n | Median solve ms | IQR ms | Range ms | Status | Objective | Bound |','|---|---|---:|---:|---:|---|---|---|---|---|']
for r in summary:
    if r['suite'] not in ['main','extra','asyncify']:continue
    out.append(f"| {r['problem']} | {r['engine']} | {r['workers']} | {r['n']} | {r['solver_ms_median']:.2f} | {r['solver_ms_q25']:.2f}–{r['solver_ms_q75']:.2f} | {r['solver_ms_min']:.2f}–{r['solver_ms_max']:.2f} | {r['statuses']} | {r['objective_min']:g}–{r['objective_max']:g} | {r['bound_min']:g}–{r['bound_max']:g} |")
(root/'RESULTS.md').write_text('# All measured cells\n\nWarm samples only. Status 4 = OPTIMAL; 2 = FEASIBLE at limit. Solver timers in WASM have approximately millisecond resolution; use call_ms in summary.csv for tiny workloads.\n\n'+'\n'.join(out)+'\n')
print('Summarized',len(summary),'cells')
