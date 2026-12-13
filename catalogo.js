// TeLoCotizo · Catálogo para los Estados de WhatsApp: placas verticales con fotos y precios
'use strict';

const CAT_TEMAS = {
  crema:{n:'Crema', bg:'#FFF8EF', card:'#FFFFFF', acc:'#F97316', acc2:'#EA580C', txt:'#1E293B', sub:'#64748B', soft:'#FFEDD5', deco:'#FED7AA'},
  rosa: {n:'Rosa',  bg:'#FFF1F5', card:'#FFFFFF', acc:'#EC4899', acc2:'#DB2777', txt:'#3B0A24', sub:'#8B5A70', soft:'#FCE7F3', deco:'#FBCFE8'},
  menta:{n:'Menta', bg:'#F0FDF8', card:'#FFFFFF', acc:'#10B981', acc2:'#047857', txt:'#0F2E25', sub:'#4B6B60', soft:'#D1FAE5', deco:'#A7F3D0'},
  noche:{n:'Noche', bg:'#1E293B', card:'#FFFFFF', acc:'#FDBA74', acc2:'#F97316', txt:'#1E293B', sub:'#64748B', soft:'#FFEDD5', deco:'#334155', head:'#FFFFFF', headSub:'#CBD5E1'},
  lila: {n:'Lila',  bg:'#F7F3FF', card:'#FFFFFF', acc:'#8B5CF6', acc2:'#6D28D9', txt:'#2E1065', sub:'#6B5B8C', soft:'#EDE9FE', deco:'#DDD6FE'},
  cielo:{n:'Cielo', bg:'#F0F9FF', card:'#FFFFFF', acc:'#0284C7', acc2:'#0369A1', txt:'#0C2A3E', sub:'#4F6B80', soft:'#E0F2FE', deco:'#BAE6FD'},
  sol:  {n:'Sol',   bg:'#FFFBEB', card:'#FFFFFF', acc:'#D97706', acc2:'#B45309', txt:'#3D2A05', sub:'#7A6640', soft:'#FEF3C7', deco:'#FDE68A'},
  vino: {n:'Vino',  bg:'#4C0519', card:'#FFFFFF', acc:'#E11D48', acc2:'#BE123C', txt:'#3B0A1A', sub:'#7A5260', soft:'#FFE4E6', deco:'#6B0F2A', head:'#FFFFFF', headSub:'#FBCFE8'}
};
const CAT_MODOS = {cuatro:{n:'4 por imagen', k:4}, uno:{n:'1 grande', k:1}, lista:{n:'Lista', k:8}};
const CAT_TITULOS = ['¡Novedades!', 'Promo de la semana', 'Lo más pedido', 'Pedidos abiertos'];

function catCfg(){
  const d = {modo:'cuatro', tema:'crema', titulo:'¡Novedades!', pie:'Pídelo por WhatsApp 💬', desc:0, marca:true, sel:[]};
  S.cfg.catalogo = Object.assign(d, S.cfg.catalogo || {});
  S.cfg.catalogo.sel = S.cfg.catalogo.sel.filter(id => hasPrice(product(id)));
  return S.cfg.catalogo;
}
function catPrecio(p, desc){ const v = num(p.precio); return desc ? r2(v * (1 - desc / 100)) : v; }

/* ================= DIBUJO ================= */
function coverImg(ctx, img, x, y, w, h){
  const r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
async function fotoBox(ctx, p, x, y, w, h, rad, T){
  ctx.save(); roundRect(ctx, x, y, w, h, rad); ctx.clip();
  const img = p.foto ? (await loadImg(await fotoGrande(p))) || (await loadImg(p.foto)) : null;
  if(img) coverImg(ctx, img, x, y, w, h);
  else { ctx.fillStyle = T.soft; ctx.fillRect(x, y, w, h); ctx.font = `${Math.round(Math.min(w, h) * 0.45)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.emoji || '🏷️', x + w/2, y + h/2 + 4); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
  ctx.restore();
}
function precioTxt(ctx, p, C, x, y, size, T, align = 'left'){
  const F = (w, s) => `${w} ${s}px Poppins, Inter, system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = T.acc2; ctx.font = F(800, size);
  ctx.fillText(money(catPrecio(p, C.desc)), x, y);
  if(C.desc){
    const w = ctx.measureText(money(catPrecio(p, C.desc))).width;
    ctx.font = F(600, Math.round(size * 0.5)); ctx.fillStyle = T.sub;
    const old = money(p.precio), ow = ctx.measureText(old).width;
    const ox = align === 'right' ? x - w - 16 - ow : align === 'center' ? x - ow / 2 : x + w + 16;
    const oy = align === 'center' ? y - size - 8 : y;
    ctx.textAlign = 'left'; ctx.fillText(old, ox, oy);
    ctx.strokeStyle = T.sub; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ox - 2, oy - size * 0.17); ctx.lineTo(ox + ow + 2, oy - size * 0.17); ctx.stroke();
  }
  ctx.textAlign = 'left';
}
function lineas(ctx, t, w, n){
  const l = wrapText(ctx, t, w); if(l.length <= n) return l;
  const out = l.slice(0, n); let u = out[n - 1];
  while(u.length > 1 && ctx.measureText(u + '…').width > w) u = u.slice(0, -1);
  out[n - 1] = u.replace(/\s+$/, '') + '…'; return out;
}
function precioW(ctx, p, C, size){
  ctx.font = `800 ${size}px Poppins, Inter, system-ui, sans-serif`; let w = ctx.measureText(money(catPrecio(p, C.desc))).width;
  if(C.desc){ ctx.font = `600 ${Math.round(size * 0.5)}px Poppins, Inter, system-ui, sans-serif`; w += 16 + ctx.measureText(money(p.precio)).width; }
  return w;
}
async function catalogCanvas(prods, C){
  try { await document.fonts.ready; } catch(e){}
  const W = 1080, H = 1920, P = 70, T = CAT_TEMAS[C.tema] || CAT_TEMAS.crema;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  const F = (w, s, f = 'Inter') => `${w} ${s}px ${f}, system-ui, sans-serif`;
  // fondo con círculos
  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = T.deco; ctx.beginPath(); ctx.arc(W - 60, 120, 260, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = .6; ctx.beginPath(); ctx.arc(40, H - 200, 220, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  // encabezado (dentro de la zona segura de los Estados)
  let y = 230, tx = P;
  const logo = has('pro') && S.cfg.logo ? await loadImg(S.cfg.logo) : null;
  if(logo){
    const s = 130; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(P + s/2, y + s/2 - 20, s/2 + 8, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(P + s/2, y + s/2 - 20, s/2, 0, Math.PI * 2); ctx.clip();
    const r = Math.min(s / logo.width, s / logo.height), w = logo.width * r, h = logo.height * r;
    ctx.drawImage(logo, P + (s - w)/2, y - 20 + (s - h)/2, w, h); ctx.restore();
    tx = P + s + 34;
  }
  ctx.fillStyle = T.head || T.sub; ctx.font = F(800, 34, 'Poppins');
  ctx.fillText(wrapText(ctx, (S.cfg.negocio || 'Mi negocio').toUpperCase(), W - tx - P)[0] || '', tx, y + 30);
  ctx.fillStyle = T.head || T.txt; ctx.font = F(800, 74, 'Poppins');
  const tl = wrapText(ctx, C.titulo || '', W - tx - P).slice(0, 2);
  tl.forEach((t, i) => ctx.fillText(t, tx, y + 112 + i * 82));
  if(C.desc){
    const by = y + 112 + tl.length * 82 - 30;
    ctx.font = F(800, 34, 'Poppins'); const bt = `${C.desc} % OFF`, bw = ctx.measureText(bt).width + 44;
    ctx.fillStyle = T.acc; roundRect(ctx, tx, by, bw, 58, 29); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(bt, tx + 22, by + 42);
  }
  const top = 560, bottom = 1600;
  // contenido
  if(C.modo === 'uno' && prods[0]){
    const p = prods[0], cw = W - P * 2, ph = 680;
    ctx.fillStyle = T.card; roundRect(ctx, P, top, cw, bottom - top, 44); ctx.fill();
    await fotoBox(ctx, p, P + 28, top + 28, cw - 56, ph, 30, T);
    ctx.fillStyle = T.txt; ctx.font = F(800, 50, 'Poppins');
    lineas(ctx, p.nombre, cw - 80, 2).forEach((t, i) => ctx.fillText(t, P + 40, top + ph + 104 + i * 58));
    precioTxt(ctx, p, C, P + 40, bottom - 46, 84, T);
  } else if(C.modo === 'lista'){
    const rh = Math.min(130, (bottom - top - 40) / Math.max(1, prods.length));
    ctx.fillStyle = T.card; roundRect(ctx, P, top, W - P * 2, prods.length * rh + 40, 40); ctx.fill();
    for(let i = 0; i < prods.length; i++){
      const p = prods[i], ry = top + 20 + i * rh;
      if(i){ ctx.strokeStyle = T.soft; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(P + 30, ry); ctx.lineTo(W - P - 30, ry); ctx.stroke(); }
      const s = rh - 30; await fotoBox(ctx, p, P + 28, ry + 15, s, s, 18, T);
      const pw = precioW(ctx, p, C, 44);
      ctx.fillStyle = T.txt; ctx.font = F(600, 36);
      ctx.fillText(lineas(ctx, p.nombre, W - P * 2 - 28 - s - 26 - pw - 60, 1)[0], P + 28 + s + 26, ry + rh / 2 + 13);
      precioTxt(ctx, p, C, W - P - 30, ry + rh / 2 + 16, 44, T, 'right');
    }
  } else {
    const g = 30, cw = (W - P * 2 - g) / 2, ch = (bottom - top - g) / 2;
    for(let i = 0; i < prods.length; i++){
      const p = prods[i], x = P + (i % 2) * (cw + g), yy = top + Math.floor(i / 2) * (ch + g);
      ctx.fillStyle = T.card; roundRect(ctx, x, yy, cw, ch, 36); ctx.fill();
      const ph = ch - 215; await fotoBox(ctx, p, x + 18, yy + 18, cw - 36, ph, 24, T);
      ctx.fillStyle = T.txt; ctx.font = F(600, 32);
      lineas(ctx, p.nombre, cw - 48, 2).forEach((t, k) => ctx.fillText(t, x + 24, yy + ph + 60 + k * 38));
      precioTxt(ctx, p, C, x + 24, yy + ch - 30, 54, T);
    }
  }
  // pie
  if(C.pie){
    ctx.font = F(700, 40); const pw = Math.min(W - P * 2, ctx.measureText(C.pie).width + 90);
    ctx.fillStyle = T.acc; roundRect(ctx, (W - pw) / 2, 1640, pw, 92, 46); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(wrapText(ctx, C.pie, pw - 60)[0], W / 2, 1700); ctx.textAlign = 'left';
  }
  if(C.marca){ ctx.fillStyle = T.headSub || T.sub; ctx.globalAlpha = .75; ctx.font = F(500, 24); ctx.textAlign = 'center'; ctx.fillText('Catálogo hecho con TeLoCotizo', W / 2, 1790); ctx.textAlign = 'left'; ctx.globalAlpha = 1; }
  return c;
}
function catPaginas(C){
  const sel = C.sel.map(product).filter(hasPrice), k = CAT_MODOS[C.modo].k, out = [];
  for(let i = 0; i < sel.length; i += k) out.push(sel.slice(i, i + k));
  return out;
}

/* ================= PANTALLA ================= */
let catFiltro = 'Todos';
function openCatalogo(){
  const C = catCfg();
  const conPrecio = S.productos.filter(hasPrice);
  if(!conPrecio.length){ toast('Primero ponle precio a tus productos'); return; }
  if(!C.sel.length) C.sel = conPrecio.slice().sort((a,b) => (b.foto ? 1 : 0) - (a.foto ? 1 : 0)).slice(0, 4).map(p => p.id);
  const cl = ['Todos', ...Array.from(new Set(conPrecio.map(p => (p.cat||'').trim()).filter(Boolean))).sort((a,b) => a.localeCompare(b,'es'))];
  if(!cl.includes(catFiltro)) catFiltro = 'Todos';
  const pags = catPaginas(C);
  const chips = (arr, cur, attr) => arr.map(([k,v]) => `<button class="chip${cur===k?' on':''}" ${attr}="${esc(k)}">${v}</button>`).join('');
  sheet(`<div class="grab"></div><h2>📲 Catálogo para tus Estados</h2>
    <p class="muted small" style="margin:0 0 6px">Elige productos y te armo imágenes listas para subir a tus Estados de WhatsApp o Instagram.</p>
    <div id="catPrev" style="display:flex;gap:10px;overflow-x:auto;padding:6px 0 10px;min-height:120px"><div class="muted small">Armando la vista previa…</div></div>
    <div class="btns" style="margin-top:0"><button class="btn wa" id="catShare">${pags.length ? `📤 Compartir ${pags.length === 1 ? 'la imagen' : `las ${pags.length} imágenes`}` : 'Elige al menos un producto'}</button></div>
    <label class="f">Productos <span class="muted small">(${C.sel.length} ${C.sel.length === 1 ? 'elegido' : 'elegidos'})</span></label>
    ${cl.length > 2 ? `<div class="chips" style="overflow-x:auto;flex-wrap:nowrap;margin-bottom:6px">${chips(cl.map(c => [c, c]), catFiltro, 'data-cf')}</div>` : ''}
    <div id="catList" style="max-height:300px;overflow-y:auto;border:1px solid #F3E8D6;border-radius:14px;padding:4px 8px;background:#fff">
      ${conPrecio.filter(p => catFiltro === 'Todos' || (p.cat||'').trim() === catFiltro).map(p => `<label class="switch" style="padding:6px 0;border-bottom:1px solid #FBF3E8"><span style="display:flex;align-items:center;gap:10px;min-width:0">${thumbHtml(p)}<span style="min-width:0"><span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.nombre)}</span><span class="muted small">${money(p.precio)}${p.foto ? '' : ' · sin foto'}</span></span></span><input type="checkbox" data-sel="${esc(p.id)}"${C.sel.includes(p.id) ? ' checked' : ''}></label>`).join('')}
    </div>
    ${C.modo === 'uno' && C.sel.some(id => { const p = product(id); return p && p.foto && !p.fotoHD; }) ? `<p class="muted small" style="margin:6px 0 0">💡 Algunas fotos son de antes y salen suaves en grande. Vuelve a ponerlas en el producto y salen nítidas.</p>` : ''}
    <div class="row" style="gap:8px;margin-top:6px"><button class="btn ghost sm" id="catAll">Elegir todos</button><button class="btn ghost sm" id="catNone">Ninguno</button></div>
    <label class="f">Cómo se ven</label>
    <div class="chips wrap">${chips(Object.entries(CAT_MODOS).map(([k,v]) => [k, v.n]), C.modo, 'data-modo')}</div>
    <label class="f">Colores</label>
    <div class="chips wrap">${chips(Object.entries(CAT_TEMAS).map(([k,v]) => [k, `<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${v.acc};vertical-align:-2px;margin-right:6px;border:2px solid ${v.head ? v.bg : v.deco}"></span>${v.n}`]), C.tema, 'data-tema')}</div>
    <label class="f" for="catTit">Título</label>
    <input class="in" id="catTit" value="${esc(C.titulo)}" maxlength="40" autocomplete="off">
    <div class="chips" style="overflow-x:auto;flex-wrap:nowrap;margin-top:6px">${CAT_TITULOS.map(t => `<button class="chip" data-tit="${esc(t)}">${t}</button>`).join('')}</div>
    <label class="f">Descuento</label>
    <div class="chips wrap">${chips([0,10,15,20,30].map(d => [String(d), d ? d + ' % OFF' : 'Sin descuento']), String(C.desc), 'data-desc')}</div>
    <label class="f" for="catPie">Texto de abajo</label>
    <input class="in" id="catPie" value="${esc(C.pie)}" maxlength="40" autocomplete="off">
    <label class="switch"><span>Poner “Catálogo hecho con TeLoCotizo” chiquito</span><input type="checkbox" id="catMarca"${C.marca ? ' checked' : ''}></label>
    ${has('pro') ? (S.cfg.logo ? '' : `<p class="muted small" style="margin:0">Carga tu logo en Ajustes y aparece arriba.</p>`) : `<p class="muted small" style="margin:0">Con Cotización Pro aparece tu logo arriba.</p>`}
    <div class="btns"><button class="btn dark" id="catOk">Cerrar</button></div>`);
  let prevT, tok = 0;
  const preview = () => {
    clearTimeout(prevT);
    prevT = setTimeout(async () => {
      const my = ++tok, box = $('#catPrev'); if(!box) return;
      const ps = catPaginas(C);
      if(!ps.length){ box.innerHTML = `<div class="muted small">Elige productos abajo.</div>`; return; }
      const urls = [];
      for(const pg of ps.slice(0, 6)){ const cv = await catalogCanvas(pg, C); if(my !== tok) return; urls.push(cv.toDataURL('image/jpeg', .7)); }
      box.innerHTML = urls.map(u => `<img src="${u}" alt="Vista previa" style="height:300px;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.15);flex:none">`).join('') + (ps.length > 6 ? `<div class="muted small" style="align-self:center;flex:none">y ${ps.length - 6} más</div>` : '');
    }, 250);
  };
  const shareBtn = () => { const n = catPaginas(C).length, b = $('#catShare'); if(b) b.textContent = n ? `📤 Compartir ${n === 1 ? 'la imagen' : `las ${n} imágenes`}` : 'Elige al menos un producto'; };
  const redraw = () => { const sc = $('#sheet').scrollTop; save(); openCatalogo(); $('#sheet').scrollTop = sc; };
  preview();
  const el = $('#sheet');
  el.oninput = e => {
    if(e.target.id === 'catTit'){ C.titulo = e.target.value; save(); preview(); }
    if(e.target.id === 'catPie'){ C.pie = e.target.value; save(); preview(); }
  };
  el.onchange = e => {
    const t = e.target;
    if(t.dataset.sel){ C.sel = C.sel.filter(id => id !== t.dataset.sel); if(t.checked) C.sel.push(t.dataset.sel); save(); shareBtn(); preview(); const l = el.querySelector('label.f .muted'); if(l) l.textContent = `(${C.sel.length} ${C.sel.length === 1 ? 'elegido' : 'elegidos'})`; }
    if(t.id === 'catMarca'){ C.marca = t.checked; save(); preview(); }
  };
  el.onclick = async e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b.dataset.modo){ C.modo = b.dataset.modo; return redraw(); }
    if(b.dataset.tema){ C.tema = b.dataset.tema; return redraw(); }
    if(b.dataset.desc != null){ C.desc = +b.dataset.desc; return redraw(); }
    if(b.dataset.cf){ catFiltro = b.dataset.cf; return redraw(); }
    if(b.dataset.tit){ C.titulo = b.dataset.tit; $('#catTit').value = C.titulo; save(); preview(); return; }
    if(b.id === 'catAll'){ const vis = conPrecio.filter(p => catFiltro === 'Todos' || (p.cat||'').trim() === catFiltro).map(p => p.id); C.sel = Array.from(new Set([...C.sel, ...vis])); return redraw(); }
    if(b.id === 'catNone'){ C.sel = []; return redraw(); }
    if(b.id === 'catOk') return closeSheet();
    if(b.id === 'catShare') compartirCatalogo(C, b);
  };
}
async function compartirCatalogo(C, btn){
  const ps = catPaginas(C); if(!ps.length){ toast('Elige al menos un producto'); return; }
  if(btn.disabled) return; btn.disabled = true; toast('Armando las imágenes…');
  try {
    const files = [];
    for(let i = 0; i < ps.length; i++){
      const cv = await catalogCanvas(ps[i], C);
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
      files.push(new File([blob], `catalogo-${i + 1}.jpg`, {type:'image/jpeg'}));
    }
    if(navigator.canShare && navigator.canShare({files})){
      try { await navigator.share({files}); S.cfg.catalogo.ultimo = new Date().toISOString(); save(); return; }
      catch(e){ if(e && e.name === 'AbortError') return; }
    }
    files.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, i * 400));
    toast(files.length === 1 ? 'Imagen descargada ✔ Súbela a tu Estado.' : `${files.length} imágenes descargadas ✔ Súbelas a tu Estado.`);
  } finally { btn.disabled = false; }
}
document.addEventListener('click', e => { if(e.target.closest('[data-catalogo]')) openCatalogo(); });
