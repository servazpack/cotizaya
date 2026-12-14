// TeLoCotizo · app para cotizar en 1 minuto y mandar por WhatsApp
'use strict';
const KEY = 'cotizaya.v1'; // nombre interno viejo: no cambiarlo, es donde están los datos guardados
const VERSION = '1.0';

/* ================= CÓDIGOS (solo la huella SHA-256 de 'cotizaya|CODIGO') ================= */
const CODES = {
  acceso:   '837c38b59dd8e1c37eea50691f8c7d5c52c8b3ccb41dd2e69450ba9b454c78c4',
  pro:      '548a9599b32a88134d93cbd8deb0d130d73a833052a7c459da5514b69d8f98d0',
  stock:    '5232c0b606b525ca2e7fe52f58b3e146d5570d06328dda94da32ef5f935bb61a',
  mayorista:'d26abdafff6a8da5653abbd9af458d81e439e8383443bf2b167abb24323693f6',
  wa:       'a7ca6cf6c99fdd466bd904087401f7074705267dd30f27853bfdfbe23c55812e',
  resp:     'a1e2775b5dfee9ee7fa6bed88b2d3c8c34253a5d103b07f67eb622ad83a54bb9'
};
const MODULOS = {
  pro:      {nombre:'Cotización Pro con tu logo', e:'📄', desc:'Tu cotización sale como imagen, con tu logo, tus datos de pago y la fecha de validez. Se ve profesional y se manda en un toque.'},
  stock:    {nombre:'Control de Stock', e:'📦', desc:'Cuánto te queda de cada producto, aviso cuando algo se está terminando y la lista para pedirle a tu proveedor por WhatsApp. Se descuenta solo cuando marcas una venta.'},
  mayorista:{nombre:'Modo Mayorista', e:'🏬', desc:'Precios especiales para negocios que te compran por cantidad: se aplican solos al elegir un cliente mayorista, y repites su pedido de siempre en un toque.'},
  wa:       {nombre:'WhatsApp Business listo', e:'💚', extra:true, desc:'Te arma la descripción de cada producto, los textos de tu perfil y tus imágenes para cargar tu catálogo de WhatsApp.'},
  resp:     {nombre:'Respuestas a objeciones', e:'🗣️', extra:true, desc:'Eliges lo que te respondió el cliente y sale tu mensaje listo, con su nombre y su total.'}
};

/* ================= SHA-256 (sin depender del navegador) ================= */
const K256 = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
function sha256(str){
  const ror = (x,n) => (x>>>n) | (x<<(32-n));
  const bytes = new TextEncoder().encode(str);
  const l = bytes.length, len = ((l + 9 + 63) >> 6) << 6;
  const m = new Uint8Array(len); m.set(bytes); m[l] = 0x80;
  const dv = new DataView(m.buffer);
  dv.setUint32(len - 4, (l * 8) >>> 0); dv.setUint32(len - 8, Math.floor(l * 8 / 4294967296));
  let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const w = new Uint32Array(64);
  for(let i = 0; i < len; i += 64){
    for(let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t*4);
    for(let t = 16; t < 64; t++){
      const a = w[t-15], b = w[t-2];
      w[t] = (w[t-16] + (ror(a,7)^ror(a,18)^(a>>>3)) + w[t-7] + (ror(b,17)^ror(b,19)^(b>>>10))) >>> 0;
    }
    let [a,b,c,d,e,f,g,h] = H;
    for(let t = 0; t < 64; t++){
      const t1 = (h + (ror(e,6)^ror(e,11)^ror(e,25)) + ((e&f)^(~e&g)) + K256[t] + w[t]) >>> 0;
      const t2 = ((ror(a,2)^ror(a,13)^ror(a,22)) + ((a&b)^(a&c)^(b&c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H = [H[0]+a, H[1]+b, H[2]+c, H[3]+d, H[4]+e, H[5]+f, H[6]+g, H[7]+h].map(x => x >>> 0);
  }
  return H.map(x => x.toString(16).padStart(8,'0')).join('');
}
function codeHash(c){ return sha256('cotizaya|' + String(c||'').trim().toUpperCase().replace(/\s+/g,'')); }

/* ================= PAÍSES Y MONEDAS ================= */
// [id, país, moneda por defecto, código de WhatsApp]
const PAISES = [
  ['mx','México','MXN','52'], ['co','Colombia','COP','57'], ['ar','Argentina','ARS','54'], ['cl','Chile','CLP','56'],
  ['pe','Perú','PEN','51'], ['ec','Ecuador','USD','593'], ['ve','Venezuela','USD','58'], ['gt','Guatemala','GTQ','502'],
  ['bo','Bolivia','BOB','591'], ['do','República Dominicana','DOP','1'], ['hn','Honduras','HNL','504'], ['py','Paraguay','PYG','595'],
  ['sv','El Salvador','USD','503'], ['ni','Nicaragua','NIO','505'], ['cr','Costa Rica','CRC','506'], ['pa','Panamá','USD','507'],
  ['uy','Uruguay','UYU','598'], ['pr','Puerto Rico','USD','1'], ['us','Estados Unidos','USD','1'], ['es','España','EUR','34']
];
// código → [símbolo, formato de números, decimales habituales, nombre]
const MONEDAS = {
  MXN:['$','punto',2,'Peso mexicano'], COP:['$','coma',0,'Peso colombiano'], ARS:['$','coma',0,'Peso argentino'],
  CLP:['$','coma',0,'Peso chileno'], PEN:['S/','punto',2,'Sol peruano'], USD:['US$','punto',2,'Dólar estadounidense'],
  GTQ:['Q','punto',2,'Quetzal'], BOB:['Bs','coma',2,'Boliviano'], DOP:['RD$','punto',2,'Peso dominicano'],
  HNL:['L','punto',2,'Lempira'], PYG:['₲','coma',0,'Guaraní'], NIO:['C$','punto',2,'Córdoba'], CRC:['₡','coma',0,'Colón costarricense'],
  UYU:['$','coma',2,'Peso uruguayo'], VES:['Bs','coma',2,'Bolívar'], PAB:['B/.','punto',2,'Balboa'], EUR:['€','coma',2,'Euro']
};

/* ================= DATOS POR DEFECTO ================= */
const DEF_CFG = {
  pais:'', monedaCode:'', moneda:'$', formato:'punto', lada:'', negocio:'',
  saludo:'¡Hola {nombre}! ¿Cómo estás? 😊',
  cierre:'¿Te lo confirmo? Cualquier duda, aquí estoy. 🙌',
  validez:7, antOn:true, anticipo:50,
  segs:[
    '¡Hola {nombre}! 😊 ¿Pudiste ver la cotización que te mandé? Si quieres, te lo dejo separado.',
    '¡Hola {nombre}! Te escribo por tu cotización de {total}. ¿Te ayudo con algo o prefieres cambiar alguna cantidad?',
    '¡Hola {nombre}! No te quiero molestar más 😊 Tu cotización de {total} sigue en pie esta semana. ¿La confirmamos?'
  ],
  dorm:'¡Hola {nombre}! 😊 Hace tiempo que no te vemos por aquí. Tenemos novedades, ¿te paso la lista?',
  cobro:'¡Hola {nombre}! 😊 Te escribo por el saldo de tu pedido: quedan {saldo} de {total}. ¿Cuándo te queda cómodo pasarlo? ¡Gracias!',
  mult:2, demasia:10, hora:0,
  mayPct:15, mayMargen:10,
  logo:'', proDatos:'', proPago:'',
  unlocks:{}, access:false, setup:false, lastBackup:null, nextNum:1
};
const SEG_DIAS = [1, 3, 7]; // días después de la cotización para cada seguimiento
const ESTADOS = {pendiente:'Pendiente', respondio:'Respondió', vendido:'Vendida', cancelado:'Cancelada'};
const TIPOS = {nuevo:'Nuevo', frecuente:'Frecuente', mayorista:'Mayorista'};
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);

/* ================= ESTADO + GUARDADO ================= */
let S;
function freshCart(){ return {lineas:[], clienteId:'', nuevoNombre:'', nuevoTel:'', nuevoMay:false, descPct:0, antOn:null, entrega:'', nota:'', editId:''}; } // editId: cotización que se está cambiando
function load(){
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch(e){}
  d = d || {};
  S = {
    cfg: Object.assign(clone(DEF_CFG), d.cfg || {}),
    productos: Array.isArray(d.productos) ? d.productos : [],
    clientes: Array.isArray(d.clientes) ? d.clientes : [],
    cots: Array.isArray(d.cots) ? d.cots : [],
    movs: Array.isArray(d.movs) ? d.movs : [],
    provs: Array.isArray(d.provs) ? d.provs : [],
    carrito: d.carrito ? Object.assign(freshCart(), d.carrito) : freshCart()
  };
  if(!Array.isArray(S.cfg.segs) || S.cfg.segs.length < 3) S.cfg.segs = clone(DEF_CFG.segs);
  if(!S.cfg.unlocks || typeof S.cfg.unlocks !== 'object') S.cfg.unlocks = {};
}
let saveT;
function save(now){
  clearTimeout(saveT);
  if(S.carrito.editId && !S.carrito.lineas.length) S.carrito.editId = ''; // carrito vacío: lo próximo es una cotización nueva
  const go = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch(e){ toast('⚠️ Se llenó la memoria. Usa fotos más chicas o quita algunas.'); }
  };
  if(now) go(); else saveT = setTimeout(go, 150);
}
const has = k => !!S.cfg.unlocks[k];

/* ================= NÚMEROS Y FECHAS ================= */
function parseNum(v){
  if(typeof v === 'number') return v;
  let s = String(v||'').trim().replace(/\s/g,'').replace(/[^\d.,-]/g,'');
  if(!s) return NaN;
  const hasC = s.includes(','), hasD = s.includes('.');
  if(hasC && hasD){
    if(s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g,'').replace(',', '.');
    else s = s.replace(/,/g,'');
  } else if(hasC){
    if(S.cfg.formato==='punto' && /^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g,'');
    else s = s.replace(',', '.');
  } else if(hasD){
    if(S.cfg.formato==='coma' && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g,'');
  }
  return parseFloat(s);
}
const num = (v, def=0) => { const n = parseNum(v); return isFinite(n) ? n : def; };
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
function locale(){ return S.cfg.formato==='punto' ? 'en-US' : 'es-AR'; }
function fmtN(n, dec){ return new Intl.NumberFormat(locale(), {minimumFractionDigits:dec, maximumFractionDigits:dec}).format(n); }
function fmtIn(n){ if(n==null || !isFinite(n)) return ''; return new Intl.NumberFormat(locale(), {minimumFractionDigits:0, maximumFractionDigits:2, useGrouping:false}).format(n); }
function cur(){ return (S.cfg.moneda||'$').trim(); }
function money(n){ // sin centavos cuando el número es entero
  n = r2(num(n,0));
  const whole = Math.abs(n - Math.round(n)) < 0.005;
  return cur() + ' ' + fmtN(n, whole ? 0 : 2);
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function dkey(d){ d = d ? new Date(d) : new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
function addDays(iso, n){ const d = new Date(iso); d.setDate(d.getDate() + n); return d.toISOString(); }
function fmtDate(iso){ if(!iso) return ''; const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + 'T12:00:00') : new Date(iso); return d.toLocaleDateString('es', {day:'numeric', month:'short'}); }
function fmtDateLong(iso){ const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + 'T12:00:00') : new Date(iso); return d.toLocaleDateString('es', {day:'numeric', month:'long', year:'numeric'}); }
function daysAgo(iso){ const a = new Date(dkey(iso) + 'T12:00:00'), b = new Date(dkey() + 'T12:00:00'); return Math.round((b - a) / 86400000); }
function agoTxt(iso){ const n = daysAgo(iso); return n<=0 ? 'hoy' : n===1 ? 'ayer' : `hace ${n} días`; }

/* ================= WHATSAPP ================= */
function waNumber(tel){
  let t = String(tel||'').trim();
  const plus = t.startsWith('+');
  t = t.replace(/\D/g,'');
  if(!t) return '';
  if(plus) return t;
  const lada = String(S.cfg.lada||'').replace(/\D/g,'');
  if(t.startsWith('00')) return t.slice(2);
  t = t.replace(/^0+/, '');
  if(!lada) return t;
  if(lada === '54'){
    if(t.startsWith('549') && t.length >= 12) return t;
    if(t.startsWith('54') && t.length >= 11) t = t.slice(2);
    if(t.startsWith('9') && t.length === 11) t = t.slice(1);
    if(t.length === 12){ for(const k of [2,3,4]){ if(t.substr(k, 2) === '15'){ t = t.slice(0, k) + t.slice(k + 2); break; } } }
    if(t.length === 8 && t.startsWith('15')) t = t.slice(2);
    return '549' + t;
  }
  if(t.startsWith(lada) && t.length > 10) return t;
  if(t.length <= 10) return lada + t;
  return t;
}
function openWa(tel, text){
  const n = waNumber(tel);
  window.open(`https://wa.me/${n}?text=${encodeURIComponent(text)}`, '_blank');
}
function fillTpl(t, o){ return String(t||'').replace(/\{nombre\}/gi, o.nombre||'').replace(/\{total\}/gi, o.total||'').replace(/\s+([!?,.])/g, (m,p)=>p==='!'||p==='?'?m:p).replace(/¡Hola\s+!/,'¡Hola!'); }

/* ================= PRODUCTOS Y PRECIOS ================= */
const product = id => S.productos.find(p => p.id === id);
const client = id => S.clientes.find(c => c.id === id);
const prov = id => S.provs.find(p => p.id === id);
function hasPrice(p){ return p && p.precio != null && p.precio !== '' && isFinite(num(p.precio, NaN)); }
function mayPrice(p){ // precio para clientes mayoristas
  if(!p) return 0;
  if(p.precioMay != null && p.precioMay !== '' && num(p.precioMay, NaN) > 0) return num(p.precioMay);
  const base = num(p.precio, 0);
  let x = base * (1 - num(S.cfg.mayPct, 15) / 100);
  if(num(p.costo, 0) > 0) x = Math.max(x, num(p.costo) * (1 + num(S.cfg.mayMargen, 10) / 100));
  x = Math.min(x, base);
  const dec = (MONEDAS[S.cfg.monedaCode]||[])[2];
  return dec === 0 ? Math.round(x) : r2(x);
}
function cartIsMay(){
  if(!has('mayorista')) return false;
  const c = S.carrito;
  if(c.clienteId){ const cl = client(c.clienteId); return !!(cl && cl.tipo === 'mayorista'); }
  return !!c.nuevoMay;
}
function linePrice(l){
  if(l.fijo != null) return num(l.fijo, 0); // precio que ya se le pasó al cliente
  if(l.pid){ const p = product(l.pid); if(!p) return num(l.precio,0); return cartIsMay() ? mayPrice(p) : num(p.precio, 0); }
  return num(l.precio, 0);
}
function lineName(l){ if(l.pid){ const p = product(l.pid); return p ? p.nombre : l.nombre; } return l.nombre; }
function cartCalc(){
  const c = S.carrito;
  const lineas = c.lineas.map(l => ({...l, nombre: lineName(l), precio: linePrice(l)})).filter(l => l.cant > 0);
  const subtotal = r2(lineas.reduce((a,l) => a + l.precio * l.cant, 0));
  const descPct = num(c.descPct, 0);
  const desc = r2(subtotal * descPct / 100);
  const total = r2(subtotal - desc);
  const antOn = c.antOn == null ? !!S.cfg.antOn : !!c.antOn;
  const pct = Math.min(100, Math.max(0, num(S.cfg.anticipo, 50)));
  const anticipo = antOn && pct > 0 && pct < 100 ? r2(total * pct / 100) : 0;
  const unidades = lineas.reduce((a,l) => a + l.cant, 0);
  return {lineas, subtotal, descPct, desc, total, antOn, pct, anticipo, unidades, may: cartIsMay()};
}
function cartClientName(){
  const c = S.carrito;
  if(c.clienteId){ const cl = client(c.clienteId); return cl ? cl.nombre : ''; }
  return (c.nuevoNombre||'').trim();
}
function cartClientTel(){
  const c = S.carrito;
  if(c.clienteId){ const cl = client(c.clienteId); return cl ? cl.tel : ''; }
  return c.nuevoTel || '';
}
function firstName(n){ return String(n||'').trim().split(/\s+/)[0] || ''; }

function buildMessage(q, o){
  // q: cálculo; o: {cliente, entrega, nota, num}
  if(!q.lineas.length) return 'Agrega productos para armar la cotización.';
  const L = [];
  const saludo = fillTpl(S.cfg.saludo || DEF_CFG.saludo, {nombre: firstName(o.cliente)});
  L.push(saludo.trim());
  L.push(S.cfg.negocio ? `Te paso tu cotización de *${S.cfg.negocio.trim()}*:` : 'Te paso tu cotización:');
  L.push('');
  q.lineas.forEach(l => L.push(`• ${fmtIn(l.cant)} × ${l.nombre} — ${money(l.precio * l.cant)}`));
  L.push('');
  if(q.desc){
    L.push(`Subtotal: ${money(q.subtotal)}`);
    L.push(`Descuento (${fmtIn(q.descPct)} %): − ${money(q.desc)}`);
  }
  L.push(`*Total: ${money(q.total)}*`);
  if(q.anticipo){
    L.push(`Anticipo para separarlo (${fmtIn(q.pct)} %): ${money(q.anticipo)}`);
    L.push(`Resto al entregar: ${money(r2(q.total - q.anticipo))}`);
  }
  if(o.entrega) L.push(`📅 Entrega: ${fmtDateLong(o.entrega)}`);
  if(o.nota) L.push(`📝 ${o.nota.trim()}`);
  const v = Math.round(num(S.cfg.validez, 0));
  if(v > 0) L.push(`Precios válidos por ${v} ${v===1?'día':'días'}.`);
  L.push('');
  L.push((S.cfg.cierre || DEF_CFG.cierre).trim());
  return L.join('\n');
}
function cotMessage(o){ // vuelve a armar el mensaje de una cotización guardada
  const q = {lineas:o.lineas, subtotal:o.subtotal, desc:o.desc, descPct:o.descPct, total:o.total, anticipo:o.anticipo, pct:o.pct||num(S.cfg.anticipo,50)};
  return buildMessage(q, {cliente:o.cliente, entrega:o.entrega, nota:o.nota});
}

/* ================= HELPERS DE UI ================= */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
/* Hojas. Opciones: locked (no se puede cerrar), onClose (siempre que se cierra),
   alSalir (solo si la persona la cierra sin terminar), cuida (pregunta antes de perder lo escrito) */
let sheetOpts = {}, tocado = false, vigia = null;
const CAB = `<div class="sh-top"><div class="grab"></div><button class="sh-x" type="button" aria-label="Cerrar">✕</button></div>`;
function sheet(html, opts){
  sheetOpts = opts || {}; if(!sheetOpts.cuida) tocado = false;
  $('#sheet').innerHTML = html.replace('<div class="grab"></div>', CAB);
  $('#sheetBg').classList.add('on'); $('#sheetBg').classList.toggle('fija', !!sheetOpts.locked);
  document.body.style.overflow = 'hidden'; $('#sheet').scrollTop = 0; vigilarAtras();
}
function closeSheet(){
  stopScan(); tocado = false; if(vigia){ vigia.destroy(); vigia = null; }
  $('#sheetBg').classList.remove('on'); document.body.style.overflow = ''; const s = $('#sheet'); s.oninput = s.onchange = s.onclick = null; const f = sheetOpts.onClose; sheetOpts = {}; if(f) f();
}
// El botón o el gesto "atrás" de Android cierra la hoja en vez de salir de la app
function vigilarAtras(){
  if(vigia || sheetOpts.locked || !$('#sheetBg').classList.contains('on') || !('CloseWatcher' in window)) return;
  try { vigia = new CloseWatcher(); } catch(e){ return; }
  vigia.onclose = () => { vigia = null; if(!cerrarHoja()) vigilarAtras(); };
}
// La persona cierra la hoja: arrastrando, con la ✕, tocando afuera o con "atrás"
function cerrarHoja(){
  const bg = $('#sheetBg'), s = $('#sheet');
  if(!bg.classList.contains('on') || sheetOpts.locked || bg.classList.contains('yendo')) return false;
  if(s.contains(document.activeElement)) document.activeElement.blur(); // guarda lo último que escribió
  if(!bg.classList.contains('on')) return true;
  if(sheetOpts.cuida && tocado && !confirm('¿Cerrar sin guardar los cambios?')) return false;
  bg.classList.add('yendo'); s.style.transform = 'translateY(100%)';
  setTimeout(() => {
    bg.classList.remove('yendo'); s.style.transform = ''; volverA = '';
    const f = sheetOpts.alSalir; closeSheet(); if(f) f();
  }, 190);
  return true;
}
(() => {
  const bg = $('#sheetBg'), s = $('#sheet'); let d = null;
  bg.addEventListener('click', e => { if(e.target === bg || e.target.closest('.sh-x')){ e.stopPropagation(); cerrarHoja(); } }, true);
  ['input','change'].forEach(t => s.addEventListener(t, () => { tocado = true; }, true));
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !vigia) cerrarHoja(); });
  // ¿la lista de adentro todavía puede subir? Entonces el dedo mueve la lista, no la hoja
  const arriba = t => { for(let n = t; n && n !== s; n = n.parentElement) if(n.scrollTop > 0 && n.scrollHeight > n.clientHeight + 1) return false; return s.scrollTop <= 0; };
  const soltar = () => { s.classList.remove('arrastra'); s.style.transform = ''; d = null; };
  s.addEventListener('touchstart', e => {
    if(d && d.va) soltar();
    d = null; if(e.touches.length !== 1 || sheetOpts.locked || bg.classList.contains('yendo')) return;
    if(!e.target.closest('.sh-top') && !arriba(e.target)) return;
    const t = e.touches[0]; d = {x:t.clientX, y:t.clientY, va:false, dy:0, pts:[]};
  }, {passive:true});
  s.addEventListener('touchmove', e => {
    if(!d) return; if(e.touches.length !== 1) return soltar();
    const t = e.touches[0], dx = t.clientX - d.x, dy = t.clientY - d.y;
    if(!d.va){
      if(Math.max(Math.abs(dx), Math.abs(dy)) < 4) return;
      if(dy <= Math.abs(dx)){ d = null; return; } // va para arriba o para el costado
      d.va = true; s.classList.add('arrastra');
    }
    if(e.cancelable) e.preventDefault();
    d.dy = Math.max(0, dy); d.pts.push([e.timeStamp, d.dy]); if(d.pts.length > 5) d.pts.shift();
    s.style.transform = `translateY(${d.dy}px)`;
  }, {passive:false});
  s.addEventListener('touchend', e => {
    if(!d) return; if(!d.va){ d = null; return; }
    const a = d.pts[0], vel = (d.dy - a[1]) / Math.max(1, e.timeStamp - a[0]), dy = d.dy;
    s.classList.remove('arrastra'); d = null;
    const cierra = dy > Math.min(120, s.offsetHeight * .3) || (vel > .4 && dy > 30);
    if(!cierra || !cerrarHoja()) s.style.transform = '';
  });
  s.addEventListener('touchcancel', () => { if(d) soltar(); });
})();
let toastT;
function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
async function copy(t, ok){
  try { await navigator.clipboard.writeText(t); toast(ok); }
  catch(e){ const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); toast(ok); }catch(_){ toast('No se pudo copiar'); } ta.remove(); }
}
function thumbHtml(p, cls='thumb'){ return `<div class="${cls}">${p && p.foto ? `<img src="${p.foto}" alt="">` : esc((p && p.emoji) || '🏷️')}</div>`; }
function initials(n){ const w = String(n||'?').trim().split(/\s+/); return esc(((w[0]||'?')[0] + ((w[1]||'')[0]||'')).toUpperCase()); }
function updateCur(){ $$('.cur').forEach(s => s.textContent = cur()); }

/* ================= CLIENTES: datos calculados ================= */
function clientStats(id){
  const cs = S.cots.filter(o => o.clienteId === id);
  const vend = cs.filter(o => o.estado === 'vendido');
  const lastV = vend.reduce((a,o) => !a || o.fechaVenta > a ? o.fechaVenta : a, null);
  const lastAny = cs.reduce((a,o) => !a || o.fecha > a ? o.fecha : a, null);
  return {cots:cs.length, ventas:vend.length, comprado:r2(vend.reduce((a,o)=>a+num(o.total),0)), lastV, lastAny};
}
function isDormido(cl){ const st = clientStats(cl.id); return !!(st.lastV && daysAgo(st.lastV) > 60); }
function findOrCreateClient(nombre, tel, may){
  nombre = String(nombre||'').trim(); const t = String(tel||'').replace(/\D/g,'');
  if(!nombre && !t) return null;
  let cl = t ? S.clientes.find(c => String(c.tel||'').replace(/\D/g,'').slice(-8) === t.slice(-8)) : null;
  if(!cl && nombre) cl = S.clientes.find(c => c.nombre.toLowerCase() === nombre.toLowerCase() && !c.tel);
  if(!cl){ cl = {id:'c'+uid(), nombre: nombre || 'Cliente', tel: tel||'', tipo: may ? 'mayorista' : 'nuevo', nota:'', alta:new Date().toISOString()}; S.clientes.push(cl); }
  else { if(tel && !cl.tel) cl.tel = tel; if(may) cl.tipo = 'mayorista'; }
  return cl;
}

/* ================= HOY ================= */
function todos(){
  return S.cots.filter(o => (o.estado === 'pendiente' || o.estado === 'respondio') && (o.toques||0) < 3 && o.proximo && dkey(o.proximo) <= dkey())
    .sort((a,b) => a.proximo < b.proximo ? -1 : 1);
}
function dormidos(){
  return S.clientes.filter(c => isDormido(c) && !(c.dormContact && daysAgo(c.dormContact) < 30)).slice(0, 5);
}
// Ganancia de una venta: precio cobrado (con el descuento repartido) menos el costo, solo en productos con costo cargado
function ganOf(o){
  const f = num(o.subtotal) > 0 ? num(o.total) / num(o.subtotal) : 1;
  let gan = 0, conCosto = false, montoConCosto = 0;
  (o.lineas||[]).forEach(l => { if(num(l.costo) > 0){ conCosto = true; const cobrado = num(l.precio) * f * num(l.cant); montoConCosto += cobrado; gan += cobrado - num(l.costo) * num(l.cant); } });
  return {gan, conCosto, montoConCosto};
}
function renderHoy(){
  const hoy = dkey();
  const vend = S.cots.filter(o => o.estado === 'vendido' && o.fechaVenta && dkey(o.fechaVenta) === hoy);
  const vendTot = vend.reduce((a,o) => a + num(o.total), 0);
  const cotHoy = S.cots.filter(o => dkey(o.fecha) === hoy);
  const abiertas = S.cots.filter(o => o.estado === 'pendiente' || o.estado === 'respondio');
  let gan = 0, conCosto = false;
  vend.forEach(o => { const g = ganOf(o); if(g.conCosto){ conCosto = true; gan += g.gan; } });
  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  $('#screenSub').textContent = `${saludo}${S.cfg.negocio ? ', ' + S.cfg.negocio : ''} · ${new Date().toLocaleDateString('es', {weekday:'long', day:'numeric', month:'long'})}`;
  $('#todayStats').innerHTML = `
    <div class="stat wide big"><span>Vendido hoy</span><b>${money(vendTot)}</b><span>${vend.length} ${vend.length===1?'venta':'ventas'}${conCosto?` · te dejó unos ${money(gan)}`:''}</span></div>
    <div class="stat light"><span>Cotizado hoy</span><b>${cotHoy.length}</b><span>${money(cotHoy.reduce((a,o)=>a+num(o.total),0))}</span></div>
    <div class="stat light"><span>Por cerrar</span><b>${abiertas.length}</b><span>${money(abiertas.reduce((a,o)=>a+num(o.total),0))}</span></div>`;
  const td = todos();
  $('#todoList').innerHTML = td.length ? td.map(o => `
    <div class="todo" data-id="${esc(o.id)}">
      <div class="avatar">${initials(o.cliente)}</div>
      <div class="grow"><div class="t1">${esc(o.cliente || 'Sin nombre')}</div>
        <div class="t2">Cotización de ${money(o.total)} · ${agoTxt(o.fecha)} · ${['1.er','2.º','3.er'][o.toques||0]} mensaje</div>${has('resp') ? `<button class="xt-r" data-todo="obj">🗣️ Ya me respondió</button>` : ''}</div>
      <button class="btn wa sm" data-todo="wa">💬</button>
      <button class="iconbtn" data-todo="ok" aria-label="Me compró" title="Me compró" style="height:42px;width:42px;min-width:42px">✅</button>
    </div>`).join('')
    : `<div class="empty"><div class="e">🎉</div>${S.cots.length ? 'Nada pendiente por hoy.' : 'Cuando mandes cotizaciones, aquí te digo a quién escribirle.'}</div>`;
  const dot = $('#todoDot'); dot.style.display = td.length ? '' : 'none'; dot.textContent = td.length;
  // stock
  const low = has('stock') ? lowStock() : [];
  $('#stockAlertCard').style.display = low.length ? '' : 'none';
  $('#stockAlerts').innerHTML = low.slice(0, 6).map(p => `<div class="todo"><div class="thumb" style="width:40px;height:40px;font-size:20px">${p.foto?`<img src="${p.foto}" alt="">`:esc(p.emoji||'🏷️')}</div><div class="grow"><div class="t1">${esc(p.nombre)}</div><div class="t2">Quedan ${fmtIn(num(p.stock))} · mínimo ${fmtIn(num(p.min))}</div></div></div>`).join('')
    + (low.length ? `<button class="btn ghost sm" id="goPedir" style="width:100%;margin-top:6px">🛒 Ver lista para pedir</button>` : '');
  const gp = $('#goPedir'); if(gp) gp.onclick = () => { go('productos'); setSeg('stock'); };
  // dormidos
  const dm = dormidos();
  $('#dormidosCard').style.display = dm.length ? '' : 'none';
  $('#dormidosList').innerHTML = dm.map(c => { const st = clientStats(c.id); return `<div class="todo" data-cid="${esc(c.id)}"><div class="avatar">${initials(c.nombre)}</div><div class="grow"><div class="t1">${esc(c.nombre)}</div><div class="t2">Última compra ${agoTxt(st.lastV)}</div></div><button class="btn wa sm" data-dorm="wa">💬</button></div>`; }).join('');
  // respaldo + módulos bloqueados
  let extra = '';
  const datos = S.cots.length + S.productos.length;
  if(datos > 5 && (!S.cfg.lastBackup || daysAgo(S.cfg.lastBackup) >= 7))
    extra += `<div class="note" style="margin-bottom:14px;cursor:pointer" id="bkWarn">🛟 <span><b>Haz un respaldo.</b> ${S.cfg.lastBackup ? 'El último fue ' + agoTxt(S.cfg.lastBackup) : 'Todavía no hiciste ninguno'}. Toca aquí: tarda 10 segundos.</span></div>`;
  const locked = Object.keys(MODULOS).filter(k => !has(k) && !MODULOS[k].extra);
  if(locked.length) extra += `<div class="card"><h2>✨ Puedes sumarle</h2>${locked.map(k => `<div class="lock" data-lock="${k}" style="margin-bottom:8px"><div class="e">${MODULOS[k].e}</div><div><b>${MODULOS[k].nombre}</b><div class="muted small">${MODULOS[k].desc.split('.')[0]}.</div></div></div>`).join('')}</div>`;
  $('#hoyLocks').innerHTML = extra;
  const bk = $('#bkWarn'); if(bk) bk.onclick = () => exportData();
  if(typeof renderCobros === 'function') renderCobros();
  if(typeof renderExtras === 'function') renderExtras();
}
function bindHoy(){
  $('#todoList').addEventListener('click', e => {
    const b = e.target.closest('[data-todo]'); if(!b) return;
    const o = S.cots.find(x => x.id === b.closest('.todo').dataset.id); if(!o) return;
    if(b.dataset.todo === 'wa'){
      const t = fillTpl(S.cfg.segs[o.toques||0], {nombre:firstName(o.cliente), total:money(o.total)});
      openWa(o.tel, t);
      o.toques = (o.toques||0) + 1;
      o.proximo = o.toques < 3 ? addDays(o.editada || o.fecha, SEG_DIAS[o.toques]) : null;
      if(o.proximo && dkey(o.proximo) <= dkey()) o.proximo = addDays(new Date().toISOString(), 1);
      save(); renderHoy();
      toast(o.toques < 3 ? `Listo. Te lo vuelvo a recordar el ${fmtDate(o.proximo)}.` : 'Listo. Fue el último recordatorio.');
    }
    if(b.dataset.todo === 'obj') openRespuestas(o);
    if(b.dataset.todo === 'ok'){ setEstado(o, 'vendido'); save(); askPago(o, renderHoy); }
  });
  $('#dormidosList').addEventListener('click', e => {
    const b = e.target.closest('[data-dorm]'); if(!b) return;
    const c = client(b.closest('.todo').dataset.cid); if(!c) return;
    openWa(c.tel, fillTpl(S.cfg.dorm, {nombre:firstName(c.nombre)}));
    c.dormContact = new Date().toISOString(); save(); renderHoy();
  });
  ['#proCard','#mayoreoCard'].forEach(s => $(s).addEventListener('click', e => { const l = e.target.closest('[data-lock]'); if(l) openLockInfo(l.dataset.lock); }));
  $('#hoyLocks').addEventListener('click', e => { const l = e.target.closest('[data-lock]'); if(l) openLockInfo(l.dataset.lock); });
  $('#hoyCotizar').addEventListener('click', () => go('cotizar'));
}

/* ================= COTIZAR ================= */
let catSel = 'Todos', qText = '';
function cats(){ return ['Todos', ...Array.from(new Set(S.productos.map(p => (p.cat||'').trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'es'))]; }
function cartQty(pid){ const l = S.carrito.lineas.find(x => x.pid === pid); return l ? l.cant : 0; }
function norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }
function renderCotizar(){
  const cs = cats(); if(!cs.includes(catSel)) catSel = 'Todos';
  $('#catChips').innerHTML = cs.length > 2 ? cs.map(c => `<button class="chip${c===catSel?' on':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('') : '';
  const q = norm(qText);
  const list = S.productos.filter(p => (catSel==='Todos' || (p.cat||'').trim()===catSel) && (!q || norm(p.nombre).includes(q) || String(p.codigo||'').includes(qText.trim())));
  const may = cartIsMay();
  $('#pgrid').innerHTML = !S.productos.length
    ? `<div class="empty" style="grid-column:1/-1"><div class="e">🏷️</div>Todavía no tienes productos.<br><button class="btn" id="goProd" style="margin-top:12px">Cargar mis productos</button></div>`
    : !list.length ? `<div class="empty" style="grid-column:1/-1">No encontré “${esc(qText)}”.<br><button class="btn ghost sm" id="addFromSearch" style="margin-top:10px">＋ Agregarlo a la cotización</button></div>`
    : list.map(p => { const n = cartQty(p.id); const low = has('stock') && p.stockOn && num(p.stock) <= num(p.min); return `
      <div class="pcard${n?' in-cart':''}" data-pid="${esc(p.id)}">
        ${n?`<div class="qb">${fmtIn(n)}</div><button class="minus" data-minus aria-label="Quitar uno">−</button>`:''}
        <div class="ph">${p.foto?`<img src="${p.foto}" alt="" loading="lazy">`:esc(p.emoji||'🏷️')}</div>
        <div class="nm">${esc(p.nombre)}</div>
        ${hasPrice(p) ? `<div class="pr">${money(may ? mayPrice(p) : p.precio)}</div>` : `<div class="pr none">Sin precio · tócalo</div>`}
        ${has('stock') && p.stockOn ? `<div class="sb" style="color:${low?'var(--red)':'var(--slate3)'}">${low?'⚠️ ':''}Quedan ${fmtIn(num(p.stock))}</div>` : ''}
      </div>`; }).join('');
  const gp = $('#goProd'); if(gp) gp.onclick = () => go('productos');
  const af = $('#addFromSearch'); if(af) af.onclick = () => openCustom(qText);
  renderCartBar();
}
function renderCartBar(){
  const onCot = $('#s-cotizar').classList.contains('on');
  const q = cartCalc();
  const show = onCot && q.lineas.length > 0;
  $('#cartbar').classList.toggle('on', show);
  $('#app').classList.toggle('withcart', show);
  if(!show) return;
  $('#cartTotal').textContent = money(q.total);
  $('#cartCount').textContent = `${fmtIn(q.unidades)} ${q.unidades===1?'unidad':'unidades'} · ${q.lineas.length} ${q.lineas.length===1?'producto':'productos'}${q.may?' · mayorista':''}${editando()?` · cambiando la n.º ${editando().num}`:''}`;
}
function addToCart(pid, n=1){
  const l = S.carrito.lineas.find(x => x.pid === pid);
  if(l) l.cant = Math.max(0, l.cant + n);
  else if(n > 0) S.carrito.lineas.push({pid, cant:n});
  S.carrito.lineas = S.carrito.lineas.filter(x => x.cant > 0);
  save(); renderCotizar();
}
function bindCotizar(){
  $('#q').addEventListener('input', e => { qText = e.target.value; renderCotizar(); });
  $('#catChips').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if(!b) return; catSel = b.dataset.cat; renderCotizar(); });
  $('#pgrid').addEventListener('click', e => {
    const card = e.target.closest('.pcard'); if(!card) return;
    const p = product(card.dataset.pid); if(!p) return;
    if(e.target.closest('[data-minus]')){ addToCart(p.id, -1); return; }
    if(!hasPrice(p)){ askPrice(p, () => addToCart(p.id, 1)); return; }
    addToCart(p.id, 1);
    if(navigator.vibrate) navigator.vibrate(12);
  });
  $('#scanCotizar').addEventListener('click', () => openScanner(code => {
    const p = S.productos.find(x => String(x.codigo||'') === code);
    if(p){ closeSheet(); if(!hasPrice(p)) askPrice(p, () => addToCart(p.id,1)); else { addToCart(p.id, 1); toast(`＋1 ${p.nombre}`); } }
    else { closeSheet(); if(confirm(`No tengo ningún producto con el código ${code}. ¿Lo creo ahora?`)) openProduct(null, {codigo:code}); }
  }));
  $('#addCustom').addEventListener('click', () => openCustom(''));
  $('#addPers').addEventListener('click', openPersonalizado);
  $('#cartGo').addEventListener('click', openQuote);
  $('#cartClear').addEventListener('click', () => { if(confirm('¿Vaciar la cotización?')){ S.carrito = freshCart(); save(); renderCotizar(); } });
}
function askPrice(p, then){
  sheet(`<div class="grab"></div><h2>💲 ¿A cuánto lo vendes?</h2><p class="muted" style="margin:0">${esc(p.nombre)}</p>
    <div class="pref" style="margin-top:12px"><span class="cur">${esc(cur())}</span><input class="in" id="apV" inputmode="decimal" placeholder="Precio"></div>
    <div class="btns two"><button class="btn ghost" id="apC">Cancelar</button><button class="btn dark" id="apOk">Guardar precio</button></div>`);
  setTimeout(() => $('#apV').focus(), 120);
  $('#apC').onclick = closeSheet;
  const ok = () => { const v = num($('#apV').value, NaN); if(!(v >= 0)){ toast('Escribe el precio'); return; } p.precio = v; save(); closeSheet(); then && then(); };
  $('#apOk').onclick = ok; $('#apV').onkeydown = e => { if(e.key==='Enter') ok(); };
}
function openCustom(nombre){
  sheet(`<div class="grab"></div><h2>✍️ Algo a medida</h2><p class="muted" style="margin:0">Para algo que no está en tu lista. Solo queda en esta cotización.</p>
    <label class="f">¿Qué es?</label><input class="in" id="cuN" value="${esc(nombre||'')}" placeholder="Ej.: Envío a domicilio">
    <div class="grid2"><div><label class="f">Precio por unidad</label><div class="pref"><span class="cur">${esc(cur())}</span><input class="in" id="cuP" inputmode="decimal"></div></div>
    <div><label class="f">Cantidad</label><input class="in" id="cuQ" inputmode="decimal" value="1"></div></div>
    <label class="switch"><span>Guardarlo también en mis productos</span><input type="checkbox" id="cuSave"></label>
    <div class="btns two"><button class="btn ghost" id="cuC">Cancelar</button><button class="btn dark" id="cuOk">Agregar</button></div>`, {cuida:true});
  setTimeout(() => $(nombre ? '#cuP' : '#cuN').focus(), 120);
  $('#cuC').onclick = closeSheet;
  $('#cuOk').onclick = () => {
    const n = $('#cuN').value.trim(), p = num($('#cuP').value, NaN), q = num($('#cuQ').value, 1);
    if(!n){ toast('Escribe qué es'); return; } if(!(p >= 0)){ toast('Escribe el precio'); return; } if(!(q > 0)){ toast('La cantidad tiene que ser mayor que cero'); return; }
    if($('#cuSave').checked){ const np = {id:'p'+uid(), nombre:n, precio:p, emoji:'🏷️', cat:'', codigo:''}; S.productos.push(np); S.carrito.lineas.push({pid:np.id, cant:q}); }
    else S.carrito.lineas.push({pid:null, nombre:n, precio:p, cant:q});
    save(); closeSheet(); qText=''; $('#q').value=''; renderCotizar(); toast('Agregado ✔');
  };
}
function openPersonalizado(){
  const c = S.cfg;
  sheet(`<div class="grab"></div><h2>🧮 Producto personalizado</h2>
    <p class="muted" style="margin:0">Para lo que haces a pedido. El precio sale de tus costos: (materiales + tu tiempo + desgaste) + ${fmtIn(num(c.demasia,10))} % por errores, × ${fmtIn(num(c.mult,2))}.</p>
    <label class="f">¿Qué es?</label><input class="in" id="peN" placeholder="Ej.: Pastel de 20 personas con figura">
    <label class="f">Materiales</label><div class="pref"><span class="cur">${esc(cur())}</span><input class="in" id="peM" inputmode="decimal" placeholder="Lo que te cuestan"></div>
    <div class="grid2">
      <div><label class="f">Horas de trabajo</label><input class="in" id="peH" inputmode="decimal" placeholder="Ej.: 2"></div>
      <div><label class="f">Tu hora vale</label><div class="pref"><span class="cur">${esc(cur())}</span><input class="in" id="peV" inputmode="decimal" value="${fmtIn(num(c.hora,0))||''}"></div></div>
    </div>
    <label class="f">Desgaste y otros gastos</label><div class="pref"><span class="cur">${esc(cur())}</span><input class="in" id="peD" inputmode="decimal" placeholder="Luz, gas, equipo…"></div>
    <div class="totbox" id="peR"></div>
    <div class="btns two"><button class="btn ghost" id="peC">Cancelar</button><button class="btn dark" id="peOk">Agregar a la cotización</button></div>`, {cuida:true});
  let precio = 0, costoBase = 0;
  const upd = () => {
    const m = num($('#peM').value,0), h = num($('#peH').value,0), v = num($('#peV').value,0), d = num($('#peD').value,0);
    const t = h * v, base = m + t + d, conDem = base * (1 + num(c.demasia,10)/100), p = conDem * num(c.mult,2);
    precio = Math.ceil(p - 1e-9); // hacia arriba, a un número entero
    costoBase = m + d; // lo que sale de su bolsillo (su tiempo es parte de la ganancia)
    $('#peR').innerHTML = `<div class="lbl">Precio sugerido</div><div class="big">${money(precio)}</div>
      <div class="sub">Costo ${money(base)} → con ${fmtIn(num(c.demasia,10))} % por errores ${money(conDem)} → × ${fmtIn(num(c.mult,2))}</div>
      ${num($('#peV').value,0)?'':'<div class="sub" style="color:var(--accLt)">Escribe cuánto vale tu hora: tu tiempo también se cobra.</div>'}`;
  };
  ['peM','peH','peV','peD'].forEach(id => $('#'+id).oninput = upd); upd();
  $('#peC').onclick = closeSheet;
  $('#peOk').onclick = () => {
    const n = $('#peN').value.trim() || 'Producto personalizado';
    if(!(precio > 0)){ toast('Completa los costos'); return; }
    const v = num($('#peV').value, 0); if(v > 0 && v !== num(c.hora,0)){ c.hora = v; }
    S.carrito.lineas.push({pid:null, nombre:n, precio, cant:1, costo:costoBase}); save(); closeSheet(); renderCotizar(); toast('Agregado ✔');
  };
}

/* ================= HOJA DE LA COTIZACIÓN ================= */
function clientOptions(sel){
  const list = S.clientes.slice().sort((a,b) => { const x = clientStats(a.id).lastAny||a.alta, y = clientStats(b.id).lastAny||b.alta; return x < y ? 1 : -1; });
  return `<option value="">＋ Cliente nuevo</option>` + list.map(c => `<option value="${esc(c.id)}"${c.id===sel?' selected':''}>${esc(c.nombre)}${c.tipo==='mayorista'&&has('mayorista')?' · mayorista':''}</option>`).join('');
}
// la cotización guardada que se está cambiando (si ya se vendió o se borró, se guarda como nueva)
function editando(){ const id = S.carrito.editId; return id ? S.cots.find(x => x.id === id && x.estado !== 'vendido') || null : null; }
function preciosViejos(){ return S.carrito.lineas.filter(l => l.fijo != null && l.pid && product(l.pid) && r2(cartIsMay() ? mayPrice(product(l.pid)) : num(product(l.pid).precio, 0)) !== r2(num(l.fijo))); }
function faltaStock(){
  if(!has('stock')) return '';
  const f = S.carrito.lineas.map(l => ({l, p:l.pid && product(l.pid)})).filter(x => x.p && x.p.stockOn && x.l.cant > num(x.p.stock));
  return f.length ? `<div class="note" style="margin-top:10px;background:#FEF3C7;color:#92400E">📦 <span>${f.map(x => `<b>${esc(x.p.nombre)}</b>: ${num(x.p.stock) > 0 ? `te quedan ${fmtIn(num(x.p.stock))}` : 'no te queda'} y pones ${fmtIn(x.l.cant)}`).join('<br>')}</span></div>` : '';
}
function openQuote(){
  const draw = () => {
    const c = S.carrito, q = cartCalc();
    if(!q.lineas.length){ closeSheet(); renderCotizar(); return; }
    const ed = editando(), viejos = preciosViejos();
    sheet(`<div class="grab"></div><h2>${ed ? `✏️ Cambiar la cotización n.º ${ed.num}` : '🧾 Tu cotización'}</h2>
      ${ed ? `<p class="muted small" style="margin:0 0 8px">Cambia cantidades, descuento o entrega. Para sumar productos, cierra esta hoja y tócalos en Cotizar. Se guarda con el mismo número.</p>` : ''}
      <div id="qLines">${q.lineas.map((l,i) => `<div class="qline" data-i="${c.lineas.indexOf(c.lineas.filter(x=>x.cant>0)[i])}">
        <div class="grow"><div class="t1">${esc(l.nombre)}</div><div class="t2">${money(l.precio)} c/u · <b>${money(l.precio*l.cant)}</b></div></div>
        <div class="stepper"><button data-q="minus">−</button><input data-q="cant" inputmode="decimal" value="${fmtIn(l.cant)}"><button data-q="plus">+</button></div>
      </div>`).join('')}</div>
      <div id="qStock">${faltaStock()}</div>
      ${viejos.length ? `<div class="note" style="margin-top:10px">💲 <span>Siguen los precios que ya le pasaste, pero ${viejos.length === 1 ? 'un producto cambió' : `${viejos.length} productos cambiaron`} de precio. <button class="btn ghost sm" id="qHoy" style="margin-top:8px">Usar precios de hoy</button></span></div>` : ''}
      <label class="f" for="qCli">Cliente</label>
      <select class="in" id="qCli">${clientOptions(c.clienteId)}</select>
      <div id="qNew" style="${c.clienteId?'display:none':''}">
        <div class="grid2" style="margin-top:8px">
          <input class="in" id="qNom" placeholder="Nombre" value="${esc(c.nuevoNombre)}" autocomplete="off">
          <input class="in" id="qTel" placeholder="WhatsApp" inputmode="tel" value="${esc(c.nuevoTel)}" autocomplete="off">
        </div>
        ${has('mayorista')?`<label class="switch"><span>🏬 Es mayorista (precio especial)</span><input type="checkbox" id="qMay"${c.nuevoMay?' checked':''}></label>`:''}
      </div>
      ${q.may?`<div class="note" style="margin-top:10px;background:#EDE9FE;color:#4C1D95">🏬 <span>Precios de <b>mayorista</b> aplicados.</span></div>`:''}
      <label class="f">Descuento</label>
      <div class="chips wrap" id="qDesc">${[0,5,10,15,20].map(d => `<button class="chip${num(c.descPct,0)===d?' on':''}" data-d="${d}">${d?d+' %':'Sin descuento'}</button>`).join('')}</div>
      <label class="switch"><span>Pedir anticipo (${fmtIn(q.pct)} %)</span><input type="checkbox" id="qAnt"${q.antOn?' checked':''}></label>
      <details class="box"${c.entrega||c.nota?' open':''}><summary>Entrega y nota (opcional)</summary>
        <label class="f" for="qEnt">Fecha de entrega</label><input class="in" type="date" id="qEnt" value="${esc(c.entrega)}">
        <label class="f" for="qNota">Nota para el cliente</label><input class="in" id="qNota" value="${esc(c.nota)}" placeholder="Ej.: Se entrega en tienda" autocomplete="off">
        <div style="height:12px"></div></details>
      <div class="totbox" id="qTot"><div class="lbl">Total</div><div class="big">${money(q.total)}${q.desc?`<span class="strike">${money(q.subtotal)}</span>`:''}</div>
        <div class="sub">${fmtIn(q.unidades)} ${q.unidades===1?'unidad':'unidades'}${q.anticipo?` · anticipo ${money(q.anticipo)}`:''}</div></div>
      <h3 style="margin-top:18px">Así le llega</h3>
      <div class="msgbox" id="qMsg"></div>
      <div class="btns">
        <button class="btn wa" id="qSend">Enviar por WhatsApp</button>
        ${has('pro')?`<button class="btn dark" id="qImg">📄 Enviar como imagen con mi logo</button>`:''}
        <div class="btns two" style="margin-top:0"><button class="btn ghost" id="qCopy">📋 Copiar</button><button class="btn ghost" id="qSave">💾 ${ed ? 'Guardar' : 'Solo guardar'}</button></div>
        <button class="btn ghost" id="qSold">✅ Ya me compró (venta en el local)</button>
        ${ed ? `<button class="btn ghost" id="qDejar">Dejarla como estaba</button>` : ''}
      </div>`, {onClose: renderCartBar});
    $('#qMsg').textContent = buildMessage(q, {cliente:cartClientName(), entrega:c.entrega, nota:c.nota});
  };
  const refreshMsg = () => { const c = S.carrito; $('#qMsg').textContent = buildMessage(cartCalc(), {cliente:cartClientName(), entrega:c.entrega, nota:c.nota}); };
  const refreshTot = () => {
    const q = cartCalc();
    $$('#qLines .qline').forEach(row => { const l = S.carrito.lineas[+row.dataset.i]; if(!l) return; const pr = linePrice(l); row.querySelector('.t2').innerHTML = `${money(pr)} c/u · <b>${money(pr * l.cant)}</b>`; });
    $('#qTot').innerHTML = `<div class="lbl">Total</div><div class="big">${money(q.total)}${q.desc?`<span class="strike">${money(q.subtotal)}</span>`:''}</div><div class="sub">${fmtIn(q.unidades)} ${q.unidades===1?'unidad':'unidades'}${q.anticipo?` · anticipo ${money(q.anticipo)}`:''}</div>`;
    $('#qStock').innerHTML = faltaStock();
    refreshMsg(); renderCartBar();
  };
  let busy = false;
  draw();
  const el = $('#sheet');
  el.oninput = e => {
    const t = e.target, c = S.carrito;
    if(t.dataset.q === 'cant'){ const i = +t.closest('.qline').dataset.i; c.lineas[i].cant = Math.max(0, num(t.value, 0)); save(); refreshTot(); return; }
    if(t.id === 'qNom'){ c.nuevoNombre = t.value; save(); refreshMsg(); }
    if(t.id === 'qTel'){ c.nuevoTel = t.value; save(); }
    if(t.id === 'qNota'){ c.nota = t.value; save(); refreshMsg(); }
  };
  el.onchange = e => {
    const t = e.target, c = S.carrito;
    if(t.dataset.q === 'cant'){ if(c.lineas.some(x => !(x.cant > 0))){ c.lineas = c.lineas.filter(x => x.cant > 0); save(); draw(); renderCotizar(); } else { save(); renderCotizar(); } }
    const may = cartIsMay(), sinFijo = () => { if(cartIsMay() !== may) c.lineas.forEach(l => { if(l.pid) delete l.fijo; }); }; // cambió a mayorista o al revés: precios nuevos
    if(t.id === 'qCli'){ c.clienteId = t.value; sinFijo(); save(); draw(); renderCotizar(); }
    if(t.id === 'qMay'){ c.nuevoMay = t.checked; sinFijo(); save(); draw(); renderCotizar(); }
    if(t.id === 'qAnt'){ c.antOn = t.checked; save(); draw(); }
    if(t.id === 'qEnt'){ c.entrega = t.value; save(); refreshMsg(); }
  };
  el.onclick = e => {
    const c = S.carrito;
    const qb = e.target.closest('[data-q="plus"],[data-q="minus"]');
    if(qb){ const i = +qb.closest('.qline').dataset.i; c.lineas[i].cant = Math.max(0, c.lineas[i].cant + (qb.dataset.q==='plus'?1:-1)); c.lineas = c.lineas.filter(x => x.cant > 0); save(); draw(); renderCotizar(); return; }
    const d = e.target.closest('[data-d]'); if(d){ c.descPct = +d.dataset.d; save(); draw(); return; }
    if(e.target.id === 'qHoy'){ preciosViejos().forEach(l => { delete l.fijo; }); save(); draw(); renderCotizar(); return; }
    if(e.target.id === 'qDejar'){ S.carrito = freshCart(); save(true); closeSheet(); renderCotizar(); toast('Quedó como estaba'); return; }
    if(e.target.id === 'qSend'){ const o = saveQuote(); if(o){ openWa(o.tel, o.mensaje); finishQuote(o); } }
    if(e.target.id === 'qCopy'){ copy($('#qMsg').textContent, 'Mensaje copiado'); }
    if(e.target.id === 'qSave'){ const o = saveQuote(); if(o) finishQuote(o); }
    if(e.target.id === 'qImg'){
      if(busy) return; busy = true; e.target.disabled = true;
      const o = saveQuote(true);
      if(!o){ busy = false; e.target.disabled = false; return; }
      shareImage(o).then(ok => { busy = false; const b = $('#qImg'); if(b) b.disabled = false; if(ok){ commitQuote(o); finishQuote(o); } });
    }
    if(e.target.id === 'qSold'){
      const o = saveQuote(); if(!o) return;
      setEstado(o, 'vendido'); S.carrito = freshCart(); save(true); closeSheet(); qText=''; $('#q').value='';
      renderCotizar(); renderHoy(); askPago(o, () => { renderCotizar(); renderHoy(); });
    }
  };
}
function saveQuote(dry){
  const c = S.carrito, q = cartCalc();
  if(!q.lineas.length){ toast('Agrega al menos un producto'); return null; }
  let cl = c.clienteId ? client(c.clienteId) : findOrCreateClient(c.nuevoNombre, c.nuevoTel, c.nuevoMay);
  const now = new Date().toISOString(), ed = editando();
  const o = {
    id: ed ? ed.id : 'q'+uid(), num: ed ? ed.num : dry ? S.cfg.nextNum : S.cfg.nextNum++, fecha: ed ? ed.fecha : now,
    clienteId: cl ? cl.id : '', cliente: cl ? cl.nombre : '', tel: cl ? cl.tel : '',
    lineas: q.lineas.map(l => ({pid:l.pid||null, nombre:l.nombre, precio:l.precio, cant:l.cant, costo: l.pid && product(l.pid) ? num(product(l.pid).costo, 0) : num(l.costo, 0)})),
    subtotal:q.subtotal, descPct:q.descPct, desc:q.desc, total:q.total, anticipo:q.anticipo, pct:q.pct,
    entrega:c.entrega, nota:c.nota, may:q.may, estado:'pendiente', fechaVenta:null, toques:0, proximo:addDays(now, SEG_DIAS[0]), stockAplicado:false
  };
  o.mensaje = buildMessage(q, {cliente:o.cliente, entrega:o.entrega, nota:o.nota});
  if(ed){ o.editada = now; if(ed.estado === 'respondio') o.estado = 'respondio'; }
  if(!dry) ponerCot(o);
  return o;
}
function commitQuote(o){ S.cfg.nextNum = Math.max(S.cfg.nextNum, o.num + 1); ponerCot(o); }
function ponerCot(o){ const i = S.cots.findIndex(x => x.id === o.id); if(i >= 0) S.cots[i] = o; else S.cots.unshift(o); }
function finishQuote(o){
  S.carrito = freshCart(); save(true); closeSheet(); qText=''; $('#q').value='';
  renderCotizar(); renderHoy();
  toast(`Cotización n.º ${o.num} ${o.editada ? 'actualizada' : 'guardada'} ✔ Si no contesta, mañana te aviso.`);
}

/* ================= IMAGEN PRO CON LOGO ================= */
function wrapText(ctx, text, maxW){
  const words = String(text).split(' '); const lines = []; let line = '';
  words.forEach(w => { const t = line ? line + ' ' + w : w; if(ctx.measureText(t).width > maxW && line){ lines.push(line); line = w; } else line = t; });
  if(line) lines.push(line); return lines;
}
function loadImg(src){ return new Promise(r => { if(!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
async function quoteCanvas(o){
  try { await document.fonts.ready; } catch(e){}
  const W = 1080, P = 64, c = document.createElement('canvas'), ctx = c.getContext('2d');
  const logo = await loadImg(S.cfg.logo);
  const F = (w, s, f='Inter') => `${w} ${s}px ${f}, system-ui, sans-serif`;
  // medir alto
  ctx.font = F(500, 34);
  const rows = o.lineas.map(l => ({l, lines: wrapText(ctx, l.nombre, W - P*2 - 340)}));
  const datos = (S.cfg.proDatos||'').trim(), pago = (S.cfg.proPago||'').trim();
  ctx.font = F(400, 28); const pagoLines = pago ? pago.split('\n').flatMap(x => wrapText(ctx, x, W - P*2 - 48)) : [];
  const rowH = r => Math.max(r.lines.length * 42, 80) + 34;
  ctx.font = F(500, 26); const notaLines = o.nota ? wrapText(ctx, o.nota, W - P*2) : [];
  let H = 300 + 260 + 150 + 70 + rows.reduce((a,r) => a + rowH(r), 0) + 60 + notaLines.length * 40 + (o.desc?100:0) + 140 + (o.anticipo?90:0) + 70 + (o.entrega?50:0) + (pagoLines.length ? 90 + pagoLines.length * 40 : 0) + 120;
  c.width = W; c.height = H;
  ctx.fillStyle = TC().cream; ctx.fillRect(0, 0, W, H);
  // banda superior (crece si el nombre o los datos ocupan más líneas)
  ctx.font = F(800, 54, 'Poppins');
  const txPre = logo ? P + 168 + 60 : P;
  const negPre = wrapText(ctx, S.cfg.negocio || 'Mi negocio', W - txPre - 220).slice(0, 2);
  ctx.font = F(400, 26);
  const datPre = datos ? wrapText(ctx, datos.replace(/\n/g,' · '), W - txPre - 120).slice(0, 2) : [];
  const band = Math.max(280, 130 + (negPre.length - 1) * 60 + datPre.length * 34 + 50);
  ctx.fillStyle = TC().slate; ctx.fillRect(0, 0, W, band);
  ctx.fillStyle = TC().acc; ctx.beginPath(); ctx.arc(W - 40, 30, 150, 0, Math.PI*2); ctx.fill();
  let tx = P;
  if(logo){
    const s = 168, r = Math.min(s / logo.width, s / logo.height), w = logo.width * r, h = logo.height * r;
    ctx.fillStyle = '#fff'; roundRect(ctx, P, 56, s + 24, s + 24, 28); ctx.fill();
    ctx.drawImage(logo, P + 12 + (s - w)/2, 68 + (s - h)/2, w, h);
    tx = P + s + 60;
  }
  ctx.fillStyle = '#fff'; ctx.font = F(800, 54, 'Poppins');
  const negLines = wrapText(ctx, S.cfg.negocio || 'Mi negocio', W - tx - 220).slice(0, 2);
  negLines.forEach((t, i) => ctx.fillText(t, tx, 130 + i * 60));
  if(datos){ ctx.fillStyle = '#CBD5E1'; ctx.font = F(400, 26); wrapText(ctx, datos.replace(/\n/g,' · '), W - tx - 120).slice(0,2).forEach((t,i) => ctx.fillText(t, tx, 130 + negLines.length*60 + i*34)); }
  // título
  let y = band + 80;
  ctx.fillStyle = TC().acc2; ctx.font = F(800, 30, 'Poppins'); ctx.fillText(`COTIZACIÓN N.º ${o.num}`, P, y);
  ctx.fillStyle = '#64748B'; ctx.font = F(500, 28); ctx.textAlign = 'right'; ctx.fillText(fmtDateLong(o.editada || o.fecha), W - P, y); ctx.textAlign = 'left';
  y += 54; ctx.fillStyle = TC().slate; ctx.font = F(700, 38, 'Poppins'); wrapText(ctx, o.cliente ? `Para: ${o.cliente}` : 'Cotización', W - P*2).slice(0, 2).forEach((t, i) => { if(i) y += 46; ctx.fillText(t, P, y); });
  // tabla
  y += 50; ctx.fillStyle = '#fff'; const tTop = y; const tH = rows.reduce((a,r) => a + rowH(r), 0) + 64;
  roundRect(ctx, P - 16, tTop, W - P*2 + 32, tH, 24); ctx.fill();
  ctx.fillStyle = '#64748B'; ctx.font = F(700, 22); y += 44;
  ctx.fillText('CANT.', P + 8, y); ctx.fillText('PRODUCTO', P + 130, y); ctx.textAlign = 'right'; ctx.fillText('IMPORTE', W - P - 8, y); ctx.textAlign = 'left';
  y += 16;
  rows.forEach((r, i) => {
    if(i){ ctx.strokeStyle = TC().edge; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P + 8, y); ctx.lineTo(W - P - 8, y); ctx.stroke(); }
    const ty = y + 50;
    ctx.fillStyle = TC().slate; ctx.font = F(700, 34); ctx.fillText(fmtIn(r.l.cant), P + 8, ty);
    ctx.font = F(500, 34); r.lines.forEach((t, k) => ctx.fillText(t, P + 130, ty + k*42));
    ctx.font = F(700, 34); ctx.textAlign = 'right'; ctx.fillText(money(r.l.precio * r.l.cant), W - P - 8, ty);
    ctx.font = F(400, 24); ctx.fillStyle = '#64748B'; ctx.fillText(`${money(r.l.precio)} c/u`, W - P - 8, ty + 36); ctx.textAlign = 'left';
    y += rowH(r);
  });
  y = tTop + tH + 40;
  if(o.desc){
    ctx.fillStyle = TC().slate2; ctx.font = F(500, 30);
    ctx.fillText('Subtotal', P, y); ctx.textAlign='right'; ctx.fillText(money(o.subtotal), W-P, y); ctx.textAlign='left'; y += 44;
    ctx.fillText(`Descuento ${fmtIn(o.descPct)} %`, P, y); ctx.textAlign='right'; ctx.fillText('− ' + money(o.desc), W-P, y); ctx.textAlign='left'; y += 56;
  }
  ctx.fillStyle = TC().slate; roundRect(ctx, P - 16, y - 10, W - P*2 + 32, 120, 24); ctx.fill();
  ctx.fillStyle = '#CBD5E1'; ctx.font = F(700, 24); ctx.fillText('TOTAL', P + 12, y + 40);
  ctx.fillStyle = TC().accLt; ctx.font = F(800, 64, 'Poppins'); ctx.textAlign = 'right'; ctx.fillText(money(o.total), W - P - 12, y + 80); ctx.textAlign = 'left';
  y += 160;
  ctx.fillStyle = TC().slate2; ctx.font = F(500, 30);
  if(o.anticipo){
    ctx.fillText(`Anticipo (${fmtIn(o.pct)} %)`, P, y); ctx.textAlign='right'; ctx.font = F(700, 30); ctx.fillText(money(o.anticipo), W-P, y); ctx.textAlign='left'; y += 44;
    ctx.font = F(500, 30); ctx.fillText('Resto al entregar', P, y); ctx.textAlign='right'; ctx.fillText(money(r2(o.total - o.anticipo)), W-P, y); ctx.textAlign='left'; y += 50;
  }
  ctx.fillStyle = '#64748B'; ctx.font = F(500, 26);
  const v = Math.round(num(S.cfg.validez, 0));
  if(v > 0){ ctx.fillText(`Precios válidos hasta el ${fmtDateLong(addDays(o.editada || o.fecha, v))}.`, P, y); y += 44; }
  if(o.entrega){ ctx.fillText(`Entrega: ${fmtDateLong(o.entrega)}`, P, y); y += 44; }
  notaLines.forEach(t => { ctx.fillText(t, P, y); y += 40; }); if(notaLines.length) y += 4;
  if(pagoLines.length){
    y += 16; ctx.fillStyle = TC().accSoft; roundRect(ctx, P - 16, y, W - P*2 + 32, 70 + pagoLines.length*40, 24); ctx.fill();
    ctx.fillStyle = TC().accText; ctx.font = F(700, 24); ctx.fillText('FORMAS DE PAGO', P + 12, y + 44);
    ctx.font = F(500, 28); pagoLines.forEach((t,i) => ctx.fillText(t, P + 12, y + 88 + i*40));
    y += 90 + pagoLines.length*40;
  }
  // recortar al alto usado
  const out = document.createElement('canvas'); out.width = W; out.height = Math.min(H, y + 40);
  out.getContext('2d').drawImage(c, 0, 0);
  return out;
}
function roundRect(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x+r, y); ctx.arcTo(x+w, y, x+w, y+h, r); ctx.arcTo(x+w, y+h, x, y+h, r); ctx.arcTo(x, y+h, x, y, r); ctx.arcTo(x, y, x+w, y, r); ctx.closePath(); }
async function shareImage(o){
  toast('Armando la imagen…');
  const cv = await quoteCanvas(o);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  const name = `cotizacion-${o.num}.png`;
  const file = new File([blob], name, {type:'image/png'});
  const text = fillTpl(S.cfg.saludo, {nombre:firstName(o.cliente)}) + ` Te paso tu cotización por ${money(o.total)}. ${S.cfg.cierre||''}`;
  if(navigator.canShare && navigator.canShare({files:[file]})){
    try { await navigator.share({files:[file], text}); return true; } catch(e){ if(e && e.name === 'AbortError'){ toast('No se envió. La cotización sigue abierta.'); return false; } }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('Imagen descargada. Adjúntala en el chat del cliente.');
  return true;
}
async function previewImage(o){
  toast('Armando el ejemplo…');
  const cv = await quoteCanvas(o);
  sheet(`<div class="grab"></div><h2>👀 Así se ve</h2><img src="${cv.toDataURL('image/png')}" alt="Ejemplo de cotización" style="width:100%;border-radius:14px;box-shadow:0 2px 10px rgba(0,0,0,.12)"><div class="btns"><button class="btn dark" id="pvOk">Cerrar</button></div>`);
  $('#pvOk').onclick = closeSheet;
}

/* ================= HISTORIAL ================= */
let histFilter = 'todas', hText = '', histMax = 60;
function setEstado(o, estado){
  const was = o.estado;
  if(was === estado) return;
  o.estado = estado;
  if(estado === 'vendido'){
    o.fechaVenta = new Date().toISOString(); o.proximo = null;
    o.pagos = [{id:'p' + uid(), monto:num(o.total), fecha:o.fechaVenta}]; o.cobrarEl = null; // se ajusta en askPago
    if(has('stock')) applyStock(o, -1);
    const cl = client(o.clienteId);
    if(cl && cl.tipo === 'nuevo' && clientStats(cl.id).ventas >= 2) cl.tipo = 'frecuente';
  } else {
    if(was === 'vendido'){ o.fechaVenta = null; delete o.pagos; delete o.cobrarEl; if(o.stockAplicado) applyStock(o, +1); }
    if(estado === 'cancelado') o.proximo = null;
    if((estado === 'pendiente' || estado === 'respondio') && !o.proximo && (o.toques||0) < 3) o.proximo = addDays(new Date().toISOString(), 1);
  }
}
function renderHistorial(){
  const now = new Date(), ym = now.getFullYear() + '-' + now.getMonth();
  const mes = S.cots.filter(o => { const d = new Date(o.fecha); return d.getFullYear() + '-' + d.getMonth() === ym; });
  const vendMes = S.cots.filter(o => o.estado === 'vendido' && o.fechaVenta && (d => d.getFullYear() + '-' + d.getMonth() === ym)(new Date(o.fechaVenta)));
  const abiertas = S.cots.filter(o => o.estado === 'pendiente' || o.estado === 'respondio');
  const sum = a => a.reduce((x,o) => x + num(o.total), 0);
  const cerradas = mes.filter(o => o.estado === 'vendido' || o.estado === 'cancelado');
  const tasa = mes.length ? Math.round(mes.filter(o => o.estado === 'vendido').length / mes.length * 100) : 0;
  $('#monthTitle').textContent = `📅 ${now.toLocaleDateString('es', {month:'long'}).replace(/^./, c => c.toUpperCase())}`;
  $('#monthStats').innerHTML = `
    <div class="stat"><span>Vendido</span><b>${money(sum(vendMes))}</b><span>${vendMes.length} ${vendMes.length===1?'venta':'ventas'}</span></div>
    <div class="stat light"><span>Cotizado</span><b>${money(sum(mes))}</b><span>${mes.length} ${mes.length===1?'cotización':'cotizaciones'}</span></div>
    <div class="stat light"><span>Por cerrar</span><b>${money(sum(abiertas))}</b><span>${abiertas.length} ${abiertas.length===1?'abierta':'abiertas'}</span></div>
    <div class="stat light"><span>Cotizaciones vendidas</span><b>${mes.length ? `${mes.filter(o => o.estado === 'vendido').length} de ${mes.length}` : '—'}</b><span>${mes.length ? `${tasa} % de lo cotizado este mes` : 'todavía no cotizaste este mes'}</span></div>`;
  const nDebe = S.cots.filter(debe).length;
  if(histFilter === 'debe' && !nDebe) histFilter = 'todas';
  $('#histFilter').innerHTML = [['todas','Todas'], ...Object.entries(ESTADOS), ...(nDebe ? [['debe','💰 Me deben']] : [])].map(([k,v]) => `<button class="chip${histFilter===k?' on':''}" data-f="${k}">${v}${k!=='todas'?` (${k==='debe' ? nDebe : S.cots.filter(o=>o.estado===k).length})`:''}</button>`).join('');
  const qn = norm(hText);
  const list = S.cots.filter(o => (histFilter==='todas' || (histFilter==='debe' ? debe(o) : o.estado===histFilter)) && (!qn || norm(o.cliente).includes(qn) || String(o.num) === hText.trim()));
  if(!list.length){ $('#histList').innerHTML = `<div class="empty"><div class="e">🗒️</div>${S.cots.length ? 'No hay cotizaciones aquí.' : 'Todavía no hiciste cotizaciones.<br>Ve a Cotizar y arma la primera.'}</div>`; return; }
  $('#histList').innerHTML = list.slice(0, histMax).map(o => `
    <div class="order" data-id="${esc(o.id)}">
      <div class="hd">
        <div><div style="font-weight:700">${esc(o.cliente || 'Sin nombre')} <span class="badge b-${o.estado}">${ESTADOS[o.estado]}</span></div>
          <div class="muted small">N.º ${o.num} · ${fmtDate(o.fecha)}${o.editada?' · cambiada':''}${o.entrega?` · entrega ${fmtDate(o.entrega)}`:''}${o.may?' · mayorista':''}</div></div>
        <div class="amt">${money(o.total)}${debe(o)?`<div><span class="badge b-debe">Debe ${money(saldoOf(o))}</span></div>`:''}</div>
      </div>
      <div class="small" style="margin:6px 0;color:var(--slate2)">${o.lineas.slice(0,3).map(l => `${fmtIn(l.cant)} × ${esc(l.nombre)}`).join(' · ')}${o.lineas.length>3?` y ${o.lineas.length-3} más`:''}</div>
      <div class="chips wrap" style="margin:8px 0">${Object.entries(ESTADOS).map(([k,v]) => `<button class="chip${o.estado===k?' on':''}" data-st="${k}" style="min-height:34px;padding:4px 10px;font-size:13px">${v}</button>`).join('')}</div>
      <div class="row" style="align-items:center">
        ${o.estado==='vendido'?`<button class="btn ${debe(o)?'':'ghost '}sm" data-h="pay">💵 ${debe(o)?'Cobrar':'Pagos'}</button>`:`<button class="btn wa sm" data-h="wa">💬 Reenviar</button>`}
        ${o.estado==='pendiente'||o.estado==='respondio'?`<button class="btn ghost sm" data-h="edit">✏️ Cambiar</button>`:`<button class="btn ghost sm" data-h="rep">🔁 Repetir</button>`}
        ${has('pro')?`<button class="iconbtn" data-h="img" aria-label="Imagen" style="height:42px;flex:none">📄</button>`:''}
        <button class="iconbtn" data-h="del" aria-label="Borrar" style="height:42px;flex:none">🗑️</button>
      </div>
      ${has('resp') && (o.estado==='pendiente'||o.estado==='respondio') ? `<button class="btn ghost sm" data-h="obj" style="width:100%;margin-top:8px">🗣️ ¿Qué te respondió?</button>` : ''}
    </div>`).join('') + (list.length > histMax ? `<button class="btn ghost" id="histMore">Ver más (quedan ${list.length - histMax})</button>` : '');
}
function repeatCot(o, editar){
  if(S.carrito.lineas.length && !(editar && S.carrito.editId === o.id) && !confirm('Tienes una cotización a medias en Cotizar. ¿La dejo y abro esta?')) return;
  S.carrito = freshCart();
  o.lineas.forEach(l => { if(l.pid && product(l.pid)) S.carrito.lineas.push(editar ? {pid:l.pid, cant:l.cant, fijo:l.precio} : {pid:l.pid, cant:l.cant}); else S.carrito.lineas.push({pid:null, nombre:l.nombre, precio:l.precio, cant:l.cant, costo:l.costo}); });
  if(editar) Object.assign(S.carrito, {editId:o.id, descPct:num(o.descPct), antOn:o.anticipo > 0, entrega:o.entrega || '', nota:o.nota || '', nuevoMay:!!o.may});
  if(o.clienteId && client(o.clienteId)) S.carrito.clienteId = o.clienteId; else { S.carrito.nuevoNombre = o.cliente; S.carrito.nuevoTel = o.tel; }
  save(); go('cotizar'); setTimeout(openQuote, 150);
}
function bindHistorial(){
  $('#hq').addEventListener('input', e => { hText = e.target.value; renderHistorial(); });
  $('#histFilter').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if(!b) return; histFilter = b.dataset.f; histMax = 60; renderHistorial(); });
  $('#histList').addEventListener('click', e => { if(e.target.id === 'histMore'){ histMax += 60; renderHistorial(); } });
  $('#histList').addEventListener('click', e => {
    const card = e.target.closest('.order'); if(!card) return;
    const o = S.cots.find(x => x.id === card.dataset.id); if(!o) return;
    const st = e.target.closest('[data-st]');
    if(st){ const was = o.estado; setEstado(o, st.dataset.st); save(); renderHistorial(); if(st.dataset.st === 'vendido' && was !== 'vendido') askPago(o, renderHistorial); return; }
    const b = e.target.closest('[data-h]'); if(!b) return;
    if(b.dataset.h === 'wa') openWa(o.tel, o.mensaje || cotMessage(o));
    if(b.dataset.h === 'obj') openRespuestas(o);
    if(b.dataset.h === 'rep') repeatCot(o);
    if(b.dataset.h === 'edit') repeatCot(o, true);
    if(b.dataset.h === 'pay') openPagos(o, renderHistorial);
    if(b.dataset.h === 'img') shareImage(o);
    if(b.dataset.h === 'del' && confirm(`¿Borrar la cotización n.º ${o.num}?`)){
      if(o.estado === 'vendido' && o.stockAplicado) applyStock(o, +1);
      S.cots = S.cots.filter(x => x.id !== o.id); save(); renderHistorial();
    }
  });
}

/* ================= CLIENTES ================= */
let cFilter = 'todos', cText = '';
function renderClientes(){
  const f = [['todos','Todos'],['nuevo','Nuevos'],['frecuente','Frecuentes']];
  if(has('mayorista')) f.push(['mayorista','Mayoristas']);
  f.push(['dormido','Hace mucho no compran']);
  $('#clientFilter').innerHTML = f.map(([k,v]) => `<button class="chip${cFilter===k?' on':''}" data-cf="${k}">${v}</button>`).join('');
  const qn = norm(cText);
  const list = S.clientes.filter(c => (!qn || norm(c.nombre).includes(qn) || String(c.tel||'').includes(cText.trim()))
      && (cFilter==='todos' || (cFilter==='dormido' ? isDormido(c) : c.tipo===cFilter)))
    .map(c => ({c, st:clientStats(c.id)}))
    .sort((a,b) => (b.st.lastAny||b.c.alta) > (a.st.lastAny||a.c.alta) ? 1 : -1);
  $('#clientList').innerHTML = list.length ? list.map(({c, st}) => `
    <div class="item" data-cid="${esc(c.id)}">
      <div class="avatar">${initials(c.nombre)}</div>
      <div class="grow"><div class="t1">${esc(c.nombre)} <span class="badge b-${c.tipo==='mayorista'?'mayoreo':c.tipo}">${TIPOS[c.tipo]||''}</span>${isDormido(c)?' <span class="badge b-dormido">Dormido</span>':''}</div>
        <div class="t2">${st.ventas ? `Compró ${money(st.comprado)} · ${st.ventas} ${st.ventas===1?'vez':'veces'}` : st.cots ? `${st.cots} ${st.cots===1?'cotización':'cotizaciones'}, sin compra aún` : 'Sin cotizaciones'}${st.lastAny?` · ${agoTxt(st.lastAny)}`:''}</div></div>
      <span style="color:var(--acc2);font-size:22px">›</span>
    </div>`).join('')
    : `<div class="empty"><div class="e">👥</div>${S.clientes.length ? 'No hay clientes aquí.' : 'Tus clientes se guardan solos cuando les mandas una cotización.'}</div>`;
}
function openClient(id){
  const isNew = !id;
  const c = isNew ? {id:'c'+uid(), nombre:'', tel:'', tipo:'nuevo', nota:'', alta:new Date().toISOString()} : clone(client(id));
  const st = isNew ? null : clientStats(c.id);
  const cs = isNew ? [] : S.cots.filter(o => o.clienteId === c.id).slice(0, 8);
  sheet(`<div class="grab"></div><h2>${isNew?'Nuevo cliente':esc(c.nombre)}</h2>
    ${st?`<p class="muted" style="margin:0">${st.ventas?`Te compró ${money(st.comprado)} en ${st.ventas} ${st.ventas===1?'vez':'veces'}.`:'Todavía no te compró.'} ${st.cots} ${st.cots===1?'cotización':'cotizaciones'}.</p>`:''}
    ${!isNew && deudaCliente(c.id) > 0 ? `<div class="note" style="margin-top:8px;background:#FEF3C7;color:#92400E">💰 <span>Te debe <b>${money(deudaCliente(c.id))}</b>. Toca la venta abajo para anotar un pago.</span></div>` : ''}
    <label class="f">Nombre</label><input class="in" id="clN" value="${esc(c.nombre)}" autocomplete="off">
    <label class="f">WhatsApp</label><input class="in" id="clT" value="${esc(c.tel)}" inputmode="tel" placeholder="Número con código de área" autocomplete="off">
    <label class="f">Tipo</label>
    <div class="chips wrap" id="clTipo">${Object.entries(TIPOS).filter(([k]) => k!=='mayorista' || has('mayorista')).map(([k,v]) => `<button class="chip${c.tipo===k?' on':''}" data-t="${k}">${v}</button>`).join('')}</div>
    <label class="f">Nota</label><input class="in" id="clNo" value="${esc(c.nota||'')}" placeholder="Ej.: Prefiere que le escriban en la tarde" autocomplete="off">
    ${cs.length?`<h3>Sus cotizaciones</h3>${cs.map(o => `<div class="todo"${o.estado==='vendido'?` data-pay="${esc(o.id)}" style="cursor:pointer"`:''}><div class="grow"><div class="t1">${money(o.total)} <span class="badge b-${o.estado}">${ESTADOS[o.estado]}</span>${debe(o)?` <span class="badge b-debe">Debe ${money(saldoOf(o))}</span>`:''}</div><div class="t2">N.º ${o.num} · ${fmtDate(o.fecha)} · ${o.lineas.length} ${o.lineas.length===1?'producto':'productos'}</div></div><button class="btn ghost sm" data-rep="${esc(o.id)}">🔁</button></div>`).join('')}`:''}
    ${isNew?'':`<div class="btns two"><button class="btn wa" id="clWa">💬 WhatsApp</button><button class="btn" id="clCot">🧾 Cotizar</button></div>`}
    <div class="btns two"><button class="btn ghost" id="clC">Cancelar</button><button class="btn dark" id="clOk">Guardar</button></div>
    ${isNew?'':`<div class="btns"><button class="btn danger" id="clDel">Borrar cliente</button></div>`}`, {cuida:true});
  const read = () => { c.nombre = $('#clN').value.trim(); c.tel = $('#clT').value.trim(); c.nota = $('#clNo').value.trim(); };
  const commit = () => { read(); if(!c.nombre){ toast('Escribe el nombre'); return false; }
    if(isNew) S.clientes.push(c); else { Object.assign(client(c.id), c); S.cots.forEach(o => { if(o.clienteId === c.id){ o.cliente = c.nombre; o.tel = c.tel; } }); }
    save(); return true; };
  $('#sheet').onclick = e => {
    const t = e.target.closest('[data-t]'); if(t){ c.tipo = t.dataset.t; $$('#clTipo .chip').forEach(x => x.classList.toggle('on', x === t)); return; }
    const rp = e.target.closest('[data-rep]'); if(rp){ closeSheet(); repeatCot(S.cots.find(o => o.id === rp.dataset.rep)); return; }
    const py = e.target.closest('[data-pay]'); if(py){ const o = S.cots.find(x => x.id === py.dataset.pay); if(o) openPagos(o, () => openClient(c.id)); return; }
    const id2 = e.target.id;
    if(id2 === 'clC') closeSheet();
    if(id2 === 'clOk' && commit()){ closeSheet(); renderClientes(); toast('Cliente guardado ✔'); }
    if(id2 === 'clWa'){ read(); openWa(c.tel, fillTpl(S.cfg.saludo, {nombre:firstName(c.nombre)})); }
    if(id2 === 'clCot' && commit()){ if(S.carrito.lineas.length && S.carrito.clienteId !== c.id && confirm('Tienes una cotización a medias. ¿La empiezo de cero para este cliente?')) S.carrito = freshCart(); if(S.carrito.clienteId !== c.id) S.carrito.editId = ''; S.carrito.clienteId = c.id; save(); closeSheet(); go('cotizar'); toast(`Cotización para ${c.nombre}`); }
    if(id2 === 'clDel' && confirm('¿Borrar este cliente? Sus cotizaciones quedan en el historial.')){ S.clientes = S.clientes.filter(x => x.id !== c.id); if(S.carrito.clienteId === c.id) S.carrito.clienteId = ''; save(); closeSheet(); renderClientes(); }
  };
}
function bindClientes(){
  $('#cq').addEventListener('input', e => { cText = e.target.value; renderClientes(); });
  $('#clientFilter').addEventListener('click', e => { const b = e.target.closest('[data-cf]'); if(!b) return; cFilter = b.dataset.cf; renderClientes(); });
  $('#clientList').addEventListener('click', e => { const it = e.target.closest('.item'); if(it) openClient(it.dataset.cid); });
  $('#newClient').addEventListener('click', () => openClient(null));
}

/* ================= PRODUCTOS ================= */
let pText = '', seg = 'lista';
function setSeg(s){ seg = s; $$('#prodSeg button').forEach(b => b.classList.toggle('on', b.dataset.seg === s)); $('#prodListView').style.display = s==='lista' ? '' : 'none'; $('#stockView').style.display = s==='stock' ? '' : 'none'; if(s==='stock') renderStock(); else renderProductos(); }
function renderProductos(){
  if(typeof renderExtras === 'function') renderExtras();
  $('#prodSeg').style.display = ''; $('#prodSeg [data-seg="stock"]').textContent = has('stock') ? '📦 Stock' : '📦 Stock 🔒';
  if(!has('stock') && seg !== 'lista'){ setSeg('lista'); return; }
  const sinPrecio = S.productos.filter(p => !hasPrice(p)).length;
  $('#noPriceWarn').innerHTML = sinPrecio ? `<div class="note" style="margin:6px 0 8px;cursor:pointer" id="npw">💲 <span><b>${sinPrecio} ${sinPrecio===1?'producto':'productos'} sin precio.</b> Toca aquí para ponerlos todos de una vez.</span></div>` : '';
  const npw = $('#npw'); if(npw) npw.onclick = openQuickPrices;
  const qn = norm(pText);
  const list = S.productos.filter(p => !qn || norm(p.nombre).includes(qn) || norm(p.cat).includes(qn) || String(p.codigo||'').includes(pText.trim()));
  $('#prodList').innerHTML = list.length ? list.map(p => { const low = has('stock') && p.stockOn && num(p.stock) <= num(p.min); return `
    <div class="item" data-pid="${esc(p.id)}">
      ${thumbHtml(p)}
      <div class="grow"><div class="t1">${esc(p.nombre)}</div>
        <div class="t2">${hasPrice(p) ? money(p.precio) : '<b style="color:var(--acc2)">Sin precio</b>'}${p.cat?` · ${esc(p.cat)}`:''}${p.codigo?` · ${esc(p.codigo)}`:''}</div></div>
      ${has('stock') && p.stockOn ? `<span class="badge ${low?'b-low':'b-vendido'}">${fmtIn(num(p.stock))}</span>` : ''}
      <span style="color:var(--acc2);font-size:22px">›</span>
    </div>`; }).join('')
    : `<div class="empty"><div class="e">🏷️</div>${S.productos.length ? 'No encontré ese producto.' : 'Todavía no tienes productos.<br>Empieza con los de ejemplo de tu rubro: solo pones tus precios.'}</div>`;
}
function resizeImage(file, max=280, type='image/jpeg', q=.75){
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => { const img = new Image(); img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      const ctx = c.getContext('2d'); if(type === 'image/jpeg'){ ctx.fillStyle = '#fff'; ctx.fillRect(0,0,c.width,c.height); }
      ctx.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL(type, q)); }; img.onerror = rej; img.src = fr.result; };
    fr.onerror = rej; fr.readAsDataURL(file);
  });
}
function openProduct(id, preset){
  const isNew = !id;
  const p = isNew ? Object.assign({id:'p'+uid(), nombre:'', precio:null, costo:null, foto:'', emoji:'🏷️', cat:'', codigo:'', stockOn:false, stock:0, min:0, prov:''}, preset||{}) : Object.assign(clone(product(id)), preset||{});
  const catList = cats().filter(c => c !== 'Todos');
  const draw = () => {
    sheet(`<div class="grab"></div><h2>${isNew?'Nuevo producto':'Editar producto'}</h2>
      <div class="photo-pick">${thumbHtml(p)}
        <div style="flex:1"><button class="btn ghost sm" id="pFotoBtn" style="width:100%">📷 ${p.foto?'Cambiar foto':'Poner foto'}</button>
        ${p.foto?`<button class="btn ghost sm" id="pFotoDel" style="width:100%;margin-top:6px">Quitar foto</button>`:''}</div>
        <input type="file" id="pFoto" accept="image/*" hidden></div>
      <label class="f">Nombre</label><input class="in" data-p="nombre" value="${esc(p.nombre)}" placeholder="Ej.: Cuaderno profesional" autocomplete="off">
      <div class="grid2">
        <div><label class="f">Precio de venta</label><div class="pref"><span class="cur">${esc(cur())}</span><input class="in" data-p="precio" inputmode="decimal" value="${fmtIn(p.precio==null||p.precio===''?null:num(p.precio))}"></div></div>
        <div><label class="f">Te cuesta (opcional)</label><div class="pref"><span class="cur">${esc(cur())}</span><input class="in" data-p="costo" inputmode="decimal" value="${fmtIn(p.costo==null||p.costo===''?null:num(p.costo))}"></div></div>
      </div>
      <p class="muted small" style="margin:6px 0 0" id="pGan">${ganTxt(p)}</p>
      ${has('mayorista')?`<label class="f">Precio mayorista (opcional)</label><div class="pref"><span class="cur">${esc(cur())}</span><input class="in" data-p="precioMay" inputmode="decimal" value="${fmtIn(p.precioMay==null||p.precioMay===''?null:num(p.precioMay))}" placeholder="Vacío = automático"></div><p class="muted small" style="margin:6px 0 0" id="pMayTxt">${hasPrice(p)?`Automático: ${money(mayPrice(p))}`:''}</p>`:''}
      <div class="grid2">
        <div><label class="f">Categoría</label><input class="in" data-p="cat" value="${esc(p.cat||'')}" list="catDl" placeholder="Ej.: Cuadernos" autocomplete="off"><datalist id="catDl">${catList.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div>
        <div><label class="f">Código</label><div class="row" style="gap:6px"><input class="in" data-p="codigo" value="${esc(p.codigo||'')}" inputmode="numeric" autocomplete="off"><button class="iconbtn" id="pScan" style="flex:none" aria-label="Escanear">📷</button></div></div>
      </div>
      ${has('stock')?`<label class="switch" style="margin-top:6px"><span>📦 Controlar stock de este producto</span><input type="checkbox" data-p="stockOn"${p.stockOn?' checked':''}></label>
        ${p.stockOn?`<div class="grid2"><div><label class="f">Tienes ahora</label><input class="in" data-p="stock" inputmode="decimal" value="${fmtIn(num(p.stock))}"></div><div><label class="f">Avisarme con menos de</label><input class="in" data-p="min" inputmode="decimal" value="${fmtIn(num(p.min))}"></div></div>
        <label class="f">Proveedor</label><select class="in" data-p="prov"><option value="">Sin proveedor</option>${S.provs.map(v=>`<option value="${esc(v.id)}"${p.prov===v.id?' selected':''}>${esc(v.nombre)}</option>`).join('')}</select>`:''}`:''}
      <div class="btns two"><button class="btn ghost" data-x="cancel">Cancelar</button><button class="btn dark" data-x="save">Guardar</button></div>
      ${isNew?'':`<div class="btns"><button class="btn danger" data-x="del">Borrar producto</button></div>`}`, {cuida:true});
  };
  draw();
  const el = $('#sheet');
  el.oninput = e => {
    const t = e.target, k = t.dataset.p; if(!k || t.type === 'checkbox') return;
    if(['precio','costo','precioMay','stock','min'].includes(k)) p[k] = t.value.trim()==='' ? null : num(t.value, null);
    else p[k] = t.value;
    if(k==='precio'||k==='costo'){ $('#pGan').textContent = ganTxt(p); const mt = $('#pMayTxt'); if(mt) mt.textContent = hasPrice(p)?`Automático: ${money(mayPrice(p))}`:''; }
  };
  el.onchange = async e => {
    const t = e.target;
    if(t.dataset.p === 'stockOn'){ p.stockOn = t.checked; draw(); }
    if(t.dataset.p === 'prov'){ p.prov = t.value; }
    if(t.id === 'pFoto' && t.files[0]){ try { await elegirFoto(p, t.files[0]); draw(); } catch(err){ toast('No pude leer esa foto'); } }
  };
  el.onclick = e => {
    if(e.target.id === 'pFotoBtn'){ $('#pFoto').click(); return; }
    if(e.target.id === 'pFotoDel'){ p.foto = ''; p.fotoHD = ''; draw(); return; }
    if(e.target.id === 'pScan'){ const keep = clone(p), habia = tocado; openScanner(code => { keep.codigo = code; closeSheet(); openProduct(isNew?null:keep.id, keep); tocado = true; const otro = S.productos.find(x => x.id !== keep.id && String(x.codigo||'') === code); if(otro) toast(`Ojo: ese código ya lo tiene "${otro.nombre}"`); }, () => { openProduct(isNew?null:keep.id, keep); tocado = habia; }); return; }
    const b = e.target.closest('[data-x]'); if(!b) return;
    const x = b.dataset.x;
    if(x === 'cancel'){ closeSheet(); if(!isNew && typeof trasProducto === 'function') trasProducto(p.id); }
    if(x === 'save'){
      p.nombre = String(p.nombre||'').trim();
      if(!p.nombre){ toast('Ponle un nombre'); return; }
      if(p.codigo && S.productos.some(o => o.id !== p.id && String(o.codigo||'') === String(p.codigo))){ toast('Ese código ya lo tiene otro producto'); return; }
      p.cat = String(p.cat||'').trim();
      if(isNew) S.productos.push(p); else S.productos[S.productos.findIndex(z => z.id === p.id)] = p;
      guardarFoto(p); save(); closeSheet(); renderProductos(); toast('Producto guardado ✔'); if(!isNew && typeof trasProducto === 'function') trasProducto(p.id);
    }
    if(x === 'del' && confirm('¿Borrar este producto?')){
      S.productos = S.productos.filter(z => z.id !== p.id); S.carrito.lineas = S.carrito.lineas.filter(l => l.pid !== p.id);
      limpiarFotos(); save(); closeSheet(); renderProductos();
    }
  };
}
function ganTxt(p){
  const pr = num(p.precio, NaN), co = num(p.costo, NaN);
  if(!(pr > 0) || !(co > 0)) return 'Si pones lo que te cuesta, la app te dice cuánto te deja cada venta.';
  const g = pr - co;
  return g >= 0 ? `Te deja ${money(g)} por unidad (${Math.round(g / pr * 100)} % del precio).` : `⚠️ Lo estás vendiendo ${money(-g)} por debajo de lo que te cuesta.`;
}
function openQuickPrices(){
  const list = S.productos.slice().sort((a,b) => (hasPrice(a)?1:0) - (hasPrice(b)?1:0));
  sheet(`<div class="grab"></div><h2>💲 Poner precios</h2><p class="muted" style="margin:0 0 8px">Escribe el precio de cada uno. Se guarda solo. Los que no vendes, déjalos vacíos o bórralos después.</p>
    <div id="qpList">${list.map(p => `<div class="todo" data-pid="${esc(p.id)}">${thumbHtml(p).replace('class="thumb"','class="thumb" style="width:40px;height:40px;font-size:20px"')}<div class="grow"><div class="t1" style="font-weight:600;font-size:15px">${esc(p.nombre)}</div></div>
      <div class="pref" style="width:130px;flex:none"><span class="cur">${esc(cur())}</span><input class="in" inputmode="decimal" value="${hasPrice(p)?fmtIn(num(p.precio)):''}" style="min-height:46px;text-align:right"></div></div>`).join('')}</div>
    <div class="btns"><button class="btn dark" id="qpOk">Listo</button></div>`, {onClose: () => { renderProductos(); renderCotizar(); }});
  $('#qpList').oninput = e => { const row = e.target.closest('[data-pid]'); const p = product(row.dataset.pid); const v = e.target.value.trim(); p.precio = v === '' ? null : num(v, null); save(); };
  $('#qpList').onkeydown = e => { if(e.key === 'Enter'){ const ins = $$('#qpList input'); const i = ins.indexOf(e.target); if(ins[i+1]) ins[i+1].focus(); } };
  $('#qpOk').onclick = () => closeSheet();
}
function openRubros(after){
  let sel = null, modo = 'sumar';
  const tengo = S.productos.length;
  const draw = () => {
    const r = sel && RUBROS.find(x => x.id === sel);
    const nuevos = r ? (modo === 'cambiar' ? r.productos.length : r.productos.filter(([n]) => !S.productos.some(p => norm(p.nombre) === norm(n))).length) : 0;
    sheet(`<div class="grab"></div><h2>🎁 Productos de ejemplo</h2>
      <p class="muted" style="margin:0 0 10px">Elige un rubro y te cargo los productos más comunes, con su categoría. Después solo pones tus precios y borras lo que no vendes.</p>
      <div class="grid2" id="rbGrid">${RUBROS.map(x => `<button class="chip${sel===x.id?' on':''}" data-rb="${x.id}" style="min-height:56px;white-space:normal;border-radius:16px">${x.emoji} ${x.nombre}</button>`).join('')}</div>
      ${tengo ? `<label class="f" style="margin-top:14px">Ya tienes ${tengo} ${tengo===1?'producto':'productos'}. ¿Qué hago con ${tengo===1?'él':'ellos'}?</label>
      <div class="chips" id="rbModo"><button class="chip${modo==='sumar'?' on':''}" data-modo="sumar">Sumar los nuevos</button><button class="chip${modo==='cambiar'?' on':''}" data-modo="cambiar">Cambiarlos por estos</button></div>
      ${modo==='cambiar'?`<div class="note" style="margin-top:10px">⚠️ <span>Se borran tus ${tengo} productos actuales, con sus precios y su stock. Tus cotizaciones y clientes quedan como están.</span></div>`:''}` : ''}
      ${r?`<div class="note blue" style="margin-top:12px">📋 <span>${r.productos.slice(0,6).map(x=>x[0]).join(', ')}… <b>${nuevos} productos</b>${modo==='sumar'&&nuevos<r.productos.length?` (los que ya tienes no se repiten)`:''}.</span></div>`:''}
      <div class="btns two"><button class="btn ghost" id="rbC">Cancelar</button><button class="btn dark" id="rbOk"${!r||!nuevos?' disabled':''}>${modo==='cambiar'&&tengo?'Cambiar':'Cargarlos'}</button></div>`);
  };
  draw();
  $('#sheet').onclick = e => {
    const b = e.target.closest('[data-rb]'); if(b){ sel = b.dataset.rb; draw(); return; }
    const m = e.target.closest('[data-modo]'); if(m){ modo = m.dataset.modo; draw(); return; }
    if(e.target.id === 'rbC') closeSheet();
    if(e.target.id === 'rbOk') {
      if(modo === 'cambiar' && tengo){
        if(!confirm(`¿Borrar tus ${tengo} productos y cargar los de ${RUBROS.find(x=>x.id===sel).nombre}?`)) return;
        S.productos = []; S.carrito.lineas = S.carrito.lineas.filter(l => !l.pid);
      }
      S.cfg.rubro = sel;
      const n = loadRubro(sel); closeSheet(); renderAll(); go('productos'); toast(`${n} productos cargados ✔ Ahora ponles precio.`); if(after) after(); else setTimeout(openQuickPrices, 400);
    }
  };
}
function loadRubro(id){
  const r = RUBROS.find(x => x.id === id); if(!r) return 0; let n = 0;
  r.productos.forEach(([nombre, cat, emoji]) => { if(S.productos.some(p => norm(p.nombre) === norm(nombre))) return; S.productos.push({id:'p'+uid(), nombre, cat, emoji, precio:null, costo:null, foto:'', codigo:''}); n++; });
  save(); return n;
}
function bindProductos(){
  $('#pq').addEventListener('input', e => { pText = e.target.value; renderProductos(); });
  $('#prodList').addEventListener('click', e => { const it = e.target.closest('.item'); if(it) openProduct(it.dataset.pid); });
  $('#newProd').addEventListener('click', () => openProduct(null));
  $('#quickPrices').addEventListener('click', () => { if(!S.productos.length){ toast('Primero agrega productos'); return; } openQuickPrices(); });
  $('#loadRubro').addEventListener('click', () => openRubros());
  $('#scanProd').addEventListener('click', () => openScanner(code => {
    closeSheet(); const p = S.productos.find(x => String(x.codigo||'') === code);
    if(p) openProduct(p.id); else openProduct(null, {codigo:code});
  }));
  $('#prodSeg').addEventListener('click', e => { const b = e.target.closest('[data-seg]'); if(!b) return; if(b.dataset.seg === 'stock' && !has('stock')) openLockInfo('stock'); else setSeg(b.dataset.seg); });
  bindStock();
}

/* ================= STOCK (módulo) ================= */
function lowStock(){ return S.productos.filter(p => p.stockOn && num(p.stock) <= num(p.min)); }
function applyStock(o, sign){
  // sign -1: se vendió (descuenta) · +1: se deshace la venta (devuelve)
  if(sign < 0 && o.stockAplicado) return;
  if(sign > 0 && !o.stockAplicado) return;
  o.lineas.forEach(l => {
    const p = l.pid && product(l.pid); if(!p || !p.stockOn) return;
    p.stock = r2(num(p.stock) + sign * l.cant);
    S.movs.unshift({id:'m'+uid(), fecha:new Date().toISOString(), pid:p.id, nombre:p.nombre, tipo: sign<0?'venta':'devolución', cant:l.cant, nota:`Cotización n.º ${o.num}`});
  });
  o.stockAplicado = sign < 0;
  S.movs = S.movs.slice(0, 300);
}
function renderStock(){
  const ctrl = S.productos.filter(p => p.stockOn), low = lowStock();
  $('#stockStats').innerHTML = `
    <div class="stat"><span>Con stock bajo</span><b>${low.length}</b><span>${low.length===1?'producto':'productos'}</span></div>
    <div class="stat light"><span>Controlados</span><b>${ctrl.length}</b><span>${fmtIn(ctrl.reduce((a,p)=>a+num(p.stock),0))} unidades</span></div>`;
  if(!ctrl.length){
    $('#aPedir').innerHTML = `<div class="empty"><div class="e">📦</div>Abre un producto y activa “Controlar stock”.<br>Pon cuánto tienes y con cuánto quieres que te avise.</div>`;
  } else if(!low.length){
    $('#aPedir').innerHTML = `<div class="empty"><div class="e">✅</div>No te falta nada por ahora.</div>`;
  } else {
    const groups = {};
    low.forEach(p => { const k = p.prov && prov(p.prov) ? p.prov : ''; (groups[k] = groups[k] || []).push(p); });
    $('#aPedir').innerHTML = Object.entries(groups).map(([k, ps]) => { const v = prov(k); return `
      <div class="order" data-prov="${esc(k)}">
        <div class="hd"><div style="font-weight:700">${v ? '🚚 ' + esc(v.nombre) : 'Sin proveedor asignado'}</div></div>
        ${ps.map(p => `<div class="todo"><div class="grow"><div class="t1" style="font-weight:600">${esc(p.nombre)}</div><div class="t2">Tienes ${fmtIn(num(p.stock))} · mínimo ${fmtIn(num(p.min))}</div></div><span class="badge b-low">Pedir ${fmtIn(suggest(p))}</span></div>`).join('')}
        <div class="row" style="margin-top:8px">${v && v.tel ? `<button class="btn wa sm" data-ped="wa">💬 Pedir por WhatsApp</button>` : ''}<button class="btn ghost sm" data-ped="copy">📋 Copiar lista</button></div>
      </div>`; }).join('');
  }
  $('#movList').innerHTML = S.movs.length ? S.movs.slice(0, 15).map(m => `<div class="todo"><div class="grow"><div class="t1" style="font-weight:600;font-size:15px">${esc(m.nombre)}</div><div class="t2">${fmtDate(m.fecha)} · ${esc(m.tipo)}${m.nota?` · ${esc(m.nota)}`:''}</div></div><b style="color:${m.tipo==='entrada'||m.tipo==='devolución'?'var(--ok)':m.tipo==='ajuste'?'var(--slate)':'var(--red)'}">${m.tipo==='ajuste'?'= ':m.tipo==='entrada'||m.tipo==='devolución'?'+':'−'}${fmtIn(m.cant)}</b></div>`).join('')
    : '<p class="muted small">Todavía no hay movimientos.</p>';
  $('#provList').innerHTML = S.provs.length ? S.provs.map(v => `<div class="item" data-vid="${esc(v.id)}"><div class="avatar">🚚</div><div class="grow"><div class="t1">${esc(v.nombre)}</div><div class="t2">${esc(v.tel||'Sin WhatsApp')} · ${S.productos.filter(p=>p.prov===v.id).length} productos</div></div><span style="color:var(--acc2);font-size:22px">›</span></div>`).join('') : '<p class="muted small" style="margin:0">Agrega a quién le compras para mandarle el pedido en un toque.</p>';
}
function suggest(p){ const m = num(p.min); return Math.max(1, Math.ceil(m * 2 - num(p.stock))); }
function pedidoText(ps, v){
  return [`¡Hola${v?' '+firstName(v.nombre):''}! Te hago un pedido${S.cfg.negocio?' para '+S.cfg.negocio:''}:`, '', ...ps.map(p => `• ${fmtIn(suggest(p))} × ${p.nombre}`), '', '¿Me confirmas precio y cuándo me lo puedes traer? Gracias.'].join('\n');
}
function openMov(tipo){
  const ps = S.productos.slice().sort((a,b) => (b.stockOn?1:0) - (a.stockOn?1:0) || a.nombre.localeCompare(b.nombre,'es'));
  if(!ps.length){ toast('Primero agrega productos'); return; }
  const tit = {entrada:'⬇️ Llegó mercancía', salida:'⬆️ Salió mercancía', ajuste:'🔢 Conté y tengo…'}[tipo];
  sheet(`<div class="grab"></div><h2>${tit}</h2>
    <label class="f">Producto</label><select class="in" id="mvP">${ps.map(p => `<option value="${esc(p.id)}">${esc(p.nombre)}${p.stockOn?` (tienes ${fmtIn(num(p.stock))})`:''}</option>`).join('')}</select>
    <label class="f">${tipo==='ajuste'?'Cantidad que contaste':'Cantidad'}</label><input class="in" id="mvQ" inputmode="decimal">
    <label class="f">Nota (opcional)</label><input class="in" id="mvN" placeholder="${tipo==='salida'?'Ej.: Se rompió, regalo…':'Ej.: Pedido de la semana'}" autocomplete="off">
    <div class="btns two"><button class="btn ghost" id="mvC">Cancelar</button><button class="btn dark" id="mvOk">Guardar</button></div>`);
  setTimeout(() => $('#mvQ').focus(), 120);
  $('#mvC').onclick = closeSheet;
  $('#mvOk').onclick = () => {
    const p = product($('#mvP').value), q = num($('#mvQ').value, NaN);
    if(!(q >= 0)){ toast('Escribe la cantidad'); return; }
    if(!p.stockOn){ p.stockOn = true; p.stock = 0; p.min = p.min || 0; }
    if(tipo === 'entrada') p.stock = r2(num(p.stock) + q);
    if(tipo === 'salida') p.stock = r2(num(p.stock) - q);
    if(tipo === 'ajuste') p.stock = q;
    S.movs.unshift({id:'m'+uid(), fecha:new Date().toISOString(), pid:p.id, nombre:p.nombre, tipo, cant:q, nota:$('#mvN').value.trim()});
    save(); closeSheet(); renderStock(); toast(`${p.nombre}: ahora tienes ${fmtIn(num(p.stock))}`);
  };
}
function openProv(id){
  const isNew = !id; const v = isNew ? {id:'v'+uid(), nombre:'', tel:''} : clone(prov(id));
  sheet(`<div class="grab"></div><h2>${isNew?'Nuevo proveedor':'Proveedor'}</h2>
    <label class="f">Nombre</label><input class="in" id="pvN" value="${esc(v.nombre)}" autocomplete="off">
    <label class="f">WhatsApp</label><input class="in" id="pvT" value="${esc(v.tel)}" inputmode="tel" autocomplete="off">
    <div class="btns two"><button class="btn ghost" id="pvC">Cancelar</button><button class="btn dark" id="pvOk">Guardar</button></div>
    ${isNew?'':`<div class="btns"><button class="btn danger" id="pvDel">Borrar proveedor</button></div>`}`, {cuida:true});
  $('#sheet').onclick = e => {
    if(e.target.id === 'pvC') closeSheet();
    if(e.target.id === 'pvOk'){ v.nombre = $('#pvN').value.trim(); v.tel = $('#pvT').value.trim(); if(!v.nombre){ toast('Escribe el nombre'); return; }
      if(isNew) S.provs.push(v); else Object.assign(prov(v.id), v); save(); closeSheet(); renderStock(); }
    if(e.target.id === 'pvDel' && confirm('¿Borrar este proveedor?')){ S.provs = S.provs.filter(x => x.id !== v.id); S.productos.forEach(p => { if(p.prov === v.id) p.prov = ''; }); save(); closeSheet(); renderStock(); }
  };
}
function bindStock(){
  $$('[data-mov]').forEach(b => b.addEventListener('click', () => openMov(b.dataset.mov)));
  $('#newProv').addEventListener('click', () => openProv(null));
  $('#provList').addEventListener('click', e => { const it = e.target.closest('[data-vid]'); if(it) openProv(it.dataset.vid); });
  $('#aPedir').addEventListener('click', e => {
    const b = e.target.closest('[data-ped]'); if(!b) return;
    const k = b.closest('[data-prov]').dataset.prov, v = prov(k);
    const ps = lowStock().filter(p => (p.prov && prov(p.prov) ? p.prov : '') === k);
    const t = pedidoText(ps, v);
    if(b.dataset.ped === 'wa') openWa(v.tel, t); else copy(t, 'Lista copiada');
  });
}

/* ================= ESCÁNER ================= */
let scanStream = null, scanTimer = null;
function stopScan(){ if(scanTimer){ clearInterval(scanTimer); scanTimer = null; } if(scanStream){ scanStream.getTracks().forEach(t => t.stop()); scanStream = null; } }
async function openScanner(onCode, alSalir){
  const can = 'BarcodeDetector' in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
  sheet(`<div class="grab"></div><h2>📷 Escanear código</h2>
    ${can ? `<video class="scan" id="scV" playsinline muted></video><p class="muted small" style="margin:8px 0 0">Apunta al código de barras o QR del producto.</p>`
          : `<div class="note blue">ℹ️ <span>Este celular no deja escanear desde el navegador. Escribe los números que están debajo de las barras.</span></div>`}
    <label class="f">O escríbelo</label>
    <div class="row"><input class="in" id="scM" inputmode="numeric" autocomplete="off" placeholder="Ej.: 7501234567890"><button class="btn dark sm" id="scOk" style="flex:none">Listo</button></div>
    <div class="btns"><button class="btn ghost" id="scC">Cancelar</button></div>`, {alSalir});
  const done = c => { c = String(c||'').trim(); if(!c) return; stopScan(); onCode(c); };
  $('#scOk').onclick = () => done($('#scM').value);
  $('#scM').onkeydown = e => { if(e.key === 'Enter') done(e.target.value); };
  $('#scC').onclick = cerrarHoja;
  if(!can){ setTimeout(() => $('#scM').focus(), 120); return; }
  try {
    const det = new BarcodeDetector();
    scanStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    const v = $('#scV'); if(!v){ stopScan(); return; }
    v.srcObject = scanStream; await v.play();
    scanTimer = setInterval(async () => {
      try { const r = await det.detect(v); if(r && r[0] && r[0].rawValue){ if(navigator.vibrate) navigator.vibrate(60); done(r[0].rawValue); } } catch(e){}
    }, 300);
  } catch(e){
    stopScan();
    const v = $('#scV'); if(v) v.replaceWith(Object.assign(document.createElement('div'), {className:'note blue', innerHTML:'ℹ️ <span>No pude abrir la cámara. Revisa el permiso o escribe el código.</span>'}));
  }
}

/* ================= AJUSTES ================= */
function monedaOptions(sel){
  return Object.entries(MONEDAS).map(([k,[sym,,,n]]) => `<option value="${k}"${k===sel?' selected':''}>${n} (${sym})</option>`).join('') + `<option value="otra"${sel==='otra'?' selected':''}>Otra moneda</option>`;
}
function applyPais(id){
  const p = PAISES.find(x => x[0] === id); if(!p) return;
  S.cfg.pais = id; S.cfg.lada = p[3]; setMoneda(p[2]);
}
function setMoneda(code){
  S.cfg.monedaCode = code; const m = MONEDAS[code];
  if(m){ S.cfg.moneda = m[0]; S.cfg.formato = m[1]; }
}
function renderAjustes(){
  const c = S.cfg;
  $('#a-negocio').value = c.negocio||''; $('#a-color').innerHTML = coloresHtml();
  $('#a-pais').innerHTML = `<option value="">Elegir…</option>` + PAISES.map(([id,n]) => `<option value="${id}"${c.pais===id?' selected':''}>${n}</option>`).join('');
  // la moneda se elige aparte del país; el símbolo siempre se puede retocar
  $('#a-moneda').innerHTML = monedaOptions(c.monedaCode || 'otra');
  $('#a-simbolo').value = c.moneda;
  $('#a-formato').value = c.formato;
  $('#a-lada').value = c.lada||'';
  $('#a-saludo').value = c.saludo; $('#a-cierre').value = c.cierre;
  $('#a-validez').value = fmtIn(num(c.validez,0)); $('#a-anticipo').value = fmtIn(num(c.anticipo,50)); $('#a-antOn').checked = !!c.antOn;
  $('#a-seg1').value = c.segs[0]; $('#a-seg2').value = c.segs[1]; $('#a-seg3').value = c.segs[2]; $('#a-dorm').value = c.dorm; $('#a-cobro').value = c.cobro;
  $('#a-mult').value = fmtIn(num(c.mult,2)); $('#a-demasia').value = fmtIn(num(c.demasia,10)); $('#a-hora').value = fmtIn(num(c.hora,0)) || '';
  // Pro
  $('#proCard').innerHTML = has('pro') ? `<h2>📄 Cotización Pro</h2>
    <p class="muted small" style="margin:0">Tu cotización sale como imagen, con tu logo. Para mandarla, usa “Enviar como imagen” al cotizar o 📄 en el historial.</p>
    <div class="photo-pick" style="margin-top:12px"><div class="thumb">${c.logo?`<img src="${c.logo}" alt="" style="object-fit:contain;background:#fff">`:'🏪'}</div>
      <div style="flex:1"><button class="btn ghost sm" id="logoBtn" style="width:100%">🖼️ ${c.logo?'Cambiar logo':'Subir mi logo'}</button>${c.logo?`<button class="btn ghost sm" id="logoDel" style="width:100%;margin-top:6px">Quitar logo</button>`:''}</div>
      <input type="file" id="logoFile" accept="image/*" hidden></div>
    <label class="f" for="a-proDatos">Datos que van debajo del nombre</label>
    <textarea class="in" id="a-proDatos" placeholder="Ej.: Av. Juárez 123 · Tel. 55 1234 5678 · @minegocio">${esc(c.proDatos)}</textarea>
    <label class="f" for="a-proPago">Formas de pago</label>
    <textarea class="in" id="a-proPago" placeholder="Ej.: Transferencia: Banco X, cuenta 1234…&#10;Efectivo en tienda">${esc(c.proPago)}</textarea>
    <div class="btns"><button class="btn ghost" id="proPrev">👀 Ver un ejemplo</button></div>`
    : `<h2>📄 Cotización Pro <span class="badge b-dormido">🔒</span></h2><p class="muted small" style="margin:0">${MODULOS.pro.desc}</p><div class="btns"><button class="btn ghost" data-lock="pro">Ver qué suma</button></div>`;
  $('#mayoreoCard').innerHTML = has('mayorista') ? `<h2>🏬 Modo Mayorista</h2>
    <p class="muted small" style="margin:0">Cuando el cliente es mayorista, cada producto baja este porcentaje. Si cargaste lo que te cuesta, nunca baja de tu costo más el margen mínimo.</p>
    <div class="grid2"><div><label class="f" for="a-mayPct">Descuento mayorista (%)</label><input class="in" id="a-mayPct" inputmode="decimal" value="${fmtIn(num(c.mayPct,15))}"></div>
    <div><label class="f" for="a-mayMargen">Margen mínimo (%)</label><input class="in" id="a-mayMargen" inputmode="decimal" value="${fmtIn(num(c.mayMargen,10))}"></div></div>
    <p class="muted small" style="margin:8px 0 0">También puedes poner un precio mayorista fijo en cada producto. Para repetir el pedido de siempre: Clientes → el cliente → 🔁.</p>`
    : `<h2>🏬 Modo Mayorista <span class="badge b-dormido">🔒</span></h2><p class="muted small" style="margin:0">${MODULOS.mayorista.desc}</p><div class="btns"><button class="btn ghost" data-lock="mayorista">Ver qué suma</button></div>`;
  $('#unlockList').innerHTML = Object.entries(MODULOS).map(([k,m]) => `<div style="font-size:15px;font-weight:600;padding:3px 0">${has(k)?'✅':'🔒'} ${m.e} ${m.nombre}</div>`).join('');
  $('#lastBackup').textContent = c.lastBackup ? `Último respaldo: ${fmtDateLong(c.lastBackup)}.` : 'Todavía no descargaste ningún respaldo.';
  updateCur(); renderInstall();
}
function bindAjustes(){
  $('#a-rubro').addEventListener('click', () => openRubros());
  const sc = $('#s-ajustes');
  const map = {'a-negocio':'negocio','a-lada':'lada','a-simbolo':'moneda','a-saludo':'saludo','a-cierre':'cierre','a-dorm':'dorm','a-cobro':'cobro','a-proDatos':'proDatos','a-proPago':'proPago'};
  const nums = {'a-validez':'validez','a-anticipo':'anticipo','a-mult':'mult','a-demasia':'demasia','a-hora':'hora','a-mayPct':'mayPct','a-mayMargen':'mayMargen'};
  sc.addEventListener('input', e => {
    const id = e.target.id;
    if(map[id]){ S.cfg[map[id]] = e.target.value; save(); if(id==='a-negocio') $('#brand').textContent = S.cfg.negocio || 'TeLoCotizo'; if(id==='a-simbolo') updateCur(); }
    if(nums[id]){ const v = num(e.target.value, NaN); if(isFinite(v) && v >= 0) { S.cfg[nums[id]] = v; save(); } }
    const sg = {'a-seg1':0,'a-seg2':1,'a-seg3':2}[id]; if(sg != null){ S.cfg.segs[sg] = e.target.value; save(); }
  });
  sc.addEventListener('change', async e => {
    const id = e.target.id;
    if(id === 'a-pais'){ applyPais(e.target.value); save(); renderAjustes(); toast('País guardado ✔'); }
    if(id === 'a-moneda'){ if(e.target.value === 'otra') S.cfg.monedaCode = 'otra'; else setMoneda(e.target.value); save(); renderAjustes(); toast(`Moneda: ${S.cfg.moneda} ✔`); }
    if(id === 'a-formato'){ S.cfg.formato = e.target.value; save(); }
    if(id === 'a-antOn'){ S.cfg.antOn = e.target.checked; save(); }
    if(id === 'logoFile' && e.target.files[0]){ try { S.cfg.logo = await resizeImage(e.target.files[0], 360, 'image/png'); save(); renderAjustes(); toast('Logo guardado ✔'); } catch(err){ toast('No pude leer esa imagen'); } }
  });
  sc.addEventListener('click', e => {
    const id = e.target.id;
    if(id === 'logoBtn') $('#logoFile').click();
    if(id === 'logoDel'){ S.cfg.logo = ''; save(); renderAjustes(); }
    if(id === 'proPrev'){ const demo = {num:S.cfg.nextNum, fecha:new Date().toISOString(), cliente:'Ana López', lineas:[{nombre:'Producto de ejemplo', cant:3, precio:120},{nombre:'Otro producto con un nombre más largo para ver cómo queda', cant:1, precio:450}], subtotal:810, desc:0, descPct:0, total:810, anticipo:405, pct:50, entrega:'', nota:''}; previewImage(demo); }
    if(id === 'a-codeOk'){ if(tryCode($('#a-code').value)) $('#a-code').value = ''; }
    if(id === 'exportData') exportData();
    if(id === 'importData') $('#importFile').click();
  });
  $('#importFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if(!f) return;
    try {
      const d = JSON.parse(await f.text());
      if(!d.cfg || !Array.isArray(d.productos)) throw 0;
      if(!confirm('Esto reemplaza todo lo que hay en este celular por lo del respaldo. ¿Seguir?')) return;
      const keep = {access:S.cfg.access, unlocks:Object.assign({}, d.cfg.unlocks||{}, S.cfg.unlocks)};
      d.cfg = Object.assign(d.cfg, keep, {access: keep.access || d.cfg.access, setup:true});
      const fotos = d.fotos; delete d.fotos;
      localStorage.setItem(KEY, JSON.stringify(d)); load();
      try { await fotosDeRespaldo(fotos); } catch(err){ console.warn('fotos grandes sin cargar', err); }
      renderAll(); renderAjustes(); toast('Respaldo cargado ✔');
    } catch(err){ toast('Ese archivo no es un respaldo de TeLoCotizo'); }
    e.target.value = '';
  });
}
function tryCode(v){
  const h = codeHash(v);
  const k = Object.keys(CODES).find(x => CODES[x] === h);
  if(!k || k === 'acceso'){ toast(k === 'acceso' ? 'Ese es el código de entrada: ya está activo.' : 'Ese código no es válido. Cópialo del PDF de tu compra.'); return false; }
  S.cfg.unlocks[k] = true; save(true); renderAll(); if($('#s-ajustes').classList.contains('on')) renderAjustes();
  toast(`✅ ${MODULOS[k].nombre} activado`);
  return true;
}
async function exportData(){
  const prevBackup = S.cfg.lastBackup;
  S.cfg.lastBackup = new Date().toISOString();
  const blob = new Blob([JSON.stringify(Object.assign({}, S, {fotos: await fotosParaRespaldo()}))], {type:'application/json'});
  const name = 'telocotizo-respaldo-' + dkey() + '.json';
  const file = new File([blob], name, {type:'application/json'});
  if(navigator.canShare && /android|iphone|ipad/i.test(navigator.userAgent) && navigator.canShare({files:[file]})){
    try { await navigator.share({files:[file], title:'Respaldo de TeLoCotizo'}); save(true); toast('Respaldo listo ✔ Guárdalo en tu WhatsApp o correo.'); renderAll(); return; } catch(e){ if(e && e.name === 'AbortError'){ S.cfg.lastBackup = prevBackup; toast('No se guardó el respaldo.'); return; } }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  save(true); toast('Respaldo descargado ✔'); renderAll();
}

/* ================= INSTALAR ================= */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; renderInstall(); });
window.addEventListener('appinstalled', () => { installEvt = null; renderInstall(); toast('¡Listo! Ya la tienes en tu celular ✔'); });
function isStandalone(){ return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
function renderInstall(){
  const el = $('#installBody'); if(!el) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if(isStandalone()){ el.innerHTML = '<p class="muted" style="margin:0">✔ Ya la tienes instalada. Ábrela desde el ícono de tu pantalla de inicio.</p>'; return; }
  if(installEvt){
    el.innerHTML = `<div class="row" style="align-items:center"><p class="muted small" style="margin:0">Déjala como un ícono más en tu celular. Funciona también sin internet.</p><button class="btn dark sm" id="doInstall" style="flex:none">Instalar</button></div>`;
    $('#doInstall').onclick = async () => { installEvt.prompt(); try { await installEvt.userChoice; } catch(e){} installEvt = null; renderInstall(); };
    return;
  }
  el.innerHTML = ios
    ? `<p class="muted small" style="margin:0">En iPhone: ábrela en <b>Safari</b>, toca <b>Compartir</b> (el cuadrado con la flecha ↑) y elige <b>“Agregar a inicio”</b>.</p>`
    : `<p class="muted small" style="margin:0">En Android: en Chrome, toca el menú <b>⋮</b> (arriba a la derecha) y elige <b>“Instalar app”</b> o <b>“Agregar a la pantalla de inicio”</b>.</p>`;
}

/* ================= ENTRADA Y BIENVENIDA ================= */
function showGate(){
  $('#gate').classList.add('on');
  const ok = () => {
    if(codeHash($('#gateCode').value) === CODES.acceso){ S.cfg.access = true; save(true); $('#gate').classList.remove('on'); if(!S.cfg.setup) setTimeout(openWelcome, 200); }
    else toast('Ese código no es válido. Revísalo en el PDF «Empieza aquí».');
  };
  $('#gateOk').onclick = ok; $('#gateCode').onkeydown = e => { if(e.key === 'Enter') ok(); };
}
function openWelcome(){
  let rub = null;
  const draw = () => sheet(`<div class="grab"></div><h2>👋 ¡Hola! Vamos a dejarla lista</h2>
    <p class="muted" style="margin:0 0 4px">Tres datos y empiezas. Todo se puede cambiar después en ⚙️.</p>
    <label class="f" for="w-pais">1. ¿En qué país vendes?</label>
    <select class="in" id="w-pais"><option value="">Elegir…</option>${PAISES.map(([id,n]) => `<option value="${id}"${S.cfg.pais===id?' selected':''}>${n}</option>`).join('')}</select>
    <label class="f" for="w-mon">Tu moneda</label>
    <select class="in" id="w-mon">${monedaOptions(S.cfg.monedaCode || 'MXN')}</select>
    <div id="w-simW" style="display:${S.cfg.monedaCode==='otra'?'':'none'}"><label class="f" for="w-sim">Símbolo</label><input class="in" id="w-sim" maxlength="5" value="${esc(S.cfg.moneda)}"></div>
    <label class="f" for="w-neg">2. ¿Cómo se llama tu negocio?</label>
    <input class="in" id="w-neg" value="${esc(S.cfg.negocio)}" placeholder="Ej.: Papelería Lupita" autocomplete="off">
    <label class="f">Elige el color de tu app</label>${coloresHtml()}
    <label class="f">3. ¿Qué vendes? <span class="muted small">(te cargo productos de ejemplo)</span></label>
    <div class="grid2" id="w-rub">${RUBROS.map(x => `<button class="chip${rub===x.id?' on':''}" data-rb="${x.id}" style="min-height:52px;white-space:normal;border-radius:16px">${x.emoji} ${x.nombre}</button>`).join('')}<button class="chip${rub==='no'?' on':''}" data-rb="no" style="min-height:52px;white-space:normal;border-radius:16px">✍️ Prefiero cargar los míos</button></div>
    <div class="btns"><button class="btn" id="w-ok">Empezar</button></div>`, {locked:true});
  draw();
  $('#sheet').onchange = e => {
    if(e.target.id === 'w-pais'){ applyPais(e.target.value); S.cfg.negocio = $('#w-neg').value; draw(); }
    if(e.target.id === 'w-mon'){ if(e.target.value === 'otra'){ S.cfg.monedaCode = 'otra'; } else setMoneda(e.target.value); S.cfg.negocio = $('#w-neg').value; draw(); }
  };
  $('#sheet').oninput = e => { if(e.target.id === 'w-sim') S.cfg.moneda = e.target.value; };
  $('#sheet').onclick = e => {
    const b = e.target.closest('[data-rb]'); if(b){ rub = b.dataset.rb; S.cfg.negocio = $('#w-neg').value; draw(); return; }
    if(e.target.id === 'w-ok'){
      if(!S.cfg.pais){ toast('Elige tu país'); return; }
      if(!S.cfg.monedaCode){ setMoneda($('#w-mon').value); }
      S.cfg.negocio = $('#w-neg').value.trim();
      S.cfg.setup = true;
      let n = 0; if(rub && rub !== 'no'){ S.cfg.rubro = rub; n = loadRubro(rub); }
      save(true); closeSheet(); renderAll();
      $('#brand').textContent = S.cfg.negocio || 'TeLoCotizo';
      if(n){ go('productos'); toast(`${n} productos cargados ✔ Ahora ponles tu precio.`); setTimeout(openQuickPrices, 500); }
      else { go('productos'); setTimeout(() => openProduct(null), 400); }
    }
  };
}

/* ================= NAVEGACIÓN ================= */
const TITLES = {
  hoy:['Hoy',''],
  cotizar:['Cotizar','Toca los productos y manda la cotización.'],
  historial:['Historial','Todas tus cotizaciones y ventas.'],
  clientes:['Clientes','Quién te pidió y quién te compró.'],
  productos:['Productos','Tu lista de precios.'],
  ajustes:['Ajustes','Tu negocio, tu mensaje y tus respaldos.']
};
let current = 'hoy';
function go(tab){
  current = tab;
  $$('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $$('section.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + tab));
  $('#screenTitle').textContent = TITLES[tab][0]; $('#screenSub').textContent = TITLES[tab][1];
  if(tab === 'hoy') renderHoy();
  if(tab === 'cotizar') renderCotizar();
  if(tab === 'historial') renderHistorial();
  if(tab === 'clientes') renderClientes();
  if(tab === 'productos'){ if(seg === 'stock' && has('stock')) setSeg('stock'); else setSeg('lista'); }
  if(tab === 'ajustes') renderAjustes();
  renderCartBar();
  window.scrollTo(0, 0);
}
$$('nav.tabs button').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
$('#openAjustes').addEventListener('click', () => go(current === 'ajustes' ? 'hoy' : 'ajustes'));
function renderAll(){
  aplicarColor();
  $('#brand').textContent = S.cfg.negocio || 'TeLoCotizo';
  if(current === 'hoy') renderHoy(); else { const d = todos().length, dot = $('#todoDot'); dot.style.display = d ? '' : 'none'; dot.textContent = d; if(typeof renderCobros === 'function') renderCobros(); }
  if(current === 'cotizar') renderCotizar();
  if(current === 'historial') renderHistorial();
  if(current === 'clientes') renderClientes();
  if(current === 'productos') renderProductos();
  renderCartBar();
}

/* ================= ARRANQUE ================= */
load(); aplicarColor();
bindHoy(); bindCotizar(); bindHistorial(); bindClientes(); bindProductos(); bindAjustes();
go('hoy');
if(!S.cfg.access) showGate();
else if(!S.cfg.setup) setTimeout(openWelcome, 300);
document.addEventListener('visibilitychange', () => { if(!document.hidden && current === 'hoy') renderHoy(); });

if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
