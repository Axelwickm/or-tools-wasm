import { CpModel, CpSolver, weightedSum } from 'or-tools-wasm/cp-sat';

const INT_MIN = -9223372036854775808n;
const INT_MAX = 9223372036854775807n;
const value = (i, modulus) => (((Math.imul(i, 1103515245) + 12345) & 0x7fffffff) % modulus) + 1;

export function buildCpSatModel(problem) {
  const model = new CpModel();
  model.name = problem.problem;
  if (problem.problem === 'employee_scheduling') {
    const p = problem.modelData;
    const x = Array.from({ length: p.employees }, (_, e) =>
      Array.from({ length: p.days }, (_, d) =>
        Array.from({ length: p.shifts }, (_, s) => model.newBoolVar(`e${e}_d${d}_s${s}`))));
    const add = (variables, lower, upper) => model.addLinearConstraint(
      weightedSum(variables, variables.map(() => 1)), lower, upper);
    for (let d = 0; d < p.days; d++) {
      for (let s = 0; s < p.shifts; s++) {
        add(x.map(employee => employee[d][s]), p.staffing[s], p.staffing[s]);
        add(x.slice(0, p.seniorEmployees).map(employee => employee[d][s]), 1, INT_MAX);
      }
    }
    for (const employee of x) {
      for (let d = 0; d < p.days; d++) {
        add(employee[d], INT_MIN, 1);
        if (d + 1 < p.days) add([employee[d][2], employee[d + 1][0]], INT_MIN, 1);
      }
      for (let d = 0; d < p.days - p.maxConsecutiveDays; d++) {
        add(employee.slice(d, d + p.maxConsecutiveDays + 1).flat(), INT_MIN, p.maxConsecutiveDays);
      }
      add(employee.flat(), p.minAssignments, p.maxAssignments);
    }
    const selected = x.flat(2);
    if (selected.length !== problem.variables || p.preferences.length !== selected.length) {
      throw new Error('Employee scheduling fixture has inconsistent dimensions');
    }
    model.maximize(weightedSum(selected, p.preferences));
  } else if (problem.problem === 'binary_mip_95x10') {
    const selected = Array.from({ length: problem.variables }, (_, i) => model.newBoolVar(`x${i}`));
    for (let row = 0; row < problem.constraints; row++) {
      model.addLinearConstraint(
        weightedSum(selected, selected.map((_, col) => value(row * problem.variables + col, 17))),
        0, Math.floor(25 * problem.variables / problem.constraints));
    }
    model.maximize(weightedSum(selected, selected.map((_, i) => value(i, 101))));
  } else {
    throw new Error(`Unknown CP-SAT benchmark: ${problem.problem}`);
  }
  return model;
}

// Recompute every domain, row and objective from the returned assignment.
// These benchmarks intentionally contain only Boolean variables and linear rows.
export function validateCpSatSolution(model, response, expectedObjective) {
  if (![4, 'OPTIMAL'].includes(response.status)) throw new Error(`Expected OPTIMAL, got ${response.status}`);
  const proto = model.modelProto;
  const solution = response.solution.map(BigInt);
  if (solution.length !== proto.variables.length) throw new Error('Incomplete solution');
  const inDomain = (value, domain) => {
    for (let i = 0; i < domain.length; i += 2) {
      if (value >= BigInt(domain[i]) && value <= BigInt(domain[i + 1])) return true;
    }
    return false;
  };
  proto.variables.forEach((v, i) => {
    if (!inDomain(solution[i], v.domain)) throw new Error(`Invalid variable ${i}`);
  });
  for (const [i, constraint] of proto.constraints.entries()) {
    const row = constraint.linear;
    if (!row || constraint.enforcementLiteral?.length) throw new Error('Unsupported benchmark constraint');
    const activity = row.vars.reduce((total, v, j) => total + solution[v] * BigInt(row.coeffs[j]), 0n);
    if (!inDomain(activity, row.domain)) throw new Error(`Violated constraint ${i}`);
  }
  const objective = proto.objective;
  const raw = objective.vars.reduce((total, v, i) => total + solution[v] * BigInt(objective.coeffs[i]), 0n);
  const actual = (Number(raw) + (objective.offset ?? 0)) * (objective.scalingFactor || 1);
  if (actual !== expectedObjective || response.objectiveValue !== actual || response.bestObjectiveBound !== actual) {
    throw new Error(`Objective/bound mismatch: expected ${expectedObjective}, got ${actual}/${response.objectiveValue}/${response.bestObjectiveBound}`);
  }
}

export async function solveCpSat(problem, threads) {
  const start = performance.now();
  const model = buildCpSatModel(problem);
  const modelMs = performance.now() - start;
  const solver = new CpSolver();
  solver.parameters.maxTimeInSeconds = problem.timeLimitSeconds;
  solver.parameters.randomSeed = problem.randomSeed;
  solver.parameters.numWorkers = threads;
  const callStart = performance.now();
  await solver.solve(model, { executor: 'direct' });
  const callMs = performance.now() - callStart;
  const response = solver.response;
  validateCpSatSolution(model, response, problem.expectedObjective);
  return ['OPTIMAL', String(response.objectiveValue), {
    best_bound: response.bestObjectiveBound,
    solver_ms: (response.wallTime * 1000).toFixed(3),
    model_ms: modelMs.toFixed(3),
    solve_call_ms: callMs.toFixed(3),
    validated: true,
    runtime: typeof WebAssembly.promising === 'function' ? 'jspi' : 'asyncify',
  }];
}
