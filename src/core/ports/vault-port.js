/**
 * VaultPort: the Local Vault (DESIGN §2) that caches synced Parquet/Arrow/JSON chunks.
 * MemoryVault ships now; dom/idb-vault.ts is the IndexedDB adapter; OPFS comes later.
 * stats() feeds the freshness provenance popover.
 */
                                                 

                            
                                                                
               
                                                 
                    
                                                                             
                     
 

                             
              
                    
                  
 

                             
                  
               
                                                              
                
                                                          
                             
                                                         
                            
 

                            
                                                 
                                                                        
                                          
                              
                                 
 

/** Folds entry metadata into VaultStats; shared by every adapter. */
export function summarize(entries                                              )             {
  const s             = { entries: 0, rows: 0, bytes: 0, lastSyncUtc: null, sourceHash: null };
  for (const e of entries) {
    s.entries++;
    s.rows += e.meta.rows;
    s.bytes += e.bytes;
    if (s.lastSyncUtc === null || e.meta.syncedUtc > s.lastSyncUtc) {
      s.lastSyncUtc = e.meta.syncedUtc;
      s.sourceHash = e.meta.sourceHash;
    }
  }
  return s;
}
