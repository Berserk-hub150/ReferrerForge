import {compile,decide,createCounter} from "./src/core.js";
const $=id=>document.getElementById(id);
const E=(tag,text="")=>{const el=document.createElement(tag);el.textContent=text;return el;};
const initial=()=>[{id:"welcome",domain:"example.com",action:"redirect",destination:"/special",subdomains:false,path:"/"},{id:"github",domain:"github.com",action:"banner",message:"Welcome, developers!",subdomains:true}];
let rules=initial(),counter=createCounter(),last=null;
function control(parent,label,value,change,options){
 const l=E("label",label),i=E(options?"select":"input");
 if(options)for(const o of options){let opt=E("option",o);opt.value=o;i.append(opt);}
 i.value=value??"";i.addEventListener(options?"change":"input",()=>change(i.value));l.append(i);parent.append(l);return i;
}
function render(){
 $("rules").replaceChildren();
 rules.forEach((r,index)=>{
  const panel=E("div");panel.className="rule";const row=E("div");row.className="row";row.append(E("strong","Rule "+(index+1)));
  for(const [label,delta] of [["↑",-1],["↓",1]]){const b=E("button",label);b.disabled=index+delta<0||index+delta>=rules.length;b.setAttribute("aria-label",delta<0?"Move rule up":"Move rule down");b.onclick=()=>{[rules[index],rules[index+delta]]=[rules[index+delta],rules[index]];render();};row.append(b);}
  const remove=E("button","Remove");remove.onclick=()=>{rules.splice(index,1);render();};row.append(remove);panel.append(row);
  const fields=E("div");fields.className="fields";panel.append(fields);
  control(fields,"Rule ID",r.id,v=>{r.id=v;update();});
  control(fields,"Source",r.source??"domain",v=>{r.source=v;if(v==="unknown")delete r.domain;else r.domain="example.com";render();},["domain","unknown"]);
  if(r.source!=="unknown"){
   control(fields,"Domain",r.domain,v=>{r.domain=v;update();});
   const l=E("label","Include subdomains ");const c=E("input");c.type="checkbox";c.checked=!!r.subdomains;c.onchange=()=>{r.subdomains=c.checked;update();};l.append(c);fields.append(l);
  }
  control(fields,"Exact path (optional)",r.path,v=>{r.path=v||null;update();});
  control(fields,"Action",r.action,v=>{r.action=v;if(["redirect","landing"].includes(v)){r.destination="/special";delete r.message;}else{r.message="Welcome!";delete r.destination;}render();},["redirect","landing","banner","warning","easter-egg"]);
  if(["redirect","landing"].includes(r.action))control(fields,"Destination path",r.destination,v=>{r.destination=v;update();});
  else control(fields,"Plain-text message",r.message,v=>{r.message=v;update();});
  $("rules").append(panel);
 });update();
}
function update(){
 try{
  const config={rules};const compiled=compile(config);
  last=decide(compiled,{referrer:$("referrer").value,url:$("url").value,method:$("method").value});
  $("result").textContent=JSON.stringify(last,null,2);$("decision").textContent=last.action==="none"?"No change":last.action+" → "+(last.destination??last.message);
  const escaped=JSON.stringify(config,null,2).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
  $("snippet").textContent='<link rel="stylesheet" href="/src/notice.css">\n<script type="module">\nimport { init } from "/src/browser.js";\ninit('+escaped+');\n</'+'script>';
  $("status").textContent="Configuration valid.";$("export").disabled=false;$("copy").disabled=false;$("count").disabled=false;
 }catch(e){last=null;$("status").textContent=e.message;$("result").textContent="";$("decision").textContent="Invalid configuration";$("snippet").textContent="";$("export").disabled=true;$("copy").disabled=true;$("count").disabled=true;}
 $("stats").textContent=JSON.stringify(counter.snapshot(),null,2);
}
$("add").onclick=()=>{if(rules.length>=100)return;let n=1;while(rules.some(r=>r.id==="rule-"+n))n++;rules.push({id:"rule-"+n,domain:"example.org",action:"banner",message:"Welcome!"});render();};
$("reset").onclick=()=>{rules=initial();render();};
for(const id of ["referrer","url","method"])$(id).addEventListener("input",update);
$("export").onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({rules},null,2)],{type:"application/json"}));const a=E("a");a.href=url;a.download="referrerforge.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
$("import").onchange=async()=>{try{const f=$("import").files[0];if(!f)return;if(f.size>100000)throw Error("JSON exceeds 100 KB");const config=JSON.parse(await f.text());const compiled=compile(config);rules=compiled.map(r=>({...r,domain:r.domain??undefined}));render();}catch(e){$("status").textContent=e.message;}finally{$("import").value="";}};
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText($("snippet").textContent);$("status").textContent="Snippet copied.";}catch{$("status").textContent="Clipboard unavailable; select and copy the snippet manually.";}};
$("count").onclick=()=>{if(last)counter.record(last);update();};$("clear-count").onclick=()=>{counter.reset();update();};render();
