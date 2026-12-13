// TeLoCotizo · los dos extras: "WhatsApp Business listo" (wa) y "Respuestas a objeciones" (resp)
'use strict';

/* ================= TEXTOS CON HUECOS =================
   "[marca]" es un hueco para escribir; "[mate o brillante]" trae opciones para tocar. */
const HUECO = /\[([^\]]+)\]/g;
function huecos(t){ const o = []; String(t).replace(HUECO, (m, k) => { o.push(k); return m; }); return o; }
function opcionesDe(k){ return /,| o | u /.test(k) ? k.split(/,| o | u /).map(x => x.trim()).filter(Boolean) : []; }
function juntar(a){ return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }
function valorHueco(k, v){
  v = String(v || '').trim().replace(/[.\s]+$/, '');
  return v && /^(precio|monto|total)$/i.test(k) && /^[\d.,\s]+$/.test(v) ? money(num(v)) : v;
}
const mayus = s => s.replace(/^([¡¿"«]*)(\p{Ll})/u, (m, a, b) => a + b.toUpperCase());
// soltar = true: la oración que quedó con un hueco vacío no se publica
function llenarHuecos(t, vals, soltar){
  let i = 0;
  const partes = soltar ? (String(t).match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || []) : [String(t)];
  return partes.map(s => {
    let falta = false;
    const r = s.replace(HUECO, (m, k) => { const v = valorHueco(k, vals[i++]); if(!v){ falta = true; return m; } return v; });
    return soltar ? (falta ? '' : mayus(r)) : r;
  }).join('').trim();
}
function huecosHtml(t, vals){
  const ks = huecos(t), rep = {};
  return ks.map((k, i) => {
    rep[k] = (rep[k] || 0) + 1;
    const ops = opcionesDe(k), n = ks.filter(x => x === k).length, v = vals[i] || '', on = v.split(/, | y /);
    const lbl = ops.length ? 'Elige o escribe' : mayus(k) + (n > 1 ? ` (${rep[k]})` : '');
    return `<div class="xt-h"><label for="hu${i}">${esc(lbl)}</label>
      ${ops.length ? `<div class="chips wrap">${ops.map(x => `<button class="chip${on.includes(x) ? ' on' : ''}" data-hop="${i}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
      <input class="in" id="hu${i}" data-hu="${i}" value="${esc(v)}" autocomplete="off"${/^(precio|monto|total|cantidad)$/i.test(k) ? ' inputmode="decimal"' : ''}></div>`;
  }).join('');
}
function tocarOpcion(b, vals){ // suma o quita una opción y devuelve el hueco que cambió
  const i = +b.dataset.hop, x = b.dataset.v, ops = $$(`#sheet [data-hop="${i}"]`).map(y => y.dataset.v);
  let on = String(vals[i] || '').split(/, | y /).filter(y => ops.includes(y));
  on = on.includes(x) ? on.filter(y => y !== x) : ops.filter(y => on.includes(y) || y === x);
  vals[i] = juntar(on);
  $$(`#sheet [data-hop="${i}"]`).forEach(y => y.classList.toggle('on', on.includes(y.dataset.v)));
  const inp = $('#hu' + i); if(inp) inp.value = vals[i];
  return i;
}
async function mandarImagenes(cvs, ok){ // [[canvas, nombre]]
  const files = [];
  for(const [cv, n] of cvs){ const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)); files.push(new File([b], n + '.jpg', {type:'image/jpeg'})); }
  if(navigator.canShare && navigator.canShare({files})){
    try { await navigator.share({files}); return true; } catch(e){ if(e && e.name === 'AbortError') return false; }
  }
  files.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, i * 400));
  toast(ok); return true;
}
function altos(){ $$('#sheet .xt-ta').forEach(a => { a.style.height = 'auto'; a.style.height = a.scrollHeight + 4 + 'px'; }); } // que el texto se lea entero
const archivo = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'imagen';

/* ================= EXTRA 1 · WHATSAPP BUSINESS LISTO ================= */
function waCfg(){
  const w = S.cfg.waneg && typeof S.cfg.waneg === 'object' ? S.cfg.waneg : (S.cfg.waneg = {});
  w.datos = w.datos || {}; w.prod = w.prod || {}; w.ok = w.ok || {}; w.mio = w.mio || {}; w.tema = w.tema || 'crema'; w.tab = w.tab || 'prod';
  return w;
}
function waProds(){ const c = S.productos.filter(hasPrice); return c.length ? c : S.productos; }
// '' falta · 'ok' cargado · 'cambio' lo cargaste y después cambiaste nombre o precio
function waEstado(p){ const d = waCfg().prod[p.id]; return !d || !d.ok ? '' : d.ok.precio === num(p.precio) && d.ok.nombre === p.nombre ? 'ok' : 'cambio'; }
let descIdx;
function waPlantilla(p){
  if(!descIdx){ descIdx = {}; RUBROS.forEach(r => r.productos.forEach(([n], i) => { const k = norm(n); (descIdx[k] = descIdx[k] || {})[r.id] = (DESCS[r.id] || [])[i]; })); }
  const m = descIdx[norm(p.nombre)];
  return m ? m[S.cfg.rubro] || Object.values(m)[0] : `${String(p.nombre).replace(/[[\].]/g, '')}. Marca: [marca]. Medida o tamaño: [medida]. Disponible en [colores]. Escríbenos y te confirmamos si lo tenemos hoy.`;
}
function waDesc(p){ const d = waCfg().prod[p.id] || {}; if(d.mia != null) return d.mia;
  const t = waPlantilla(p), v = d.h || [], n = huecos(t.split(/[.!?]/)[0]).length; // si la primera oración todavía no está, empieza con el nombre
  let falta = false; for(let i = 0; i < n; i++) if(!String(v[i] || '').trim()) falta = true;
  return ((falta ? p.nombre + '. ' : '') + llenarHuecos(t, v, true)).trim(); }
function waTexto([id,,,, partes]){ // texto listo y qué dato le falta
  const w = waCfg(), v = Object.assign({}, w.datos, {tienda:S.cfg.negocio || '', anticipo:num(S.cfg.anticipo) ? fmtIn(num(S.cfg.anticipo)) : ''});
  if(w.mio[id] != null) return {t:w.mio[id], falta:[]};
  const ps = partes || [...(WA_PERFIL[S.cfg.rubro] || WA_PERFIL.otro), 'Atendemos {horario}.', 'Estamos en {direccion}.'];
  const falta = new Set(), atajo = WA_TEXTOS.find(t => t[0] === id)[3];
  const listas = ps.filter(s => { let si = true; s.replace(/\{(\w+)\}/g, (m, k) => { if(!String(v[k] || '').trim()){ falta.add(k); si = false; } return m; }); return si; });
  if(atajo && falta.size && listas[0] !== ps[0]) return {t:'', falta:[...falta]}; // una respuesta rápida sin su dato principal no sirve
  return {t:listas.map(s => s.replace(/\{(\w+)\}/g, (m, k) => String(v[k]).trim().replace(/\.+$/, '')) + (/\{enlace\}$/.test(s) ? '\n' : ' ')).join('').trim(), falta:[...falta]};
}
const WA_IMGS = [['portada','Foto de portada','Herramientas › Perfil › toca la portada'],['perfil','Foto de perfil','Herramientas › Perfil › toca tu foto']];
function waCats(){ const m = {}; waProds().forEach(p => { const c = (p.cat || '').trim(); if(c) (m[c] = m[c] || []).push(p); }); return Object.entries(m).sort((a,b) => b[1].length - a[1].length); }
function waAvance(){
  const w = waCfg(), ps = waProds(), cs = waCats();
  const hp = ps.filter(p => waEstado(p) === 'ok').length, ht = WA_TEXTOS.filter(t => w.ok['t-' + t[0]]).length;
  const hi = WA_IMGS.filter(i => w.ok['i-' + i[0]]).length, hc = cs.filter(([c]) => w.ok['c-' + c]).length;
  const tot = ps.length + WA_TEXTOS.length + WA_IMGS.length + cs.length, he = hp + ht + hi + hc;
  return {hp, np:ps.length, ht, hi, hc, nc:cs.length, he, tot, pct:tot ? Math.floor(he / tot * 100) : 0, cambio:ps.filter(p => waEstado(p) === 'cambio').length};
}
const xtCopiar = (id, t) => `<button class="btn ghost sm" data-cp="${id}" aria-label="Copiar ${esc(t)}">Copiar</button>`;
const xtHecho = (k, on) => `<button class="xt-ok${on ? ' on' : ''}" data-hecho="${esc(k)}" aria-pressed="${!!on}">${on ? '✓ Listo en WhatsApp' : 'Ya lo puse en WhatsApp'}</button>`;

let waFiltro = 'falta';
function openWaNegocio(pid){
  if(!has('wa')) return openLockInfo('wa');
  const w = waCfg(); if(pid) return waProducto(pid);
  const a = waAvance();
  const tabs = [['prod','Productos',`${a.hp}/${a.np}`],['text','Textos',`${a.ht}/${WA_TEXTOS.length}`],['img','Imágenes',`${a.hi}/${WA_IMGS.length}`],['col','Colecciones',`${a.hc}/${a.nc}`]];
  let cuerpo = '';
  if(w.tab === 'prod'){
    const ps = waProds(), l = ps.filter(p => waFiltro === 'todo' || (waFiltro === 'ok' ? waEstado(p) === 'ok' : waEstado(p) !== 'ok'));
    const sig = ps.find(p => waEstado(p) !== 'ok');
    cuerpo = !ps.length ? `<div class="empty"><div class="e">🏷️</div>Primero carga tus productos en la pestaña Productos.</div>` : `
      ${sig ? `<button class="btn wa" data-wp="${esc(sig.id)}" style="margin-top:14px">${a.hp ? 'Seguir con' : 'Empezar con'} ${esc(sig.nombre.length > 24 ? sig.nombre.slice(0, 23) + '…' : sig.nombre)} ›</button>` : `<div class="note blue" style="margin-top:14px">🎉 <span><b>Tu catálogo está completo.</b> Si cambias un precio en la app, te aviso aquí para que lo cambies en WhatsApp.</span></div>`}
      ${a.cambio ? `<div class="note" style="margin-top:10px">🔁 <span><b>${a.cambio} ${a.cambio === 1 ? 'producto cambió' : 'productos cambiaron'}</b> desde que ${a.cambio === 1 ? 'lo cargaste' : 'los cargaste'}. Actualízalo también en WhatsApp.</span></div>` : ''}
      <div class="chips" style="margin:14px 0 4px">${[['falta','Faltan'],['ok','Listos'],['todo','Todos']].map(([k,n]) => `<button class="chip${waFiltro === k ? ' on' : ''}" data-wf="${k}">${n}</button>`).join('')}</div>
      ${l.map(p => { const e = waEstado(p); return `<div class="item" data-wp="${esc(p.id)}">${thumbHtml(p)}<div class="grow"><div class="t1">${esc(p.nombre)}</div><div class="t2">${hasPrice(p) ? money(num(p.precio)) : 'Sin precio'}${p.foto ? '' : ' · sin foto'}${e === 'cambio' ? ` · <b style="color:var(--red)">antes ${money(w.prod[p.id].ok.precio)}</b>` : ''}</div></div><span class="badge ${e === 'ok' ? 'b-vendido' : e ? 'b-debe' : 'b-pendiente'}">${e === 'ok' ? '✓ Listo' : e ? 'Cambió' : 'Falta'}</span></div>`; }).join('') || `<div class="empty">Nada por aquí.</div>`}`;
  }
  if(w.tab === 'text'){
    const faltan = WA_DATOS.filter(([k]) => !String(w.datos[k] || '').trim());
    const bloque = t => { const r = waTexto(t), k = 't-' + t[0], f = r.falta.map(x => x === 'tienda' ? 'nombre de tu negocio' : x === 'anticipo' ? 'anticipo' : (WA_DATOS.find(d => d[0] === x) || [0, x])[1].toLowerCase());
      return `<div class="xt-c" data-wt="${t[0]}"><div class="xt-t"><b>${t[1]}</b>${t[3] ? `<span class="xt-a">/${t[3]}</span>` : ''}</div><div class="muted small">${t[3] ? 'Va en Herramientas › Respuestas rápidas' : 'Va en ' + t[2]}</div>
        ${r.t ? `<textarea class="in xt-ta" data-wm="${t[0]}" aria-label="${t[1]}">${esc(r.t)}</textarea>` : ''}
        ${f.length ? `<div class="small" style="margin-top:6px;color:var(--accText)">${r.t ? 'Queda más completo con' : 'Para armarlo falta'}: ${f.join(', ')}.</div>` : ''}
        ${r.t ? `<div class="xt-b">${xtCopiar('t:' + t[0], t[1])}${t[3] ? `<button class="btn ghost sm" data-cp="a:${t[0]}">Copiar atajo</button>` : ''}${w.mio[t[0]] != null ? `<button class="btn ghost sm" data-orig="${t[0]}">Volver al sugerido</button>` : ''}</div>${xtHecho(k, w.ok[k])}` : ''}</div>`; };
    cuerpo = `<details class="box" id="waDatos"${faltan.length > 2 ? ' open' : ''} style="margin-top:14px"><summary>Tus datos ${faltan.length ? `(faltan ${faltan.length})` : '✓'}</summary>
        <p class="muted small" style="margin:0">Los escribes una vez y completan todos los textos de abajo.</p>
        ${WA_DATOS.map(([k,n,ph]) => `<label class="f" for="wd-${k}">${n}</label><input class="in" id="wd-${k}" data-wd="${k}" value="${esc(w.datos[k] || '')}" placeholder="${esc(ph)}" autocomplete="off">`).join('')}
        <div class="btns" style="margin-bottom:14px"><button class="btn dark" id="waArmar">Armar mis textos</button></div></details>
      <h3 class="xt-g">Para tu perfil</h3>${WA_TEXTOS.filter(t => !t[3]).map(bloque).join('')}
      <h3 class="xt-g">Respuestas rápidas</h3><p class="muted small" style="margin:0 0 8px">En un chat escribes <b>/</b> y eliges la que necesitas. El texto va en Mensaje y la palabra corta en Acceso directo.</p>${WA_TEXTOS.filter(t => t[3]).map(bloque).join('')}`;
  }
  if(w.tab === 'img'){
    const conFoto = waProds().filter(p => p.foto);
    cuerpo = `<label class="f">Colores</label><div class="chips wrap">${Object.entries(CAT_TEMAS).map(([k,v]) => `<button class="chip${w.tema === k ? ' on' : ''}" data-wtema="${k}"><span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${v.acc};vertical-align:-2px;margin-right:6px;border:2px solid ${v.head ? v.bg : v.deco}"></span>${v.n}</button>`).join('')}</div>
      <label class="f" for="waFrase">Frase de la portada</label><input class="in" id="waFrase" maxlength="60" value="${esc(waFrase())}" autocomplete="off">
      ${WA_IMGS.map(([k,n,d]) => `<div class="xt-c"><div class="xt-t"><b>${n}</b></div><div class="muted small">Va en ${d}</div><div class="xt-im ${k}" id="waI-${k}"></div><div class="xt-b"><button class="btn wa sm" data-wimg="${k}">Compartir o descargar</button></div>${xtHecho('i-' + k, w.ok['i-' + k])}</div>`).join('')}
      <div class="xt-c"><div class="xt-t"><b>Fotos de tus productos, cuadradas</b></div><p class="muted small" style="margin:4px 0 0">${conFoto.length ? `Tienes ${conFoto.length} ${conFoto.length === 1 ? 'producto' : 'productos'} con foto. Salen todas del mismo tamaño y con el fondo que elegiste.` : 'Cuando tus productos tengan foto, aquí las sacas todas del mismo tamaño.'}</p>${conFoto.length ? `<div class="xt-b"><button class="btn wa sm" id="waFotos">Compartir o descargar ${conFoto.length > 10 ? 'de 10 en 10' : 'todas'}</button></div>` : ''}</div>`;
  }
  if(w.tab === 'col'){
    const cs = waCats();
    cuerpo = `<p class="muted" style="margin:14px 0 8px">Las colecciones ordenan tu catálogo por grupos. Salen de las categorías de tus productos. Se crean en Herramientas › Catálogo › ⋮ › Colecciones, cuando ya subiste los productos.</p>
      ${cs.map(([c, ps], i) => `<div class="xt-c"><div class="xt-t"><b>${esc(c)}</b><span class="muted small">${ps.length} ${ps.length === 1 ? 'producto' : 'productos'}</span></div><div class="small" style="margin-top:4px;color:var(--slate2)">${ps.map(p => esc(p.nombre)).join(' · ')}</div><div class="xt-b">${xtCopiar('c:' + i, c)}</div>${xtHecho('c-' + c, w.ok['c-' + c])}</div>`).join('') || `<div class="empty">Ponles categoría a tus productos y aquí te armo los grupos.</div>`}`;
  }
  sheet(`<div class="grab"></div><h2>💚 Tu WhatsApp Business</h2>
    <div class="xt-p"><div><b>${a.pct} % listo</b><span class="muted small">${a.he} de ${a.tot} pasos</span></div><div class="xt-bar"><i style="width:${a.pct}%"></i></div></div>
    <div class="xt-tabs" role="tablist">${tabs.map(([k,n,c]) => `<button role="tab" aria-selected="${w.tab === k}" class="${w.tab === k ? 'on' : ''}" data-wtab="${k}">${n}<small>${c}</small></button>`).join('')}</div>
    ${cuerpo}<div class="btns"><button class="btn dark" id="waFin">Cerrar</button></div>`, {onClose:() => renderAll()});
  altos(); if(w.tab === 'img') waPintar();
  const el = $('#sheet'), redraw = () => { const y = el.scrollTop; save(); openWaNegocio(); el.scrollTop = y; };
  let t;
  el.oninput = e => {
    const x = e.target;
    if(x.dataset.wd){ w.datos[x.dataset.wd] = x.value; save(); }
    if(x.dataset.wm){ w.mio[x.dataset.wm] = x.value; altos(); save(); }
    if(x.id === 'waFrase'){ w.frase = x.value; save(); clearTimeout(t); t = setTimeout(waPintar, 300); }
  };
  el.onclick = async e => {
    const it = e.target.closest('[data-wp]'); if(it) return waProducto(it.dataset.wp);
    const b = e.target.closest('button'); if(!b) return; const d = b.dataset;
    if(b.id === 'waFin') return closeSheet();
    if(d.wtab){ w.tab = d.wtab; save(); return openWaNegocio(); }
    if(d.wf){ waFiltro = d.wf; return redraw(); }
    if(d.wtema){ w.tema = d.wtema; return redraw(); }
    if(d.hecho){ if(w.ok[d.hecho]) delete w.ok[d.hecho]; else w.ok[d.hecho] = 1; return redraw(); }
    if(b.id === 'waArmar'){ save(); openWaNegocio(); const bx = $('#waDatos'); bx.open = false; toast('Textos armados con tus datos ✔'); return; }
    if(d.orig){ delete w.mio[d.orig]; return redraw(); }
    if(d.cp){
      const [k, id] = [d.cp[0], d.cp.slice(2)], tx = WA_TEXTOS.find(x => x[0] === id);
      if(k === 't') return copy(waTexto(tx).t, `${tx[1]}: copiado ✔`);
      if(k === 'a') return copy(tx[3], `Atajo «${tx[3]}» copiado ✔`);
      if(k === 'c') return copy(waCats()[+id][0], 'Nombre copiado ✔');
    }
    if(d.wimg){ b.disabled = true; try { await mandarImagenes([[await waImagen(d.wimg), d.wimg + '-' + archivo(S.cfg.negocio || 'tienda')]], 'Imagen descargada ✔'); } finally { b.disabled = false; } }
    if(b.id === 'waFotos'){
      const ps = waProds().filter(p => p.foto), de = ps.length > 10 ? (w.lote || 0) % ps.length : 0, lote = ps.slice(de, de + 10);
      b.disabled = true; toast('Preparando las fotos…');
      try { const cv = []; for(const p of lote) cv.push([await waFoto(p), archivo(p.nombre)]);
        if(await mandarImagenes(cv, `${cv.length} ${cv.length === 1 ? 'foto descargada' : 'fotos descargadas'} ✔`)){ w.lote = de + 10 >= ps.length ? 0 : de + 10; save(); b.textContent = w.lote ? `Siguientes ${Math.min(10, ps.length - w.lote)}` : 'Compartir o descargar otra vez'; }
      } finally { b.disabled = false; }
    }
  };
}

// Si fue a editar el producto desde aquí, vuelve a la misma ficha
let volverA = '';
function trasProducto(id){ if(volverA === id) setTimeout(() => waProducto(id), 0); volverA = ''; }
$('#sheetBg').addEventListener('click', e => { if(e.target.id === 'sheetBg') volverA = ''; });

/* Un producto: cada campo en el orden en que WhatsApp lo pide */
function waProducto(id){
  const p = product(id); if(!p) return openWaNegocio();
  const w = waCfg(), d = w.prod[id] || (w.prod[id] = {}); d.h = d.h || [];
  const pl = waPlantilla(p), e = waEstado(p), fila = (k, n, v) => `<div class="xt-f"><div><span>${n}</span><b>${esc(v)}</b></div>${xtCopiar(k, n)}</div>`;
  const precio = hasPrice(p) ? fmtIn(num(p.precio)) : '';
  sheet(`<div class="grab"></div><button class="xt-v" id="wpV">‹ Todos los productos</button>
    <div class="photo-pick" style="margin:6px 0 4px">${thumbHtml(p)}<div style="flex:1;min-width:0"><h2 style="margin:0">${esc(p.nombre)}</h2><div class="muted small">En WhatsApp: Herramientas › Catálogo › Añadir un artículo nuevo</div></div></div>
    ${e === 'cambio' ? `<div class="note" style="margin-top:10px">🔁 <span>Lo cargaste como <b>${esc(d.ok.nombre)}</b> a <b>${money(d.ok.precio)}</b>. Cámbialo también en WhatsApp.</span></div>` : ''}
    <div class="xt-f"><div><span>1 · Foto</span><b>${p.foto ? 'Cuadrada y con fondo parejo' : 'Todavía no tiene foto'}</b></div><button class="btn ghost sm" id="wpFoto">${p.foto ? 'Guardar foto' : 'Poner foto'}</button></div>
    ${fila('n', '2 · Nombre', p.nombre)}
    ${precio ? fila('p', '3 · Precio', precio) : `<div class="xt-f"><div><span>3 · Precio</span><b>Sin precio</b></div><button class="btn ghost sm" id="wpEd">Poner precio</button></div>`}
    <div class="xt-d"><span>4 · Descripción</span>
      ${d.mia == null && huecos(pl).length ? `<p class="muted small" style="margin:2px 0 0">Toca o escribe lo que corresponda. Lo que dejes vacío no aparece.</p>${huecosHtml(pl, d.h)}` : ''}
      <textarea class="in xt-ta" id="wpTxt" aria-label="Descripción">${esc(waDesc(p))}</textarea>
      <div class="xt-b">${xtCopiar('d', 'descripción')}${d.mia != null ? `<button class="btn ghost sm" id="wpOrig">Volver al sugerido</button>` : ''}</div></div>
    ${p.codigo ? fila('c', '5 · Código', p.codigo) : ''}
    <div class="btns"><button class="btn wa" id="wpOk">${e === 'ok' ? '✓ Cargado · ir al siguiente' : 'Ya lo cargué · siguiente ›'}</button>${e ? `<button class="btn ghost" id="wpNo">Marcar como pendiente</button>` : ''}</div>`, {onClose:() => renderAll()});
  const el = $('#sheet'), ver = () => { if(d.mia == null) $('#wpTxt').value = waDesc(p); altos(); save(); };
  altos();
  el.oninput = ev => {
    if(ev.target.dataset.hu){ d.h[+ev.target.dataset.hu] = ev.target.value; ver(); }
    if(ev.target.id === 'wpTxt'){ d.mia = ev.target.value; altos(); save(); }
  };
  el.onclick = async ev => {
    const b = ev.target.closest('button'); if(!b) return;
    if(b.dataset.hop){ tocarOpcion(b, d.h); return ver(); }
    if(b.dataset.cp){ const k = b.dataset.cp; const v = {n:p.nombre, p:precio, d:waDesc(p), c:String(p.codigo || '')}[k]; if(!v) return toast('Completa algo en la descripción'); b.classList.add('hecho'); b.textContent = '✓ Copiado'; return copy(v, {n:'Nombre copiado ✔', p:'Precio copiado ✔', d:'Descripción copiada ✔', c:'Código copiado ✔'}[k]); }
    if(b.id === 'wpV') return openWaNegocio();
    if(b.id === 'wpOrig'){ delete d.mia; save(); return waProducto(id); }
    if(b.id === 'wpEd' || (b.id === 'wpFoto' && !p.foto)){ closeSheet(); volverA = id; openProduct(id); return; }
    if(b.id === 'wpFoto'){ b.disabled = true; try { await mandarImagenes([[await waFoto(p), archivo(p.nombre)]], 'Foto descargada ✔'); } finally { b.disabled = false; } return; }
    if(b.id === 'wpNo'){ delete d.ok; save(); return openWaNegocio(); }
    if(b.id === 'wpOk'){
      d.ok = {precio:num(p.precio), nombre:p.nombre}; save();
      const ps = waProds(), i = ps.indexOf(p), sig = [...ps.slice(i + 1), ...ps.slice(0, i)].find(x => waEstado(x) !== 'ok'), a = waAvance();
      toast(`${a.hp} de ${a.np} cargados ✔`);
      return sig ? waProducto(sig.id) : openWaNegocio();
    }
  };
}

/* Imágenes */
function waFrase(){ const w = waCfg(); return w.frase != null ? w.frase : 'Pregunta por aquí y te cotizo al momento'; }
async function waFoto(p){ // cuadrada; si la foto no es cuadrada, entra completa sobre un fondo del color elegido
  const T = CAT_TEMAS[waCfg().tema] || CAT_TEMAS.crema, c = document.createElement('canvas'); c.width = c.height = 1080; const x = c.getContext('2d');
  x.fillStyle = T.soft; x.fillRect(0, 0, 1080, 1080);
  const img = (await loadImg(await fotoGrande(p))) || (await loadImg(p.foto)); if(!img) return c;
  const prop = img.width / img.height;
  if(prop > .9 && prop < 1.12){ coverImg(x, img, 0, 0, 1080, 1080); return c; }
  const r = Math.min(960 / img.width, 960 / img.height), iw = img.width * r, ih = img.height * r;
  x.imageSmoothingQuality = 'high'; x.save(); roundRect(x, (1080 - iw) / 2, (1080 - ih) / 2, iw, ih, 36); x.clip(); x.drawImage(img, (1080 - iw) / 2, (1080 - ih) / 2, iw, ih); x.restore();
  return c;
}
async function waImagen(k){
  try { await document.fonts.ready; } catch(e){}
  const T = CAT_TEMAS[waCfg().tema] || CAT_TEMAS.crema, neg = S.cfg.negocio || 'Mi tienda', c = document.createElement('canvas'), x = c.getContext('2d');
  const F = (w, s) => `${w} ${s}px Poppins, Inter, system-ui, sans-serif`;
  const txt = T.head || T.txt, sub = T.headSub || T.sub;
  if(k === 'perfil'){
    c.width = c.height = 1080; x.fillStyle = T.head ? T.bg : T.acc; x.fillRect(0, 0, 1080, 1080);
    const logo = S.cfg.logo ? await loadImg(S.cfg.logo) : null;
    x.fillStyle = '#fff'; x.beginPath(); x.arc(540, 540, 430, 0, Math.PI * 2); x.fill();
    if(logo){ const r = Math.min(600 / logo.width, 600 / logo.height), w = logo.width * r, h = logo.height * r; x.drawImage(logo, 540 - w / 2, 540 - h / 2, w, h); return c; }
    x.textAlign = 'center'; x.fillStyle = T.head ? T.bg : T.acc2;
    const pal = neg.trim().split(/\s+/); let s = 170; x.font = F(800, s);
    let ls = pal.length > 1 ? wrapText(x, neg, 620) : [neg];
    while(s > 60 && (ls.length > 3 || ls.some(l => x.measureText(l).width > 640) || ls.length * s * 1.1 > 520)){ s -= 6; x.font = F(800, s); ls = wrapText(x, neg, 640); }
    ls.forEach((l, i) => x.fillText(l, 540, 540 + s * .35 + (i - (ls.length - 1) / 2) * s * 1.1)); return c;
  }
  // portada: lo importante queda arriba y a la izquierda, porque la foto de perfil tapa una parte de abajo
  c.width = 1600; c.height = 900; x.fillStyle = T.bg; x.fillRect(0, 0, 1600, 900);
  x.fillStyle = T.deco; x.beginPath(); x.arc(1500, 820, 420, 0, Math.PI * 2); x.fill();
  const ps = waProds().slice().sort((a, b) => (b.foto ? 1 : 0) - (a.foto ? 1 : 0)), ya = new Set(), m = [];
  for(const p of ps){ const g = p.foto ? p.id : p.emoji; if(!ya.has(g)){ ya.add(g); m.push(p); } if(m.length === 3) break; }
  const pos = [[860, 120, 340, 520], [1250, 120, 250, 240], [1250, 410, 250, 230]];
  for(let i = 0; i < m.length; i++){ const [a, b, l, h] = pos[i]; x.fillStyle = '#fff'; roundRect(x, a - 12, b - 12, l + 24, h + 24, 46); x.fill(); await fotoBox(x, m[i], a, b, l, h, 36, T); }
  let s = 112; x.font = F(800, s); let ls = wrapText(x, neg, 700);
  while(s > 56 && (ls.length > 3 || ls.some(l => x.measureText(l).width > 720))){ s -= 6; x.font = F(800, s); ls = wrapText(x, neg, 700); }
  x.fillStyle = T.acc; roundRect(x, 110, 130, 110, 16, 8); x.fill();
  x.fillStyle = txt; let y = 150 + s; ls.forEach(l => { x.fillText(l, 110, y); y += s * 1.08; });
  x.font = F(600, 42); x.fillStyle = sub; y += 8; lineas(x, waFrase(), 690, 3).forEach(l => { x.fillText(l, 110, y); y += 56; });
  return c;
}
async function waPintar(){ for(const [k] of WA_IMGS){ const cv = await waImagen(k), b = $('#waI-' + k); if(b) b.innerHTML = `<img src="${cv.toDataURL('image/jpeg', .8)}" alt="Vista previa">`; } }

/* ================= EXTRA 2 · RESPUESTAS A OBJECIONES ================= */
function respCfg(){ const r = S.cfg.resp && typeof S.cfg.resp === 'object' ? S.cfg.resp : (S.cfg.resp = {}); r.mias = r.mias || {}; r.mem = r.mem || {}; return r; }
const RESP_FIJOS = {'dirección':'direccion', 'horario':'horario', 'enlace':'enlace', 'zona':'zona'}; // se escriben una vez y sirven en todas
function respTexto(t, o){ // completa lo que ya se sabe; lo demás queda como hueco
  const n = o ? firstName(o.cliente) : '';
  const ant = o && num(o.total) ? money(num(o.anticipo) || r2(num(o.total) * (num(S.cfg.anticipo) || 50) / 100)) : '';
  t = n ? t.replace(/\{nombre\}/g, n) : t.replace(/,? \{nombre\}/g, '');
  return t.replace(/\{total\}/g, o && num(o.total) ? money(num(o.total)) : '[total]').replace(/\{anticipo\}/g, ant || '[monto]').replace(/\{tienda\}/g, S.cfg.negocio || '[nombre de tu tienda]');
}
function respLo(){ // qué le responden más y cuántas terminaron en venta
  const m = {}; S.cots.forEach(o => new Set((o.obj || []).map(x => x.id)).forEach(id => { const z = m[id] = m[id] || {n:0, v:0}; z.n++; if(o.estado === 'vendido') z.v++; }));
  return Object.entries(m).map(([id, z]) => Object.assign({o:OBJECIONES.find(x => x.id === id)}, z)).filter(z => z.o).sort((a, b) => b.n - a.n);
}
let respG = 'precio';
const respCab = o => o ? `<div class="xt-q"><b>${esc(o.cliente || 'Sin nombre')}</b><span>Cotización de ${money(num(o.total))}</span></div>` : '';
function openRespuestas(o){
  if(!has('resp')) return openLockInfo('resp');
  const lo = respLo(), tot = lo.reduce((a, z) => a + z.n, 0);
  sheet(`<div class="grab"></div><h2>🗣️ ¿Qué te respondió?</h2>${respCab(o)}
    ${!o && tot >= 3 ? `<div class="mj-ej" style="margin-bottom:12px"><div class="mj-t">Lo que más te responden</div>${lo.slice(0, 3).map(z => `<div class="mj-f"><span>«${z.o.t}»</span><b>${z.n} ${z.n === 1 ? 'vez' : 'veces'} · ${z.v} ${z.v === 1 ? 'vendida' : 'vendidas'}</b></div>`).join('')}</div>` : ''}
    <div class="xt-tabs">${OBJ_GRUPOS.map(([k,n,e]) => `<button class="${respG === k ? 'on' : ''}" data-og="${k}">${n}<small>${e}</small></button>`).join('')}</div>
    <div class="xt-l">${OBJECIONES.filter(x => x.g === respG).map(x => `<button data-ob="${x.id}"><span>«${x.t}»</span><i>›</i></button>`).join('')}</div>
    <div class="btns"><button class="btn ghost" id="obC">Cerrar</button></div>`);
  $('#sheet').onclick = e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b.dataset.og){ respG = b.dataset.og; return openRespuestas(o); }
    if(b.dataset.ob) return respVer(b.dataset.ob, o);
    if(b.id === 'obC') closeSheet();
  };
}
function respVer(id, o){
  const x = OBJECIONES.find(y => y.id === id), r = respCfg(), mia = r.mias[id];
  const ver = t => esc(respTexto(t, o)).replace(HUECO, '<mark>$1</mark>').split(esc(cur()) + ' ').join(esc(cur()) + '\u00a0');
  sheet(`<div class="grab"></div><button class="xt-v" id="obV">‹ Otras respuestas</button><h2 class="mj-h2">«${x.t}»</h2>${respCab(o)}
    <p style="margin:0">${x.q}</p><p class="xt-no"><b>Evita:</b> ${x.no}</p>
    ${mia ? `<div class="xt-c"><div class="xt-t"><b>⭐ La tuya</b></div><div class="msgbox">${ver(mia)}</div><div class="xt-b"><button class="btn wa sm" data-us="mia">Usar esta</button><button class="btn ghost sm" id="obEd">Cambiarla</button></div></div>` : ''}
    ${x.r.map(([n, t], i) => `<div class="xt-c"><div class="xt-t"><b>${n}</b></div><div class="msgbox">${ver(t)}</div><div class="xt-b"><button class="btn wa sm" data-us="${i}">Usar esta</button></div></div>`).join('')}
    ${mia ? '' : `<button class="btn ghost" id="obEd">✍️ Escribir la mía</button>`}`);
  $('#sheet').onclick = e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b.id === 'obV') return openRespuestas(o);
    if(b.id === 'obEd') return respMia(id, o);
    if(b.dataset.us != null) respUsar(id, b.dataset.us, o);
  };
}
function respMia(id, o){
  const x = OBJECIONES.find(y => y.id === id), r = respCfg();
  sheet(`<div class="grab"></div><h2>Tu respuesta a «${x.t}»</h2><p class="muted small" style="margin:0 0 8px">Escribe {nombre} y {total} donde quieras que se completen solos.</p>
    <textarea class="in" id="miT" style="min-height:150px" aria-label="Tu respuesta">${esc(r.mias[id] || 'Te entiendo, {nombre}. ')}</textarea>
    <div class="btns two"><button class="btn ghost" id="miC">Cancelar</button><button class="btn dark" id="miOk">Guardar</button></div>${r.mias[id] ? `<div class="btns"><button class="btn danger" id="miX">Borrar la mía</button></div>` : ''}`);
  $('#miC').onclick = () => respVer(id, o);
  $('#miOk').onclick = () => { const v = $('#miT').value.trim(); if(!v) return toast('Escribe tu respuesta'); r.mias[id] = v; save(); respVer(id, o); toast('Guardada ✔'); };
  if($('#miX')) $('#miX').onclick = () => { delete r.mias[id]; save(); respVer(id, o); };
}
function respUsar(id, cual, o){
  const x = OBJECIONES.find(y => y.id === id), r = respCfg(), w = waCfg(), cierra = id === 'comprado' || id === 'cancelar';
  const t = respTexto(cual === 'mia' ? r.mias[id] : x.r[+cual][1], o), ks = huecos(t);
  const clave = (k, i) => RESP_FIJOS[k] || (/^(precio|monto|total|día|fecha|hora|foto|producto|cantidad)$/i.test(k) ? null : `${id}-${cual}-${i}`);
  const leer = c => Object.values(RESP_FIJOS).includes(c) ? w.datos[c] : r.mem[c];
  const vals = ks.map((k, i) => { const c = clave(k, i); if(c && leer(c)) return leer(c); if(k === 'fecha' && o && num(S.cfg.validez)) return fmtDate(addDays(o.editada || o.fecha, num(S.cfg.validez))); return ''; });
  let mano = false, dias = cierra ? 0 : id === 'cobre' ? 7 : 2;
  sheet(`<div class="grab"></div><button class="xt-v" id="usV">‹ «${x.t}»</button>${respCab(o)}
    ${ks.length ? `<h2 style="margin-top:6px">Completa y envía</h2>${huecosHtml(t, vals)}` : '<h2 style="margin-top:6px">Revisa y envía</h2>'}
    <label class="f" for="usT">Tu mensaje</label><textarea class="in xt-ta" id="usT" style="min-height:130px">${esc(llenarHuecos(t, vals))}</textarea>
    ${o ? `<label class="f">Si no contesta, recordármelo</label><div class="chips wrap" id="usR">${[[1,'Mañana'],[2,'En 2 días'],[7,'En una semana'],[0,'No']].map(([k,n]) => `<button class="chip${dias === k ? ' on' : ''}" data-re="${k}">${n}</button>`).join('')}</div>` : ''}
    <div class="btns"><button class="btn wa" id="usW">💬 ${o ? 'Enviar por WhatsApp' : 'Abrir en WhatsApp'}</button><button class="btn ghost" id="usC">Copiar</button></div>`);
  const el = $('#sheet'), ver = () => { if(!mano) $('#usT').value = llenarHuecos(t, vals); altos(); };
  altos();
  const listo = () => { // nunca sale un mensaje con huecos
    const v = $('#usT').value.trim(), f = huecos(v); if(!v) { toast('El mensaje está vacío'); return null; }
    if(f.length){ toast(`Falta completar: ${f[0]}`); const i = vals.findIndex(z => !String(z || '').trim()), n = !mano && $('#hu' + i); if(n){ n.focus(); n.scrollIntoView({block:'center'}); } return null; }
    ks.forEach((k, i) => { const c = clave(k, i), z = String(vals[i] || '').trim(); if(!c || !z) return; if(Object.values(RESP_FIJOS).includes(c)) w.datos[c] = z; else r.mem[c] = z; });
    if(o){
      (o.obj = o.obj || []).push({id, f:new Date().toISOString()});
      if(o.estado === 'pendiente') setEstado(o, 'respondio');
      o.proximo = dias ? addDays(new Date().toISOString(), dias) : null; if(dias) o.toques = Math.min(o.toques || 0, 2);
    }
    save(true); return v;
  };
  const fin = () => { closeSheet(); renderAll(); };
  el.oninput = e => { if(e.target.dataset.hu){ vals[+e.target.dataset.hu] = e.target.value; ver(); } if(e.target.id === 'usT'){ mano = true; altos(); } };
  el.onclick = e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b.dataset.hop){ tocarOpcion(b, vals); return ver(); }
    if(b.dataset.re){ dias = +b.dataset.re; $$('#usR .chip').forEach(c => c.classList.toggle('on', c === b)); return; }
    if(b.id === 'usV') return respVer(id, o);
    if(b.id === 'usW'){ const v = listo(); if(v){ openWa(o ? o.tel : '', v); fin(); if(o) toast(dias ? 'Listo. Te lo recuerdo en Hoy.' : cierra ? 'Listo. Si quedó cancelada, márcala en Historial.' : 'Listo.'); } }
    if(b.id === 'usC'){ const v = listo(); if(v){ copy(v, 'Mensaje copiado ✔'); fin(); } }
  };
}

/* ================= DÓNDE APARECEN ================= */
function renderExtras(){
  const a = has('wa') ? waAvance() : null, h = $('#hoyExtras'), pb = $('#prodExtras');
  if(h) h.innerHTML = (a && a.pct < 100 ? `<div class="card" data-xt="wa" style="cursor:pointer"><h2>💚 Tu WhatsApp Business</h2><div class="xt-p" style="margin:0"><div><b>${a.pct} % listo</b><span class="muted small">${a.hp} de ${a.np} productos</span></div><div class="xt-bar"><i style="width:${a.pct}%"></i></div>${a.cambio ? `<p class="small" style="margin:10px 0 0">🔁 <b>${a.cambio} ${a.cambio === 1 ? 'producto cambió' : 'productos cambiaron'}</b> en la app. Falta cambiarlo en WhatsApp.</p>` : ''}</div></div>` : '')
    + (has('resp') ? `<button class="btn ghost" data-xt="resp" style="margin-bottom:14px">🗣️ Respuestas a objeciones</button>` : '');
  if(pb) pb.innerHTML = a ? `<button class="btn ghost" data-xt="wa">💚 Pasar a WhatsApp Business · ${a.hp}/${a.np}</button>` : '';
}
document.addEventListener('click', e => { const b = e.target.closest('[data-xt]'); if(b) b.dataset.xt === 'wa' ? openWaNegocio() : openRespuestas(); });
renderAll();
