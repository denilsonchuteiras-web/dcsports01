import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const app = document.querySelector("#app");
const modalRoot = document.querySelector("#modal-root");
const toastRoot = document.querySelector("#toast-root");
const phoneFallback = "5585921747213";
let supabase = null;
let settings = null;
let currentUser = null;
let isOwner = false;
let adminTab = "products";
let catalogProducts = [];
let routeToken = 0;
let adminProducts = [];
let adminOrders = [];
let editingProductId = null;

const money = value => Number(value || 0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slugify = value => String(value||"produto").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const waNumber = () => String(settings?.whatsapp || phoneFallback).replace(/\D/g,"");
const waLink = product => `https://wa.me/${waNumber()}?text=${encodeURIComponent(`Olá! Tenho interesse no produto ${product.name} da DC SPORTS01. Pode me passar mais informações?`)}`;
const placeholder = `<div class="product-placeholder"><i></i></div>`;
const imageMarkup = (images, alt="Chuteira") => images?.[0] ? `<img src="${esc(images[0])}" alt="${esc(alt)}" loading="lazy">` : placeholder;

function toast(message, error=false) {
  const el=document.createElement("div"); el.className=`toast${error?" error":""}`; el.textContent=message;
  toastRoot.append(el); setTimeout(()=>el.remove(),3500);
}
function ready() {
  return supabase && SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("COLE_AQUI") && SUPABASE_ANON_KEY.length>20 && !SUPABASE_ANON_KEY.includes("COLE_AQUI");
}
function go(path) {
  location.hash = path;
  window.scrollTo(0,0);
  renderRoute();
}
function route() {
  const p=(location.hash.replace(/^#/,"").replace(/\/+$/,"")) || "/";
  if(p==="/admin") return "admin";
  if(p==="/catalogo") return "catalog";
  return "home";
}
function setActiveNav() {
  document.querySelectorAll("[data-route]").forEach(a=>a.classList.toggle("active",a.dataset.route===route()));
}
async function loadSettings() {
  if(!ready()) return;
  const {data,error}=await supabase.from("public_storefront_settings").select("*").maybeSingle();
  if(!error && data) settings=data;
}
function benefitsMarkup() {
  const items=[
    [settings?.pix_benefit || "10% OFF no Pix","ECONOMIZE NO PIX"],
    [settings?.card_benefit || "Até 5x sem juros no cartão","PAGUE COM FACILIDADE"],
    [settings?.shipping_benefit || "Frete grátis a partir de R$ 419,90","ENTREGA"],
    [settings?.warranty_benefit || "7 dias de garantia","MAIS TRANQUILIDADE"],
    [settings?.tracking_benefit || "Código de rastreamento","ACOMPANHE O PEDIDO"]
  ];
  return items.map(([a,b])=>`<div class="benefit"><strong>${esc(a)}</strong><span>${esc(b)}</span></div>`).join("");
}
function productCard(p) {
  return `<article class="product-card">
    <div class="product-image">${imageMarkup(p.images,p.name)}<span class="product-type">${esc(p.type)}</span></div>
    <div class="product-info"><h3>${esc(p.name)}</h3><p>${esc(p.description || "Consulte detalhes, numeração e disponibilidade.")}</p>
    <div class="product-actions"><button class="btn-small" data-detail="${p.id}">VER DETALHES</button><a class="btn-small" href="${waLink(p)}" target="_blank" rel="noopener">CONSULTAR ↗</a></div></div>
  </article>`;
}
function homeMarkup() {
  return `<section class="hero">
    <div class="hero-copy"><div class="eyebrow">${esc(settings?.hero_kicker || "CHUTEIRAS IMPORTADAS")}</div>
      <h1>${esc(settings?.hero_title || "ALTO DESEMPENHO")} <em>EM CAMPO.</em></h1>
      <p>${esc(settings?.hero_subtitle || "Encontre o modelo certo para o seu estilo de jogo. Consulte disponibilidade e numeração diretamente com nossa equipe.")}</p>
      <div class="hero-actions"><a class="btn-primary" href="#/catalogo">EXPLORAR CATÁLOGO <span>↗</span></a><a class="btn-outline" href="https://wa.me/${waNumber()}" target="_blank" rel="noopener">FALAR COM A LOJA</a></div>
    </div>
    <div class="hero-art" aria-label="Ilustração abstrata de chuteira"><div class="hero-orbit"></div><div class="boot-illustration"><div class="sole"></div><div class="upper"></div><div class="stripe"></div><div class="laces"></div></div><span class="art-label">DC SPORTS01 • FOOTBALL CULTURE</span></div>
  </section>
  <section class="benefits">${benefitsMarkup()}</section>
  <section class="section"><div class="section-head"><div><div class="section-kicker">SELEÇÃO DC SPORTS</div><h2>ESCOLHA SEU<br>PRÓXIMO JOGO.</h2></div><p>Modelos para diferentes tipos de campo. Veja o catálogo e consulte nossa equipe para confirmar numeração e disponibilidade.</p></div>
    <div class="product-grid">${catalogProducts.slice(0,3).map(productCard).join("") || `<div class="empty-state" style="grid-column:1/-1"><strong>Catálogo em atualização</strong>Em breve, novos modelos estarão disponíveis. Fale com nossa equipe pelo WhatsApp.</div>`}</div>
  </section>
  <section class="section"><div class="section-head"><div><div class="section-kicker">DC SPORTS</div><h2>NOSSAS<br>ARTES.</h2></div><p>Condições da loja e novidades da DC Sports.</p></div>
    <div class="product-grid">
      <img src="assets/artes/dc-sports-story-2026-12-15-logo.jpg" alt="Bem-vindo à DC Sports" style="width:100%;border-radius:12px">
      <img src="assets/artes/dc-sports-story-link-adaptado.jpg" alt="Escolha sua chuteira" style="width:100%;border-radius:12px">
      <img src="assets/artes/dc-sports-arte-story-modelo-logo-original.jpg" alt="Condições DC Sports" style="width:100%;border-radius:12px">
      <img src="assets/artes/dc-sports-banner-v2-mobile.jpg" alt="Banner DC Sports" style="width:100%;border-radius:12px">
    </div>
  </section>
  <section class="cta-band"><div><h2>SEU JOGO.<br>SEU ESTILO.</h2><p>Encontre a chuteira ideal para Campo, Society ou Futsal. Consulte nossa equipe e tire suas dúvidas antes de comprar.</p></div><a class="btn-dark" href="https://wa.me/${waNumber()}" target="_blank" rel="noopener">CONSULTAR PELO WHATSAPP ↗</a></section>`;
}
async function fetchCatalog() {
  if(!ready()) { catalogProducts=[]; return; }
  const {data,error}=await supabase.from("public_products").select("id,name,slug,type,brand,description,images,sizes,available,created_at").order("created_at",{ascending:false});
  if(error) throw error;
  catalogProducts=data||[];
}
function catalogMarkup() {
  return `<section class="page-title"><div class="eyebrow">ENCONTRE SEU MODELO</div><h1>CATÁLOGO DC SPORTS</h1><p>Explore os modelos por modalidade. Não exibimos preços no catálogo: consulte nossa equipe pelo WhatsApp para confirmar valores, numeração e disponibilidade.</p></section>
  <section class="section" style="padding-top:35px"><div class="catalog-controls">
    <input id="catalog-search" class="field" placeholder="Buscar modelo ou marca..." aria-label="Buscar modelo ou marca">
    <select id="catalog-type" class="select-field"><option value="">Todas as modalidades</option><option>Campo</option><option>Society</option><option>Futsal</option></select>
    <select id="catalog-availability" class="select-field"><option value="">Todas</option><option value="available">Disponíveis</option><option value="unavailable">Indisponíveis</option></select>
  </div><div id="catalog-results" class="product-grid">${catalogProducts.map(productCard).join("") || `<div class="empty-state" style="grid-column:1/-1"><strong>Nenhum produto cadastrado</strong>Adicione os produtos na sala do administrador para que apareçam aqui.</div>`}</div></section>`;
}
function filterCatalog() {
  const q=(document.querySelector("#catalog-search")?.value||"").toLowerCase().trim();
  const type=document.querySelector("#catalog-type")?.value||"";
  const avail=document.querySelector("#catalog-availability")?.value||"";
  const list=catalogProducts.filter(p=>(!q||`${p.name} ${p.brand||""} ${p.description||""}`.toLowerCase().includes(q))&&(!type||p.type===type)&&(!avail||(avail==="available"?p.available:p.available===false)));
  const target=document.querySelector("#catalog-results");
  if(target) target.innerHTML=list.map(productCard).join("")||`<div class="empty-state" style="grid-column:1/-1"><strong>Nenhum resultado</strong>Experimente alterar os filtros.</div>`;
}
function showProduct(id) {
  const p=catalogProducts.find(x=>x.id===id);
  if(!p) return;
  modalRoot.innerHTML=`<div class="modal-backdrop" data-close-modal><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(p.name)}">
    <button class="modal-close" data-close-modal aria-label="Fechar">×</button><div class="modal-product"><div class="product-image">${imageMarkup(p.images,p.name)}</div><div><div class="eyebrow">${esc(p.type)}${p.brand?` • ${esc(p.brand)}`:""}</div><h2>${esc(p.name)}</h2><p>${esc(p.description||"Consulte detalhes e disponibilidade com nossa equipe.")}</p><p><strong>Numerações:</strong> ${esc((p.sizes||[]).join(", ")||"Consulte disponibilidade")}</p><p><strong>Disponibilidade:</strong> ${p.available?"Consulte a equipe":"Indisponível no momento"}</p><a class="btn-primary" href="${waLink(p)}" target="_blank" rel="noopener">CONSULTAR NO WHATSAPP ↗</a></div></div></div></div>`;
}
function configMissingMarkup() {
  return `<section class="admin-wrap"><div class="admin-login"><div class="eyebrow">CONFIGURAÇÃO INICIAL</div><h1>Conecte sua loja</h1><p>O site está pronto para receber o banco de dados. Para ativar catálogo e sala do administrador, configure a URL e a chave pública do Supabase no arquivo <strong>config.js</strong>, depois execute o script SQL incluído na pasta supabase.</p><a class="btn-primary" href="https://supabase.com/dashboard" target="_blank" rel="noopener">ABRIR SUPABASE ↗</a></div></section>`;
}
function adminLoginMarkup() {
  return `<section class="admin-wrap"><div class="admin-login"><div class="eyebrow">ACESSO RESTRITO</div><h1>SALA DO ADMINISTRADOR</h1><p>Entre com o e-mail e a senha da conta de proprietário cadastrada no Supabase. Não existe cadastro público.</p>
  <form id="login-form" class="form-stack"><div class="form-group"><label>E-mail</label><input name="email" type="email" autocomplete="username" required></div><div class="form-group"><label>Senha</label><input name="password" type="password" autocomplete="current-password" required></div><button class="btn-primary" type="submit">ENTRAR NO PAINEL →</button><div id="login-error" class="helper"></div></form></div></section>`;
}
async function checkOwner() {
  const {data:{user},error}=await supabase.auth.getUser();
  if(error||!user) { currentUser=null; isOwner=false; return false; }
  currentUser=user;
  const {data, error:roleError}=await supabase.from("user_roles").select("role").eq("user_id",user.id).maybeSingle();
  isOwner=!roleError && data?.role==="owner";
  return isOwner;
}
async function loadAdminData() {
  const [p,o]=await Promise.all([
    supabase.from("products").select("*").order("created_at",{ascending:false}),
    supabase.from("orders").select("*").order("created_at",{ascending:false})
  ]);
  if(p.error) throw p.error; if(o.error) throw o.error;
  adminProducts=p.data||[]; adminOrders=o.data||[];
}
function adminShell(content) {
  return `<section class="admin-wrap"><div class="admin-top"><div><div class="eyebrow">DC SPORTS01 • CONTROLE DA LOJA</div><h1>SALA DO ADMINISTRADOR</h1><p>${esc(currentUser?.email||"Proprietário")}</p></div><button class="btn-outline" id="logout-btn">SAIR DA CONTA</button></div>
  <div class="admin-tabs"><button class="admin-tab ${adminTab==="products"?"active":""}" data-tab="products">PRODUTOS</button><button class="admin-tab ${adminTab==="orders"?"active":""}" data-tab="orders">PEDIDOS</button><button class="admin-tab ${adminTab==="stock"?"active":""}" data-tab="stock">ESTOQUE</button><button class="admin-tab ${adminTab==="settings"?"active":""}" data-tab="settings">LOJA / CONFIGURAÇÕES</button></div>${content}</section>`;
}
function adminProductsMarkup() {
  return `<div class="admin-panel"><div class="admin-panel-head"><div><h2>Produtos cadastrados</h2><p class="helper">Valores e custos ficam restritos a esta área administrativa.</p></div><button class="btn-primary" id="new-product">+ NOVO PRODUTO</button></div>
  <div class="data-table-wrap"><table class="data-table"><thead><tr><th>Produto</th><th>Modalidade</th><th>Estoque</th><th>Preço interno</th><th>Status</th><th>Ações</th></tr></thead><tbody>
  ${adminProducts.map(p=>`<tr><td><strong>${esc(p.name)}</strong>${p.is_example?`<br><span class="helper">DEMONSTRAÇÃO</span>`:""}</td><td>${esc(p.type)}</td><td>${p.stock}</td><td>${money(p.sale_price)}</td><td><span class="status-pill">${p.active?"Ativo":"Oculto"}</span></td><td><div class="table-actions"><button data-edit-product="${p.id}">Editar</button><button class="btn-danger" data-delete-product="${p.id}">Excluir</button></div></td></tr>`).join("")||`<tr><td colspan="6">Nenhum produto cadastrado.</td></tr>`}
  </tbody></table></div></div>`;
}
function adminOrdersMarkup() {
  return `<div class="admin-panel"><div class="admin-panel-head"><div><h2>Pedidos</h2><p class="helper">Registre pedidos recebidos pelo WhatsApp ou por atendimento manual.</p></div><button class="btn-primary" id="new-order">+ REGISTRAR PEDIDO</button></div>
  <div class="data-table-wrap"><table class="data-table"><thead><tr><th>Cliente</th><th>Data</th><th>Status</th><th>Total interno</th><th>Rastreamento</th><th>Atualizar</th></tr></thead><tbody>
  ${adminOrders.map(o=>`<tr><td><strong>${esc(o.customer_name)}</strong><br><span class="helper">${esc(o.customer_phone)}</span></td><td>${new Date(o.created_at).toLocaleDateString("pt-BR")}</td><td><select class="select-field order-status" data-order-status="${o.id}">${["Novo","Em separação","Enviado","Concluído","Cancelado"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></td><td>${money(o.internal_total)}</td><td><input class="field" style="min-width:120px;width:145px" value="${esc(o.tracking_code)}" data-tracking="${o.id}" placeholder="Código"></td><td><button class="btn-small" data-save-order="${o.id}">SALVAR</button></td></tr>`).join("")||`<tr><td colspan="6">Nenhum pedido registrado.</td></tr>`}
  </tbody></table></div></div>`;
}
function adminStockMarkup() {
  return `<div class="admin-panel"><h2>Controle de estoque</h2><p class="helper">Registre entradas e saídas. O saldo atualizado aparece no catálogo apenas como disponibilidade, nunca como quantidade ou preço.</p>
  <div class="data-table-wrap"><table class="data-table"><thead><tr><th>Produto</th><th>Saldo atual</th><th>Ajuste (+/-)</th><th>Motivo</th><th>Ação</th></tr></thead><tbody>
  ${adminProducts.map(p=>`<tr><td>${esc(p.name)}</td><td class="${p.stock<=2?"stock-low":""}">${p.stock}</td><td><input class="field" type="number" step="1" value="0" style="width:90px" data-stock-delta="${p.id}"></td><td><input class="field" value="Ajuste manual" style="width:150px" data-stock-reason="${p.id}"></td><td><button class="btn-small" data-stock-save="${p.id}">ATUALIZAR</button></td></tr>`).join("")||`<tr><td colspan="5">Cadastre produtos para controlar o estoque.</td></tr>`}
  </tbody></table></div></div>`;
}
function adminSettingsMarkup() {
  const s=settings||{};
  return `<div class="admin-panel"><h2>Informações da loja</h2><form id="settings-form" class="form-stack">
  <div class="form-row"><div class="form-group"><label>Chamada principal</label><input name="hero_kicker" value="${esc(s.hero_kicker||"CHUTEIRAS IMPORTADAS")}"></div><div class="form-group"><label>Título principal</label><input name="hero_title" value="${esc(s.hero_title||"ALTO DESEMPENHO EM CAMPO")}"></div></div>
  <div class="form-group"><label>Texto de apoio</label><textarea name="hero_subtitle">${esc(s.hero_subtitle||"")}</textarea></div>
  <div class="form-row"><div class="form-group"><label>Benefício Pix</label><input name="pix_benefit" value="${esc(s.pix_benefit||"10% OFF no Pix")}"></div><div class="form-group"><label>Benefício cartão</label><input name="card_benefit" value="${esc(s.card_benefit||"Até 5x sem juros no cartão")}"></div></div>
  <div class="form-row"><div class="form-group"><label>Frete</label><input name="shipping_benefit" value="${esc(s.shipping_benefit||"Frete grátis a partir de R$ 419,90")}"></div><div class="form-group"><label>Garantia</label><input name="warranty_benefit" value="${esc(s.warranty_benefit||"7 dias de garantia")}"></div></div>
  <div class="form-row"><div class="form-group"><label>Rastreamento</label><input name="tracking_benefit" value="${esc(s.tracking_benefit||"Código de rastreamento")}"></div><div class="form-group"><label>WhatsApp (somente números)</label><input name="whatsapp" value="${esc(s.whatsapp||phoneFallback)}"></div></div>
  <div class="form-group"><label>Instagram (URL)</label><input name="instagram" value="${esc(s.instagram||"https://instagram.com/dc.sports01")}"></div>
  <button class="btn-primary" type="submit">SALVAR CONFIGURAÇÕES</button></form></div>`;
}
function adminContent() {
  const total=adminProducts.length, active=adminProducts.filter(p=>p.active).length, low=adminProducts.filter(p=>p.stock<=2).length, open=adminOrders.filter(o=>!["Concluído","Cancelado"].includes(o.status)).length;
  const stats=`<div class="stats-grid"><div class="stat-card"><span>Produtos</span><strong>${total}</strong></div><div class="stat-card"><span>Ativos</span><strong>${active}</strong></div><div class="stat-card"><span>Estoque baixo</span><strong>${low}</strong></div><div class="stat-card"><span>Pedidos em aberto</span><strong>${open}</strong></div></div>`;
  let panel=adminTab==="products"?adminProductsMarkup():adminTab==="orders"?adminOrdersMarkup():adminTab==="stock"?adminStockMarkup():adminSettingsMarkup();
  return adminShell(stats+panel);
}
async function renderAdmin() {
  if(!ready()){app.innerHTML=configMissingMarkup();return;}
  app.innerHTML=`<section class="admin-wrap"><div class="page-loading"><span class="spinner"></span> Verificando acesso...</div></section>`;
  try {
    const ok=await checkOwner();
    if(!currentUser){app.innerHTML=adminLoginMarkup();return;}
    if(!ok){await supabase.auth.signOut();currentUser=null;app.innerHTML=adminLoginMarkup();toast("Esta conta não tem permissão de proprietário.",true);return;}
    await loadAdminData();
    app.innerHTML=adminContent();
  } catch(e){app.innerHTML=`<section class="admin-wrap"><div class="admin-panel">Não foi possível carregar o painel: ${esc(e.message)}</div></section>`;}
}
function productFormMarkup(p={}) {
  editingProductId=p.id||null;
  return `<div class="modal-backdrop"><div class="modal"><button class="modal-close" data-close-modal>×</button><div class="eyebrow">CADASTRO DE PRODUTO</div><h2 style="font:800 34px var(--display);margin:8px 0 20px">${p.id?"EDITAR PRODUTO":"NOVO PRODUTO"}</h2>
  <form id="product-form" class="form-stack">
    <div class="form-row"><div class="form-group"><label>Nome do produto</label><input name="name" required value="${esc(p.name||"")}"></div><div class="form-group"><label>Marca (opcional)</label><input name="brand" value="${esc(p.brand||"")}"></div></div>
    <div class="form-row"><div class="form-group"><label>Modalidade</label><select name="type"><option ${p.type==="Campo"?"selected":""}>Campo</option><option ${p.type==="Society"?"selected":""}>Society</option><option ${p.type==="Futsal"?"selected":""}>Futsal</option></select></div><div class="form-group"><label>Numerações (separe por vírgula)</label><input name="sizes" value="${esc((p.sizes||[]).join(", "))}" placeholder="38, 39, 40, 41"></div></div>
    <div class="form-group"><label>Descrição</label><textarea name="description">${esc(p.description||"")}</textarea></div>
    <div class="form-row"><div class="form-group"><label>Custo interno (R$)</label><input name="cost_price" type="number" step=".01" min="0" value="${p.cost_price||0}"></div><div class="form-group"><label>Preço de venda interno (R$)</label><input name="sale_price" type="number" step=".01" min="0" value="${p.sale_price||0}"></div></div>
    <div class="form-row"><div class="form-group"><label>Estoque inicial</label><input name="stock" type="number" min="0" step="1" value="${p.stock??0}"></div><div class="form-group"><label>Imagem do produto</label><input name="image" type="file" accept="image/png,image/jpeg,image/webp"><span class="helper">JPG, PNG ou WebP até 5 MB.</span></div></div>
    <div class="form-row"><label class="inline-check"><input name="active" type="checkbox" ${p.active===false?"":"checked"}> Produto ativo no catálogo</label><label class="inline-check"><input name="is_example" type="checkbox" ${p.is_example?"checked":""}> Produto de demonstração</label></div>
    <div class="form-group"><label>URL da imagem existente (opcional)</label><input name="image_url" value="${esc((p.images||[])[0]||"")}" placeholder="https://..."></div>
    <button class="btn-primary" type="submit">SALVAR PRODUTO</button></form></div></div>`;
}
function orderFormMarkup() {
  return `<div class="modal-backdrop"><div class="modal"><button class="modal-close" data-close-modal>×</button><div class="eyebrow">ATENDIMENTO / VENDA</div><h2 style="font:800 34px var(--display);margin:8px 0 20px">REGISTRAR PEDIDO</h2>
  <form id="order-form" class="form-stack"><div class="form-row"><div class="form-group"><label>Nome do cliente</label><input name="customer_name" required></div><div class="form-group"><label>Telefone</label><input name="customer_phone"></div></div>
  <div class="form-row"><div class="form-group"><label>Status</label><select name="status">${["Novo","Em separação","Enviado","Concluído","Cancelado"].map(s=>`<option>${s}</option>`).join("")}</select></div><div class="form-group"><label>Código de rastreamento</label><input name="tracking_code"></div></div>
  <div class="form-group"><label>Itens (produto / quantidade / preço unitário)</label><div id="order-items">${adminProducts.filter(p=>p.active).map(p=>`<label class="inline-check" style="margin:7px 0"><input type="checkbox" data-order-product="${p.id}"> ${esc(p.name)} — estoque ${p.stock} <input class="field" style="width:65px;min-height:30px;padding:5px" type="number" min="1" value="1" data-order-qty="${p.id}"> <input class="field" style="width:95px;min-height:30px;padding:5px" type="number" min="0" step=".01" value="${p.sale_price||0}" data-order-price="${p.id}"></label>`).join("")||"Cadastre produtos ativos primeiro."}</div></div>
  <div class="form-group"><label>Total interno do pedido (R$)</label><input name="internal_total" type="number" min="0" step=".01" value="0"></div><div class="form-group"><label>Observações</label><textarea name="notes"></textarea></div>
  <label class="inline-check"><input name="deduct_stock" type="checkbox" checked> Dar baixa no estoque ao registrar</label><button class="btn-primary" type="submit">REGISTRAR PEDIDO</button></form></div></div>`;
}
async function saveProduct(form) {
  const fd=new FormData(form);
  const name=String(fd.get("name")||"").trim();
  if(!name) throw new Error("Informe o nome do produto.");
  const slug=slugify(name)+"-"+Math.random().toString(36).slice(2,6);
  let images=[];
  const url=String(fd.get("image_url")||"").trim();
  if(url) images=[url];
  const file=fd.get("image");
  if(file && file.size>0) {
    if(file.size>5*1024*1024) throw new Error("A imagem deve ter até 5 MB.");
    const ext=file.name.split(".").pop().toLowerCase();
    const path=`${crypto.randomUUID()}.${ext}`;
    const {error:upErr}=await supabase.storage.from("product-images").upload(path,file,{upsert:true,contentType:file.type});
    if(upErr) throw upErr;
    const {data}=supabase.storage.from("product-images").getPublicUrl(path);
    images=[data.publicUrl];
  }
  const payload={name,slug:editingProductId?adminProducts.find(p=>p.id===editingProductId)?.slug:slug,type:fd.get("type"),brand:fd.get("brand")||"",description:fd.get("description")||"",images,sizes:String(fd.get("sizes")||"").split(",").map(s=>s.trim()).filter(Boolean),stock:Math.max(0,Number(fd.get("stock")||0)),cost_price:Math.max(0,Number(fd.get("cost_price")||0)),sale_price:Math.max(0,Number(fd.get("sale_price")||0)),active:fd.get("active")==="on",available:Number(fd.get("stock")||0)>0,is_example:fd.get("is_example")==="on"};
  let result;
  if(editingProductId) {
    if(!images.length) payload.images=adminProducts.find(p=>p.id===editingProductId)?.images||[];
    delete payload.slug;
    result=await supabase.from("products").update(payload).eq("id",editingProductId);
  } else result=await supabase.from("products").insert(payload);
  if(result.error) throw result.error;
  modalRoot.innerHTML=""; await loadAdminData(); app.innerHTML=adminContent(); toast("Produto salvo com sucesso.");
}
async function saveOrder(form) {
  const fd=new FormData(form);
  const items=[];
  for(const p of adminProducts.filter(p=>p.active)) {
    if(form.querySelector(`[data-order-product="${p.id}"]`)?.checked) {
      const quantity=Math.max(1,Number(form.querySelector(`[data-order-qty="${p.id}"]`)?.value||1));
      const unit_price=Math.max(0,Number(form.querySelector(`[data-order-price="${p.id}"]`)?.value||0));
      items.push({product_id:p.id,name:p.name,quantity,unit_price});
    }
  }
  if(!items.length) throw new Error("Selecione pelo menos um produto.");
  const {error}=await supabase.rpc("admin_create_order",{p_customer_name:fd.get("customer_name"),p_customer_phone:fd.get("customer_phone")||"",p_status:fd.get("status"),p_tracking_code:fd.get("tracking_code")||"",p_items:items,p_internal_total:Number(fd.get("internal_total")||0),p_notes:fd.get("notes")||"",p_deduct_stock:fd.get("deduct_stock")==="on"});
  if(error) throw error;
  modalRoot.innerHTML=""; await loadAdminData(); app.innerHTML=adminContent(); toast("Pedido registrado.");
}
async function handleAdminClick(e) {
  const tab=e.target.closest("[data-tab]");
  if(tab){adminTab=tab.dataset.tab;app.innerHTML=adminContent();return;}
  const edit=e.target.closest("[data-edit-product]");
  if(edit){const p=adminProducts.find(x=>x.id===edit.dataset.editProduct);modalRoot.innerHTML=productFormMarkup(p);return;}
  const del=e.target.closest("[data-delete-product]");
  if(del){if(!confirm("Excluir este produto?"))return;const {error}=await supabase.from("products").delete().eq("id",del.dataset.deleteProduct);if(error)toast(error.message,true);else{await loadAdminData();app.innerHTML=adminContent();toast("Produto excluído.");}return;}
  const detail=e.target.closest("[data-detail]");
  if(detail){showProduct(detail.dataset.detail);return;}
  const newP=e.target.closest("#new-product");
  if(newP){modalRoot.innerHTML=productFormMarkup();return;}
  const newO=e.target.closest("#new-order");
  if(newO){modalRoot.innerHTML=orderFormMarkup();return;}
  const stock=e.target.closest("[data-stock-save]");
  if(stock){
    const id=stock.dataset.stockSave, delta=Number(document.querySelector(`[data-stock-delta="${id}"]`).value||0), reason=document.querySelector(`[data-stock-reason="${id}"]`).value||"Ajuste manual";
    const p=adminProducts.find(x=>x.id===id); const next=p.stock+delta;
    if(!Number.isInteger(delta)||next<0){toast("Ajuste inválido: o estoque não pode ficar negativo.",true);return;}
    const {error}=await supabase.from("products").update({stock:next,available:next>0}).eq("id",id);
    if(error){toast(error.message,true);return;}
    const {error:movErr}=await supabase.from("stock_movements").insert({product_id:id,product_name:p.name,quantity_change:delta,reason});
    if(movErr){toast("Estoque atualizado, mas não foi possível registrar o histórico: "+movErr.message,true);return;}
    await loadAdminData();app.innerHTML=adminContent();toast("Estoque atualizado.");return;
  }
  const saveO=e.target.closest("[data-save-order]");
  if(saveO){
    const id=saveO.dataset.saveOrder;
    const status=document.querySelector(`[data-order-status="${id}"]`).value;
    const tracking_code=document.querySelector(`[data-tracking="${id}"]`).value;
    const {error}=await supabase.from("orders").update({status,tracking_code}).eq("id",id);
    if(error)toast(error.message,true);else{await loadAdminData();app.innerHTML=adminContent();toast("Pedido atualizado.");}
  }
}
async function renderRoute() {
  const token=++routeToken;
  setActiveNav();
  const r=route();
  if(!ready()) { app.innerHTML=r==="admin"?configMissingMarkup():homeMarkup(); return; }
  if(r==="admin"){await renderAdmin();return;}
  if(r==="catalog"){
    app.innerHTML=`<section class="page-loading"><span class="spinner"></span> Carregando catálogo...</section>`;
    try{await loadSettings();await fetchCatalog();if(token!==routeToken)return;app.innerHTML=catalogMarkup();}catch(e){app.innerHTML=`<section class="section"><div class="empty-state"><strong>Não foi possível carregar o catálogo</strong>${esc(e.message)}</div></section>`;}
    return;
  }
  try{await loadSettings();await fetchCatalog();if(token!==routeToken)return;app.innerHTML=homeMarkup();}catch(e){app.innerHTML=homeMarkup();toast("Não foi possível atualizar os produtos: "+e.message,true);}
}
function bindGlobalEvents() {
  document.addEventListener("click",async e=>{
    const routeLink=e.target.closest("a[href='#/'],a[href='#/catalogo'],a[href='#/admin']");
    if(routeLink && !e.metaKey && !e.ctrlKey){e.preventDefault();document.querySelector("#main-nav")?.classList.remove("open");go(routeLink.getAttribute("href").replace(/^#/,""));return;}
    if(e.target.closest("#mobile-menu")){document.querySelector("#main-nav")?.classList.toggle("open");return;}
    if(e.target.closest("[data-close-modal]")){modalRoot.innerHTML="";return;}
    if(e.target.closest("[data-detail]")||e.target.closest("[data-tab]")||e.target.closest("[data-edit-product]")||e.target.closest("[data-delete-product]")||e.target.closest("#new-product")||e.target.closest("#new-order")||e.target.closest("[data-stock-save]")||e.target.closest("[data-save-order]")) {
      try{await handleAdminClick(e);}catch(err){toast(err.message||"Erro inesperado.",true);}
    }
    if(e.target.closest("#logout-btn")){await supabase.auth.signOut();currentUser=null;isOwner=false;renderAdmin();}
  });
  document.addEventListener("input",e=>{if(["catalog-search","catalog-type","catalog-availability"].includes(e.target.id))filterCatalog();});
  document.addEventListener("change",e=>{if(["catalog-type","catalog-availability"].includes(e.target.id))filterCatalog();});
  document.addEventListener("submit",async e=>{
    if(e.target.id==="login-form"){
      e.preventDefault();const fd=new FormData(e.target);const out=document.querySelector("#login-error");out.textContent="Verificando...";
      const {error}=await supabase.auth.signInWithPassword({email:fd.get("email"),password:fd.get("password")});
      if(error){out.textContent=error.message;return;}
      await renderAdmin();return;
    }
    if(e.target.id==="product-form"){e.preventDefault();const btn=e.target.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="SALVANDO...";try{await saveProduct(e.target);}catch(err){toast(err.message,true);btn.disabled=false;btn.textContent="SALVAR PRODUTO";}return;}
    if(e.target.id==="order-form"){e.preventDefault();const btn=e.target.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="REGISTRANDO...";try{await saveOrder(e.target);}catch(err){toast(err.message,true);btn.disabled=false;btn.textContent="REGISTRAR PEDIDO";}return;}
    if(e.target.id==="settings-form"){
      e.preventDefault();const fd=new FormData(e.target);const payload=Object.fromEntries(fd.entries());
      const {error}=await supabase.from("storefront_settings").upsert({id:true,...payload});
      if(error){toast(error.message,true);return;}await loadSettings();app.innerHTML=adminContent();toast("Configurações salvas.");return;
    }
  });
  window.addEventListener("hashchange",renderRoute);
}
if(ready()) supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
document.querySelector("#year").textContent=new Date().getFullYear();
bindGlobalEvents();
renderRoute();
