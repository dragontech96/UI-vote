/**
 * One requestAnimationFrame loop for the whole page. Each frame it first flushes the link bus
 * (so a crosshair storm costs one fan-out per frame), then runs every subscriber with the
 * frame's performance.now() time. Subscribers do direct DOM/canvas writes, never transitions.
 *
 *   const off = frames.add((t) => pill.tick(t));
 */
import { LinkBus } from '../core/link.js';

                                                

export class FrameLoop {
  #subs = new Set               ();
  #bus                ;
  #handle = 0;
  #running = false;

  constructor(bus                 = null) {
    this.#bus = bus;
  }

  /** Runs cb every frame until the returned function is called. Starts the loop on demand. */
  add(cb               )             {
    this.#subs.add(cb);
    this.start();
    return () => void this.#subs.delete(cb);
  }

  /** Runs cb on the next frame only. */
  once(cb               )       {
    const off = this.add((t) => {
      off();
      cb(t);
    });
  }

  /** Starts the loop. It keeps running while there are subscribers or a bus to flush. */
  start()       {
    if (this.#running || typeof requestAnimationFrame !== 'function') return;
    this.#running = true;
    this.#handle = requestAnimationFrame(this.#tick);
  }

  stop()       {
    if (!this.#running) return;
    this.#running = false;
    cancelAnimationFrame(this.#handle);
  }

  #tick = ()       => {
    const t = performance.now();
    this.#bus?.flush();
    for (const cb of [...this.#subs]) {
      try {
        cb(t);
      } catch (err) {
        console.error('frame callback failed', err);
      }
    }
    if (this.#subs.size === 0 && !this.#bus) {
      this.#running = false;
      return;
    }
    this.#handle = requestAnimationFrame(this.#tick);
  };
}

/** The page's shared link bus (link groups A–D; symbol, interval, crosshair, time, style channels). */
export const linkBus = new LinkBus();

/** The page's shared frame loop; flushes linkBus (the coalesced crosshair) once per frame. */
export const frames = new FrameLoop(linkBus);
