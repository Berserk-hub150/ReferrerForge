// Framework-independent, deterministic rule engine. No network or storage.
const ACTIONS = new Set(["redirect","landing","banner","warning","easter-egg"]);
const ID = /^[a-zA-Z0-9_-]{1,64}$/;

function httpURL(value) {
  try {
    const u = new URL(value);
    return ["http:","https:"].includes(u.protocol) && !u.username && !u.password ? u : null;
  } catch { return null; }
}

export function normalizeDomain(value) {
  if (typeof value !== "string") throw new TypeError("Domain must be text");
  const raw = value.trim().replace(/\.$/,"");
  if (!raw || /[\/\\:@?#\s%]/u.test(raw)) throw new TypeError("Enter a hostname, not a URL");
  const url = httpURL("https://" + raw);
  if (!url || !url.hostname.split(".").every(x => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(x))) throw new TypeError("Invalid hostname");
  return url.hostname.toLowerCase();
}

export function classifyReferrer(referrer,currentURL) {
  const page = httpURL(currentURL);
  if (!page) throw new TypeError("Current URL must use HTTP(S)");
  const source = httpURL(referrer);
  if (!source) return {kind:"unknown",hostname:null};
  // Same-origin navigation should not trigger another redirect or banner.
  if (source.origin === page.origin) return {kind:"internal",hostname:null};
  return {kind:"external",hostname:source.hostname.toLowerCase().replace(/\.$/,"")};
}

export function safeDestination(value,currentURL) {
  if (typeof value !== "string" || !/^\/(?![\/\\])/.test(value) || /[\\\u0000-\u0020\u007f]/u.test(value)) throw new TypeError("Destination must be a same-site absolute path");
  if (/%(?:0[0-9a-f]|1[0-9a-f]|7f|5c|2f)/i.test(value)) throw new TypeError("Ambiguous encoded destination");
  const current = httpURL(currentURL);
  if (!current) throw new TypeError("Invalid current URL");
  const url = new URL(value,current.origin);
  if (url.origin !== current.origin || url.username || url.password) throw new TypeError("Cross-origin redirects are forbidden");
  return url;
}

export function compile(config={}) {
  if (!Array.isArray(config.rules) || config.rules.length>100) throw new TypeError("rules must be an array of at most 100 entries");
  const ids = new Set();
  const rules = config.rules.map((r,i)=>{
    if (!r || typeof r !== "object" || !ACTIONS.has(r.action)) throw new TypeError("Invalid action in rule "+(i+1));
    const id=r.id ?? "rule-"+(i+1);
    if (!ID.test(id) || ids.has(id)) throw new TypeError("Invalid or duplicate rule ID");
    ids.add(id);
    const unknown=r.source==="unknown";
    if (r.source!==undefined && !unknown && r.source!=="domain") throw new TypeError("Invalid source type");
    if (unknown && r.domain) throw new TypeError("Unknown source cannot specify a domain");
    const domain=unknown?null:normalizeDomain(r.domain);
    const path=r.path ?? null;
    if(path!==null && (typeof path!=="string" || !path.startsWith("/") || /[?#\\\s]/u.test(path))) throw new TypeError("path must be an exact pathname");
    const rule={id,source:unknown?"unknown":"domain",domain,subdomains:r.subdomains===true,path,action:r.action};
    if (r.action==="redirect" || r.action==="landing") {
      safeDestination(r.destination,"https://validation.example/");
      rule.destination=r.destination;
    } else {
      if(typeof r.message!=="string" || !r.message.trim() || r.message.length>1000) throw new TypeError("Message must contain 1–1000 characters");
      rule.message=r.message;
    }
    return Object.freeze(rule);
  });
  return Object.freeze(rules);
}

export function decide(rules,{referrer="",url,method="GET"}={}) {
  const page=httpURL(url);
  if(!page) throw new TypeError("Invalid current URL");
  const source=classifyReferrer(referrer,url);
  if (!["GET","HEAD"].includes(method.toUpperCase()) || source.kind==="internal") return {action:"none",reason:"not-external-navigation",source};
  for (const r of rules) {
    if(r.path!==null && r.path!==page.pathname) continue;
    const matches=r.source==="unknown"?source.kind==="unknown":source.kind==="external" && (source.hostname===r.domain || (r.subdomains && source.hostname.endsWith("."+r.domain)));
    if(!matches) continue;
    if(r.action==="redirect" || r.action==="landing") {
      const target=safeDestination(r.destination,url);
      if (target.pathname===page.pathname && target.search===page.search) return {action:"none",reason:"same-destination",source,ruleId:r.id};
      return {action:r.action,ruleId:r.id,destination:target.href,source};
    }
    return {action:r.action,ruleId:r.id,message:r.message,source};
  }
  return {action:"none",reason:"no-match",source};
}

// Counts only matched rule IDs, in memory. No IP, URLs, identifiers or storage.
export function createCounter() {
  const counts=new Map();
  return Object.freeze({
    record(decision){if(decision?.action!=="none" && ID.test(decision?.ruleId ?? "")) counts.set(decision.ruleId,(counts.get(decision.ruleId)??0)+1);},
    snapshot(){return Object.fromEntries(counts);},
    reset(){counts.clear();}
  });
}
