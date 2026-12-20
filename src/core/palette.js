/**
 * Command palette ranking (DESIGN §8.1), pure and deterministic.
 *
 * Scopes: a bare query searches everything; `>` commands, `@` layouts, `#` views, `:` interval.
 * Scoring (fuzzyScore): exact > prefix > word-start > contiguous > fewer gaps > shorter label;
 * ties by kind (ticker < view < layout < command) then label. An empty query lists MRU first.
 */
import { parseTimeframe, timeframeLabel } from './timeframe.js';

                                                                   
                                                            
export const KIND_ORDER                         = Object.freeze(['ticker', 'view', 'layout', 'command']);
/** Tab cycles through these (DESIGN §8.2). */
export const SCOPE_CYCLE                          = Object.freeze(['all', 'ticker', 'view', 'layout', 'command']);
/** Row glyph per kind. */
export const KIND_GLYPH                                        = Object.freeze({ ticker: '◇', view: '▦', layout: '⊞', command: '›' });

                              
             
                    
                
                               
                                                         
                
 

                             
                
                                                           
                             
 

                             
                    
                
                                                                     
                             
                                   
 

                              
                    
                 
                                                 
                       
                                                        
                          
 

const PREFIX                               = { '>': 'command', '@': 'layout', '#': 'view', ':': 'interval' };

export function parseScope(query        )                                        {
  const scope = PREFIX[query.charAt(0)];
  return scope ? { scope, rest: query.slice(1).trim() } : { scope: 'all', rest: query.trim() };
}

const isAlnum = (c        ) => /[\p{L}\p{N}]/u.test(c);

/**
 * Case-insensitive greedy leftmost subsequence. Empty query → {0, []}; no subsequence → null;
 * exact equality → 1000; otherwise (prefix ? 200 : 0) + 10·matched + 15·consecutivePairs
 * + 20·wordStarts − 2·gapChars − 0.5·(text.length − query.length).
 */
export function fuzzyScore(query        , text        )                    {
  if (query === '') return { score: 0, ranges: [] };
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  if (q === t) return { score: 1000, ranges: [[0, text.length]] };
  const idx           = [];
  let from = 0;
  for (const ch of q) {
    const at = t.indexOf(ch, from);
    if (at < 0) return null;
    idx.push(at);
    from = at + ch.length;
  }
  let consecutive = 0;
  let wordStarts = 0;
  for (let k = 0; k < idx.length; k++) {
    const i = idx[k] ;
    if (k > 0 && i === idx[k - 1]  + 1) consecutive++;
    if (i === 0 || !isAlnum(text.charAt(i - 1))) wordStarts++;
  }
  const gaps = idx[idx.length - 1]  - idx[0]  + 1 - idx.length;
  const prefix = t.startsWith(q);
  const score = (prefix ? 200 : 0) + 10 * idx.length + 15 * consecutive + 20 * wordStarts - 2 * gaps - 0.5 * (text.length - query.length);
  const ranges                     = [];
  for (const i of idx) {
    const last = ranges[ranges.length - 1];
    if (last && last[1] === i) last[1] = i + 1;
    else ranges.push([i, i + 1]);
  }
  return { score, ranges };
}

const kindRank = (k             ) => KIND_ORDER.indexOf(k);
const byKindThenLabel = (a             , b             ) => kindRank(a.kind) - kindRank(b.kind) || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0);

export function rankCandidates(query        , items                        , opts              = {})               {
  const limit = opts.limit ?? 10;
  const parsed = parseScope(query);
  const scope = PREFIX[query.charAt(0)] ? parsed.scope : (opts.scope ?? 'all');
  const rest = parsed.rest;

  if (scope === 'interval') {
    const tf = parseTimeframe(rest);
    if (!tf) return [];
    const label = timeframeLabel(tf);
    const hit             = { item: { id: `interval:${label}`, kind: 'command', label }, score: 0, ranges: [], via: 'label' };
    return limit > 0 ? [hit] : [];
  }

  const pool = scope === 'all' ? [...items] : items.filter((it) => it.kind === scope);

  if (rest === '') {
    const mru = opts.mru ?? [];
    const out               = [];
    const used = new Set             ();
    for (const id of mru) {
      const it = pool.find((x) => x.id === id && !used.has(x));
      if (!it) continue;
      used.add(it);
      out.push({ item: it, score: 0, ranges: [], via: 'mru' });
    }
    for (const it of pool.filter((x) => !used.has(x)).sort(byKindThenLabel)) out.push({ item: it, score: 0, ranges: [], via: 'label' });
    return out.slice(0, limit);
  }

  const hits               = [];
  for (const it of pool) {
    let best                    = null;
    const m = fuzzyScore(rest, it.label);
    if (m) best = { item: it, score: m.score, ranges: m.ranges, via: 'label' };
    for (const kw of it.keywords ?? []) {
      const k = fuzzyScore(rest, kw);
      if (k && (!best || k.score > best.score)) best = { item: it, score: k.score, ranges: [], via: 'keyword' };
    }
    if (best) hits.push(best);
  }
  hits.sort((a, b) => b.score - a.score || byKindThenLabel(a.item, b.item));
  return hits.slice(0, limit);
}
