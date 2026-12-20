/**
 * Link groups (DESIGN §7.2): panes join one coloured group A–D (or none) and publish/subscribe
 * on five channels. Delivery: the source must be in a non-null group and not muted on the
 * channel; receivers are every other pane in the same group that subscribed on the channel and
 * is not muted on it. Subscribers never re-publish what they receive.
 *
 * Crosshair is coalesced: publish stores the latest value and dom/raf.ts calls flush() once per
 * animation frame, so a pointermove storm costs one fan-out per frame.
 */
                                                     
                                                

                               
                 
                      
                                                                               
                                                        
                                         
                                     
                                                                                    
                                                             
 

                                             
                                                                                                   

export const LINK_CHANNELS                         = Object.freeze(['symbol', 'interval', 'crosshair', 'time', 'style']);

               
               
                       
                                             
 

export class LinkBus {
  #groups = new Map                                  ();
  #mutes = new Set        ();
  #subs = new Set     ();
  #pendingCrosshair                                                              = null;

  /** Puts `pane` in `group` (null = unlinked), replacing any previous group. */
  join(pane        , group           )       {
    if (group === null) this.#groups.delete(pane);
    else this.#groups.set(pane, group);
  }

  /** Unlinks `pane` and drops its mutes and subscriptions. */
  leave(pane        )       {
    this.join(pane, null);
    for (const key of [...this.#mutes]) if (key.startsWith(`${pane}\u0000`)) this.#mutes.delete(key);
    for (const s of [...this.#subs]) if (s.pane === pane) this.#subs.delete(s);
  }

  groupOf(pane        )            {
    return this.#groups.get(pane) ?? null;
  }

  /** Pane ids in `group`, sorted. */
  members(group                          )           {
    return [...this.#groups].filter(([, g]) => g === group).map(([p]) => p).sort();
  }

  mute(pane        , channel             , on         )       {
    const key = `${pane}\u0000${channel}`;
    if (on) this.#mutes.add(key);
    else this.#mutes.delete(key);
  }

  muted(pane        , channel             )          {
    return this.#mutes.has(`${pane}\u0000${channel}`);
  }

  /** Returns the unsubscribe function. */
  subscribe                       (pane        , channel   , cb                 )             {
    const sub      = { pane, channel, cb: cb              };
    this.#subs.add(sub);
    return () => void this.#subs.delete(sub);
  }

  /** Delivers now and returns the receiver count; crosshair is queued for flush() and returns 0. */
  publish                       (channel   , payload                 , from        )         {
    if (channel === 'crosshair') {
      this.#pendingCrosshair = { payload: payload                             , from };
      return 0;
    }
    return this.#deliver(channel, payload, from);
  }

  /** Delivers the latest queued crosshair, if any. Returns whether anything was queued. */
  flush()          {
    const pending = this.#pendingCrosshair;
    if (!pending) return false;
    this.#pendingCrosshair = null;
    this.#deliver('crosshair', pending.payload, pending.from);
    return true;
  }

  #deliver                       (channel   , payload                 , from        )         {
    const group = this.groupOf(from);
    if (group === null || this.muted(from, channel)) return 0;
    let n = 0;
    for (const s of [...this.#subs]) {
      if (s.channel !== channel || s.pane === from || this.groupOf(s.pane) !== group || this.muted(s.pane, channel)) continue;
      (s.cb                   )(payload, from);
      n++;
    }
    return n;
  }
}
