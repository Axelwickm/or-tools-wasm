import * as cpSat from 'cp-sat-wasm';
import * as routing from 'routing-wasm';

export default {
  async fetch() {
    const model = new cpSat.CpModel();
    const x = model.newIntVar(0, 10, 'x');
    model.maximize(x);
    const result = await cpSat.CpSat.solve(model);
    if (result.value(x) !== 10n) throw new Error('Unexpected CP-SAT optimum');
    try {
      await cpSat.CpSat.solve(model, { executor: 'worker' });
      throw new Error('Worker executor should be unavailable');
    } catch (error) {
      if (!String(error).includes('single-threaded execution')) throw error;
    }

    const manager = new routing.RoutingIndexManager(3, 1, 0);
    const routes = new routing.RoutingModel(manager);
    routes.setArcCostEvaluatorOfAllVehicles(routes.registerTransitCallback(() => 2));
    const solution = await routes.solve();
    if (solution.assignment?.objectiveValue() !== 6n) throw new Error('Unexpected route cost');
    return new Response('OK');
  },
};
