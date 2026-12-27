// Tegnene ligger i browserens IndexedDB: kun på denne enhed.
let dbp;
const open = () => (dbp ||= new Promise((ok, fail) => {
  const r = indexedDB.open('tegnsprog-til-tale', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('signs', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => fail(r.error);
}));
async function run(mode, fn) {
  const tx = (await open()).transaction('signs', mode);
  const req = fn(tx.objectStore('signs'));
  return new Promise((ok, fail) => {
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}
export const loadSigns = () => run('readonly', (s) => s.getAll());
export const saveSign = (sign) => run('readwrite', (s) => s.put(sign));
export const deleteSign = (id) => run('readwrite', (s) => s.delete(id));
