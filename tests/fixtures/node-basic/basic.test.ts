import { runMathOptCallbackCases } from '../../cases/or-tools-wasm/mathopt/callbacks.ts';
import { runMathOptModelImportCases } from '../../cases/or-tools-wasm/mathopt/model_import.ts';
import { runMathOptMpsCases } from '../../cases/or-tools-wasm/mathopt/mps.ts';
import { runMathOptIndicatorCases } from '../../cases/or-tools-wasm/mathopt/indicators.ts';
import { runMathOptAdmissionCases } from '../../cases/or-tools-wasm/mathopt/admission.ts';
import * as MathOptControlApi from 'or-tools-wasm/mathopt';
import { runMathOptCancellationCases } from '../../cases/or-tools-wasm/mathopt/cancellation.ts';
import * as MPSolverControlApi from 'or-tools-wasm/mp-solver';
import { runMpSolverCancellationCases } from '../../cases/or-tools-wasm/mp_solver/cancellation.ts';
import { runMpSolverModelImportCases } from '../../cases/or-tools-wasm/mp_solver/model_import.ts';
import { runMpSolverModelValidationCases } from '../../cases/or-tools-wasm/mp_solver/model_validation.ts';
import { runMpSolverModelReuseCases } from '../../cases/or-tools-wasm/mp_solver/model_reuse.ts';
import * as RcpspControlApi from 'or-tools-wasm/rcpsp';
import { runRcpspModelCorrectnessCases } from '../../cases/or-tools-wasm/rcpsp/model_correctness.ts';
import * as RoutingApi from 'or-tools-wasm/routing';
import { runRoutingControlCases } from '../../cases/or-tools-wasm/routing/controls.ts';
import { runPdlpControlCases } from '../../cases/or-tools-wasm/pdlp/controls.ts';
import { runMpSolverProtoValidationCases } from '../../cases/or-tools-wasm/mp_solver/proto_validation.ts';
import {
  CpSat,
} from 'or-tools-wasm/cp-sat';
import * as CpSatApi from 'or-tools-wasm/cp-sat';
import {
  MPSolver,
  MPSolverParameters,
} from 'or-tools-wasm/mp-solver';
import * as MPSolverApi from 'or-tools-wasm/mp-solver';
import {
  KnapsackSolver,
  KnapsackSolverType,
} from 'or-tools-wasm/knapsack';
import {
  SimpleLinearSumAssignment,
  SimpleLinearSumAssignmentStatus,
  SimpleMaxFlow,
  SimpleMaxFlowStatus,
  SimpleMinCostFlow,
  SimpleMinCostFlowStatus,
} from 'or-tools-wasm/network-flow';
import {
  ElementDegreeSolutionGenerator,
  GreedySolutionGenerator,
  GuidedLocalSearch,
  GuidedTabuSearch,
  RandomSolutionGenerator,
  SetCover,
  SetCoverInvariant,
  SetCoverModel,
  SteepestSearch,
  TrivialSolutionGenerator,
  terminateLoadedRuntimeThreads as terminateSetCoverRuntimeThreads,
} from 'or-tools-wasm/set-cover';
import { MathOpt } from 'or-tools-wasm/mathopt';
import * as PdlpApi from 'or-tools-wasm/pdlp';
import * as RcpspApi from 'or-tools-wasm/rcpsp';
import {
  BOOL_FALSE,
  BOOL_UNSPECIFIED,
  BoundCost,
  defaultRoutingSearchParameters,
  defaultRoutingModelParameters,
  FirstSolutionStrategy,
  LocalSearchMetaheuristic,
  RoutingIndexManager,
  RoutingModel,
} from 'or-tools-wasm/routing';
import { executorFixtureModes } from '../../harness/shared_case.ts';
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { cpSatCases, runCpSatCases } from '../../cases/python-parity/cp_sat/runner.ts';
import { runCpSatHighLevelParityCasesForPackage } from '../../cases/python-parity/cp_sat/high_level_runner.ts';
import { runCpSatSolverStructureCases } from '../../cases/or-tools-wasm/cp_sat/solver_structure.ts';
import { runCpSatHighLevelContractCases } from '../../cases/or-tools-wasm/cp_sat/high_level_contract.ts';
import { runCpSatStatisticsCases } from '../../cases/or-tools-wasm/cp_sat/statistics.ts';
import { runCpSatModelExportCases } from '../../cases/or-tools-wasm/cp_sat/model_export.ts';
import { runCpSatMutationCases } from '../../cases/or-tools-wasm/cp_sat/mutation.ts';
import { runCpSatExpressionHelperCases } from '../../cases/or-tools-wasm/cp_sat/expression_helpers.ts';
import { runCpSatWorkerLifecycleCase } from '../../cases/or-tools-wasm/cp_sat/worker_lifecycle.ts';
import { runCpSatConcurrencyCase } from '../../cases/or-tools-wasm/cp_sat/concurrency.ts';
import { runCpSatThreadReuseCase } from '../../cases/or-tools-wasm/cp_sat/thread_reuse.ts';
import { runKnapsackCases } from '../../cases/python-parity/knapsack/index.ts';
import { runKnapsackConcurrencyCase } from '../../cases/or-tools-wasm/knapsack/concurrency.ts';
import { runKnapsackEventHandlerCase } from '../../cases/or-tools-wasm/knapsack/event_handler.ts';
import { runKnapsackWorkerLifecycleCase } from '../../cases/or-tools-wasm/knapsack/worker_lifecycle.ts';
import { runMathOptCases } from '../../cases/python-parity/mathopt/runner.ts';
import { runMPSolverCases } from '../../cases/python-parity/linear_solver/runner.ts';
import { runNetworkFlowCases } from '../../cases/python-parity/network_flow/index.ts';
import { runNetworkFlowConcurrencyCase } from '../../cases/or-tools-wasm/network_flow/concurrency.ts';
import { runNetworkFlowEventHandlerCase } from '../../cases/or-tools-wasm/network_flow/event_handler.ts';
import { runNetworkFlowWorkerLifecycleCase } from '../../cases/or-tools-wasm/network_flow/worker_lifecycle.ts';
import { runPdlpCases } from '../../cases/python-parity/pdlp/index.ts';
import { runRcpspCases } from '../../cases/python-parity/rcpsp/index.ts';
import { runRcpspConcurrencyCase } from '../../cases/or-tools-wasm/rcpsp/concurrency.ts';
import { runRcpspEventHandlerCase } from '../../cases/or-tools-wasm/rcpsp/event_handler.ts';
import { runRcpspWorkerLifecycleCase } from '../../cases/or-tools-wasm/rcpsp/worker_lifecycle.ts';
import { runRoutingCases } from '../../cases/python-parity/routing/runner.ts';
import { runRoutingConcurrencyCase } from '../../cases/or-tools-wasm/routing/concurrency.ts';
import { runRoutingWorkerLifecycleCase } from '../../cases/or-tools-wasm/routing/worker_lifecycle.ts';
import { runSetCoverCases } from '../../cases/python-parity/set_cover/index.ts';
import { runSetCoverConcurrencyCase } from '../../cases/or-tools-wasm/set_cover/concurrency.ts';
import { runSetCoverEventHandlerCase } from '../../cases/or-tools-wasm/set_cover/event_handler.ts';
import { runSetCoverWorkerLifecycleCase } from '../../cases/or-tools-wasm/set_cover/worker_lifecycle.ts';
import { runSolverConcurrencyCase } from '../../cases/or-tools-wasm/solver_concurrency.ts';
import { runSolverPeakConcurrencyCase, runSolverRestartCase, runSolverReuseCase } from '../../cases/or-tools-wasm/solver_reuse.ts';
import { runMpSolverConcurrencyCase } from '../../cases/or-tools-wasm/mp_solver/concurrency.ts';

type NamedCaseResult = {
  id?: string;
  name?: string;
  ok?: boolean;
};

function caseLabel(result: NamedCaseResult) {
  return result.id ?? result.name ?? '<unnamed case>';
}

async function assertCaseResults(t: TestContext, runtime: string, results: NamedCaseResult[]) {
  for (const result of results) {
    await t.test(`${runtime}: ${caseLabel(result)}`, () => {
      assert.equal(result.ok, true, `${runtime} case failed: ${JSON.stringify(result)}`);
    });
  }
}

test('preserves Node byte types and optional response values from 2.2.1', async () => {
  const model = await CpSat.createModel({ variables: [{ domain: [0, 9007199254740993n] }] });
  assert.ok(Buffer.isBuffer(model));
  assert.deepEqual(Buffer.from(model.toString('base64'), 'base64'), model);
  assert.ok(Buffer.isBuffer(await MPSolver.createModelRequest({ model: {} })));
  const empty = await MPSolver.decodeSolutionResponse(new Uint8Array());
  assert.ok(Buffer.isBuffer(empty.solverSpecificInfo));
  assert.equal(empty.objectiveValue, undefined);
  const bytes = await MPSolver.createSolutionResponse({ objectiveValue: 0, solverSpecificInfo: Uint8Array.of(0, 255) });
  assert.ok(Buffer.isBuffer(bytes));
  const decoded = await MPSolver.decodeSolutionResponse(bytes);
  assert.equal(decoded.objectiveValue, 0);
  assert.deepEqual(decoded.solverSpecificInfo, Uint8Array.of(0, 255));
  assert.ok(Buffer.isBuffer(new MathOptControlApi.GScipParameters().toProtoBytes()));
  assert.equal(new MathOptControlApi.GlopParameters().toProtoBytes().constructor, Uint8Array);
  assert.equal(MathOptControlApi.MathOpt.Model().encodeModelProto().constructor, Uint8Array);
});

test('runs the shared high-level CP-SAT Python parity cases in Node', async (t) => {
  const structureResults = await runCpSatSolverStructureCases(CpSatApi as never);
  await assertCaseResults(t, 'node CP-SAT solver structure', structureResults);

  const results = await runCpSatHighLevelParityCasesForPackage(CpSatApi);
  await assertCaseResults(t, 'node high-level CP-SAT', results);
});

test('runs the first-party high-level CP-SAT contract cases in Node', async (t) => {
  await runCpSatStatisticsCases(CpSatApi as never);
  await runCpSatModelExportCases(CpSatApi as never);
  await runCpSatMutationCases(CpSatApi as never);
  await runCpSatExpressionHelperCases(CpSatApi as never);
  const results = await runCpSatHighLevelContractCases(CpSatApi as never);
  await assertCaseResults(t, 'node high-level CP-SAT contract', results);
});

test('runs the shared proto CP-SAT cases in Node', async (t) => {
  const results = await runCpSatCases(CpSat);

  for (const result of results) {
    assert.equal(result.cases.length, cpSatCases.length, `node ${result.workerProfile} case count`);
    await assertCaseResults(t, `node CP-SAT ${result.mode}/${result.workerProfile}`, result.cases);
  }
});

test('enforces the CP-SAT worker job lifecycle in Node', async () => {
  await runCpSatWorkerLifecycleCase(CpSat as never);
});

test('enforces CP-SAT local solve concurrency in Node', async () => {
  await runCpSatConcurrencyCase(CpSatApi as never);
});

test('reuses CP-SAT threads across repeated solves in Node', async () => {
  await runCpSatThreadReuseCase(CpSat as never);
});

test('runs the shared Routing cases in Node', async (t) => {
  await runRoutingControlCases(RoutingApi as never);
  const routingResults = await runRoutingCases({
    BOOL_FALSE,
    BOOL_UNSPECIFIED,
    BoundCost,
    defaultRoutingModelParameters,
    defaultRoutingSearchParameters,
    FirstSolutionStrategy,
    LocalSearchMetaheuristic,
    RoutingIndexManager: RoutingIndexManager as never,
    RoutingModel: RoutingModel as never,
  }, { modes: executorFixtureModes });
  await assertCaseResults(t, 'node routing', routingResults);
});

test('enforces the Routing worker job lifecycle in Node', async () => {
  await runRoutingWorkerLifecycleCase({ RoutingIndexManager, RoutingModel } as never);
});

test('enforces Routing local solve concurrency in Node', async () => {
  await runRoutingConcurrencyCase({ RoutingIndexManager, RoutingModel } as never);
});

test('runs the shared MPSolver cases in Node', async (t) => {
  const mpSolverResults = await runMPSolverCases({
    MPSolver,
    MPSolverParameters,
  }, { modes: executorFixtureModes });
  await runMpSolverProtoValidationCases({ MPSolver } as never);
  await runMpSolverCancellationCases(MPSolverControlApi as never);
  await runMpSolverModelReuseCases(MPSolverControlApi as never);
  await runMpSolverModelImportCases(MPSolverControlApi as never);
  await runMpSolverModelValidationCases(MPSolverControlApi as never);
  await assertCaseResults(t, 'node MPSolver', mpSolverResults);
});

test('runs the shared Knapsack cases in Node', async (t) => {
  const knapsackResults = await runKnapsackCases({
    KnapsackSolver,
    KnapsackSolverType,
  });
  await assertCaseResults(t, 'node Knapsack', knapsackResults);
});

test('cancels and recovers the Knapsack worker in Node', async () => {
  await runKnapsackWorkerLifecycleCase({ KnapsackSolver, KnapsackSolverType });
});

test('enforces Knapsack local solve concurrency in Node', async () => {
  await runKnapsackConcurrencyCase({ KnapsackSolver, KnapsackSolverType });
});

test('isolates Knapsack event-handler errors in Node', async () => {
  await runKnapsackEventHandlerCase({ KnapsackSolver, KnapsackSolverType });
});

test('runs the shared Network Flow cases in Node', async (t) => {
  const networkFlowResults = await runNetworkFlowCases({
    SimpleMaxFlow,
    SimpleMaxFlowStatus,
    SimpleMinCostFlow,
    SimpleMinCostFlowStatus,
    SimpleLinearSumAssignment,
    SimpleLinearSumAssignmentStatus,
  });
  await assertCaseResults(t, 'node Network Flow', networkFlowResults);
});

test('enforces Network Flow solve concurrency in Node', async () => {
  await runNetworkFlowConcurrencyCase({ SimpleMaxFlow });
});

test('cancels and recovers the Network Flow worker in Node', async () => {
  await runNetworkFlowWorkerLifecycleCase({ SimpleMaxFlow });
});

test('isolates Network Flow event-handler errors in Node', async () => {
  await runNetworkFlowEventHandlerCase({ SimpleMaxFlow });
});


test('runs the shared Set Cover cases in Node', async (t) => {
  const setCoverResults = await runSetCoverCases({
    SetCover,
    SetCoverModel,
    SetCoverInvariant,
    TrivialSolutionGenerator,
    RandomSolutionGenerator,
    GreedySolutionGenerator,
    ElementDegreeSolutionGenerator,
    SteepestSearch,
    GuidedLocalSearch,
    GuidedTabuSearch,
    terminateLoadedRuntimeThreads: terminateSetCoverRuntimeThreads,
  });
  await assertCaseResults(t, 'node Set Cover', setCoverResults);
});

test('enforces Set Cover solve concurrency in Node', async () => {
  await runSetCoverConcurrencyCase({ SetCoverModel, SetCoverInvariant, GreedySolutionGenerator });
});

test('cancels and recovers the Set Cover worker in Node', async () => {
  await runSetCoverWorkerLifecycleCase({ SetCoverModel, SetCoverInvariant, GreedySolutionGenerator });
});

test('isolates Set Cover event-handler errors in Node', async () => {
  await runSetCoverEventHandlerCase({ SetCoverModel, SetCoverInvariant, GreedySolutionGenerator });
});

test('runs the shared RCPSP cases in Node', async (t) => {
  await runRcpspModelCorrectnessCases(RcpspControlApi as never);
  const rcpspResults = await runRcpspCases(RcpspApi);
  await assertCaseResults(t, 'node RCPSP', rcpspResults);
});

test('enforces RCPSP solve concurrency in Node', async () => {
  await runRcpspConcurrencyCase(RcpspApi);
});

test('cancels and recovers the RCPSP worker in Node', async () => {
  await runRcpspWorkerLifecycleCase(RcpspApi);
});

test('isolates RCPSP event-handler errors in Node', async () => {
  await runRcpspEventHandlerCase(RcpspApi);
});

test('runs the shared MathOpt cases in Node', async (t) => {
  await runMathOptIndicatorCases(MathOptControlApi as never);
  await runMathOptCallbackCases(MathOptControlApi as never);
  await runMathOptModelImportCases(MathOptControlApi as never);
  await runMathOptMpsCases(MathOptControlApi as never);
  await runMathOptAdmissionCases(MathOptControlApi as never);
  await runMathOptCancellationCases(MathOptControlApi as never);
  const mathOptResults = await runMathOptCases({
    MathOpt,
  } as never, { modes: executorFixtureModes });
  await assertCaseResults(t, 'node MathOpt', mathOptResults);
});

test('runs the shared PDLP cases in Node', async (t) => {
  await runPdlpControlCases(PdlpApi as never);
  const pdlpResults = await runPdlpCases(PdlpApi);
  await assertCaseResults(t, 'node PDLP', pdlpResults);
});

test('reuses every solver runtime across repeated operations in Node', async () => {
  await runSolverReuseCase([
    { solver: 'cp-sat', run: () => runCpSatConcurrencyCase(CpSatApi as never) },
    { solver: 'mathopt-pdlp', run: () => runSolverConcurrencyCase({ MathOpt } as never, PdlpApi as never) },
    { solver: 'mp-solver', run: () => runMpSolverConcurrencyCase(MPSolverApi as never) },
    { solver: 'routing', run: () => runRoutingConcurrencyCase({ RoutingIndexManager, RoutingModel } as never) },
    { solver: 'knapsack', run: () => runKnapsackConcurrencyCase({ KnapsackSolver, KnapsackSolverType }) },
    { solver: 'network-flow', run: () => runNetworkFlowConcurrencyCase({ SimpleMaxFlow }) },
    { solver: 'set-cover', run: () => runSetCoverConcurrencyCase({ SetCoverModel, SetCoverInvariant, GreedySolutionGenerator }) },
    { solver: 'rcpsp', run: () => runRcpspConcurrencyCase(RcpspApi) },
  ]);
});

test('restarts every solver runtime after thread teardown in Node', async () => {
  await runSolverRestartCase([
    { solver: 'cp-sat', run: () => runCpSatConcurrencyCase(CpSatApi as never) },
    { solver: 'mathopt-pdlp', run: () => runSolverConcurrencyCase({ MathOpt } as never, PdlpApi as never) },
    { solver: 'mp-solver', run: () => runMpSolverConcurrencyCase(MPSolverApi as never) },
    { solver: 'routing', run: () => runRoutingConcurrencyCase({ RoutingIndexManager, RoutingModel } as never) },
    { solver: 'knapsack', run: () => runKnapsackConcurrencyCase({ KnapsackSolver, KnapsackSolverType }) },
    { solver: 'network-flow', run: () => runNetworkFlowConcurrencyCase({ SimpleMaxFlow }) },
    { solver: 'set-cover', run: () => runSetCoverConcurrencyCase({ SetCoverModel, SetCoverInvariant, GreedySolutionGenerator }) },
    { solver: 'rcpsp', run: () => runRcpspConcurrencyCase(RcpspApi) },
  ], CpSatApi.terminateLoadedRuntimeThreads);
});

test('runs every solver runtime concurrently in Node', async () => {
  await runSolverPeakConcurrencyCase([
    { solver: 'cp-sat', run: () => runCpSatConcurrencyCase(CpSatApi as never) },
    { solver: 'mathopt-pdlp', run: () => runSolverConcurrencyCase({ MathOpt } as never, PdlpApi as never) },
    { solver: 'mp-solver', run: () => runMpSolverConcurrencyCase(MPSolverApi as never) },
    { solver: 'routing', run: () => runRoutingConcurrencyCase({ RoutingIndexManager, RoutingModel } as never) },
    { solver: 'knapsack', run: () => runKnapsackConcurrencyCase({ KnapsackSolver, KnapsackSolverType }) },
    { solver: 'network-flow', run: () => runNetworkFlowConcurrencyCase({ SimpleMaxFlow }) },
    { solver: 'set-cover', run: () => runSetCoverConcurrencyCase({ SetCoverModel, SetCoverInvariant, GreedySolutionGenerator }) },
    { solver: 'rcpsp', run: () => runRcpspConcurrencyCase(RcpspApi) },
  ]);
});
