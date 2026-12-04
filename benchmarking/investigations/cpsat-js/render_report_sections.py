"""Insert measured tables into the report; interpretation remains explicit prose."""
import json,pathlib,re,statistics
root=pathlib.Path(__file__).resolve().parent
summary=json.loads((root/'results/summary.json').read_text())
index={(r['suite'],r['engine'],r['problem'],r['workers']):r for r in summary}
def get(engine,problem,w,suite=None):
    return index[(suite or ('extra' if problem=='jobshop_10x10' else 'main'),engine,problem,w)]
def fmt(n):return f'{n:,.2f}' if abs(n)<10 else f'{n:,.1f}'
def table(headers,rows):return '\n'.join(['| '+' | '.join(headers)+' |','|'+'|'.join(['---']*len(headers))+'|']+['| '+' | '.join(map(str,row))+' |' for row in rows])
def measured(r):return fmt(r['call_ms_median'] if r['problem']=='tiny' else r['solver_ms_median'])
text=[]
text.append('**Verdict: cpsat-js is not generally faster on equivalent workloads.** Our JSPI build wins the larger tested workloads at eight workers; cpsat-js wins the tiny public-API case and some one-/two-worker job-shop cells. The headline 9.43× and ~19× claims are not comparable to our existing 1.7–1.8× MIP result because the headline models are unavailable. Our own scheduling model produces about **40×** one-to-eight-worker speedup, while the same model gives cpsat-js about **32×**. Both activate the same named portfolios; there is no evidence of missing parallel CP-SAT functionality in our build.')
rows=[]
for p in ['binary_mip_95x10','employee_scheduling','jobshop_8x8','jobshop_10x10','tiny']:
    for w in [1,2,4,8]:
        a=get('ours-jspi',p,w);b=get('competitor-threaded',p,w)
        assert a['statuses']==b['statuses']=='4'
        metric='call_ms_median' if p=='tiny' else 'solver_ms_median'
        rows.append([p,w,measured(a),measured(b),measured(get('native-9.12.4544',p,w)),measured(get('native-9.15.6755',p,w)),f"{b[metric]/a[metric]:.2f}×",f"OPTIMAL {a['objective_median']:g}"])
text.append('All times below are **milliseconds**, medians of five warm runs. The last ratio is **cpsat-js time / our time**: above 1 favors ours. All listed solutions are proven optimal with matching bounds. Tiny uses high-resolution entry-call time; other rows use solver wall time. Full IQRs, ranges, and all samples are linked in [RESULTS.md](RESULTS.md).')
text.append(table(['Workload','Workers','Ours JSPI','cpsat-js threaded','Native 9.12','Native 9.15','cpsat-js / ours','Quality'],rows))
rows=[]
for p in ['binary_mip_95x10','employee_scheduling','jobshop_8x8','jobshop_10x10']:
    a=get('ours-jspi',p,1);a8=get('ours-jspi',p,8);b=get('competitor-threaded',p,1);b8=get('competitor-threaded',p,8)
    rows.append([p,f"{a['solver_ms_median']/a8['solver_ms_median']:.2f}×",f"{b['solver_ms_median']/b8['solver_ms_median']:.2f}×",fmt(get('competitor-portable',p,1)['solver_ms_median'])])
text.append('Within-library speedups are a separate question from absolute cross-library speed. Values below 1 mean eight workers were slower. The portable column is the competitor’s separately compiled one-worker binary; ours has no separate portable binary.')
text.append(table(['Workload','Our 1→8 speedup','cpsat-js 1→8 speedup','cpsat-js portable 1-worker ms'],rows))
text.append('The competitor is about 1.16× faster on the 8×8 job shop at one worker (55 versus 64 ms), and 1.29× faster on the 10×10 job shop at two workers (526 versus 681 ms). Conversely, on the 10×10 job shop, four workers beat eight in both libraries: ours 162 versus 196 ms, competitor 186 versus 450 ms. This directly contradicts treating 2–4 workers as universally undesirable. Small differences should be read alongside the ranges rather than as universal rankings.')
text.append('### Fixed-budget 512-variable proxy: quality, not optimal solve time\n\nEvery run below ends FEASIBLE near its common five-second limit. None proves optimality. A smaller time or different incumbent must not be reported as a faster optimal solve. Higher objectives and lower upper bounds are better for this maximization model. Entries show median objective/bound with observed ranges; no aggregate “winner” is assigned.')
rows=[]
for w in [1,2,4,8]:
    engines=['ours-jspi','competitor-threaded','native-9.12.4544','native-9.15.6755']+(['competitor-portable'] if w==1 else [])
    for e in engines:
        r=get(e,'proxy_512_mip',w);assert r['statuses']=='2'
        rows.append([e,w,fmt(r['solver_ms_median']),f"{r['objective_median']:g} [{r['objective_min']:g}–{r['objective_max']:g}]",f"{r['bound_median']:g} [{r['bound_min']:g}–{r['bound_max']:g}]"])
text.append(table(['Engine','Workers','Median ms at timeout','Objective [range]','Upper bound [range]'],rows))
text.append('### Public API and phase costs\n\nThe core suite bypasses high-level wrappers so input bytes and timing boundaries are controlled. These additional measurements use each public builder and solver. Model semantics are checked after serialization, including the competitor’s separate lower/upper rows and finite infinity convention. There are 50 warm tiny runs and five warm MIP runs. Serialization is measured as a separate probe; `solve()` serializes again internally, so **do not add that probe a second time** to an end-to-end total. Call time includes internal serialization, bridge, solver, response decoding and wrapper work.')
rows=[]
for p in ['tiny','binary_mip_95x10']:
    for w in [1,8]:
        for e in ['public-ours','public-competitor']:
            r=get(e,p,w,'public')
            rows.append([e,p,w,r['n'],fmt(r['construction_ms_median']),fmt(r['serialization_ms_median']),fmt(r['call_ms_median'])])
text.append(table(['API','Model','Workers','n','Construct ms','Serialize ms','Solve call ms'],rows))
a=get('public-ours','tiny',1,'public')['call_ms_median'];b=get('public-competitor','tiny',1,'public')['call_ms_median']
text.append(f'For the raw boundary, `copy_ms` and `extract_ms` are retained in the CSV; they are small compared with the larger solve times. Our public tiny one-worker call is about {a/b:.2f}× slower ({a:.2f} versus {b:.2f} ms), an absolute difference of roughly {a-b:.2f} ms. That is a real overhead disadvantage for repeated tiny tasks, not an explanation for multi-second solver differences. Native timing ratios likewise mix instruction cost with search trajectory: employee scheduling used 112,090 branches / 2.317 deterministic seconds in competitor WASM, versus 106,416 / 1.056 in native 9.12; ours used 78,389 / 0.958, versus 92,771 / 1.562 in native 9.15.')
performance='\n\n'.join(text)

sizes=json.loads((root/'results/sizes.json').read_text()) if (root/'results/sizes.json').exists() else None
size_text=None
if sizes:
    parts=['Sizes use decimal MB (1,000,000 bytes); memory uses MiB. Current standalone packaging was rebuilt in an isolated `/tmp` staging directory using the repository’s packaging algorithm and current 2.2.0 artifacts. The old 2.1.0 tarball was excluded. npm tarballs do not include installed dependencies.']
    rows=[]
    for k in ['competitor','ours','full']:
        p=sizes['packages'][k];rows.append([p['name'],p['version'],f"{p['packed']/1e6:.3f}",f"{p['unpacked']/1e6:.3f}",p['files'],f"{p['wasm_bytes']/1e6:.3f}",f"{p['map_bytes']/1e6:.3f}"])
    parts.append(table(['Package','Version','Tarball MB','Unpacked MB','Files','WASM MB','Maps MB'],rows))
    rows=[]
    for k,v in sizes['assets'].items():rows.append([k,f"{v['raw']/1e6:.3f}",f"{v['gzip9']/1e6:.3f}",f"{v['brotli11']/1e6:.3f}"])
    parts.append('Actual individual artifacts, compressed locally at gzip level 9 and Brotli quality 11. These are byte counts, not measured network latency or a claim that hosting uses those settings.')
    parts.append(table(['Asset','Raw MB','gzip MB','Brotli MB'],rows))
    rows=[]
    for e in ['ours','competitor']:
        v=sizes['imports'][e];rows.append([e,len(v['files']),f"{v['raw']/1e6:.3f}",f"{v['gzip9']/1e6:.3f}",f"{v['brotli11']/1e6:.3f}"])
    parts.append('Unbundled static browser-API import closure, including the competitor’s protobuf dependency, excluding lazy runtime glue/WASM. Compression totals sum individual files. A bundler can tree-shake, combine and minify these differently; this is not a claimed Vite production bundle size.')
    parts.append(table(['API closure','Files','Raw MB','gzip MB','Brotli MB'],rows))
    rows=[]
    for label,api,glue,wasm in [('ours JSPI','ours','ours-jspi-browser-glue','ours-jspi-wasm'),('ours Asyncify','ours','ours-asyncify-browser-glue','ours-asyncify-wasm'),('competitor threaded','competitor','competitor-threaded-glue','competitor-threaded-wasm'),('competitor portable','competitor','competitor-portable-glue','competitor-portable-wasm')]:
        rows.append([label]+[f"{(sizes['imports'][api][field]+sizes['assets'][glue][field]+sizes['assets'][wasm][field])/1e6:.3f}" for field in ['raw','gzip9','brotli11']])
    parts.append('Approximate direct browser path payload: static API closure + selected runtime glue + selected WASM. The runtime selects one WASM flavor; installing both does not mean downloading both for one solve. Maps and declarations are excluded. Our default isolated-browser worker execution may additionally load the separately listed browser-worker bundle; pthreads reuse the compiled module/shared memory and do not imply eight independent WASM downloads. Browser request traces were not measured.')
    parts.append(table(['Direct runtime path','Raw MB','gzip MB','Brotli MB'],rows))
    initial={}
    for p in (root/'results').glob('init-*.json'):
        if p.name.endswith('metadata.json'):continue
        row=json.loads(p.read_text())[0]
        pool=re.search(r'-pool(\d+)-',p.name).group(1)
        initial.setdefault((row['engine'],pool),[]).append(row)
    rows=[]
    for (e,pool),a in sorted(initial.items()):
        med=lambda k:statistics.median(r[k] for r in a)
        rows.append([e,pool if e!='competitor-portable' else '0',len(a),fmt(med('init_ms')),fmt(med('call_ms')),fmt(med('init_ms')+med('call_ms')),fmt(med('initial_heap_bytes')/2**20),fmt(med('heap_bytes')/2**20),fmt(med('rss_bytes')/2**20)])
    parts.append('Fresh Node process measurements (five independent starts per cell; cached local files), tiny model and one solver worker. Factory initialization excludes public API import. The first call includes lazy compilation/first-search costs. The total column adds the two medians, not a separately measured median of sums. Pool 32 is an explicit pool-size experiment under the same eight-core affinity, not an unrestricted-host default measurement. No further Asyncify initialization experiments were run after the user made that coverage optional.')
    parts.append(table(['Runtime','Pool','n','Factory ms','First call ms','Sum ms','WASM after factory MiB','After solve MiB','Process RSS MiB'],rows))
    parts.append('The public entry-point import itself measured a median 39.3 ms for ours and 63.9 ms for the pristine npm competitor across four fresh API benchmark processes each. These include Node module loading and evaluation, exclude factory initialization, and do not simulate browser network loading. The configured 16 MiB initial memory in our generated glue grows to approximately 19.2 MiB during factory initialization; the table reports the latter observed capacity.')
    parts.append('WASM memory figures are allocated linear-memory capacity, not live object usage. End-of-solve capacity captures retained growth because WASM memory does not shrink. RSS is a post-solve process reading, **not peak RSS**. The repeated main-suite maximum capacity and detailed asset hashes remain available in raw JSON. Full `or-tools-wasm` package size includes all solver families and must not be compared to cpsat-js as if it were the standalone CP-SAT package.')
    size_text='\n\n'.join(parts)

report=(root/'README.md').read_text()
for label,value in [('PERFORMANCE',performance),('SIZES',size_text)]:
    if value is None:continue
    pattern=f'<!-- {label} -->(?:[\\s\\S]*?<!-- END {label} -->)?'
    replacement=f'<!-- {label} -->\n\n{value}\n\n<!-- END {label} -->'
    report=re.sub(pattern,lambda _:replacement,report)
(root/'README.md').write_text(report)
print('Rendered performance'+(' and sizes' if sizes else ''))
