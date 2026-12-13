// TeLoCotizo · mejoras que se compran aparte: qué suma cada una y el aviso que aparece cada 2 días
'use strict';

/* ===== LINKS DE COMPRA (Impultienda) =====
   Mientras un link esté vacío, esa mejora no muestra el botón de compra ni aparece sola. */
const COMPRA = {
  pro:      {link:'', precio:'US$10'},
  stock:    {link:'', precio:'US$19'},
  mayorista:{link:'', precio:'US$14'},
  wa:       {link:'', precio:'US$7'},
  resp:     {link:'', precio:'US$8'}
};
const AVISO = {diasAlEmpezar:3, cotizaciones:3, cadaDias:2, demora:1200};

const SUMA = {
  stock:    {t:'Que no te pidan algo que ya se terminó', l:['Se descuenta solo cada vez que marcas una venta','Te avisa cuando queda poco de un producto','Te arma el pedido para tu proveedor, listo para WhatsApp']},
  pro:      {t:'Tu cotización, con tu logo', l:['Sale como imagen, lista para mandar por WhatsApp','Lleva tus datos, tus formas de pago y hasta cuándo vale','Tu logo también aparece en el catálogo para tus Estados']},
  mayorista:{t:'Un precio para negocios, sin hacer cuentas', l:['El precio especial se aplica solo al elegir el cliente','Si cargaste tu costo, respeta tu margen mínimo','Repites el pedido de siempre en un toque']},
  wa:       {t:'Tu catálogo de WhatsApp, sin escribir de cero', l:['La descripción de cada producto tuyo, lista para copiar','Tu bienvenida, tus respuestas rápidas y tu portada','Te avisa si cambias un precio y falta cambiarlo en WhatsApp']},
  resp:     {t:'Qué contestar cuando te dicen «está caro»', l:['24 situaciones, con 3 formas de responder cada una','El mensaje sale con el nombre y el total de tu cliente','Ves qué te responden más y cuántas terminan en venta']}
};

/* Ejemplo armado con los productos de su propia tienda */
function masVendidos(){
  const m = {};
  S.cots.filter(o => o.estado === 'vendido').forEach(o => (o.lineas||[]).forEach(l => { if(l.pid && product(l.pid)) m[l.pid] = (m[l.pid]||0) + num(l.cant); }));
  return Object.entries(m).sort((a,b) => b[1] - a[1]).map(([id,n]) => ({p:product(id), n}));
}
function ejemploMejora(k){
  const fila = (a, b) => `<div class="mj-f"><span>${a}</span><b>${b}</b></div>`;
  const conPrecio = S.productos.filter(p => hasPrice(p) && num(p.precio) > 0);
  if(k === 'stock'){
    const v = masVendidos().slice(0, 3);
    if(!v.length) return '';
    return `<div class="mj-ej"><div class="mj-t">Lo que más vendiste</div>${v.map(x => fila(esc(x.p.nombre), fmtIn(x.n) + (x.n === 1 ? ' vendido' : ' vendidos'))).join('')}<p>¿Sabes cuántos te quedan de cada uno? Con esto lo ves siempre.</p></div>`;
  }
  if(k === 'mayorista'){
    const v = [...masVendidos().map(x => x.p).filter(p => conPrecio.includes(p)), ...conPrecio].filter((p,i,a) => a.indexOf(p) === i).filter(p => mayPrice(p) < num(p.precio)).slice(0, 3);
    if(!v.length) return '';
    return `<div class="mj-ej"><div class="mj-t">Ejemplo con tus precios, hasta 15 % menos</div>${v.map(p => fila(esc(p.nombre), `<s>${money(num(p.precio))}</s> ${money(mayPrice(p))}`)).join('')}<p>Tú eliges el porcentaje, o un precio fijo por producto.</p></div>`;
  }
  if(k === 'wa') return '';
  if(k === 'resp') return `<div class="mj-ej"><div class="mj-t">«Está caro»</div><div class="msgbox">${esc(respTexto(OBJECIONES[0].r[0][1], S.cots.find(c => c.estado === 'pendiente' || c.estado === 'respondio')))}</div></div>`;
  const o = S.cots[S.cots.length-1] && S.cots.slice().sort((a,b) => a.fecha < b.fecha ? 1 : -1)[0];
  const ls = o ? o.lineas.slice(0, 2).map(l => [l.nombre, money(num(l.precio) * num(l.cant))]) : conPrecio.slice(0, 2).map(p => [p.nombre, money(num(p.precio))]);
  if(!ls.length) return '';
  return `<div class="mj-cot"><div class="mj-h"><span class="mj-logo">Tu logo</span><div><b>${esc(S.cfg.negocio || 'Tu negocio')}</b><small>Cotización</small></div></div>${ls.map(([a,b]) => fila(esc(a), b)).join('')}${o ? `<div class="mj-f mj-tot"><span>Total</span><b>${money(num(o.total))}</b></div>` : ''}</div>`;
}

function openLockInfo(k, solo){
  const m = MODULOS[k], s = SUMA[k], c = COMPRA[k];
  sheet(`<div class="grab"></div>
    <div class="mj-n">${m.e} ${m.nombre}</div><h2 class="mj-h2">${s.t}</h2>
    ${ejemploMejora(k)}
    <ul class="mj-l">${s.l.map(x => `<li>${x}</li>`).join('')}</ul>
    <div class="btns">${c.link ? `<a class="btn dark" id="lkBuy" href="${esc(c.link)}" target="_blank" rel="noopener">Sumarlo por ${c.precio}</a><p class="muted small" style="margin:0;text-align:center">Un solo pago, sin mensualidad. Te llega un código y lo activas aquí.</p>` : ''}
    <button class="btn ghost" id="lkClose">${solo ? 'Ahora no' : 'Cerrar'}</button></div>
    <details class="box"${c.link ? '' : ' open'}><summary>Ya lo compré, tengo mi código</summary>
      <div class="row" style="margin-bottom:12px"><input class="in" id="lkCode" placeholder="Tu código" aria-label="Tu código" style="text-transform:uppercase"><button class="btn dark sm" id="lkOk" style="flex:none">Activar</button></div></details>
    ${solo ? `<button class="mj-no" id="lkNo">No volver a mostrarme este aviso</button>` : ''}`);
  $('#lkOk').onclick = () => { if(tryCode($('#lkCode').value)) closeSheet(); };
  $('#lkClose').onclick = closeSheet;
  if($('#lkNo')) $('#lkNo').onclick = () => { S.cfg.aviso.no[k] = true; save(true); closeSheet(); toast('Listo. Lo encuentras en Hoy cuando quieras.'); };
}

/* Cuál toca hoy: solo lo que no compró, con link cargado, y la que menos veces vio */
function avisoEstado(){
  const a = S.cfg.aviso && typeof S.cfg.aviso === 'object' ? S.cfg.aviso : (S.cfg.aviso = {});
  if(!a.desde) a.desde = S.cots.reduce((m,o) => o.fecha && o.fecha < m ? o.fecha : m, new Date().toISOString());
  a.veces = a.veces || {}; a.no = a.no || {};
  return a;
}
function avisoToca(){
  if(!S.cfg.access || !S.cfg.setup) return null;
  const a = avisoEstado();
  if(daysAgo(a.desde) < AVISO.diasAlEmpezar || S.cots.length < AVISO.cotizaciones) return null;
  if(a.ultimo && daysAgo(a.ultimo) < AVISO.cadaDias) return null;
  return Object.keys(SUMA).filter(k => COMPRA[k].link && !has(k) && !a.no[k]).sort((x,y) => (a.veces[x]||0) - (a.veces[y]||0))[0] || null;
}
let avisoT;
function avisoProgramar(){
  clearTimeout(avisoT);
  avisoT = setTimeout(() => {
    // nunca encima de otra ventana, ni con una cotización a medio armar
    if(document.hidden || current !== 'hoy' || $('#sheetBg').classList.contains('on') || $('#gate').classList.contains('on') || S.carrito.lineas.length) return;
    const k = avisoToca(); if(!k) return;
    const a = avisoEstado(); a.ultimo = new Date().toISOString(); a.veces[k] = (a.veces[k]||0) + 1; save(true);
    openLockInfo(k, true);
  }, AVISO.demora);
}
avisoEstado(); save();
avisoProgramar();
document.addEventListener('visibilitychange', () => { if(!document.hidden) avisoProgramar(); });
