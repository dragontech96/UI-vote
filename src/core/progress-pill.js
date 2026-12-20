/**
 * Worker / Wasm progress pill state machine (DESIGN §2.1). Pure reducer: time arrives on the
 * events, and the DOM adapter feeds `{type:'tick', t}` once per frame while the pill is busy.
 *
 *   hidden → pending (renders nothing) → visible once a job has run > revealMs
 *          → completing (summary held for holdMs, then the --motion-chrome fade) → hidden
 *   pending → hidden directly when every job ends within revealMs (no flash)
 *   any fail → failed (status-bad dot + Retry) until retry or dismiss
 */

/**
 * Lifecycle events from the job pool. Batch B's jobs/types.ts must emit this shape (a branded
 * JobId is fine: it is assignable to string).
 */
                      
                                                           
                                                                 
                                                             
                                                            
                                              

                                                                                                         

                             
                   
                   
                 
 

export const PILL_DEFAULTS                       = Object.freeze({ revealMs: 150, cancelMs: 2000, holdMs: 600 });

                             
             
                
                    
                                                      
                          
 

/** What finished so far in the current batch, for the completion summary. */
                 
               
                      
 

                       
                       
                                                                                  
                                                                                                                           
                                                           
                                                                                        

export const HIDDEN            = Object.freeze({ phase: 'hidden' });

const EMPTY_BATCH        = Object.freeze({ done: 0, last: null });

function meanFraction(jobs                       )                {
  const known = jobs.filter((j) => j.fraction !== null);
  return known.length === 0 ? null : known.reduce((a, j) => a + j.fraction , 0) / known.length;
}

/** Re-derives pending / visible / completing / hidden from the running set at time t. */
function settle(jobs                       , batch       , t        , wasVisible         , cfg            )            {
  if (jobs.length === 0) {
    if (!wasVisible) return HIDDEN;
    const summary = batch.done === 0 ? 'Cancelled' : batch.done === 1 ? batch.last  : `${batch.done} jobs done`;
    return { phase: 'completing', summary, until: t + cfg.holdMs };
  }
  if (wasVisible || jobs.some((j) => t - j.startedAt > cfg.revealMs)) {
    const cancelable = jobs.filter((j) => t - j.startedAt > cfg.cancelMs).map((j) => j.id);
    return { phase: 'visible', jobs, fraction: meanFraction(jobs), cancelable, batch };
  }
  return { phase: 'pending', since: Math.min(...jobs.map((j) => j.startedAt)), jobs, batch };
}

export function pillReduce(state           , ev           , cfg             = PILL_DEFAULTS)            {
  const busy = state.phase === 'pending' || state.phase === 'visible';
  const jobs = busy || state.phase === 'failed' ? state.jobs : [];
  const batch = busy ? state.batch : EMPTY_BATCH;
  const wasVisible = state.phase === 'visible';

  switch (ev.type) {
    case 'tick':
      if (state.phase === 'completing') return ev.t >= state.until ? HIDDEN : state;
      return busy ? settle(jobs, batch, ev.t, wasVisible, cfg) : state;

    case 'retry':
    case 'dismiss':
      // The adapter resubmits the failed job on retry; its new 'start' event re-enters the flow.
      if (state.phase !== 'failed') return state;
      return jobs.length === 0 ? HIDDEN : { phase: 'pending', since: Math.min(...jobs.map((j) => j.startedAt)), jobs, batch: EMPTY_BATCH };

    case 'start': {
      const next = [...jobs, { id: ev.id, label: ev.label, startedAt: ev.t, fraction: null }];
      if (state.phase === 'failed') return { ...state, jobs: next };
      return settle(next, batch, ev.t, wasVisible, cfg);
    }
  }

  const job = jobs.find((j) => j.id === ev.id);
  if (!job && ev.type !== 'fail') return state;
  const rest = jobs.filter((j) => j.id !== ev.id);

  switch (ev.type) {
    case 'progress': {
      const updated = jobs.map((j) => (j.id === ev.id ? { ...j, fraction: Math.min(1, Math.max(0, ev.fraction)) } : j));
      return state.phase === 'failed' ? { ...state, jobs: updated } : settle(updated, batch, ev.t, wasVisible, cfg);
    }
    case 'done': {
      if (state.phase === 'failed') return { ...state, jobs: rest };
      const summary = ev.summary ?? `${job .label} · done`;
      return settle(rest, { done: batch.done + 1, last: summary }, ev.t, wasVisible, cfg);
    }
    case 'cancel':
      return state.phase === 'failed' ? { ...state, jobs: rest } : settle(rest, batch, ev.t, wasVisible, cfg);
    case 'fail':
      return { phase: 'failed', message: ev.message, failedId: ev.id, jobs: rest };
  }
}

                           
                
               
                                                                            
                       
                                                           
                          
                                                     
                                
                             
                 
 

const NONE           = Object.freeze({ show: false, text: '', count: null, fraction: null, cancelable: [], dot: null, retry: false });

/** Everything <tc-progress-pill> renders, derived from the state alone. */
export function pillView(state           )           {
  switch (state.phase) {
    case 'hidden':
    case 'pending':
      return NONE;
    case 'completing':
      return { ...NONE, show: true, text: state.summary, fraction: 1 };
    case 'failed':
      return { ...NONE, show: true, text: state.message, dot: '--status-bad', retry: true };
    case 'visible': {
      const names = state.jobs.slice(0, 2).map((j) => j.label).join(', ');
      const more = state.jobs.length > 2 ? ` +${state.jobs.length - 2}` : '';
      const pct = state.fraction === null ? '' : ` · ${Math.round(state.fraction * 100)}%`;
      return {
        ...NONE,
        show: true,
        text: `Computing · ${names}${more}${pct}`,
        count: state.jobs.length > 1 ? state.jobs.length : null,
        fraction: state.fraction,
        cancelable: state.cancelable,
      };
    }
  }
}
