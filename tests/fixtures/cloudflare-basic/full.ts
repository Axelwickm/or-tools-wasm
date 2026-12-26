import * as cpSat from 'or-tools-wasm/cp-sat';
import * as routing from 'or-tools-wasm/routing';
import * as mp from 'or-tools-wasm/mp-solver';
import * as mathopt from 'or-tools-wasm/mathopt';
import * as knapsack from 'or-tools-wasm/knapsack';
import * as flow from 'or-tools-wasm/network-flow';
import * as cover from 'or-tools-wasm/set-cover';
import { Pdlp } from 'or-tools-wasm/pdlp';
import { RcpspProblem } from 'or-tools-wasm/rcpsp';
import { multimodePsplib } from '../../cases/or-tools-wasm/rcpsp/psplib_fixtures.ts';
import { solveResultCases } from '../../cases/or-tools-wasm/solve_results.ts';
import { cpSatSolutionCheckCases } from '../../cases/or-tools-wasm/cp_sat/solution_check.ts';
import { routingRouteCostCases } from '../../cases/or-tools-wasm/routing/route_cost.ts';

const ids = ['cp_sat.solve.owned_diagnostics', 'mathopt.solve.id_vectors', 'mp_solver.solve.result_contract',
  'knapsack.solve.result_contract', 'network_flow.solve.result_contract', 'set_cover.solve.result_contract'];
const cases = ids.map(id => {
  const test = solveResultCases.find(c => c.id === id);
  if (!test) throw new Error('Missing shared case ' + id);
  return test;
});

export default {
  async fetch() {
    const api = { cpSat, routing, mp, mathopt, knapsack, flow, cover };
    for (const test of [...cpSatSolutionCheckCases, ...routingRouteCostCases, ...cases]) {
      console.log(test.id);
      await test.run(api, { mode: 'direct' });
    }
    const result = await RcpspProblem.fromPsplib(multimodePsplib).solve({ numWorkers: 1 });
    if (result.makespan !== 6n) throw new Error('Unexpected RCPSP makespan');
    const lp = await Pdlp.solve({
      objectiveVector: [-1], variableLowerBounds: [0], variableUpperBounds: [2],
      constraintLowerBounds: [-Infinity], constraintUpperBounds: [3],
      constraintMatrix: { numRows: 1, numColumns: 1, entries: [{ row: 0, column: 0, value: 1 }] },
    }, { numThreads: 1 });
    if (!(Math.abs(lp.primalSolution[0] - 2) < 1e-5)) throw new Error('Unexpected PDLP optimum');
    // Reuse cached WASM instances across requests in the same Worker isolate.
    return new Response('OK');
  },
};
