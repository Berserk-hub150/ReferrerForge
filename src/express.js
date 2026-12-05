import {compile,decide} from "./core.js";

// publicOrigin is trusted deployment configuration, never the incoming Host header.
export function middleware(config,{publicOrigin,onMatch}={}) {
  const origin=new URL(publicOrigin);
  if(!["https:","http:"].includes(origin.protocol) || origin.username || origin.password || origin.pathname!=="/" || origin.search || origin.hash) throw new TypeError("Set a trusted publicOrigin");
  const rules=compile(config);
  return function referrerForge(req,res,next) {
    try {
      if(!["GET","HEAD"].includes(req.method)) return next();
      const dest=req.get("Sec-Fetch-Dest"),mode=req.get("Sec-Fetch-Mode");
      if((dest && dest!=="document") || (mode && mode!=="navigate") || (!dest && !(req.get("Accept")??"").includes("text/html"))) return next();
      const url=new URL(req.originalUrl,origin);
      if(url.origin!==origin.origin) return next();
      const decision=decide(rules,{referrer:req.get("Referer")??"",url:url.href,method:req.method});
      if(decision.action==="none") return next();
      res.set("Cache-Control","private, no-store");
      res.vary("Referer");res.vary("Sec-Fetch-Dest");res.vary("Sec-Fetch-Mode");res.vary("Accept");
      if(onMatch){try{onMatch({ruleId:decision.ruleId,action:decision.action});}catch{}}
      if(decision.action==="redirect" || decision.action==="landing") return res.redirect(302,decision.destination);
      // The application template must escape these values as plain text.
      res.locals.referrerForge={action:decision.action,message:decision.message,ruleId:decision.ruleId};
      return next();
    }catch(error){return next(error);}
  };
}
