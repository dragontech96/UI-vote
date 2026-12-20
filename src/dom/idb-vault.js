/**
 * IndexedDB VaultPort (the Local Vault). One object store keyed by chunk key holding
 * {key, bytes, meta}. NOT VERIFIED in node: there is no IndexedDB there, so it is covered only by
 * modules-load. Pass it to selectPorts as `idb: () => new IdbVault()`.
 */
import { NotAvailableError } from '../core/ports/select.js';
import { summarize,                                                                  } from '../core/ports/vault-port.js';

const STORE = 'chunks';

function done   (req               )             {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export class IdbVault                      {
  #db                      ;

  /** Throws NotAvailableError when the page has no IndexedDB (private mode, some embeds). */
  constructor(name = 'tc-vault') {
    const idb = (globalThis                              ).indexedDB;
    if (!idb) throw new NotAvailableError('idb', 'indexedDB is missing in this context');
    const open = idb.open(name, 1);
    open.onupgradeneeded = () => {
      if (!open.result.objectStoreNames.contains(STORE)) open.result.createObjectStore(STORE, { keyPath: 'key' });
    };
    this.#db = done(open);
  }

  async #store(mode                    )                          {
    return (await this.#db).transaction(STORE, mode).objectStore(STORE);
  }

  async get(key        )                             {
    const e = (await done((await this.#store('readonly')).get(key)))                          ;
    return e ? { key: e.key, bytes: new Uint8Array(e.bytes), meta: { ...e.meta } } : null;
  }

  async put(key        , bytes            , meta           )                {
    await done((await this.#store('readwrite')).put({ key, bytes: bytes.slice(), meta: { ...meta } }));
  }

  async delete(key        )                   {
    // Separate transactions: an IDB transaction may auto-commit across an await.
    const had = (await done((await this.#store('readonly')).count(key))) > 0;
    if (had) await done((await this.#store('readwrite')).delete(key));
    return had;
  }

  async keys()                    {
    return ((await done((await this.#store('readonly')).getAllKeys()))            ).sort();
  }

  async stats()                      {
    const all = (await done((await this.#store('readonly')).getAll()))                ;
    return summarize(all.map((e) => ({ bytes: e.bytes.byteLength, meta: e.meta })));
  }
}
