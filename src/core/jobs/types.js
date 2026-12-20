/**
 * Job vocabulary shared by the pool (main thread), the runner (worker) and the progress pill.
 * JobEvent is the pill's input shape from progress-pill.ts, re-exported so callers import one place.
 */
                                                    

                           

/** What a caller hands the pool. `kind` names a registry entry ('indicator.sma', 'table.query'). */
                                       
               
           
                                                                                  
                 
                                                                                
                            
 

                                         
            
                                                                          
                     
                                                                                         
                 
 

/** Context a job function receives inside the worker. */
                             
                                                                   
                                   
                                                                                    
                       
                                                                                        
                                   
                                                                                          
                                
 

// `any` input keeps the registry assignable from typed job functions; each entry still checks its own input.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
                                                                                        

                                                          

export class JobCancelled extends Error {
           id       ;

  constructor(id       ) {
    super(`job ${id} cancelled`);
    this.name = 'JobCancelled';
    this.id = id;
  }
}

export class JobFailed extends Error {
           id       ;

  constructor(id       , message        ) {
    super(message);
    this.name = 'JobFailed';
    this.id = id;
  }
}

/** Injected time source: performance.now plus a host timer in the browser, FakeClock in tests. */
                        
                
                                                              
                                                
 
