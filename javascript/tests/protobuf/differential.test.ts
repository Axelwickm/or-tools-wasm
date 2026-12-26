import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { DescMessage } from '@bufbuild/protobuf';
import { decodeNative, encodeNative, nativeSchema } from '../../lib/native_proto.ts';
import { descriptorSet as cpSet } from '../../lib/generated/cp_sat_descriptors.ts';
import { descriptorSet as mpSet } from '../../lib/generated/mp_solver_descriptors.ts';
import { descriptorSet as routingSet } from '../../lib/generated/routing_descriptors.ts';
import { descriptorSet as pdlpSet } from '../../lib/generated/pdlp_descriptors.ts';
import { mathOptProtoType } from '../../lib/mathopt/result_proto.ts';
import { decodeMathOptResponse, encodeMathOptRpc } from '../../lib/mathopt/rpc_proto.ts';
import { encodeRoutingSearchParameters } from '../../lib/routing/search_parameters.ts';
import { decodePdlpSolveLog, encodePdlpParameters } from '../../lib/pdlp/proto.ts';

const cp = nativeSchema(cpSet);
const mp = nativeSchema(mpSet);
const routing = nativeSchema(routingSet);
const pdlp = nativeSchema(pdlpSet);
const min = -(1n << 63n);
const max = (1n << 63n) - 1n;
const oracle = fileURLToPath(new URL('./oracle', import.meta.url));

function native(type: DescMessage, input: string | Uint8Array) {
  return new Uint8Array(execFileSync(oracle, [typeof input === 'string' ? 'text' : 'binary', type.typeName], { input }));
}

// The text fixture is independent of the JS object. Parse both through the
// native class before comparing so map order and packing differences are legal.
function compare(type: DescMessage, text: string, input: object, encoded: Uint8Array = encodeNative(type, input)) {
  const expected = native(type, text);
  assert.deepEqual(native(type, encoded), expected, type.name + ' JS → C++');
  for (const enums of [String, Number]) {
    const sparse = decodeNative(type, expected, enums, false);
    assert.deepEqual(native(type, encodeNative(type, sparse)), expected, type.name + ' C++ → JS → C++');
  }
  return expected;
}

test('CP-SAT nested oneofs, empty branches, negative references and signed limits', () => {
  const type = cp('operations_research.sat.CpModelProto');
  compare(type, `
    variables { name: "λ" domain: [-9223372036854775808, 9223372036854775807] }
    constraints { bool_or {} }
    constraints { enforcement_literal: -1 linear { vars: [0,-1] coeffs: [9007199254740993,-1] domain: [0,0] } }
    constraints { no_overlap_2d { x_intervals: 0 y_intervals: 1 } }
    solution_hint {}
  `, {
    variables: [{ name: 'λ', domain: [min, max] }],
    constraints: [{ boolOr: {} }, { enforcementLiteral: [-1],
      linear: { vars: [0, -1], coeffs: [9007199254740993n, -1], domain: [0, 0] } },
      { noOverlap_2d: { xIntervals: [0], yIntervals: [1] } }],
    solutionHint: {},
  });
});

test('CP-SAT recursive proto2 parameters distinguish unset from explicitly set defaults', () => {
  const type = cp('operations_research.sat.SatParameters');
  const bytes = compare(type, `
    random_seed: 1 restart_algorithms: [NO_RESTART, LUBY_RESTART]
    subsolver_params {} subsolver_params { num_workers: 0 subsolver_params { random_seed: 0 } }
  `, { randomSeed: 1, restartAlgorithms: ['NO_RESTART', 'LUBY_RESTART'],
    subsolverParams: [{}, { numWorkers: 0, subsolverParams: [{ randomSeed: 0 }] }] });
  const sparse = decodeNative<{subsolverParams: {numWorkers?: number}[]}>(type, bytes, String, false);
  assert.equal(Object.prototype.hasOwnProperty.call(sparse.subsolverParams[0], 'numWorkers'), false);
  assert.equal(sparse.subsolverParams[1].numWorkers, 0);
});

test('MPSolver explicit proto2 defaults, infinities and empty nested constraints', () => {
  const type = mp('operations_research.MPModelProto');
  compare(type, `
    maximize: false variable {} variable { lower_bound: -inf upper_bound: inf is_integer: false name: "" }
    general_constraint { indicator_constraint { var_index: 0 var_value: 0 constraint {} } }
    general_constraint { sos_constraint {} }
  `, { maximize: false, variable: [{}, { lowerBound: -Infinity, upperBound: Infinity, isInteger: false, name: '' }],
    generalConstraint: [{ indicatorConstraint: { varIndex: 0, varValue: 0, constraint: {} } }, { sosConstraint: {} }] });
});

test('MPSolver binary solver info, negative zero and repeated solution messages', () => {
  const type = mp('operations_research.MPSolutionResponse');
  const bytes = compare(type, String.raw`
    status: MPSOLVER_OPTIMAL solver_specific_info: "\000\377\200" objective_value: -0.0
    variable_value: [0, -1.5, inf] additional_solutions {} additional_solutions { objective_value: 0 }
  `, { status: 0, solverSpecificInfo: new Uint8Array([0, 255, 128]), objectiveValue: -0,
    variableValue: [0, -1.5, Infinity], additionalSolutions: [{}, { objectiveValue: 0 }] });
  const result = decodeNative<{status: string; objectiveValue: number}>(type, bytes);
  assert.equal(result.status, 'MPSOLVER_OPTIMAL');
  assert.equal(result.objectiveValue, -0);
});

test('Routing preserves durations, enum lists and explicit override paths', () => {
  const input = {
    logSearch: false, timeLimit: { seconds: 9007199254740993n, nanos: 1 }, lnsTimeLimit: {},
    satParameters: { numWorkers: 1, useTimetablingInNoOverlap2d: false },
    localSearchMetaheuristics: ['TABU_SEARCH', 'GUIDED_LOCAL_SEARCH'],
  } satisfies Parameters<typeof encodeRoutingSearchParameters>[0];
  const { proto, fields } = encodeRoutingSearchParameters(input);
  compare(routing('operations_research.RoutingSearchParameters'), `
    time_limit { seconds: 9007199254740993 nanos: 1 } lns_time_limit {}
    sat_parameters { num_workers: 1 use_timetabling_in_no_overlap_2d: false }
    local_search_metaheuristics: [TABU_SEARCH, GUIDED_LOCAL_SEARCH]
  `, input, proto);
  assert.deepEqual(fields, ['logSearch', 'timeLimit.seconds', 'timeLimit.nanos', 'lnsTimeLimit',
    'satParameters.numWorkers', 'satParameters.useTimetablingInNoOverlap2d', 'localSearchMetaheuristics']);
});

test('PDLP oneof criteria and nested GLOP settings', () => {
  const input = { terminationCriteria: { detailedOptimalityCriteria: { epsOptimalObjectiveGapAbsolute: 0 },
    timeSecLimit: Infinity }, recordIterationStats: false, presolveOptions: { useGlop: false, glopParameters: {} } };
  compare(pdlp('operations_research.pdlp.PrimalDualHybridGradientParams'), `
    termination_criteria { detailed_optimality_criteria { eps_optimal_objective_gap_absolute: 0 } time_sec_limit: inf }
    record_iteration_stats: false presolve_options { use_glop: false glop_parameters {} }
  `, input, encodePdlpParameters(input));
});

test('PDLP logs preserve exact counts, defaults and absent message fields', () => {
  const bytes = compare(pdlp('operations_research.pdlp.SolveLog'), `
    original_problem_stats { num_variables: 9223372036854775807 }
    iteration_stats {} iteration_stats { convergence_information { primal_objective: -inf } }
  `, { originalProblemStats: { numVariables: max }, iterationStats: [{},
    { convergenceInformation: [{ primalObjective: -Infinity }] }] });
  const log = decodePdlpSolveLog(bytes);
  assert.equal(log.originalProblemStats?.numVariables, max);
  assert.equal(log.iterationStats?.[0].iterationNumber, 0);
  assert.equal(Object.prototype.hasOwnProperty.call(log, 'solutionStats'), false);
});

test('MathOpt int64 map keys, empty map values and optional indicator ID zero', () => {
  const type = mathOptProtoType('ModelProto');
  const bytes = compare(type, `
    indicator_constraints { key: 9223372036854775807 value { indicator_id: 0 } }
    indicator_constraints { key: 0 value {} }
    auxiliary_objectives { key: 9007199254740993 value { priority: 9223372036854775807 } }
  `, { indicatorConstraints: { [String(max)]: { indicatorId: 0 }, 0: {} },
    auxiliaryObjectives: { '9007199254740993': { priority: max } } });
  const model = decodeNative<{indicatorConstraints: Record<string, {indicatorId?: bigint}>}>(type, bytes);
  assert.equal(model.indicatorConstraints[String(max)].indicatorId, 0n);
  assert.equal(Object.prototype.hasOwnProperty.call(model.indicatorConstraints['0'], 'indicatorId'), false);
});

test('MathOpt opaque RPCs preserve empty repeated hints, map values and unknown nested fields', () => {
  const type = mathOptProtoType('SolveRequest');
  const params = encodeMathOptRpc('ModelSolveParametersProto', {
    solutionHints: [new Uint8Array(), new Uint8Array()],
    auxiliaryObjectiveParameters: { '9007199254740993': new Uint8Array() },
  }, true);
  const bytes = encodeMathOptRpc('SolveRequest', { model: new Uint8Array(), modelParameters: params }, true);
  assert.deepEqual(native(type, bytes), native(type, `model {} model_parameters {
    solution_hints {} solution_hints {} auxiliary_objective_parameters { key: 9007199254740993 value {} }
  }`));
  // Unknown field 1000, varint 7, in a raw SolveResultProto.
  const unknown = Uint8Array.of(0xc0, 0x3e, 7);
  const response = native(mathOptProtoType('SolveResponse'), encodeMathOptRpc('SolveResponse', { result: unknown }, true));
  assert.deepEqual(decodeMathOptResponse(response, 'test').resultBytes, unknown);
});

test('Both decoders merge split packed and unpacked segments and select the last wire oneof', () => {
  const type = cp('operations_research.sat.ConstraintProto');
  const wire = Uint8Array.of(0x62, 0, 0x1a, 7, 8, 1, 10, 1, 2, 8, 3);
  const expected = native(type, 'bool_or { literals: [1,2,3] }');
  assert.deepEqual(native(type, wire), expected);
  const decoded = decodeNative(type, wire, String, false);
  assert.deepEqual(native(type, encodeNative(type, decoded)), expected);
});

test('MPSolver delta maps retain signed int32 keys and explicit zero coefficients', () => {
  compare(mp('operations_research.MPModelDeltaProto'), `
    variable_overrides { key: -2147483648 value { objective_coefficient: 0 } }
    variable_overrides { key: 2147483647 value {} }
    constraint_overrides { key: 0 value { var_index: [1,2] coefficient: [0,-1] } }
  `, { variableOverrides: { '2147483647': {}, '-2147483648': { objectiveCoefficient: 0 } },
    constraintOverrides: { 0: { varIndex: [1, 2], coefficient: [0, -1] } } });
});

test('GSCIP parameter maps retain string keys, false, zero and signed longs', () => {
  compare(mathOptProtoType('operations_research.GScipParameters'), `
    bool_params { key: "a" value: false }
    long_params { key: "max" value: 9223372036854775807 }
    long_params { key: "min" value: -9223372036854775808 }
    int_params { key: "constructor" value: 0 }
  `, { boolParams: { a: false }, longParams: { min, max }, intParams: { constructor: 0 } });
});

test('MathOpt sparse solution maps preserve int64 keys and optional scalar presence', () => {
  compare(mathOptProtoType('SolutionProto'), `
    primal_solution {
      auxiliary_objective_values { key: 9007199254740993 value: -inf }
      auxiliary_objective_values { key: 0 value: 0 }
      variable_values { ids: [0,9223372036854775807] values: [-0.0,inf] }
    }
    dual_solution { objective_value: 0 }
  `, { primalSolution: {
    auxiliaryObjectiveValues: { '9007199254740993': -Infinity, 0: 0 },
    variableValues: { ids: [0, max], values: [-0, Infinity] },
  }, dualSolution: { objectiveValue: 0 } });
});
