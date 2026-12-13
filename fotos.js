// TeLoCotizo · Fotos grandes: se guardan aparte (IndexedDB) para que el catálogo salga nítido sin llenar la memoria
'use strict';

/* Cada producto guarda p.foto (chica, para las listas) y p.fotoHD (el nombre de la foto grande en IndexedDB).
   Si la foto grande no está o el celular no deja guardarla, se usa la chica: nada se rompe. */
const fotoPend = {}; // elegidas en el editor, todavía sin guardar
let fotoDbP = null;
function fotoDb(){
  if(!fotoDbP){
    fotoDbP = new Promise((res, rej) => {
      const r = indexedDB.open('cotizaya-fotos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fotos');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('bloqueada'));
    });
    fotoDbP.catch(() => { fotoDbP = null; });
  }
  return fotoDbP;
}
async function fotoTx(modo, fn){ // fn recibe el almacén y devuelve un pedido (o nada)
  const db = await fotoDb();
  return new Promise((res, rej) => {
    const tx = db.transaction('fotos', modo), rq = fn(tx.objectStore('fotos'));
    tx.oncomplete = () => res(rq ? rq.result : undefined); tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
async function fotoGrande(p){ // la mejor foto que haya del producto
  if(p.fotoHD){
    if(fotoPend[p.fotoHD]) return fotoPend[p.fotoHD];
    try { const d = await fotoTx('readonly', s => s.get(p.fotoHD)); if(d) return d; } catch(e){}
  }
  return p.foto || '';
}
async function elegirFoto(p, file){
  const chica = await resizeImage(file), grande = await resizeImage(file, 1080, 'image/jpeg', .82);
  p.foto = chica; p.fotoHD = 'f' + uid(); fotoPend[p.fotoHD] = grande;
}
async function guardarFoto(p){ // al guardar el producto
  const k = p.fotoHD, d = k && fotoPend[k];
  if(d){
    try { await fotoTx('readwrite', s => s.put(d, k)); delete fotoPend[k]; }
    catch(e){ console.warn('foto grande sin guardar', e); } // queda la chica
    if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  await limpiarFotos();
}
async function limpiarFotos(){ // borra las que ya no usa ningún producto
  try {
    const usadas = new Set(S.productos.map(p => p.fotoHD).filter(Boolean));
    const ks = await fotoTx('readonly', s => s.getAllKeys()), sobran = ks.filter(k => !usadas.has(k));
    if(sobran.length) await fotoTx('readwrite', s => { sobran.forEach(k => s.delete(k)); });
  } catch(e){}
}
async function fotosParaRespaldo(){
  const out = {};
  for(const p of S.productos){ if(!p.fotoHD) continue; try { const d = await fotoTx('readonly', s => s.get(p.fotoHD)); if(d) out[p.fotoHD] = d; } catch(e){} }
  return out;
}
async function fotosDeRespaldo(fotos){
  const ks = Object.keys(fotos || {}).filter(k => /^data:image\//.test(fotos[k]));
  if(ks.length) await fotoTx('readwrite', s => { ks.forEach(k => s.put(fotos[k], k)); });
  await limpiarFotos();
}
