// TeLoCotizo · Reporte del mes: resumen en pantalla y descarga como imagen, PDF o Excel
'use strict';

/* ================= DATOS ================= */
const ymOf = d => { d = new Date(d); return d.getFullYear() * 12 + d.getMonth(); };
function monthName(ym, conAnio = true){
  const d = new Date(Math.floor(ym / 12), ym % 12, 1);
  const t = d.toLocaleDateString('es', conAnio ? {month:'long', year:'numeric'} : {month:'long'});
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function monthData(ym){
  const vend = S.cots.filter(o => o.estado === 'vendido' && o.fechaVenta && ymOf(o.fechaVenta) === ym)
    .sort((a,b) => new Date(a.fechaVenta) - new Date(b.fechaVenta));
  const prev = S.cots.filter(o => o.estado === 'vendido' && o.fechaVenta && ymOf(o.fechaVenta) === ym - 1);
  const cot = S.cots.filter(o => ymOf(o.fecha) === ym);
  const total = vend.reduce((a,o) => a + num(o.total), 0);
  const totalPrev = prev.reduce((a,o) => a + num(o.total), 0);
  let gan = 0, montoConCosto = 0, desc = 0;
  const y = Math.floor(ym / 12), m = ym % 12, dias = new Date(y, m + 1, 0).getDate();
  const porDia = Array(dias).fill(0), porDow = Array(7).fill(0);
  const cl = {}, pr = {};
  vend.forEach(o => {
    const g = ganOf(o); gan += g.gan; montoConCosto += g.montoConCosto; desc += num(o.desc);
    porDia[new Date(o.fechaVenta).getDate() - 1] += num(o.total);
    porDow[new Date(o.fechaVenta).getDay()] += num(o.total);
    const ck = o.clienteId || ('n:' + norm(o.cliente || 'Sin nombre'));
    const c = cl[ck] || (cl[ck] = {nombre: o.cliente || 'Sin nombre', monto:0, n:0});
    c.monto += num(o.total); c.n++;
    const f = num(o.subtotal) > 0 ? num(o.total) / num(o.subtotal) : 1;
    o.lineas.forEach(l => {
      const pk = l.pid || ('n:' + norm(l.nombre));
      const p = pr[pk] || (pr[pk] = {nombre: l.nombre, cant:0, monto:0, gan:0, conCosto:false});
      const cobrado = num(l.precio) * f * num(l.cant);
      p.cant += num(l.cant); p.monto += cobrado;
      if(num(l.costo) > 0){ p.conCosto = true; p.gan += cobrado - num(l.costo) * num(l.cant); }
    });
  });
  const vendidasDeCot = cot.filter(o => o.estado === 'vendido').length;
  // cobros: lo que entró en el mes (pagos con fecha del mes; las ventas viejas sin pagos cuentan el día de la venta)
  let cobrado = 0;
  S.cots.forEach(o => { if(o.estado !== 'vendido') return;
    if(Array.isArray(o.pagos)) o.pagos.forEach(p => { if(ymOf(p.fecha) === ym) cobrado += num(p.monto); });
    else if(o.fechaVenta && ymOf(o.fechaVenta) === ym) cobrado += num(o.total); });
  const deben = vend.reduce((a,o) => a + saldoOf(o), 0);
  return {
    cobrado, deben,
    ym, vend, cot, total, totalPrev, gan, desc, porDia,
    cobertura: total > 0 ? montoConCosto / total : 0,
    ticket: vend.length ? Math.round(total / vend.length) : 0,
    cotTotal: cot.reduce((a,o) => a + num(o.total), 0),
    cierre: cot.length ? vendidasDeCot / cot.length : null,
    clientes: Object.values(cl).sort((a,b) => b.monto - a.monto),
    productos: Object.values(pr).sort((a,b) => b.monto - a.monto),
    vendidasDeCot, porDow,
    margen100: montoConCosto > 0 ? Math.round(gan / montoConCosto * 100) : null,
    diaFuerte: vend.length >= 4 ? ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][porDow.indexOf(Math.max(...porDow))] : '',
    mejorDia: porDia.reduce((best, v, i) => v > best.v ? {d:i+1, v} : best, {d:0, v:0})
  };
}
function cambioTxt(D){
  if(!D.totalPrev) return D.total ? 'Primer mes con ventas' : '';
  const pct = Math.round((D.total - D.totalPrev) / D.totalPrev * 100);
  return pct === 0 ? 'Igual que el mes anterior' : `${pct > 0 ? '▲' : '▼'} ${Math.abs(pct)} % vs. ${monthName(D.ym - 1, false).toLowerCase()}`;
}

/* ================= PANTALLA ================= */
let repYm = null, repHideGan = false;
function openReport(){
  if(repYm == null) repYm = ymOf(new Date());
  const D = monthData(repYm), hoyYm = ymOf(new Date());
  const max = a => Math.max(1, ...a);
  const bars = (list, key, label) => {
    const mx = max(list.map(x => x[key]));
    return list.map((x, i) => `<div style="margin:8px 0">
      <div class="row" style="justify-content:space-between;font-size:14px;gap:8px"><span style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${i+1}. ${esc(x.nombre)}</span><b style="flex:none">${money(x[key])}</b></div>
      <div style="height:10px;border-radius:6px;background:${TC().accSoft};margin-top:4px"><div style="height:10px;border-radius:6px;background:${i===0?TC().acc:TC().accLt};width:${Math.max(3, x[key] / mx * 100)}%"></div></div>
      <div class="muted small">${label(x)}</div></div>`).join('');
  };
  const dmx = max(D.porDia);
  const ganTxt = D.cobertura > 0
    ? `<b>${money(D.gan)}</b><span>${D.cobertura < 0.98 ? `sobre el ${Math.round(D.cobertura*100)} % de lo vendido (falta el costo de algunos productos)` : 'después de pagar la mercadería'}</span>`
    : `<b>—</b><span>Carga lo que te cuesta cada producto para verla</span>`;
  const extra = [D.margen100 != null ? `De cada ${money(100)} que vendiste, te quedaron unos <b>${money(D.margen100)}</b>.` : '', D.diaFuerte ? `Tu día más fuerte de la semana es el <b>${D.diaFuerte}</b>.` : ''].filter(Boolean);
  sheet(`<div class="grab"></div>
    <div class="row" style="align-items:center;justify-content:space-between;margin-bottom:6px">
      <button class="iconbtn" id="rpPrev" aria-label="Mes anterior" style="flex:none;width:48px">◀</button>
      <h2 style="margin:0;text-align:center;flex:1">📊 ${monthName(D.ym)}</h2>
      <button class="iconbtn" id="rpNext" aria-label="Mes siguiente" style="flex:none;width:48px${D.ym >= hoyYm ? ';opacity:.3" disabled' : '"'}>▶</button>
    </div>
    ${!D.vend.length && !D.cot.length ? `<div class="empty"><div class="e">📭</div>No hay ventas ni cotizaciones en este mes.</div>` : `
    <div class="statgrid">
      <div class="stat wide big"><span>Vendido en el mes</span><b>${money(D.total)}</b><span>${D.vend.length} ${D.vend.length===1?'venta':'ventas'}${cambioTxt(D) ? ' · ' + cambioTxt(D) : ''}</span></div>
      <div class="stat light"><span>Te dejó (ganancia)</span>${ganTxt}</div>
      <div class="stat light"><span>Cobrado en el mes</span><b>${money(D.cobrado)}</b><span>${D.deben > 0.004 ? `te deben ${money(D.deben)} de este mes` : 'todo lo vendido está cobrado'}</span></div>
      <div class="stat light"><span>Venta promedio</span><b>${money(D.ticket)}</b><span>por cada venta</span></div>
      <div class="stat light"><span>Cotizaste</span><b>${money(D.cotTotal)}</b><span>${D.cot.length} ${D.cot.length===1?'cotización':'cotizaciones'}</span></div>
      <div class="stat light wide"><span>Cotizaciones vendidas</span><b>${D.cot.length ? `${D.vendidasDeCot} de ${D.cot.length}` : '—'}</b><span>${D.cot.length ? `${Math.round(D.cierre * 100)} % de lo cotizado` : 'sin cotizaciones'}</span></div>
    </div>
    ${extra.length ? `<div class="note blue" style="margin-top:12px">💡 <span>${extra.join(' ')}</span></div>` : ''}
    ${D.total ? `<h3 style="margin:18px 0 6px">📈 Ventas de cada día</h3>
    <div style="display:flex;align-items:flex-end;gap:2px;height:110px;padding:6px 0;border-bottom:2px solid #F1E4D3">${D.porDia.map((v,i) => `<div title="${i+1}: ${money(v)}" style="flex:1;border-radius:3px 3px 0 0;background:${v===D.mejorDia.v&&v?TC().acc:TC().accLt};height:${v ? Math.max(4, v/dmx*100) : 0}%"></div>`).join('')}</div>
    <div class="row muted small" style="justify-content:space-between"><span>1</span><span>${Math.ceil(D.porDia.length/2)}</span><span>${D.porDia.length}</span></div>
    ${D.mejorDia.v ? `<p class="muted small" style="margin:4px 0 0">Tu mejor día fue el ${D.mejorDia.d}: ${money(D.mejorDia.v)}.</p>` : ''}
    <h3 style="margin:18px 0 0">👑 Clientes que más compraron</h3>
    ${bars(D.clientes.slice(0,5), 'monto', x => `${x.n} ${x.n===1?'compra':'compras'}`)}
    <h3 style="margin:18px 0 0">🏆 Productos más vendidos</h3>
    ${bars(D.productos.slice(0,5), 'monto', x => `${fmtIn(x.cant)} ${x.cant===1?'unidad':'unidades'}${x.conCosto ? ` · te dejó ${money(x.gan)}` : ''}`)}
    ${D.desc ? `<p class="muted small" style="margin:12px 0 0">Diste ${money(D.desc)} en descuentos este mes.</p>` : ''}` : ''}
    <h3 style="margin:20px 0 8px">⬇️ Descargar</h3>
    <div class="grid2" style="grid-template-columns:1fr 1fr 1fr">
      <button class="btn ghost" id="rpImg">🖼️ Imagen</button>
      <button class="btn ghost" id="rpPdf">📄 PDF</button>
      <button class="btn ghost" id="rpXls">📊 Excel</button>
    </div>
    ${D.cobertura > 0 ? `<label class="switch" style="margin-top:10px"><span>Mostrar la ganancia en la imagen y el PDF</span><input type="checkbox" id="rpGan"${repHideGan ? '' : ' checked'}></label>` : ''}
    <p class="muted small" style="margin:8px 0 0">La imagen y el PDF son este resumen. El Excel trae además cada venta, cliente y producto, para sacar tus cuentas.</p>`}
    <div class="btns"><button class="btn dark" id="rpOk">Cerrar</button></div>`);
  $('#sheet').onchange = e => { if(e.target.id === 'rpGan') repHideGan = !e.target.checked; };
  $('#sheet').onclick = async e => {
    const id = e.target.closest('button') && e.target.closest('button').id;
    if(id === 'rpPrev'){ repYm--; openReport(); }
    else if(id === 'rpNext' && repYm < hoyYm){ repYm++; openReport(); }
    else if(id === 'rpOk') closeSheet();
    else if(id === 'rpImg') descargarImagen(D);
    else if(id === 'rpPdf') descargarPdf(D);
    else if(id === 'rpXls') descargarExcel(D);
  };
}

/* ================= COMPARTIR O DESCARGAR ================= */
const slug = t => norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mes';
async function shareFile(blob, name, type, msg){
  const file = new File([blob], name, {type});
  if(/android|iphone|ipad/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({files:[file]})){
    try { await navigator.share({files:[file], title:name}); return; } catch(e){ if(e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(msg);
}

/* ================= IMAGEN ================= */
async function reportCanvas(D){
  try { await document.fonts.ready; } catch(e){}
  const W = 1080, P = 64, c = document.createElement('canvas'), ctx = c.getContext('2d');
  const F = (w, s, f='Inter') => `${w} ${s}px ${f}, system-ui, sans-serif`;
  const topC = D.clientes.slice(0,5), topP = D.productos.slice(0,5);
  const RH = 118;
  const H = 300 + 470 + (D.total ? 500 : 0) + (topC.length ? 140 + topC.length * RH : 0) + (topP.length ? 140 + topP.length * RH : 0) + 120;
  c.width = W; c.height = H;
  ctx.fillStyle = TC().cream; ctx.fillRect(0, 0, W, H);
  // encabezado
  ctx.fillStyle = TC().slate; ctx.fillRect(0, 0, W, 250);
  ctx.fillStyle = TC().acc; ctx.beginPath(); ctx.arc(W - 40, 30, 150, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = TC().accLt; ctx.font = F(800, 26, 'Poppins'); ctx.fillText((S.cfg.negocio || 'Mi negocio').toUpperCase().slice(0, 40), P, 100);
  ctx.fillStyle = '#fff'; ctx.font = F(800, 60, 'Poppins'); ctx.fillText(`Reporte de ${monthName(D.ym, false).toLowerCase()}`, P, 172);
  ctx.fillStyle = '#CBD5E1'; ctx.font = F(500, 28); ctx.fillText(String(Math.floor(D.ym / 12)), P, 216);
  // tarjetas
  let y = 300;
  const card = (x, yy, w, h, dark, t1, big, t2) => {
    ctx.fillStyle = dark ? TC().slate : '#fff'; roundRect(ctx, x, yy, w, h, 28); ctx.fill();
    ctx.fillStyle = dark ? '#CBD5E1' : '#64748B'; ctx.font = F(600, 26); ctx.fillText(t1, x + 32, yy + 52);
    ctx.fillStyle = dark ? TC().accLt : TC().slate; ctx.font = F(800, dark ? 72 : 46, 'Poppins'); ctx.fillText(big, x + 32, yy + (dark ? 136 : 112));
    if(t2){ ctx.fillStyle = dark ? '#E2E8F0' : '#64748B'; ctx.font = F(500, 24); wrapText(ctx, t2, w - 64).slice(0,2).forEach((t,i) => ctx.fillText(t, x + 32, yy + (dark ? 178 : 152) + i * 30)); }
  };
  const cw = (W - P*2 - 24) / 2;
  card(P, y, W - P*2, 210, true, 'Vendido en el mes', money(D.total), `${D.vend.length} ${D.vend.length===1?'venta':'ventas'}${cambioTxt(D) ? '  ·  ' + cambioTxt(D) : ''}`);
  y += 234;
  const verGan = D.cobertura > 0 && !repHideGan;
  if(verGan) card(P, y, cw, 210, false, 'Te dejó (ganancia)', money(D.gan), D.margen100 != null ? `${money(D.margen100)} de cada ${money(100)} vendidos` : '');
  else card(P, y, cw, 210, false, 'Cotizaciones vendidas', D.cot.length ? `${D.vendidasDeCot} de ${D.cot.length}` : '—', D.cot.length ? `${Math.round(D.cierre * 100)} % de lo cotizado` : '');
  card(P + cw + 24, y, cw, 210, false, 'Venta promedio', money(D.ticket), verGan && D.cot.length ? `${D.vendidasDeCot} de ${D.cot.length} cotizaciones se vendieron` : (D.diaFuerte ? `Día más fuerte: ${D.diaFuerte}` : ''));
  y += 260;
  // ventas por día
  if(D.total){
    ctx.fillStyle = TC().slate; ctx.font = F(800, 34, 'Poppins'); ctx.fillText('Ventas de cada día', P, y + 10);
    const gx = P, gy = y + 50, gw = W - P*2, gh = 260, n = D.porDia.length, bw = gw / n, mx = Math.max(1, ...D.porDia);
    ctx.fillStyle = '#fff'; roundRect(ctx, gx - 16, gy - 16, gw + 32, gh + 80, 24); ctx.fill();
    D.porDia.forEach((v, i) => { if(!v) return; const h = Math.max(6, v / mx * (gh - 20)); ctx.fillStyle = v === D.mejorDia.v ? TC().acc : TC().accLt; roundRect(ctx, gx + i * bw + 3, gy + gh - h, bw - 6, h, 6); ctx.fill(); });
    ctx.fillStyle = '#E8DCCB'; ctx.fillRect(gx, gy + gh, gw, 3);
    ctx.fillStyle = '#64748B'; ctx.font = F(500, 22); ctx.textAlign = 'center';
    [1, 5, 10, 15, 20, 25, n].forEach(d => ctx.fillText(String(d), gx + (d - 0.5) * bw, gy + gh + 36));
    ctx.textAlign = 'left';
    if(D.mejorDia.v){ ctx.fillStyle = TC().acc2; ctx.font = F(700, 26); ctx.fillText(`Mejor día: el ${D.mejorDia.d}, con ${money(D.mejorDia.v)}${D.diaFuerte ? ` · los ${D.diaFuerte.endsWith('s') ? D.diaFuerte : D.diaFuerte + 's'} vendes más` : ''}`, gx, gy + gh + 118); }
    y += 500;
  }
  const ranking = (titulo, list, sub) => {
    if(!list.length) return;
    ctx.fillStyle = TC().slate; ctx.font = F(800, 34, 'Poppins'); ctx.fillText(titulo, P, y + 10); y += 40;
    ctx.fillStyle = '#fff'; roundRect(ctx, P - 16, y, W - P*2 + 32, list.length * RH + 24, 24); ctx.fill(); y += 24;
    const mx = Math.max(1, ...list.map(x => x.monto));
    list.forEach((x, i) => {
      ctx.fillStyle = TC().slate; ctx.font = F(700, 28);
      const name = wrapText(ctx, `${i+1}. ${x.nombre}`, W - P*2 - 260)[0];
      ctx.fillText(name, P + 8, y + 40);
      ctx.textAlign = 'right'; ctx.font = F(800, 28, 'Poppins'); ctx.fillText(money(x.monto), W - P - 8, y + 40); ctx.textAlign = 'left';
      ctx.fillStyle = TC().accSoft; roundRect(ctx, P + 8, y + 56, W - P*2 - 16, 14, 7); ctx.fill();
      ctx.fillStyle = i === 0 ? TC().acc : TC().accLt; roundRect(ctx, P + 8, y + 56, Math.max(14, (W - P*2 - 16) * x.monto / mx), 14, 7); ctx.fill();
      ctx.fillStyle = '#64748B'; ctx.font = F(500, 22); ctx.fillText(sub(x), P + 8, y + 98);
      y += RH;
    });
    y += 70;
  };
  ranking('Clientes que más compraron', topC, x => `${x.n} ${x.n===1?'compra':'compras'}`);
  ranking('Productos más vendidos', topP, x => `${fmtIn(x.cant)} ${x.cant===1?'unidad':'unidades'}${x.conCosto && !repHideGan ? ` · te dejó ${money(x.gan)}` : ''}`);
  ctx.fillStyle = '#94A3B8'; ctx.font = F(500, 22); ctx.textAlign = 'center';
  ctx.fillText(`Hecho con TeLoCotizo · ${new Date().toLocaleDateString('es', {day:'numeric', month:'long', year:'numeric'})}`, W/2, H - 50);
  ctx.textAlign = 'left';
  return c;
}
async function descargarImagen(D){
  toast('Armando la imagen…');
  const cv = await reportCanvas(D);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  shareFile(blob, `reporte-${slug(monthName(D.ym))}.png`, 'image/png', 'Imagen descargada ✔');
}

/* ================= PDF (la misma imagen, en una hoja) ================= */
async function descargarPdf(D){
  toast('Armando el PDF…');
  const cv = await reportCanvas(D);
  const jpg = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92))).arrayBuffer());
  const pw = 595, ph = Math.round(595 * cv.height / cv.width);
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; add(`${n} 0 obj\n`); body(); add('\nendobj\n'); };
  const draw = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => add('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  obj(4, () => { add(`<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); add(jpg); add('\nendstream'); });
  obj(5, () => add(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`));
  const xref = len;
  add(`xref\n0 6\n0000000000 65535 f \n${[1,2,3,4,5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  shareFile(new Blob(parts, {type:'application/pdf'}), `reporte-${slug(monthName(D.ym))}.pdf`, 'application/pdf', 'PDF descargado ✔');
}

/* ================= EXCEL (.xlsx armado a mano, sin librerías) ================= */
const CRC_T = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b){ let c = 0xFFFFFFFF; for(let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStore(files){ // [{name, data(string)}] → Blob .zip sin compresión
  const enc = new TextEncoder(), out = [], cen = []; let off = 0;
  const u16 = v => [v & 255, (v >> 8) & 255], u32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255];
  files.forEach(f => {
    const name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
    const head = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)];
    out.push(new Uint8Array(head), name, data);
    cen.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
    off += head.length + name.length + data.length;
  });
  const cenLen = cen.reduce((a,b) => a + b.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cenLen), ...u32(off), ...u16(0)]);
  return new Blob([...out, ...cen, end], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const xesc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
function colL(i){ let s = ''; i++; while(i){ const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
// celdas: número → número con formato de plata (estilo 2) o entero (0); texto → texto; {h:'x'} → encabezado en negrita (estilo 1)
function sheetXml(rows, widths){
  const cell = (v, r, c) => {
    const ref = colL(c) + (r + 1);
    if(v && typeof v === 'object' && 'h' in v) return `<c r="${ref}" s="1" t="inlineStr"><is><t>${xesc(v.h)}</t></is></c>`;
    if(v && typeof v === 'object' && 'm' in v) return `<c r="${ref}" s="2"><v>${Math.round(num(v.m) * 100) / 100}</v></c>`;
    if(typeof v === 'number' && isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
    if(v === '' || v == null) return '';
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;
  };
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
    + (widths ? `<cols>${widths.map((w,i) => `<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '')
    + `<sheetData>${rows.map((row, r) => `<row r="${r+1}">${row.map((v, c) => cell(v, r, c)).join('')}</row>`).join('')}</sheetData></worksheet>`;
}
function descargarExcel(D){
  const M = v => ({m:v}), Hh = t => ({h:t});
  const resumen = [
    [Hh(`${S.cfg.negocio || 'Mi negocio'} · Reporte de ${monthName(D.ym).toLowerCase()}`)], [],
    [Hh('Dato'), Hh('Valor')],
    ['Vendido en el mes', M(D.total)],
    ['Cantidad de ventas', D.vend.length],
    ['Venta promedio', M(D.ticket)],
    ['Ganancia (te dejó)', D.cobertura > 0 ? M(D.gan) : 'Carga tus costos para verla'],
    ['Ganancia calculada sobre', D.cobertura > 0 ? `${Math.round(D.cobertura*100)} % de lo vendido` : ''],
    ['Cobrado en el mes', M(D.cobrado)],
    ['Te deben de las ventas del mes', M(D.deben)],
    ['Descuentos dados', M(D.desc)],
    ['Cotizaciones hechas', D.cot.length],
    ['Monto cotizado', M(D.cotTotal)],
    ['Cotizaciones vendidas', D.cot.length ? `${D.vendidasDeCot} de ${D.cot.length} (${Math.round(D.cierre * 100)} %)` : ''],
    ['De cada 100 vendidos te quedaron', D.margen100 != null ? M(D.margen100) : ''],
    ['Día más fuerte de la semana', D.diaFuerte || ''],
    ['Vendido el mes anterior', M(D.totalPrev)],
    ['Moneda', `${S.cfg.monedaCode || ''} (${cur()})`]
  ];
  const ventas = [[Hh('Fecha'), Hh('N.º'), Hh('Cliente'), Hh('Productos'), Hh('Subtotal'), Hh('Descuento'), Hh('Total'), Hh('Pagado'), Hh('Debe'), Hh('Ganancia'), Hh('Mayorista')]]
    .concat(D.vend.map(o => { const g = ganOf(o); return [new Date(o.fechaVenta).toLocaleDateString('es', {day:'2-digit', month:'2-digit', year:'numeric'}), o.num, o.cliente || 'Sin nombre',
      o.lineas.map(l => `${fmtIn(l.cant)} × ${l.nombre}`).join(' · '), M(o.subtotal), M(o.desc), M(o.total), M(pagado(o)), saldoOf(o) > 0.004 ? M(saldoOf(o)) : '', g.conCosto ? M(g.gan) : '', o.may ? 'Sí' : '']; }));
  const clientes = [[Hh('Cliente'), Hh('Compras'), Hh('Total comprado'), Hh('Promedio por compra')]]
    .concat(D.clientes.map(c => [c.nombre, c.n, M(c.monto), M(c.monto / c.n)]));
  const productos = [[Hh('Producto'), Hh('Unidades'), Hh('Vendido'), Hh('Ganancia')]]
    .concat(D.productos.map(p => [p.nombre, p.cant, M(p.monto), p.conCosto ? M(p.gan) : '']));
  const dias = [[Hh('Día'), Hh('Vendido')]].concat(D.porDia.map((v, i) => [i + 1, M(v)]));
  const hojas = [['Resumen', resumen, [38, 26]], ['Ventas', ventas, [12, 7, 24, 50, 13, 12, 13, 13, 13, 13, 10]], ['Clientes', clientes, [28, 10, 16, 18]], ['Productos', productos, [34, 10, 14, 14]], ['Por día', dias, [8, 14]]];
  const files = [
    {name:'[Content_Types].xml', data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((h,i) => `<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`},
    {name:'_rels/.rels', data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml', data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${hojas.map((h,i) => `<sheet name="${h[0]}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`},
    {name:'xl/_rels/workbook.xml.rels', data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((h,i) => `<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/styles.xml', data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1E293B"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="4" applyNumberFormat="1"/></cellXfs></styleSheet>`}
  ].concat(hojas.map((h,i) => ({name:`xl/worksheets/sheet${i+1}.xml`, data: sheetXml(h[1], h[2])})));
  shareFile(zipStore(files), `reporte-${slug(monthName(D.ym))}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Excel descargado ✔');
}

/* ================= BOTONES ================= */
document.addEventListener('click', e => {
  if(e.target.closest('#openReport')){ repYm = ymOf(new Date()); openReport(); }
});
