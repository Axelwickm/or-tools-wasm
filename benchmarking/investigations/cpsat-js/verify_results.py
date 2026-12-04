"""Independent integer arithmetic verification, including ALL returned solutions.
Checks variable domains, enforcement literals, linear rows, intervals, no-overlap,
objective recomputation, bound direction, and equality of all claimed optima.
Raises rather than silently accepting any unsupported constraint or bad result.
"""
import json,pathlib
from ortools.sat import cp_model_pb2
root=pathlib.Path(__file__).resolve().parent
models={p.stem:cp_model_pb2.CpModelProto.FromString(p.read_bytes()) for p in (root/'models').glob('*.pb') if not p.name.startswith('params')}
optima={}; count=0
def domain(value,d):return any(lo<=value<=hi for lo,hi in zip(d[::2],d[1::2]))
for path in sorted((root/'results').glob('*.json')):
    if path.name.endswith('metadata.json') or path.name.startswith('summary'):continue
    rows=json.loads(path.read_text())
    if not isinstance(rows,list):continue
    for r in rows:
        if 'solution' not in r:continue
        m=models[r['problem']];x=r['solution']
        assert r['status'] in (2,4),(path,r)
        assert len(x)==len(m.variables),(path,len(x),len(m.variables))
        for v,variable in zip(x,m.variables):assert isinstance(v,int) and domain(v,list(variable.domain)),(path,variable,v)
        def lit(i):return x[i]!=0 if i>=0 else x[-i-1]==0
        def expr(e):return e.offset+sum(c*x[i] for i,c in zip(e.vars,e.coeffs))
        active=lambda c:all(lit(i) for i in c.enforcement_literal)
        for c in m.constraints:
            if not active(c):continue
            kind=c.WhichOneof('constraint')
            if kind=='linear':assert domain(sum(x[i]*a for i,a in zip(c.linear.vars,c.linear.coeffs)),list(c.linear.domain)),(path,c)
            elif kind=='interval':assert expr(c.interval.start)+expr(c.interval.size)==expr(c.interval.end) and expr(c.interval.size)>=0,(path,c)
            elif kind=='no_overlap':
                intervals=[m.constraints[i].interval for i in c.no_overlap.intervals if active(m.constraints[i])]
                for i,a in enumerate(intervals):
                    for b in intervals[i+1:]:assert expr(a.end)<=expr(b.start) or expr(b.end)<=expr(a.start),(path,a,b)
            else:raise AssertionError(('Unhandled constraint',kind))
        obj=m.objective.scaling_factor*(m.objective.offset+sum(x[i]*a for i,a in zip(m.objective.vars,m.objective.coeffs)))
        assert abs(obj-r['objective'])<1e-6,(path,obj,r['objective'])
        if m.objective.scaling_factor<0:assert r['bound']+1e-6>=obj,(path,r)
        else:assert r['bound']-1e-6<=obj,(path,r)
        if r['status']==4:
            assert abs(obj-r['bound'])<1e-6,(path,r)
            assert optima.setdefault(r['problem'],obj)==obj,(path,optima,r)
        count+=1
report={'verified_solutions':count,'proven_optima':optima,'checks':['domains','all constraints','recomputed objective','bound direction','equal bound at OPTIMAL','cross-run optimum agreement']}
(root/'evidence/verification.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
