"""Same serialized inputs through the native C++ SolveWrapper (no Python model rebuild)."""
import json,os,pathlib,sys,time
t0=time.perf_counter()
from ortools.sat import cp_model_pb2,sat_parameters_pb2
from ortools.sat.python import cp_model_helper
import ortools
init_ms=(time.perf_counter()-t0)*1000
root=pathlib.Path(__file__).resolve().parent
problem,workers=sys.argv[1:3]
reps=int(sys.argv[3]) if len(sys.argv)>3 else 5
logs=len(sys.argv)>4 and sys.argv[4]=='1'
model=cp_model_pb2.CpModelProto.FromString((root/'models'/f'{problem}.pb').read_bytes())
params_path=pathlib.Path(os.environ['PARAMS_OVERRIDE']) if 'PARAMS_OVERRIDE' in os.environ else root/'models'/f'params_{workers}{"_proxy" if problem=="proxy_512_mip" else ""}{"_logs" if logs else ""}.pb'
params=sat_parameters_pb2.SatParameters.FromString(params_path.read_bytes())
# 9.15 uses pybind-backed protos; 9.12 accepts google.protobuf directly.
if hasattr(cp_model_helper,'CpModelProto'):
    new_model=cp_model_helper.CpModelProto();new_model.parse_text_format(str(model));model=new_model
    new_params=cp_model_helper.SatParameters();new_params.parse_text_format(str(params));params=new_params
rows=[]
for run in range(-1,reps):
    t=time.perf_counter()
    solver=cp_model_helper.SolveWrapper();solver.set_parameters(params)
    copied=time.perf_counter()
    response=solver.solve(model)
    solved=time.perf_counter()
    row=dict(engine='native-'+ortools.__version__,problem=problem,workers=int(workers),run=run,warmup=run<0,init_ms=init_ms,
             copy_ms=(copied-t)*1000,call_ms=(solved-copied)*1000,solver_ms=response.wall_time*1000,
             status=int(response.status),objective=response.objective_value,bound=response.best_objective_bound,
             deterministic_time=response.deterministic_time,branches=response.num_branches,conflicts=response.num_conflicts,
             solution=list(response.solution),solution_info=response.solution_info)
    row['extract_ms']=(time.perf_counter()-solved)*1000
    row['total_ms']=(time.perf_counter()-t)*1000
    if logs:(root/'logs'/f'{row["engine"]}-{problem}-{workers}-{run}.log').write_text(response.solve_log)
    rows.append(row)
print(json.dumps(rows))
