import pathlib
from ortools.sat import sat_parameters_pb2
root=pathlib.Path(__file__).resolve().parent/'models'
p=sat_parameters_pb2.SatParameters(num_workers=1,random_seed=1,max_time_in_seconds=30,linearization_level=2)
(root/'params_maxlp.pb').write_bytes(p.SerializeToString(deterministic=True))
for w in [1,8]:
    p=sat_parameters_pb2.SatParameters(num_workers=w,random_seed=1,max_time_in_seconds=30,
        binary_minimization_algorithm=1,share_glue_clauses=False,shared_tree_num_workers=0,shaving_search_deterministic_time=0.001)
    (root/f'params_legacy_{w}.pb').write_bytes(p.SerializeToString(deterministic=True))
