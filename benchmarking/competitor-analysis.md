# Competitor analysis

CP-SAT comparison measured on December 4, 2026: `cp-sat-wasm` / `or-tools-wasm`
2.2.0 (OR-Tools 9.15) and `cpsat-js` 1.5.1 (OR-Tools 9.12).

## Solve times

Times are median solver wall times in milliseconds across five warm runs after
one excluded warm-up. Both libraries received identical serialized models and
explicit parameters, with seed 1 and a 30-second limit. Runs were sequential on
Linux with Node 26.10.0, pinned to eight performance cores of an Intel i9-14900HX.
The comparison uses our JSPI runtime and the competitor's threaded runtime.
Every result below was independently validated and proven optimal, with matching
objectives and bounds. Model construction, API overhead and startup are excluded.

| Workload | Workers | cp-sat-wasm ms | cpsat-js ms |
|---|---:|---:|---:|
| Binary MIP, 95 variables / 10 constraints | 1 | 848 | 995 |
| Binary MIP, 95 variables / 10 constraints | 8 | 511 | 1,561 |
| Employee scheduling, 672 Boolean variables | 1 | 3,421 | 7,010 |
| Employee scheduling, 672 Boolean variables | 8 | 86 | 221 |
| Job shop, 8 jobs / 8 machines | 1 | 64 | 55 |
| Job shop, 8 jobs / 8 machines | 8 | 52 | 140 |
| Job shop, 10 jobs / 10 machines | 1 | 516 | 754 |
| Job shop, 10 jobs / 10 machines | 8 | 196 | 450 |

## Overhead and size

The tiny public-API measurement uses one worker and 50 warm calls. Download sizes
are for the individual WASM binary compressed with Brotli quality 11, excluding
JavaScript and other assets. npm tarballs contain the standalone package's files
and runtime variants, excluding installed dependencies. MB is decimal.

| Measurement | cp-sat-wasm | cpsat-js |
|---|---:|---:|
| Tiny model: median public solve call | 1.03 ms | 0.67 ms |
| JSPI / threaded WASM binary, Brotli | 1.846 MB | 1.521 MB |
| Standalone npm tarball | 7.260 MB | 4.601 MB |

## Reflections

- At eight workers, cp-sat-wasm was 2.30–3.05× faster on the four workloads above.
  The advantage was workload-dependent: cpsat-js was faster on the one-worker
  8×8 job shop and on the two-worker 10×10 job shop (526 versus 681 ms).
- More workers did not always help. On the 10×10 job shop, four workers beat eight
  in both libraries: 162 versus 196 ms for cp-sat-wasm, and 186 versus 450 ms for
  cpsat-js. Worker counts should be measured against the intended workload.
- cpsat-js had smaller downloads and lower overhead on tiny public-API calls.
  The latter difference was about 0.36 ms per call in this test.
- A separate 512-variable model reached the shared five-second limit in every
  run without proving optimality; those runs do not establish a solve-time winner.
- These results compare specific package versions on one shared workstation.
  Different OR-Tools versions and defaults affect the comparison, and five runs
  do not establish statistical significance for small differences. Multithreaded
  timings vary; this investigation did not measure browser performance or network
  loading. The competitor's headline benchmark inputs were unavailable, so its
  headline speedups were not reproduced.
