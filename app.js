const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let domains=[],collections=[],subcategories=[],styleReferences=[],prompts=[],labs={materials:[],effects:[],styles:[],photography:[{title:"Architectural Photography",description:"Perspective control, structural rhythm and material detail."},{title:"Macro Material Study",description:"Close-range texture, raking light and surface precision."},{title:"Editorial Portraiture",description:"Character, controlled light and considered framing."},{title:"Automotive Studio",description:"Sculpted reflections, silhouette and surface transition."},{title:"Cinematic Still",description:"Narrative framing, atmosphere and tonal control."},{title:"Product Photography",description:"Material truth, shape definition and controlled highlights."}],"3d":[{title:"Hard-Surface Modelling",description:"Precise manufactured geometry, bevels and panel breaks."},{title:"Procedural Environment",description:"Rule-based scenes, modular assets and repeatable layouts."},{title:"PBR Material Study",description:"Physically based surface response and texture maps."},{title:"Architectural Visualisation",description:"Scale, light, materials and spatial composition."},{title:"Abstract Sculpture",description:"Parametric forms and expressive geometric construction."},{title:"Lighting Rig",description:"Key, fill, rim and environment control."}]};
let workflows=[],saved=[],custom=[],tagFilter="all",activePrompt=null;
let currentBrandAd=null, selectedBrandId="random";
const fields=[
 {id:"subject",label:"SUBJECT / OUTPUT (OPTIONAL)",value:""},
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

const brandIndustryLabels={"automotive-mobility":"Automotive & Mobility","apparel-footwear":"Apparel & Footwear","luxury-fashion":"Luxury Fashion","watches-accessories":"Watches & Accessories","consumer-technology":"Consumer Technology","gaming-entertainment":"Gaming & Entertainment","food-beverage":"Food & Beverage","energy-drinks":"Energy Drinks","home-furniture":"Home & Furniture","toys-play":"Toys & Play","beauty-personal-care":"Beauty & Personal Care","aerospace-space-research":"Aerospace & Space Research","media-publishing":"Media & Publishing"};
const campaignData={
"apparel-footwear":{"types":["Seasonal collection launch","Performance campaign","Street-culture editorial","Material innovation story","Movement and identity campaign"],"scenes":["A raw urban training ground","A coastal street at first light","A minimal performance studio","A candid city environment","A textured concrete sports space"],"compositions":["Low-angle hero framing with a strong human silhouette","A product-and-athlete composition with a clean headline zone","A close material detail paired with an environmental portrait","A diagonal action frame with directional negative space"],"lights":["Hard directional daylight with deep graphic shadows","Raw on-camera flash with controlled falloff","Crisp studio key light and a narrow rim highlight","Overcast documentary light with tactile fabric detail"]},
"luxury-fashion":{"types":["Seasonal maison campaign","Craftsmanship editorial","Accessory hero campaign","Atelier story","Luxury lifestyle campaign"],"scenes":["A sculptural architectural interior","A restrained fashion studio","A tactile atelier environment","A quiet urban luxury setting","A refined travel-inspired location"],"compositions":["Editorial portrait with generous negative space","Sculptural full-length silhouette and controlled crop","Macro craftsmanship detail paired with a hero product","A precise still-life arrangement with a clear copy zone"],"lights":["Soft sculptural key light and delicate shadow","Controlled editorial spotlight with rich tonal depth","Warm directional light across tactile materials","Cool architectural light with restrained highlights"]},
"watches-accessories":{"types":["Precision feature campaign","Heritage product story","Everyday utility campaign","Colour-led collection launch"],"scenes":["A dark precision studio","A minimal architectural surface","A real-world outdoor environment","A colour-blocked product set"],"compositions":["Macro product hero with precise detail hierarchy","Wrist-level lifestyle crop with the watch as focal point","Technical exploded-detail arrangement","Centered product still with generous negative space"],"lights":["Narrow specular highlights on metal and glass","Soft directional light with precise reflection control","Hard technical light revealing surface geometry","Natural daylight with clean readable dial detail"]},
"consumer-technology":{"types":["Product launch campaign","Design and innovation story","Everyday ecosystem campaign","Feature-led product advertisement","Creator workflow campaign"],"scenes":["A seamless product studio","A contemporary creative workspace","A dark immersive technology environment","A bright lived-in modern interior","A precise architectural installation"],"compositions":["Single product hero with generous negative space","Three-quarter product angle with a clear interface view","A connected ecosystem arranged in a clean visual grid","A human-use moment with the device as focal anchor"],"lights":["Soft sculptural studio light with controlled reflections","Low-key cinematic lighting and precise screen glow","Bright high-key commercial light with clean edges","Directional light revealing material transitions"]},
"gaming-entertainment":{"types":["Hardware launch campaign","Play culture campaign","Immersive experience advertisement","Community and play story"],"scenes":["A dark immersive entertainment room","A clean hardware display environment","A social gaming space","A stylised digital architecture set"],"compositions":["Console or controller hero with screen glow behind","A human interaction frame with hardware clearly visible","A dramatic three-quarter product view","A graphic composition with controlled light geometry"],"lights":["Cinematic blue-violet ambient glow","High-contrast studio lighting with precise edge highlights","Display light balanced against a clean product key","Dark atmospheric lighting with readable hardware surfaces"]},
"food-beverage":{"types":["Product hero campaign","Taste and refreshment campaign","Lifestyle moment advertisement","Seasonal menu campaign","Social ritual campaign"],"scenes":["A bright contemporary kitchen","A lively social gathering","A minimal beverage studio with condensation","A warm everyday café or dining environment","A graphic colour-led commercial set"],"compositions":["Hero product close-up with appetite-led detail","A social lifestyle frame with product clearly foregrounded","Dynamic liquid or ingredient motion around a clean focal product","A tabletop still life with a strong headline zone"],"lights":["Bright appetising commercial light","Backlit liquid highlights and crisp condensation detail","Warm natural window light with soft shadows","Punchy studio light with clean colour separation"]},
"automotive-mobility":{"types":["New model launch campaign","Performance heritage advertisement","Electric mobility spotlight","Design and engineering story","Road-life campaign"],"scenes":["A monumental modern architectural setting","An empty road through dramatic terrain","A dark automotive studio","A refined urban night environment","A clean landscape at first light"],"compositions":["Low three-quarter vehicle hero with strong horizon","Dynamic tracking frame with directional motion","Sculptural side profile with controlled negative space","Close engineering detail paired with a full vehicle silhouette"],"lights":["Long controlled reflections across bodywork","Low-key studio lighting with precise rim highlights","Golden-hour directional light across sculpted surfaces","Cool architectural light with crisp graphic shadow"]},
"energy-drinks":{"types":["Athlete performance campaign","Extreme-sport event advertisement","Human achievement story","Product and energy campaign"],"scenes":["A high-altitude action environment","An industrial training space","A dramatic outdoor event location","A clean high-energy product studio"],"compositions":["Frozen action moment with product clearly anchored","Wide environmental hero with athlete scale","Low-angle athlete portrait with bold graphic copy space","Dynamic product close-up with motion trails"],"lights":["Hard sunlight with crisp action shadows","High-contrast event lighting","Punchy commercial backlight with atmospheric particles","Directional light with saturated colour accents"]},
"home-furniture":{"types":["Room transformation campaign","Small-space living advertisement","Design utility story","Seasonal home campaign"],"scenes":["A compact contemporary apartment","A warm Scandinavian living room","A practical family home","A calm daylight-filled interior"],"compositions":["Wide room view showing functional product use","Before-and-after spatial storytelling in one frame","Product detail embedded in a lived-in room","Simple room vignette with clear benefit hierarchy"],"lights":["Soft natural daylight","Warm window light with gentle shadow","Bright balanced interior commercial lighting","Subtle directional light revealing wood and textile texture"]},
"toys-play":{"types":["Creative play campaign","Build and imagination advertisement","Gift collection campaign","Family play story"],"scenes":["A colourful miniature play world","A bright family tabletop","A playful constructed environment","A clean studio with modular shapes"],"compositions":["Wide imaginative world with product build as hero","Close hands-on construction moment","A product set arranged with playful scale shifts","A family interaction frame with clear product visibility"],"lights":["Bright optimistic studio light","Soft warm daylight","Colourful but controlled commercial lighting","Clean high-key light with crisp plastic texture"]},
"beauty-personal-care":{"types":["Ritual and formulation campaign","Product texture advertisement","Daily care editorial","Fragrance and sensory campaign"],"scenes":["A warm apothecary-inspired bathroom","A tactile stone and paper still life","A quiet natural-light vanity","A restrained neutral studio"],"compositions":["Bottle hero with carefully arranged supporting textures","Macro formulation detail and clean product silhouette","A daily ritual scene with understated human presence","Editorial still life with a quiet headline zone"],"lights":["Soft directional window light","Warm side light revealing amber glass","Diffused studio light with gentle shadow","Controlled highlights and tactile surface detail"]},
"aerospace-space-research":{"types":["Mission milestone campaign","Engineering and innovation story","Exploration campaign","Science communication feature"],"scenes":["A real-world mission control environment","A spacecraft assembly facility","An orbital environment grounded in engineering","A scientific field site"],"compositions":["Mission hardware hero with clear technical scale","Wide documentary scene with human scale reference","Technical detail paired with a large environmental view","A clean data-led composition with a clear focal point"],"lights":["Documentary industrial lighting","Natural sunlight with realistic space contrast","Controlled facility lighting with material detail","High-clarity technical illumination"]},
"media-publishing":{"types":["Editorial cover campaign","Field-story campaign","Documentary series advertisement","Expedition feature"],"scenes":["A remote natural landscape","A field research environment","A wildlife habitat observed from a respectful distance","A documentary editorial studio"],"compositions":["Immersive environmental frame with one observational focal point","Subject portrait with a strong editorial crop","Wide field scene with a concise headline zone","A layered documentary composition with clear story hierarchy"],"lights":["Naturalistic available light","Early morning or late afternoon field light","Soft overcast light with rich environmental detail","Documentary contrast with restrained colour"]}
};
function pick(items,previous){const choices=items||[];if(!choices.length)return "";if(choices.length===1)return choices[0];let value=choices[Math.floor(Math.random()*choices.length)];if(previous!==undefined&&choices.length>1){let tries=0;while(value===previous&&tries++<8)value=choices[Math.floor(Math.random()*choices.length)];}return value;}
function brandCandidates(){const industry=$("#style-industry").value||"all";return styleReferences.filter(r=>r.type==="brand"&&(industry==="all"||r.industry===industry));}
function renderBrandAdStudio(){
 const panel=$("#brand-ad-studio");if(!panel)return;
 const visible=$("#style-type").value==="brand";panel.hidden=!visible;if(!visible)return;
 const candidates=brandCandidates(),select=$("#brand-ad-brand"),previous=selectedBrandId;
 select.innerHTML='<option value="random">RANDOM BRAND — '+candidates.length+' AVAILABLE</option>'+candidates.map(b=>'<option value="'+safe(b.id)+'">'+safe(b.name)+'</option>').join("");
 selectedBrandId=candidates.some(b=>b.id===previous)?previous:"random";select.value=selectedBrandId;
}
function generateBrandAd(mode){
 const candidates=brandCandidates();if(!candidates.length){notify("NO BRANDS IN THIS INDUSTRY");return;}
 let brand;
 if(mode==="random")brand=pick(candidates,currentBrandAd?.brand.id);
 else {const chosen=styleReferences.find(r=>r.type==="brand"&&r.id===$("#brand-ad-brand").value);brand=chosen&&candidates.some(x=>x.id===chosen.id)?chosen:(currentBrandAd?.brand&&candidates.some(x=>x.id===currentBrandAd.brand.id)?currentBrandAd.brand:pick(candidates));}
 const data=brand.advertisingDNA,vars=campaignData[brand.industry];
 if(!data||!vars){notify("ADVERTISING PROFILE UNAVAILABLE");return;}
 const previous=currentBrandAd?.brand.id===brand.id?currentBrandAd:null;
 const campaignType=pick(vars.types,mode==="concept"?previous?.campaignType:undefined);
 const territory=pick(data.campaignTerritories,mode==="concept"?previous?.territory:undefined);
 const heroProduct=pick(data.heroProducts,previous?.heroProduct);
 const scene=pick(vars.scenes,previous?.scene);
 const composition=pick(vars.compositions,previous?.composition);
 const lighting=pick(vars.lights,previous?.lighting);
 const prompt=[
 "Create an original, production-ready advertising campaign visual for "+brand.name+".",
 "BRAND POSITIONING: "+data.positioning+".",
 "CAMPAIGN FORMAT: "+campaignType+".",
 "CAMPAIGN IDEA: "+territory+".",
 "HERO PRODUCT / SERVICE: "+heroProduct+".",
 "TARGET AUDIENCE: "+data.audience+".",
 "BRAND ADVERTISING DNA: "+brand.visualDNA+".",
 "SCENE: "+scene+".",
 "COMPOSITION: "+composition+".",
 "LIGHTING: "+lighting+".",
 "ART DIRECTION: Keep the product or service unmistakably central, preserve the brand's visual character, create a memorable commercial image and reserve a deliberate headline and supporting-copy zone. Copy tone: "+data.copyTone+".",
 "FINISH: Premium advertising production, coherent art direction, intentional colour and material control, strong focal hierarchy, clean campaign-ready layout.",
 "COPY AND TRADEMARKS: Invent an original short headline aligned with the campaign idea. Do not invent factual product claims or imitate an existing advertisement. Use official logos and brand marks only when authorised assets are supplied; otherwise keep the artwork logo-free and use original graphic devices."
 ].join("\n\n");
 currentBrandAd={brand,campaignType,territory,heroProduct,scene,composition,lighting,prompt};
 selectedBrandId=brand.id;$("#brand-ad-brand").value=brand.id;
 $("#brand-ad-result").hidden=false;
 $("#brand-ad-result-meta").textContent=brand.name.toUpperCase()+" / "+brandIndustryLabels[brand.industry].toUpperCase()+" / "+campaignType.toUpperCase();
 $("#brand-ad-result-title").textContent=territory;
 $("#brand-ad-result-prompt").textContent=prompt;
 $("#brand-ad-result").scrollIntoView({behavior:"smooth",block:"nearest"});
}
function useGeneratedBrandAd(){
 if(!currentBrandAd)return;
 const set=(id,value)=>{const field=$("#fields input[data-field='"+id+"']");if(field)field.value=value;};
 set("subject",currentBrandAd.heroProduct+" — "+currentBrandAd.campaignType);
 set("visual",currentBrandAd.brand.name+" advertising campaign: "+currentBrandAd.territory);
 set("reference",currentBrandAd.brand.name+" / Brand Advertising DNA");
 set("styleDna",currentBrandAd.prompt);
 set("materials",currentBrandAd.brand.visualDNA);
 set("lighting",currentBrandAd.lighting);
 set("composition",currentBrandAd.composition);
 set("delivery","Campaign-ready advertising visual, clear headline zone, premium production finish, 4:5 or 16:9");
 setBuilderMode("build");build();view("builder");notify(currentBrandAd.brand.name.toUpperCase()+" AD CAMPAIGN LOADED INTO BUILDER");
}
function renderStyleReferences(){
 const type=$("#style-type").value||"all",query=$("#style-search").value.trim().toLowerCase();
 const industrySelect=$("#style-industry"),industry=type==="brand"?(industrySelect.value||"all"):"all";
 const labels={brand:"BRANDS",anime:"ANIME SERIES",cartoon:"CARTOONS",game:"VIDEO GAMES"},order=["anime","cartoon","game","brand"];
 $("#style-category-counts").innerHTML=order.map(key=>{const count=styleReferences.filter(r=>r.type===key).length;return '<button class="tag '+(type===key?"active":"")+'" data-style-type="'+key+'">'+labels[key]+' <span>'+count+'</span></button>';}).join("");
 $("#style-category-counts").querySelectorAll("[data-style-type]").forEach(button=>button.onclick=()=>{$("#style-type").value=button.dataset.styleType;renderStyleReferences();});
 const counts=Object.fromEntries(Object.keys(brandIndustryLabels).map(key=>[key,styleReferences.filter(r=>r.type==="brand"&&r.industry===key).length]));
 industrySelect.hidden=type!=="brand";
 industrySelect.innerHTML='<option value="all">ALL BRAND INDUSTRIES (50)</option>'+Object.entries(brandIndustryLabels).filter(([key])=>counts[key]>0).map(([key,label])=>'<option value="'+key+'">'+label.toUpperCase()+' ('+counts[key]+')</option>').join("");
 if(type!=="brand")industrySelect.value="all";else if(industry!=="all")industrySelect.value=industry;
 renderBrandAdStudio();
 const filtered=styleReferences.filter(r=>(type==="all"||r.type===type)&&(type!=="brand"||industry==="all"||r.industry===industry)&&(`${r.name} ${r.subtitle} ${r.description} ${r.visualDNA||""} ${r.stylePrompt||""} ${r.tags.join(" ")} ${brandIndustryLabels[r.industry]||""}`).toLowerCase().includes(query));
 $("#style-reference-list").innerHTML=filtered.map(r=>'<article class="style-card" data-reference-type="'+safe(r.type)+'" data-industry="'+safe(r.industry||"")+'"><div class="style-card-top"><span>'+labels[r.type]+(r.type==="brand"?" / "+(brandIndustryLabels[r.industry]||"OTHER"):"")+' / '+(r.type==="brand"?"ADVERTISING DNA":"STYLE DNA")+'</span><small>'+safe(r.subtitle)+'</small></div><h3>'+safe(r.name)+'</h3><p>'+safe(r.description)+'</p><div class="style-actions"><button class="outline" data-style-copy="'+safe(r.id)+'">'+(r.type==="brand"?"COPY AD PROMPT":"COPY STYLE PROMPT")+'</button><button class="lime" data-style-use="'+safe(r.id)+'">USE IN BUILDER ↗</button></div></article>').join("");
 $("#style-reference-count").textContent=filtered.length+" REFERENCES";
 $("#style-reference-list").querySelectorAll("[data-style-copy]").forEach(b=>b.onclick=()=>{const ref=styleReferences.find(x=>x.id===b.dataset.styleCopy);if(ref)copyText(ref.stylePrompt);});
 $("#style-reference-list").querySelectorAll("[data-style-use]").forEach(b=>b.onclick=()=>useStyleReference(b.dataset.styleUse));
}

function useStyleReference(id){
 const ref=styleReferences.find(x=>x.id===id);if(!ref)return;
 const visual=$("#fields input[data-field='visual']"),reference=$("#fields input[data-field='reference']"),dna=$("#fields input[data-field='styleDna']");
 if(visual)visual.value=ref.subtitle;if(reference)reference.value=ref.name;if(dna)dna.value=ref.stylePrompt;
 setBuilderMode("build");build();view("builder");notify(`${ref.name.toUpperCase()} STYLE LOADED INTO BUILDER`);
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

const builderRandom={
 subject:["An abstract form or concept","A visual communication system","A product or object form","A user-defined subject or output","A creative direction without a fixed subject"],
 visual:["Monumental minimalism with restrained surrealism","Industrial editorial language and tactile material truth","Neo-futurist geometry with documentary restraint","Soft brutalism interrupted by vivid colour","Dreamlike scale shifts with precise spatial logic"],
 reference:["Original visual language","Swiss editorial design principles","Contemporary cinematic concept art","Modern product campaign language","Architectural photography grammar"],
 styleDna:["Clear silhouette hierarchy, deliberate negative space and controlled tonal separation.","Material-led detail, restrained contrast and disciplined colour relationships.","Geometric reduction, precise edges and a single disruptive visual event.","Atmospheric depth with a legible focal structure and coherent visual grammar."],
 materials:["Blackened steel, translucent resin and raw concrete","Brushed aluminium, smoked glass and ceramic","Weathered stone, oxidised copper and woven technical fabric","Satin polymer, mineral pigment and clear acrylic"],
 lighting:["A narrow hard key with deep structured shadows","Overcast ambient light with one saturated practical source","Volumetric backlight and controlled specular highlights","Low-key studio lighting with a precise rim and soft fill"],
 composition:["Low viewpoint, central mass and extreme negative space","Asymmetric editorial framing with a strong diagonal","Wide environmental frame with a compact focal subject","Macro crop with layered depth and graphic balance"],
 delivery:["High detail, 4:5 portrait, crisp material definition and no unintended text","Wide 16:9 composition, production-ready finish and controlled grain","Square 1:1 crop, clean silhouette and strong thumbnail readability","High-resolution output, accurate perspective and no extraneous elements"]
};
const builderState={mode:"chaotic",chaos:"experimental",locks:new Set(),purposeBrief:""};
function pick(list){return list[Math.floor(Math.random()*list.length)]}
function fieldValues(){return Object.fromEntries($$("#fields input[data-field]").map(i=>[i.dataset.field,i.value.trim()]).filter(([,v])=>v))}
function renderCompatibility(value){
 const medium=$("#builder-medium")?.value||"IMAGE",text=Object.values(value).join(" ").toLowerCase(),issues=[];
 if(/audio|music|soundtrack|song/.test(text)&&!/audio|music/.test(medium.toLowerCase()))issues.push("Audio intent may not match the selected output medium.");
 if(/photoreal|photorealistic|documentary/.test(text)&&/flat vector|flat illustration|cel shading/.test(text))issues.push("Photorealism and flat-vector rendering may compete. Choose a dominant rendering approach.");
 if(/macro|close.?up/.test(text)&&/wide establishing|extreme wide/.test(text))issues.push("Macro framing conflicts with a wide establishing composition.");
 const el=$("#builder-compatibility");if(!el)return;
 el.classList.toggle("has-warning",issues.length>0);el.querySelector("b").textContent=issues.length?"REVIEW":"COMPATIBLE";
 el.querySelector("small").textContent=issues[0]||"No obvious conflicts detected by local rules.";
}
function build(){
 const value=fieldValues(),mode=builderState.mode,parts=[];
 if(mode==="purpose"&&$("#purpose-brief").value.trim())parts.push("Creative brief: "+$("#purpose-brief").value.trim()+".");
 const disciplineSelect=$("#builder-domain");
 const disciplines=disciplineSelect?[...disciplineSelect.selectedOptions].map(option=>option.text.trim()):[];
 if(disciplines.length)parts.push("Creative disciplines: "+disciplines.join(" + ")+". Blend compatible principles across these disciplines while preserving a coherent hierarchy; do not force unrelated conventions together.");
 if(mode==="build"){
  parts.push("Output medium: "+$("#builder-medium").value+".","Creative intent: "+$("#builder-intent").value+".");
  const priority=$("#builder-priority").value;if(priority==="subject")parts.push("Priority: preserve subject clarity and focal hierarchy.");if(priority==="style")parts.push("Priority: maintain a coherent and distinctive visual language.");if(priority==="technical")parts.push("Priority: enforce technical accuracy and production constraints.");
 }
 parts.push(value.subject?"Create "+value.subject+".":null,value.visual?"Visual direction: "+value.visual+".":null,value.reference&&value.reference!=="Original visual language"?"Reference: "+value.reference+".":null,value.styleDna?"Style DNA: "+value.styleDna:null,value.materials?"Materials and surface response: "+value.materials+".":null,value.lighting?"Lighting and atmosphere: "+value.lighting+".":null,value.composition?"Composition and camera: "+value.composition+".":null,value.delivery?"Delivery: "+value.delivery+".":null,"Keep the direction adaptable to the brief; make every detail serve a clear purpose.");
 $("#output").value=parts.filter(Boolean).join("\n\n");
 const words=$("#output").value.trim().split(/\s+/).filter(Boolean).length;$("#output-words").textContent=words+" WORDS";renderCompatibility(value);
}
function setBuilderMode(mode){
 builderState.mode=mode;
 const copy={chaotic:["// MODE 01","CHAOTIC MODE","Controlled creative discovery. Reroll the whole direction or individual unlocked components."],build:["// MODE 02","BUILD MODE","Construct a deliberate prompt from modular components and production context."],purpose:["// MODE 03","PURPOSE MODE","Describe the outcome. The local interpreter maps your brief into editable prompt components."]}[mode];
 $("#builder-mode-index").textContent=copy[0];$("#builder-mode-title").textContent=copy[1];$("#builder-mode-description").textContent=copy[2];
 $$("[data-builder-mode]").forEach(b=>{const active=b.dataset.builderMode===mode;b.classList.toggle("active",active);b.setAttribute("aria-selected",String(active))});
 $("#mode-chaotic").hidden=mode!=="chaotic";$("#mode-build").hidden=mode!=="build";$("#mode-purpose").hidden=mode!=="purpose";
 $("#builder-fields-heading").hidden=mode==="purpose";$("#fields").hidden=mode==="purpose";$("#builder-compatibility").hidden=mode==="purpose";
 build();
}
function rerollBuilder(){
 const level=$("#chaos-level").value,fields=builderRandom;
 for(const [id,options] of Object.entries(fields)){
  if(builderState.locks.has(id))continue;
  let choices=options;
  if(level==="controlled")choices=options.slice(0,Math.max(2,options.length-1));
  if(level==="extreme"&&id==="visual")choices=[...options,"Radical scale distortion, fragmented geometry and deliberate visual collision"];
  const input=$("#fields input[data-field='"+id+"']");if(input)input.value=pick(choices);
 }
 build();notify("UNLOCKED COMPONENTS REROLLED");
}
function interpretPurpose(){
 const brief=$("#purpose-brief").value.trim();if(!brief)return notify("ADD A SHORT CREATIVE BRIEF FIRST");
 const lower=brief.toLowerCase(),deliverable=$("#purpose-deliverable").value;
 const set=(id,v)=>{const input=$("#fields input[data-field='"+id+"']");if(input)input.value=v};
 set("subject",brief);
 const intent=/sell|launch|brand|product|campaign|advert/.test(lower)?"Commercial campaign direction with a clear hero subject and persuasive visual hierarchy":/document|report|realistic|accurate/.test(lower)?"Documentary visual language with factual detail and restrained interpretation":/anime|manga|character|fantasy/.test(lower)?"Expressive character-led visual language with deliberate shape design":/abstract|surreal|impossible|dream/.test(lower)?"Surreal conceptual direction with controlled spatial disruption":"Clear contemporary visual direction, purposeful composition and material-led detail";
 set("visual",intent);
 const style=/minimal|brutalist|industrial/.test(lower)?"Minimalist industrial language, reduced forms and tactile surfaces":/retro|vintage|nostalgic/.test(lower)?"Contemporary reinterpretation of vintage visual grammar":/anime|manga/.test(lower)?"Anime-influenced line, silhouette and colour language; original character design":"Coherent original visual grammar, strong silhouette and controlled colour relationships";
 set("styleDna",style);
 set("materials",/metal|steel|car|vehicle/.test(lower)?"Brushed metal, glass and carefully controlled surface reflections":"Materials selected to reinforce the subject, setting and intended mood");
 set("lighting",/dark|night|dramatic|cinematic/.test(lower)?"Directional cinematic lighting with deep shadow structure and controlled highlights":"Motivated key light, natural falloff and clear subject separation");
 set("composition",/close|detail|macro/.test(lower)?"Close framing with precise focal control and layered material detail":/wide|landscape|environment/.test(lower)?"Wide environmental composition with readable scale and negative space":"Clear focal hierarchy, balanced framing and intentional negative space");
 const delivery={image:"High-resolution image, clean edges and no unintended text",video:"Motion-ready framing, coherent scene continuity and deliberate camera movement",campaign:"Campaign-ready hero visual with a clear product or message hierarchy",design:"Production-ready graphic composition with legible hierarchy and considered typography", "3d":"Accurate 3D form, physically plausible materials and controlled lighting",audio:"Audio-focused output; define genre, arrangement, sound palette and mix intent",general:"Clear, structured output with all details serving the brief"}[deliverable];
 set("delivery",delivery);
 setBuilderMode("build");$("#builder-medium").value=({image:"IMAGE",video:"VIDEO",campaign:"PRODUCT CAMPAIGN",design:"EDITORIAL DESIGN","3d":"3D RENDER",audio:"AUDIO",general:"OTHER"})[deliverable];build();notify("BRIEF INTERPRETED — REVIEW AND REFINE THE COMPONENTS");
}
function resetBuilder(){
 fields.forEach(field=>{const input=$("#fields input[data-field='"+field.id+"']");if(input)input.value=field.value});
 builderState.locks.clear();$$("[data-lock]").forEach(c=>c.checked=false);
 $("#purpose-brief").value="";$("#builder-medium").value="IMAGE";$("#builder-domain").value="visual";$("#builder-intent").value="Explore";$("#builder-priority").value="balanced";
 setBuilderMode("chaotic");build();notify("BUILDER RESET");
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
 $("#clear").onclick=resetBuilder;$("#new").onclick=createCustom;
 $$("[data-builder-mode]").forEach(b=>b.onclick=()=>setBuilderMode(b.dataset.builderMode));
 $("#chaos-level").onchange=e=>builderState.chaos=e.target.value;$("#chaos-reroll").onclick=rerollBuilder;
 $("#purpose-interpret").onclick=interpretPurpose;$("#purpose-brief").oninput=()=>builderState.purposeBrief=$("#purpose-brief").value;
 ["builder-domain","builder-medium","builder-intent","builder-priority"].forEach(id=>$("#"+id).onchange=build);
 $("#builder-variation").onclick=()=>{if(builderState.mode==="chaotic")rerollBuilder();else{setBuilderMode("chaotic");rerollBuilder()}};
 $("#builder-to-build").onclick=()=>setBuilderMode("build");
 $("#fields").addEventListener("change",e=>{if(e.target.matches("[data-lock]")){const id=e.target.dataset.lock;e.target.checked?builderState.locks.add(id):builderState.locks.delete(id)}});

 $("#style-search").oninput=renderStyleReferences;$("#style-type").onchange=renderStyleReferences;$("#style-industry").onchange=renderStyleReferences;$("#brand-ad-brand").onchange=e=>{selectedBrandId=e.target.value;};$("#brand-ad-random").onclick=()=>generateBrandAd("random");$("#brand-ad-variation").onclick=()=>generateBrandAd("variation");$("#brand-ad-concept").onclick=()=>generateBrandAd("concept");$("#brand-ad-copy").onclick=()=>currentBrandAd&&copyText(currentBrandAd.prompt);$("#brand-ad-use").onclick=useGeneratedBrandAd;
}

function init(){
 try{
  loadContent().then(()=>{renderDomains();renderCollections();renderLab();renderWorkflows();recent();
   $("#fields").innerHTML=fields.map((field,i)=>`<div class="field"><label>${String(i+1).padStart(2,"0")} / ${safe(field.label)}</label><div class="field-edit"><input data-field="${field.id}" value="${safe(field.value)}"><label class="field-lock"><input type="checkbox" data-lock="${field.id}"> LOCK</label></div></div>`).join("");
   $("#fields").addEventListener("input",build);build();initLibrary();filters();renderSaved();renderVault();
   $("#style-type").innerHTML='<option value="all">ALL STYLE REFERENCES</option>'+[["anime","ANIME SERIES"],["cartoon","CARTOONS"],["game","VIDEO GAMES"],["brand","BRANDS"]].map(([type,label])=>`<option value="${type}">${label} (${styleReferences.filter(item=>item.type===type).length})</option>`).join("");
   renderStyleReferences();wireInterface();const start=location.hash.slice(1);if(start&&$("#"+start))view(start);
  }).catch(error=>{console.error("NOEMA ATLAS content loading failed:",error);const toast=$("#toast");toast.textContent="CONTENT LOAD ERROR — "+error.message;toast.classList.add("show");document.querySelector(".status").textContent="● CONTENT UNAVAILABLE";document.querySelector(".status").style.color="#ff786f"});
 }catch(error){console.error(error)}
}
