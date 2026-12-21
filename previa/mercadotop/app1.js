const API_BASE = "https://mercadotop-api.thdyazpereira.workers.dev";
let store = null, category = "Todos", cart = JSON.parse(localStorage.getItem("mt_cart") || "[]");
let token = localStorage.getItem("mt_token") || "";
let userToken = localStorage.getItem("mt_user_token") || "";
let currentUser = JSON.parse(localStorage.getItem("mt_user") || "null");
let pendingCheckout = false;
let slideIdx = 0, slideTimer = null, currentProduct = null, pdpQty = 1;
let checkout = { step: 1, pay: "pix", name: "", cep: localStorage.getItem("mt_cep") || "", address: "", city: "" };
const $ = id => document.getElementById(id);
const money = v => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const priceHTML = v => { const [i, c] = Number(v || 0).toFixed(2).split(".");
  return "R$ " + Number(i).toLocaleString("pt-BR") + "<sup>" + c + "</sup>"; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CART_PLUS_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="#3483fa" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h8.9a1.6 1.6 0 0 0 1.6-1.3L21 8H6"/><circle cx="9.5" cy="20.3" r="1.15" fill="#3483fa" stroke="none"/><circle cx="17.5" cy="20.3" r="1.15" fill="#3483fa" stroke="none"/><path d="M18.6 2.6v4.2M16.5 4.7h4.2" stroke-width="2"/></svg>';
const addCartBtn=(id)=>'<button class="addcart" aria-label="Adicionar ao carrinho" onclick="event.stopPropagation();addCart('+id+',1,false,this)">'+CART_PLUS_SVG+'</button>';
function toast(msg){ const t = $("toast"); t.textContent = msg; t.style.display = "block";
  clearTimeout(t._h); t._h = setTimeout(() => t.style.display = "none", 2800); }
function openModal(html){ $("sheet").innerHTML = '<button class="close" onclick="closeModal()">✕</button>' + html;
  $("modal").classList.add("open"); document.body.style.overflow = "hidden"; }
function closeModal(){ $("modal").classList.remove("open"); document.body.style.overflow = ""; }
$("modal").addEventListener("click", e => { if (e.target === $("modal")) closeModal(); });
let currentView="home";
function go(view){ currentView=view; document.querySelectorAll(".view").forEach(v => v.classList.remove("on"));
  $("view-" + view).classList.add("on"); window.scrollTo({ top: 0 });
  document.body.classList.toggle("bare", view==="more"||view==="profile");
  const map={home:"home",cart:"cart",more:"more",profile:"more"};
  document.querySelectorAll("#bottomNav button").forEach(b=>b.classList.toggle("on",b.dataset.nav===(map[view]||"")));
}

/* Fotos reais (Unsplash) por palavra-chave, usadas quando o produto não tem foto própria */
const U = id => "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=800&q=80";
const PHOTOS = [
  [/fone|headphone/i, "photo-1505740420928-5e560c06d30e"],
  [/smartphone|celular|galaxy|iphone/i, "photo-1511707171634-5f897ff02aa9"],
  [/smartwatch|relógio|relogio/i, "photo-1523275335684-37898b6baf30"],
  [/air fryer|fritadeira/i, "photo-1626074353765-517a681e40be"],
  [/tênis|tenis|corrida/i, "photo-1542291026-7eec264c27ff"],
  [/mochila/i, "photo-1553062407-98eeb64c6a62"],
  [/cafeteira|espresso|café/i, "photo-1495474472287-4d71bcdd2085"],
  [/liquidificador/i, "photo-1570222094114-d054a817e56b"],
  [/tv|televis/i, "photo-1593359677879-a4bb92f829d1"],
  [/notebook/i, "photo-1496181133206-80ce9b88a853"],
  [/mouse/i, "photo-1527814050087-3793815479db"],
  [/teclado/i, "photo-1618384887929-16ec33fab9ef"],
  [/cadeira/i, "photo-1592078615290-033ee584e267"],
  [/perfume/i, "photo-1541643600914-78b084683601"],
  [/óculos|oculos/i, "photo-1572635196237-14b3f281503f"],
  [/capacete|moto/i, "photo-1568772585407-9361f9bf3a87"],
  [/panela|pressão/i, "photo-1585515320310-259814833e62"],
  [/robô|robo|aspirador/i, "photo-1558317374-067fb5f30001"],
  [/caixa de som|som bluetooth/i, "photo-1608043152269-423dbba4e7e1"],
  [/controle|videogame|game/i, "photo-1592840496694-26d035b52b48"]
];
const CAT_ICONS = { "Tecnologia":"📱","Celulares":"📱","Eletrodomésticos":"🏠","Moda e Esporte":"👟",
  "Informática":"💻","Games":"🎮","Beleza":"💄","Automotivo":"🚗","Casa":"🛋️","Geral":"🛍️" };
const BANNER_PHOTOS = ["photo-1607082348824-0a96f2a4b9da","photo-1550745165-9bc0b252726f","photo-1556911220-bff31c812dba"];
function productPhoto(p){
  if (p.image) return p.image;
  const hit = PHOTOS.find(([re]) => re.test(p.name + " " + p.category));
  return U(hit ? hit[1] : "photo-1472851294608-062f824d29cc");
}
function galleryPhotos(p){
  const main = productPhoto(p);
  const alts = PHOTOS.filter(([, id]) => !main.includes(id)).slice(0, 3).map(([, id]) => U(id));
  return [main, ...alts];
}
const offPct = p => p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

/* ===== Frete/cupons configuráveis no painel admin ===== */
const FREIGHT_DEFAULTS={spCapital:{label:"São Paulo capital e região metropolitana",price:14.90,eta:"2 a 4 dias úteis"},
 sudeste:{label:"SP interior / Sudeste",price:19.90,eta:"3 a 6 dias úteis"},
 nordeste:{label:"Nordeste",price:29.90,eta:"6 a 12 dias úteis"},
 norte:{label:"Norte",price:39.90,eta:"8 a 15 dias úteis"},
 centroOeste:{label:"Centro-Oeste",price:24.90,eta:"4 a 8 dias úteis"},
 sul:{label:"Sul",price:24.90,eta:"4 a 8 dias úteis"}};
function freightCfg(){ const f=(store&&store.settings&&store.settings.freight)||{};
 const regions={}; for(const k in FREIGHT_DEFAULTS){ const r=(f.regions&&f.regions[k])||{};
  regions[k]={label:r.label||FREIGHT_DEFAULTS[k].label,
   price:r.price!=null?Number(r.price):FREIGHT_DEFAULTS[k].price,eta:r.eta||FREIGHT_DEFAULTS[k].eta}; }
 const freeFrom=f.freeFrom!=null?Number(f.freeFrom):
  (store&&store.settings&&store.settings.freeShippingFrom!=null?Number(store.settings.freeShippingFrom):199);
 return {freeFrom,regions}; }
function freeFrom(){ return freightCfg().freeFrom; }
const FRETE_GRATIS_DE=199;
function freightQuote(cepRaw, subtotal){
  const cep=String(cepRaw||"").replace(/\D/g,""); if(cep.length!==8) return null;
  const cfg=freightCfg(), p2=Number(cep.slice(0,2)); let key;
  if(p2<=9)key="spCapital"; else if(p2<=39)key="sudeste"; else if(p2<=65)key="nordeste";
  else if(p2<=69)key="norte"; else if(p2===77)key="norte"; else if(p2<=79)key="centroOeste"; else key="sul";
  const r=cfg.regions[key], free=cfg.freeFrom>0&&Number(subtotal||0)>=cfg.freeFrom;
  return {cep,region:r.label,regionKey:key,price:free?0:r.price,basePrice:r.price,free,freeFrom:cfg.freeFrom,eta:r.eta};
}
function couponsList(){ const c=store&&store.settings&&store.settings.coupons;
 return Array.isArray(c)?c:[{code:"TOP10",type:"percent",value:10,active:true,description:"10% OFF nos produtos do carrinho."}]; }
function findCoupon(code){ code=String(code||"").trim().toUpperCase(); if(!code)return null;
 return couponsList().find(c=>String(c.code||"").toUpperCase()===code&&c.active!==false)||null; }
function couponCalc(subtotal){ const c=findCoupon(localStorage.getItem("mt_coupon"));
 if(!c||(c.minSubtotal&&subtotal<Number(c.minSubtotal))) return {coupon:null,discount:0,freeShipping:false};
 let d=0; if(c.type==="percent")d=subtotal*(Number(c.value)||0)/100;
 else if(c.type==="fixed")d=Number(c.value)||0;
 return {coupon:c,discount:Math.min(subtotal,Math.round(d*100)/100),
  freeShipping:c.type==="freeShipping"||!!c.freeShipping}; }
function pixPct(){ return store&&store.settings&&store.settings.pixDiscountPct!=null?Number(store.settings.pixDiscountPct):5; }
function badgesHTML(p){ const list=[...(Array.isArray(p.badges)?p.badges:[]),...(p.badge?[p.badge]:[])].filter(Boolean);
 const colors=["","blue","green","orange","purple"];
 return list.map((b,i)=>'<span class="pbadge '+colors[i%colors.length]+'">'+esc(b)+"</span>").join(""); }
const fmtCep = c => { const d=String(c||"").replace(/\D/g,""); return d.length===8 ? d.slice(0,5)+"-"+d.slice(5) : d; };
function freightLineHTML(t){
  if (!t.freight) return '<div class="line"><span>Frete</span><span>Calcular pelo CEP</span></div>' +
    '<div style="font-size:13px;color:var(--muted)">Informe seu CEP para ver o frete e o prazo. ' +
    'Frete grátis em compras a partir de ' + money(freeFrom()) + '.</div>';
  const f = t.freight;
  return '<div class="line"><span>Frete · ' + esc(f.region) + '</span><span class="' +
    (f.free ? "free" : "") + '">' + (f.free ? "Grátis" : money(f.price)) + "</span></div>" +
    '<div style="font-size:13px;color:var(--muted)">🚚 Prazo estimado: ' + f.eta +
    ' para o CEP ' + fmtCep(f.cep) + (f.free ? ' (frete grátis acima de ' + money(freeFrom()) + ')' : '') + "</div>";
}
const freeShip = p => p.price >= freeFrom();
function starsHTML(r, n){
  const full = Math.round(r || 5);
  return '<span class="stars">' + "★".repeat(full) + "☆".repeat(5 - full) +
    ' <span class="n">' + Number(r || 5).toFixed(1).replace(".", ",") +
    (n != null ? " (" + Number(n).toLocaleString("pt-BR") + ")" : "") + "</span></span>";
}

/* ===== Conta do cliente ===== */
function initials(){ if(!currentUser) return "MT"; return currentUser.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase(); }
function renderUserArea(){
  const ab=$("avatarBtn"); if(ab) ab.textContent=initials();
  const at=$("addrText"); if(at) at.textContent="Enviar para "+(localStorage.getItem("mt_address")||"Brasil");
  $("userArea").innerHTML = currentUser
    ? '<button class="hlink" onclick="toast(\'Olá, ' + esc(currentUser.name.split(" ")[0]) + '!\')">Olá, ' +
      esc(currentUser.name.split(" ")[0]) + '</button>' +
      '<button class="hlink" onclick="userLogout()">Sair</button>'
    : '<button class="hlink" onclick="openAuth(\'register\')">Crie a sua conta</button>' +
      '<button class="hlink" onclick="openAuth(\'login\')">Entre</button>';
}
function openAuth(mode){
  const reg = mode === "register";
  openModal("<h2>" + (reg ? "Criar conta" : "Entrar") + "</h2>" +
    "<p style='color:var(--muted);margin-bottom:6px'>" +
    (reg ? "Crie sua conta para comprar na Mercado Top." : "Entre para continuar sua compra.") + "</p>" +
    (reg ? '<label>Nome completo</label><input id="uName" autocomplete="name" placeholder="Seu nome">' : "") +
    '<label>E-mail</label><input id="uEmail" type="email" autocomplete="email" placeholder="voce@email.com">' +
    '<label>Senha</label><input id="uPass" type="password" autocomplete="' +
    (reg ? "new-password" : "current-password") + '" placeholder="Mínimo 8 caracteres">' +
    '<button class="btn primary" onclick="doUserAuth(\'' + mode + '\')">' +
    (reg ? "Criar conta" : "Entrar") + "</button>" +
    '<button class="btn light" onclick="openAuth(\'' + (reg ? "login" : "register") + '\')">' +
    (reg ? "Já tenho conta — Entrar" : "Não tenho conta — Criar conta") + "</button>");
}
async function doUserAuth(mode){
  const payload = { email: $("uEmail").value.trim(), password: $("uPass").value };
  if (mode === "register") payload.name = $("uName").value.trim();
  const r = await fetch(API_BASE + (mode === "register" ? "/api/register" : "/api/user-login"), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }).catch(() => null);
  const data = r ? await r.json().catch(() => ({})) : {};
  if (!r || !r.ok) return toast(data.error || "Não foi possível entrar.");
  userToken = data.token; currentUser = data.user;
  localStorage.setItem("mt_user_token", userToken);
  localStorage.setItem("mt_user", JSON.stringify(currentUser));
  if (!checkout.name) checkout.name = currentUser.name;
  renderUserArea(); closeModal();
  toast("Olá, " + currentUser.name.split(" ")[0] + "! 👋");
  if (pendingCheckout) { pendingCheckout = false; startCheckout(); }
}
async function userLogout(){
  await fetch(API_BASE + "/api/user-logout", { method: "POST",
    headers: { Authorization: "Bearer " + userToken } }).catch(() => {});
  userToken = ""; currentUser = null;
  localStorage.removeItem("mt_user_token"); localStorage.removeItem("mt_user");
  renderUserArea(); toast("Você saiu da sua conta.");
}
async function restoreUser(){
  renderUserArea();
  if (!userToken) return;
  const r = await fetch(API_BASE + "/api/me", {
    headers: { Authorization: "Bearer " + userToken } }).catch(() => null);
  if (r && r.ok) { const d = await r.json(); currentUser = d.user;
    localStorage.setItem("mt_user", JSON.stringify(currentUser)); }
  else { userToken = ""; currentUser = null;
    localStorage.removeItem("mt_user_token"); localStorage.removeItem("mt_user"); }
  renderUserArea();
}
function requireAccount(){
  if (currentUser && userToken) return true;
  pendingCheckout = true;
  openAuth("register");
  toast("Crie sua conta ou entre para finalizar a compra.");
  return false;
}

/* ===== Loja ===== */
async function load(){
  try {
    const r = await fetch(API_BASE + "/api/store");
    if (!r.ok) throw new Error();
    store = await r.json();
  } catch(e) {
    $("grid").innerHTML = "<p style='padding:24px'>Não foi possível carregar a loja. Verifique a conexão com a API.</p>";
    $("deals").innerHTML = "";
    return;
  }
  restoreUser(); applySettings(); renderNav(); renderShortcuts(); renderCarousel(); renderCats(); render(); updateBadge(); startCountdown();
}
function applySettings(){
  const s = store.settings;
  document.documentElement.style.setProperty("--primary", s.primaryColor || "#ffe600");
  document.documentElement.style.setProperty("--secondary", s.secondaryColor || "#3483fa");
  document.title = s.storeName || "Mercado Top";
  if($("logo")) $("logo").textContent=s.storeName||"Mercado Top";
  const av=$("avatarBtn"); if(av&&s.logoUrl){av.innerHTML='<img src="'+esc(s.logoUrl)+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">';}
  $("announce").textContent = s.announcement || "";
  $("announce").style.display = s.announcement ? "block" : "none";
  $("footerText").textContent = s.footerText || "";
  $("benefitShip").textContent = "em compras a partir de " + money(freeFrom());
}
function categories(){ return [...new Set(store.products.filter(p => p.active !== false).map(p => p.category))]; }
const TABS=[["Tudo",null],["Moda",/moda|tênis|tenis|roupa|óculos|oculos|mochila/i],["Beleza",/beleza|perfume|cosm/i],["Celulares",/celular|smartphone|fone|smartwatch/i],["Veículos",/veículo|veiculo|automotivo|capacete|moto|carro/i],["Lar",/casa|lar|panela|cafeteira|liquidificador|air fryer|aspirador|cadeira/i],["Computação",/informática|informatica|notebook|mouse|teclado|tv|tecnologia/i],["Games",/game|controle|videogame/i],["Esporte",/esporte|corrida|tênis|tenis/i]];
let activeTab="Tudo";
function renderNav(){
  $("hnav").innerHTML=TABS.map(t=>'<button class="'+(t[0]===activeTab?"on":"")+'" onclick="setTab(\''+t[0]+'\')">'+t[0]+"</button>").join("");
}
function setTab(t){ activeTab=t; category="Todos"; go("home"); renderNav(); render(); }
function setCategory(c){ activeTab="Tudo"; category = c; go("home"); renderNav(); renderCats(); render();
  $("gridTitle").scrollIntoView({ behavior: "smooth" }); }
function showAll(){ activeTab="Tudo"; category = "Todos"; $("q").value = ""; renderNav(); renderCats(); render();
  $("gridTitle").scrollIntoView({ behavior: "smooth" }); }
function activeBanners(){ const list=(store.banners||[]).filter(b=>b.active!==false)
  .slice().sort((a,b)=>(a.order||0)-(b.order||0));
 return list.length?list:[{title:store.settings.heroTitle,subtitle:store.settings.heroSubtitle,image:""}]; }
function bannerGo(link){ link=String(link||"").trim(); if(!link) return showAll();
 if(link.startsWith("categoria:")) return setCategory(link.slice(10).trim());
 if(link.startsWith("produto:")) return openProduct(Number(link.slice(8)));
 if(/^https?:\/\//i.test(link)) return window.open(link,"_blank","noopener");
 showAll(); }
function renderCarousel(){
  const banners = activeBanners();
  $("slides").innerHTML = banners.map((b, i) =>
    '<div class="slide" style="background-image:url(' + esc(b.image || U(BANNER_PHOTOS[i % BANNER_PHOTOS.length])) + ')">' +
    '<div class="cap"><h2>' + esc(b.title) + "</h2><p>" + esc(b.subtitle) + "</p>" +
    '<button class="cta" onclick="bannerGo(\'' + esc(b.link||"").replace(/'/g,"\\'") + '\')">' +
    esc(b.cta||"Aproveitar agora") + "</button></div></div>").join("");
  $("dots").innerHTML = banners.map((_, i) =>
    '<button class="' + (i === slideIdx ? "on" : "") + '" onclick="goSlide(' + i + ')"></button>').join("");
  clearInterval(slideTimer);
  slideTimer = setInterval(() => moveSlide(1), 5000);
}
function goSlide(i){
  const n = $("slides").children.length; if (!n) return;
  slideIdx = ((i % n) + n) % n;
  $("slides").style.transform = "translateX(-" + slideIdx * 100 + "%)";
  [...$("dots").children].forEach((d, j) => d.classList.toggle("on", j === slideIdx));
}
function moveSlide(d){ goSlide(slideIdx + d); }
function startCountdown(){
  const tick = () => {
    const now = new Date(), end = new Date(now); end.setHours(23, 59, 59, 999);
    let s = Math.max(0, Math.floor((end - now) / 1000));
    const h = String(Math.floor(s / 3600)).padStart(2, "0"),
          m = String(Math.floor(s % 3600 / 60)).padStart(2, "0"),
          sec = String(s % 60).padStart(2, "0");
    $("countdown").innerHTML="<span>"+h+"</span>:<span>"+m+"</span>:<span>"+sec+"</span>";
  };
  tick(); setInterval(tick, 1000);
}
function renderCats(){
  $("cats").innerHTML = categories().map(c =>
    '<button class="cat" onclick="setCategory(\'' + esc(c).replace(/'/g, "\\'") + '\')">' +
    '<span class="ic">' + (CAT_ICONS[c] || "🛍️") + "</span>" + esc(c) + "</button>").join("");
}
function favs(){ try{return JSON.parse(localStorage.getItem("mt_favs")||"[]")}catch(e){return[]} }
let favToastTimer=null;
function hideFavToast(){ const t=$("favToast"); if(t)t.style.display="none"; clearTimeout(favToastTimer); }
function showFavToast(){ const t=$("favToast"); if(!t)return; t.style.display="flex";
  clearTimeout(favToastTimer); favToastTimer=setTimeout(hideFavToast,4200); }
function toggleFav(id,ev){ if(ev)ev.stopPropagation(); let f=favs(); const added=!f.includes(id);
  f=added?[...f,id]:f.filter(x=>x!==id);
  localStorage.setItem("mt_favs",JSON.stringify(f));
  document.querySelectorAll('[data-fav-id="'+id+'"]').forEach(b=>{b.textContent=added?"♥":"♡";b.classList.toggle("on",added);});
  if(added) showFavToast(); else { hideFavToast(); toast("Removido dos favoritos"); } }
function cardHTML(p){
  const off=offPct(p), fav=favs().includes(p.id);
  return '<article class="card" onclick="openProduct('+p.id+')">'+
   '<div class="imgwrap"><img loading="lazy" src="'+esc(productPhoto(p))+'" alt="'+esc(p.name)+'">'+
   '<button class="heart'+(fav?" on":"")+'" data-fav-id="'+p.id+'" aria-label="Favoritar" onclick="toggleFav('+p.id+',event)">'+(fav?"♥":"♡")+"</button>"+
   addCartBtn(p.id)+'</div>'+
   '<div class="body">'+badgesHTML(p)+((p.sold||0)>=500?'<span class="bestseller">MAIS VENDIDO</span>':"")+
   "<h4>"+esc(p.name)+"</h4>"+
   (off?'<div class="old">'+money(p.oldPrice)+"</div>":"")+
   '<div class="priceline"><span class="price">'+priceHTML(p.price)+"</span>"+
   '<span class="soldline">+'+Number(p.sold||0).toLocaleString("pt-BR")+" vendidos</span></div>"+
   '<span class="pixsel">'+(off?off+"% OFF · ":"")+"5% OFF no Pix<br>"+money(p.price*0.95)+"</span>"+
   '<div class="inst">em <b>10x '+money(p.price/10)+" sem juros</b></div>"+
   (freeShip(p)?'<span class="freepill">🚚 Frete grátis ⚡</span>':'<div class="ship">Frete a partir de '+money(14.90)+"</div>")+
   "</div></article>";
}
function flashHTML(p){ const off=offPct(p);
  return '<div class="flashitem" onclick="openProduct('+p.id+')"><img loading="lazy" src="'+esc(productPhoto(p))+'" alt="">'+
  "<div>"+badgesHTML(p)+(off?'<span class="foff">'+off+"% OFF</span>":"")+
  (off?'<div class="fold">'+money(p.oldPrice)+"</div>":"")+
  '<div class="fprice">'+priceHTML(p.price)+"</div><h5>"+esc(p.name)+"</h5></div></div>"; }
function onSearch(){ go("home"); render(); }
const GRID_BATCH=24; let gridList=[], gridShown=0, gridObserver=null;
function renderGridBatch(reset){
  if(reset) gridShown=0;
  const next=Math.min(gridList.length,gridShown+GRID_BATCH);
  const html=gridList.slice(gridShown,next).map(cardHTML).join("");
  if(reset) $("grid").innerHTML=html; else $("grid").insertAdjacentHTML("beforeend",html);
  gridShown=next;
  let meta=$("gridMeta");
  if(!meta){ meta=document.createElement("div"); meta.id="gridMeta"; $("grid").after(meta); }
  const left=gridList.length-gridShown;
  meta.innerHTML=left>0?'<div class="gridmeta">Mostrando '+gridShown+' de '+gridList.length+' produtos</div>'+
    '<button class="loadmore" id="loadMoreBtn" onclick="renderGridBatch(false)">Carregar mais</button><div id="gridSentinel"></div>':
    (gridList.length>GRID_BATCH?'<div class="gridmeta">'+gridList.length+' produtos</div>':"");
  if(gridObserver) gridObserver.disconnect();
  const sent=$("gridSentinel");
  if(sent&&"IntersectionObserver" in window){
    gridObserver=new IntersectionObserver(es=>{ if(es[0].isIntersecting) renderGridBatch(false); },{rootMargin:"600px"});
    gridObserver.observe(sent);
  }
}
/* grades genéricas em lotes (páginas/categoria) */
const batchStore={}; let batchSeq=0;
function prodGridBatched(list){
  if(!list.length) return prodGrid(list);
  const key="b"+(++batchSeq); batchStore[key]={list,shown:Math.min(GRID_BATCH,list.length)};
  const left=list.length-batchStore[key].shown;
  return '<div class="grid" id="grid-'+key+'">'+list.slice(0,GRID_BATCH).map(cardHTML).join("")+"</div>"+
    (left>0?'<div id="meta-'+key+'"><div class="gridmeta">Mostrando '+batchStore[key].shown+' de '+list.length+' produtos</div>'+
    '<button class="loadmore" onclick="loadMoreBatched(\''+key+'\')">Carregar mais</button></div>':"");
}
function loadMoreBatched(key){
  const st=batchStore[key]; if(!st)return;
  const next=Math.min(st.list.length,st.shown+GRID_BATCH);
  $("grid-"+key).insertAdjacentHTML("beforeend",st.list.slice(st.shown,next).map(cardHTML).join(""));
  st.shown=next;
  const left=st.list.length-st.shown;
  $("meta-"+key).innerHTML=left>0?'<div class="gridmeta">Mostrando '+st.shown+' de '+st.list.length+' produtos</div>'+
    '<button class="loadmore" onclick="loadMoreBatched(\''+key+'\')">Carregar mais</button>':
    '<div class="gridmeta">'+st.list.length+' produtos</div>';
}
function renderPromoSliders(){
  const box=$("promoSliders"); if(!box||!store) return;
  const sliders=((store.settings&&store.settings.promoSliders)||[])
    .filter(x=>x.active!==false).slice().sort((a,b)=>(a.order||0)-(b.order||0));
  const active=store.products.filter(p=>p.active!==false);
  box.innerHTML=sliders.map(sl=>{
    let list=[];
    const ids=Array.isArray(sl.productIds)?sl.productIds:
      String(sl.productIds||"").split(/[\s,;]+/).map(Number).filter(Boolean);
    if(ids.length) list=ids.map(id=>active.find(p=>p.id===id)).filter(Boolean);
    else if(sl.category) list=active.filter(p=>p.category===sl.category)
      .sort((a,b)=>offPct(b)-offPct(a));
    else list=[...active].sort((a,b)=>offPct(b)-offPct(a));
    list=list.slice(0,Number(sl.limit)||12);
    if(!list.length) return "";
    return '<div class="section promosec"><div class="sechead"><h2>'+esc(sl.title||"Promoções")+
      '</h2>'+(sl.category?'<button class="hlink" onclick="setCategory(\''+
      esc(sl.category).replace(/'/g,"\\'")+'\')">Ver tudo ›</button>':"")+
      '</div><div class="promolist">'+list.map(cardHTML).join("")+"</div></div>";
  }).join("");
}
function render(){
  if(!store) return;
  const q=$("q").value.trim().toLowerCase();
  const active=store.products.filter(p=>p.active!==false);
  const deals=[...active].sort((a,b)=>offPct(b)-offPct(a)).slice(0,4);
  $("deals").innerHTML=deals.map(flashHTML).join("");
  const tab=TABS.find(t=>t[0]===activeTab);
  const list=active.filter(p=>(category==="Todos"||p.category===category)&&
    (!tab||!tab[1]||tab[1].test(p.name+" "+p.category))&&
    (!q||(p.name+" "+p.category).toLowerCase().includes(q)));
  const banners=activeBanners();
  const b=banners[slideIdx%banners.length];
  const tall='<div class="tallbanner" onclick="showAll()"><img src="'+esc(b.image||U(BANNER_PHOTOS[slideIdx%BANNER_PHOTOS.length]))+'" alt="">'+
    '<div class="tbcap"><span class="tbtag">Mercado Top</span><h3>'+esc(b.title||"Ofertas da semana")+"</h3><p>"+esc(b.subtitle||"")+"</p>"+
    '<div class="tbdots">'+banners.map((_,i)=>'<i class="'+(i===slideIdx%banners.length?"on":"")+'"></i>').join("")+"</div></div></div>";
  const feat=[...active].sort((a,b2)=>(b2.sold||0)-(a.sold||0));
  const colA=[tall,...feat.slice(2,4).map(cardHTML)].join("");
  const colB=feat.slice(0,2).map(cardHTML).join("");
  $("masonry").innerHTML='<div class="mcol">'+colA+'</div><div class="mcol">'+colB+"</div>"+
    (window.innerWidth>900?feat.slice(4,6).map(cardHTML).join(""):"");
  $("gridTitle").textContent=q?'Resultados para "'+$("q").value.trim()+'"':activeTab!=="Tudo"?activeTab:category==="Todos"?"Para você":category;
  gridList=list; renderGridBatch(true);
  $("empty").style.display=list.length?"none":"block";
  $("flashBox").style.display=(q||activeTab!=="Tudo"||category!=="Todos")?"none":"block";
  if($("promoSliders")) $("promoSliders").style.display=(q||activeTab!=="Tudo"||category!=="Todos")?"none":"block";
  renderPromoSliders();
  $("masonry").style.display=(q||activeTab!=="Tudo"||category!=="Todos")?"none":"grid";
}

/* ===== Página do produto ===== */
function specsFor(p){
  const rows = [["Marca", (store.settings.storeName || "Mercado Top") + " Store"],
    ["Categoria", p.category], ["Modelo", "MT-" + p.id + "00"],
    ["Estoque", p.stock + " unidades"], ["Garantia", "12 meses do vendedor"],
    ["Origem", "Nacional"], ["Condição", "Novo"]];
  return rows.map(r => "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>").join("");
}
function openProduct(id){
  const p = store.products.find(x => x.id === id); if (!p) return;
  currentProduct = p; pdpQty = 1;
  try{ let v=JSON.parse(localStorage.getItem("mt_viewed")||"[]").filter(x=>x!==p.id);
    v.unshift(p.id); localStorage.setItem("mt_viewed",JSON.stringify(v.slice(0,24)));
    let vc=JSON.parse(localStorage.getItem("mt_viewed_cats")||"[]").filter(x=>x!==p.category);
    vc.unshift(p.category); localStorage.setItem("mt_viewed_cats",JSON.stringify(vc.slice(0,8))); }catch(e){}
  const photos = galleryPhotos(p), off = offPct(p);
  const related = store.products.filter(x => x.id !== id && x.active !== false &&
    x.category === p.category).concat(
    store.products.filter(x => x.id !== id && x.active !== false && x.category !== p.category)).slice(0, 8);
  const storeName = esc(store.settings.storeName || "Mercado Top");
  const dayNames = ["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
  const arrive = dayNames[new Date(Date.now() + 3*864e5).getDay()];
  const fav = favs().includes(p.id);
  const relHTML = related.map(r => {
    const ro = offPct(r);
    return '<article class="relcard" onclick="openProduct(' + r.id + ')">' +
      '<span class="rimg" style="display:block"><img loading="lazy" src="' + esc(productPhoto(r)) + '" alt="">' + addCartBtn(r.id) +
      ((r.sold||0) >= 500 ? '<span class="besttag">MAIS VENDIDO</span>' : '') + '</span>' +
      '<h5>' + esc(r.name) + '</h5>' +
      (ro ? '<span class="roff">' + ro + '% OFF</span><span class="rold">' + money(r.oldPrice) + '</span>' : '') +
      '<div class="rprice">' + priceHTML(r.price) +
      '<span class="rsold">+' + Number(r.sold||0).toLocaleString("pt-BR") + ' vendidos</span></div>' +
      (freeShip(r) ? '<div class="rship">Frete grátis ⚡ FULL</div>' : '') + '</article>';
  }).join("");
  const opPhotos = photos.concat(related.slice(0,2).map(productPhoto)).slice(0,4).map((src,i) =>
    '<span class="oph"><img loading="lazy" src="' + esc(src) + '" alt="">' +
    (i === 3 ? '<span class="more">+' + Math.max(4, Number(p.reviewsCount||0) % 90) + '</span>'
             : '<span class="play">▶</span>') + '</span>').join("");
  $("pdp").innerHTML =
    '<div class="pdpwrap">' +
    '<div class="pdptop" id="pdpTop"><button onclick="go(\'home\')" aria-label="Voltar">←</button><span class="sp"></span>' +
      '<button onclick="openSearch()" aria-label="Buscar">⌕</button>' +
      '<button onclick="shareProduct()" aria-label="Compartilhar"><svg viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="1.8"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.4 10.8l6.8-4M8.4 13.2l6.8 4"/></svg></button></div>' +
    '<div class="gallery"><img id="pdpImg" src="' + esc(photos[0]) + '" alt="' + esc(p.name) + '">' +
      '<button class="gbtn back" onclick="go(\'home\')" aria-label="Voltar">←</button>' +
      '<button class="gbtn search2" onclick="openSearch()" aria-label="Buscar">⌕</button>' +
      '<button class="gbtn heart2' + (fav ? " on" : "") + '" data-fav-id="' + p.id + '" onclick="toggleFav(' + p.id + ',event)" aria-label="Favoritar">' + (fav ? "♥" : "♡") + '</button>' +
      '<button class="gbtn share" onclick="shareProduct()" aria-label="Compartilhar"><svg viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="1.8"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.4 10.8l6.8-4M8.4 13.2l6.8 4"/></svg></button>' +
      '<span class="gcount" id="gCount">1 / ' + photos.length + '</span></div>' +
    '<div class="gthumbs">' + photos.map((src, i) =>
      '<img src="' + esc(src) + '" class="' + (i === 0 ? "on" : "") +
      '" onclick="swapPhoto(this,\'' + esc(src) + '\',' + i + ')">').join("") + '</div>' +
    '<div class="pbody">' +
      '<div class="bestrow">' + ((p.sold||0) >= 300 ? '<span class="besttag">MAIS VENDIDO</span>' : '') +
        '<span class="bestpos">1º em ' + esc(p.category) + '</span></div>' +
      '<div class="ptitle">' + esc(p.name) +
        '<button class="pheart' + (fav ? " on" : "") + '" data-fav-id="' + p.id + '" onclick="toggleFav(' + p.id + ',event)" aria-label="Favoritar">' + (fav ? "♥" : "♡") + '</button></div>' +
      '<div class="prate"><span class="star">★</span><b>' +
        Number(p.rating || 5).toFixed(1).replace(".", ",") + '</b><span>|</span><span>+' +
        Number(p.sold || 0).toLocaleString("pt-BR") + ' vendidos</span></div>' +
      '<div class="parcelbox"><span class="ptab">🗓 Top Parcelado</span>' +
        (off ? '<div class="old">' + money(p.oldPrice) + ' <span class="off">' + off + '% OFF</span></div>' : '') +
        '<div class="bigprice">' + priceHTML(p.price) + '</div>' +
        '<div class="pinst">10x ' + money(p.price / 10) + ' sem juros</div></div>' +
      '<span class="pixoff">5% OFF pagando no Pix · ' + money(p.price * 0.95) + '</span>' +
      '<div class="paymethods"><span>Meios de pagamento</span>' +
        '<span class="pm" title="Pix">◆</span><span class="pm" title="Cartão">💳</span>' +
        '<span class="pm" title="Boleto">▦</span><span class="pm">+1</span></div>' +
      '<span class="freesel">FRETE GRÁTIS ACIMA DE ' +
        money(freeFrom()) + '</span>' +
      '<div class="shipday"><b>' + (freeShip(p) ? "Grátis" : "a partir de " + money(14.90)) +
        '</b> | Chegará ' + arrive + '</div>' +
      '<button class="shiplink" onclick="document.getElementById(\'cepBox\').style.display=\'block\';document.getElementById(\'cepInput\').focus()">Mais detalhes e formas de entrega</button>' +
      '<div id="cepBox" style="display:none;margin-top:10px"><div class="cep">' +
        '<input id="cepInput" inputmode="numeric" maxlength="9" placeholder="Digite seu CEP">' +
        '<button class="btn light" style="width:auto;margin:0;height:44px" onclick="calcCep()">Calcular</button></div>' +
        '<div id="cepResult" style="font-size:13px;margin-top:6px"></div></div>' +
      '<button class="qtyselect" onclick="openQtySelector()" aria-label="Escolher quantidade"><span>Quantidade: <b id="pdpQty">1</b></span>' +
        '<span style="color:#999">(+' + p.stock + ' disponíveis)</span>' +
        '<span class="chev">›</span></button>' +
      '<button class="btn primary" onclick="addCart(' + p.id + ', pdpQty, true)">Comprar agora</button>' +
      '<button class="btn light" onclick="addCart(' + p.id + ', pdpQty)">' + CART_PLUS_SVG + 'Adicionar ao carrinho</button>' +
      '<div class="official"><span class="oav">MT</span><span>' +
        '<span class="oname">Loja oficial <b>' + storeName + '</b> <span class="verified">✔</span></span>' +
        '<div class="osales">+' + Number(p.sold || 0).toLocaleString("pt-BR") + ' vendas</div></span></div>' +
      '<div class="perkline"><span class="pic">↩</span><span><b>Devolução grátis.</b> Você tem 30 dias a partir da data de recebimento.</span></div>' +
      '<div class="perkline"><span class="pic">🛡</span><span><b>Compra garantida.</b> Receba o produto que está esperando ou devolvemos o dinheiro.</span></div>' +
      '<button class="listlink" onclick="if(!favs().includes(' + p.id + '))toggleFav(' + p.id + ',event);else showFavToast()">🔖 Adicionar a uma lista</button>' +
    '</div>' +
    '<div class="psec"><h2>Produtos relacionados</h2><div class="relrow">' + relHTML + '</div></div>' +
    '<div class="psec"><div class="ophead"><span class="opnum">' +
        Number(p.rating || 5).toFixed(1).replace(".", ",") + '</span><span class="star">★</span>' +
        '<span class="opcount">' + Number(p.reviewsCount || 0).toLocaleString("pt-BR") + ' opiniões</span>' +
        '<span class="chev">›</span></div>' +
      '<div class="opphotos">' + opPhotos + '</div>' +
      '<p>Produto muito bem avaliado pelos compradores: qualidade, entrega rápida e ótimo custo-benefício.</p>' +
      '<div class="review"><span class="stars">★★★★★</span><p>Chegou antes do prazo, muito bem embalado. Produto exatamente como nas fotos, recomendo demais!</p><div class="who">Compra verificada · há 3 dias</div></div>' +
      '<div class="review"><span class="stars">★★★★★</span><p>Ótimo custo-benefício. Já é a segunda vez que compro nesta loja.</p><div class="who">Compra verificada · há 1 semana</div></div>' +
      '<button class="morelink" onclick="toast(\'Opiniões completas em breve\')">Ver mais opiniões ›</button></div>' +
    '<div class="psec"><h2>Detalhes do produto</h2>' +
      '<button class="assistpill" onclick="openPage(\'assistente\')">✦ Quer saber mais? Converse com nosso assistente</button>' +
      '<ul><li>Categoria: ' + esc(p.category) + '.</li><li>Condição: Novo, lacrado.</li>' +
      '<li>Garantia: 12 meses do vendedor.</li><li>Estoque: ' + p.stock + ' unidades.</li></ul>' +
      '<p>' + esc(p.description) + '</p>' +
      '<button class="morelink" onclick="this.nextElementSibling.style.display=\'block\';this.style.display=\'none\'">Ver mais detalhes ›</button>' +
      '<div style="display:none"><table class="specs">' + specsFor(p) + '</table>' +
      '<p>Enviamos em até 24h úteis após a confirmação do pagamento, com código de rastreio.</p></div>' +
      '<div class="adline">Anúncio: MT-' + p.id + '001 &nbsp;|&nbsp; <a onclick="toast(\'Denúncia registrada. Obrigado!\')" style="cursor:pointer">Denunciar</a></div></div>' +
    '<div class="psec"><div class="sellerrow"><span class="oav" style="width:52px;height:52px;flex-basis:52px;border-radius:50%;background:#f2f2f2;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px">MT</span>' +
      '<span><span class="sname">' + storeName + '</span> <span class="verified">✔</span>' +
      '<div class="sfollow">+2.400 seguidores</div></span>' +
      '<button class="followbtn" id="followBtn" onclick="toggleFollow(this)">Seguir</button></div>' +
      '<div class="replevel"><b>Vendedor Top</b> Platinum</div>' +
      '<div class="repbar"><i></i><i></i><i></i><i></i><i></i></div>' +
      '<div class="repstats"><span>+' + Number(p.sold || 0).toLocaleString("pt-BR") + ' vendas</span>' +
      '<span><span class="ok">✔</span> Bom atendimento</span>' +
      '<span><span class="ok">✔</span> Entrega no prazo</span></div></div>' +
    '<div class="psec"><h2>Perguntas e respostas</h2>' +
      '<div class="qa"><b>Tem garantia?</b><div class="a">Sim! 12 meses de garantia do vendedor e troca grátis em até 7 dias.</div></div>' +
      '<div class="qa"><b>Posso parcelar?</b><div class="a">Pode! Em até 10x sem juros no cartão, ou com 5% de desconto no Pix.</div></div></div>' +
    '</div>';
  go("product");
}
function shareProduct(){
  const url = location.href;
  if (navigator.share) navigator.share({title: currentProduct ? currentProduct.name : "Mercado Top", url}).catch(()=>{});
  else if (navigator.clipboard) navigator.clipboard.writeText(url).then(()=>toast("Link copiado!"));
  else toast(url);
}
function toggleFollow(btn){
  const on = btn.textContent === "Seguir";
  btn.textContent = on ? "Seguindo" : "Seguir";
  btn.style.background = on ? "#e3edfb" : "#3483fa";
  btn.style.color = on ? "#3483fa" : "#fff";
  toast(on ? "Você agora segue a Mercado Top" : "Você deixou de seguir a loja");
}
function swapPhoto(el, src, idx){
  $("pdpImg").src = src;
  const gc = $("gCount"); if (gc && idx !== undefined)
    gc.textContent = (idx + 1) + " / " + el.parentNode.children.length;
  [...el.parentNode.children].forEach(t => t.classList.remove("on"));
  el.classList.add("on");
}
function pdpChangeQty(d){
  pdpQty = Math.max(1, Math.min(currentProduct.stock || 99, pdpQty + d));
  $("pdpQty").textContent = pdpQty;
}
function openQtySelector(){
  const max=Math.min(currentProduct.stock||99,12);
  openModal("<h3>Quantidade</h3>"+Array.from({length:max},(_,i)=>i+1).map(n=>
    '<button class="qtyopt'+(n===pdpQty?" on":"")+'" onclick="setPdpQty('+n+')">'+n+
    (n===1?" unidade":" unidades")+(n===pdpQty?'<span style="margin-left:auto">✓</span>':"")+"</button>").join("")+
    ((currentProduct.stock||0)>12?'<p style="color:#999;font-size:13px;margin-top:10px">+'+currentProduct.stock+' disponíveis em estoque</p>':""));
}
function setPdpQty(n){ pdpQty=n; const el=$("pdpQty"); if(el)el.textContent=n; closeModal(); }
function calcCep(){
  const cep = $("cepInput").value.replace(/\D/g, "");
  if (cep.length !== 8) return toast("Digite um CEP válido com 8 dígitos.");
  const p = currentProduct;
  const f = freightQuote(cep, p.price * pdpQty);
  checkout.cep = cep; localStorage.setItem("mt_cep", cep);
  $("cepResult").innerHTML = '<span class="ship">' + (f.free ? "Frete grátis" :
    "Frete " + money(f.price)) + "</span> · " + esc(f.region) +
    " · prazo estimado de " + f.eta + " para " + fmtCep(cep) +
    (f.free ? "" : "<br>Frete grátis em compras a partir de " + money(freeFrom()) + ".");
}

/* ===== Carrinho ===== */
function saveCart(){ localStorage.setItem("mt_cart", JSON.stringify(cart)); updateBadge(); }
function updateBadge(){
  const n = cart.reduce((a, i) => a + i.qty, 0);
  $("cartBadge").style.display = n ? "flex" : "none";
  $("cartBadge").textContent = n;
  const b2=$("cartBadge2"); if(b2){ b2.style.display=n?"flex":"none"; b2.textContent=n; }
}
function addCart(id, qty, buyNow, btn){
  qty = qty || 1;
  const item = cart.find(i => i.id === id);
  if (item) item.qty += qty; else cart.push({ id, qty });
  saveCart(); toast("Adicionado ao carrinho 🛒");
  if(btn){ const old=btn.innerHTML; btn.classList.add("added"); btn.innerHTML="✓";
    setTimeout(()=>{btn.classList.remove("added");btn.innerHTML=old;},1100); }
  if (buyNow) openCart();
}
function changeQty(id, d){
  const item = cart.find(i => i.id === id); if (!item) return;
  item.qty += d;
  if (item.qty < 1) cart = cart.filter(i => i.id !== id);
  saveCart(); openCart();
}
function removeItem(id){ cart = cart.filter(i => i.id !== id); saveCart(); openCart(); }
function cartTotals(){
  let subtotal = 0, count = 0;
  cart.forEach(i => { const p = store.products.find(x => x.id === i.id);
    if (p) { subtotal += p.price * i.qty; count += i.qty; } });
  let freight = subtotal ? freightQuote(checkout.cep, subtotal) : null;
  const cp = couponCalc(subtotal);
  if (cp.freeShipping && freight) freight = { ...freight, price: 0, free: true };
  const shipping = freight ? freight.price : 0;
  return { subtotal, shipping, freight, coupon: cp.discount, couponObj: cp.coupon,
    total: Math.max(0,subtotal+shipping-cp.discount), count };
}
function summaryHTML(btnLabel, onclick){
  const t = cartTotals();
  return '<div class="panel summary"><h2>Resumo da compra</h2>' +
    '<div class="line"><span>Produtos (' + t.count + ")</span><span>" + money(t.subtotal) + "</span></div>" +
    (t.coupon?'<div class="line"><span>Cupom '+esc(t.couponObj?t.couponObj.code:"")+'</span><span class="free">-'+money(t.coupon)+"</span></div>":"")+
    freightLineHTML(t) +
    '<div class="line total"><span>Total' + (t.freight ? "" : " sem frete") + '</span><span>' + money(t.total) + "</span></div>" +
    '<div style="font-size:14px;color:var(--muted)">em até 10x de ' + money(t.total / 10) +
      " sem juros<br>ou " + money(t.total * 0.95) + " no Pix (5% OFF)</div>" +
    '<button class="btn primary" onclick="' + onclick + '">' + btnLabel + "</button></div>";
}
function openCart(){
  if (!cart.length) {
    $("cartView").innerHTML = '<div class="panel empty"><div class="big">🛒</div>' +
      "<h2>Seu carrinho está vazio</h2><p>Adicione produtos para começar a comprar.</p>" +
      '<button class="btn primary" style="max-width:320px;margin:18px auto 0" onclick="go(\'home\')">' +
      "Ver ofertas</button></div>";
    return go("cart");
  }
  const rows = cart.map(i => {
    const p = store.products.find(x => x.id === i.id); if (!p) return "";
    return '<div class="cartitem"><img src="' + esc(productPhoto(p)) + '" alt="">' +
      '<div class="info"><h4>' + esc(p.name) + "</h4>" +
      '<div class="ship" style="margin-top:5px">' + (freeShip(p) ? "Frete grátis" :
        "Frete calculado pelo CEP") + "</div>" +
      '<div class="acts"><button onclick="removeItem(' + p.id + ')">Excluir</button>' +
      '<button onclick="openProduct(' + p.id + ')">Ver produto</button></div></div>' +
      '<div class="right"><span class="qty"><button onclick="changeQty(' + p.id + ',-1)">−</button>' +
      "<span>" + i.qty + '</span><button onclick="changeQty(' + p.id + ',1)">+</button></span>' +
      '<div style="font-size:19px;margin-top:10px">' + money(p.price * i.qty) + "</div></div></div>";
  }).join("");
  const t = cartTotals();
  const cepBox = '<div class="panel" style="margin-top:16px"><h2>Calcular frete</h2>' +
    '<div class="cep"><input id="cartCep" inputmode="numeric" maxlength="9" placeholder="Digite seu CEP" value="' +
    esc(fmtCep(checkout.cep)) + '">' +
    '<button class="btn light" style="width:auto;margin:0;height:44px" onclick="calcCartCep()">Calcular</button></div>' +
    '<div id="cartCepResult" style="font-size:14px">' + (t.freight
      ? '<span class="ship">' + (t.freight.free ? "Frete grátis" : "Frete " + money(t.freight.price)) +
        "</span> · " + esc(t.freight.region) + " · prazo estimado de " + t.freight.eta
      : "Frete grátis em compras a partir de " + money(freeFrom()) + ".") + "</div></div>";
  $("cartView").innerHTML = '<div class="crumb"><b>Carrinho</b></div><div class="twocol">' +
    '<div><div class="panel"><h2>Produtos</h2>' + rows + "</div>" + cepBox + "</div>" +
    summaryHTML("Continuar compra", "startCheckout()") + "</div>";
  go("cart");
}

function calcCartCep(){
  const cep = $("cartCep").value.replace(/\D/g, "");
  if (cep.length !== 8) return toast("Digite um CEP válido com 8 dígitos.");
  checkout.cep = cep; localStorage.setItem("mt_cep", cep);
  openCart();
}

/* ===== Checkout em etapas ===== */
function startCheckout(){ if (!requireAccount()) return; if (!checkout.name && currentUser) checkout.name = currentUser.name; checkout.step = 1; renderCheckout(); go("checkout"); }
function stepsHTML(){
  const names = ["Entrega", "Pagamento", "Revisão"];
  return '<div class="steps">' + names.map((n, i) =>
    '<div class="step ' + (checkout.step === i + 1 ? "on" : checkout.step > i + 1 ? "done" : "") +
    '">' + (checkout.step > i + 1 ? "✓ " : (i + 1) + ". ") + n + "</div>").join("") + "</div>";
}
function renderCheckout(){
  let body = "";
  if (checkout.step === 1) {
    body = '<div class="panel"><h2>Dados de entrega</h2>' +
      '<label>Nome completo</label><input id="ckName" value="' + esc(checkout.name) + '" placeholder="Seu nome">' +
      '<div class="row"><div><label>CEP</label><input id="ckCep" maxlength="9" inputmode="numeric" value="' +
        esc(fmtCep(checkout.cep)) + '" placeholder="00000-000" oninput="updateCheckoutFreight()"></div>' +
      '<div><label>Cidade / UF</label><input id="ckCity" value="' + esc(checkout.city) +
        '" placeholder="Cidade - UF"></div></div>' +
      '<label>Endereço (rua, número, complemento)</label><input id="ckAddr" value="' +
        esc(checkout.address) + '" placeholder="Rua, número, bairro">' +
      '<div class="notice" id="ckFreight">' + checkoutFreightText() + '</div>' +
      '<button class="btn primary" onclick="checkoutStep(2)">Continuar para o pagamento</button></div>';
  } else if (checkout.step === 2) {
    const t = cartTotals();
    const opts = [
      ["pix", "⚡", "Pix", money(t.total*(1-pixPct()/100)) + " · "+pixPct()+"% de desconto · aprovação imediata"],
      ["credito", "💳", "Cartão de crédito", "em até 10x de " + money(t.total / 10) + " sem juros"],
      ["debito", "🏦", "Cartão de débito", money(t.total) + " · débito na hora"],
      ["boleto", "🧾", "Boleto bancário", money(t.total) + " · compensação em 1-2 dias úteis"]
    ];
    body = '<div class="panel"><h2>Como você quer pagar?</h2>' + opts.map(o =>
      '<label class="payopt ' + (checkout.pay === o[0] ? "on" : "") + '">' +
      '<input type="radio" name="pay" ' + (checkout.pay === o[0] ? "checked" : "") +
      ' onchange="checkout.pay=\'' + o[0] + '\';renderCheckout()">' +
      '<span class="ic">' + o[1] + "</span><span><b>" + o[2] + "</b><span>" + o[3] + "</span></span></label>").join("") +
      '<button class="btn primary" onclick="checkoutStep(3)">Revisar compra</button>' +
      '<button class="btn light" onclick="checkoutStep(1)">Voltar</button></div>';
  } else {
    const t = cartTotals();
    const payNames = { pix: "Pix ("+pixPct()+"% OFF)", credito: "Cartão de crédito", debito: "Cartão de débito", boleto: "Boleto" };
    const finalTotal = checkout.pay === "pix" ? t.total*(1-pixPct()/100) : t.total;
    body = '<div class="panel"><h2>Revise sua compra</h2>' +
      cart.map(i => { const p = store.products.find(x => x.id === i.id); if (!p) return "";
        return '<div class="cartitem"><img src="' + esc(productPhoto(p)) + '" alt="">' +
          '<div class="info"><h4>' + esc(p.name) + '</h4><div style="color:var(--muted);font-size:14px">' +
          "Quantidade: " + i.qty + '</div></div><div class="right"><b>' +
          money(p.price * i.qty) + "</b></div></div>"; }).join("") +
      '<div style="margin-top:16px;line-height:1.8;font-size:15px">' +
      "📍 <b>Entrega:</b> " + esc(checkout.name || "—") + " · " + esc(checkout.address || "—") +
      ", " + esc(checkout.city || "—") + " · CEP " + esc(checkout.cep || "—") + "<br>" +
      "🚚 <b>Frete:</b> " + (t.freight ? (t.freight.free ? "Grátis" : money(t.freight.price)) +
        " · " + esc(t.freight.region) + " · prazo estimado de " + t.freight.eta : "a calcular") + "<br>" +
      "💳 <b>Pagamento:</b> " + payNames[checkout.pay] + "<br>" +
      "🧾 <b>Total:</b> " + money(finalTotal) +
      (checkout.pay === "credito" ? " em até 10x de " + money(finalTotal / 10) + " sem juros" : "") + "</div>" +
      '<button class="btn green" onclick="payWithMercadoPago()">Pagar com Mercado Pago</button>' +
      '<button class="btn light" onclick="checkoutStep(2)">Voltar</button>' +
      '<p style="font-size:13px;color:var(--muted);margin-top:12px;text-align:center">' +
      "🔒 Pagamento processado com segurança pelo Mercado Pago — você não precisa ter conta " +
      "nem aplicativo do Mercado Pago: pague como convidado com cartão, Pix ou boleto. " +
      "Nenhum dado de cartão é coletado nesta loja.</p></div>";
  }
  $("checkoutView").innerHTML = '<div class="crumb"><b>Finalizar compra</b></div>' + stepsHTML() +
    '<div class="twocol"><div>' + body + "</div>" +
    summaryHTML("Voltar ao carrinho", "openCart()") + "</div>";
}
function checkoutFreightText(){
  const t = cartTotals();
  if (!t.freight) return "🚚 Informe o CEP para calcular o frete e o prazo de entrega. Frete grátis a partir de " + money(freeFrom()) + ".";
  const f = t.freight;
  return "🚚 Frete: <b>" + (f.free ? "Grátis" : money(f.price)) + "</b> · " + esc(f.region) +
    " · prazo estimado de " + f.eta + " após a confirmação do pagamento.";
}
function updateCheckoutFreight(){
  const cep = $("ckCep").value.replace(/\D/g, "");
  if (cep.length === 8) { checkout.cep = cep; localStorage.setItem("mt_cep", cep); }
  const el = $("ckFreight"); if (el) el.innerHTML = checkoutFreightText();
  // Atualiza o resumo lateral sem perder os campos digitados.
  const summary = document.querySelector("#checkoutView .summary");
  if (summary) summary.outerHTML = summaryHTML("Voltar ao carrinho", "openCart()");
}
function checkoutStep(n){
  if (checkout.step === 1 && n === 2) {
    checkout.name = $("ckName").value.trim(); checkout.cep = $("ckCep").value.replace(/\D/g, ""); localStorage.setItem("mt_cep", checkout.cep);
    checkout.city = $("ckCity").value.trim(); checkout.address = $("ckAddr").value.trim();
    if (!checkout.name || checkout.cep.replace(/\D/g, "").length !== 8 || !checkout.address)
      return toast("Preencha nome, CEP válido e endereço para continuar.");
  }
  checkout.step = n; renderCheckout(); window.scrollTo({ top: 0 });
}
async function payWithMercadoPago(){
  if (!requireAccount()) return;
  if (!freightQuote(checkout.cep, 0)) { toast("Informe um CEP válido para calcular o frete."); checkout.step = 1; renderCheckout(); return; }
  const t = cartTotals();
  const finalTotal = Math.round((checkout.pay === "pix" ? t.total*(1-pixPct()/100) : t.total) * 100) / 100;
  const items = cart.map(i => { const p = store.products.find(x => x.id === i.id);
    return p ? { id: p.id, title: p.name, qty: i.qty, unit_price: p.price } : null; }).filter(Boolean);
  toast("Gerando pagamento seguro…");
  const r = await fetch(API_BASE + "/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + userToken },
    body: JSON.stringify({ items, total: finalTotal, email: currentUser.email,
      cep: checkout.cep, pay: checkout.pay,
      coupon: localStorage.getItem("mt_coupon") || "",
      name: checkout.name, address: checkout.address, city: checkout.city,
      return_url: location.origin + location.pathname })
  }).catch(() => null);
  const data = r ? await r.json().catch(() => ({})) : {};
  if (r && r.ok && data.init_point) {
    // Guarda o pedido e vai ao checkout do Mercado Pago na mesma aba.
    // A compra só é confirmada depois, com o status real consultado na API.
    localStorage.setItem("mt_last_order", JSON.stringify(
      { id: data.order_id, token: data.order_token }));
    toast("Redirecionando para o pagamento seguro…");
    location.href = data.init_point;
    return;
  }
  if (data.error === "login_required") { userToken = ""; currentUser = null;
    localStorage.removeItem("mt_user_token"); localStorage.removeItem("mt_user");
    renderUserArea(); return requireAccount(); }
  if (data.error === "mp_not_configured") {
    // Fallback opcional: link fixo só se o admin ativar explicitamente.
    const link = (store.settings.mercadoPagoLink || "").trim();
    if (store.settings.useFixedLink && link) {
      window.open(link, "_blank", "noopener");
      return showOrderMessage("⏳", "Pagamento iniciado",
        "Conclua o pagamento na aba aberta. Assim que ele for aprovado, " +
        "você receberá a confirmação da compra.");
    }
    return openModal("<h2>Pagamento em liberação</h2><p style='line-height:1.6'>" +
      "O pagamento online está em liberação. Em breve você pagará aqui com Pix, cartão de crédito, " +
      "débito ou boleto pelo Mercado Pago, já com o valor exato da sua compra.</p>" +
      '<button class="btn primary" onclick="closeModal()">Entendi</button>');
  }
  toast(data.message || "Não foi possível iniciar o pagamento. Tente de novo.");
}
function showOrderMessage(icon, title, text, extraBtn){
  $("checkoutView").innerHTML = '<div class="panel success"><div class="big">' + icon + "</div>" +
    "<h2>" + esc(title) + "</h2><p>" + esc(text) + "</p>" + (extraBtn || "") +
    '<button class="btn primary" style="max-width:340px;margin:22px auto 0" onclick="go(\'home\')">' +
    "Continuar comprando</button></div>";
  go("checkout");
}
/* Volta do Mercado Pago: NUNCA confirmar só pelo retorno (query params).
   Consulta o status real do pedido na API até aprovar/recusar ou ~2 min. */
let orderPollTimer = null;
async function checkOrderReturn(){
  const q = new URLSearchParams(location.search);
  let pedido = q.get("pedido"), t = q.get("t") || "";
  if (!pedido) {
    try { const last = JSON.parse(localStorage.getItem("mt_last_order") || "null");
      if (last && q.get("retorno")) { pedido = last.id; t = last.token || ""; } } catch(e) {}
  }
  if (!pedido) return;
  history.replaceState(null, "", location.pathname);
  const deadline = Date.now() + 2 * 60 * 1000;
  const poll = async () => {
    const r = await fetch(API_BASE + "/api/order/" + encodeURIComponent(pedido) +
      (t ? "?t=" + encodeURIComponent(t) : ""),
      { headers: userToken ? { Authorization: "Bearer " + userToken } : {} }).catch(() => null);
    const data = r ? await r.json().catch(() => ({})) : {};
    const order = data.order;
    if (order && order.status === "paid") {
      cart = []; saveCart(); localStorage.removeItem("mt_last_order");
      return showOrderMessage("✅", "Compra confirmada!",
        "Pagamento aprovado no pedido " + order.id + " (" + money(order.total) + "). " +
        "Sua compra já está a caminho e você receberá as informações de entrega em breve.");
    }
    if (order && order.status === "failed") {
      localStorage.removeItem("mt_last_order");
      return showOrderMessage("❌", "Pagamento não aprovado",
        "O pagamento do pedido " + order.id + " não foi aprovado e nenhuma compra foi confirmada. " +
        "Confira os dados ou tente outra forma de pagamento.",
        '<button class="btn green" style="max-width:340px;margin:22px auto 0" ' +
        'onclick="startCheckout()">Tentar de novo</button>');
    }
    // pending (Pix/boleto aguardando, ou webhook ainda não chegou)
    const waiting = order
      ? "Pedido " + order.id + " aguardando confirmação do pagamento (" + money(order.total) + "). " +
        "Se você pagou com Pix ou boleto, a confirmação pode levar alguns instantes. " +
        "Não feche esta página — estamos confirmando com o Mercado Pago."
      : "Estamos confirmando seu pagamento com o Mercado Pago. Aguarde um instante.";
    showOrderMessage("⏳", "Confirmando pagamento…", waiting);
    if (Date.now() < deadline) orderPollTimer = setTimeout(poll, 4000);
    else showOrderMessage("⏳", "Pagamento em confirmação",
      "Ainda não recebemos a confirmação final do Mercado Pago. Se você já pagou " +
      "(Pix/boleto), aguarde alguns minutos e verifique seu e-mail. " +
      "A compra só será confirmada após a aprovação do pagamento.");
  };
  poll();
}

/* ===== Administrador ===== */
async function loadAdminStore(){
  const r = await fetch(API_BASE + "/api/admin/store", { headers: { Authorization: "Bearer " + token } }).catch(() => null);
  if (r && r.ok) { const data = await r.json().catch(() => null); if (data) store = data; }
}
function openAdmin(){
  if (token) return loadAdminStore().then(() => adminPanel("produtos"));
  const setup = store && !store.adminConfigured;
  openModal("<h2>" + (setup ? "Primeiro acesso do administrador" : "Entrar como administrador") + "</h2>" +
    (setup ? "<p style='margin-bottom:8px;color:var(--muted)'>Defina sua senha para ativar o painel.</p>" : "") +
    '<label>E-mail</label><input id="admEmail" type="email" autocomplete="username">' +
    '<label>Senha</label><input id="admPass" type="password" autocomplete="current-password">' +
    '<button class="btn primary" onclick="doLogin(' + (setup ? "true" : "false") + ')">' +
    (setup ? "Definir senha e entrar" : "Entrar") + "</button>");
}
async function doLogin(setup){
  const r = await fetch(API_BASE + (setup ? "/api/setup" : "/api/login"), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: $("admEmail").value, password: $("admPass").value })
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return toast(data.error || "Não foi possível entrar.");
  token = data.token; localStorage.setItem("mt_token", token);
  if (store) store.adminConfigured = true;
  toast("Bem-vindo, administrador!"); loadAdminStore().then(() => adminPanel("produtos"));
}
async function doLogout(){
  await fetch(API_BASE + "/api/logout", { method: "POST",
    headers: { Authorization: "Bearer " + token } }).catch(() => {});
  token = ""; localStorage.removeItem("mt_token"); closeModal(); toast("Sessão encerrada.");
}
async function saveStore(){
  const r = await fetch(API_BASE + "/api/store", {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ settings: store.settings, banners: store.banners, products: store.products })
  });
  if (r.status === 401) { token = ""; localStorage.removeItem("mt_token");
    toast("Sessão expirada. Entre de novo."); return openAdmin(); }
  if (!r.ok) return toast("Erro ao salvar.");
  restoreUser(); applySettings(); renderNav(); renderCarousel(); renderCats(); render();
  toast("Salvo com sucesso ✅");
}
let adminFilter={q:"",cat:""}, adminSelected=new Set();
function ensureAdminDefaults(){
  const s=store.settings;
  if(!Array.isArray(s.coupons)) s.coupons=[{code:"TOP10",type:"percent",value:10,active:true,description:"10% OFF nos produtos do carrinho."}];
  if(!s.freight) s.freight={freeFrom:s.freeShippingFrom!=null?s.freeShippingFrom:199,regions:JSON.parse(JSON.stringify(FREIGHT_DEFAULTS))};
  if(!Array.isArray(s.promoSliders)) s.promoSliders=[];
  if(s.pixDiscountPct==null) s.pixDiscountPct=5;
  (store.banners||[]).forEach((b,i)=>{ if(b.active==null)b.active=true; if(b.order==null)b.order=i; });
}
function adminPanel(tab){
  ensureAdminDefaults();
  const tabs=[["pedidos","Pedidos"],["produtos","Produtos"],["banners","Banners/Slider"],
    ["sliders","Promoções"],["cupons","Cupons"],["frete","Frete"],["loja","Loja e layout"]];
  let body="<h2>Painel do administrador — controle total</h2><div class='tabs'>"+
    tabs.map(t=>'<button class="'+(t[0]===tab?"on":"")+'" onclick="adminPanel(\''+t[0]+'\')">'+t[1]+"</button>").join("")+
    '<button onclick="doLogout()">Sair</button></div>';
  if(tab==="pedidos"){
    body+='<div id="adminOrders"><p style="color:var(--muted)">Carregando pedidos…</p></div>';
    setTimeout(loadAdminOrders,0);
  } else if(tab==="produtos"){
    const cats=[...new Set(store.products.map(p=>p.category))].sort();
    const list=store.products.filter(p=>
      (!adminFilter.cat||p.category===adminFilter.cat)&&
      (!adminFilter.q||(p.name+" "+p.category+" "+p.id).toLowerCase().includes(adminFilter.q.toLowerCase())));
    body+='<button class="btn primary" onclick="editProduct(0)">+ Adicionar produto</button>'+
      '<div class="row"><div><label>Buscar (nome/categoria/ID)</label><input id="admQ" value="'+esc(adminFilter.q)+'" oninput="adminFilter.q=this.value;adminPanel(\'produtos\');var e=document.getElementById(\'admQ\');e.focus();e.setSelectionRange(e.value.length,e.value.length)"></div>'+
      '<div><label>Categoria</label><select id="admCat" onchange="adminFilter.cat=this.value;adminPanel(\'produtos\')"><option value="">Todas ('+store.products.length+')</option>'+
      cats.map(c=>'<option '+(adminFilter.cat===c?"selected":"")+' value="'+esc(c)+'">'+esc(c)+"</option>").join("")+"</select></div></div>"+
      '<div class="bulkbar"><b>Edição em massa</b> <span style="color:var(--muted)">('+adminSelected.size+' selecionados · '+list.length+' na lista)</span>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">'+
      '<button onclick="bulkSelect(true)">Selecionar lista</button><button onclick="bulkSelect(false)">Limpar seleção</button></div>'+
      '<label>Ação</label><select id="bulkAction">'+
      '<option value="pricePct">Preço: ajustar % (ex.: 10 ou -10)</option>'+
      '<option value="priceSet">Preço: definir valor R$</option>'+
      '<option value="costSet">Custo: definir valor R$</option>'+
      '<option value="oldPct">Preço antigo: ajustar %</option>'+
      '<option value="stockSet">Estoque: definir quantidade</option>'+
      '<option value="category">Categoria: definir</option>'+
      '<option value="badgeAdd">Etiqueta: adicionar</option>'+
      '<option value="badgeRemove">Etiqueta: remover</option>'+
      '<option value="activeOn">Ativar produtos</option><option value="activeOff">Desativar produtos</option>'+
      '<option value="delete">Excluir produtos</option></select>'+
      '<label>Valor</label><input id="bulkValue" placeholder="Ex.: 10, 49.90, Casa, PROMOÇÃO">'+
      '<button class="btn primary" onclick="applyBulk()">Aplicar aos selecionados</button></div>'+
      list.slice(0,300).map(p=>
        '<div class="prodrow"><input type="checkbox" '+(adminSelected.has(p.id)?"checked":"")+
        ' onchange="bulkToggle('+p.id+',this.checked)"><img src="'+esc(productPhoto(p))+'" alt="">'+
        '<span style="flex:1;min-width:0"><b>'+esc(p.name)+"</b><br>"+money(p.price)+
        (p.cost!=null?" · custo "+money(p.cost):"")+" · "+esc(p.category)+" · estoque "+p.stock+
        (p.active===false?" · <b>desativado</b>":"")+"<br>"+badgesHTML(p)+"</span>"+
        '<button onclick="editProduct('+p.id+')">Editar</button></div>').join("")+
      (list.length>300?'<p style="color:var(--muted)">Mostrando 300 de '+list.length+'. Use busca/categoria para refinar (selecionar lista pega todos).</p>':"");
  } else if(tab==="loja"){
    const s=store.settings;
    body+='<label>Nome da loja</label><input id="sName" value="'+esc(s.storeName)+'">'+
      '<label>Logo (URL da imagem)</label><input id="sLogo" value="'+esc(s.logoUrl||"")+'">'+
      (s.logoUrl?'<img src="'+esc(s.logoUrl)+'" style="height:56px;margin:8px 0;border-radius:8px">':"")+
      '<div class="row"><div><label>Cor primária</label><input id="sPrimary" type="color" value="'+esc(s.primaryColor||"#ffe600")+'"></div>'+
      '<div><label>Cor secundária</label><input id="sSecondary" type="color" value="'+esc(s.secondaryColor||"#3483fa")+'"></div></div>'+
      '<label>Anúncio do topo</label><input id="sAnnounce" value="'+esc(s.announcement||"")+'">'+
      '<label>Título principal (hero)</label><input id="sHeroTitle" value="'+esc(s.heroTitle||"")+'">'+
      '<label>Subtítulo</label><input id="sHeroSub" value="'+esc(s.heroSubtitle||"")+'">'+
      '<label>Texto do rodapé</label><textarea id="sFooter">'+esc(s.footerText||"")+"</textarea>"+
      '<div class="row"><div><label>Desconto Pix (%)</label><input id="sPix" type="number" step="0.1" value="'+(s.pixDiscountPct!=null?s.pixDiscountPct:5)+'"></div>'+
      '<div><label>E-mail remetente (Brevo)</label><input id="sEmailFrom" value="'+esc(s.emailFrom||"")+'" placeholder="supoorte.kwify@gmail.com"></div></div>'+
      '<label>Link de pagamento Mercado Pago (fallback)</label><input id="sMpLink" type="url" value="'+esc(s.mercadoPagoLink||"")+'">'+
      '<label style="display:flex;gap:8px;align-items:center"><input id="sUseFixed" type="checkbox" style="width:auto" '+(s.useFixedLink?"checked":"")+'> Usar link fixo como alternativa</label>'+
      '<button class="btn primary" onclick="saveSettings()">Salvar loja e layout</button>';
  } else if(tab==="banners"){
    body+='<p style="color:var(--muted);line-height:1.6">Slider principal da home. Link: vazio = ofertas · <b>categoria:Casa</b> · <b>produto:123</b> · URL completa.</p>'+
      store.banners.map((b,i)=>
      "<h3 style='margin:14px 0 2px'>Banner "+(i+1)+"</h3>"+
      '<label>Título</label><input id="bTitle'+i+'" value="'+esc(b.title||"")+'">'+
      '<label>Subtítulo</label><input id="bSub'+i+'" value="'+esc(b.subtitle||"")+'">'+
      '<label>Imagem (URL)</label><input id="bImg'+i+'" value="'+esc(b.image||"")+'">'+
      (b.image?'<img src="'+esc(b.image)+'" style="width:100%;max-height:140px;object-fit:cover;border-radius:10px;margin:6px 0">':"")+
      '<div class="row"><div><label>Link</label><input id="bLink'+i+'" value="'+esc(b.link||"")+'" placeholder="categoria:Casa"></div>'+
      '<div><label>Texto do botão</label><input id="bCta'+i+'" value="'+esc(b.cta||"Aproveitar agora")+'"></div></div>'+
      '<div class="row"><div><label>Ordem</label><input id="bOrder'+i+'" type="number" value="'+(b.order!=null?b.order:i)+'"></div>'+
      '<div><label style="display:flex;gap:8px;align-items:center;margin-top:28px"><input id="bActive'+i+'" type="checkbox" style="width:auto" '+(b.active!==false?"checked":"")+'> Ativo</label></div></div>'+
      '<div style="display:flex;gap:8px"><button onclick="moveBanner('+i+',-1)">↑ Subir</button><button onclick="moveBanner('+i+',1)">↓ Descer</button>'+
      '<button onclick="deleteBanner('+i+')">Excluir banner</button></div>').join("")+
      '<button class="btn light" onclick="addBanner()">+ Adicionar banner</button>'+
      '<button class="btn primary" onclick="saveBanners()">Salvar banners</button>';
  } else if(tab==="sliders"){
    const cats=[...new Set(store.products.map(p=>p.category))].sort();
    body+='<p style="color:var(--muted);line-height:1.6">Sliders de promoções na home. Escolha uma categoria <b>ou</b> IDs de produtos (separados por vírgula) na ordem desejada.</p>'+
      store.settings.promoSliders.map((sl,i)=>
      "<h3 style='margin:14px 0 2px'>Slider "+(i+1)+"</h3>"+
      '<label>Título</label><input id="slTitle'+i+'" value="'+esc(sl.title||"")+'" placeholder="Promoções de Casa">'+
      '<label>Categoria</label><select id="slCat'+i+'"><option value="">— usar IDs / maiores descontos —</option>'+
      cats.map(c=>'<option '+(sl.category===c?"selected":"")+' value="'+esc(c)+'">'+esc(c)+"</option>").join("")+"</select>"+
      '<label>IDs dos produtos (opcional, ordem = exibição)</label><textarea id="slIds'+i+'" rows="2" placeholder="2501, 2502, 2600">'+
      esc(Array.isArray(sl.productIds)?sl.productIds.join(", "):(sl.productIds||""))+"</textarea>"+
      '<div class="row"><div><label>Quantidade</label><input id="slLimit'+i+'" type="number" value="'+(sl.limit||12)+'"></div>'+
      '<div><label>Ordem</label><input id="slOrder'+i+'" type="number" value="'+(sl.order!=null?sl.order:i)+'"></div></div>'+
      '<label style="display:flex;gap:8px;align-items:center"><input id="slActive'+i+'" type="checkbox" style="width:auto" '+(sl.active!==false?"checked":"")+'> Ativo</label>'+
      '<button onclick="deleteSlider('+i+')">Excluir slider</button>').join("")+
      '<button class="btn light" onclick="addSlider()">+ Adicionar slider de promoções</button>'+
      '<button class="btn primary" onclick="saveSliders()">Salvar sliders</button>';
  } else if(tab==="cupons"){
    body+=store.settings.coupons.map((c,i)=>
      "<h3 style='margin:14px 0 2px'>Cupom "+(i+1)+"</h3>"+
      '<div class="row"><div><label>Código</label><input id="cpCode'+i+'" value="'+esc(c.code||"")+'"></div>'+
      '<div><label>Tipo</label><select id="cpType'+i+'">'+
      [["percent","% de desconto"],["fixed","R$ de desconto"],["freeShipping","Frete grátis"]]
        .map(o=>'<option value="'+o[0]+'" '+(c.type===o[0]?"selected":"")+">"+o[1]+"</option>").join("")+"</select></div></div>"+
      '<div class="row"><div><label>Valor (% ou R$)</label><input id="cpValue'+i+'" type="number" step="0.01" value="'+(c.value||0)+'"></div>'+
      '<div><label>Compra mínima R$ (0 = sem mínimo)</label><input id="cpMin'+i+'" type="number" step="0.01" value="'+(c.minSubtotal||0)+'"></div></div>'+
      '<label>Descrição</label><input id="cpDesc'+i+'" value="'+esc(c.description||"")+'">'+
      '<label style="display:flex;gap:8px;align-items:center"><input id="cpActive'+i+'" type="checkbox" style="width:auto" '+(c.active!==false?"checked":"")+'> Ativo</label>'+
      '<button onclick="deleteCoupon('+i+')">Excluir cupom</button>').join("")+
      '<button class="btn light" onclick="addCoupon()">+ Adicionar cupom</button>'+
      '<button class="btn primary" onclick="saveCoupons()">Salvar cupons</button>';
  } else if(tab==="frete"){
    const f=store.settings.freight;
    body+='<label>Frete grátis a partir de (R$, 0 = nunca)</label><input id="frFree" type="number" step="0.01" value="'+(f.freeFrom!=null?f.freeFrom:199)+'">'+
      Object.keys(FREIGHT_DEFAULTS).map(k=>{ const r=(f.regions&&f.regions[k])||FREIGHT_DEFAULTS[k];
      return "<h3 style='margin:14px 0 2px'>"+esc(FREIGHT_DEFAULTS[k].label)+"</h3>"+
      '<div class="row"><div><label>Preço R$</label><input id="frPrice_'+k+'" type="number" step="0.01" value="'+r.price+'"></div>'+
      '<div><label>Prazo</label><input id="frEta_'+k+'" value="'+esc(r.eta||"")+'"></div></div>'+
      '<label>Nome da região</label><input id="frLabel_'+k+'" value="'+esc(r.label||"")+'">'; }).join("")+
      '<button class="btn primary" onclick="saveFreight()">Salvar frete</button>';
  }
  openModal(body);
}
