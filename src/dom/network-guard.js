/**
 * Wraps every network API on a scope (window, or a worker's self) so each request first passes
 * NetworkLedger.check(url, api). Inside ledger.withLocalZone(...) a request is a violation:
 * deny mode throws LocalOnlyViolation before anything leaves the page; record mode logs it.
 * The in-page audit reads ledger.violations(), which must stay empty.
 *
 *   const ledger = new NetworkLedger({ mode: 'deny' });
 *   installNetworkGuard(window, ledger);
 *   ledger.withLocalZone('screener', () => pool.submit(...).result);
 */
                                                                       

                                             

/** The subset of a global scope the guard touches; every member is optional. */
                             
                                                                              
                                                                       
                   
                     
                                                                                      
 

const installed = new WeakMap                    ();

function urlOf(input         )         {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  if (input && typeof input === 'object' && 'url' in input) return String((input                    ).url);
  return String(input);
}

/** Subclass that checks the ledger before the real constructor opens a connection. */
function guardCtor(Base      , api        , ledger               )       {
  const Guarded = class extends (Base                                      ) {
    constructor(...args           ) {
      ledger.check(urlOf(args[0]), api);
      super(...args);
    }
  };
  Object.defineProperty(Guarded, 'name', { value: Base.name });
  return Guarded                   ;
}

/** Installs the guard; returns uninstall. Installing twice on one scope keeps the first guard. */
export function installNetworkGuard(scope            , ledger               )             {
  if (installed.has(scope)) return () => {};
  const restore                    = [];

  const fetchFn = scope.fetch;
  if (typeof fetchFn === 'function') {
    scope.fetch = function guardedFetch(input                   , init              )                    {
      try {
        ledger.check(urlOf(input), 'fetch');
      } catch (err) {
        return Promise.reject(err);
      }
      return fetchFn.call(scope, input, init);
    };
    restore.push(() => void (scope.fetch = fetchFn));
  }

  const xhrProto = scope.XMLHttpRequest?.prototype;
  if (xhrProto && typeof xhrProto.open === 'function') {
    const open = xhrProto.open;
    xhrProto.open = function guardedOpen(               ...args           ) {
      ledger.check(urlOf(args[1]), 'xhr');
      return (open                             ).apply(this, args);
    };
    restore.push(() => void (xhrProto.open = open));
  }

  for (const [key, api] of [['WebSocket', 'websocket'], ['EventSource', 'eventsource']]         ) {
    const Base = scope[key];
    if (typeof Base !== 'function') continue;
    scope[key] = guardCtor(Base, api, ledger);
    restore.push(() => void (scope[key] = Base));
  }

  const nav = scope.navigator;
  const beacon = nav?.sendBeacon;
  if (nav && typeof beacon === 'function') {
    nav.sendBeacon = function guardedBeacon(url              , data                  )          {
      ledger.check(urlOf(url), 'beacon');
      return beacon.call(nav, url, data);
    };
    restore.push(() => void (nav.sendBeacon = beacon));
  }

  const uninstall = () => {
    if (installed.get(scope) !== uninstall) return;
    installed.delete(scope);
    for (const undo of restore.reverse()) undo();
  };
  installed.set(scope, uninstall);
  return uninstall;
}
