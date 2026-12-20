/**
 * Density follows the task (DESIGN §6): a pane resolves from its kind unless it carries an
 * explicit `data-density`. chart → chart; journal, notes, calendar → review; everything else dense.
 */
                                                   
                                            

const DENSITY_LIST                     = ['dense', 'chart', 'review'];

export function isDensity(x         )               {
  return typeof x === 'string' && (DENSITY_LIST                     ).includes(x);
}

export function resolveDensity(kind          , explicit                 )          {
  if (explicit !== undefined && explicit !== null && isDensity(explicit)) return explicit;
  if (kind === 'chart') return 'chart';
  if (kind === 'journal' || kind === 'notes' || kind === 'calendar') return 'review';
  return 'dense';
}
