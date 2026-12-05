import {compile,decide} from "./core.js";

function renderNotice(result,doc) {
  const box=doc.createElement("aside");
  box.className="rf-notice rf-"+result.action;
  box.setAttribute("role",result.action==="warning"?"alert":"status");
  const message=doc.createElement("span");message.textContent=result.message;box.append(message);
  if(result.action==="easter-egg"){
    const play=doc.createElement("button");play.type="button";play.textContent="Reveal surprise";
    play.addEventListener("click",()=>{const stars=doc.createElement("span");stars.textContent=" ✦ ★ ✧ ★ ✦ ";stars.setAttribute("aria-label","Stars");box.append(stars);play.remove();});
    box.append(play);
  }
  const close=doc.createElement("button");close.type="button";close.textContent="Dismiss";close.addEventListener("click",()=>box.remove());box.append(close);
  doc.body.prepend(box);
}
export function init(config,{onMatch,simulate=false,window:win=globalThis.window}={}) {
  if(!win?.document) throw new Error("Browser required");
  const rules=compile(config);
  const result=decide(rules,{referrer:win.document.referrer,url:win.location.href});
  if(simulate || result.action==="none") return result;
  // Only rule/action metadata goes to an explicitly supplied callback.
  if(onMatch) { try { onMatch({ruleId:result.ruleId,action:result.action}); } catch {} }
  if(result.action==="redirect" || result.action==="landing") {
    // Replace instead of adding a history entry; no persistent tracking.
    win.location.replace(result.destination);
  } else {
    const render=()=>renderNotice(result,win.document);
    if(win.document.body) render();else win.document.addEventListener("DOMContentLoaded",render,{once:true});
  }
  return result;
}
export {createCounter} from "./core.js";
