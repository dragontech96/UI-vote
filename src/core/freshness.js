/**
 * Local Vault freshness (DESIGN §2.2). Pure: the caller supplies `nowMs`.
 * Dots name status aliases, never --dir-*, so directional colour stays reserved for data.
 */
import { fmtAge } from './format.js';

                                                                     
                                                                                                

                                 
                
                                                                    
                            
                                                             
                        
                      
                  
                      
 

                            
                        
                
                       
                                                    
                    
 

/**
 * Precedence: offline (no network or never synced) → paused feed is stale (paused wins over a
 * live socket) → live socket or age ≤ 1× interval is fresh → age ≤ 3× is aging → stale.
 */
export function freshness(input                )            {
  const { nowMs, lastSyncMs, barIntervalMs, liveSocket, online, feedPaused } = input;
  const ageMs = lastSyncMs === null ? null : Math.max(0, nowMs - lastSyncMs);

  if (!online || ageMs === null) return { state: 'offline', label: 'Vault · Offline', ageMs, dot: '--text-tertiary' };
  if (feedPaused) return { state: 'stale', label: `Stale · ${fmtAge(ageMs)}`, ageMs, dot: '--status-bad' };
  if (liveSocket) return { state: 'fresh', label: 'Live', ageMs, dot: '--status-ok' };
  if (ageMs <= barIntervalMs) return { state: 'fresh', label: fmtAge(ageMs), ageMs, dot: '--status-ok' };
  if (ageMs <= 3 * barIntervalMs) return { state: 'aging', label: `${fmtAge(ageMs)} ago`, ageMs, dot: '--status-warn' };
  return { state: 'stale', label: `Stale · ${fmtAge(ageMs)}`, ageMs, dot: '--status-bad' };
}
