// ====== Datos de ejemplo ======
const PRODUCTS = [
  {sku:"FS-001", nombre:"Destornillador Philips", categoria:"Herramientas", precio:3990, oferta:0, img:"", desc:"Punta magnética, mango antideslizante."},
  {sku:"FS-002", nombre:"Juego de llaves Allen", categoria:"Herramientas", precio:7490, oferta:10, img:"", desc:"Set 10 piezas de acero al cromo."},
  {sku:"FS-003", nombre:"Auriculares BT", categoria:"Audio", precio:21990, oferta:15, img:"", desc:"Bluetooth 5.3, cancelación básica."},
  {sku:"FS-004", nombre:"Lámpara LED", categoria:"Hogar", precio:6590, oferta:0, img:"", desc:"Luz cálida 10W, bajo consumo."},
  {sku:"FS-005", nombre:"Multímetro digital", categoria:"Electrónica", precio:18490, oferta:5, img:"", desc:"Auto-range, continuidad y diodos."},
  {sku:"FS-006", nombre:"Parlante portátil", categoria:"Audio", precio:16990, oferta:0, img:"", desc:"12W, batería 10 h, IPX5."},
  {sku:"FS-007", nombre:"Kit soldadura", categoria:"Electrónica", precio:25990, oferta:12, img:"", desc:"Soldador 60W + estaño + soporte."},
  {sku:"FS-008", nombre:"Organizador modular", categoria:"Hogar", precio:9990, oferta:0, img:"", desc:"Plástico reforzado, apilable."}
];

// ====== Utilidades ======
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const fmt = n => n.toLocaleString('es-AR');

// ====== Render de productos ======
function render(){
  const q = ($('#q')?.value || '').toLowerCase();
  const cat = $('#cat')?.value || '';
  const ord = $('#ord')?.value || '';
  let items = PRODUCTS.filter(p => (
    (!cat || p.categoria === cat) &&
    (!q || `${p.nombre} ${p.desc}`.toLowerCase().includes(q))
  ));
  if (ord === 'precio-asc') items.sort((a,b)=>a.precio-b.precio);
  if (ord === 'precio-desc') items.sort((a,b)=>b.precio-a.precio);
  if (ord === 'nombre') items.sort((a,b)=>a.nombre.localeCompare(b.nombre));

  const grid = $('#products-grid');
  grid.innerHTML = items.map(p=>{
    const precio = p.precio;
    const tieneOferta = p.oferta && p.oferta>0;
    const rebajado = tieneOferta ? Math.round(precio*(100-p.oferta)/100) : precio;
    return `
    <article class="card" data-sku="${p.sku}">
      <div class="media">${p.img?`<img src="${p.img}" alt="${p.nombre}">`:'Imagen del producto'}</div>
      <div class="body">
        <h3>${p.nombre}</h3>
        <p class="muted">${p.desc}</p>
        <div style="display:flex;align-items:center;gap:10px">
          <div class="price">$ ${fmt(rebajado)} ${tieneOferta?`<small>$ ${fmt(precio)}</small>`:''}</div>
          ${tieneOferta?`<span class="pill">-${p.oferta}%</span>`:''}
        </div>
      </div>
      <div class="actions">
        <button class="btn btn-ghost" onclick="quickView('${p.sku}')">Ver</button>
        <button class="btn btn-primary" onclick="addToCart('${p.sku}')">Agregar</button>
      </div>
    </article>`
  }).join('');
}

// ====== Carrito con localStorage ======
const CART_KEY = 'fullstock_cart_v1';
let cart = new Map(Object.entries(JSON.parse(localStorage.getItem(CART_KEY) || '{}')));

function saveCart(){
  localStorage.setItem(CART_KEY, JSON.stringify(Object.fromEntries(cart.entries())));
  updateCount();
}
function updateCount(){
  let total = 0; for (const q of cart.values()) total += q; $('#cart-count').textContent = total;
}
function addToCart(sku, qty=1){
  cart.set(sku, (cart.get(sku)||0)+qty); saveCart();
  flash(`Agregado: ${sku}`);
}
function removeFromCart(sku){
  cart.delete(sku); saveCart(); renderCart();
}
function changeQty(sku, delta){
  const q = (cart.get(sku)||0) + delta; if (q<=0) cart.delete(sku); else cart.set(sku, q); saveCart(); renderCart();
}

function toggleCart(){
  const m = $('#cart-modal');
  const show = m.style.display !== 'grid';
  m.style.display = show ? 'grid' : 'none';
  if (show) renderCart();
}

function renderCart(){
  const items = Array.from(cart.entries()).map(([sku, qty])=>{
    const p = PRODUCTS.find(x=>x.sku===sku);
    if (!p) return '';
    const precio = p.oferta? Math.round(p.precio*(100-p.oferta)/100) : p.precio;
    const subtotal = precio*qty;
    return `<div style="display:flex;gap:12px;align-items:center;justify-content:space-between;border:1px solid var(--border);padding:10px 12px;border-radius:12px">
      <div style="display:flex;gap:12px;align-items:center">
        <div style="width:64px;height:48px;background:#0f172a;display:grid;place-items:center">Img</div>
        <div>
          <strong>${p.nombre}</strong>
          <div class="hint">SKU ${p.sku} · $ ${fmt(precio)} c/u</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="btn btn-ghost" onclick="changeQty('${sku}',-1)">–</button>
        <span><b>${qty}</b></span>
        <button class="btn btn-ghost" onclick="changeQty('${sku}',1)">+</button>
      </div>
      <div style="min-width:120px;text-align:right">$ ${fmt(subtotal)}</div>
      <button class="btn btn-ghost" onclick="removeFromCart('${sku}')">Quitar</button>
    </div>`
  }).join('');
  $('#cart-items').innerHTML = items || '<p class="hint">Tu carrito está vacío.</p>';
  const total = Array.from(cart.entries()).reduce((s,[sku, q])=>{
    const p = PRODUCTS.find(x=>x.sku===sku); if (!p) return s;
    const precio = p.oferta? Math.round(p.precio*(100-p.oferta)/100) : p.precio;
    return s + precio*q;
  }, 0);
  $('#cart-total').textContent = fmt(total);
}

function checkout(){
  const lines = Array.from(cart.entries()).map(([sku,q])=>{
    const p = PRODUCTS.find(x=>x.sku===sku); if(!p) return '';
    const precio = p.oferta? Math.round(p.precio*(100-p.oferta)/100) : p.precio;
    return `• ${p.nombre} (x${q}) — $ ${fmt(precio*q)}`;
  }).join('\n');
  const msg = encodeURIComponent(`Hola Full Stock! Me interesa confirmar esta compra:\n\n${lines}\n\nTotal estimado: $ ${$('#cart-total').textContent}`);
  const phone = '+5493764725830'; // EDITAR: tu número en formato internacional
  window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
}

function quickView(sku){
  const p = PRODUCTS.find(x=>x.sku===sku); if (!p) return alert(sku);
  alert(`${p.nombre}\n\n${p.desc}\n\nPrecio: $ ${fmt(p.precio)}${p.oferta?` (-${p.oferta}% oferta)`:''}`);
}

// Mensaje flash liviano
function flash(text){
  const d = document.createElement('div');
  d.textContent = text;
  d.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#111827;border:1px solid var(--border);padding:10px 14px;border-radius:12px;box-shadow:var(--shadow);z-index:1000';
  document.body.appendChild(d);
  setTimeout(()=>d.remove(), 1400);
}

// Contacto
function submitForm(ev){
  ev.preventDefault();
  const name = $('#name').value.trim();
  const email = $('#email').value.trim();
  const message = $('#message').value.trim();
  const phone = '+5493764725830'; // EDITAR: tu número en formato internacional
  const texto = encodeURIComponent(`Hola, soy ${name} (${email}).\nQuiero consultar: ${message}`);
  window.open(`https://wa.me/${phone}?text=${texto}`, '_blank');
  return false;
}

// Año y link visible
document.getElementById('year').textContent = new Date().getFullYear();
(function syncWa(){
  const visible = '3764725830';
  const a = document.getElementById('wa-link'); if (a) a.textContent = visible;
})();

// Init
render();
updateCount();