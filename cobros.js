// TeLoCotizo · Cobros: lo que te pagaron, lo que te deben y a quién cobrarle hoy
'use strict';

/* ================= DATOS =================
   Cada venta guarda o.pagos = [{id, monto, fecha}] y o.cobrarEl = 'AAAA-MM-DD' (cuándo paga el resto).
   Las ventas viejas, sin o.pagos, se toman como pagadas completas. */
function pagado(o){
  if(o.estado !== 'vendido') return 0;
  if(!Array.isArray(o.pagos)) return num(o.total);
  return r2(o.pagos.reduce((a,p) => a + num(p.monto), 0));
}
function saldoOf(o){ return o.estado === 'vendido' ? Math.max(0, r2(num(o.total) - pagado(o))) : 0; }
function debe(o){ return saldoOf(o) > 0.004; }
// días que faltan para una fecha 'AAAA-MM-DD' (negativo = atrasado)
function diasHasta(s){ return Math.round((new Date(s + 'T12:00:00') - new Date(dkey() + 'T12:00:00')) / 86400000); }
function venceHoy(o){ return !!o.cobrarEl && diasHasta(o.cobrarEl) <= 0; }
function porCobrar(){
  return S.cots.filter(debe).sort((a,b) => {
    const x = a.cobrarEl || '9999', y = b.cobrarEl || '9999';
    return x !== y ? (x < y ? -1 : 1) : (a.fechaVenta < b.fechaVenta ? -1 : 1);
  });
}
function venceTxt(o){
  if(!o.cobrarEl) return {t:`vendido ${agoTxt(o.fechaVenta)}`, c:''};
  const n = diasHasta(o.cobrarEl);
  if(n < 0) return {t:`atrasado ${-n === 1 ? '1 día' : -n + ' días'}`, c:'#B91C1C'};
  if(n === 0) return {t:'cobrar hoy', c:'#B45309'};
  if(n === 1) return {t:'paga mañana', c:''};
  return {t:`paga el ${fmtDate(o.cobrarEl)}`, c:''};
}
function deudaCliente(id){ return r2(S.cots.filter(o => o.clienteId === id).reduce((a,o) => a + saldoOf(o), 0)); }
function cobroMsg(o){
  const t = String(S.cfg.cobro || DEF_CFG.cobro).replace(/\{saldo\}/gi, money(saldoOf(o)));
  return fillTpl(t, {nombre:firstName(o.cliente), total:money(o.total)});
}
function anotarPago(o, monto){
  monto = Math.min(r2(monto), saldoOf(o));
  if(!(monto > 0)) return false;
  if(!Array.isArray(o.pagos)) o.pagos = [];
  o.pagos.push({id:'p' + uid(), monto, fecha:new Date().toISOString()});
  if(!debe(o)) o.cobrarEl = null;
  return true;
}
function refrescarTodo(){ renderHoy(); renderHistorial(); renderClientes(); }

/* ================= AL VENDER: ¿CUÁNTO TE PAGÓ? ================= */
function askPago(o, after){
  const tot = num(o.total), ant = num(o.anticipo);
  const fechas = [];
  if(o.entrega && diasHasta(o.entrega) >= 0) fechas.push([o.entrega, `Al entregar (${fmtDate(o.entrega)})`]);
  fechas.push([dkey(addDays(new Date().toISOString(), 1)), 'Mañana'], [dkey(addDays(new Date().toISOString(), 7)), 'En una semana'], ['', 'Sin fecha']);
  sheet(`<div class="grab"></div><h2>💰 ¿Cuánto te pagó?</h2>
    <p class="muted" style="margin:0">Venta de <b>${money(tot)}</b>${o.cliente ? ` a ${esc(o.cliente)}` : ''}. Así sabes cuánto te deben.</p>
    ${has('stock') && o.stockAplicado ? (n => n.length ? `<div class="note" style="margin-top:10px;background:#FEF3C7;color:#92400E">📦 <span>Vendiste más de lo que tenías anotado: ${n.map(p => `<b>${esc(p.nombre)}</b> (${fmtIn(num(p.stock))})`).join(', ')}. Revísalo en Productos → Stock.</span></div>` : '')([...new Set(o.lineas.map(l => l.pid))].map(product).filter(p => p && p.stockOn && num(p.stock) < 0)) : ''}
    <div class="btns" id="pgOpts">
      <button class="btn" data-pg="todo">✅ Todo · ${money(tot)}</button>
      ${ant > 0 && ant < tot ? `<button class="btn ghost" data-pg="ant">Dejó el anticipo · ${money(ant)}</button>` : ''}
      <button class="btn ghost" data-pg="parte">Una parte</button>
      <button class="btn ghost" data-pg="nada">Nada todavía</button>
    </div>
    <div id="pgMas" style="display:none">
      <div id="pgParte" style="display:none"><label class="f" for="pgMonto">¿Cuánto te pagó?</label><input class="in" id="pgMonto" inputmode="decimal" placeholder="Ej.: ${fmtIn(Math.round(tot / 2))}" autocomplete="off"></div>
      <label class="f">¿Cuándo te paga el resto?</label>
      <div class="chips wrap" id="pgFechas">${fechas.map(([v,t], i) => `<button class="chip${i===0?' on':''}" data-fe="${v}">${t}</button>`).join('')}</div>
      <input class="in" type="date" id="pgDate" value="${fechas[0][0]}" style="margin-top:8px">
      <div class="btns"><button class="btn dark" id="pgOk">Listo</button></div>
    </div>`, {onClose: after, alSalir: () => toast('Quedó como pagada. Si te deben algo, cámbialo en Historial, en Pagos.')});
  let modo = '';
  $('#sheet').onclick = e => {
    const op = e.target.closest('[data-pg]');
    if(op){
      modo = op.dataset.pg;
      if(modo === 'todo'){ o.pagos = [{id:'p' + uid(), monto:tot, fecha:new Date().toISOString()}]; o.cobrarEl = null; save(); closeSheet(); toast(`¡Venta anotada! ${money(tot)} 🎉`); return; }
      $$('#pgOpts .btn').forEach(b => { b.classList.toggle('dark', b === op); b.classList.toggle('ghost', b !== op); });
      $('#pgMas').style.display = ''; $('#pgParte').style.display = modo === 'parte' ? '' : 'none';
      if(modo === 'parte') setTimeout(() => $('#pgMonto').focus(), 50);
      return;
    }
    const fe = e.target.closest('[data-fe]');
    if(fe){ $$('#pgFechas .chip').forEach(c => c.classList.toggle('on', c === fe)); $('#pgDate').value = fe.dataset.fe; return; }
    if(e.target.id === 'pgOk'){
      let m = modo === 'ant' ? ant : modo === 'parte' ? num($('#pgMonto').value, NaN) : 0;
      if(modo === 'parte' && !(m > 0)){ toast('Escribe cuánto te pagó'); return; }
      if(m >= tot){ o.pagos = [{id:'p' + uid(), monto:tot, fecha:new Date().toISOString()}]; o.cobrarEl = null; save(); closeSheet(); toast(`¡Venta anotada! ${money(tot)} 🎉`); return; }
      o.pagos = m > 0 ? [{id:'p' + uid(), monto:r2(m), fecha:new Date().toISOString()}] : [];
      o.cobrarEl = $('#pgDate').value || null;
      save(); closeSheet();
      toast(`Venta anotada. Te debe ${money(saldoOf(o))}${o.cobrarEl ? ` · te aviso el ${fmtDate(o.cobrarEl)}` : ''}.`);
    }
  };
}

/* ================= HOJA DE COBRO DE UNA VENTA ================= */
function openPagos(o, after){
  const draw = () => {
    const pg = Array.isArray(o.pagos) ? o.pagos : null, sal = saldoOf(o);
    sheet(`<div class="grab"></div><h2>💰 Cobro${o.cliente ? ' · ' + esc(o.cliente) : ''}</h2>
      <p class="muted small" style="margin:0 0 10px">Venta n.º ${o.num} del ${fmtDate(o.fechaVenta || o.fecha)}</p>
      <div class="statgrid">
        <div class="stat light"><span>Total</span><b>${money(o.total)}</b></div>
        <div class="stat light"><span>Te pagó</span><b>${money(pagado(o))}</b></div>
        <div class="stat wide ${sal > 0 ? '' : 'light'}"><span>${sal > 0 ? 'Te debe' : 'Estado'}</span><b>${sal > 0 ? money(sal) : '✅ Pagado'}</b>${sal > 0 ? `<span>${venceTxt(o).t}</span>` : ''}</div>
      </div>
      ${pg && pg.length ? `<h3 style="margin-top:16px">Pagos</h3>${pg.map(p => `<div class="todo"><div class="grow"><div class="t1">${money(p.monto)}</div><div class="t2">${fmtDate(p.fecha)} · ${agoTxt(p.fecha)}</div></div><button class="iconbtn" data-delp="${esc(p.id)}" aria-label="Borrar pago" style="height:40px;width:40px;min-width:40px">✕</button></div>`).join('')}` : ''}
      ${sal > 0 ? `
        <label class="f" for="ppM">Anotar un pago</label>
        <div style="display:flex;gap:8px"><input class="in" id="ppM" inputmode="decimal" value="${fmtIn(sal)}" autocomplete="off" style="flex:1;min-width:0"><button class="btn" id="ppOk" style="flex:none;width:auto;padding:0 22px">Anotar</button></div>
        <label class="f" for="ppD">¿Cuándo te paga el resto?</label>
        <input class="in" type="date" id="ppD" value="${esc(o.cobrarEl || '')}">
        <div class="btns"><button class="btn wa" id="ppWa">💬 Recordarle por WhatsApp</button></div>` : ''}
      <div class="btns"><button class="btn dark" id="ppClose">Cerrar</button></div>`, {onClose: after || refrescarTodo});
  };
  draw();
  const el = $('#sheet');
  el.onchange = e => { if(e.target.id === 'ppD'){ o.cobrarEl = e.target.value || null; save(); toast(o.cobrarEl ? `Te aviso el ${fmtDate(o.cobrarEl)}` : 'Sin fecha de cobro'); } };
  el.onclick = e => {
    const id = e.target.id;
    if(id === 'ppClose') return closeSheet();
    if(id === 'ppOk'){
      const m = num($('#ppM').value, NaN);
      if(!(m > 0)){ toast('Escribe cuánto te pagó'); return; }
      const sal = saldoOf(o);
      anotarPago(o, m); save(); draw();
      toast(debe(o) ? `Pago anotado. Falta ${money(saldoOf(o))}.` : m > sal + 0.004 ? `Pago anotado. Era ${money(sal)}: quedó pagado ✅` : '¡Cobrado completo! 🎉');
      return;
    }
    if(id === 'ppWa'){ openWa(o.tel, cobroMsg(o)); o.cobroAviso = new Date().toISOString(); save(); return; }
    const dp = e.target.closest('[data-delp]');
    if(dp && confirm('¿Borrar este pago?')){ o.pagos = o.pagos.filter(p => p.id !== dp.dataset.delp); save(); draw(); }
  };
}

/* ================= LISTA COMPLETA ================= */
function cobroRow(o){
  const v = venceTxt(o);
  return `<div class="todo" data-cob="${esc(o.id)}" style="cursor:pointer">
    <div class="avatar">${initials(o.cliente)}</div>
    <div class="grow"><div class="t1">${esc(o.cliente || 'Sin nombre')}</div>
      <div class="t2">Debe <b>${money(saldoOf(o))}</b> de ${money(o.total)}</div>
      <div class="t2"${v.c ? ` style="color:${v.c};font-weight:700"` : ''}>${v.t.charAt(0).toUpperCase() + v.t.slice(1)}</div></div>
    <button class="btn wa sm" data-cb="wa" aria-label="Recordarle por WhatsApp">💬</button>
    <button class="iconbtn" data-cb="pay" aria-label="Anotar pago" title="Anotar pago" style="height:42px;width:42px;min-width:42px">💵</button>
  </div>`;
}
function openCobros(){
  const list = porCobrar();
  if(!list.length){ refrescarTodo(); return; }
  const tot = list.reduce((a,o) => a + saldoOf(o), 0);
  sheet(`<div class="grab"></div><h2>💰 Por cobrar</h2>
    <p class="muted" style="margin:0 0 6px">Te deben <b>${money(tot)}</b> entre ${list.length} ${list.length === 1 ? 'venta' : 'ventas'}.</p>
    <div id="cobAll">${list.map(cobroRow).join('')}</div>
    <div class="btns"><button class="btn dark" id="cobClose">Cerrar</button></div>`, {onClose: refrescarTodo});
  $('#sheet').onclick = e => {
    if(e.target.id === 'cobClose') return closeSheet();
    clickCobro(e, openCobros);
  };
}
function clickCobro(e, volver){
  const row = e.target.closest('[data-cob]'); if(!row) return;
  const o = S.cots.find(x => x.id === row.dataset.cob); if(!o) return;
  const b = e.target.closest('[data-cb]');
  if(b && b.dataset.cb === 'wa'){ openWa(o.tel, cobroMsg(o)); o.cobroAviso = new Date().toISOString(); save(); return; }
  openPagos(o, volver);
}

/* ================= TARJETA EN HOY ================= */
function renderCobros(){
  const card = $('#cobrosCard'); if(!card) return;
  const list = porCobrar();
  card.style.display = list.length ? '' : 'none';
  const hoyN = list.filter(venceHoy).length;
  const dot = $('#todoDot'), n = todos().length + hoyN;
  dot.style.display = n ? '' : 'none'; dot.textContent = n;
  if(!list.length){ $('#cobrosList').innerHTML = ''; return; }
  const tot = list.reduce((a,o) => a + saldoOf(o), 0);
  const MAX = 4;
  $('#cobrosList').innerHTML = `<p class="muted small" style="margin:0 0 4px">Te deben <b>${money(tot)}</b>${hoyN ? ` · <b style="color:#B45309">${hoyN} para cobrar hoy</b>` : ''}.</p>`
    + list.slice(0, MAX).map(cobroRow).join('')
    + (list.length > MAX ? `<button class="btn ghost sm" id="cobVer" style="width:100%;margin-top:6px">Ver las ${list.length}</button>` : '');
}
$('#cobrosList').addEventListener('click', e => {
  if(e.target.id === 'cobVer') return openCobros();
  clickCobro(e, refrescarTodo);
});
if(current === 'hoy') renderHoy();
