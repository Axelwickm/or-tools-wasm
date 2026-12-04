# CP-SAT WASM versus cpsat-js: empirical investigation

Investigation date: 2026-12-04. Production code and existing benchmarks were left unchanged. This directory contains the harness, canonical protobuf inputs, individual results, solver logs, build evidence and this report.

## Scope and reproducibility

The competitor was cloned into `/tmp/cpsat-js-investigation`. Its dependencies were installed with `npm ci`; protobuf and TypeScript builds were executed; **61 tests in 12 files passed**, with one Vitest worker and no file parallelism. Its npm 1.5.1 WASM binaries were downloaded and used with the checked-out wrapper. There is no benchmark command or published headline model in the repository or its fetched history. The tests are correctness tests, not a reproduction of the headline benchmark. See [test output](evidence/competitor-tests.log).

**Release audit:** the pristine npm 1.5.1 JavaScript does not match that source build. Running the same 61 test bodies against the npm `dist` files (only import paths changed) gives **44 passing and 17 failing tests**. The failures are diagnosed below; they are not skipped. Core benchmark timings use the unchanged published WASM with identical raw inputs, so they are unaffected. Public-API timings and final load-size accounting use the pristine npm JavaScript; the initial source-built API measurements are retained separately as `public-competitor-source`. See [published-package tests](evidence/published-package-tests.log) and [exact JS diff](evidence/competitor-js-rebuild.diff).

The README claims 4,065 ms versus 431 ms on 512 variables. The introducing commit instead says 4,717 ms versus 431 ms, OPTIMAL objective 9529. Neither includes the model, settings, hardware, samples, or a runnable benchmark. The separate 7.7 s versus 0.4 s claim also lacks a model. **Neither claim was reproduced.** The 512-variable input here is a size-matched synthetic proxy using our MIP generator; it is not the competitor's model and cannot validate or refute those numerical claims. Sources: [competitor README](https://github.com/owen-lacey/cpsat-js/blob/93558935fd7367863b16adfea7650cec4d9c2969/README.md), [threading commit](https://github.com/owen-lacey/cpsat-js/commit/2276de5ffb218dda33bf471b423a1e523c902ace), [captured history](evidence/competitor-history.txt).

| Component | Exact identification |
|---|---|
| Our repository | `ec6ba938b08f093143c79e3031d495c14c569a2e`, initially clean |
| Current package source | `or-tools-wasm` / generated `cp-sat-wasm` 2.2.0 |
| Old local standalone tarball | 2.1.0; stale and not used for solver measurements |
| Our solver's runtime label | 9.15.6965 |
| Our upstream solver source | v9.15, `551ad10d94835c99e5e1e684500d3db398c0e345`; no diff in `ortools/sat`, `glop`, `lp_data`, `util`, or `base` against that tag |
| Competitor repository/package | `93558935fd7367863b16adfea7650cec4d9c2969`, cpsat-js 1.5.1 |
| Competitor solver runtime label | 9.12.1; CMake requests upstream v9.12 (`b8e881fbde473a9e33e0dac475e498559eb0459d`) |
| Our Emscripten/compiler | 6.0.8 / Clang 24.0.0git, LLVM revision `4bfd08c2d769736841ae4f5705d76fa6daa39027` |
| Competitor compiler | **Not recoverable from the published binary.** Dockerfile declares Emscripten 3.1.73; this does not establish which compiler produced the npm artifact. No producer custom section or compile/link records were shipped. |
| Native references | Python wheels OR-Tools 9.12.4544 and 9.15.6755, isolated virtual environments |
| Host | Intel i9-14900HX, 24 physical / 32 logical CPUs, approximately 31 GiB RAM; Linux x86-64; Node v26.10.0; Python 3.12.12 |

The numeric patch suffix alone must not be interpreted as a solver algorithm revision: our CMake derives it from Git history, and source comparison confirms the 9.15 core. The competitor source-to-binary mapping cannot be fully attested without its release build records. All measured binary SHA-256 values are in [binary-sha256.json](evidence/binary-sha256.json); versions and hardware are in [evidence](evidence/).

### Method

- Every core comparison passes **identical serialized `CpModelProto` and `SatParameters` bytes** to each WASM C++ entry point. Native references parse those same bytes. Inputs and SHA-256 hashes are in [models](models/) and [manifest](models/manifest.json).
- Explicit parameters: `random_seed=1`, `num_workers=1,2,4,8`, `max_time_in_seconds=30`. The 512-variable proxy uses a common **5-second** budget after native pilot runs failed to prove optimality within 30 seconds. Diagnostic runs separately enable search logging; main timing runs do not.
- Unspecified defaults remain version-specific. In particular 9.12 and 9.15 differ in binary minimization, glue-clause sharing, shared-tree configuration and shaving defaults, and 9.15 has additional algorithms. Identical bytes do not make different OR-Tools versions identical algorithms. [Default differences](evidence/native-default-differences.json) and targeted parameter experiments document this distinction.
- Processes run **sequentially**, each pinned to CPUs `0,2,4,6,8,10,12,14`: eight distinct performance cores with no SMT siblings. Engine order rotates between worker counts. No compilation or compression runs concurrently with timed solvers. Pthread pools are reused within a cell; each cell starts a fresh process.
- Each main cell has one excluded warm-up and five recorded solves. Reported values are medians, with interpolated IQR and full ranges in [RESULTS.md](RESULTS.md) and [summary.csv](results/summary.csv). Five repetitions are useful engineering evidence, not a claim of statistical significance for small differences. Multithreaded search races despite a fixed seed.
- This is a shared workstation, not an isolated laboratory host: CPU frequency, temperature and unrelated OS activity were not controlled. Affinity and load averages are recorded. Measurements establish behavior on this host, not universal hardware rankings.
- Runtime factory initialization, heap copy, native entry call, solver-reported wall time, and response extraction are recorded separately. Model construction and serialization are excluded from core solve timing; a separate public-API experiment measures them. Native protobuf decoding occurs before its call timer; solver wall time is the principal native comparison.
- WASM solver timers have approximately 1 ms resolution. Use the high-resolution JS entry-call timer for the tiny case. Fresh-process initialization is measured with warm filesystem caches; these are **not network download timings**. First-solve JIT costs are also retained separately from warm solves.
- Every returned solution is independently checked with integer arithmetic: variable domains, every linear constraint, interval equations, non-overlap, recomputed objective, bound direction, and equality of objective/bound for OPTIMAL. Proven optima must agree across all implementations. No feasible timeout is counted as a faster optimal solve. [Verification results](evidence/verification.json).

### Workloads

| Input | Meaning |
|---|---|
| `binary_mip_95x10` | Our existing benchmark's exact integer coefficients, domains, row ordering and maximization objective. The generous limit is increased from 5 to 30 seconds, and seed 1 is explicit. |
| `proxy_512_mip` | Same deterministic coefficient generator extended to 512 Boolean variables and 10 rows; not the unpublished headline model. |
| `employee_scheduling` | 16 employees, 14 days, three shifts; fixed staffing, a senior per shift, night-to-early rest, no more than five consecutive days, balanced workloads and weighted preferences. 672 Booleans. |
| `jobshop_8x8` | Seeded job shop with precedence, disjunctive machine capacity, and makespan minimization. The pilot showed this was relatively easy. |
| `jobshop_10x10` | Additional, harder job shop to avoid relying solely on the easy pilot. |
| `tiny` | Two integer variables; maximize `2x+y` subject to `x+y<=10`, domains 0..10. Optimum 20. |

## Performance and verdict

<!-- PERFORMANCE -->

**Verdict: cpsat-js is not generally faster on equivalent workloads.** Our JSPI build wins the larger tested workloads at eight workers; cpsat-js wins the tiny public-API case and some one-/two-worker job-shop cells. The headline 9.43× and ~19× claims are not comparable to our existing 1.7–1.8× MIP result because the headline models are unavailable. Our own scheduling model produces about **40×** one-to-eight-worker speedup, while the same model gives cpsat-js about **32×**. Both activate the same named portfolios; there is no evidence of missing parallel CP-SAT functionality in our build.

All times below are **milliseconds**, medians of five warm runs. The last ratio is **cpsat-js time / our time**: above 1 favors ours. All listed solutions are proven optimal with matching bounds. Tiny uses high-resolution entry-call time; other rows use solver wall time. Full IQRs, ranges, and all samples are linked in [RESULTS.md](RESULTS.md).

| Workload | Workers | Ours JSPI | cpsat-js threaded | Native 9.12 | Native 9.15 | cpsat-js / ours | Quality |
|---|---|---|---|---|---|---|---|
| binary_mip_95x10 | 1 | 848.0 | 995.0 | 703.6 | 790.7 | 1.17× | OPTIMAL 2127 |
| binary_mip_95x10 | 2 | 731.0 | 943.0 | 652.2 | 704.3 | 1.29× | OPTIMAL 2127 |
| binary_mip_95x10 | 4 | 717.0 | 992.0 | 653.2 | 721.8 | 1.38× | OPTIMAL 2127 |
| binary_mip_95x10 | 8 | 511.0 | 1,561.0 | 384.8 | 530.2 | 3.05× | OPTIMAL 2127 |
| employee_scheduling | 1 | 3,421.0 | 7,010.0 | 2,649.1 | 4,365.7 | 2.05× | OPTIMAL 992 |
| employee_scheduling | 2 | 4,150.0 | 6,394.0 | 2,645.9 | 3,218.9 | 1.54× | OPTIMAL 992 |
| employee_scheduling | 4 | 2,995.0 | 4,335.0 | 1,970.6 | 3,046.7 | 1.45× | OPTIMAL 992 |
| employee_scheduling | 8 | 86.0 | 221.0 | 49.0 | 51.4 | 2.57× | OPTIMAL 992 |
| jobshop_8x8 | 1 | 64.0 | 55.0 | 40.4 | 25.4 | 0.86× | OPTIMAL 358 |
| jobshop_8x8 | 2 | 71.0 | 73.0 | 43.8 | 28.2 | 1.03× | OPTIMAL 358 |
| jobshop_8x8 | 4 | 49.0 | 66.0 | 21.6 | 29.2 | 1.35× | OPTIMAL 358 |
| jobshop_8x8 | 8 | 52.0 | 140.0 | 27.5 | 29.6 | 2.69× | OPTIMAL 358 |
| jobshop_10x10 | 1 | 516.0 | 754.0 | 602.8 | 420.4 | 1.46× | OPTIMAL 456 |
| jobshop_10x10 | 2 | 681.0 | 526.0 | 266.8 | 378.8 | 0.77× | OPTIMAL 456 |
| jobshop_10x10 | 4 | 162.0 | 186.0 | 94.5 | 126.2 | 1.15× | OPTIMAL 456 |
| jobshop_10x10 | 8 | 196.0 | 450.0 | 105.3 | 125.4 | 2.30× | OPTIMAL 456 |
| tiny | 1 | 0.78 | 0.63 | 0.18 | 0.23 | 0.81× | OPTIMAL 20 |
| tiny | 2 | 3.57 | 3.50 | 0.78 | 1.15 | 0.98× | OPTIMAL 20 |
| tiny | 4 | 3.22 | 3.02 | 1.88 | 1.92 | 0.94× | OPTIMAL 20 |
| tiny | 8 | 3.52 | 3.85 | 2.11 | 2.00 | 1.09× | OPTIMAL 20 |

Within-library speedups are a separate question from absolute cross-library speed. Values below 1 mean eight workers were slower. The portable column is the competitor’s separately compiled one-worker binary; ours has no separate portable binary.

| Workload | Our 1→8 speedup | cpsat-js 1→8 speedup | cpsat-js portable 1-worker ms |
|---|---|---|---|
| binary_mip_95x10 | 1.66× | 0.64× | 974.0 |
| employee_scheduling | 39.78× | 31.72× | 7,087.0 |
| jobshop_8x8 | 1.23× | 0.39× | 54.0 |
| jobshop_10x10 | 2.63× | 1.68× | 737.0 |

The competitor is about 1.16× faster on the 8×8 job shop at one worker (55 versus 64 ms), and 1.29× faster on the 10×10 job shop at two workers (526 versus 681 ms). Conversely, on the 10×10 job shop, four workers beat eight in both libraries: ours 162 versus 196 ms, competitor 186 versus 450 ms. This directly contradicts treating 2–4 workers as universally undesirable. Small differences should be read alongside the ranges rather than as universal rankings.

### Fixed-budget 512-variable proxy: quality, not optimal solve time

Every run below ends FEASIBLE near its common five-second limit. None proves optimality. A smaller time or different incumbent must not be reported as a faster optimal solve. Higher objectives and lower upper bounds are better for this maximization model. Entries show median objective/bound with observed ranges; no aggregate “winner” is assigned.

| Engine | Workers | Median ms at timeout | Objective [range] | Upper bound [range] |
|---|---|---|---|---|
| ours-jspi | 1 | 4,999.0 | 12315 [12315–12315] | 12351 [12351–12351] |
| competitor-threaded | 1 | 5,000.0 | 12321 [12321–12321] | 12351 [12351–12351] |
| native-9.12.4544 | 1 | 5,000.9 | 12316 [12316–12316] | 12352 [12352–12352] |
| native-9.15.6755 | 1 | 5,000.6 | 12315 [12315–12315] | 12352 [12352–12352] |
| competitor-portable | 1 | 5,000.0 | 12321 [12321–12321] | 12351 [12351–12351] |
| ours-jspi | 2 | 5,001.0 | 12315 [12315–12315] | 12351 [12351–12351] |
| competitor-threaded | 2 | 5,002.0 | 12317 [12317–12317] | 12351 [12351–12351] |
| native-9.12.4544 | 2 | 5,002.4 | 12311 [12311–12311] | 12352 [12352–12352] |
| native-9.15.6755 | 2 | 5,002.1 | 12315 [12315–12315] | 12352 [12352–12352] |
| ours-jspi | 4 | 5,003.0 | 12315 [12315–12315] | 12351 [12351–12351] |
| competitor-threaded | 4 | 5,008.0 | 12314 [12314–12317] | 12351 [12351–12351] |
| native-9.12.4544 | 4 | 5,004.7 | 12315 [12315–12315] | 12352 [12352–12352] |
| native-9.15.6755 | 4 | 5,002.8 | 12315 [12315–12315] | 12352 [12352–12352] |
| ours-jspi | 8 | 5,005.0 | 12319 [12317–12322] | 12351 [12351–12351] |
| competitor-threaded | 8 | 5,015.0 | 12321 [12321–12322] | 12351 [12351–12351] |
| native-9.12.4544 | 8 | 5,020.4 | 12320 [12317–12322] | 12351 [12345–12351] |
| native-9.15.6755 | 8 | 5,006.1 | 12317 [12315–12322] | 12351 [12348–12352] |

### Public API and phase costs

The core suite bypasses high-level wrappers so input bytes and timing boundaries are controlled. These additional measurements use each public builder and solver. Model semantics are checked after serialization, including the competitor’s separate lower/upper rows and finite infinity convention. There are 50 warm tiny runs and five warm MIP runs. Serialization is measured as a separate probe; `solve()` serializes again internally, so **do not add that probe a second time** to an end-to-end total. Call time includes internal serialization, bridge, solver, response decoding and wrapper work.

| API | Model | Workers | n | Construct ms | Serialize ms | Solve call ms |
|---|---|---|---|---|---|---|
| public-ours | tiny | 1 | 50 | 0.05 | 0.10 | 1.03 |
| public-competitor | tiny | 1 | 50 | 0.04 | 0.06 | 0.67 |
| public-ours | tiny | 8 | 50 | 0.06 | 0.13 | 4.11 |
| public-competitor | tiny | 8 | 50 | 0.05 | 0.09 | 3.83 |
| public-ours | binary_mip_95x10 | 1 | 5 | 1.33 | 1.12 | 832.5 |
| public-competitor | binary_mip_95x10 | 1 | 5 | 4.52 | 1.15 | 1,024.1 |
| public-ours | binary_mip_95x10 | 8 | 5 | 1.28 | 1.15 | 573.6 |
| public-competitor | binary_mip_95x10 | 8 | 5 | 4.44 | 1.20 | 1,921.4 |

For the raw boundary, `copy_ms` and `extract_ms` are retained in the CSV; they are small compared with the larger solve times. Our public tiny one-worker call is about 1.54× slower (1.03 versus 0.67 ms), an absolute difference of roughly 0.36 ms. That is a real overhead disadvantage for repeated tiny tasks, not an explanation for multi-second solver differences. Native timing ratios likewise mix instruction cost with search trajectory: employee scheduling used 112,090 branches / 2.317 deterministic seconds in competitor WASM, versus 106,416 / 1.056 in native 9.12; ours used 78,389 / 0.958, versus 92,771 / 1.562 in native 9.15.

<!-- END PERFORMANCE -->

## Package, transfer and initialization sizes

<!-- SIZES -->

Sizes use decimal MB (1,000,000 bytes); memory uses MiB. Current standalone packaging was rebuilt in an isolated `/tmp` staging directory using the repository’s packaging algorithm and current 2.2.0 artifacts. The old 2.1.0 tarball was excluded. npm tarballs do not include installed dependencies.

| Package | Version | Tarball MB | Unpacked MB | Files | WASM MB | Maps MB |
|---|---|---|---|---|---|---|
| cpsat-js | 1.5.1 | 4.601 | 12.820 | 59 | 12.286 | 0.069 |
| cp-sat-wasm | 2.2.0 | 7.260 | 21.865 | 36 | 18.706 | 0.762 |
| or-tools-wasm | 2.2.0 | 57.704 | 180.294 | 239 | 157.420 | 5.485 |

Actual individual artifacts, compressed locally at gzip level 9 and Brotli quality 11. These are byte counts, not measured network latency or a claim that hosting uses those settings.

| Asset | Raw MB | gzip MB | Brotli MB |
|---|---|---|---|
| ours-jspi-wasm | 7.250 | 2.664 | 1.846 |
| ours-asyncify-wasm | 11.457 | 3.812 | 2.582 |
| ours-jspi-browser-glue | 0.100 | 0.026 | 0.023 |
| ours-asyncify-browser-glue | 0.104 | 0.027 | 0.024 |
| ours-browser-api | 0.684 | 0.150 | 0.125 |
| ours-node-api | 0.732 | 0.154 | 0.128 |
| ours-browser-worker | 0.165 | 0.035 | 0.030 |
| ours-jspi-node-glue | 0.103 | 0.027 | 0.024 |
| competitor-threaded-wasm | 6.153 | 2.235 | 1.521 |
| competitor-portable-wasm | 6.133 | 2.228 | 1.517 |
| competitor-threaded-glue | 0.085 | 0.024 | 0.021 |
| competitor-portable-glue | 0.068 | 0.019 | 0.017 |

Unbundled static browser-API import closure, including the competitor’s protobuf dependency, excluding lazy runtime glue/WASM. Compression totals sum individual files. A bundler can tree-shake, combine and minify these differently; this is not a claimed Vite production bundle size.

| API closure | Files | Raw MB | gzip MB | Brotli MB |
|---|---|---|---|---|
| ours | 5 | 0.690 | 0.152 | 0.127 |
| competitor | 74 | 0.451 | 0.128 | 0.107 |

Approximate direct browser path payload: static API closure + selected runtime glue + selected WASM. The runtime selects one WASM flavor; installing both does not mean downloading both for one solve. Maps and declarations are excluded. Our default isolated-browser worker execution may additionally load the separately listed browser-worker bundle; pthreads reuse the compiled module/shared memory and do not imply eight independent WASM downloads. Browser request traces were not measured.

| Direct runtime path | Raw MB | gzip MB | Brotli MB |
|---|---|---|---|
| ours JSPI | 8.039 | 2.842 | 1.995 |
| ours Asyncify | 12.250 | 3.992 | 2.733 |
| competitor threaded | 6.689 | 2.387 | 1.649 |
| competitor portable | 6.652 | 2.376 | 1.642 |

Fresh Node process measurements (five independent starts per cell; cached local files), tiny model and one solver worker. Factory initialization excludes public API import. The first call includes lazy compilation/first-search costs. The total column adds the two medians, not a separately measured median of sums. Pool 32 is an explicit pool-size experiment under the same eight-core affinity, not an unrestricted-host default measurement. No further Asyncify initialization experiments were run after the user made that coverage optional.

| Runtime | Pool | n | Factory ms | First call ms | Sum ms | WASM after factory MiB | After solve MiB | Process RSS MiB |
|---|---|---|---|---|---|---|---|---|
| competitor-portable | 0 | 5 | 37.8 | 91.9 | 129.7 | 64.0 | 64.0 | 100.0 |
| competitor-threaded | 10 | 5 | 96.4 | 91.9 | 188.3 | 128.0 | 128.0 | 203.3 |
| ours-jspi | 32 | 5 | 199.2 | 94.4 | 293.5 | 19.2 | 19.2 | 432.3 |
| ours-jspi | 8 | 5 | 94.7 | 96.7 | 191.4 | 19.2 | 19.2 | 187.6 |

The public entry-point import itself measured a median 39.3 ms for ours and 63.9 ms for the pristine npm competitor across four fresh API benchmark processes each. These include Node module loading and evaluation, exclude factory initialization, and do not simulate browser network loading. The configured 16 MiB initial memory in our generated glue grows to approximately 19.2 MiB during factory initialization; the table reports the latter observed capacity.

WASM memory figures are allocated linear-memory capacity, not live object usage. End-of-solve capacity captures retained growth because WASM memory does not shrink. RSS is a post-solve process reading, **not peak RSS**. The repeated main-suite maximum capacity and detailed asset hashes remain available in raw JSON. Full `or-tools-wasm` package size includes all solver families and must not be compared to cpsat-js as if it were the standalone CP-SAT package.

<!-- END SIZES -->

## Implementation findings

### Threading and portfolio activation

Both wrappers call upstream `SolveCpModel`. Our `ortools/port/os.h` explicitly defines `ORTOOLS_TARGET_OS_SUPPORTS_THREADS=1`, and our generated compile flags contain `-pthread` throughout the OR-Tools build. Our solver's parallel branch is selected when workers exceed one (or explicit portfolio options require it). OR-Tools 9.12 uses the older `__PORTABLE_PLATFORM__` guard, so looking only for the newer macro in the competitor would be misleading.

At eight workers on the exact same 95-variable MIP, **both actual binaries log the same portfolio**:

- Six full-problem subsolvers: `core`, `default_lp`, `max_lp`, `no_lp`, `quick_restart`, `reduced_costs`.
- Two first-solution subsolvers: `fj`, `fs_random_no_lp`.
- Nine interleaved subsolvers: `feasibility_pump`, graph LNS variants, `ls`, `rins/rens`, and random LNS variants.
- Three helpers: `neighborhood_helper`, `synchronization_agent`, `update_gap_integral`.

See [ours log](logs/ours-jspi-binary_mip_95x10-8-0.log) and [competitor log](logs/competitor-threaded-binary_mip_95x10-8-0.log). These are task types sharing a bounded pool, not twenty simultaneous worker threads. Both actually perform parallel search. Neither is silently treating eight workers as sequential in these tests. Two and four workers also select portfolios; six is not a switch that first enables all parallel search. Portfolio composition depends on model features and worker count, so a blanket “never use 2–4” rule is not justified across workloads.

### Build and runtime paths

| Aspect | Our measured build | Competitor published artifacts / source |
|---|---|---|
| Compiler optimization | Generated records: `-O3 -DNDEBUG`, `-msimd128`, `-fwrapv`; final extra Binaryen `-Oz` pass | CMake requests Release, final `-O3 -flto`; actual compile/link logs unavailable |
| LTO | No `-flto` in actual recorded compile/link commands | `-flto` is set on the executable **link**; this alone does not establish whole-library LTO of OR-Tools/dependencies |
| Allocator | Actual link flag `-sMALLOC=mimalloc` | No allocator override in CMake; Emscripten default suggests dlmalloc, but binary build provenance is unavailable |
| Pthread pool | Patched generated glue: `navigator.hardwareConcurrency`; strict capacity; eight in pinned tests | Generated glue: ten precreated pthread workers, source requests strict mode 0 |
| Memory | Generated glue: 16 MiB initial, 2 GiB maximum, shared, growth enabled | Generated glue: threaded 128 MiB / portable 64 MiB initial, 2 GiB maximum; threaded shared; growth enabled |
| Async path | JSPI selected on this Node; separate Asyncify fallback | Synchronous export; neither JSPI nor Asyncify in the shipped glue |
| Boundary | Protobuf bytes, heap allocation/copy, `solve_model`, response bytes; public API adds validation/events/statistics | Protobuf bytes, heap allocation/copy, `_solve`, global result buffer, response bytes |
| Worker reuse | Runtime module cached; Web Workers reused across solves | Pool reused on a solver instance; each `CpSolver.create()` creates another module/pool |
| Portable option | No separately compiled thread-free binary; browser fallback suppresses pthread startup while reusing WASM | Separate portable build; public wrapper clamps worker requests to one |

Actual local flags are preserved in [generated build records](evidence/cp_sat_runtime_node-link.txt). The competitor's shipped glue verifies memory/pool/synchronous properties; compiler and allocator provenance remain explicitly less certain than our local build records. The stale Dockerfile also copies the old `build/cpsat.*` layout, whereas the current build stages `build/threaded` and `build/portable`; it is not a reliable release-build attestation.

The competitor's checked-in protobuf files are byte-identical to our 9.15 schemas despite its 9.12 runtime. Its narrow public `SolverParams` forwards only its documented subset. All parameters used in the main comparison exist in both solver versions; the newer schema must not be mistaken for proof that its binary implements every newer parameter.

The **published JavaScript is stale relative to the 1.5.1 repository source**: four of thirteen JS files differ materially, not just in formatting. The npm solver ignores `randomSeed` and `maxDeterministicTime`; the former is unconditionally left at the solver default and the latter is never forwarded. New nonlinear builder methods are absent. `IntVar.notEquals` still constructs a continuous domain instead of excluding zero, and `LinearExpr.notEquals` is missing. The pristine-package tests expose exactly these classes of failure: two parameter tests, four nonlinear integration tests, three inequality integration tests, and eight model-builder unit tests. The checked-out source fixes them and passes all 61. This is a **confirmed packaging/functionality defect**, not evidence that the benchmarked solver itself ran a weaker model: the core suite bypasses the stale builder, and the public linear models are semantically checked. Public benchmark seed 1 happens to equal the native default even where the shipped wrapper ignores the supplied seed. No conclusion is drawn about whether the unpublished headline model uses any affected operation.

### Controlled experiments and strength of evidence

<!-- EXPERIMENTS -->

Four variants were actually relinked from the same existing object files/static libraries, using Emscripten 6.0.8, into `/tmp/cpsat-ablation`. No production source or release artifact was overwritten. The relinked control WASM is **byte-for-byte identical** to the existing Node WASM (`e7fb384e…07a0f7`), validating this experiment's baseline. Each variant uses matching generated glue with the repository's existing pthread lifetime/Node patches. Every cell below has one warm-up and five samples; all return OPTIMAL with objective equal to bound.

| Relink variant | MIP 1 worker ms | MIP 8 workers ms | Employee 1 worker ms | Employee 8 workers ms | WASM bytes |
|---|---:|---:|---:|---:|---:|
| Control: mimalloc + JSPI + extra Oz | 824 | 549 | 3,401 | 87 | 7,249,555 |
| Remove only extra Oz pass | 833 | 532 | 3,413 | 85 | 7,328,099 |
| Change only mimalloc → dlmalloc | 866 | 3,655 | 3,432 | 235 | 7,190,093 |
| Synchronous entry variant | 826 | 428 | 3,421 | 78 | 7,247,118 |

At one worker, all four variants have exactly the same branches, conflicts and deterministic work counters on each model. Parallel runs naturally diverge as workers race. The synchronous experiment only tests the callback-free solve entry: it is **not** a validated replacement for the asynchronous callback/cancellation API.

Ranked findings:

1. **Confirmed — workload/portfolio sensitivity explains why a single speedup number is misleading.** Our MIP gains 1.66× at eight workers; our employee model gains 39.78×. At **one worker**, explicitly setting `linearization_level=2` makes employee scheduling solve in a median **98 ms** for ours and **87 ms** for cpsat-js, versus their default 3,421 and 7,010 ms. Both eight-worker logs attribute the final solution/bound to `max_lp`. Pinning the entire solve to **one CPU core** still gives an eight-worker gain: ours 3,585 → 401 ms (8.94×), competitor 7,189 → 437 ms (16.45×). The latter has broad warm-up/parallel variability, but the qualitative effect is clear. These are measurements of our published input, not a reconstruction of the missing headline model.
2. **Confirmed — mimalloc already prevents a serious parallel bottleneck in our build.** Switching only to dlmalloc slows our eight-worker MIP by **6.66×** and employee scheduling by **2.70×** relative to the relink control. The single-worker differences are small. Allocator behavior therefore materially affects parallel performance, even when portfolio names match. **Strongly supported, not confirmed for the competitor:** its CMake has no allocator override and Emscripten defaults to dlmalloc; this is a plausible contributor to its weak eight-worker results. Its missing release build records prevent proving that allocation configuration is the exact cause of its gap. The ablation does not numerically decompose the entire cross-project difference.
3. **Confirmed — the tested builds follow different search trajectories; version/defaults matter.** Native 9.12 and 9.15 differ on identical inputs, and native/WASM branch and deterministic-work counters also differ. Explicitly restoring the four changed common 9.12 defaults in our solver gives MIP medians **916 ms / 504 ms** at one/eight workers, compared with main-suite **848 / 511 ms**. Those defaults can affect work but do not reproduce the competitor's eight-worker slowdown. **Hypothetical causes of the remaining trajectory differences:** floating-point/tie-breaking, toolchain generation, dependency versions and platform details. They were not individually isolated.
4. **Confirmed — no substantial regression from the extra Oz pass was demonstrated on these two inputs.** Removing it changes single-worker medians by roughly 1% and parallel medians within their wide observed ranges, while increasing the JSPI binary by 78,544 bytes (1.08%). This does not establish zero impact on all workloads, but gives no empirical reason to revert it for the tested cases.
5. **Confirmed measurements; limited inference — synchronous versus JSPI.** Single-worker solve medians are effectively unchanged. The synchronous eight-worker MIP median is lower (428 versus 549 ms), but ranges overlap heavily (375–615 versus 429–837 ms); five samples do not establish a general JSPI bottleneck. Callback-free synchronous entry is not a demonstrated missing order-of-magnitude optimization. The already-completed Asyncify comparison is retained: MIP 1/8 workers 1,051/716 ms; employee 4,272/250 ms; hard job shop 755/306 ms, versus JSPI's 848/511, 3,421/86, and 516/196. No further Asyncify execution was added after the user's steering.
6. **Confirmed — the remaining practical overhead is concentrated in startup, tiny calls and packaging.** The tiny public API call disadvantage is fractions of a millisecond. On the fixed eight-core affinity, initializing 32 pthread workers instead of eight increases factory time from roughly **95 to 199 ms**, and post-tiny-solve process RSS from roughly **188 to 432 MiB**. This is a pool-size experiment, not a measurement of an unrestricted 32-CPU run. The competitor's separate portable build has a substantially cheaper startup and smaller binary; ours supplies additional API behavior and an Asyncify compatibility binary.

The initial test-adapter and relink setup failures were diagnosed and fixed, not skipped: string versus numeric status enums, the optional stdout cloud notice, expression argument types, finite representations of infinity, and matching `EM_ASM` glue addresses after changing allocators. Details and original failure logs are retained in [experiment-diagnostics.txt](evidence/experiment-diagnostics.txt). Final verification checks all successful returned solutions, including warm-ups and pilot runs.

### Unverified experiments worth doing only if a remaining gap matters

The relink experiments cannot isolate compiler generation, SIMD or whole-program LTO because those require recompiling object files. A precise next matrix is upstream **v9.12/v9.15 × Emscripten 3.1.73/6.0.8**, holding the same thin bridge, `-O3`, exception mode, mimalloc, pool 10, memory sizes and synchronous entry fixed. Add SIMD and true full-library LTO as separate one-variable variants. Use the existing model/parameter bytes and the same sequential one-warm-up/five-sample harness; compare correctness, branches/deterministic work, time and compressed sizes.

In separate temporary build trees, configure with `emcmake cmake -S . -B build-<variant> -G Ninja -DCMAKE_BUILD_TYPE=Release -DCPSAT_THREADS=ON -DCMAKE_EXPORT_COMPILE_COMMANDS=ON`, then `cmake --build build-<variant> --target cpsat_wasm --parallel 8 --verbose`. Preserve `compile_commands.json` and `ninja -C build-<variant> -t commands`, not just CMake intentions. A true LTO variant must put `-flto` into **both C and C++ compile flags for OR-Tools and all dependencies**, as well as linking; inspect the emitted commands/bitcode. On Linux, apply the competitor build script's duplicate Ninja-rule fix and ensure the host-tools subbuild uses native compilers; the existing Homebrew-specific replacement and outdated Docker artifact-copy path require adapting. These full cross-builds were **not executed**, and no speedup is claimed for them.

<!-- END EXPERIMENTS -->

## Recommendations

<!-- RECOMMENDATIONS -->

There is **no demonstrated missing parallel-search switch or urgent solver-core optimization**. Our build already enables the portfolio and the allocator change that mattered most in the controlled experiments. Do not copy the competitor's worker-count recommendation indiscriminately, remove mimalloc, or infer a whole-library LTO advantage from a link flag.

The three highest-value engineering changes are:

| Priority / concrete change | Expected impact, based on evidence | Complexity / regression risk | Compatibility and real-world use |
|---|---|---|---|
| **1. Make workload-specific portfolio guidance and regression measurements part of the project.** Retain this byte-identical harness, solution/bound checks, artifact hashes and representative scheduling/job-shop cases; document an opt-in `linearizationLevel: 2` profile for employee-style Boolean scheduling. | The measured one-worker employee example improves ~35× in ours; this is especially relevant when only one solver worker is available. The broader suite prevents mistaking one MIP's 1.7× for a global limit and guards the existing mimalloc benefit. | Low for examples/benchmarks. Medium risk if turned into a global default: other constraint models can get worse, so **do not change the global setting based on this one model**. | Solver parameter is available across runtimes. Browser performance itself remains unmeasured; the benefit here is algorithmic and input-specific. |
| **2. Expose a runtime pthread-pool budget before initialization**, while keeping cached module/pool reuse and enforcing requested solver capacity. | Measured eight-versus-32 pool experiment saves ~104 ms startup and ~245 MiB post-solve RSS. Helps short-lived Node processes, many concurrently loaded solver modules, and memory-constrained clients. It does not improve a long warm solve by the same amount. | Medium. Must await worker readiness, reject or safely expand insufficient capacity, preserve callback/cancellation behavior, and avoid reintroducing synchronous pthread-creation deadlocks. | Feature-detect shared memory and preserve the one-thread browser fallback. Fixed CPU-affinity measurements do not predict exact startup speed on every 32-core host. |
| **3. Offer additive lean packaging/runtime entry points** for consumers who can commit to one runtime flavor; consider moving debug maps to an optional artifact. Keep the compatibility default. | npm install and deployed artifact size can fall by omitting the unused ~11.46 MB raw Asyncify binary (or the unused JSPI binary), plus maps. The selected JSPI load already fetches only one flavor, so this is primarily an **installation/deployment-size** improvement, not a claim that today's JSPI page downloads both WASMs. | Low–medium packaging work; moderate compatibility risk if consumers choose the wrong flavor. Test packed-package browser and Node resolution and keep the existing automatic entry point. | Explicit JSPI entry requires feature support; the fallback remains necessary for other engines. A synchronous callback-free fast path is an optional further experiment, not an already-validated universal replacement. |

Preserve mimalloc and the current size pass unless a broader reproducible regression appears. For tiny high-frequency tasks, batching or reusing a solver/runtime is more promising than expecting a new parallel portfolio to remove sub-millisecond wrapper costs. The competitor's smaller package/portable startup is a genuine advantage; it does not imply faster equivalent CP-SAT search.

<!-- END RECOMMENDATIONS -->

## Reproduce

Prerequisites: Linux `taskset`, Node with JSPI support for the JSPI cells, Python 3.12, npm, network access for setup, and this repository's built WASM/JS artifacts. Existing artifact hashes identify exactly what was measured. `setup.sh` installs external dependencies into `/tmp`; it does not rebuild or overwrite production artifacts. On another host, set `BENCH_CPUS` to eight appropriate physical cores and record the changed hardware.

```sh
bash benchmarking/investigations/cpsat-js/setup.sh
python3 benchmarking/investigations/cpsat-js/run_suite.py main
python3 benchmarking/investigations/cpsat-js/followup_experiments.py diagnostics
python3 benchmarking/investigations/cpsat-js/followup_experiments.py public
python3 benchmarking/investigations/cpsat-js/followup_experiments.py asyncify
/tmp/cpsat-native-912/bin/python benchmarking/investigations/cpsat-js/generate_experiment_params.py
python3 benchmarking/investigations/cpsat-js/followup_experiments.py portfolio
python3 benchmarking/investigations/cpsat-js/relink_experiments.py
python3 benchmarking/investigations/cpsat-js/followup_experiments.py ablations
python3 benchmarking/investigations/cpsat-js/followup_experiments.py initialization
node benchmarking/investigations/cpsat-js/measure_sizes.mjs
/tmp/cpsat-native-912/bin/python benchmarking/investigations/cpsat-js/verify_results.py
python3 benchmarking/investigations/cpsat-js/summarize.py
python3 benchmarking/investigations/cpsat-js/render_report_sections.py
```

To reproduce the release-audit failures separately, run `python3 benchmarking/investigations/cpsat-js/test_published.py` after setup; its nonzero exit is expected for the audited npm tarball. The ordinary source test command in setup passes.

Run the commands sequentially. The harness resumes by skipping existing result files: use a fresh copy of the investigation directory or archive its results before a fresh experiment. The initial run introduced the 10x10 follow-up after the main process had read its job list, so its original data use `extra-` filenames; `run_suite.py main` now includes it directly. Relinking uses existing `.o`/`.a` artifacts and writes only to `/tmp/cpsat-ablation`; the exact commands are saved. A clean rebuild from scratch uses the repository's existing `scripts/build_wasm.sh` and JS build tooling at the recorded commit/toolchain, and is intentionally not part of this non-mutating setup script.

### Limits

The unpublished headline workloads remain unavailable. This investigation does not measure browser startup, browser solving, Deno or Bun; browser compatibility statements describe the inspected implementation, not new browser test results. No full competitor source rebuild or matched-version/matched-toolchain cross-build was performed. Thus compiler-generation, standard-library, floating-point and solver-version effects are not perfectly separated. Native/WASM branch counts can differ even with the same model and seed, so a native-to-WASM time ratio is not solely a CPU-instruction overhead ratio. Exact end-to-end cold network loading depends on hosting, compression, caches and bundling; measured compressed byte counts are reported separately from local Node timings.
