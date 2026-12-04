"""CP-SAT models and independent assignment checks for the benchmark suite."""
import time

from ortools.sat.python import cp_model


def build_model(problem):
    model = cp_model.CpModel()
    model.name = problem['problem']
    if problem['problem'] == 'employee_scheduling':
        p = problem['modelData']
        x = [[[model.new_bool_var(f'e{e}_d{d}_s{s}') for s in range(p['shifts'])]
              for d in range(p['days'])] for e in range(p['employees'])]
        for d in range(p['days']):
            for s, need in enumerate(p['staffing']):
                model.add(sum(employee[d][s] for employee in x) == need)
                model.add(sum(employee[d][s] for employee in x[:p['seniorEmployees']]) >= 1)
        for employee in x:
            for d in range(p['days']):
                model.add(sum(employee[d]) <= 1)
                if d + 1 < p['days']:
                    model.add(employee[d][2] + employee[d + 1][0] <= 1)
            for d in range(p['days'] - p['maxConsecutiveDays']):
                model.add(sum(v for day in employee[d:d + p['maxConsecutiveDays'] + 1] for v in day)
                          <= p['maxConsecutiveDays'])
            model.add_linear_constraint(sum(v for day in employee for v in day),
                                        p['minAssignments'], p['maxAssignments'])
        selected = [v for employee in x for day in employee for v in day]
        if len(selected) != problem['variables'] or len(p['preferences']) != len(selected):
            raise ValueError('Employee scheduling fixture has inconsistent dimensions')
        model.maximize(sum(w * v for w, v in zip(p['preferences'], selected)))
    elif problem['problem'] == 'binary_mip_95x10':
        n, rows = problem['variables'], problem['constraints']
        value = lambda i, modulus: ((i * 1103515245 + 12345) & 0x7fffffff) % modulus + 1
        selected = [model.new_bool_var(f'x{i}') for i in range(n)]
        for row in range(rows):
            model.add_linear_constraint(sum(value(row * n + i, 17) * v for i, v in enumerate(selected)),
                                        0, 25 * n // rows)
        model.maximize(sum(value(i, 101) * v for i, v in enumerate(selected)))
    else:
        raise ValueError(f"Unknown CP-SAT benchmark: {problem['problem']}")
    return model


def validate_solution(model, response, expected):
    if response.status != cp_model.OPTIMAL:
        raise ValueError(f'Expected OPTIMAL, got {response.status}')
    proto, solution = model.proto, response.solution
    if len(solution) != len(proto.variables):
        raise ValueError('Incomplete solution')
    def in_domain(value, domain):
        return any(domain[i] <= value <= domain[i + 1] for i in range(0, len(domain), 2))
    for i, variable in enumerate(proto.variables):
        if not in_domain(solution[i], variable.domain):
            raise ValueError(f'Invalid variable {i}')
    for i, constraint in enumerate(proto.constraints):
        if not constraint.has_linear() or constraint.enforcement_literal:
            raise ValueError('Unsupported benchmark constraint')
        row = constraint.linear
        activity = sum(solution[v] * c for v, c in zip(row.vars, row.coeffs))
        if not in_domain(activity, row.domain):
            raise ValueError(f'Violated constraint {i}')
    objective = proto.objective
    actual = (sum(solution[v] * c for v, c in zip(objective.vars, objective.coeffs))
              + objective.offset) * (objective.scaling_factor or 1)
    if actual != expected or response.objective_value != actual or response.best_objective_bound != actual:
        raise ValueError(f'Objective/bound mismatch: expected {expected}, got {actual}')


def solve_cp_sat(problem, threads):
    start = time.perf_counter()
    model = build_model(problem)
    model_ms = (time.perf_counter() - start) * 1000
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = problem['timeLimitSeconds']
    solver.parameters.random_seed = problem['randomSeed']
    solver.parameters.num_workers = threads
    start = time.perf_counter()
    solver.solve(model)
    call_ms = (time.perf_counter() - start) * 1000
    response = solver.response_proto
    validate_solution(model, response, problem['expectedObjective'])
    return 'OPTIMAL', str(response.objective_value), {
        'best_bound': response.best_objective_bound,
        'solver_ms': f'{response.wall_time * 1000:.3f}',
        'model_ms': f'{model_ms:.3f}',
        'solve_call_ms': f'{call_ms:.3f}',
        'validated': 'true',
        'runtime': 'native',
    }
