/**
 * Pointer and wheel input for a chart pane (DESIGN §7.1). The maths is pure (core/viewport.ts);
 * this file only maps events onto it and writes at most once per animation frame.
 *
 *   const off = attachChartControls(pane.body, {
 *     get: () => vp, set: (next) => { vp = next; draw(); },
 *     plotW: () => surface.width - axisW, bars: () => series.t.length,
 *     onYDrag: (dy) => scaleY(dy), onYReset: () => autoY(),
 *   });
 *
 * Drag in the plot pans; wheel zooms at the pointer; Shift+wheel pans; drag on the price axis
 * (x ≥ plotW) calls onYDrag (manual Y scale); double-click on the axis calls onYReset. Data
 * motion is 0ms: every change is an immediate redraw, never a transition.
 */
import { clampViewport, panViewport, zoomViewport,               } from '../core/viewport.js';
import { frames } from './raf.js';

                                      
                  
                          
                                                                 
                  
                 
                               
                    
 

/** Wheel sensitivity: one 100px notch zooms by e^0.2 ≈ 1.22×. */
const ZOOM_PER_PX = 0.002;

export function attachChartControls(el             , o                     )             {
  let pending                  = null;
  let pendingDy = 0;
  let scheduled = false;
  let drag                                                             = null;

  const localX = (e            ) => e.clientX - el.getBoundingClientRect().left;
  const current = () => pending ?? o.get();

  const flush = () => {
    scheduled = false;
    if (pending) {
      const vp = pending;
      pending = null;
      o.set(vp);
    }
    if (pendingDy !== 0) {
      const dy = pendingDy;
      pendingDy = 0;
      o.onYDrag?.(dy);
    }
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    frames.once(flush);
  };
  const write = (vp          ) => {
    pending = clampViewport(vp, { bars: o.bars() });
    schedule();
  };

  const onDown = (e              ) => {
    if (e.button !== 0) return;
    const x = localX(e);
    drag = { x: e.clientX, y: e.clientY, axis: x >= o.plotW(), id: e.pointerId };
    el.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e              ) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.axis) {
      pendingDy += dy;
      schedule();
    } else if (dx !== 0) {
      write(panViewport(current(), dx, o.plotW()));
    }
  };
  const onUp = (e              ) => {
    if (drag && e.pointerId === drag.id) {
      el.releasePointerCapture?.(e.pointerId);
      drag = null;
    }
  };
  const onWheel = (e            ) => {
    e.preventDefault();
    const w = o.plotW();
    if (e.shiftKey) {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      write(panViewport(current(), -d, w));
      return;
    }
    const x = Math.min(w, Math.max(0, localX(e)));
    write(zoomViewport(current(), Math.exp(-e.deltaY * ZOOM_PER_PX), x, w));
  };
  const onDbl = (e            ) => {
    if (localX(e) >= o.plotW()) o.onYReset?.();
  };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('dblclick', onDbl);
  return () => {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    el.removeEventListener('wheel', onWheel);
    el.removeEventListener('dblclick', onDbl);
  };
}
