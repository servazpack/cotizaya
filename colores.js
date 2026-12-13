// TeLoCotizo · el color de la app: lo elige cada tienda y también tiñe el reporte y la cotización con logo
'use strict';
const PALETAS = {
  naranja: {n:'Naranja', slate:'#1E293B', slate2:'#334155', acc:'#F97316', acc2:'#EA580C', accSoft:'#FFEDD5', accText:'#7C2D12', accLt:'#FDBA74', cream:'#FFF8EF', line:'#EADFCB', tint:'#FFF1E2', edge:'#F3E8D6', pale:'#FFFCF7'},
  verde:   {n:'Verde',   slate:'#123B36', slate2:'#1E524B', acc:'#0F766E', acc2:'#0B5E57', accSoft:'#CCEFE9', accText:'#134E4A', accLt:'#86E3D4', cream:'#F4FAF8', line:'#CFE3DE', tint:'#E3F4F1', edge:'#DCEBE7', pale:'#FAFDFC'},
  azul:    {n:'Azul',    slate:'#172554', slate2:'#24377A', acc:'#2563EB', acc2:'#1D4ED8', accSoft:'#DBEAFE', accText:'#1E3A8A', accLt:'#A5CBFE', cream:'#F6F9FF', line:'#D3DFF3', tint:'#E8F0FE', edge:'#DFE8F7', pale:'#FBFDFF'},
  rosa:    {n:'Rosa',    slate:'#4A1533', slate2:'#6A2149', acc:'#D61F69', acc2:'#B0185A', accSoft:'#FCE1EE', accText:'#831843', accLt:'#F9B4D6', cream:'#FFF7FA', line:'#F0D3E0', tint:'#FDEBF3', edge:'#F6E0EA', pale:'#FFFCFD'},
  lila:    {n:'Lila',    slate:'#2E1A5E', slate2:'#47298A', acc:'#7C3AED', acc2:'#6D28D9', accSoft:'#EDE4FE', accText:'#4C1D95', accLt:'#CDBDFD', cream:'#FAF7FF', line:'#E0D5F3', tint:'#F2EBFE', edge:'#EAE1F8', pale:'#FDFBFF'},
  grafito: {n:'Grafito', slate:'#1F2937', slate2:'#374151', acc:'#4B5A6E', acc2:'#374151', accSoft:'#E2E8F0', accText:'#1F2937', accLt:'#CBD5E1', cream:'#F7F9FB', line:'#D5DCE5', tint:'#EEF2F6', edge:'#E2E8F0', pale:'#FDFEFE'}
};
const TC = () => PALETAS[S.cfg.color] || PALETAS.naranja;
function aplicarColor(){
  const p = TC(), r = document.documentElement.style;
  Object.keys(p).forEach(k => { if(k !== 'n') r.setProperty('--' + k, p[k]); });
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.content = p.slate;
}
function coloresHtml(){
  return `<div class="cols" role="group" aria-label="Color de la app">${Object.entries(PALETAS).map(([k,p]) => `<button type="button" data-color="${k}" aria-pressed="${TC() === p}"><i style="background:linear-gradient(90deg,${p.slate} 50%,${p.acc} 50%)"></i>${p.n}</button>`).join('')}</div>`;
}
// Un solo lugar para el toque: sirve en la bienvenida y en Ajustes
document.addEventListener('click', e => {
  const b = e.target.closest('[data-color]'); if(!b) return;
  S.cfg.color = b.dataset.color; save(); aplicarColor();
  document.querySelectorAll('[data-color]').forEach(x => x.setAttribute('aria-pressed', x.dataset.color === S.cfg.color));
});
