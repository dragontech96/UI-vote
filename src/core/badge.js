/**
 * The pane's bottom-right downsampling badge (DESIGN §2.3): 'DS 4× LTTB' or 'AGG 1h', hidden
 * at 1:1, tooltip with exact counts, and the escalation to key-level yellow on a data-live pane.
 */
                                                       
import { fmtCount, fmtInterval } from './format.js';

                               
                                                                                              
                 
                                                                       
                
                                                 
                               
                                                                                                
                                        
 

                        
                      
                                                              
                    
                         
 

/** '103×' for large ratios, '1.4×' below 10 so a mild reduction never reads as '1×'. */
function ratioText(raw        , rendered        )         {
  const r = raw / rendered;
  return `${r >= 10 ? Math.round(r) : Number(r.toFixed(1))}×`;
}

export function dsBadge(plan            , ctx              )        {
  if (plan.method === 'none' || plan.renderedCount >= plan.rawCount) return { text: null, escalate: false, tooltip: null };

  const tooltip = `${fmtCount(plan.rawCount)} raw → ${fmtCount(plan.renderedCount)} rendered`;
  if (plan.kind === 'line') return { text: `DS ${ratioText(plan.rawCount, plan.renderedCount)} LTTB`, escalate: false, tooltip };

  const span = fmtInterval(plan.spanMs);
  const text = plan.spanMs > 0 && /^\d/.test(span) ? `AGG ${span}` : `AGG ${ratioText(plan.rawCount, plan.renderedCount)}`;
  return { text, escalate: (ctx.live === true || ctx.mode === 'live') && compressesKeyLevel(plan, ctx), tooltip };
}

/** True when some visible bar that folds more than one raw bar has l ≤ K ≤ h for a key level K. */
function compressesKeyLevel(plan                                       , { keyLevels, visible }              )          {
  if (keyLevels.length === 0) return false;
  const { t, h, l } = plan.series;
  for (let i = 0; i < plan.counts.length; i++) {
    if (plan.counts[i]  <= 1) continue;
    if (t[i]  > visible.to || t[i]  + plan.spanMs <= visible.from) continue;
    for (const k of keyLevels) if (l[i]  <= k && k <= h[i] ) return true;
  }
  return false;
}
