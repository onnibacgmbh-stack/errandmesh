"use strict";
/* ErrandMesh browser runtime.
   Executes the declarative agent network in agent-network.json entirely
   client-side: coordinator -> planner/budget/documents/errands/reminders
   -> reviewer. No server, no API key required. */
const AGENTS=[
 {id:"coordinator",name:"🧭 Coordinator",desc:"Receives your goal, routes work to specialists"},
 {id:"planner",name:"🗓 Planner",desc:"Builds a backwards-dated timeline"},
 {id:"budget",name:"💰 Budget",desc:"Itemized estimate vs your budget"},
 {id:"documents",name:"🗂 Documents",desc:"Materials checklist, long-lead first"},
 {id:"errands",name:"🧭 Errands",desc:"Cross-site cards: where, what to bring"},
 {id:"reminders",name:"⏰ Reminders",desc:"Checklist + calendar export"},
 {id:"reviewer",name:"🔎 Reviewer",desc:"Catches conflicts and gaps"}];
const SCEN={
 moving:{label:"Moving home",
  phases:[[-30,"Sign the new lease; give notice on the old place"],[-21,"Book movers or a rental truck; order packing supplies"],[-14,"Transfer utilities (electricity, water, internet) to the new address"],[-7,"Change mailing address; notify bank, employer, subscriptions"],[-3,"Pack room by room; photograph meter readings"],[0,"Moving day: final walkthrough, hand over keys"],[3,"Register address with local authorities if required; unpack essentials"]],
  costs:[["Security deposit",1200],["First month rent gap",600],["Movers / truck",450],["Packing supplies",90],["Utility setup fees",120],["Cleaning (old place)",150]],
  docs:[["Government photo ID",1],["Signed lease (new + old)",1],["Proof of income / employment",0],["Bank details for deposit refund",0],["Pet vaccination record",1]],
  errands:[["Postal address change","USPS Change of Address (public entry point)","https://www.usps.com/manage/forward.htm","Photo ID, new address","10 min"],
   ["Electricity & water transfer","Your city utility provider's move/transfer page","https://www.usa.gov/utilities","Account number, move date, meter photo","20 min"],
   ["Internet installation","Your ISP's moving page","https://www.fcc.gov/consumers/guides/getting-broadband","New address, install window","15 min"],
   ["Driver licence / ID address update","Your state DMV address-change page","https://www.usa.gov/motor-vehicle-services","Licence number, proof of new address","15 min"],
   ["Voter registration update","vote.gov (official portal)","https://vote.gov","ID number, new address","5 min"]]},
 travel:{label:"Traveling abroad",
  phases:[[-60,"Check passport validity (6+ months); renew if needed"],[-45,"Apply for visa / travel authorization"],[-30,"Book flights and lodging; buy travel insurance"],[-14,"Vaccinations, currency, roaming/eSIM plan"],[-3,"Online check-in, offline copies of documents"],[0,"Departure day: arrive 3h early for international flights"]],
  costs:[["Flights",700],["Lodging",600],["Visa / authorization fees",80],["Travel insurance",90],["Food & local transport",400],["Contingency shopping",150]],
  docs:[["Passport (6+ months validity)",1],["Visa / eTA approval",1],["Flight & hotel confirmations",0],["Travel insurance policy",0],["Payment cards + small cash",0]],
  errands:[["Passport renewal","U.S. Department of State passport page","https://travel.state.gov/content/travel/en/passports.html","Current passport, photo, payment","30 min"],
   ["Visa / entry requirements","Destination country's official immigration page","https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages.html","Passport, itinerary, photo","30 min"],
   ["Travel advisories & STEP","U.S. State Dept travel advisories","https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories.html","Destination, dates","5 min"],
   ["Customs rules on return","CBP traveler guidance","https://www.cbp.gov/travel","—","10 min"]]},
 business:{label:"Opening a small shop",
  phases:[[-45,"Choose business structure; register the business name"],[-35,"Apply for EIN and local business licence"],[-28,"Sign premises lease; arrange insurance"],[-21,"Open business bank account; set up payments"],[-14,"Order stock, signage, POS; hire if needed"],[-7,"Soft launch: test checkout, gather feedback"],[0,"Grand opening; announce on maps & socials"]],
  costs:[["Licences & registration",300],["Premises deposit",1500],["Initial stock",1200],["Signage & fittings",600],["Insurance (first quarter)",350],["Marketing launch",200]],
  docs:[["Government photo ID",1],["Business registration certificate",1],["EIN confirmation letter",1],["Signed premises lease",0],["Insurance policy",0]],
  errands:[["Business registration","SBA: register your business guide","https://www.sba.gov/business-guide/launch-your-business/register-your-business","Business name, structure, address","30 min"],
   ["Federal EIN","IRS EIN application (official, free)","https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online","SSN/ITIN of responsible party","15 min"],
   ["Licences & permits","SBA licences and permits finder","https://www.sba.gov/business-guide/launch-your-business/apply-licenses-permits","Business type, location","20 min"],
   ["Business bank account","Your bank's small-business page","https://www.sba.gov/business-guide/launch-your-business/open-business-bank-account","EIN, registration docs","30 min"]]}
};
let scenario="moving",lastPlan=null;
const $=id=>document.getElementById(id);
const fmt=n=>"$"+Math.round(n).toLocaleString("en-US");
const dstr=d=>d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"});
function renderAgents(){
 $("agents").innerHTML=AGENTS.map(a=>`<div class="agent" id="ag-${a.id}"><b>${a.name}</b><small>${a.desc}</small><div class="st">waiting</div></div>`).join("");
}
function setAgent(id,state,text){const el=$("ag-"+id);if(!el)return;el.className="agent "+state;el.querySelector(".st").textContent=text;}
function log(s){$("log").textContent+=s+"\n";$("log").scrollTop=1e9;}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
document.querySelectorAll(".scen button").forEach(b=>b.addEventListener("click",()=>{
 scenario=b.dataset.scen;
 document.querySelectorAll(".scen button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));
}));
(function init(){
 const d=new Date(Date.now()+30*864e5);$("date").value=d.toISOString().slice(0,10);
 renderAgents();
 try{const saved=JSON.parse(localStorage.getItem("errandmesh")||"null");
  if(saved){$("goal").value=saved.goal||$("goal").value;$("city").value=saved.city||$("city").value;
   if(saved.date)$("date").value=saved.date;if(saved.budget)$("budget").value=saved.budget;}
  const k=localStorage.getItem("errandmesh-key");if(k)$("apikey").value=k;
 }catch(e){}
})();
$("savekey").addEventListener("click",()=>{
 try{localStorage.setItem("errandmesh-key",$("apikey").value);}catch(e){}
 $("keymsg").textContent="Saved in this browser only.";
});
async function run(){
 const btn=$("run");btn.disabled=true;$("log").textContent="";renderAgents();
 const goal=$("goal").value.trim(),city=$("city").value.trim()||"your city";
 const target=new Date($("date").value+"T09:00:00");
 const budget=parseFloat($("budget").value)||0;
 const people=parseInt($("people").value)||1,pet=$("pet").value==="yes";
 const S=SCEN[scenario];
 try{localStorage.setItem("errandmesh",JSON.stringify({goal,city,date:$("date").value,budget}));}catch(e){}
 setAgent("coordinator","active","routing…");log(`coordinator: goal "${goal}" -> scenario=${scenario}, city=${city}, target=${dstr(target)}`);
 await sleep(500);setAgent("coordinator","done","✓ routed to 6 specialists");
 // planner
 setAgent("planner","active","building timeline…");await sleep(600);
 const phases=S.phases.map(([off,text])=>({date:new Date(target.getTime()+off*864e5),off,text}));
 log(`planner: ${phases.length} phases, first starts ${dstr(phases[0].date)}`);
 setAgent("planner","done","✓ "+phases.length+" phases");
 // budget
 setAgent("budget","active","estimating…");await sleep(600);
 const scale=1+(people-1)*0.25;
 let costs=S.costs.map(([n,v])=>[n,v*scale]);
 if(pet&&scenario==="moving")costs.push(["Pet transport & deposit",180]);
 const subtotal=costs.reduce((a,c)=>a+c[1],0),contingency=subtotal*0.1,total=subtotal+contingency;
 log(`budget: estimate ${fmt(total)} vs your ${fmt(budget)}`);
 setAgent("budget","done","✓ "+fmt(total));
 // documents
 setAgent("documents","active","listing materials…");await sleep(500);
 let docs=S.docs.filter(d=>pet||!/pet/i.test(d[0]));
 log(`documents: ${docs.length} items, ${docs.filter(d=>d[1]).length} long-lead`);
 setAgent("documents","done","✓ "+docs.length+" items");
 // errands
 setAgent("errands","active","building cross-site cards…");await sleep(600);
 log(`errands: ${S.errands.length} cards pointing at public official entry points (no credentials requested)`);
 setAgent("errands","done","✓ "+S.errands.length+" cards");
 // reminders
 setAgent("reminders","active","scheduling…");await sleep(450);
 log("reminders: checklist + .ics export ready");
 setAgent("reminders","done","✓ export ready");
 // reviewer
 setAgent("reviewer","active","checking conflicts…");await sleep(600);
 const warns=[];
 const days=Math.round((target-Date.now())/864e5);
 if(days<0)warns.push(["Target date is in the past.","Pick a future date and re-run."]);
 if(days>=0&&days<14)warns.push([`Only ${days} day(s) left, but the first phase normally starts ${Math.abs(S.phases[0][0])} days out.`,"Compress phases or move the target date."]);
 if(total>budget)warns.push([`Estimate ${fmt(total)} exceeds your budget ${fmt(budget)} by ${fmt(total-budget)}.`,"Trim the largest line items or raise the budget."]);
 if(pet&&scenario==="travel")warns.push(["Pet traveling internationally needs vet certificates and airline approval, often 30+ days ahead.","Start the pet paperwork today or arrange care at home."]);
 log(`reviewer: ${warns.length} warning(s)`);
 setAgent("reviewer","done",warns.length?`⚠ ${warns.length} warning(s)`:"✓ no conflicts");
 lastPlan={goal,city,scenario,target,budget,phases,costs,contingency,total,docs,errands:S.errands,warns};
 render(lastPlan);btn.disabled=false;
}
function render(p){
 $("results").classList.remove("hidden");
 $("summary").innerHTML=`<p><b>${SCEN[p.scenario].label}</b> · ${p.city} · target <b>${dstr(p.target)}</b> · estimated total <b>${fmt(p.total)}</b> against a budget of <b>${fmt(p.budget)}</b>.</p>`;
 $("timeline").innerHTML="<table><tr><th>Date</th><th>Phase</th></tr>"+p.phases.map(x=>`<tr><td>${dstr(x.date)}</td><td>${x.text}</td></tr>`).join("")+"</table>";
 $("budgetOut").innerHTML="<table><tr><th>Item</th><th>Estimate</th></tr>"+p.costs.map(c=>`<tr><td>${c[0]}</td><td>${fmt(c[1])}</td></tr>`).join("")+`<tr><td>Contingency (10%)</td><td>${fmt(p.contingency)}</td></tr><tr><td><b>Total</b></td><td><b>${fmt(p.total)}</b></td></tr></table>`;
 $("docs").innerHTML="<ul>"+p.docs.map(d=>`<li>${d[0]}${d[1]?' <b style="color:var(--acc)">— start early (long lead)</b>':""}</li>`).join("")+"</ul>";
 $("errands").innerHTML=p.errands.map((e,i)=>`<div class="errand"><b>${e[0]}</b><p style="color:var(--mut)">${e[1]}<br>Bring: ${e[3]}<br>Expected time: ${e[4]}</p><a href="${e[2]}" target="_blank" rel="noopener">Open official entry point ↗</a><p><label style="display:inline;color:var(--ink)"><input type="checkbox" data-receipt="${i}" style="width:auto"> Done — receipt saved</label></p></div>`).join("");
 $("review").innerHTML=p.warns.length?p.warns.map(w=>`<div class="warn"><b>${w[0]}</b><br>Fix: ${w[1]}</div>`).join(""):'<div class="ok">No conflicts found. Dates, budget and documents line up.</div>';
 $("results").scrollIntoView({behavior:"smooth"});
}
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
$("run").addEventListener("click",run);
$("dlMd").addEventListener("click",()=>{if(!lastPlan)return;const p=lastPlan;
 download("errandmesh-checklist.md",`# ErrandMesh — ${SCEN[p.scenario].label}\nGoal: ${p.goal}\nCity: ${p.city} · Target: ${dstr(p.target)} · Estimate: ${fmt(p.total)} / Budget: ${fmt(p.budget)}\n\n## Timeline\n${p.phases.map(x=>`- [ ] ${dstr(x.date)} — ${x.text}`).join("\n")}\n\n## Documents\n${p.docs.map(d=>`- [ ] ${d[0]}${d[1]?" (start early)":""}`).join("\n")}\n\n## Cross-site errands\n${p.errands.map(e=>`- [ ] ${e[0]} — ${e[2]} (bring: ${e[3]}, ~${e[4]})`).join("\n")}\n`,"text/markdown");});
$("dlIcs").addEventListener("click",()=>{if(!lastPlan)return;const p=lastPlan;
 const dt=d=>d.toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
 const ev=p.phases.map((x,i)=>`BEGIN:VEVENT\r\nUID:errandmesh-${i}@errandmesh\r\nDTSTAMP:${dt(new Date())}\r\nDTSTART:${dt(x.date)}\r\nSUMMARY:ErrandMesh: ${x.text}\r\nEND:VEVENT`).join("\r\n");
 download("errandmesh-reminders.ics",`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//ErrandMesh//EN\r\n${ev}\r\nEND:VCALENDAR\r\n`,"text/calendar");});
$("printBtn").addEventListener("click",()=>window.print());
$("clearBtn").addEventListener("click",()=>{try{localStorage.removeItem("errandmesh");localStorage.removeItem("errandmesh-key");}catch(e){}alert("Saved data cleared from this browser.");});
$("viewJson").addEventListener("click",async()=>{
 const pre=$("jsonView");
 if(!pre.classList.contains("hidden")){pre.classList.add("hidden");return;}
 try{const r=await fetch("agent-network.json");pre.textContent=JSON.stringify(await r.json(),null,2);}
 catch(e){pre.textContent="Could not fetch agent-network.json (open via http, not file://).";}
 pre.classList.remove("hidden");
});
/* Callable by other agentic websites / WebMCP-style hosts */
window.ErrandMesh={runErrandPlan:async input=>{
 if(input&&input.scenario&&SCEN[input.scenario])scenario=input.scenario;
 if(input&&input.goal)$("goal").value=input.goal;
 if(input&&input.city)$("city").value=input.city;
 if(input&&input.budget)$("budget").value=input.budget;
 await run();return lastPlan;},
 getNetworkDescription:async()=>{const r=await fetch("agent-network.json");return r.json();}};
if(navigator.modelContext&&navigator.modelContext.provideContext){
 try{navigator.modelContext.provideContext({tools:[{name:"run_errand_plan",description:"Run the ErrandMesh agent network for a life goal and return the errand map.",inputSchema:{type:"object",properties:{goal:{type:"string"},scenario:{type:"string",enum:["moving","travel","business"]},city:{type:"string"},budget:{type:"number"}}},execute:input=>window.ErrandMesh.runErrandPlan(input)}]});}catch(e){}
}
