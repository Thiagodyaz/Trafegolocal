function bulkToggle(id,on){ if(on)adminSelected.add(id); else adminSelected.delete(id); }
function bulkSelect(all){
  if(!all){ adminSelected.clear(); return adminPanel("produtos"); }
  store.products.filter(p=>(!adminFilter.cat||p.category===adminFilter.cat)&&
    (!adminFilter.q||(p.name+" "+p.category+" "+p.id).toLowerCase().includes(adminFilter.q.toLowerCase())))
    .forEach(p=>adminSelected.add(p.id));
  adminPanel("produtos");
}
function applyBulk(){
  const action=$("bulkAction").value, raw=$("bulkValue").value.trim(), num=Number(raw.replace(",","."));
  const targets=store.products.filter(p=>adminSelected.has(p.id));
  if(!targets.length) return toast("Selecione pelo menos um produto.");
  if(action==="delete"&&!confirm("Excluir "+targets.length+" produtos?")) return;
  targets.forEach(p=>{
    if(action==="pricePct") p.price=Math.max(0,Math.round(p.price*(1+num/100)*100)/100);
    else if(action==="priceSet") p.price=Math.max(0,num||0);
    else if(action==="costSet") p.cost=raw===""?null:num;
    else if(action==="oldPct") p.oldPrice=Math.max(0,Math.round((p.oldPrice||p.price)*(1+num/100)*100)/100);
    else if(action==="stockSet") p.stock=Math.max(0,parseInt(num)||0);
    else if(action==="category"&&raw) p.category=raw;
    else if(action==="badgeAdd"&&raw){ p.badges=[...new Set([...(p.badges||[]),raw])]; }
    else if(action==="badgeRemove"){ p.badges=(p.badges||[]).filter(b=>b.toLowerCase()!==raw.toLowerCase());
      if(p.badge&&p.badge.toLowerCase()===raw.toLowerCase()) delete p.badge; }
    else if(action==="activeOn") p.active=true;
    else if(action==="activeOff") p.active=false;
  });
  if(action==="delete"){ store.products=store.products.filter(p=>!adminSelected.has(p.id)); adminSelected.clear(); }
  saveStore(); adminPanel("produtos");
}
function readBanners(){ store.banners=store.banners.map((b,i)=>({id:b.id||Date.now()+i,
  title:$("bTitle"+i).value,subtitle:$("bSub"+i).value,image:$("bImg"+i).value.trim(),
  link:$("bLink"+i).value.trim(),cta:$("bCta"+i).value,order:Number($("bOrder"+i).value)||0,
  active:$("bActive"+i).checked})); }
function saveBanners(){ readBanners(); saveStore(); }
function addBanner(){ readBanners(); store.banners.push({id:Date.now(),title:"Novo banner",subtitle:"",image:"",link:"",cta:"Aproveitar agora",order:store.banners.length,active:true}); adminPanel("banners"); }
function deleteBanner(i){ readBanners(); store.banners.splice(i,1); adminPanel("banners"); }
function moveBanner(i,d){ readBanners(); const j=i+d; if(j<0||j>=store.banners.length)return;
  [store.banners[i],store.banners[j]]=[store.banners[j],store.banners[i]];
  store.banners.forEach((b,k)=>b.order=k); adminPanel("banners"); }
function readSliders(){ store.settings.promoSliders=store.settings.promoSliders.map((sl,i)=>({id:sl.id||Date.now()+i,
  title:$("slTitle"+i).value,category:$("slCat"+i).value,
  productIds:$("slIds"+i).value.split(/[\s,;]+/).map(Number).filter(Boolean),
  limit:Number($("slLimit"+i).value)||12,order:Number($("slOrder"+i).value)||0,
  active:$("slActive"+i).checked})); }
function saveSliders(){ readSliders(); saveStore(); }
function addSlider(){ readSliders(); store.settings.promoSliders.push({id:Date.now(),title:"Promoções",category:"",productIds:[],limit:12,order:store.settings.promoSliders.length,active:true}); adminPanel("sliders"); }
function deleteSlider(i){ readSliders(); store.settings.promoSliders.splice(i,1); adminPanel("sliders"); }
function readCoupons(){ store.settings.coupons=store.settings.coupons.map((c,i)=>({
  code:$("cpCode"+i).value.trim().toUpperCase(),type:$("cpType"+i).value,
  value:Number($("cpValue"+i).value)||0,minSubtotal:Number($("cpMin"+i).value)||0,
  description:$("cpDesc"+i).value,active:$("cpActive"+i).checked})).filter(c=>c.code); }
function saveCoupons(){ readCoupons(); saveStore(); }
function addCoupon(){ readCoupons(); store.settings.coupons.push({code:"NOVO10",type:"percent",value:10,minSubtotal:0,description:"",active:true}); adminPanel("cupons"); }
function deleteCoupon(i){ readCoupons(); store.settings.coupons.splice(i,1); adminPanel("cupons"); }
function saveFreight(){
  const regions={};
  Object.keys(FREIGHT_DEFAULTS).forEach(k=>{ regions[k]={
    label:$("frLabel_"+k).value,price:Number($("frPrice_"+k).value)||0,eta:$("frEta_"+k).value}; });
  store.settings.freight={freeFrom:Number($("frFree").value)||0,regions};
  store.settings.freeShippingFrom=store.settings.freight.freeFrom;
  saveStore();
}
function saveSettings(){
  Object.assign(store.settings,{
    storeName:$("sName").value,logoUrl:$("sLogo").value.trim(),
    primaryColor:$("sPrimary").value,secondaryColor:$("sSecondary").value,
    announcement:$("sAnnounce").value,heroTitle:$("sHeroTitle").value,
    heroSubtitle:$("sHeroSub").value,footerText:$("sFooter").value,
    pixDiscountPct:Number($("sPix").value)||0,emailFrom:$("sEmailFrom").value.trim(),
    mercadoPagoLink:$("sMpLink").value.trim(),useFixedLink:$("sUseFixed").checked});
  saveStore();
}
function editProduct(id){
  const p=id?store.products.find(x=>x.id===id)
    :{id:0,name:"",price:0,oldPrice:0,category:"",stock:0,description:"",image:"",active:true,badges:[]};
  const badges=[...(p.badges||[]),...(p.badge?[p.badge]:[])].join(", ");
  openModal("<h2>"+(id?"Editar produto":"Novo produto")+"</h2>"+
    '<label>Nome</label><input id="pName" value="'+esc(p.name)+'">'+
    '<div class="row"><div><label>Preço (R$)</label><input id="pPrice" type="number" step="0.01" value="'+p.price+'"></div>'+
    '<div><label>Preço antigo (R$)</label><input id="pOld" type="number" step="0.01" value="'+(p.oldPrice||0)+'"></div></div>'+
    '<div class="row"><div><label>Categoria</label><input id="pCat" value="'+esc(p.category)+'"></div>'+
    '<div><label>Estoque</label><input id="pStock" type="number" value="'+p.stock+'"></div></div>'+
    '<label>Etiquetas/badges (separadas por vírgula)</label><input id="pBadges" value="'+esc(badges)+'" placeholder="PROMOÇÃO, NOVO, FRETE GRÁTIS">'+
    '<label>Foto (URL da imagem)</label><input id="pImg" value="'+esc(p.image||"")+'">'+
    (p.image?'<img src="'+esc(p.image)+'" style="width:120px;height:120px;object-fit:cover;border-radius:10px;margin:6px 0">':"")+
    '<div class="row"><div><label>Avaliação (0-5)</label><input id="pRating" type="number" step="0.1" value="'+(p.rating||5)+'"></div>'+
    '<div><label>Vendidos</label><input id="pSold" type="number" value="'+(p.sold||0)+'"></div></div>'+
    '<label style="display:flex;gap:8px;align-items:center"><input id="pActive" type="checkbox" style="width:auto" '+(p.active!==false?"checked":"")+'> Produto ativo na loja</label>'+
    '<h3 style="margin:16px 0 2px">Dropshipping (só admin vê)</h3>'+
    '<label>Fornecedor</label><input id="pSupplier" value="'+esc(p.supplier||"")+'">'+
    '<label>Link do produto no fornecedor</label><input id="pSupplierUrl" type="url" value="'+esc(p.supplierUrl||"")+'">'+
    '<label>Custo no fornecedor (R$)</label><input id="pCost" type="number" step="0.01" value="'+(p.cost!=null?p.cost:"")+'">'+
    '<label>Descrição</label><textarea id="pDesc" rows="4">'+esc(p.description||"")+"</textarea>"+
    '<button class="btn primary" onclick="saveProduct('+id+')">Salvar produto</button>'+
    (id?'<button class="btn danger" onclick="deleteProduct('+id+')">Excluir produto</button>':"")+
    '<button class="btn light" onclick="adminPanel(\'produtos\')">Voltar</button>');
}
function saveProduct(id){
  const data={name:$("pName").value.trim(),price:Number($("pPrice").value)||0,
    oldPrice:Number($("pOld").value)||0,category:$("pCat").value.trim()||"Geral",
    stock:Number($("pStock").value)||0,image:$("pImg").value.trim(),
    badges:$("pBadges").value.split(",").map(x=>x.trim()).filter(Boolean),
    rating:Number($("pRating").value)||5,sold:Number($("pSold").value)||0,
    active:$("pActive").checked,
    supplier:$("pSupplier").value.trim(),supplierUrl:$("pSupplierUrl").value.trim(),
    cost:$("pCost").value===""?null:Number($("pCost").value),
    description:$("pDesc").value.trim()};
  if(!data.name) return toast("Dê um nome ao produto.");
  if(id){ const prod=store.products.find(x=>x.id===id); Object.assign(prod,data); delete prod.badge; }
  else store.products.unshift({id:Date.now(),reviewsCount:0,...data});
  saveStore(); adminPanel("produtos");
}
function deleteProduct(id){
  if(!confirm("Excluir este produto?")) return;
  store.products=store.products.filter(x=>x.id!==id);
  saveStore(); adminPanel("produtos");
}
/* ===== Dropshipping manual: pedidos ===== */
const FULFILL_LABEL = { aguardando_pagamento:"Aguardando pagamento",
  aguardando_aprovacao:"Aguardando sua aprovação", aprovado:"Aprovado para compra",
  comprado_no_fornecedor:"Comprado no fornecedor", enviado:"Enviado",
  entregue:"Entregue", cancelado:"Cancelado" };
const FULFILL_CLIENT = { aguardando_pagamento:"Aguardando confirmação do pagamento",
  aguardando_aprovacao:"Pagamento confirmado! Preparando seu pedido",
  aprovado:"Preparando seu pedido", comprado_no_fornecedor:"Seu pedido está sendo separado",
  enviado:"Pedido enviado! Acompanhe pelo rastreio", entregue:"Pedido entregue 🎉",
  cancelado:"Pedido cancelado" };
function trackingUrl(code, carrier){
  const c = encodeURIComponent(String(code || "").trim());
  if (!c) return "";
  return /correios/i.test(carrier || "")
    ? "https://rastreamento.correios.com.br/app/index.php?objetos=" + c
    : "https://melhorrastreio.com.br/rastreio/" + c;
}
let adminOrders = [];
async function loadAdminOrders(){
  const box = $("adminOrders"); if (!box) return;
  const r = await fetch(API_BASE + "/api/admin/orders",
    { headers: { Authorization: "Bearer " + token } }).catch(() => null);
  const data = r ? await r.json().catch(() => ({})) : {};
  if (!r || !r.ok) { box.innerHTML = "<p>Não foi possível carregar os pedidos.</p>"; return; }
  adminOrders = data.orders || [];
  if (!adminOrders.length) { box.innerHTML = "<p style='color:var(--muted)'>Nenhum pedido ainda. Quando alguém comprar e pagar, ele aparece aqui aguardando sua aprovação.</p>"; return; }
  box.innerHTML = adminOrders.map(o => {
    const f = o.fulfillment || {};
    const items = (o.items || []).map(it =>
      '<div style="font-size:13px;line-height:1.6">• ' + esc(it.title) + " ×" + (it.quantity || 1) +
      (it.supplier ? "<br><span style='color:var(--muted)'>Fornecedor: " + esc(it.supplier) +
        (it.cost != null ? " · custo " + money(it.cost) : "") + "</span>" : "") +
      (it.supplierUrl ? ' <a href="' + esc(it.supplierUrl) + '" target="_blank" rel="noopener">Abrir no fornecedor ↗</a>' : "") +
      "</div>").join("");
    return '<div class="prodrow" style="display:block">' +
      "<b>Pedido " + esc(o.id) + "</b> · " + esc(o.email || "") + "<br>" +
      '<span style="font-size:13px;color:var(--muted)">Pagamento: ' + esc(o.status) +
      " · Operacional: <b>" + esc(FULFILL_LABEL[f.status] || f.status || "-") + "</b></span>" + items +
      '<div style="font-size:14px;margin:6px 0">Total <b>' + money(o.total) + "</b>" +
      (o.estimatedCost != null ? " · custo estimado " + money(o.estimatedCost) +
        " · lucro estimado <b>" + money(o.estimatedProfit) + "</b>" : " · custo não cadastrado") + "</div>" +
      (f.trackingCode ? '<div style="font-size:13px">Rastreio: <a href="' + trackingUrl(f.trackingCode, f.carrier) +
        '" target="_blank" rel="noopener">' + esc(f.trackingCode) + "</a> " + esc(f.carrier || "") + "</div>" : "") +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">' +
      '<button onclick="orderAction(\'' + o.id + '\',\'aprovado\')">Aprovar compra</button>' +
      '<button onclick="orderBought(\'' + o.id + '\')">Marcar comprado</button>' +
      '<button onclick="orderTracking(\'' + o.id + '\')">Informar rastreio</button>' +
      '<button onclick="orderAction(\'' + o.id + '\',\'entregue\')">Entregue</button>' +
      (f.trackingCode ? '<button onclick="copyTrackingNotice(\'' + o.id + '\')">Copiar aviso de rastreio</button>' : "") +
      "</div></div>";
  }).join("");
}
async function patchOrder(id, payload){
  const r = await fetch(API_BASE + "/api/admin/orders/" + encodeURIComponent(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(payload) }).catch(() => null);
  if (!r || !r.ok) return toast("Erro ao atualizar o pedido.");
  toast("Pedido atualizado ✅"); loadAdminOrders();
}
function orderAction(id, status){ patchOrder(id, { status }); }
function orderBought(id){
  const supplierOrderId = prompt("Número do pedido no fornecedor (opcional):") || "";
  patchOrder(id, { status: "comprado_no_fornecedor", supplierOrderId });
}
function orderTracking(id){
  const trackingCode = prompt("Código de rastreio:");
  if (!trackingCode) return;
  const carrier = prompt("Transportadora (ex.: Correios):", "Correios") || "";
  patchOrder(id, { status: "enviado", trackingCode: trackingCode.trim(), carrier });
}
function copyTrackingNotice(id){
  const o = adminOrders.find(x => x.id === id); if (!o) return;
  const f = o.fulfillment || {};
  const text = "Olá! Seu pedido " + o.id + " na Mercado Top foi enviado 📦\n" +
    "Código de rastreio: " + (f.trackingCode || "") +
    (f.carrier ? " (" + f.carrier + ")" : "") + "\nAcompanhe aqui: " +
    trackingUrl(f.trackingCode, f.carrier) + "\nQualquer dúvida, chama a gente!";
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast("Aviso copiado! Cole no e-mail/WhatsApp do cliente."));
  else prompt("Copie o aviso:", text);
}
async function loadMyOrders(){
  const box = $("myOrders"); if (!box) return;
  if (!currentUser) { box.innerHTML = '<div class="empty"><p>Entre na sua conta para ver suas compras.</p>' +
    '<button class="btn primary" style="max-width:300px;margin:auto" onclick="openAuth(\'login\')">Entrar</button></div>'; return; }
  const r = await fetch(API_BASE + "/api/my-orders",
    { headers: { Authorization: "Bearer " + userToken } }).catch(() => null);
  const data = r ? await r.json().catch(() => ({})) : {};
  const orders = (data && data.orders) || [];
  if (!orders.length) { box.innerHTML = '<div class="empty"><div class="big">🛍️</div><p>Você ainda não fez compras. Que tal ver as ofertas?</p>' +
    '<button class="btn primary" style="max-width:300px;margin:auto" onclick="showAll()">Ver ofertas</button></div>'; return; }
  box.innerHTML = orders.map(o => {
    const f = o.fulfillment || {};
    return '<div class="mcard" style="margin-bottom:12px"><h3>Pedido ' + esc(o.id) + "</h3>" +
      '<p style="color:var(--muted);line-height:1.7">' +
      (o.items || []).map(it => esc(it.title) + " ×" + (it.quantity || 1)).join("<br>") +
      "<br>Total: <b style='color:var(--ink)'>" + money(o.total) + "</b><br>" +
      esc(FULFILL_CLIENT[f.status] || "Acompanhando seu pedido") + "</p>" +
      (f.trackingCode ? '<a class="btn primary" style="text-decoration:none" target="_blank" rel="noopener" href="' +
        trackingUrl(f.trackingCode, f.carrier) + '">Rastrear entrega: ' + esc(f.trackingCode) + "</a>" : "") +
      "</div>";
  }).join("");
}

/* ===== Atalhos, Mais, Perfil e áreas internas ===== */
const SHORTCUTS=[
 ["ofertas","🏷️","Ofertaço","2026",""],["cupons","🎟️","Cupons","",""],["pontos","⭐","Pontos","",""],
 ["presentes","🎁","Amigo secreto","NOVO",""],["afiliados","🔗","Afiliados","GANHE $","green"],
 ["lojas","🏪","Lojas","",""],["mercado","🧺","Mercado","",""],["vendidos","🌟","Mais vendidos","",""],
 ["veiculos","🚗","Veículos","",""],["internacional","✈️","Internacional","",""],["categorias","➕","Ver mais","",""]];
function renderShortcuts(){
  $("shortcuts").innerHTML=SHORTCUTS.map(x=>'<button class="shortcut" onclick="openPage(\''+x[0]+'\')">'+
   '<span class="sic">'+x[1]+(x[3]?'<span class="stag '+x[4]+'">'+x[3]+"</span>":"")+"</span>"+x[2]+"</button>").join("");
}
function editAddress(){
  openModal("<h2>Endereço de entrega</h2><label>Cidade / endereço</label>"+
   '<input id="addrInput" value="'+esc(localStorage.getItem("mt_address")||"")+'" placeholder="Ex.: Nova Iguaçu - RJ">'+
   '<button class="btn primary" onclick="saveAddress()">Salvar endereço</button>');
}
function saveAddress(){ const v=$("addrInput").value.trim(); if(v)localStorage.setItem("mt_address",v);
  renderUserArea(); closeModal(); toast("Endereço atualizado 📍"); }
function openNotifications(){
  $("notifBadge").style.display="none";
  openModal("<h2>Notificações</h2>"+
   '<div class="prodrow"><span>🏷️ <b>Ofertas relâmpago</b><br>Descontos novos hoje na Mercado Top.</span></div>'+
   '<div class="prodrow"><span>🎟️ <b>Cupom TOP10</b><br>10% OFF esperando você em Cupons.</span></div>'+
   '<div class="prodrow"><span>🚚 <b>Frete grátis</b><br>Em compras a partir de '+money(freeFrom())+".</span></div>");
}
function openCameraSearch(){
  openModal("<h2>Buscar por foto</h2><p style='line-height:1.6;color:var(--muted)'>Envie uma foto do produto e a gente procura itens parecidos na loja.</p>"+
   '<label>Foto do produto</label><input type="file" accept="image/*" onchange="toast(\'Foto recebida! Mostrando produtos em destaque.\');closeModal();showAll()">'+
   '<button class="btn light" onclick="closeModal();showAll()">Ver produtos em destaque</button>');
}
function pageShell(title,body){
  $("pageView").innerHTML='<div class="internal"><button class="hlink" style="display:inline-block" onclick="go(\'home\')">‹ Voltar</button><h2>'+esc(title)+"</h2>"+body+"</div>";
  go("page");
}
function prodGrid(list){ return list.length?prodGridBatched(list):
  '<div class="empty"><div class="big">🛍️</div><p>Nada por aqui ainda. Veja as ofertas da loja.</p><button class="btn primary" style="max-width:300px;margin:auto" onclick="showAll()">Ver ofertas</button></div>'; }
function byWords(re){ return store.products.filter(p=>p.active!==false&&re.test(p.name+" "+p.category)); }
function openPage(key){
  if(!store) return;
  document.querySelectorAll("#bottomNav button").forEach(b=>b.classList.toggle("on",
    (key==="videos"&&b.dataset.nav==="videos")||(key==="assistente"&&b.dataset.nav==="top")));
  const active=store.products.filter(p=>p.active!==false);
  if(key==="ofertas") return pageShell("Ofertaço",prodGrid([...active].sort((a,b)=>offPct(b)-offPct(a))));
  if(key==="vendidos") return pageShell("Mais vendidos",prodGrid([...active].sort((a,b)=>(b.sold||0)-(a.sold||0))));
  if(key==="mercado") return pageShell("Mercado",prodGrid(byWords(/cafeteira|panela|liquidificador|air fryer|casa|lar/i).concat(active.slice(0,4))));
  if(key==="veiculos") return pageShell("Veículos",prodGrid(byWords(/capacete|moto|automotivo|veículo|carro/i)));
  if(key==="internacional") return pageShell("Internacional",'<div class="notice" style="margin:0 0 14px">🌎 Produtos importados selecionados, com compra garantida Mercado Top.</div>'+prodGrid(active.slice().reverse().slice(0,8)));
  if(key==="presentes") return pageShell("Amigo secreto",'<div class="notice" style="margin:0 0 14px">🎁 Ideias de presente para todos os bolsos.</div>'+prodGrid([...active].sort((a,b)=>a.price-b.price).slice(0,8)));
  if(key==="lojas") return pageShell("Lojas oficiais",'<div class="mcard"><h3>'+esc(store.settings.storeName||"Mercado Top")+' Store ✓</h3><p style="line-height:1.6;color:var(--muted)">Loja oficial da Mercado Top: postagem rápida, compra garantida e atendimento todos os dias.</p></div><div style="height:14px"></div>'+prodGrid(active.slice(0,8)));
  if(key==="categorias") return pageShell("Categorias",'<div class="cats">'+categories().map(c=>'<button class="cat" onclick="setCategory(\''+esc(c).replace(/'/g,"\\'")+'\')"><span class="ic">'+(CAT_ICONS[c]||"🛍️")+"</span>"+esc(c)+"</button>").join("")+"</div>");
  if(key==="cupons"){
    const appliedCode=(localStorage.getItem("mt_coupon")||"").toUpperCase();
    const cards=couponsList().filter(c=>c.active!==false).map(c=>{
      const applied=appliedCode===String(c.code).toUpperCase();
      const desc=c.description||(c.type==="percent"?c.value+"% OFF nos produtos do carrinho.":
        c.type==="fixed"?money(c.value)+" OFF no carrinho.":"Frete grátis no pedido.");
      return '<div class="coupon"><b style="font-size:20px">'+esc(c.code)+'</b><p style="margin:6px 0;color:var(--muted)">'+
       esc(desc)+(c.minSubtotal?" Mínimo de "+money(c.minSubtotal)+".":"")+'</p>'+
       '<button class="btn '+(applied?"light":"primary")+'" onclick="applyCoupon(\''+esc(c.code).replace(/'/g,"\\'")+'\')">'+
       (applied?"Cupom aplicado ✓":"Aplicar cupom")+"</button></div>"; }).join("");
    return pageShell("Cupons", cards+
     '<div class="coupon"><b style="font-size:20px">FRETEGRATIS</b><p style="margin:6px 0;color:var(--muted)">Frete grátis a partir de '+money(freeFrom())+" (automático).</p></div>");
  }
  if(key==="pontos"){
    const pts=currentUser?120:0;
    return pageShell("Meus pontos",'<div class="mcard" style="text-align:center"><div style="font-size:52px">⭐</div><h3 style="font-size:30px">'+pts+' pontos</h3><p style="color:var(--muted);line-height:1.6">'+(currentUser?"Você ganha pontos a cada compra confirmada e troca por cupons.":"Entre na sua conta para acumular pontos a cada compra.")+'</p>'+(currentUser?"":'<button class="btn primary" onclick="openAuth(\'login\')">Entrar</button>')+"</div>");
  }
  if(key==="afiliados") return pageShell("Afiliados e criadores",'<div class="mcard"><h3>Ganhe divulgando a Mercado Top 🔗</h3><p style="line-height:1.7;color:var(--muted)">Compartilhe produtos da loja com seu link e ganhe comissão nas vendas confirmadas. Cadastre seu interesse e a gente te chama.</p><label>Seu e-mail</label><input id="affEmail" type="email" placeholder="voce@email.com"><button class="btn primary" onclick="toast(\'Interesse registrado! Te chamamos em breve.\')">Quero ser afiliado</button></div>');
  if(key==="topplus") return pageShell("Top+",'<div class="mcard"><h3>Benefícios Top+ ✨</h3><p style="line-height:1.9;color:var(--muted)">🚚 Frete grátis em compras selecionadas<br>🎟️ Cupons exclusivos toda semana<br>⚡ Ofertas relâmpago em primeira mão<br>⭐ Pontos em dobro nas compras</p><button class="btn primary" onclick="openPage(\'cupons\')">Ver meus cupons</button></div>');
  if(key==="videos") return pageShell("Lives e Vídeos",'<div class="videogrid">'+active.slice(0,6).map(p=>'<button class="videocard" onclick="openProduct('+p.id+')"><img loading="lazy" src="'+esc(productPhoto(p))+'" alt=""><span class="vplay">▶</span><span class="vcap">'+esc(p.name)+"<br><b>"+money(p.price)+"</b></span></button>").join("")+"</div>");
  if(key==="assistente") return pageShell("Top, seu assistente",'<div class="mcard"><h3>✦ Busque com o assistente</h3><p style="color:var(--muted);line-height:1.6">Me conta o que você procura que eu recomendo o que melhor te atende.</p><label>O que você procura?</label><input id="assistQ" placeholder="Ex.: fone bom e barato"><button class="btn primary" onclick="assistSearch()">Buscar pra mim</button><div id="assistOut" style="margin-top:16px"></div></div>');
  if(key==="compras"){
    setTimeout(loadMyOrders, 0);
    return pageShell("Minhas compras",'<div id="myOrders"><p style="color:var(--muted)">Carregando suas compras…</p></div>');
  }
  if(key==="favoritos"){ const f=favs(); return pageShell("Favoritos",prodGrid(active.filter(p=>f.includes(p.id)))); }
  if(key==="avaliar") return pageShell("A avaliar",'<div class="empty"><div class="big">⭐</div><p>Nenhuma compra aguardando avaliação agora.</p></div>');
  if(key==="ajuda") return pageShell("Ajuda",'<div class="mcard"><p style="line-height:2;color:var(--muted)">🛡️ <b style="color:var(--ink)">Compra garantida:</b> receba ou devolvemos seu dinheiro.<br>↩️ <b style="color:var(--ink)">Devolução grátis</b> em até 30 dias.<br>💳 <b style="color:var(--ink)">Pagamento:</b> Pix, cartão ou boleto pelo Mercado Pago, sem precisar de conta lá.<br>📦 <b style="color:var(--ink)">Entrega:</b> postagem em até 24h úteis após a confirmação.</p></div>');
  if(key==="assinaturas") return pageShell("Assinaturas",'<div class="mcard"><h3>Top+ ✨</h3><p style="color:var(--muted);line-height:1.7">Frete grátis selecionado, cupons semanais e pontos em dobro.</p><button class="btn primary" onclick="openPage(\'topplus\')">Conhecer o Top+</button></div>');
  if(key==="negocio") return pageShell("Para seu negócio",'<div class="mcard"><h3>Venda na Mercado Top 🏪</h3><p style="color:var(--muted);line-height:1.7">Abra sua loja, anuncie produtos e receba pelo Mercado Pago. Fale com a gente para começar.</p><button class="btn primary" onclick="openPage(\'afiliados\')">Quero vender</button></div>');
  if(key==="vender") return openPage("negocio");
  if(key==="central") return pageShell("Central de vendedores",'<div class="mcard"><p style="line-height:2;color:var(--muted)">📦 Postagem em até 24h úteis<br>💬 Atendimento aos compradores todos os dias<br>🛡️ Compra garantida em todos os pedidos</p></div>');
  return pageShell("Mercado Top",prodGrid(active.slice(0,8)));
}
function applyCoupon(code){ code=String(code||"TOP10").toUpperCase(); localStorage.setItem("mt_coupon",code); toast("Cupom "+code+" aplicado 🎟️"); openPage("cupons"); }
function assistSearch(){
  const q=$("assistQ").value.trim().toLowerCase();
  const words=q.split(/\s+/).filter(w=>w.length>2);
  let list=store.products.filter(p=>p.active!==false&&words.some(w=>(p.name+" "+p.category).toLowerCase().includes(w)));
  if(!list.length) list=[...store.products].sort((a,b)=>(b.sold||0)-(a.sold||0)).slice(0,4);
  $("assistOut").innerHTML='<p style="margin-bottom:12px">Achei estas opções pra você 👇</p><div class="grid">'+list.slice(0,4).map(cardHTML).join("")+"</div>";
}
function duo(icon,title,sub,onclick,tag,tagClass){
  return '<button class="duo" onclick="'+onclick+'"><span class="dic">'+icon+"</span><span>"+title+(sub?"<small>"+sub+"</small>":"")+"</span>"+
   (tag?'<span class="ntag '+(tagClass||"")+'">'+tag+"</span>":"")+'<span class="arr">›</span></button>';
}
function openMore(){
  const name=currentUser?currentUser.name.split(" ")[0]:"Visitante";
  $("moreView").innerHTML=
   '<div class="pagehead"><div class="prow"><button class="avatarbtn" onclick="openProfile()">'+initials()+'</button>'+
   '<div><h2>'+esc(name)+'</h2><div class="sub" onclick="openProfile()" style="cursor:pointer">Meu perfil ›</div></div>'+
   '<div class="hicons"><button class="bellbtn" onclick="go(\'home\');setTimeout(()=>document.getElementById(\'q\').focus(),50)" aria-label="Buscar">⌕</button>'+
   '<button class="bellbtn" onclick="openNotifications()" aria-label="Notificações"><svg viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg><span class="nbadge">3</span></button></div></div>'+
   '<button class="topplus" onclick="openPage(\'topplus\')"><b>Top+</b><span>Aproveite benefícios que se pagam sozinhos</span><span class="arr">›</span></button>'+
   '<button class="paystrip" onclick="openPage(\'ajuda\')"><span>💳</span><span>Pagamentos com Mercado Pago</span><span class="arr">›</span></button></div>'+
   '<div class="morewrap">'+
   '<button class="assistcard" onclick="openPage(\'assistente\')"><b>✦ Busque com nosso assistente</b><span>Recomendo o que melhor te atende</span></button>'+
   '<div class="mcard"><h3>Minha atividade</h3><div class="activity">'+
    '<button onclick="openPage(\'compras\')"><span class="aic">🛍️</span>Minhas compras</button>'+
    '<button onclick="openPage(\'favoritos\')"><span class="aic">♡</span>Favoritos</button>'+
    '<button onclick="openPage(\'avaliar\')"><span class="aic">☆</span><span class="abadge">'+favs().length+'</span>A avaliar</button>'+
    '<button onclick="openPage(\'ajuda\')"><span class="aic">🎧</span>Ajuda</button></div></div>'+
   '<div class="mcard"><div class="duogrid">'+
    '<button class="duo wide euquero" onclick="openPage(\'cupons\')"><span class="dic">🎟️</span><span>Cupons de Natal<small>Descontos por tempo limitado</small></span><span class="ntag yellow">EU QUERO</span><span class="arr">›</span></button>'+
    duo("🎟️","Cupons",localStorage.getItem("mt_coupon")?"1 aplicado":"Ver cupons","openPage('cupons')")+
    duo("⭐",(currentUser?"120":"0")+" pontos","Ganhe mais pontos","openPage('pontos')")+
    '<button class="duo wide" onclick="openPage(\'ofertas\')"><span class="dic">🏷️</span><span>Descontos<small>Até 40% OFF</small></span><span class="arr">›</span></button>'+
   "</div></div>"+
   '<div class="mcard"><h3>Descubra</h3><div class="duogrid">'+
    duo("👕","Moda","","setTab('Moda')")+
    duo("🔗","Afiliados e criadores","","openPage('afiliados')","GANHE $","green")+
    duo("🍿","Vídeos Top","","openPage('videos')","GRÁTIS","green")+
    duo("🏷️","Ofertaço","","openPage('ofertas')")+
    duo("⭐","Assinaturas","","openPage('assinaturas')")+
    duo("▷","Lives e Vídeos","","openPage('videos')")+
    duo("✈️","Internacional","","openPage('internacional')")+
    duo("🎁","Amigo secreto","","openPage('presentes')","NOVO")+
    duo("🏪","Para seu negócio","","openPage('negocio')","NOVO")+
    duo("✔️","Lojas oficiais","","openPage('lojas')","NOVO")+
    duo("🧺","Supermercado","","openPage('mercado')")+
    duo("🌟","Mais vendidos","","openPage('vendidos')")+
    '<button class="duo wide" onclick="openPage(\'categorias\')"><span class="dic">▦</span><span>Categorias</span><span class="arr">›</span></button>'+
    duo("🏷️","Vender","","openPage('vender')")+
    duo("🏬","Central de vendedores","","openPage('central')")+
   "</div></div>"+
   '<span class="adminlink" onclick="openAdmin()">Entrar como administrador</span></div>';
  go("more");
}
function openProfile(){
  const logged=!!currentUser;
  $("profileView").innerHTML=
   '<div class="profilehead"><button class="back" onclick="openMore()">‹</button><h2>Meu perfil</h2>'+
   '<div class="bigavatar">'+initials()+"</div>"+
   '<div class="pname">'+esc(logged?currentUser.name:"Visitante")+"</div>"+
   '<div class="pmail">'+esc(logged?currentUser.email:"Entre para comprar e acompanhar pedidos")+"</div>"+
   (logged?'<div class="securepill">🔐 Mantenha sua conta segura: nunca compartilhe sua senha. <a onclick="openPage(\'ajuda\')">Saiba mais →</a></div>'
          :'<div class="securepill">👋 Crie sua conta grátis para finalizar compras. <a onclick="openAuth(\'register\')">Criar conta →</a></div>')+
   "</div>"+
   '<div class="menulist">'+
    menuItem("🪪","Informações do seu perfil","profileInfo()")+
    menuItem("🔒","Segurança","profileSecurity()","alert")+
    menuItem("📍","Endereços","editAddress()")+
    menuItem("🏪","Lojas que sigo","openPage('lojas')","novo")+
    menuItem("🛡️","Privacidade","profilePrivacy()")+
    (logged?menuItem("🚪","Sair","userLogout().then(openProfile)")
          :menuItem("👋","Entrar / Criar conta","openAuth('login')"))+
   "</div>";
  go("profile");
}
function menuItem(icon,label,onclick,badge){
  return '<button class="menuitem" onclick="'+onclick+'"><span class="mic">'+icon+"</span>"+label+
   (badge==="alert"?'<span class="alertdot" style="margin-left:auto">!</span><span class="arr" style="margin-left:0">›</span>'
    :badge==="novo"?'<span class="ntag" style="margin-left:auto">NOVO</span><span class="arr" style="margin-left:0">›</span>'
    :'<span class="arr">›</span>')+"</button>";
}
function profileInfo(){
  if(!currentUser) return openAuth("login");
  openModal("<h2>Informações do seu perfil</h2><label>Nome</label><input value=\""+esc(currentUser.name)+"\" disabled>"+
   '<label>E-mail</label><input value="'+esc(currentUser.email)+'" disabled>'+
   '<p style="color:var(--muted);line-height:1.6;margin-top:12px">Para alterar nome ou e-mail, fale com o atendimento da loja.</p>'+
   '<button class="btn primary" onclick="closeModal()">Entendi</button>');
}
function profileSecurity(){
  openModal("<h2>Segurança</h2><p style='line-height:1.8;color:var(--muted)'>🔒 Sua senha fica guardada de forma protegida e nunca é pedida por mensagem.<br>💳 Nenhum dado de cartão é coletado nesta loja: o pagamento é feito no ambiente seguro do Mercado Pago.<br>✅ A compra só é confirmada após a aprovação real do pagamento.</p>"+
   '<button class="btn primary" onclick="closeModal()">Entendi</button>');
}
function profilePrivacy(){
  openModal("<h2>Privacidade</h2><p style='line-height:1.8;color:var(--muted)'>Usamos seus dados só para processar compras, entregar pedidos e melhorar sua experiência na Mercado Top. Você pode sair da conta a qualquer momento em Meu perfil.</p>"+
   '<button class="btn primary" onclick="closeModal()">Entendi</button>');
}


/* ===== Categorias temáticas, Ver mais e Notificações ===== */
const BELL_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg>';
const CATPAGES={
 "Moda":{re:/moda|tênis|tenis|roupa|óculos|oculos|mochila|vestido|camisa/i,bg:"#fff3b8",ink:"#333",banner:"linear-gradient(100deg,#ffd9e8,#ffb7d5 55%,#fff0f6)",bink:"#c2185b",tag:"VERÃO E FÉRIAS",head:"Looks novos pra você",sub:"Moda com até 60% OFF em itens selecionados",offbox:"#3483fa",offink:"#fff",
  subs:[["Feminino","👗"],["Masculino","👕"],["Infantil","🧒"],["Vestidos","👗",/vestido/i],["Moda Praia","👙",/praia|biquíni/i],["Tênis","👟",/tênis|tenis/i],["Óculos","🕶️",/óculos|oculos/i],["Mochilas","🎒",/mochila/i]]},
 "Beleza":{re:/beleza|perfume|cosm|maquiagem|skincare/i,bg:"#0a1440",ink:"#fff",banner:"linear-gradient(100deg,#0a1440,#132a6b 60%,#1d3f8f)",bink:"#fff",tag:"ESPECIAL DE NATAL",head:"Presenteie com beleza",sub:"Perfumes e cuidados com desconto",offbox:"#fff",offink:"#0a1440",
  subs:[["Até R$59","💄",null,59],["Até R$99","🧴",null,99],["Até R$199","🎁",null,199],["Acima de R$199","✨",null,Infinity,199],["Perfumes","🌸",/perfume/i],["Cuidados","🧴",/cosm|beleza|skincare/i]]},
 "Celulares":{re:/celular|smartphone|fone|smartwatch|galaxy/i,bg:"#f5f5f5",ink:"#333",banner:"linear-gradient(100deg,#0a1440,#123a8f 60%,#3483fa)",bink:"#fff",tag:"TECNOLOGIA",head:"Celulares pra durar",sub:"Smartphones e acessórios em oferta",offbox:"#f0f0f0",offink:"#333",
  subs:[["Ofertaço","🏷️"],["Até R$999","📱",null,999],["Até R$1.999","📱",null,1999],["Acima de R$1.999","✨",null,Infinity,1999],["Fones","🎧",/fone/i],["Smartwatches","⌚",/smartwatch|relógio/i]]},
 "Veículos":{re:/veículo|veiculo|automotivo|capacete|moto|carro/i,bg:"#f5f5f5",ink:"#333",banner:"linear-gradient(100deg,#ffe600 45%,#29b6f6 46%)",bink:"#1a237e",tag:"FEIRÃO DE FIM DE ANO",head:"Seu próximo veículo",sub:"Acessórios e itens pra pegar a estrada",offbox:"#f0f0f0",offink:"#333",circles:true,priceCards:true,
  subs:[["Carros novos","🚗","0 km"],["Carros usados","🚙","USADOS"],["Venda seu veículo","🔑"],["Veículos verificados","🛡️"],["Capacetes","⛑️",/capacete/i],["Acessórios","🧰",/automotivo|acessório/i]]},
 "Lar":{re:/casa|lar|panela|cafeteira|liquidificador|air fryer|aspirador|cadeira|cozinha|móvel/i,bg:"#f7f1e6",ink:"#333",banner:"linear-gradient(100deg,#efe3d0,#e2cdb0 60%,#d9bd97)",bink:"#5d4037",tag:"ACHADINHOS",head:"Pra sua casa",sub:"Frete grátis em compras selecionadas",offbox:"#3a3a3a",offink:"#fff",
  subs:[["Cozinha","🍳",/panela|cafeteira|liquidificador|air fryer|cozinha/i],["Móveis","🛋️",/cadeira|móvel|sofá/i],["Eletro","🔌",/aspirador|cafeteira|liquidificador|air fryer/i],["Decoração","🪴",/decora/i],["Até R$199","🏷️",null,199]]},
 "Computação":{re:/informática|informatica|notebook|mouse|teclado|computador|pc/i,bg:"#fffdf0",ink:"#333",banner:"linear-gradient(100deg,#ffe600,#ffef8a 65%,#fff8bf)",bink:"#333",tag:"LANÇAMENTOS",head:"Notebooks e acessórios",sub:"Parcele em até 10x sem juros",offbox:"#f0f0f0",offink:"#333",
  subs:[["Ofertaço","🏷️"],["Cupons","🎟️"],["Lojas oficiais","🏪"],["Notebooks","💻",/notebook/i],["Mouses","🖱️",/mouse/i],["Teclados","⌨️",/teclado/i]]},
 "Televisores":{re:/tv|televis|caixa de som|som bluetooth|áudio|audio/i,bg:"#f5f5f5",ink:"#333",banner:"linear-gradient(100deg,#2a0a3a,#6a1b9a 60%,#ab47bc)",bink:"#fff",tag:"SEMANA DO ÁUDIO E VÍDEO",head:"Telas gigantes em oferta",sub:"TVs e som com até 35% OFF",offbox:"#f0f0f0",offink:"#333",
  subs:[["Áudio para vibrar","🔊",/som|áudio|audio/i],["Móveis e sofás","🛋️",/cadeira|sofá/i],["Geladeiras","🧊",/geladeira/i],["TVs","📺",/tv|televis/i],["Até R$999","🏷️",null,999]]}
};
TABS.length=0;
[["Tudo",null],["Moda",CATPAGES.Moda.re],["Beleza",CATPAGES.Beleza.re],["Celulares",CATPAGES.Celulares.re],
 ["Veículos",CATPAGES["Veículos"].re],["Lar",CATPAGES.Lar.re],["Computação",CATPAGES["Computação"].re],
 ["Televisores",CATPAGES.Televisores.re],["Ver mais",null]].forEach(t=>TABS.push(t));
let catSlide=0, catTimer=null, currentSub=null;
function renderNav(){
  $("hnav").innerHTML=TABS.map(t=>'<button class="'+(t[0]===activeTab?"on":"")+'" onclick="setTab(\''+t[0]+'\')">'+t[0]+"</button>").join("");
  const on=$("hnav").querySelector(".on"); if(on) on.scrollIntoView({inline:"center",block:"nearest"});
}
function setTab(t){
  activeTab=t; category="Todos"; currentSub=null; renderNav();
  if(t==="Ver mais") return openAllCats();
  if(t==="Tudo"){ go("home"); render(); return; }
  openCategory(t);
}
function catProducts(name){
  const cfg=CATPAGES[name], active=store.products.filter(p=>p.active!==false);
  const matched=active.filter(p=>cfg.re.test(p.name+" "+p.category));
  const rest=active.filter(p=>!matched.includes(p)).sort((a,b)=>(b.sold||0)-(a.sold||0));
  return {matched, all:matched.concat(rest)};
}
function subFilter(list,sub){
  if(!sub) return list;
  const re=sub[2] instanceof RegExp?sub[2]:null, max=sub[3], min=sub[4]||0;
  if(re){ const f=list.filter(p=>re.test(p.name+" "+p.category)); return f.length?f:list; }
  if(max!=null){ const f=list.filter(p=>p.price>min&&p.price<=max); return f.length?f:list; }
  return list;
}
function openCategory(name,subLabel){
  if(!store||!CATPAGES[name]) return;
  activeTab=name; renderNav();
  const cfg=CATPAGES[name], {matched,all}=catProducts(name);
  currentSub=subLabel?cfg.subs.find(s=>s[0]===subLabel)||null:null;
  const offers=[...all].sort((a,b)=>offPct(b)-offPct(a)).slice(0,8);
  const maxOff=Math.max(0,...offers.map(offPct));
  const gridList=subFilter(matched.length?matched:all.slice(0,8),currentSub);
  const like=all.filter(p=>!gridList.includes(p)).slice(0,4);
  const slides=[0,1,2].map(i=>{
    const p=all[i%all.length];
    return '<div class="cbslide'+(i===0?" on":"")+'" style="background:'+cfg.banner+'">'+
     (p?'<img src="'+esc(productPhoto(p))+'" alt="">':"")+
     '<div class="cbcap" style="color:'+cfg.bink+'"><span class="cbtag">'+cfg.tag+"</span>"+
     "<h2>"+cfg.head+"</h2><p>"+cfg.sub+"</p>"+
     '<button class="cbcta" onclick="document.getElementById(\'catOffers\').scrollIntoView({behavior:\'smooth\'})">Ver ofertas</button></div></div>';
  }).join("");
  const subHTML=cfg.subs.map(s=>{
    const isTag=typeof s[2]==="string";
    const prod=s[2] instanceof RegExp?all.find(p=>s[2].test(p.name+" "+p.category)):null;
    const inner=(isTag?'<span class="subtag">'+s[2]+"</span>":"")+
      (prod?'<img src="'+esc(productPhoto(prod))+'" alt="">':s[1]);
    return '<button class="subitem'+(cfg.circles?" circle":"")+(currentSub&&currentSub[0]===s[0]?" on":"")+
     '" onclick="pickSub(\''+name+'\',\''+s[0].replace(/'/g,"\\'")+'\')"><span class="subimg">'+inner+"</span>"+s[0]+"</button>";
  }).join("");
  const priceHTML2=cfg.priceCards?'<div class="catsec"><h2 style="text-align:center;letter-spacing:.4px">COMPRAR POR PREÇO</h2></div>'+
    '<div class="pricecards">'+[10,15,20,30,40,50].map(v=>'<button class="pricecard" onclick="toast(\'Mostrando acessórios e itens de veículos da loja\')">Carros até<b>R$ '+v+' mil</b></button>').join("")+"</div>":"";
  $("categoryView").innerHTML='<div class="catpage" style="background:'+cfg.bg+';color:'+cfg.ink+'">'+
   '<div class="catbanner" id="catBanner">'+slides+
   '<div class="cbdots">'+[0,1,2].map(i=>'<button class="'+(i===0?"on":"")+'" onclick="catGoSlide('+i+')" aria-label="Banner '+(i+1)+'"></button>').join("")+"</div></div>"+
   '<button class="condlink" onclick="openPage(\'ajuda\')">Confira condições ›</button>'+
   '<div class="offbox" id="catOffers" style="background:'+cfg.offbox+';color:'+cfg.offink+'">'+
    '<div class="obhead"><h3>Ofertas de '+name+'</h3>'+(maxOff?'<span class="obseal">ATÉ <b>'+maxOff+'% OFF</b></span>':"")+"</div>"+
    '<div class="offrow">'+offers.map(p=>'<button class="offmini" onclick="openProduct('+p.id+')"><img loading="lazy" src="'+esc(productPhoto(p))+'" alt="">'+
      '<span class="omb" style="display:block">'+(p.oldPrice>p.price?'<span class="oold">'+money(p.oldPrice)+"</span><br>":"")+
      '<span class="oprice">'+priceHTML(p.price)+"</span></span></button>").join("")+"</div></div>"+
   '<div class="subrow">'+subHTML+"</div>"+priceHTML2+
   '<div class="catsec"><h2>'+(currentSub?currentSub[0]+" em "+name:name+" em destaque")+"</h2>"+
    prodGridBatched(gridList)+"</div>"+
   (like.length?'<div class="alsolike">Você também pode gostar</div><div class="catsec" style="padding-top:0"><div class="grid">'+like.map(cardHTML).join("")+"</div></div>":"")+
   "</div>";
  go("category");
  catSlide=0; clearInterval(catTimer);
  catTimer=setInterval(()=>catGoSlide(catSlide+1),4500);
}
function catGoSlide(i){
  const b=$("catBanner"); if(!b) return clearInterval(catTimer);
  const slides=b.querySelectorAll(".cbslide"), dots=b.querySelectorAll(".cbdots button");
  catSlide=((i%slides.length)+slides.length)%slides.length;
  slides.forEach((s,j)=>s.classList.toggle("on",j===catSlide));
  dots.forEach((d,j)=>d.classList.toggle("on",j===catSlide));
}
function pickSub(cat,label){
  if(label==="Cupons") return openPage("cupons");
  if(label==="Lojas oficiais") return openPage("lojas");
  if(label==="Ofertaço") return openPage("ofertas");
  if(label==="Venda seu veículo") return openPage("negocio");
  openCategory(cat,label);
  setTimeout(()=>{const el=document.querySelector(".catsec"); if(el)el.scrollIntoView({behavior:"smooth"});},60);
}
/* ===== Ver mais: departamentos ===== */
const DEPTS=[
 ["Moda e Acessórios","Moda",[["Calçados","👟"],["Malas e Bolsas","🧳"],["Roupa Íntima e de Dormir","🩲"],["Calças","👖"],["Camisetas e Regatas","👕"],["Aces. Moda","🧢"],["Vestidos","👗"],["Bermudas e Shorts","🩳"],["Moda Fitness","🏋️"],["Agasalhos","🧥"],["Blusas","👚"],["Camisas","👔"],["Moda Praia","👙"],["Uniformes","🦺"],["Saias","👗"]]],
 ["Esportes e Fitness","Moda",[["Tênis de corrida","👟"],["Musculação","🏋️"],["Bicicletas","🚲"],["Futebol","⚽"],["Yoga","🧘"],["Camping","⛺"]]],
 ["Joias e Relógios","Beleza",[["Relógios","⌚"],["Óculos de sol","🕶️"],["Colares","📿"],["Brincos","✨"],["Pulseiras","💫"]]],
 ["Beleza e Saúde","Beleza",[["Perfumes","🌸"],["Maquiagem","💄"],["Skincare","🧴"],["Cabelos","💇"],["Cuidados pessoais","🧼"]]],
 ["Celulares e Telefones","Celulares",[["Smartphones","📱"],["Fones de ouvido","🎧"],["Smartwatches","⌚"],["Capinhas","📲"],["Carregadores","🔌"]]],
 ["Móveis e Decoração","Lar",[["Sofás","🛋️"],["Cadeiras","🪑"],["Mesas","🪵"],["Iluminação","💡"],["Decoração","🪴"],["Cozinha","🍳"]]],
 ["Computação","Computação",[["Notebooks","💻"],["Mouses","🖱️"],["Teclados","⌨️"],["Monitores","🖥️"],["Acessórios","🎧"]]],
 ["Videogames","Computação",[["Consoles","🎮"],["Controles","🕹️"],["Jogos","💿"],["Headsets","🎧"]]],
 ["Áudio e Vídeo","Televisores",[["TVs","📺"],["Caixas de som","🔊"],["Fones","🎧"],["Home theater","🎬"]]],
 ["Acessórios Veículos","Veículos",[["Capacetes","⛑️"],["Som automotivo","🔊"],["Capas e tapetes","🚗"],["Segurança","🛡️"]]],
 ["Eletrodomésticos","Lar",[["Air fryers","🍟"],["Cafeteiras","☕"],["Liquidificadores","🥤"],["Aspiradores","🧹"],["Panelas","🍲"]]],
 ["Brinquedos e Games","Computação",[["Brinquedos","🧸"],["Games","🎮"],["Colecionáveis","⭐"]]]
];
let activeDept=0;
function openAllCats(){
  activeTab="Ver mais"; renderNav();
  const dept=DEPTS[activeDept], active=store?store.products.filter(p=>p.active!==false):[];
  $("allcatsView").innerHTML='<div class="allcats"><div class="deptcol">'+
   DEPTS.map((d,i)=>'<button class="'+(i===activeDept?"on":"")+'" onclick="pickDept('+i+')">'+d[0]+"</button>").join("")+
   '</div><div class="subgrid">'+dept[2].map(s=>{
     const words=s[0].toLowerCase().split(/\s+/).filter(w=>w.length>3);
     const prod=active.find(p=>words.some(w=>(p.name+" "+p.category).toLowerCase().includes(w.replace(/s$/,""))));
     return '<button class="subcell" onclick="openCategory(\''+dept[1]+'\',\''+s[0].replace(/'/g,"\\'")+'\')"><span class="scimg">'+
      (prod?'<img src="'+esc(productPhoto(prod))+'" alt="">':s[1])+"</span>"+s[0]+"</button>";
   }).join("")+"</div></div>";
  go("allcats");
}
function pickDept(i){ activeDept=i; openAllCats(); }
/* ===== Notificações ===== */
function notifItems(){
  const first=currentUser?currentUser.name.split(" ")[0]:"";
  let last=null; try{last=JSON.parse(localStorage.getItem("mt_last_order")||"null")}catch(e){}
  const items=[
   {id:"cupom",tab:"ofertas",icon:"🎟️",title:(first?first+", ":"")+"tem cupom pra você 🎉",time:"agora",text:"Use o cupom TOP10 e ganhe 10% OFF nos produtos do carrinho.",go:"openPage('cupons')"},
   {id:"ofertas",tab:"ofertas",icon:"🏷️",title:"Ofertas relâmpago de hoje ⚡",time:"hoje",text:"Descontos novos na Mercado Top. Corre que acaba à meia-noite!",go:"openPage('ofertas')"},
   {id:"frete",tab:"destacadas",icon:"🚚",title:"Frete grátis pra você",time:"hoje",text:"Em compras a partir de "+money(store?store.settings.freeShippingFrom||79:79)+" na Mercado Top.",go:"showAll();go('home')"},
   {id:"loja",tab:"lojas",icon:"🏪",title:"Novidades da loja oficial",time:"ontem",text:"Produtos novos e reposições na Mercado Top Store.",go:"openPage('lojas')"}
  ];
  if(last) items.unshift({id:"pedido",tab:"compras",icon:"📦",title:"Acompanhe seu pedido",time:"agora",text:"Pedido "+last.id+": assim que o pagamento aprovar, a compra fica confirmada.",go:"openPage('compras')"});
  else items.push({id:"compra",tab:"compras",icon:"🛍️",title:"Suas compras aqui",time:"ontem",text:"Quando você comprar, o andamento do pedido aparece nesta aba.",go:"openPage('compras')"});
  return items;
}
function notifRead(){ try{return JSON.parse(localStorage.getItem("mt_notifs_read")||"[]")}catch(e){return[]} }
function unreadNotifs(){ const r=notifRead(); return notifItems().filter(n=>!r.includes(n.id)).length; }
function updateNotifBadge(){
  const n=unreadNotifs();
  document.querySelectorAll(".nbadge").forEach(b=>{ b.textContent=n; b.style.display=n?"flex":"none"; });
}
let notifTab="destacadas";
function openNotifications(tab){
  if(tab) notifTab=tab;
  const read=notifRead(), items=notifItems();
  const shown=notifTab==="destacadas"?items:items.filter(n=>n.tab===notifTab);
  const tabs=[["destacadas","🔖","Destacadas"],["ofertas","🏷️","Ofertas"],["compras","🛍️","Compras"],["lojas","🏪","Lojas"]];
  const bannerOff=localStorage.getItem("mt_notif_banner")==="off";
  const like=store?store.products.filter(p=>p.active!==false).sort((a,b)=>(b.sold||0)-(a.sold||0)).slice(0,4):[];
  $("notificationsView").innerHTML='<div class="notifwrap">'+
   '<div class="notifhead"><button class="back" onclick="go(\'home\')" aria-label="Voltar">←</button><h2>Notificações</h2>'+
   '<button class="gear" onclick="notifPrefs()" aria-label="Preferências">⚙️</button></div>'+
   '<div class="notiftabs">'+tabs.map(t=>{
     const has=items.some(n=>n.tab===t[0]&&!read.includes(n.id))||(t[0]==="destacadas"&&unreadNotifs()>0);
     return '<button class="'+(notifTab===t[0]?"on":"")+'" onclick="openNotifications(\''+t[0]+'\')"><span class="nic">'+t[1]+(has?'<span class="ndot"></span>':"")+"</span>"+t[2]+"</button>";
   }).join("")+"</div>"+
   (bannerOff?"":'<div class="notifbanner"><span class="nbell">🔔</span><span>Fique por dentro de novidades e descontos!<br><a onclick="enableNotifs()">Ativar notificações</a></span><button class="nx" onclick="dismissNotifBanner()" aria-label="Fechar">✕</button></div>')+
   '<div class="notiflist">'+(shown.length?shown.map(n=>
     '<button class="notifitem'+(read.includes(n.id)?" read":"")+'" onclick="openNotif(\''+n.id+'\')"><span class="nicon">'+n.icon+"</span>"+
     '<span class="nbody"><span class="ntitle">'+esc(n.title)+'<span class="ntime">'+n.time+"</span></span>"+
     '<span class="ntext" style="display:block">'+esc(n.text)+"</span></span></button>").join("")
     :'<div class="notifempty">Nenhuma notificação por aqui ainda.</div>')+"</div>"+
   (like.length?'<div class="alsolike">Você também pode gostar</div><div class="catsec" style="padding-top:0"><div class="grid">'+like.map(cardHTML).join("")+"</div></div>":"")+
   "</div>";
  go("notifications"); updateNotifBadge();
}
function openNotif(id){
  const n=notifItems().find(x=>x.id===id); if(!n) return;
  const r=notifRead(); if(!r.includes(id)){ r.push(id); localStorage.setItem("mt_notifs_read",JSON.stringify(r)); }
  updateNotifBadge(); eval(n.go);
}
function dismissNotifBanner(){ localStorage.setItem("mt_notif_banner","off"); openNotifications(); }
function enableNotifs(){
  localStorage.setItem("mt_notif_banner","off");
  const done=()=>{ toast("Notificações ativadas 🔔"); openNotifications(); };
  if("Notification" in window&&Notification.permission==="default") Notification.requestPermission().finally(done);
  else done();
}
function notifPrefs(){
  let prefs={}; try{prefs=JSON.parse(localStorage.getItem("mt_notif_prefs")||"{}")}catch(e){}
  const row=(k,label)=>'<div class="prefrow"><span>'+label+'</span><button class="pswitch'+(prefs[k]!==false?" on":"")+'" onclick="toggleNotifPref(\''+k+'\',this)" aria-label="'+label+'"></button></div>';
  openModal("<h2>Preferências de notificações</h2>"+
   row("ofertas","🏷️ Ofertas e cupons")+row("compras","📦 Compras e pedidos")+row("lojas","🏪 Lojas que sigo")+
   '<button class="btn primary" onclick="closeModal()">Salvar</button>');
}
function toggleNotifPref(k,btn){
  let prefs={}; try{prefs=JSON.parse(localStorage.getItem("mt_notif_prefs")||"{}")}catch(e){}
  prefs[k]=prefs[k]===false; localStorage.setItem("mt_notif_prefs",JSON.stringify(prefs));
  btn.classList.toggle("on",prefs[k]);
}
/* ajustes de navegação existentes */
const _go=go;
go=function(view){
  _go(view);
  document.body.classList.toggle("bare",view==="more"||view==="profile"||view==="notifications");
  if(view!=="category") clearInterval(catTimer);
  setTimeout(updateNotifBadge,30);
};
const _openPage=openPage;
openPage=function(key){
  if(key==="categorias") return openAllCats();
  if(key==="veiculos") return setTab("Veículos");
  return _openPage(key);
};
document.addEventListener("DOMContentLoaded",updateNotifBadge);
setTimeout(updateNotifBadge,800);


/* ===== Busca tela cheia ===== */
let ssExpanded=false;
const lsJSON=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d))}catch(e){return d}};
function recentSearches(){ return lsJSON("mt_recent_searches",[]); }
function saveRecentSearch(q){
  q=q.trim(); if(!q)return;
  const list=[q,...recentSearches().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,16);
  localStorage.setItem("mt_recent_searches",JSON.stringify(list));
}
function searchSuggestions(){
  const out=[]; const seen=new Set();
  const push=t=>{ t=String(t||"").trim(); const k=t.toLowerCase();
    if(t&&!seen.has(k)){seen.add(k);out.push(t);} };
  recentSearches().forEach(push);
  const cats=lsJSON("mt_viewed_cats",[]);
  const active=store?store.products.filter(p=>p.active!==false):[];
  cats.forEach(c=>active.filter(p=>p.category===c).slice(0,3)
    .forEach(p=>push(p.name.split(" ").slice(0,3).join(" "))));
  lsJSON("mt_viewed",[]).forEach(id=>{ const p=active.find(x=>x.id===id);
    if(p)push(p.name.split(" ").slice(0,3).join(" ")); });
  [...active].sort((a,b)=>(b.sold||0)-(a.sold||0)).slice(0,8)
    .forEach(p=>push(p.name.split(" ").slice(0,3).join(" ")));
  categories().forEach(push);
  return out;
}
function ssCardHTML(label,p){
  if(!p)return "";
  const off=offPct(p);
  return '<button class="sscard" onclick="closeSearch();openProduct('+p.id+')">'+
    '<div class="sslab">'+esc(label)+'</div>'+
    '<img loading="lazy" src="'+esc(productPhoto(p))+'" alt="">'+
    (off?'<div class="ssold">'+money(p.oldPrice)+'</div>':"")+
    '<div class="ssprice">'+priceHTML(p.price)+'</div>'+
    (off?'<span class="ssoff">'+off+'% OFF</span>':"")+'</button>';
}
function renderSearchHome(){
  if(!store){ $("ssBody").innerHTML=""; return; }
  const chips=searchSuggestions();
  const shown=ssExpanded?chips:chips.slice(0,8);
  const active=store.products.filter(p=>p.active!==false);
  const byId=id=>active.find(p=>p.id===id);
  const viewed=lsJSON("mt_viewed",[]).map(byId).filter(Boolean);
  const cartP=cart.map(i=>byId(i.id)).filter(Boolean);
  const favP=favs().map(byId).filter(Boolean);
  const best=[...active].sort((a,b)=>(b.sold||0)-(a.sold||0));
  const rows=[
    ["Visto",viewed[0]||best[0]],
    ["Quase seu!",cartP[0]||best[1]],
    ["Seu favorito",favP[0]||best[2]],
    ["Para você",best[3]||best[0]]
  ];
  $("ssBody").innerHTML=
    '<div class="sschips">'+shown.map(t=>
      '<button class="sschip" onclick="submitSearch(\''+esc(t).replace(/'/g,"\\'")+'\')">'+esc(t)+'</button>').join("")+'</div>'+
    (chips.length>8?'<button class="ssmore" onclick="ssExpanded=!ssExpanded;renderSearchHome()">'+
      (ssExpanded?"Ver menos ⌃":"Ver mais ⌄")+'</button>':"")+
    '<div class="ssrow">'+rows.map(r=>ssCardHTML(r[0],r[1])).join("")+'</div>';
}
function searchSuggest(){
  const q=$("sq").value.trim().toLowerCase();
  if(!q) return renderSearchHome();
  if(!store) return;
  const hits=store.products.filter(p=>p.active!==false&&
    (p.name+" "+p.category).toLowerCase().includes(q)).slice(0,10);
  const catHits=categories().filter(c=>c.toLowerCase().includes(q));
  $("ssBody").innerHTML=
    catHits.map(c=>'<button class="sssug" onclick="submitSearch(\''+esc(c).replace(/'/g,"\\'")+'\')">'+
      '<span class="sic2">⌕</span>'+esc(c)+'<span class="scat">categoria</span></button>').join("")+
    hits.map(p=>'<button class="sssug" onclick="saveRecentSearch(\''+esc(p.name).replace(/'/g,"\\'")+
      '\');closeSearch();openProduct('+p.id+')"><span class="sic2">⌕</span>'+esc(p.name)+
      '<span class="scat">'+esc(p.category)+'</span></button>').join("")+
    (!hits.length&&!catHits.length?'<p style="color:#777;padding:14px 2px">Nada encontrado para “'+esc(q)+'”. Toque Enter para buscar mesmo assim.</p>':"");
}
function openSearch(){
  if(!store) return;
  $("searchScreen").classList.add("open");
  document.body.style.overflow="hidden";
  $("sq").value=$("q").value||"";
  ssExpanded=false;
  if($("sq").value.trim()) searchSuggest(); else renderSearchHome();
  setTimeout(()=>$("sq").focus(),60);
}
function closeSearch(){
  $("searchScreen").classList.remove("open");
  document.body.style.overflow="";
  if(document.activeElement) document.activeElement.blur();
}
function submitSearch(term){
  const q=(term!==undefined?term:$("sq").value).trim();
  if(!q) return;
  saveRecentSearch(q);
  $("q").value=q;
  closeSearch();
  activeTab="Tudo"; category="Todos"; renderNav(); renderCats();
  go("home"); render();
  setTimeout(()=>{const el=$("gridTitle"); if(el)el.scrollIntoView({behavior:"smooth"});},60);
}
document.addEventListener("keydown",e=>{ if(e.key==="Escape") closeSearch(); });
/* topo amarelo do produto ao rolar */
window.addEventListener("scroll",()=>{
  const bar=$("pdpTop"); if(!bar) return;
  bar.classList.toggle("show",currentView==="product"&&window.scrollY>340);
},{passive:true});

load().then(() => checkOrderReturn());
