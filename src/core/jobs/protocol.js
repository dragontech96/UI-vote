/**
 * Wire protocol between JobPool (main thread) and the compute worker, plus the worker-side
 * runner. The runner is pure (time and posting are injected), so tests drive it in-process and
 * workers/compute.worker.ts is a thin adapter around it.
 *
 *   main → worker  WorkerIn   {t:'run', id, kind, input} | {t:'cancel', id}
 *   worker → main  WorkerOut  {t:'progress', id, fraction} | {t:'done', id, output, summary?}
 *                             | {t:'error', id, message} | {t:'cancelled', id}
 */
                                                                 

                                                                                                          

                       
                                                  
                                                               
                                              
                                  

/** One worker as the pool sees it. dom/worker-transport.ts wraps a real Worker; tests use FakeTransport. */
                            
                                                       
                                                
                                                                                                           
                                                
                    
 

                             
                                                        
                                   
                                                                                                     
                                         
 

/** Collects the ArrayBuffers behind typed arrays in a job output so they move instead of copy. */
export function transferablesOf(value         )                {
  const out = new Set             ();
  const visit = (v         , depth        ) => {
    if (depth > 3 || v === null || typeof v !== 'object') return;
    if (ArrayBuffer.isView(v)) {
      if (v.buffer instanceof ArrayBuffer) out.add(v.buffer);
      return;
    }
    if (Array.isArray(v)) return; // Row arrays are cloned; only columnar buffers are moved.
    for (const x of Object.values(v)) visit(x, depth + 1);
  };
  visit(value, 0);
  return [...out];
}

/**
 * Returns the worker's message handler. Cancellation is cooperative: `cancel` marks the job, the
 * job polls ctx.cancelled(), and whatever it returns afterwards is reported as 'cancelled'.
 */
export function createRunner(registry             , host            )                          {
  const running = new Set       ();
  const cancelled = new Set       ();
  const wrap = host.wrap ?? (   (_kind        , fn         ) => fn());

  const run = async (id       , kind        , input         ) => {
    const fn = registry[kind];
    if (!fn) {
      host.post({ t: 'error', id, message: `unknown job kind "${kind}"` });
      return;
    }
    running.add(id);
    let summary                    ;
    const ctx             = {
      progress: (fraction) => {
        if (!cancelled.has(id)) host.post({ t: 'progress', id, fraction: Math.min(1, Math.max(0, fraction)) });
      },
      cancelled: () => cancelled.has(id),
      sleep: (ms) => host.sleep(ms),
      summarize: (text) => void (summary = text),
    };
    try {
      const output = await wrap(kind, () => fn(input, ctx));
      if (cancelled.has(id)) host.post({ t: 'cancelled', id });
      else host.post(summary === undefined ? { t: 'done', id, output } : { t: 'done', id, output, summary }, transferablesOf(output));
    } catch (err) {
      if (cancelled.has(id)) host.post({ t: 'cancelled', id });
      else host.post({ t: 'error', id, message: err instanceof Error ? err.message : String(err) });
    } finally {
      running.delete(id);
      cancelled.delete(id);
    }
  };

  return (msg) => {
    if (msg.t === 'cancel') {
      if (running.has(msg.id)) cancelled.add(msg.id);
    } else {
      void run(msg.id, msg.kind, msg.input);
    }
  };
}
