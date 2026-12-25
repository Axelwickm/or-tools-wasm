import { isSingleThreadedBrowser, warnSingleThreadedBrowser } from './browser_threading.js';

declare const __ORTOOLS_WORKERD__: boolean;

export type AutoExecutorConfiguration = {
  type: 'auto';
};

export type DirectExecutorConfiguration = {
  type: 'direct';
};

export type WorkerExecutorConfiguration = {
  type: 'worker';
};

export type ServerExecutorConfiguration = {
  type: 'server';
  url: string | URL;
  authToken?: string;
  headers?: Record<string, string>;
  fetch?: typeof fetch;
  statusIntervalMs?: number;
};

export type ExecutorConfiguration =
  | AutoExecutorConfiguration
  | DirectExecutorConfiguration
  | WorkerExecutorConfiguration
  | ServerExecutorConfiguration;

export type ExecutorSelection =
  | Exclude<ExecutorConfiguration['type'], 'server'>
  | ExecutorConfiguration;

export type ResolvedExecutorConfiguration = Exclude<ExecutorConfiguration, AutoExecutorConfiguration>;

const isBrowserMainThread = typeof window !== 'undefined' && typeof document !== 'undefined';
const isWorkerAvailable = typeof Worker !== 'undefined';

export function resolveExecutorConfiguration(
  selection: ExecutorSelection = 'auto',
): ResolvedExecutorConfiguration {
  const configuration: ExecutorConfiguration =
    typeof selection === 'string' ? { type: selection } : selection;
  if (configuration.type !== 'auto') {
    if (configuration.type === 'server') return configuration;
    if (configuration.type !== 'direct' && configuration.type !== 'worker') {
      throw new TypeError('Unsupported executor type.');
    }
    if (typeof __ORTOOLS_WORKERD__ !== 'undefined' && __ORTOOLS_WORKERD__ && configuration.type === 'worker') {
      throw new Error('Cloudflare Workers only support single-threaded execution. Use the direct executor.');
    }
    warnSingleThreadedBrowser();
    return configuration;
  }
  if (isSingleThreadedBrowser()) {
    warnSingleThreadedBrowser();
    return { type: 'direct' };
  }
  return { type: isBrowserMainThread && isWorkerAvailable ? 'worker' : 'direct' };
}
