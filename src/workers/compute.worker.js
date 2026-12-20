/**
 * Generic compute worker: runs any job kind from core/jobs/registry.ts. Every job body runs in a
 * deny-mode local-only network zone, so an indicator or table query that tries the network fails
 * (and the pill shows the failure) instead of quietly leaving the machine.
 *
 * Started by dom/worker-transport.ts as `new Worker(new URL('../workers/compute.worker.js', import.meta.url), {type:'module'})`.
 */
import { createRunner,                               } from '../core/jobs/protocol.js';
import { JOBS } from '../core/jobs/registry.js';
import { NetworkLedger } from '../core/network-ledger.js';
import { installNetworkGuard,                 } from '../dom/network-guard.js';

                       
                                                              
                                                                                   
                                                  
 

/** Wires the runner to a worker scope. Exported so the module can be imported without side effects. */
export function startComputeWorker(scope                          )       {
  const ledger = new NetworkLedger({ mode: 'deny' });
  installNetworkGuard(scope, ledger);
  const run = createRunner(JOBS, {
    post: (msg, transfer) => scope.postMessage(msg, transfer ?? []),
    sleep: (ms) => new Promise      ((resolve) => void scope.setTimeout(resolve, ms)),
    wrap: (kind, fn) => ledger.withLocalZone(`job:${kind}`, fn),
  });
  scope.addEventListener('message', (e) => run(e.data));
}

// Only inside a real dedicated worker; importing this file elsewhere (tests, docs) does nothing.
const g = globalThis                                                      ;
if (typeof g.WorkerGlobalScope === 'function' && globalThis instanceof g.WorkerGlobalScope) {
  startComputeWorker(globalThis                                       );
}
