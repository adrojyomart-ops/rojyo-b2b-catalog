
(() => {
"use strict";
const $=s=>document.querySelector(s);
const API_BASE="https://script.google.com/macros/s/AKfycbwUGLtAezSNaFW6-5HgCQ9aBGtZx3hU8EMQTKJR_Gp9PddJd-giaVM4GCmfSfKKzN8/exec?action=list";
const OFFER_API="https://script.google.com/macros/s/AKfycbw0w0URSFEBHvfJEIBDz7vM7oCs8wSfXo7BQSgniJTE9UG_OYTVUsiz8rCcf8OWIg/exec";
let MOQ=5000,MOQ_ENABLED=true,STORE_KEY="rojyomart_b2b_quote_v3";
let RAW=[],quote=new Map(),category="all",offerText="",offerTiers=[],toastTimer;
const fmt=n=>new Intl.NumberFormat("en-IN",{maximumFractionDigits:2}).format(Number(n)||0);
const num=v=>Number(String(v??"").replace(/[^0-9.-]/g,""))||0;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nameOf=r=>String(r.Name||r.name||r.ProductName||r["Product Name"]||"Unnamed product").trim();
const skuOf=r=>String(r.SKU||r.Sku||r.sku||r.Code||"").trim();
const priceOf=r=>num(r.Price??r.price??r["Wholesale Price"]??r["B2B Price"]);
const stockOf=r=>num(r.Qty??r.Stock??r.stock??r.Quantity??r["Available Qty"]);
const imageOf=r=>String(r.ImageURL||r.ImageUrl||r.Image||r.image||r["Image URL"]||"").trim();
const categoryOf=r=>String(r.Category||r.category||"General").trim()||"General";
const descriptionOf=r=>String(r.Description||r.description||"").trim();
const keyOf=(r,i)=>skuOf(r)||("row-"+i);

const page=document.body.dataset.page||"home";
function loadSheetControlApi(apiUrl){
 return new Promise((resolve,reject)=>{
  if(!apiUrl){reject(new Error("Google Sheets control API URL is not configured"));return;}
  const cb="__rojyoControlCb"+Math.random().toString(36).slice(2);
  const script=document.createElement("script");
  const timer=setTimeout(()=>{cleanup();reject(new Error("Google Sheets control API timed out"));},12000);
  function cleanup(){clearTimeout(timer);try{delete window[cb];}catch(e){window[cb]=undefined;}script.remove();}
  window[cb]=payload=>{cleanup();if(payload&&payload.ok)resolve(payload);else reject(new Error(payload&&payload.error||"Google Sheets control API unavailable"));};
  script.onerror=()=>{cleanup();reject(new Error("Google Sheets control API could not be loaded"));};
  const separator=apiUrl.includes("?")?"&":"?";
  script.src=apiUrl+separator+"callback="+encodeURIComponent(cb)+"&_="+Date.now();
  document.head.appendChild(script);
 });
}
function safeBannerUrl(v){
 const value=String(v||"").trim();
 if(!value)return "";
 if(/^https:\/\//i.test(value))return value;
 if(/^(assets\/|\.\/|\/)/i.test(value))return value;
 return "";
}
function truthy(v){return ["true","yes","1","active","on"].includes(String(v??"").trim().toLowerCase());}
function safeBannerUrl(v){
 const value=String(v||"").trim();
 if(!value)return "";
 if(/^https:\/\//i.test(value))return value;
 if(/^(assets\/|\.\/|\/)/i.test(value))return value;
 return "";
}
async function loadSiteConfig(){
 let c={minimumOrderValue:5000,minimumOrderEnabled:true,banners:[],socialLinks:{}};
 try{
  const r=await fetch("site-config.json?v="+Date.now(),{cache:"no-store"});
  if(r.ok)c=await r.json();
 }catch(e){console.warn("Static fallback config unavailable",e);}
 try{
  const payload=await loadSheetControlApi(String(c.sheetsConfigApi||"").trim());
  const settings={};
  (payload.settings||[]).forEach(row=>{
   const key=String(row.Setting||"").trim().toUpperCase();
   if(key)settings[key]=row.Value??"";
  });
  const baseEnabled=truthy(settings.MOQ_ENABLED??c.minimumOrderEnabled??true);
  const baseMoq=Math.max(0,num(settings.MOQ_AMOUNT??c.minimumOrderValue??5000));
  const startValue=String(settings.PROMO_START||"").trim();
  const endValue=String(settings.PROMO_END||"").trim();
  const dateValue=v=>{if(!v)return null;const d=new Date(v);return Number.isNaN(d.getTime())?null:d;};
  const start=dateValue(startValue),end=dateValue(endValue);
  if(start)start.setHours(0,0,0,0);
  if(end)end.setHours(23,59,59,999);
  const promoConfigured=!!(start||end);
  const now=new Date(),promoActive=promoConfigured&&(!start||now>=start)&&(!end||now<=end);
  MOQ_ENABLED=baseEnabled;MOQ=baseMoq;
  if(promoActive){
   if(String(settings.PROMO_MOQ_ENABLED??"").trim()!=="")MOQ_ENABLED=truthy(settings.PROMO_MOQ_ENABLED);
   if(String(settings.PROMO_MOQ_AMOUNT??"").trim()!=="")MOQ=Math.max(0,num(settings.PROMO_MOQ_AMOUNT));
  }
  const sheetBanners=(payload.banners||[]).map(row=>({
   side:String(row.Side||"").trim().toLowerCase(),
   image:safeBannerUrl(row.ImageURL),
   alt:String(row.Title||row.Message||"RojyoMart B2B"),
   title:String(row.Title||"").trim(),
   description:String(row.Message||"").trim(),
   buttonText:String(row.ButtonText||"Explore Catalog").trim(),
   buttonUrl:safeBannerUrl(row.Link)||"catalog.html",
   active:truthy(row.Active),
   order:num(row.SortOrder)
  })).filter(b=>b.side==="hero"&&b.active&&b.image).sort((a,b)=>a.order-b.order);
  if(sheetBanners.length)c.banners=sheetBanners.map(({side,active,order,...b})=>b);
 }catch(e){console.warn("Google Sheets control API unavailable; using fallback configuration",e);}
 document.querySelectorAll("[data-moq-value]").forEach(el=>el.textContent=fmt(MOQ));
 document.querySelectorAll("[data-moq-enabled]").forEach(el=>el.hidden=!MOQ_ENABLED);
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let node;while((node=walker.nextNode())){if(node.nodeValue.includes("₹5,000"))node.nodeValue=node.nodeValue.replaceAll("₹5,000",MOQ_ENABLED?"₹"+fmt(MOQ):"No minimum order");}
 if(page==="home")renderHeroBanners(c.banners||[]);
 renderSocialLinks(c.socialLinks||{});
}
function renderHeroBanners(banners){
 const hero=document.querySelector(".hero");if(!hero||!Array.isArray(banners)||!banners.length)return;
 let index=0;
 const render=()=>{const b=banners[index]||{};const img=hero.querySelector("img"),copy=hero.querySelector(".hero-copy");
 if(img){img.src=b.image||"assets/rojyomart-hero-banner.png";img.alt=b.alt||"RojyoMart B2B";}
 if(copy){copy.innerHTML=`<div class="eyebrow">ROJYOMART B2B WHOLESALE</div><h1>${esc(b.title||"Wholesale Products. Better Business.")}</h1><p>${esc(b.description||"Explore our wholesale catalog.")}</p><a class="btn btn-primary" href="${esc(b.buttonUrl||"catalog.html")}">${esc(b.buttonText||"Explore Catalog")} <i data-lucide="arrow-right"></i></a>`;}
 if(window.lucide)window.lucide.createIcons();
 };
 render();
 if(banners.length>1){let controls=document.createElement("div");controls.className="hero-controls";controls.innerHTML='<button type="button" aria-label="Previous banner">‹</button><div class="hero-dots"></div><button type="button" aria-label="Next banner">›</button>';
 const dots=controls.querySelector(".hero-dots");banners.forEach((_,i)=>{const d=document.createElement("button");d.type="button";d.setAttribute("aria-label","Show banner "+(i+1));d.addEventListener("click",()=>{index=i;render();updateDots();});dots.append(d);});
 const updateDots=()=>[...dots.children].forEach((d,i)=>d.classList.toggle("active",i===index));
 controls.children[0].onclick=()=>{index=(index+banners.length-1)%banners.length;render();updateDots();};
 controls.children[2].onclick=()=>{index=(index+1)%banners.length;render();updateDots();};
 hero.append(controls);updateDots();setInterval(()=>{index=(index+1)%banners.length;render();updateDots();},6000);
 }
}
function renderSocialLinks(links){
 const nav=document.querySelector(".footer-social");if(!nav)return;
 const labels={facebook:"Facebook",instagram:"Instagram",youtube:"YouTube",whatsapp:"WhatsApp"};
 nav.innerHTML=Object.entries(labels).filter(([k])=>/^https:\/\/(www\.)?(facebook\.com|instagram\.com|youtube\.com|wa\.me|api\.whatsapp\.com)/i.test(links[k]||"")).map(([k,v])=>`<a href="${esc(links[k])}" target="_blank" rel="noopener noreferrer">${v}</a>`).join("");
 nav.hidden=!nav.children.length;
}

function toast(m){const el=$("#toast");if(!el)return;el.textContent=m;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500);}
function save(){try{localStorage.setItem(STORE_KEY,JSON.stringify([...quote.entries()]));}catch(e){console.warn(e);}}
function restore(){try{const a=JSON.parse(localStorage.getItem(STORE_KEY)||"[]");if(Array.isArray(a))quote=new Map(a.filter(x=>Array.isArray(x)&&x.length===2).map(([k,v])=>[String(k),Math.max(1,Math.min(999,num(v)))]));}catch(e){quote=new Map();}}
function parseTiers(t){
 const out=[];
 String(t||"").split(/[\n;|]+/).forEach(line=>{
  const s=line.trim(); if(!s)return;
  const amounts=[...s.matchAll(/(?:₹|rs\.?\s*|inr\s*)([\d,]+(?:\.\d+)?)/ig)].map(m=>num(m[1]));
  const pct=s.match(/([\d.]+)\s*%\s*(?:off|discount)?/i);
  const flat=s.match(/(?:₹|rs\.?\s*|inr\s*)([\d,]+(?:\.\d+)?)\s*(?:off|discount)/i);
  if(!amounts.length || (!pct && !flat)) return;
  // First currency amount is treated as the qualifying order slab.
  out.push({min:amounts[0],label:s,kind:pct?"percent":"flat",value:pct?num(pct[1]):num(flat[1])});
 });
 return out.filter(x=>x.min>0&&x.value>0).sort((a,b)=>a.min-b.min);
}
function eligibleOffer(n){
 const eligible=offerTiers.filter(t=>n>=t.min);
 return eligible.length?eligible[eligible.length-1]:null;
}
function offerDiscount(n){
 const t=eligibleOffer(n);
 if(!t)return {tier:null,discount:0,remaining:offerTiers.length?Math.max(0,offerTiers[0].min-n):0};
 const discount=t.kind==="percent"?n*t.value/100:t.value;
 return {tier:t,discount:Math.min(n,Math.max(0,discount)),remaining:0};
}
function renderOffers(){
 const home=$("#home-offers"),pageGrid=$("#offers-page-grid");
 const tiers=offerTiers.slice(0,6);
 const fallback=offerText||"Ask our team about current B2B offers.";
 const makeTier=(t,i)=>`<article class="offer-card"><span class="offer-kicker">${tiers.length>1?`ORDER SLAB ${i+1}`:"CURRENT B2B OFFER"}</span><strong>${esc(t.label)}</strong><p>Eligible on order value ₹${fmt(t.min)} and above. ${t.kind==="percent"?`${fmt(t.value)}% estimated discount`:`₹${fmt(t.value)} estimated discount`}; terms apply.</p></article>`;
 if(home){home.innerHTML=tiers.length?tiers.slice(0,3).map(makeTier).join(""):`<article class="offer-card"><span class="offer-kicker">CURRENT OFFER</span><strong>${esc(fallback)}</strong><p>Send your bulk quote to check offer eligibility and current savings.</p></article>`;}
 if(pageGrid){pageGrid.innerHTML=tiers.length?tiers.map((t,i)=>`<article class="offer-page-card"><div class="symbol"><i data-lucide="badge-percent"></i></div><span class="offer-kicker">${tiers.length>1?`ORDER SLAB ${i+1}`:"CURRENT B2B OFFER"}</span><h3>${esc(t.label)}</h3><p>Eligible on order value ₹${fmt(t.min)} and above. ${t.kind==="percent"?`${fmt(t.value)}% estimated discount`:`₹${fmt(t.value)} estimated discount`}. Final confirmation is subject to offer terms.</p></article>`).join(""):`<article class="offer-page-card"><div class="symbol"><i data-lucide="megaphone"></i></div><h3>Current offer</h3><p>${esc(fallback)}. Contact our team with your bulk product list to confirm eligibility.</p></article>`;}
 if(window.lucide)lucide.createIcons();
}
async function loadOffer(){try{const r=await fetch(OFFER_API,{cache:"no-store"});if(!r.ok)throw Error();const d=await r.json();offerText=String(d.offer||d.message||d.text||"").trim();offerTiers=parseTiers(offerText);if(!offerText)offerText="Ask our team about current B2B offers.";}catch(e){offerText="Ask our team about current B2B offers.";offerTiers=[];}renderOffers();updateTotals();}
function setSync(s,m){const d=$("#sync-dot"),t=$("#sync-status");if(d)d.className="dot "+(s==="ok"?"ok":s==="bad"?"bad":"");if(t)t.textContent=m;}
function findProduct(k){const i=RAW.findIndex((r,j)=>keyOf(r,j)===k);return i<0?null:{r:RAW[i],i};}
function subtotal(){let n=0;quote.forEach((q,k)=>{const f=findProduct(k);if(f)n+=priceOf(f.r)*q;});return n;}
function quoteCount(){return [...quote.values()].reduce((a,b)=>a+b,0);}
function updateTotals(){
 const n=subtotal(),c=quoteCount(),deal=offerDiscount(n),payable=Math.max(0,n-deal.discount);
 if($("#subtotal"))$("#subtotal").textContent="₹"+fmt(n);
 if($("#estimate-discount"))$("#estimate-discount").textContent=deal.discount?"− ₹"+fmt(deal.discount):"₹0";
 if($("#estimate-payable"))$("#estimate-payable").textContent="₹"+fmt(payable);
 if($("#estimate-note")){
  $("#estimate-note").textContent=deal.tier
   ? `Eligible: ${deal.tier.label}. Estimated saving only; final approval and terms apply.`
   : offerTiers.length
    ? `Add ₹${fmt(deal.remaining)} more to unlock the first listed offer.`
    : "No discount slab could be verified from the current offer feed. Final offer to be confirmed by the team.";
 }
 ["#quote-count","#mobile-count","#nav-quote-count"].forEach(s=>{if($(s))$(s).textContent=c;});
 if($("#moq-status"))$("#moq-status").textContent=(!MOQ_ENABLED||n>=MOQ)?"Minimum order value reached. Your quote is ready for review.":`Add ₹${fmt(MOQ-n)} more to reach the ₹${fmt(MOQ)} minimum order value.`;
 if($("#offer-progress")){
  const next=offerTiers.find(t=>t.min>n);
  $("#offer-progress").textContent=!quote.size?"Add products to see your order value and available offers.":deal.tier?`Eligible offer: ${deal.tier.label} · Estimated saving ₹${fmt(deal.discount)}.`:next?`Offer target: add ₹${fmt(next.min-n)} more to reach ₹${fmt(next.min)}. ${next.label}`:offerText;
 }
}
function imageMarkup(r){const u=imageOf(r);return u?`<img src="${esc(u)}" alt="${esc(nameOf(r))}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=&quot;placeholder&quot;><i data-lucide=&quot;image-off&quot;></i><span>Image unavailable</span></div>'">`:`<div class="placeholder"><i data-lucide="package"></i><span>Product image</span></div>`;}
function card(r,i){const k=keyOf(r,i),p=document.createElement("article");p.className="product";p.dataset.key=k;p.innerHTML=`<div class="product-image">${imageMarkup(r)}<span class="tag">${esc(categoryOf(r))}</span></div><h3>${esc(nameOf(r))}</h3><p class="sku">SKU: ${esc(skuOf(r)||"Not available")}</p><p class="desc">${esc(descriptionOf(r))}</p><div class="price-row"><div><span class="price-label">Wholesale price</span><strong class="price">₹${fmt(priceOf(r))}</strong></div><span class="stock">${stockOf(r)>0?fmt(stockOf(r))+" in stock":"Stock to confirm"}</span></div><div class="stepper"><button class="minus" type="button" aria-label="Decrease quantity">−</button><output class="qty">1</output><button class="plus" type="button" aria-label="Increase quantity">+</button></div><button class="add" type="button">Add to Quote</button>`;
const q=p.querySelector(".qty");p.querySelector(".minus").onclick=()=>q.textContent=Math.max(1,num(q.textContent)-1);p.querySelector(".plus").onclick=()=>q.textContent=Math.min(999,num(q.textContent)+1);p.querySelector(".add").onclick=()=>{quote.set(k,Math.min(999,(quote.get(k)||0)+num(q.textContent)));save();renderQuote();toast("Product added to your quote.");};return p;}
function renderQuote(){const host=$("#quote-items");if(host){host.innerHTML="";$("#quote-empty").hidden=quote.size>0;quote.forEach((q,k)=>{const f=findProduct(k);if(!f)return;const r=f.r,unit=priceOf(r),row=document.createElement("div");row.className="quote-row";row.innerHTML=`<div class="quote-thumb">${imageOf(r)?`<img src="${esc(imageOf(r))}" alt="">`:'<i data-lucide="package"></i>'}</div><div class="quote-info"><strong>${esc(nameOf(r))}</strong><small>${esc(k)} · ₹${fmt(unit)} each · Line total ₹${fmt(unit*q)}</small><div class="quote-qty"><button class="qty-minus" type="button" aria-label="Decrease quantity">−</button><output>${q}</output><button class="qty-plus" type="button" aria-label="Increase quantity">+</button></div></div><button class="remove" type="button" aria-label="Remove product"><i data-lucide="trash-2"></i></button>`;row.querySelector(".qty-minus").onclick=()=>{quote.set(k,Math.max(1,q-1));save();renderQuote();};row.querySelector(".qty-plus").onclick=()=>{quote.set(k,Math.min(999,q+1));save();renderQuote();};row.querySelector(".remove").onclick=()=>{quote.delete(k);save();renderQuote();toast("Product removed.");};host.appendChild(row);});}
updateTotals();if(window.lucide)lucide.createIcons();}
function drawer(open){const d=$("#quote-drawer"),s=$("#drawer-shade");if(!d||!s)return;d.classList.toggle("open",open);s.hidden=!open;d.setAttribute("aria-hidden",String(!open));document.body.style.overflow=open?"hidden":"";}
function buildCategories(){const host=$("#categories");if(!host)return;const cats=["all",...new Set(RAW.map(categoryOf))];host.innerHTML="";cats.forEach(c=>{const b=document.createElement("button");b.type="button";b.dataset.category=c;b.className="chip"+((c===category)?" active":"");b.textContent=c==="all"?"All Products":c;b.setAttribute("aria-pressed",String(c===category));host.appendChild(b);});}
function applyFilters(){const host=$("#product-grid");if(!host)return;const q=$("#search")?.value.trim().toLowerCase()||"",min=$("#min-price")?.value===""?null:num($("#min-price")?.value),max=$("#max-price")?.value===""?null:num($("#max-price")?.value),stock=$("#stock-only")?.checked||false;let rows=RAW.map((r,i)=>({r,i})).filter(({r})=>[nameOf(r),skuOf(r),descriptionOf(r),categoryOf(r)].join(" ").toLowerCase().includes(q)&&(category==="all"||categoryOf(r)===category)&&(min===null||priceOf(r)>=min)&&(max===null||priceOf(r)<=max)&&(!stock||stockOf(r)>0));const sort=$("#sort")?.value;if(sort==="name")rows.sort((a,b)=>nameOf(a.r).localeCompare(nameOf(b.r)));if(sort==="reverse")rows.sort((a,b)=>nameOf(b.r).localeCompare(nameOf(a.r)));if(sort==="price-low")rows.sort((a,b)=>priceOf(a.r)-priceOf(b.r));if(sort==="price-high")rows.sort((a,b)=>priceOf(b.r)-priceOf(a.r));host.innerHTML="";rows.forEach(({r,i})=>host.appendChild(card(r,i)));if($("#result-count"))$("#result-count").textContent=`${rows.length} product${rows.length===1?"":"s"}`;if($("#empty-state"))$("#empty-state").hidden=rows.length>0;if(window.lucide)lucide.createIcons();}
function renderHome(){const featured=$("#featured-grid");if(featured){featured.innerHTML="";RAW.slice(0,8).forEach((r,i)=>featured.appendChild(card(r,i)));}const cats=$("#home-categories");if(cats){cats.innerHTML="";[...new Set(RAW.map(categoryOf))].slice(0,6).forEach(c=>{const a=document.createElement("a");a.className="category-card";a.href="catalog.html?category="+encodeURIComponent(c);a.innerHTML=`<i data-lucide="boxes"></i><strong>${esc(c)}</strong>`;cats.appendChild(a);});}if(window.lucide)lucide.createIcons();}
async function syncNow(){setSync("","Syncing catalog…");const b=$("#sync");if(b){b.disabled=true;b.textContent="Syncing…";}try{const res=await fetch(API_BASE,{cache:"no-store"});if(!res.ok)throw Error("Feed error "+res.status);const data=await res.json(),rows=Array.isArray(data)?data:(data.data||data.products||data.rows||[]);if(!Array.isArray(rows)||!rows.length)throw Error("No product rows");RAW=rows;buildCategories();if(page==="home")renderHome();if(page==="catalog")applyFilters();renderQuote();setSync("ok",`Synced ${RAW.length} products`);}catch(e){console.error(e);setSync("bad","Catalog sync unavailable");if($("#empty-state")){$("#empty-state").hidden=false;$("#empty-state").textContent="Unable to load products from Google Sheets. Please try Sync Now.";}}finally{if(b){b.disabled=false;b.innerHTML='<i data-lucide="refresh-cw"></i> Sync Now';if(window.lucide)lucide.createIcons();}}}
function quoteRows(){const a=[];quote.forEach((q,k)=>{const f=findProduct(k);if(f){const r=f.r,p=priceOf(r);a.push([nameOf(r),k,q,p,p*q,stockOf(r)]);}});return a;}
function download(content,mime,file){const u=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement("a");a.href=u;a.download=file;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function exportQuote(type){const rows=quoteRows(),headers=["Product","SKU","Quantity","Unit price (INR)","Line total (INR)","Stock"];if(!rows.length){toast("Add products before exporting.");return;}if(type==="csv"){const c=[headers,...rows].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n");download("\uFEFF"+c,"text/csv;charset=utf-8","rojyomart-quote.csv");}else if(type==="excel"){const e=v=>String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");const t=`<html><head><meta charset="utf-8"></head><body><table border="1">${[headers,...rows].map(r=>"<tr>"+r.map(v=>"<td>"+e(v)+"</td>").join("")+"</tr>").join("")}</table><p>Minimum order value: INR ${MOQ_ENABLED?fmt(MOQ):"Disabled"}</p></body></html>`;download(t,"application/vnd.ms-excel;charset=utf-8","rojyomart-quote.xls");}else{if(!window.jspdf){toast("PDF library unavailable. Use CSV export.");return;}const pdf=new window.jspdf.jsPDF();pdf.setFontSize(16);pdf.text("RojyoMart - B2B Quote",14,18);pdf.setFontSize(9);let y=30;rows.forEach(([n,k,q,p,t])=>{const lines=pdf.splitTextToSize(`${n} | ${k} | Qty ${q} | Rs ${fmt(p)} each | Rs ${fmt(t)}`,180);if(y+lines.length*5>280){pdf.addPage();y=18;}pdf.text(lines,14,y);y+=lines.length*5+4;});if(y>275){pdf.addPage();y=18;}pdf.text("Subtotal: Rs "+fmt(subtotal())+" | MOQ: "+(MOQ_ENABLED?"Rs "+fmt(MOQ):"Disabled"),14,y+5);pdf.save("rojyomart-quote.pdf");}toast(type.toUpperCase()+" quote downloaded.");}
function bind(){if($("#search")){$("#search").addEventListener("keydown",e=>{if(e.key==="Enter"){location.href="catalog.html?q="+encodeURIComponent(e.currentTarget.value.trim());}});if(page==="catalog"){const u=new URLSearchParams(location.search);$("#search").value=u.get("q")||"";category=u.get("category")||"all";}}
if($("#categories"))$("#categories").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;category=b.dataset.category;$("#categories").querySelectorAll(".chip").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b));});applyFilters();});
if($("#sort"))$("#sort").addEventListener("change",applyFilters);["#stock-only","#min-price","#max-price"].forEach(s=>{if($(s))$(s).addEventListener("input",applyFilters);});
if($("#filter-toggle"))$("#filter-toggle").onclick=()=>$("#filters").hidden=!$("#filters").hidden;
if($("#clear-filters"))$("#clear-filters").onclick=()=>{$("#stock-only").checked=false;$("#min-price").value="";$("#max-price").value="";applyFilters();};
if($("#sync"))$("#sync").onclick=syncNow;
["#open-quote","#mobile-quote"].forEach(s=>{if($(s))$(s).onclick=()=>drawer(true);});if($("#close-quote"))$("#close-quote").onclick=()=>drawer(false);if($("#drawer-shade"))$("#drawer-shade").onclick=()=>drawer(false);
document.addEventListener("keydown",e=>{if(e.key==="Escape")drawer(false);});
if($("#buyer-form"))$("#buyer-form").addEventListener("submit",e=>{e.preventDefault();if(!quote.size){toast("Add at least one product.");return;}const total=subtotal();if(MOQ_ENABLED&&total<MOQ){toast(`Minimum order value is ₹${fmt(MOQ)}. Add ₹${fmt(MOQ-total)} more.`);return;}const n=$("#buyer-name").value.trim(),p=$("#buyer-phone").value.trim(),b=$("#buyer-business").value.trim(),gstin=$("#buyer-gstin").value.trim().toUpperCase(),address=$("#buyer-address").value.trim(),notes=$("#buyer-notes").value.trim();if(!n||!p||!b){toast("Complete name, phone and business details.");return;}if(gstin&&!/^[0-9A-Z]{15}$/.test(gstin)){toast("GSTIN must contain exactly 15 letters/numbers.");$("#buyer-gstin").focus();return;}const lines=quoteRows().map(([name,sku,q,price,line])=>`- ${name} (${sku}) x ${q} @ ₹${fmt(price)} = ₹${fmt(line)}`);const msg=`RojyoMart B2B Quote Request\nBuyer: ${n}\nPhone: ${p}\nBusiness: ${b}\nGSTIN: ${gstin||"Not provided"}\nAddress: ${address||"Not provided"}\nOrder Notes: ${notes||"None"}\n\n${lines.join("\n")}\n\nSubtotal: ₹${fmt(total)}\nEstimated eligible discount: ₹${fmt(offerDiscount(total).discount)}\nEstimated amount after discount: ₹${fmt(Math.max(0,total-offerDiscount(total).discount))}\nMinimum order value: ${MOQ_ENABLED?"₹"+fmt(MOQ):"No minimum during current promotion"}\n${$("#offer-progress").innerText}\nPlease confirm final stock, shipping and offer eligibility.`;const waWindow=window.open("https://api.whatsapp.com/send?text="+encodeURIComponent(msg),"_blank","noopener,noreferrer");
sessionStorage.setItem("rojyo_quote_handoff","1");
location.href="thank-you.html";});
document.querySelectorAll("[data-export]").forEach(b=>b.addEventListener("click",()=>exportQuote(b.dataset.export)));
}
restore();bind();renderQuote();loadSiteConfig().finally(()=>{renderQuote();loadOffer();syncNow();});if(page==="quote")drawer(true);setInterval(syncNow,60000);setInterval(loadOffer,300000);
})();
