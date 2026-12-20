/**
 * In-memory TablePort: filter, sort, offset/limit, projection. Pure and synchronous, so it runs
 * unchanged inside the compute worker (job 'table.query') and in node tests.
 * Nulls never satisfy a comparison and always sort last, in either direction.
 */
                                                                                                                    

function matches(cell                  , p           )          {
  const v = p.value;
  if (p.op === 'in') return Array.isArray(v) && v.includes(cell ?? null);
  if (cell === null || cell === undefined) return p.op === 'ne' ? v !== null : p.op === 'eq' && v === null;
  switch (p.op) {
    case 'eq':
      return cell === v;
    case 'ne':
      return cell !== v;
    case 'lt':
      return v !== null && cell < (v                   );
    case 'lte':
      return v !== null && cell <= (v                   );
    case 'gt':
      return v !== null && cell > (v                   );
    case 'gte':
      return v !== null && cell >= (v                   );
    case 'between': {
      const [lo, hi] = v                   ;
      return lo !== null && hi !== null && lo !== undefined && hi !== undefined && cell >= lo && cell <= hi;
    }
    case 'contains':
      return String(cell).toLowerCase().includes(String(v ?? '').toLowerCase());
  }
}

function compare(a                  , b                  , dir                )         {
  const an = a === null || a === undefined;
  const bn = b === null || b === undefined;
  if (an || bn) return an === bn ? 0 : an ? 1 : -1; // nulls last regardless of direction
  const c = a < b ? -1 : a > b ? 1 : 0;
  return dir === 'asc' ? c : -c;
}

export class MemoryTablePort                      {
  #tables = new Map                   ();

  constructor(tables                       = []) {
    for (const t of tables) this.add(t);
  }

  /** Registers or replaces a table by name. */
  add(table           )       {
    this.#tables.set(table.name, table);
  }

  tables()           {
    return [...this.#tables.keys()];
  }

  columns(table        )              {
    return [...this.#get(table).columns];
  }

  count(table        , where                       = [])         {
    const t = this.#get(table);
    this.#check(t, where.map((p) => p.col));
    let n = 0;
    for (const r of t.rows) if (where.every((p) => matches(r[p.col], p))) n++;
    return n;
  }

  query(q       )        {
    const t = this.#get(q.table);
    const where = q.where ?? [];
    const order                     = q.orderBy ?? [];
    this.#check(t, [...where.map((p) => p.col), ...order.map((o) => o.col), ...(q.columns ?? [])]);

    let rows = where.length ? t.rows.filter((r) => where.every((p) => matches(r[p.col], p))) : [...t.rows];
    if (order.length) {
      rows.sort((a, b) => {
        for (const o of order) {
          const c = compare(a[o.col], b[o.col], o.dir);
          if (c !== 0) return c;
        }
        return 0;
      });
    }
    const total = rows.length;
    const offset = Math.max(0, q.offset ?? 0);
    rows = rows.slice(offset, q.limit === undefined ? undefined : offset + Math.max(0, q.limit));

    if (!q.columns) return { columns: [...t.columns], rows, total };
    const keys = q.columns;
    const byKey = new Map(t.columns.map((c) => [c.key, c]));
    return {
      columns: keys.map((k) => byKey.get(k) ),
      rows: rows.map((r) => Object.fromEntries(keys.map((k) => [k, r[k] ?? null]))       ),
      total,
    };
  }

  #get(name        )            {
    const t = this.#tables.get(name);
    if (!t) throw new Error(`unknown table "${name}"`);
    return t;
  }

  #check(t           , cols                   )       {
    for (const c of cols) if (!t.columns.some((d) => d.key === c)) throw new Error(`unknown column "${c}" in table "${t.name}"`);
  }
}
