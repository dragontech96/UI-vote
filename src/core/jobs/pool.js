/**
 * Worker pool. submit() returns at once with {id, result, cancel}; lifecycle events go to
 * events() listeners in the JobEvent shape that <tc-progress-pill> reduces.
 *
 * Scheduling: up to `size` workers, spawned lazily, one job each; extra jobs queue FIFO.
 * Cancellation is cooperative: the pool posts {t:'cancel'} and waits `cancelAckMs` (500) for
 * the worker to answer. Silence means the job is stuck in a hot loop, so the pool terminates
 * that worker and the next job gets a fresh one.
 */
                                                          
import { JobCancelled, JobFailed,                                                                     } from './types.js';

                              
                
               
                                                                                               
                       
 

               
            
                
                            
                         
                                                                                    
                                    
                           
 

                
                              
                  
 

/** Failed specs kept for Retry; older ones are dropped. */
const RETRY_MEMORY = 32;

export class JobPool {
  #make                 ;
  #clock       ;
  #ackMs        ;
  #slots        ;
  #queue        = [];
  #listeners = new Set                       ();
  #failed = new Map                ();
  #seq = 0;
  #disposed = false;

  constructor(makeTransport                 , { size = 2, clock, cancelAckMs = 500 }             ) {
    this.#make = makeTransport;
    this.#clock = clock;
    this.#ackMs = cancelAckMs;
    this.#slots = Array.from({ length: Math.max(1, Math.floor(size)) }, () => ({ transport: null, job: null }));
  }

  submit      (spec            )               {
    if (this.#disposed) throw new Error('JobPool is disposed');
    const id = `j${++this.#seq}`;
    let resolve                       ;
    let reject                     ;
    const result = new Promise   ((ok, fail) => {
      resolve = ok                        ;
      reject = fail;
    });
    // Cancellation is ordinary flow: keep an unobserved rejection from crashing the page or test.
    result.catch(() => {});

    const job      = { id, spec: spec           , resolve, reject, stopAckTimer: null, cancelRequested: false };
    this.#emit({ type: 'start', id, label: spec.label ?? spec.kind, t: this.#clock.now() });
    this.#queue.push(job);
    this.#pump();
    return { id, result, cancel: () => this.#cancel(job) };
  }

  /** Cancels a queued or running job by id. False when the id is unknown or already settled. */
  cancel(id       )          {
    const job = this.#queue.find((j) => j.id === id) ?? this.#slots.find((s) => s.job?.id === id)?.job;
    if (!job) return false;
    this.#cancel(job);
    return true;
  }

  /** Submits a failed job's spec again under a new id (the pill's Retry). Null if unknown. */
  resubmit             (id       )                      {
    const spec = this.#failed.get(id);
    if (!spec) return null;
    this.#failed.delete(id);
    return this.submit            (spec);
  }

  /** Subscribes to lifecycle events. Returns the unsubscribe function. */
  events(cb                       )             {
    this.#listeners.add(cb);
    return () => void this.#listeners.delete(cb);
  }

  stats()                                                                     {
    return {
      size: this.#slots.length,
      running: this.#slots.filter((s) => s.job).length,
      queued: this.#queue.length,
      workers: this.#slots.filter((s) => s.transport).length,
    };
  }

  /** Terminates every worker and cancels all queued and running jobs. */
  dispose()       {
    if (this.#disposed) return;
    this.#disposed = true;
    for (const job of this.#queue.splice(0)) this.#settleCancelled(job);
    for (const slot of this.#slots) {
      if (slot.job) this.#settleCancelled(slot.job);
      slot.job = null;
      slot.transport?.terminate();
      slot.transport = null;
    }
  }

  #emit(e          )       {
    for (const cb of [...this.#listeners]) cb(e);
  }

  #pump()       {
    for (const slot of this.#slots) {
      if (this.#disposed || this.#queue.length === 0) return;
      if (slot.job) continue;
      const job = this.#queue.shift() ;
      slot.transport ??= this.#spawn(slot);
      slot.job = job;
      slot.transport.post({ t: 'run', id: job.id, kind: job.spec.kind, input: job.spec.input }, job.spec.transfer);
    }
  }

  #spawn(slot      )            {
    const transport = this.#make();
    // Messages from a transport that was replaced are stale and dropped.
    transport.onMessage((msg) => slot.transport === transport && this.#onMessage(slot, msg));
    transport.onError?.((message) => {
      if (slot.transport !== transport) return;
      const job = slot.job;
      this.#kill(slot);
      if (job) this.#settleFailed(job, message);
      this.#pump();
    });
    return transport;
  }

  #onMessage(slot      , msg           )       {
    const job = slot.job;
    if (!job || job.id !== msg.id) return;
    const t = this.#clock.now();

    if (msg.t === 'progress') {
      if (!job.cancelRequested) this.#emit({ type: 'progress', id: job.id, fraction: msg.fraction, t });
      return;
    }

    slot.job = null;
    job.stopAckTimer?.();
    if (job.cancelRequested || msg.t === 'cancelled') this.#settleCancelled(job);
    else if (msg.t === 'error') this.#settleFailed(job, msg.message);
    else {
      job.resolve(msg.output);
      this.#emit(msg.summary === undefined ? { type: 'done', id: job.id, t } : { type: 'done', id: job.id, summary: msg.summary, t });
    }
    this.#pump();
  }

  #cancel(job     )       {
    const queued = this.#queue.indexOf(job);
    if (queued >= 0) {
      this.#queue.splice(queued, 1);
      this.#settleCancelled(job);
      return;
    }
    const slot = this.#slots.find((s) => s.job === job);
    if (!slot || job.cancelRequested) return; // Already settled, or a cancel is in flight.
    job.cancelRequested = true;
    slot.transport .post({ t: 'cancel', id: job.id });
    job.stopAckTimer = this.#clock.after(this.#ackMs, () => {
      if (slot.job !== job) return;
      this.#kill(slot);
      this.#settleCancelled(job);
      this.#pump();
    });
  }

  /** Terminates a slot's worker; the next job in that slot spawns a fresh one. */
  #kill(slot      )       {
    slot.transport?.terminate();
    slot.transport = null;
    slot.job = null;
  }

  #settleCancelled(job     )       {
    job.reject(new JobCancelled(job.id));
    this.#emit({ type: 'cancel', id: job.id, t: this.#clock.now() });
  }

  #settleFailed(job     , message        )       {
    this.#failed.set(job.id, job.spec);
    if (this.#failed.size > RETRY_MEMORY) this.#failed.delete(this.#failed.keys().next().value );
    job.reject(new JobFailed(job.id, message));
    this.#emit({ type: 'fail', id: job.id, message, t: this.#clock.now() });
  }
}
