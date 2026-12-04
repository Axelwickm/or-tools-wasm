# CP-SAT performance validation — December 4, 2026

The employee-scheduling benchmark is integrated into the regular suite and was
run through `benchmarking/run.sh` across native Python, Node.js, Deno, Bun,
Chromium, Firefox and Playwright WebKit. All **490 recorded benchmark runs**
completed successfully. All **140 recorded CP-SAT solutions**, plus their 28
warm-ups, passed independent domain, constraint, objective and bound checks.
WebKit results are not measurements of released Safari.

The full-suite Node.js run supports the earlier roughly 40× scheduling claim:
its fresh median solver times are **3,413 ms with one worker and
69 ms with eight (49.5×)**. Both configurations reach the same proven
optimum, **992**. Including construction, API overhead and validation, medians
are **3,433.0 ms and 90.5 ms (37.9×)**.

These are workload-specific measurements. Additional workers activate different
portfolio search strategies; the speedup is not proportional hardware scaling.
An initial focused Node check produced **3,429 / 86 ms (39.9×)**, with eight-worker
samples ranging from 77 to 109 ms; its raw data is retained under [`pilot/`](pilot/).
The README uses the subsequent full-script run, not a combination of selected samples.
Parallel search and shared-workstation conditions can change results between runs.

## Method

- Intel Core i9-14900HX, Linux x86-64; all containers pinned to CPU IDs
  `0,2,4,6,8,10,12,14` (eight distinct physical P cores), run sequentially.
- Five measured runs per configuration after one excluded warm-up; fixed seed 1,
  30-second limit, one/eight workers, default linearization settings.
- Node.js 26.13.1; package 2.2.0; WASM OR-Tools 9.15 and native 9.15.6755.
  Runtime selections and environment versions are in the CSVs.
- Solver time is CP-SAT's reported wall time. `model_ms` measures construction;
  `solve_call_ms` includes the public API/serialization bridge; `execution_ms`
  additionally includes model construction and validation. Warm measurements
  exclude the runtime initialization performed during warm-up.
- Scheduling uses 16 staff, 14 days, three shifts, 672 Booleans and 676 constraints:
  exact staffing, a senior per shift, one shift per day, night-to-early rest,
  at most five consecutive working days and 6–8 assignments per employee.
  Fixed preference scores are stored in the shared model fixture.
- JavaScript and Python builders produce byte-identical serialized models to
  the original inputs, including variable/constraint ordering and objectives.
  Model hashes, source hashes and hardware details are in [`metadata.json`](metadata.json).
- CPU frequency and temperature were not controlled; this was a shared workstation.
  A fixed seed does not make parallel wall time deterministic.

## Solver measurements

Solver-reported wall time excludes model construction, API overhead and result validation.
The CSV `execution_ms` column reports total benchmark execution time, including those costs.
Each cell below shows the median and observed min–max range in milliseconds.
Speedup is the ratio of one-worker to eight-worker medians; all included runs are
independently validated, proven optimal, with objective equal to best bound.

| Problem | Runtime | Runs per worker count | 1 worker ms (range) | 8 workers ms (range) | Speedup | Objective / bound |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| binary_mip_95x10 | native-python (native) | 5/5 | 768.5 (766.6–772.2) | 498.8 (350.3–595.4) | 1.54× | 2127 |
| binary_mip_95x10 | wasm-bun (jspi) | 5/5 | 863.0 (855.0–868.0) | 537.0 (425.0–711.0) | 1.61× | 2127 |
| binary_mip_95x10 | wasm-deno (jspi) | 5/5 | 1034.0 (1030.0–1051.0) | 652.0 (543.0–763.0) | 1.59× | 2127 |
| binary_mip_95x10 | wasm-node (jspi) | 5/5 | 828.0 (824.0–839.0) | 448.0 (383.0–784.0) | 1.85× | 2127 |
| binary_mip_95x10 | web-chromium (jspi) | 5/5 | 826.0 (824.0–842.0) | 585.0 (443.0–843.0) | 1.41× | 2127 |
| binary_mip_95x10 | web-firefox (jspi) | 5/5 | 972.0 (961.0–1007.0) | 621.0 (603.0–754.0) | 1.57× | 2127 |
| binary_mip_95x10 | web-webkit (jspi) | 5/5 | 859.0 (854.0–861.0) | 565.0 (510.0–741.0) | 1.52× | 2127 |
| employee_scheduling | native-python (native) | 5/5 | 4335.5 (4325.6–4366.5) | 53.3 (51.0–58.5) | 81.28× | 992 |
| employee_scheduling | wasm-bun (jspi) | 5/5 | 3484.0 (3469.0–3494.0) | 79.0 (74.0–85.0) | 44.10× | 992 |
| employee_scheduling | wasm-deno (jspi) | 5/5 | 4117.0 (4083.0–4138.0) | 86.0 (82.0–87.0) | 47.87× | 992 |
| employee_scheduling | wasm-node (jspi) | 5/5 | 3413.0 (3401.0–3471.0) | 69.0 (66.0–72.0) | 49.46× | 992 |
| employee_scheduling | web-chromium (jspi) | 5/5 | 3400.0 (3389.0–3407.0) | 75.0 (67.0–88.0) | 45.33× | 992 |
| employee_scheduling | web-firefox (jspi) | 5/5 | 3749.0 (3737.0–3760.0) | 96.0 (85.0–101.0) | 39.05× | 992 |
| employee_scheduling | web-webkit (jspi) | 5/5 | 3504.0 (3495.0–3521.0) | 80.0 (74.0–108.0) | 43.80× | 992 |

## Binary size

The JSPI CP-SAT WASM binary measures **7,249,550 bytes** raw, **2,663,583 bytes**
with gzip level 9 and **1,845,544 bytes** with Brotli quality 11. The headline's
**1.85 MB Brotli** uses decimal MB and refers to this binary. These sizes were
rechecked against the benchmarked artifact; exact values are in [`sizes.json`](sizes.json).

## Reproduce

With the local package built and Docker available, run from the repository root:

```sh
BENCH_CPUSET=0,2,4,6,8,10,12,14 benchmarking/run.sh
```

Choose CPU IDs suitable for your hardware, or omit `BENCH_CPUSET` for the default
scheduler. The script packs the local library, builds the Docker environments,
runs the complete suite sequentially and regenerates `benchmarking/README.md`.
The ordinary `benchmarking/run.sh` includes employee scheduling without extra flags.

The CSV files in this directory are the immutable snapshot for this report;
`benchmarking/results/` holds the latest mutable output. The suite configuration
is [`../../suites.json`](../../suites.json), and the shared input fixture is
[`../../models/employee_scheduling.json`](../../models/employee_scheduling.json).
