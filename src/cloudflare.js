import {compile,decide} from "./core.js";

export function createHandler(config,{onMatch}={}) {
  const rules=compile(config);
  return async function handle(request,upstream=fetch) {
    // Only document navigation, never assets or API mutations.
    const dest=request.headers.get("Sec-Fetch-Dest");
    const mode=request.headers.get("Sec-Fetch-Mode");
    const acceptsHTML=(request.headers.get("Accept")??"").includes("text/html");
    if ((dest && dest!=="document") || (mode && mode!=="navigate") || (!dest && !acceptsHTML) || !["GET","HEAD"].includes(request.method)) return upstream(request);
    const decision=decide(rules,{referrer:request.headers.get("Referer")??"",url:request.url,method:request.method});
    if(decision.action==="none") return upstream(request);
    if(onMatch) { try { await onMatch({ruleId:decision.ruleId,action:decision.action}); } catch {} }
    if(decision.action==="redirect" || decision.action==="landing") return new Response(null,{status:302,headers:{Location:decision.destination,"Cache-Control":"private, no-store",Vary:"Referer, Sec-Fetch-Dest, Sec-Fetch-Mode, Accept"}});
    // Notices are rendered by the browser SDK, not injected into arbitrary HTML.
    return upstream(request);
  };
}
