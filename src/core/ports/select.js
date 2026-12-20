/**
 * Picks the storage and query adapters for this page. Real adapters (DuckDB-Wasm, Arrow, OPFS,
 * IndexedDB) are injected as factories; a factory that throws NotAvailableError is skipped and
 * the reason recorded, so the page falls back to the memory adapters instead of breaking.
 *
 *   table: duckdb → arrow → memory        vault: opfs → idb → memory
 */
import { MemoryTablePort } from './memory-table.js';
import { MemoryVault } from './memory-vault.js';
                                                            
                                                 

export class NotAvailableError extends Error {
           adapter        ;

  constructor(adapter        , reason        ) {
    super(`${adapter} is not available (${reason})`);
    this.name = 'NotAvailableError';
    this.adapter = adapter;
  }
}

/**
 * DuckDB-Wasm stub. The offline framework ships no wasm bundle, so this always throws; the
 * integration agent replaces it with a real TablePort over Parquet/Arrow chunks.
 */
export function createDuckDbTablePort()            {
  throw new NotAvailableError('duckdb-wasm', 'offline build ships no wasm bundle');
}

                           
                           
                          
                         
                        
 

                                
                   
                   
                                                                                     
                                                          
                      
 

function pick                     (order              , factories                             , fallbacks          )                {
  for (const name of order) {
    const make = factories[name];
    if (!make) continue;
    try {
      return [name, make()];
    } catch (err) {
      if (!(err instanceof NotAvailableError)) throw err;
      fallbacks.push(`${name}: ${err.message}`);
    }
  }
  return null;
}

export function selectPorts(injected           = {}, seed                                    = {})                {
  const fallbacks           = [];
  const table = pick(['duckdb', 'arrow']         , injected, fallbacks);
  const vault = pick(['opfs', 'idb']         , injected, fallbacks);
  return {
    table: table ? table[1] : new MemoryTablePort(seed.tables ?? []),
    vault: vault ? vault[1] : new MemoryVault(),
    source: { table: table ? table[0] : 'memory', vault: vault ? vault[0] : 'memory' },
    fallbacks,
  };
}
