/* Archivio sul telefono: IndexedDB, store "commesse" (JSON) e "blob" (foto e tavole) */
'use strict';
const DB=(()=>{let dbp=null;
 function open(){if(dbp)return dbp;dbp=new Promise((res,rej)=>{const r=indexedDB.open('tab-greenhaus',1);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('commesse'))d.createObjectStore('commesse',{keyPath:'id'});if(!d.objectStoreNames.contains('blob'))d.createObjectStore('blob')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});return dbp}
 async function tx(store,mode,fn){const d=await open();return new Promise((res,rej)=>{const t=d.transaction(store,mode),s=t.objectStore(store);let out;const r=fn(s);if(r)r.onsuccess=()=>{out=r.result};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
 return {
  put:c=>tx('commesse','readwrite',s=>s.put(c)),
  get:id=>tx('commesse','readonly',s=>s.get(id)),
  all:()=>tx('commesse','readonly',s=>s.getAll()),
  del:id=>tx('commesse','readwrite',s=>s.delete(id)),
  putBlob:(k,b)=>tx('blob','readwrite',s=>s.put(b,k)),
  getBlob:k=>tx('blob','readonly',s=>s.get(k)),
  delBlob:k=>tx('blob','readwrite',s=>s.delete(k))};
})();
