/**
 * Issuer deduplication (DESIGN §7.5): cross-listed tickers (primary + ADR/OTC duplicates)
 * collapse into one canonical row on the primary listing, with a venue pill such as '+3 listings'.
 */

                                   
                                                    
                                
                                                                                            
                                  
 

                              
                                                                 
                
                                                                                   
                           
  

/** One row per issuer, in order of each issuer's first appearance. */
export function dedupeIssuers                  (rows              , { issuerKey, primaryRank }                  )               {
  const groups = new Map             ();
  for (const row of rows) {
    const key = issuerKey(row);
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }

  const out               = [];
  for (const group of groups.values()) {
    let primary = group[0] ;
    for (const row of group) if (primaryRank(row) < primaryRank(primary)) primary = row;
    const listings = group.filter((r) => r !== primary);
    const venuePill = listings.length === 0 ? null : `+${listings.length} ${listings.length === 1 ? 'listing' : 'listings'}`;
    out.push({ ...primary, listings, venuePill });
  }
  return out;
}
