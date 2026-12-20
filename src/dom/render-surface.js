/**
 * A DPR-scaled Canvas2D surface that tracks its host's size. Drawing code works in CSS pixels;
 * the backing store is CSS size × devicePixelRatio, so a 1/dpr line (0.5px on 2× displays) lands
 * on exactly one device pixel when snapped with crisp().
 *
 *   const s = new RenderSurface(pane.body, { onResize: () => draw() });
 *   s.ctx.lineWidth = s.hairline;
 *   s.ctx.moveTo(s.crisp(x), 0);
 */

                                 
                                                         
                     
                                                                      
                                                     
 

export class RenderSurface {
           canvas                   ;
           ctx                          ;
  /** CSS pixels. */
  width = 0;
  height = 0;
  dpr = 1;
  #ro                        = null;
  #onResize                                 ;
  #dprQuery                        = null;

  constructor(host             , { className, onResize }                 = {}) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = className ? `tc-surface ${className}` : 'tc-surface';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.append(this.canvas);
    const ctx = this.canvas.getContext('2d', { alpha: true });
    if (!ctx) throw new Error('Canvas2D is not available');
    this.ctx = ctx;
    this.#onResize = onResize;
    this.#ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box) this.resize(box.width, box.height);
    });
    this.#ro.observe(host);
    this.#watchDpr();
  }

  /** Sets the CSS size; rescales the backing store and the transform. */
  resize(width        , height        )       {
    const dpr = globalThis.devicePixelRatio || 1;
    if (width === this.width && height === this.height && dpr === this.dpr) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.#onResize?.(width, height);
  }

  /** One device pixel in CSS px: 0.5 on 2× displays. Use as lineWidth for hairlines. */
  get hairline()         {
    return 1 / this.dpr;
  }

  /** Snaps a coordinate to the centre of a device pixel so a hairline stays crisp. */
  crisp(v        )         {
    return (Math.floor(v * this.dpr) + 0.5) / this.dpr;
  }

  /** Snaps to a device-pixel edge (for filled rectangles). */
  snap(v        )         {
    return Math.round(v * this.dpr) / this.dpr;
  }

  clear()       {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  destroy()       {
    this.#ro?.disconnect();
    this.#ro = null;
    this.#dprQuery?.removeEventListener('change', this.#dprChanged);
    this.canvas.remove();
  }

  #dprChanged = ()       => {
    this.#watchDpr();
    const { width, height } = this;
    this.width = -1; // force a rescale at the same CSS size
    this.resize(width, height);
  };

  #watchDpr()       {
    this.#dprQuery?.removeEventListener('change', this.#dprChanged);
    if (typeof matchMedia !== 'function') return;
    this.#dprQuery = matchMedia(`(resolution: ${globalThis.devicePixelRatio || 1}dppx)`);
    this.#dprQuery.addEventListener('change', this.#dprChanged);
  }
}
