"""Generate canonical 9.12 CpModelProto bytes, shared by every implementation."""
import hashlib, json, pathlib, random, time
from ortools.sat.python import cp_model
from ortools.sat import sat_parameters_pb2

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / 'models'
OUT.mkdir(exist_ok=True)
manifest = []

def save(name, build, description):
    t = time.perf_counter()
    m = build()
    construction_ms = (time.perf_counter() - t) * 1000
    assert m.validate() == '', m.validate()
    m.proto.name = name
    t = time.perf_counter()
    data = m.proto.SerializeToString(deterministic=True)
    serialization_ms = (time.perf_counter() - t) * 1000
    (OUT / f'{name}.pb').write_bytes(data)
    manifest.append(dict(name=name, description=description, variables=len(m.proto.variables),
                         constraints=len(m.proto.constraints), sha256=hashlib.sha256(data).hexdigest(),
                         bytes=len(data), construction_ms=construction_ms, serialization_ms=serialization_ms))

def value(i, modulus):
    return ((i * 1103515245 + 12345) & 0x7fffffff) % modulus + 1

def mip(n, rows):
    m = cp_model.CpModel()
    x = [m.new_bool_var(f'x{i}') for i in range(n)]
    for r in range(rows):
        m.add_linear_constraint(sum(value(r*n+i,17)*x[i] for i in range(n)),0,25*n//rows)
    m.maximize(sum(value(i,101)*x[i] for i in range(n)))
    return m

def tiny():
    m = cp_model.CpModel()
    x,y = m.new_int_var(0,10,'x'),m.new_int_var(0,10,'y')
    m.add(x+y<=10)
    m.maximize(2*x+y)
    return m

def employees():
    m = cp_model.CpModel()
    n,days,shifts=16,14,3
    rng=random.Random(741)
    x={(e,d,s):m.new_bool_var(f'e{e}_d{d}_s{s}') for e in range(n) for d in range(days) for s in range(shifts)}
    for d in range(days):
        for s,need in enumerate([3,3,2]):
            m.add(sum(x[e,d,s] for e in range(n))==need)
            m.add(sum(x[e,d,s] for e in range(6))>=1) # senior on every shift
    for e in range(n):
        for d in range(days):
            m.add(sum(x[e,d,s] for s in range(shifts))<=1)
            if d+1<days:
                m.add(x[e,d,2]+x[e,d+1,0]<=1) # night-to-early rest
        for d in range(days-5):
            m.add(sum(x[e,k,s] for k in range(d,d+6) for s in range(shifts))<=5)
        m.add_linear_constraint(sum(x[e,d,s] for d in range(days) for s in range(shifts)),6,8)
    m.maximize(sum(rng.randrange(1,11)*v for v in x.values()))
    return m

def jobshop(size=8):
    m=cp_model.CpModel()
    rng=random.Random(103)
    machines=[[] for _ in range(size)]
    last=[]
    for j in range(size):
        order=list(range(size)); rng.shuffle(order)
        previous=None
        for k,machine in enumerate(order):
            duration=rng.randrange(5,51)
            start=m.new_int_var(0,3000,f's{j}_{k}')
            end=m.new_int_var(0,3000,f'e{j}_{k}')
            interval=m.new_interval_var(start,duration,end,f'i{j}_{k}')
            machines[machine].append(interval)
            if previous is not None: m.add(start>=previous)
            previous=end
        last.append(previous)
    for intervals in machines: m.add_no_overlap(intervals)
    makespan=m.new_int_var(0,3000,'makespan')
    for end in last: m.add(makespan>=end)
    m.minimize(makespan)
    return m

save('tiny',tiny,'Two-variable optimization; optimum 20. Overhead case.')
save('binary_mip_95x10',lambda:mip(95,10),'Exact coefficients, ordering, domains and objective from benchmarking/runners/node/run.mjs; explicit seed 1 and a generous 30s limit.')
save('proxy_512_mip',lambda:mip(512,10),'512-variable proxy extending our binary MIP generator. NOT the unpublished cpsat-js headline model, whose constraints are unavailable.')
save('employee_scheduling',employees,'16 staff, 14 days, 3 shifts; coverage, senior skills, rest, max five consecutive days, balanced workloads and weighted preferences.')
save('jobshop_8x8',jobshop,'Seeded 8-job/8-machine disjunctive job shop, minimize makespan; seed 103.')
save('jobshop_10x10',lambda:jobshop(10),'Harder seeded 10-job/10-machine disjunctive job shop, minimize makespan; seed 103. Added because the 8x8 pilot solved too easily.')
for workers in [1,2,4,8]:
    p=sat_parameters_pb2.SatParameters(num_workers=workers,random_seed=1,max_time_in_seconds=30)
    (OUT/f'params_{workers}.pb').write_bytes(p.SerializeToString(deterministic=True))
    p.log_search_progress=True
    p.log_to_stdout=False
    p.log_to_response=True
    (OUT/f'params_{workers}_logs.pb').write_bytes(p.SerializeToString(deterministic=True))
    # The 512-variable proxy exceeds 30s in the native pilot. Compare quality at
    # a fixed 5s budget instead of treating timeouts as optimal solve-time wins.
    p.max_time_in_seconds=5
    (OUT/f'params_{workers}_proxy_logs.pb').write_bytes(p.SerializeToString(deterministic=True))
    p.log_search_progress=False; p.log_to_response=False
    (OUT/f'params_{workers}_proxy.pb').write_bytes(p.SerializeToString(deterministic=True))
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest,indent=2))
