/**
 * Local-only enforcement (DESIGN §9.2): sorting, filtering, indicators and journal analytics must
 * cause zero network requests. dom/network-guard.ts wraps fetch, XHR, WebSocket, EventSource and
 * sendBeacon on a scope and calls check() before each; this ledger decides and records.
 *
 * Zones are dynamic, not async-context aware: while an async zone body is pending, any request
 * from anywhere counts against the zone. That over-reports, which is the safe direction for an audit.
 */

                                                                              

                             
              
              
                                                                 
                      
                                                          
                   
 

                                
                                                                                         
                          
                                   
 

export class LocalOnlyViolation extends Error {
           attempt            ;

  constructor(attempt            ) {
    super(`network ${attempt.api} to ${attempt.url} inside local-only zone "${attempt.zone}"`);
    this.name = 'LocalOnlyViolation';
    this.attempt = attempt;
  }
}

export class NetworkLedger {
           mode                   ;
  #allow                          ;
  #zones           = [];
  #log               = [];

  constructor({ mode, allow = () => false }               ) {
    this.mode = mode;
    this.#allow = allow;
  }

  /** Innermost active zone. */
  get zone()                {
    return this.#zones.at(-1) ?? null;
  }

  /** Runs fn inside a local-only zone. An async fn keeps the zone open until it settles. */
  withLocalZone   (zone        , fn         )    {
    this.#zones.push(zone);
    let exit = () => {
      const i = this.#zones.lastIndexOf(zone);
      if (i >= 0) this.#zones.splice(i, 1);
      exit = () => {};
    };
    try {
      const out = fn();
      if (out instanceof Promise) return out.finally(() => exit())     ;
      exit();
      return out;
    } catch (err) {
      exit();
      throw err;
    }
  }

  /** Records an attempt; throws LocalOnlyViolation when denied. */
  check(url        , api        )       {
    const zone = this.zone;
    const attempt             = { url, api, zone, allowed: zone === null || this.#allow(url) };
    this.#log.push(attempt);
    if (!attempt.allowed && this.mode === 'deny') throw new LocalOnlyViolation(attempt);
  }

  attempts()                        {
    return [...this.#log];
  }

  /** Attempts made inside a zone and not exempted: the audit requires this to be empty. */
  violations()                        {
    return this.#log.filter((a) => !a.allowed);
  }

  clear()       {
    this.#log = [];
  }
}
