const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let domains=[],collections=[],subcategories=[],styleReferences=[],prompts=[],labs={materials:[],effects:[],styles:[],photography:[{title:"Architectural Photography",description:"Perspective control, structural rhythm and material detail."},{title:"Macro Material Study",description:"Close-range texture, raking light and surface precision."},{title:"Editorial Portraiture",description:"Character, controlled light and considered framing."},{title:"Automotive Studio",description:"Sculpted reflections, silhouette and surface transition."},{title:"Cinematic Still",description:"Narrative framing, atmosphere and tonal control."},{title:"Product Photography",description:"Material truth, shape definition and controlled highlights."}],"3d":[{title:"Hard-Surface Modelling",description:"Precise manufactured geometry, bevels and panel breaks."},{title:"Procedural Environment",description:"Rule-based scenes, modular assets and repeatable layouts."},{title:"PBR Material Study",description:"Physically based surface response and texture maps."},{title:"Architectural Visualisation",description:"Scale, light, materials and spatial composition."},{title:"Abstract Sculpture",description:"Parametric forms and expressive geometric construction."},{title:"Lighting Rig",description:"Key, fill, rim and environment control."}]};
let workflows=[],saved=[],custom=[],tagFilter="all",activePrompt=null;
const fields=[
 {id:"subject",label:"SUBJECT / OUTPUT",value:"A cinematic editorial visual featuring a lone traveller in a vast transit hall"},
 {id:"visual",label:"VISUAL DIRECTION",value:"Industrial minimalism, restrained geometry and tactile realism"},
 {id:"reference",label:"STYLE REFERENCE",value:"Original visual language"},
 {id:"styleDna",label:"STYLE DNA / VISUAL GRAMMAR",value:"Use a coherent silhouette language, controlled colour relationships and material-specific rendering."},
 {id:"materials",label:"MATERIALS / SURFACES",value:"Raw concrete, darkened steel and smoked glass"},
 {id:"lighting",label:"LIGHTING / ATMOSPHERE",value:"Motivated directional light with controlled highlight roll-off"},
 {id:"composition",label:"COMPOSITION / CAMERA",value:"Low camera position, clear focal hierarchy and generous negative space"},
 {id:"delivery",label:"TECHNICAL DELIVERY",value:"High detail, 16:9, clean edges and no unintended text"}
]
const storage={get(k,f){try{return JSON.parse(localStorage.getItem("noema-"+k))??f}catch{return f}},set(k,v){localStorage.setItem("noema-"+k,JSON.stringify(v))}};
saved=storage.get("saved",[]);custom=storage.get("custom",[]);
function notify(s){const t=$("#toast");t.textContent=s;t.classList.add("show");clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove("show"),2100)}
function safe(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function all(){return [...prompts,...custom]}
function view(id){$$(".screen").forEach(s=>s.classList.toggle("active",s.id===id));$$("nav button").forEach(b=>b.classList.toggle("active",b.dataset.view===id));$("#crumb").textContent=id.toUpperCase();history.replaceState(null,"","#"+id)}
function promptCard(p){return `<article class="card"><div class="art">NOEMA / ${safe(p.id.toUpperCase())}</div><div class="card-body"><small>${safe(p.domain)}</small><h3>${safe(p.title)}</h3><p>${safe(p.desc)}</p><div>${(p.tags||[]).slice(0,3).map(t=>`<span class="tag">${safe(t)}</span>`).join("")}</div></div><div class="card-actions"><button data-open="${safe(p.id)}">OPEN ↗</button><button data-save="${safe(p.id)}">${saved.includes(p.id)?"SAVED ✓":"♡ SAVE"}</button><button data-copy="${safe(p.id)}">COPY</button></div></article>`}
function bindCards(root){root.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openDetail(b.dataset.open));root.querySelectorAll("[data-save]").forEach(b=>b.onclick=()=>savePrompt(b.dataset.save));root.querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>copyPrompt(b.dataset.copy))}
function renderDomains(){$("#domains").innerHTML=domains.map(d=>{const count=prompts.filter(p=>p.domain===d.name).length;return `<article class="domain" data-domain="${safe(d.name)}"><span>${String(d.order).padStart(2,"0")} / DOMAIN · ${count} PROMPTS</span><b>${safe(d.name)}</b><p>${safe(d.description)}</p></article>`}).join("");$$("[data-domain]").forEach(c=>c.onclick=()=>{view("library");$("#domain").value=c.dataset.domain;filters()})}
function renderCollections(){const html=collections.map(c=>`<article class="collection" data-collection="${safe(c.id)}"><span>${safe(c.code||"COLLECTION")}</span><b>${safe(c.title)}</b><p>${safe(c.description)}</p></article>`).join("");$("#collections-home").innerHTML=html;$("#collection-list").innerHTML=html;document.querySelectorAll("[data-collection]").forEach(card=>card.onclick=()=>{view("library");$("#collection").value=card.dataset.collection;filters()})}
function renderLab(){const groups=[["MATERIALS",labs.materials],["EFFECTS",labs.effects],["STYLES",labs.styles],["PHOTOGRAPHY",labs.photography],["3D / CG",labs["3d"]]];let index=0;$("#lab-list").innerHTML=groups.flatMap(([group,items])=>items.map(item=>({group,item,index:++index}))).map(({group,item,index})=>`<article class="lab"><span>${safe(group)} / INDEX ${String(index).padStart(2,"0")}</span><b>${safe(item.title)}</b><p>${safe(item.description)}</p></article>`).join("")}
function renderWorkflows(){$("#workflow-list").innerHTML=workflows.map((workflow,index)=>`<article class="lab"><span>WORKFLOW / ${safe(workflow.code||String(index+1).padStart(2,"0"))}</span><b>${safe(workflow.title)}</b><p>${workflow.steps.map(step=>safe(step)).join(" → ")}</p></article>`).join("")}
function recent(){$("#recent").innerHTML=all().slice(0,4).map(promptCard).join("");bindCards($("#recent"))}
const PAGE_SIZE=36;let currentPage=1;function filters(resetPage=true){if(resetPage)currentPage=1;const d=$("#domain").value||"all",c=$("#collection").value||"all",s=$("#filter").value.toLowerCase();let list=all().filter(p=>(d==="all"||p.domain===d)&&(c==="all"||(p.collectionIds||[]).includes(c))&&(tagFilter==="all"||(p.tags||[]).includes(tagFilter))&&((p.title+" "+p.desc+" "+(p.tags||[]).join(" ")).toLowerCase().includes(s)));if($("#sort").value==="az")list.sort((a,b)=>a.title.localeCompare(b.title));const totalPages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));currentPage=Math.min(currentPage,totalPages);const start=(currentPage-1)*PAGE_SIZE;$("#cards").innerHTML=list.slice(start,start+PAGE_SIZE).map(promptCard).join("");$("#count").textContent=list.length.toLocaleString()+" MATCHING RECORDS";$("#pagination").innerHTML=totalPages>1?`<button class="outline" data-page="previous" ${currentPage===1?"disabled":""}>← PREVIOUS</button><span class="page-status">PAGE ${currentPage} / ${totalPages}</span><button class="outline" data-page="next" ${currentPage===totalPages?"disabled":""}>NEXT →</button>`:"";bindCards($("#cards"))}
function initLibrary(){const select=$("#domain");select.innerHTML='<option value="all">ALL DOMAINS</option>'+domains.map(d=>{const count=prompts.filter(p=>p.domain===d.name).length;return `<option value="${safe(d.name)}">${safe(d.name)} — ${count} PROMPTS</option>`}).join("");const collectionSelect=$("#collection");collectionSelect.innerHTML='<option value="all">ALL COLLECTIONS</option>'+collections.map(c=>`<option value="${safe(c.id)}">${safe(c.title)}</option>`).join("");$("#tags").innerHTML=["all",...new Set(all().flatMap(p=>p.tags||[]))].map(t=>`<button class="tag ${tagFilter===t?"active":""}" data-tag="${safe(t)}">${t==="all"?"ALL TAGS":safe(t.toUpperCase())}</button>`).join("");$("#tags").querySelectorAll("button").forEach(b=>b.onclick=()=>{tagFilter=b.dataset.tag;initLibrary();filters()})}
function openDetail(id){const p=all().find(x=>x.id===id);if(!p)return;activePrompt=p;$("#detail-domain").textContent=p.domain+" / PROMPT RECORD";$("#detail-title").textContent=p.title;$("#detail-desc").textContent=p.desc;$("#detail-prompt").textContent=p.prompt;$("#modal").classList.add("open");$("#detail-save").textContent=saved.includes(id)?"SAVED ✓":"SAVE"}
function closeDetail(){$("#modal").classList.remove("open")}
function savePrompt(id){saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];storage.set("saved",saved);renderSaved();filters();recent();if(activePrompt?.id===id)$("#detail-save").textContent=saved.includes(id)?"SAVED ✓":"SAVE";notify(saved.includes(id)?"SAVED TO YOUR INDEX":"REMOVED FROM SAVED")}
function renderSaved(){const arr=all().filter(p=>saved.includes(p.id));$("#saved-list").innerHTML=arr.map(promptCard).join("");$("#saved-empty").hidden=arr.length>0;bindCards($("#saved-list"))}
function renderVault(){const arr=custom;$("#vault-list").innerHTML=arr.map(promptCard).join("");bindCards($("#vault-list"))}
async function copyText(s){try{await navigator.clipboard.writeText(s)}catch{const t=document.createElement("textarea");t.value=s;document.body.append(t);t.select();document.execCommand("copy");t.remove()}notify("COPIED TO CLIPBOARD")}
function copyPrompt(id){const p=all().find(x=>x.id===id);if(p)copyText(p.prompt)}
function build(){const values=$$("#fields input").map(i=>i.value.trim()).filter(Boolean);$("#output").value=values.join(", ")+(values.length?".":"")}
function createCustom(){const title=window.prompt("Prompt title");if(!title)return;const promptText=window.prompt("Prompt text");if(!promptText)return;custom.unshift({id:"custom-"+Date.now(),title,domain:"CUSTOM",desc:"User-created prompt.",tags:["custom"],prompt:promptText});storage.set("custom",custom);renderVault();notify("PROMPT CREATED")}
function wireInterface(){
$$("nav button").forEach(b=>b.onclick=()=>view(b.dataset.view));$$("[data-go]").forEach(b=>b.onclick=()=>view(b.dataset.go));$("#filter").oninput=filters;$("#domain").onchange=filters;$("#collection").onchange=filters;$("#sort").onchange=filters;$("#pagination").onclick=e=>{const button=e.target.closest("[data-page]");if(!button||button.disabled)return;currentPage+=button.dataset.page==="next"?1:-1;filters(false)};$("#reset").onclick=()=>{$("#filter").value="";$("#domain").value="all";$("#collection").value="all";$("#sort").value="featured";tagFilter="all";initLibrary();filters()};$("#search").oninput=e=>{const v=e.target.value;view("library");$("#filter").value=v;filters()};$("#search").onkeydown=e=>{if(e.key==="Enter")view("library")};document.addEventListener("keydown",e=>{if(e.key==="/"&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();$("#search").focus()}if(e.key==="Escape")closeDetail()});$("#close").onclick=closeDetail;$("#modal").onclick=e=>{if(e.target.id==="modal")closeDetail()};$("#detail-copy").onclick=()=>activePrompt&&copyText(activePrompt.prompt);$("#detail-save").onclick=()=>activePrompt&&savePrompt(activePrompt.id);$("#copy").onclick=()=>copyText($("#output").value);$("#save").onclick=()=>{const text=$("#output").value.trim();if(!text)return notify("BUILD A PROMPT FIRST");custom.unshift({id:"custom-"+Date.now(),title:"Custom Prompt",domain:"CUSTOM",desc:"Prompt assembled in Prompt Builder.",tags:["custom","builder"],prompt:text});storage.set("custom",custom);renderVault();notify("SAVED TO VAULT")};$("#clear").onclick=()=>{$$("#fields input").forEach(i=>i.value="");build()};$("#new").onclick=createCustom
}
async function loadContent(){const fetchItems=async name=>{const response=await fetch(new URL("./data/"+name+".json",document.baseURI),{cache:"no-cache"});if(!response.ok)throw new Error(name+".json returned HTTP "+response.status);const payload=await response.json();if(!payload||!Array.isArray(payload.items))throw new Error(name+".json has an invalid dataset envelope");return payload.items};const [promptItems,domainItems,collectionItems,materialItems,effectItems,styleItems,workflowItems]=await Promise.all(["prompts","domains","collections","materials","effects","styles","workflows"].map(fetchItems));const domainPromptSets=await Promise.all(domainItems.map(domain=>fetchItems("prompts/"+domain.id)));const allPromptItems=[...promptItems,...domainPromptSets.flat()];const domainById=new Map(domainItems.map(d=>[d.id,d]));domains=domainItems.sort((a,b)=>a.order-b.order);prompts=allPromptItems.filter(p=>p.status==="published"&&p.visibility==="public").map(p=>{const domain=domainById.get(p.domainId);if(!domain)throw new Error("Prompt "+p.id+" references a missing domain");return{id:p.id,title:p.title,domain:domain.name,desc:p.description,tags:p.tags||[],prompt:p.prompt,collectionIds:p.collectionIds||[]}});collections=collectionItems;labs.materials=materialItems;labs.effects=effectItems;labs.styles=styleItems;workflows=workflowItems}
async function init(){try{await loadContent();renderDomains();renderCollections();renderLab();renderWorkflows();recent();$("#fields").innerHTML=fields.map(([label,value],i)=>`<div class="field"><label>${String(i+1).padStart(2,"0")} / ${label}</label><input value="${safe(value)}"></div>`).join("");$("#fields").addEventListener("input",build);build();initLibrary();filters();renderSaved();renderVault();wireInterface();const start=location.hash.slice(1);if(start&&$("#"+start))view(start)}catch(error){console.error("NOEMA ATLAS content loading failed:",error);const toast=$("#toast");toast.textContent="CONTENT LOAD ERROR — "+error.message;toast.classList.add("show");document.querySelector(".status").textContent="● CONTENT UNAVAILABLE";document.querySelector(".status").style.color="#ff786f"}}
init();


/* Phase 2D overrides: specialist taxonomy, named reference index and structured builder */
function promptCard(p){return `<article class="card"><div class="art">NOEMA / ${safe(p.id.toUpperCase())}</div><div class="card-body"><small>${safe(p.domain)} / ${safe(p.subcategory||"CUSTOM")}</small><h3>${safe(p.title)}</h3><p>${safe(p.desc)}</p><div>${(p.tags||[]).slice(0,3).map(t=>`<span class="tag">${safe(t)}</span>`).join("")}</div></div><div class="card-actions"><button data-open="${safe(p.id)}">OPEN ↗</button><button data-save="${safe(p.id)}">${saved.includes(p.id)?"SAVED ✓":"♡ SAVE"}</button><button data-copy="${safe(p.id)}">COPY</button></div></article>`}

function renderDomains(){
 $("#domains").innerHTML=domains.map(d=>{const count=prompts.filter(p=>p.domain===d.name).length;const countCats=subcategories.filter(s=>s.domainId===d.id&&prompts.some(p=>p.subcategoryId===s.id)).length;return `<article class="domain" data-domain="${safe(d.name)}"><span>${String(d.order).padStart(2,"0")} / DOMAIN · ${count} PROMPTS</span><b>${safe(d.name)}</b><p>${safe(d.description)}</p><small class="domain-meta">${countCats} SPECIALISMS</small></article>`}).join("");
 $$("[data-domain]").forEach(c=>c.onclick=()=>{view("library");$("#domain").value=c.dataset.domain;$("#subcategory").value="all";renderSubcategoryControls();filters()});
}

function renderSubcategoryControls(){
 const domainName=$("#domain").value||"all";
 const domain=domains.find(d=>d.name===domainName);
 const choices=domain?subcategories.filter(s=>s.domainId===domain.id&&prompts.some(p=>p.subcategoryId===s.id)):[];
 const select=$("#subcategory"),previous=select.value;
 select.innerHTML=domain?'<option value="all">ALL SPECIALISMS</option>'+choices.map(s=>`<option value="${safe(s.id)}">${safe(s.name)}</option>`).join(""):'<option value="all">SELECT A DOMAIN FIRST</option>';
 select.disabled=!domain;
 select.value=choices.some(s=>s.id===previous)?previous:"all";
 const selected=choices.find(s=>s.id===select.value);
 $("#browse-path").textContent=domainName==="all"?"ALL DOMAINS / ALL SPECIALISMS":`${domainName} / ${selected?selected.name.toUpperCase():"ALL SPECIALISMS"}`;
 $("#subcategory-chips").innerHTML=choices.map(s=>{const count=prompts.filter(p=>p.subcategoryId===s.id).length;return `<button class="tag ${select.value===s.id?"active":""}" data-subcat="${safe(s.id)}">${safe(s.name.toUpperCase())} <span>${count}</span></button>`}).join("");
 $("#subcategory-chips").querySelectorAll("[data-subcat]").forEach(b=>b.onclick=()=>{select.value=b.dataset.subcat;renderSubcategoryControls();filters()});
}

function renderStyleReferences(){
 const type=$("#style-type").value||"all",query=$("#style-search").value.trim().toLowerCase();
 const industrySelect=$("#style-industry");
 const industry=type==="brand"?(industrySelect.value||"all"):"all";
 const labels={brand:"BRANDS",anime:"ANIME SERIES",cartoon:"CARTOONS",game:"VIDEO GAMES"};
 const industryLabels={"automotive-mobility":"Automotive & Mobility","apparel-footwear":"Apparel & Footwear","luxury-fashion":"Luxury Fashion","watches-accessories":"Watches & Accessories","consumer-technology":"Consumer Technology","gaming-entertainment":"Gaming & Entertainment","food-beverage":"Food & Beverage","energy-drinks":"Energy Drinks","home-furniture":"Home & Furniture","toys-play":"Toys & Play","beauty-personal-care":"Beauty & Personal Care","aerospace-space-research":"Aerospace & Space Research",
 "media-publishing":"Media & Publishing"};
 const order=["anime","cartoon","game","brand"];
 $("#style-category-counts").innerHTML=order.map(key=>{const count=styleReferences.filter(r=>r.type===key).length;return `<button class="tag ${type===key?"active":""}" data-style-type="${key}">${labels[key]} <span>${count}</span></button>`}).join("");
 $("#style-category-counts").querySelectorAll("[data-style-type]").forEach(button=>button.onclick=()=>{$("#style-type").value=button.dataset.styleType;renderStyleReferences()});
 const brandIndustryCounts=Object.fromEntries(Object.keys(industryLabels).map(key=>[key,styleReferences.filter(r=>r.type==="brand"&&r.industry===key).length]));
 industrySelect.hidden=type!=="brand";
 industrySelect.innerHTML='<option value="all">ALL BRAND INDUSTRIES (50)</option>'+Object.entries(industryLabels).filter(([key])=>brandIndustryCounts[key]>0).map(([key,label])=>`<option value="${key}">${label.toUpperCase()} (${brandIndustryCounts[key]})</option>`).join("");
 if(type!=="brand")industrySelect.value="all";
 else if(industry!=="all")industrySelect.value=industry;
 const filtered=styleReferences.filter(r=>(type==="all"||r.type===type)&&(type!=="brand"||industry==="all"||r.industry===industry)&&(`${r.name} ${r.subtitle} ${r.description} ${r.visualDNA||""} ${r.stylePrompt||""} ${r.tags.join(" ")} ${industryLabels[r.industry]||""}`).toLowerCase().includes(query));
 $("#style-reference-list").innerHTML=filtered.map(r=>`<article class="style-card" data-reference-type="${safe(r.type)}" data-industry="${safe(r.industry||"")}"><div class="style-card-top"><span>${labels[r.type]}${r.type==="brand"?" / "+(industryLabels[r.industry]||"OTHER"):""} / STYLE DNA</span><small>${safe(r.subtitle)}</small></div><h3>${safe(r.name)}</h3><p>${safe(r.description)}</p><div class="style-actions"><button class="outline" data-style-copy="${safe(r.id)}">COPY STYLE PROMPT</button><button class="lime" data-style-use="${safe(r.id)}">USE IN BUILDER ↗</button></div></article>`).join("");
 $("#style-reference-count").textContent=`${filtered.length} REFERENCES`;
 $("#style-reference-list").querySelectorAll("[data-style-copy]").forEach(b=>b.onclick=()=>{const ref=styleReferences.find(x=>x.id===b.dataset.styleCopy);if(ref)copyText(ref.stylePrompt)});
 $("#style-reference-list").querySelectorAll("[data-style-use]").forEach(b=>b.onclick=()=>useStyleReference(b.dataset.styleUse));
}

function useStyleReference(id){
 const ref=styleReferences.find(x=>x.id===id);if(!ref)return;
 const visual=$("#fields input[data-field='visual']"),reference=$("#fields input[data-field='reference']"),dna=$("#fields input[data-field='styleDna']");
 if(visual)visual.value=ref.subtitle;if(reference)reference.value=ref.name;if(dna)dna.value=ref.stylePrompt;
 build();view("builder");notify(`${ref.name.toUpperCase()} STYLE LOADED INTO BUILDER`);
}

function filters(resetPage=true){
 if(resetPage)currentPage=1;
 const domain=$("#domain").value||"all",collection=$("#collection").value||"all",subcategory=$("#subcategory").value||"all",query=$("#filter").value.trim().toLowerCase();
 let list=all().filter(p=>(domain==="all"||p.domain===domain)&&(subcategory==="all"||p.subcategoryId===subcategory)&&(collection==="all"||(p.collectionIds||[]).includes(collection))&&(tagFilter==="all"||(p.tags||[]).includes(tagFilter))&&(`${p.title} ${p.desc} ${(p.tags||[]).join(" ")} ${p.subcategory||""}`).toLowerCase().includes(query));
 if($("#sort").value==="az")list.sort((a,b)=>a.title.localeCompare(b.title));
 const totalPages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));currentPage=Math.min(currentPage,totalPages);const start=(currentPage-1)*PAGE_SIZE;
 $("#cards").innerHTML=list.slice(start,start+PAGE_SIZE).map(promptCard).join("");
 $("#count").textContent=list.length.toLocaleString()+" MATCHING RECORDS";
 $("#pagination").innerHTML=totalPages>1?`<button class="outline" data-page="previous" ${currentPage===1?"disabled":""}>← PREVIOUS</button><span class="page-status">PAGE ${currentPage} / ${totalPages}</span><button class="outline" data-page="next" ${currentPage===totalPages?"disabled":""}>NEXT →</button>`:"";
 bindCards($("#cards"));
}

function initLibrary(){
 const select=$("#domain");
 select.innerHTML='<option value="all">ALL DOMAINS</option>'+domains.map(d=>{const count=prompts.filter(p=>p.domain===d.name).length;return `<option value="${safe(d.name)}">${safe(d.name)} — ${count} PROMPTS</option>`}).join("");
 const c=$("#collection");c.innerHTML='<option value="all">ALL COLLECTIONS</option>'+collections.map(x=>`<option value="${safe(x.id)}">${safe(x.title)}</option>`).join("");
 $("#tags").innerHTML=["all",...new Set(all().flatMap(p=>p.tags||[]))].map(t=>`<button class="tag ${tagFilter===t?"active":""}" data-tag="${safe(t)}">${t==="all"?"ALL TAGS":safe(t.toUpperCase())}</button>`).join("");
 $("#tags").querySelectorAll("button").forEach(b=>b.onclick=()=>{tagFilter=b.dataset.tag;initLibrary();filters()});
 renderSubcategoryControls();
}

function build(){
 const value=Object.fromEntries($$("#fields input").map(i=>[i.dataset.field,i.value.trim()]).filter(([,v])=>v));
 const parts=[
  value.subject?`Create ${value.subject}.`:null,
  value.visual?`Visual direction: ${value.visual}.`:null,
  value.reference&&value.reference!=="Original visual language"?`Reference: ${value.reference}.`:null,
  value.styleDna?`Style DNA: ${value.styleDna}`:null,
  value.materials?`Materials and surface response: ${value.materials}.`:null,
  value.lighting?`Lighting and atmosphere: ${value.lighting}.`:null,
  value.composition?`Composition and camera: ${value.composition}.`:null,
  value.delivery?`Delivery: ${value.delivery}.`:null,
  "Keep the focal hierarchy clear; make every detail serve the brief."
 ].filter(Boolean);
 $("#output").value=parts.join("\n\n");
}

async function loadContent(){
 const fetchItems=async name=>{const response=await fetch(new URL("./data/"+name+".json",document.baseURI),{cache:"no-cache"});if(!response.ok)throw new Error(name+".json returned HTTP "+response.status);const payload=await response.json();if(!payload||!Array.isArray(payload.items))throw new Error(name+".json has an invalid dataset envelope");return payload.items};
 const [promptItems,domainItems,collectionItems,materialItems,effectItems,styleItems,workflowItems,subcategoryItems,styleReferenceItems]=await Promise.all(["prompts","domains","collections","materials","effects","styles","workflows","subcategories","style-references"].map(fetchItems));
 const domainPromptSets=await Promise.all(domainItems.map(domain=>fetchItems("prompts/"+domain.id)));
 const allPromptItems=[...promptItems,...domainPromptSets.flat()],domainById=new Map(domainItems.map(d=>[d.id,d])),subcategoryById=new Map(subcategoryItems.map(s=>[s.id,s]));
 domains=domainItems.sort((a,b)=>a.order-b.order);subcategories=subcategoryItems;styleReferences=styleReferenceItems;
 prompts=allPromptItems.filter(p=>p.status==="published"&&p.visibility==="public").map(p=>{const domain=domainById.get(p.domainId);if(!domain)throw new Error("Prompt "+p.id+" references a missing domain");const subcat=subcategoryById.get(p.subcategoryId);if(!subcat)throw new Error("Prompt "+p.id+" references a missing subcategory");return{id:p.id,title:p.title,domain:domain.name,subcategoryId:p.subcategoryId,subcategory:subcat.name,desc:p.description,tags:p.tags||[],prompt:p.prompt,collectionIds:p.collectionIds||[]}}).concat(styleReferenceItems.map(r=>({id:"style-"+r.id,title:`${r.name} — ${r.subtitle}`,domain:"STYLE REFERENCE",subcategory:r.type.toUpperCase(),subcategoryId:null,desc:r.description,tags:r.tags,prompt:r.stylePrompt,collectionIds:[],styleReferenceId:r.id})));
 collections=collectionItems;labs.materials=materialItems;labs.effects=effectItems;labs.styles=styleItems;workflows=workflowItems;
}

function wireInterface(){
 $$("nav button").forEach(b=>b.onclick=()=>view(b.dataset.view));$$("[data-go]").forEach(b=>b.onclick=()=>view(b.dataset.go));
 $("#filter").oninput=filters;$("#domain").onchange=()=>{$("#subcategory").value="all";renderSubcategoryControls();filters()};$("#subcategory").onchange=()=>{renderSubcategoryControls();filters()};$("#collection").onchange=filters;$("#sort").onchange=filters;
 $("#pagination").onclick=e=>{const button=e.target.closest("[data-page]");if(!button||button.disabled)return;currentPage+=button.dataset.page==="next"?1:-1;filters(false)};
 $("#reset").onclick=()=>{$("#filter").value="";$("#domain").value="all";$("#collection").value="all";$("#subcategory").value="all";$("#sort").value="featured";tagFilter="all";initLibrary();filters()};
 $("#search").oninput=e=>{view("library");$("#filter").value=e.target.value;filters()};$("#search").onkeydown=e=>{if(e.key==="Enter")view("library")};
 document.addEventListener("keydown",e=>{if(e.key==="/"&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();$("#search").focus()}if(e.key==="Escape")closeDetail()});
 $("#close").onclick=closeDetail;$("#modal").onclick=e=>{if(e.target.id==="modal")closeDetail()};$("#detail-copy").onclick=()=>activePrompt&&copyText(activePrompt.prompt);$("#detail-save").onclick=()=>activePrompt&&savePrompt(activePrompt.id);
 $("#copy").onclick=()=>copyText($("#output").value);$("#save").onclick=()=>{const text=$("#output").value.trim();if(!text)return notify("BUILD A PROMPT FIRST");custom.unshift({id:"custom-"+Date.now(),title:"Custom Prompt",domain:"CUSTOM",subcategory:"CUSTOM",desc:"Prompt assembled in Prompt Builder.",tags:["custom","builder"],prompt:text});storage.set("custom",custom);renderVault();notify("SAVED TO VAULT")};
 $("#clear").onclick=()=>{$$("#fields input").forEach(i=>i.value="");build()};$("#new").onclick=createCustom;
 $("#style-search").oninput=renderStyleReferences;$("#style-type").onchange=renderStyleReferences;$("#style-industry").onchange=renderStyleReferences;
}

function init(){
 try{
  loadContent().then(()=>{renderDomains();renderCollections();renderLab();renderWorkflows();recent();
   $("#fields").innerHTML=fields.map((field,i)=>`<div class="field"><label>${String(i+1).padStart(2,"0")} / ${safe(field.label)}</label><input data-field="${field.id}" value="${safe(field.value)}"></div>`).join("");
   $("#fields").addEventListener("input",build);build();initLibrary();filters();renderSaved();renderVault();
   $("#style-type").innerHTML='<option value="all">ALL STYLE REFERENCES</option>'+[["anime","ANIME SERIES"],["cartoon","CARTOONS"],["game","VIDEO GAMES"],["brand","BRANDS"]].map(([type,label])=>`<option value="${type}">${label} (${styleReferences.filter(item=>item.type===type).length})</option>`).join("");
   renderStyleReferences();wireInterface();const start=location.hash.slice(1);if(start&&$("#"+start))view(start);
  }).catch(error=>{console.error("NOEMA ATLAS content loading failed:",error);const toast=$("#toast");toast.textContent="CONTENT LOAD ERROR — "+error.message;toast.classList.add("show");document.querySelector(".status").textContent="● CONTENT UNAVAILABLE";document.querySelector(".status").style.color="#ff786f"});
 }catch(error){console.error(error)}
}
