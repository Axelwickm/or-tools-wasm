import type { RuntimeModuleFactory, RuntimeName } from './runtime_loader_core.js';
import type { OrToolsWasmModule } from './wasm_module_types.js';

const runtimes = new Map<RuntimeName, Promise<OrToolsWasmModule>>();

export function loadCompiledRuntime(name: RuntimeName, createModule: RuntimeModuleFactory) {
  const cached = runtimes.get(name);
  if (cached) return cached;
  const loading = createModule({ noExitRuntime: true });
  runtimes.set(name, loading);
  loading.catch(() => {
    if (runtimes.get(name) === loading) runtimes.delete(name);
  });
  return loading;
}

export async function terminateLoadedRuntimeThreads(): Promise<void> {
  // workerd has no pthreads. Drop cached instances for the next request.
  runtimes.clear();
}
