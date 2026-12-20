/**
 * Crosshair on a dedicated top-layer canvas (`pointer-events: none`, DESIGN §8): 0.5px dashed
 * --accent-cyan-line, plus small axis readout pills. set() only records the position; all dirty
 * overlays paint in the shared frame loop, right after the sync bus flushes, so every linked
 * pane updates in the same rAF pass and a mousemove costs no layout.
 */
import { frames,                } from './raf.js';
import { RenderSurface } from './render-surface.js';
import { palette } from './theme.js';

                               
                                                      
                   
                   
                                                                                  
                  
                  
 

const HIDDEN               = { x: null, y: null };

export class CrosshairOverlay {
           surface               ;
  #pos               = HIDDEN;
  #dirty = false;
  #off            ;
  /** Width of the price axis on the right; the horizontal line stops there and the pill sits in it. */
  axisWidth = 0;
  /** Height of the time axis at the bottom. */
  axisHeight = 0;

  constructor(host             , loop            = frames) {
    this.surface = new RenderSurface(host, { className: 'tc-crosshair', onResize: () => this.#paint() });
    this.#off = loop.add(() => {
      if (this.#dirty) this.#paint();
    });
  }

  set(pos                     )       {
    this.#pos = pos ?? HIDDEN;
    this.#dirty = true;
  }

  destroy()       {
    this.#off();
    this.surface.destroy();
  }

  #paint()       {
    this.#dirty = false;
    const s = this.surface;
    const { ctx } = s;
    s.clear();
    const { x, y, xLabel, yLabel } = this.#pos;
    if (x === null && y === null) return;
    const p = palette();
    const plotW = s.width - this.axisWidth;
    const plotH = s.height - this.axisHeight;

    ctx.save();
    ctx.strokeStyle = p.cyanLine;
    ctx.lineWidth = s.hairline;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    if (x !== null && x <= plotW) {
      ctx.moveTo(s.crisp(x), 0);
      ctx.lineTo(s.crisp(x), plotH);
    }
    if (y !== null && y <= plotH) {
      ctx.moveTo(0, s.crisp(y));
      ctx.lineTo(plotW, s.crisp(y));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = `${p.axisPx}px ${p.fontMono}`;
    ctx.textBaseline = 'middle';
    const pill = (text        , cx        , cy        , align                   ) => {
      const w = ctx.measureText(text).width + 8;
      const h = p.axisPx + 6;
      const left = align === 'left' ? cx : cx - w / 2;
      ctx.fillStyle = p.surface5;
      ctx.fillRect(s.snap(left), s.snap(cy - h / 2), Math.round(w), h);
      ctx.fillStyle = p.textPrimary;
      ctx.textAlign = 'left';
      ctx.fillText(text, left + 4, cy);
    };
    if (yLabel && y !== null && y <= plotH) pill(yLabel, plotW + 1, y, 'left');
    if (xLabel && x !== null && this.axisHeight > 0) pill(xLabel, x, plotH + this.axisHeight / 2, 'center');
    ctx.restore();
  }
}
