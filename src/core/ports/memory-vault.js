/**
 * In-memory VaultPort. Bytes are copied on put and get, so a caller can never mutate a cached
 * chunk in place. Async methods match the IndexedDB and OPFS adapters.
 */
import { summarize,                                                                  } from './vault-port.js';

export class MemoryVault                      {
  #entries = new Map                    ();

  async get(key        )                             {
    const e = this.#entries.get(key);
    return e ? { key, bytes: e.bytes.slice(), meta: { ...e.meta } } : null;
  }

  async put(key        , bytes            , meta           )                {
    this.#entries.set(key, { key, bytes: bytes.slice(), meta: { ...meta } });
  }

  async delete(key        )                   {
    return this.#entries.delete(key);
  }

  async keys()                    {
    return [...this.#entries.keys()].sort();
  }

  async stats()                      {
    return summarize([...this.#entries.values()].map((e) => ({ bytes: e.bytes.byteLength, meta: e.meta })));
  }
}
