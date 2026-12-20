/**
 * Browser side of the job system: a Transport over a module Worker, the browser Clock, and
 * createComputePool(), which is what pages call.
 *
 *   const pool = createComputePool();
 *   const sma = pool.submit<IndicatorInput, Float64Array>({ kind: 'indicator.sma', input, label: 'SMA 20' });
 *   pill.pool = pool;
 */
import { JobPool } from '../core/jobs/pool.js';
                                                                               
                                                   

/** performance.now() plus the host timer: the same time base the pill ticks on. */
export const browserClock        = {
  now: () => performance.now(),
  after: (ms, fn) => {
    const id = globalThis.setTimeout(fn, ms);
    return () => globalThis.clearTimeout(id);
  },
};

export function workerTransport(url     )            {
  const worker = new Worker(url, { type: 'module', name: 'tc-compute' });
  return {
    post: (msg          , transfer                 ) => worker.postMessage(msg, transfer ?? []),
    onMessage: (cb                        ) => worker.addEventListener('message', (e) => cb((e                           ).data)),
    onError: (cb                           ) =>
      worker.addEventListener('error', (e) => {
        e.preventDefault();
        cb((e              ).message || 'compute worker failed to load');
      }),
    terminate: () => worker.terminate(),
  };
}

/** The compute worker URL; serve.ts strips it, build.ts rewrites it to .js. */
export const COMPUTE_WORKER_URL = new URL('../workers/compute.worker.js', import.meta.url);

/** Default pool: one worker per spare core, capped at 4. */
export function createComputePool({ size }                    = {})          {
  const cores = (typeof navigator === 'undefined' ? 0 : navigator.hardwareConcurrency) || 2;
  return new JobPool(() => workerTransport(COMPUTE_WORKER_URL), { size: size ?? Math.max(1, Math.min(4, cores - 1)), clock: browserClock });
}
