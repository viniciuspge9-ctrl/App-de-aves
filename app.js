'use strict';
/* App de Aves — PWA com servidor (Supabase).
   Sem login: dados no aparelho (localStorage + IndexedDB), como antes.
   Com login: registros, perfil, feed, seguir, curtidas e comentários vão
   para o Supabase (projeto app-de-aves). A chave abaixo é a chave pública
   "anon" do projeto — pública por desenho, vai embutida no app.
   NUNCA colocar a chave service_role neste arquivo. */

const TOTAL_SPECIES = 1971;
const LS_RECORDS = 'aves_pwa_records_v1';
const LS_PROFILE = 'aves_pwa_profile_v1';
const LS_SYNC_MAP = 'aves_pwa_sync_map_v1';
const NATAL = [-5.7936, -35.2056];

const SUPABASE_URL = 'https://ljwzamnvfqbsfcnfuzhg.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxqd3phbW52ZnFic2ZjbmZ1emhnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5NzczMzksImV4cCI6MjExMzU1MzMzOX0.tbQS07QZTdvvN8FWzOKtEm-neO4_c_6tY8CQeERgvKk';
const FEED_PAGE = 20;
// Login com Google: false por enquanto (OAuth no Google Cloud pendente —
// o Google pediu verificação por selfie e o Vinícius optou por lançar só
// com e-mail). Para ligar: trocar para true e configurar o provedor Google
// no Supabase (Auth → Providers → Google).
const GOOGLE_LOGIN_ENABLED = false;

/* Ícones do marcador do mapa embutidos (data URI): o Leaflet procura as
   imagens em vendor/images/, que não existe no pacote — sem isto o pin do
   mapa aparece quebrado. */
if (typeof window !== 'undefined' && window.L && L.Icon && L.Icon.Default) {
  L.Icon.Default.mergeOptions({
    iconUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABkAAAApCAYAAADAk4LOAAAFgUlEQVR4Aa1XA5BjWRTN2oW17d3YaZtr2962HUzbDNpjszW24mRt28p47v7zq/bXZtrp/lWnXr337j3nPCe85NcypgSFdugCpW5YoDAMRaIMqRi6aKq5E3YqDQO3qAwjVWrD8Ncq/RBpykd8oZUb/kaJutow8r1aP9II0WmLKLIsJyv1w/kqw9Ch2MYdB++12Onxee/QMwvf4/Dk/Lfp/i4nxTXtOoQ4pW5Aj7wpici1A9erdAN2OH64x8OSP9j3Ft3b7aWkTg/Fm91siTra0f9on5sQr9INejH6CUUUpavjFNq1B+Oadhxmnfa8RfEmN8VNAsQhPqF55xHkMzz3jSmChWU6f7/XZKNH+9+hBLOHYozuKQPxyMPUKkrX/K0uWnfFaJGS1QPRtZsOPtr3NsW0uyh6NNCOkU3Yz+bXbT3I8G3xE5EXLXtCXbbqwCO9zPQYPRTZ5vIDXD7U+w7rFDEoUUf7ibHIR4y6bLVPXrz8JVZEql13trxwue/uDivd3fkWRbS6/IA2bID4uk0UpF1N8qLlbBlXs4Ee7HLTfV1j54APvODnSfOWBqtKVvjgLKzF5YdEk5ewRkGlK0i33Eofffc7HT56jD7/6U+qH3Cx7SBLNntH5YIPvODnyfIXZYRVDPqgHtLs5ABHD3YzLuespb7t79FY34DjMwrVrcTuwlT55YMPvOBnRrJ4VXTdNnYug5ucHLBjEpt30701A3Ts+HEa73u6dT3FNWwflY86eMHPk+Yu+i6pzUpRrW7SNDg5JHR4KapmM5Wv2E8Tfcb1HoqqHMHU+uWDD7zg54mz5/2BSnizi9T1Dg4QQXLToGNCkb6tb1NU+QAlGr1++eADrzhn/u8Q2YZhQVlZ5+CAOtqfbhmaUCS1ezNFVm2imDbPmPng5wmz+gwh+oHDce0eUtQ6OGDIyR0uUhUsoO3vfDmmgOezH0mZN59x7MBi++WDL1g/eEiU3avlidO671bkLfwbw5XV2P8Pzo0ydy4t2/0eu33xYSOMOD8hTf4CrBtGMSoXfPLchX+J0ruSePw3LZeK0juPJbYzrhkH0io7B3k164hiGvawhOKMLkrQLyVpZg8rHFW7E2uHOL888IBPlNZ1FPzstSJM694fWr6RwpvcJK60+0HCILTBzZLFNdtAzJaohze60T8qBzyh5ZuOg5e7uwQppofEmf2++DYvmySqGBuKaicF1blQjhuHdvCIMvp8whTTfZzI7RldpwtSzL+F1+wkdZ2TBOW2gIF88PBTzD/gpeREAMEbxnJcaJHNHrpzji0gQCS6hdkEeYt9DF/2qPcEC8RM28Hwmr3sdNyht00byAut2k3gufWNtgtOEOFGUwcXWNDbdNbpgBGxEvKkOQsxivJx33iow0Vw5S6SVTrpVq11ysA2Rp7gTfPfktc6zhtXBBC+adRLshf6sG2RfHPZ5EAc4sVZ83yCN00Fk/4kggu40ZTvIEm5g24qtU4KjBrx/BTTH8ifVASAG7gKrnWxJDcU7x8X6Ecczhm3o6YicvsLXWfh3Ch1W0k8x0nXF+0fFxgt4phz8QvypiwCCFKMqXCnqXExjq10beH+UUA7+nG6mdG/Pu0f3LgFcGrl2s0kNNjpmoJ9o4B29CMO8dMT4Q5ox8uitF6fqsrJOr8qnwNbRzv6hSnG5wP+64C7h9lp30hKNtKdWjtdkbuPA19nJ7Tz3zR/ibgARbhb4AlhavcBebmTHcFl2fvYEnW0ox9xMxKBS8btJ+KiEbq9zA4RthQXDhPa0T9TEe69gWupwc6uBUphquXgf+/FrIjweHQS4/pduMe5ERUMHUd9xv8ZR98CxkS4F2n3EUrUZ10EYNw7BWm9x1GiPssi3GgiGRDKWRYZfXlON+dfNbM+GgIwYdwAAAAASUVORK5CYII=',
    iconRetinaUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADIAAABSCAMAAAAhFXfZAAAC91BMVEVMaXEzeak2f7I4g7g3g7cua5gzeKg8hJo3grY4g7c3grU0gLI2frE0daAubJc2gbQwd6QzeKk2gLMtd5sxdKIua5g1frA2f7IydaM0e6w2fq41fK01eqo3grgubJgta5cxdKI1f7AydaQydaMxc6EubJgvbJkwcZ4ubZkwcJwubZgubJcydqUydKIxapgubJctbJcubZcubJcvbJYubJcvbZkubJctbJctbZcubJg2f7AubJcrbZcubJcubJcua5g3grY0fq8ubJcubJdEkdEwhsw6i88vhswuhcsuhMtBjMgthMsrg8srgss6is8qgcs8i9A9iMYtg8spgcoogMo7hcMngMonf8olfso4gr8kfck5iM8jfMk4iM8he8k1fro7itAgesk2hs8eecgzfLcofssdeMg0hc4cd8g2hcsxeLQbdsgZdcgxeLImfcszhM0vda4xgckzhM4xg84wf8Yxgs4udKsvfcQucqhUndROmdM1fK0wcZ8vb5w0eqpQm9MzeKhXoNVcpdYydKNWn9VZotVKltJFjsIwcJ1Rms9OlslLmtH///8+kc9epdYzd6dbo9VHkMM2f7FHmNBClM8ydqVcpNY9hro3gLM9hLczealQmcw3fa46f7A8gLMxc6I3eagyc6FIldJMl9JSnNRSntNNl9JPnNJFi75UnM9ZodVKksg8kM45jc09e6ZHltFBk883gbRBh7pDk9EwcaBzn784g7dKkcY2i81Om9M7j85Llc81is09g7Q4grY/j9A0eqxKmdFFltBEjcXf6fFImdBCiLxJl9FGlNFBi78yiMxVndEvbpo6js74+vx+psPP3+o/ks5HkcpGmNCjwdZCkNDM3ehYoNJEls+lxNkxh8xHks0+jdC1zd5Lg6r+/v/H2ufz9/o3jM3t8/edvdM/k89Th61OiLBSjbZklbaTt9BfptdjmL1AicBHj8hGk9FAgK1dkLNTjLRekrdClc/k7fM0icy0y9tgp9c4jc2NtM9Dlc8zicxeXZn3AAAAQ3RSTlMAHDdTb4yPA+LtnEQmC4L2EmHqB7XA0d0sr478x4/Yd5i1zOfyPkf1sLVq4Nh3FvjxopQ2/STNuFzUwFIwxKaejILpIBEV9wAABhVJREFUeF6s1NdyFEcYBeBeoQIhRAkLlRDGrhIgY3BJL8CVeKzuyXFzzjkn5ZxzzuScg3PO8cKzu70JkO0LfxdTU//pM9vTu7Xgf6KqOVTb9X7toRrVEfBf1HTVjZccrT/2by1VV928Yty9ZbVuucdz90frG8DBjl9pVApbOstvmMuvVgaNXSfAAd6pGxpy6yxf5ph43pS/4f3uoaGm2rdu72S9xzOvMymkZFq/ptDrk90mhW7e4zl7HLzhxGWPR20xmSxJ/VqldG5m9XhaVOA1DadsNh3Pu5L2N6QtPO/32JpqQBVVk20oy/Pi2s23WEvyfHbe1thadVQttvm7Llf65gGmXK67XtupyoM7HQhmXdLS8oGWJNeOJ3C5fG5XCEJnkez3/oFdsvgJ4l2ANZwhrJKk/7OSXa+3Vw2WJMlKnGkobouYk6T0TyX30klOUnTD9HJ5qpckL3EW/w4XF3Xd0FGywXUrstrclVsqz5Pd/sXFYyDnPdrLcQODmGOK47IZb4CmibmMn+MYRzFZ5jg33ZL/EJrWcszHmANy3ARBK/IXtciJy8VsitPSdE3uuHxzougojcUdr8/32atnz/ev3f/K5wtpxUTpcaI45zusVDpYtZi+jg0oU9b3x74h7+n9ABvYEZeKaVq0sh0AtLKsFtqNBdeT0MrSzwwlq9+x6xAO4tgOtSzbCjrNQQiNvQUbUEubvzBUeGw26yDCsRHCoLkTHDa7IdOLIThs/gHvChszh2CimE8peRs47cxANI0lYNB5y1DljpOF0IhzBDPOZnDOqYYbeGKECbPzWnXludPphw5c2YBq5zlwXphIbO4VDCZ0gnPfUO1TwZoYwAs2ExPCedAu9DAjfQUjzITQb3jNj0KG2Sgt6BHaQUdYzWz+XmBktOHwanXjaSTcwwziBcuMOtwBmqPrTOxFQR/DRKKPqyur0aiW6cULYsx6tBm0jXpR/AUWR6HRq9WVW6MRhIq5jLyjbaCTDCijyYJNpCajdyobP/eTw0iexBAKkJ3gA5KcQb2zBXsIBckn+xVv8jkZSaEFHE+jFEleAEfayRU0MouNoBmB/L50Ai/HSLIHxcrpCvnhSQAuakKp2C/YbCylJjXRVy/z3+Kv/RrNcCo+WUzlVEhzKffnTQnxeN9fWF88fiNCUdSTsaufaChKWInHeysygfpIqagoakW+vV20J8uyl6TyNKEZWV4oRSPyCkWpgOLSbkCObT8o2r6tlG58HQquf6O0v50tB7JM7F4EORd2dx/K0w/KHsVkLPaoYrwgP/y7krr3SSMA4zj+OBgmjYkxcdIJQyQRKgg2viX9Hddi9UBb29LrKR7CVVEEEXWojUkXNyfTNDE14W9gbHJNuhjDettN3ZvbOvdOqCD3Jp/9l+/wJE+9PkYGjx/fqkys3S2rMozM/o2106rfMUINo6hVqz+eu/hd1c4xTg0TAfy5kV+4UG6+IthHTU9woWmxuKNbTfuCSfovBCxq7EtHqvYL4Sm6F8GVxsSXHMQ07TOi1DKtZxjWaaIyi4CXWjxPccUw8WVbMYY5wxC1mzEyXMJWkllpRloi+Kkoq69sxBTlElF6aAxYUbjXNlhlDZilDnM4U5SlN5biRsRHnbx3mbeWjEh4mEyiuJDl5XcWVmX5GvNkFgLWZM5qwsop4/AWfLhU1cR7k1VVvcYCWRkOI6Xy5gmnphCYIkvzuNYzHzosq2oNk2RtSs8khfUOfHIDgR6ysYBaMpl4uEgk2U/oJTs9AaTSwma7dT69geAE2ZpEjUsn2ieJNHeKfrI3EcAGJ2ZaNgVuC8EBctCLc57P5u5led6IOBkIYkuQMrmmjChs4VkfOerHqSBkPzZlhe06RslZ3zMjk2sscqKwY0RcjKK+LWbzd7KiHhkncs/siFJ+V5eXxD34B8nVuJEpGJNmxN2gH3vSvp7J70tF+D1Ej8qUJD1TkErAND2GZwTFg/LubvmgiBG3SOvdlsqFQrkEzJCL1rstlnVFROixZoDDSuXQFHESwVGlcuQcMb/b42NgjLowh5MTDFE3vNB5qStRIErdCQEh6pLPR92anSUb/wAIhldAaDMpGgAAAABJRU5ErkJggg==',
    shadowUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACkAAAApCAQAAAACach9AAACMUlEQVR4Ae3ShY7jQBAE0Aoz/f9/HTMzhg1zrdKUrJbdx+Kd2nD8VNudfsL/Th///dyQN2TH6f3y/BGpC379rV+S+qqetBOxImNQXL8JCAr2V4iMQXHGNJxeCfZXhSRBcQMfvkOWUdtfzlLgAENmZDcmo2TVmt8OSM2eXxBp3DjHSMFutqS7SbmemzBiR+xpKCNUIRkdkkYxhAkyGoBvyQFEJEefwSmmvBfJuJ6aKqKWnAkvGZOaZXTUgFqYULWNSHUckZuR1HIIimUExutRxwzOLROIG4vKmCKQt364mIlhSyzAf1m9lHZHJZrlAOMMztRRiKimp/rpdJDc9Awry5xTZCte7FHtuS8wJgeYGrex28xNTd086Dik7vUMscQOa8y4DoGtCCSkAKlNwpgNtphjrC6MIHUkR6YWxxs6Sc5xqn222mmCRFzIt8lEdKx+ikCtg91qS2WpwVfBelJCiQJwvzixfI9cxZQWgiSJelKnwBElKYtDOb2MFbhmUigbReQBV0Cg4+qMXSxXSyGUn4UbF8l+7qdSGnTC0XLCmahIgUHLhLOhpVCtw4CzYXvLQWQbJNmxoCsOKAxSgBJno75avolkRw8iIAFcsdc02e9iyCd8tHwmeSSoKTowIgvscSGZUOA7PuCN5b2BX9mQM7S0wYhMNU74zgsPBj3HU7wguAfnxxjFQGBE6pwN+GjME9zHY7zGp8wVxMShYX9NXvEWD3HbwJf4giO4CFIQxXScH1/TM+04kkBiAAAAAElFTkSuQmCC'
  });
}

let sb = null;            // cliente Supabase (null se a biblioteca não carregar)
let cloudUser = null;     // usuário logado (null = modo local, só no aparelho)
let cloudMode = false;
let cloudProfile = null;  // linha da tabela profiles do usuário logado
let myFollowing = new Set();

/* ---------------- utils ---------------- */
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const norm = (s) => (s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const todayISO = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
const fmtDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR');
};
const fmtDateTime = (ts) => {
  if (!ts) return '';
  return new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isRemotePhoto = (id) => typeof id === 'string' && /^https?:\/\//.test(id);

let toastTimer = null;
function toast(msg, ms) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2600);
}
// Mensagem curta e segura de um erro do Supabase (sem tokens ou senhas).
function sbErrorText(error) {
  if (!error) return 'erro desconhecido.';
  const m = String(error.message || '').trim();
  const code = error.code ? ' (' + error.code + ')' : '';
  const text = (m || 'erro desconhecido.') + code;
  return text.length > 180 ? text.slice(0, 177) + '…' : text;
}
// Aviso de erro que mostra o motivo real e registra o erro completo no console.
function toastErr(prefix, error) {
  console.error('[supabase] ' + prefix + ':', error);
  toast(prefix + ': ' + sbErrorText(error), 6000);
}

/* ---------------- storage local: records & profile ---------------- */
function loadJSON(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch (e) { return fallback; }
}
function saveJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { toast('Não foi possível salvar (armazenamento cheio?)'); }
}
let localRecords = loadJSON(LS_RECORDS, []);
let records = localRecords; // sem login, os dois apontam para o mesmo array
let cloudList = []; // linhas da tabela sightings, formato do banco
let profile = loadJSON(LS_PROFILE, { name: '', handle: '', city: '', bio: '', avatarId: '' });
// Persiste a lista de registros DESTE APARELHO (sincronizados ou não).
function saveLocalRecords() { saveJSON(LS_RECORDS, localRecords); }
// Compat: em modo local, records e localRecords são o mesmo array; em modo
// nuvem, saveRecords não toca no backup local (os registros já sincronizados
// vivem na nuvem e os locais continuam em localRecords).
const saveRecords = () => { if (!cloudMode) { localRecords = records; saveLocalRecords(); } };
// Junta nuvem + locais ainda não sincronizados (marcados com _local).
// Um registro sincronizado aparece uma só vez, como registro da nuvem.
function rebuildRecords() {
  const map = loadJSON(LS_SYNC_MAP, {});
  const merged = cloudList.map(cloudToLocal).concat(
    localRecords.filter((r) => !map[r.id]).map((r) => Object.assign({}, r, { _local: true }))
  );
  merged.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (b.createdAt || 0) - (a.createdAt || 0)));
  records = merged;
}
const saveProfile = () => saveJSON(LS_PROFILE, profile);

/* ---------------- storage local: fotos (IndexedDB) ---------------- */
let idb = null;
function idbOpen() {
  return new Promise((resolve) => {
    if (!('indexedDB' in window)) return resolve(null);
    const req = indexedDB.open('app-de-aves', 1);
    req.onupgradeneeded = () => { req.result.createObjectStore('photos', { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}
function idbPut(id, blob) {
  return new Promise((resolve) => {
    if (!idb) return resolve(false);
    const tx = idb.transaction('photos', 'readwrite');
    tx.objectStore('photos').put({ id, blob });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}
function idbGet(id) {
  return new Promise((resolve) => {
    if (!idb) return resolve(null);
    const req = idb.transaction('photos', 'readonly').objectStore('photos').get(id);
    req.onsuccess = () => resolve(req.result ? req.result.blob : null);
    req.onerror = () => resolve(null);
  });
}
function idbDelete(id) {
  return new Promise((resolve) => {
    if (!idb) return resolve();
    const tx = idb.transaction('photos', 'readwrite');
    tx.objectStore('photos').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}
const photoURLs = new Map();
async function photoURL(photoId) {
  if (!photoId) return null;
  if (isRemotePhoto(photoId)) return photoId; // foto da nuvem: URL pública direta
  if (photoURLs.has(photoId)) return photoURLs.get(photoId);
  const blob = await idbGet(photoId);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  photoURLs.set(photoId, url);
  return url;
}
function blobToDataURL(blob) {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => resolve(null);
    r.readAsDataURL(blob);
  });
}
function dataURLToBlob(dataURL) {
  const [head, data] = dataURL.split(',');
  const mime = (head.match(/data:(.*?);/) || [])[1] || 'image/jpeg';
  const bin = atob(data);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 900;
      let { width: w, height: h } = img;
      const scale = Math.min(1, max / Math.max(w, h));
      w = Math.round(w * scale); h = Math.round(h * scale);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('compress'))), 'image/jpeg', 0.72);
    };
    img.onerror = () => reject(new Error('img'));
    img.src = url;
  });
}

/* ---------------- Supabase: cliente, sessão e nuvem ---------------- */
function initSupabase() {
  if (typeof window.supabase === 'undefined' || !window.supabase.createClient) {
    console.warn('Supabase JS não carregou (CDN). O app continua no modo local.');
    return;
  }
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  sb.auth.onAuthStateChange((event, sess) => { setSession(sess, false, event); });
  sb.auth.getSession().then(({ data }) => setSession(data.session, true));
}

async function setSession(sess, force, event) {
  const wasCloud = cloudMode;
  const oldId = cloudUser ? cloudUser.id : null;
  cloudUser = sess && sess.user ? sess.user : null;
  cloudMode = !!cloudUser;
  const changed = oldId !== (cloudUser ? cloudUser.id : null);

  if (changed) {
    cloudProfile = null;
    cloudList = [];
    myFollowing = new Set();
    if (wasCloud) records = [];
    limparFormPerfil(); // função da resposta anterior
    updateAuthUI();
    if ($('#screen-perfil').classList.contains('active')) renderProfileView();
  }

  if (cloudMode && (force || changed)) {
    localRecords = loadJSON(LS_RECORDS, []);
    await loadCloudProfile();
    await loadCloudRecords();
    await loadMyFollowing();
  } else if (!cloudMode) {
    cloudList = [];
    localRecords = loadJSON(LS_RECORDS, []);
    records = localRecords;
    cloudProfile = null;
    myFollowing = new Set();
    // Acabou de sair de uma conta: limpar a senha do formulário (o e-mail
    // fica, para entrar de novo sem redigitar).
    if (wasCloud) { const ap = $('#authPass'); if (ap) ap.value = ''; }
  }
  updateAuthUI();
  renderProgress();
  if ($('#screen-lifers').classList.contains('active')) renderLifers();
  if ($('#screen-perfil').classList.contains('active')) renderProfileView();
  if ($('#screen-feed').classList.contains('active')) renderFeed(true);
  // Navegação da sessão: abrir o link de recuperação mostra o formulário
  // de nova senha; entrar sai da página de login para o app; sair volta
  // para a página de login. Atualizar o token não move ninguém de tela.
  if (event === 'PASSWORD_RECOVERY') {
    showScreen('auth');
    setAuthMode('newpass');
  } else if (cloudMode && $('#screen-auth').classList.contains('active')) {
    showScreen('registrar');
  } else if (!cloudMode && changed) {
    showScreen('auth');
  }
  if (wasCloud !== cloudMode) {
    toast(cloudMode ? 'Conectado. Seus registros estão na nuvem.' : 'Você saiu. Mostrando os registros deste aparelho.');
  }
}

function updateAuthUI() {
  $('#publishRow').classList.toggle('show', cloudMode);
  $('#authLoggedIn').style.display = cloudMode ? 'block' : 'none';
  $('#configLoggedOut').style.display = cloudMode ? 'none' : 'block';
  if (cloudMode && cloudUser) {
    $('#authEmailView').textContent = cloudUser.email || '';
    $('#authStatusView').textContent = 'Conta conectada — seus registros estão na nuvem.';
  }
}

async function loadCloudProfile() {
  const id = cloudUser.id;
  const { data, error } = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
  if (!cloudUser || cloudUser.id !== id) return;
  if (error) { console.warn('perfil nuvem:', error.message); return; }
  cloudProfile = data || null;
  // NÃO copiar o perfil da nuvem para o perfil local deste aparelho: os
  // dois perfis são coisas diferentes. Copiar fazia os dados de uma conta
  // aparecerem na tela de outra conta (e ficarem na tela ao sair).
}

async function loadCloudRecords() {
  const { data, error } = await sb.from('sightings')
    .select('*').eq('user_id', cloudUser.id)
    .order('sighted_on', { ascending: false });
  if (error) {
    toastErr('Não consegui carregar seus registros da nuvem', error);
    cloudList = [];
  } else {
    cloudList = data || [];
  }
  // Mesmo com erro na nuvem, os registros deste aparelho continuam visíveis.
  rebuildRecords();
}

async function loadMyFollowing() {
  const { data, error } = await sb.from('follows').select('following_id').eq('follower_id', cloudUser.id);
  if (error) console.error('[supabase] seguindo:', error);
  myFollowing = new Set((data || []).map((f) => f.following_id));
}

// Linha do banco -> formato usado pelo app (igual ao registro local).
function cloudToLocal(r) {
  return {
    id: r.id, sci: r.sci, name: r.common_name, date: r.sighted_on,
    location: r.location || '', lat: r.lat, lng: r.lng, notes: r.notes || '',
    photoId: r.photo_url || null, // URL pública quando é foto da nuvem
    createdAt: new Date(r.created_at).getTime(),
    is_public: !!r.is_public, user_id: r.user_id
  };
}

function storagePathFromUrl(url) {
  const m = String(url || '').match(/\/storage\/v1\/object\/public\/photos\/(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
}

async function uploadPhoto(blob, kind) {
  const path = cloudUser.id + '/' + (kind || 'sightings') + '/' + uid() + '.jpg';
  const { error } = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  const { data } = sb.storage.from('photos').getPublicUrl(path);
  return { url: data.publicUrl, path };
}

async function deletePhotoByUrl(url) {
  const path = storagePathFromUrl(url);
  if (!path) return;
  await sb.storage.from('photos').remove([path]);
}

/* ---------------- species catalog ---------------- */
let SPECIES = [];           // [{n,s,e,o,f,st,fl}]
let SPECIES_BY_SCI = new Map();
let catalogReady = false;

async function loadSpecies() {
  try {
    const res = await fetch('./species.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    SPECIES = data.species || [];
    for (const sp of SPECIES) {
      sp._n = norm(sp.n + ' ' + sp.s + ' ' + sp.e + ' ' + sp.f + ' ' + sp.o);
      SPECIES_BY_SCI.set(sp.s, sp);
    }
    catalogReady = true;
    renderCatalog();
  } catch (e) {
    $('#speciesCount').textContent = 'Não foi possível carregar a lista de espécies. Verifique a conexão e recarregue.';
  }
}
const registeredSci = () => new Set(records.map((r) => r.sci));
function liferMap() {
  const map = new Map();
  const sorted = [...records].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt));
  for (const r of sorted) if (!map.has(r.sci)) map.set(r.sci, r);
  return map;
}
function statusBadges(sp) {
  const fl = sp.fl || [];
  let h = '';
  if (fl.includes('endemic')) h += '<span class="badge b-end">Endêmica</span>';
  if (fl.includes('visitor')) h += '<span class="badge b-vis">Visitante</span>';
  if (fl.includes('vagrant')) h += '<span class="badge b-vag">Vagante</span>';
  if (fl.includes('introduced')) h += '<span class="badge b-int">Introduzida</span>';
  if (fl.includes('extinct')) h += '<span class="badge b-ext">Extinta</span>';
  return h;
}

/* ---------------- navigation ---------------- */
function showScreen(name) {
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
  $$('.nav-btn').forEach((b) => b.classList.toggle('on', b.dataset.screen === name));
  // A página de entrar é a inicial: sem navegação de baixo nela.
  document.querySelector('nav').style.display = name === 'auth' ? 'none' : '';
  window.scrollTo({ top: 0 });
  if (name === 'lifers') renderLifers();
  if (name === 'especies') renderCatalog();
  if (name === 'perfil') { showProfileSub('view'); renderProfileView(); }
  if (name === 'feed') { renderFeed(true); if (!$('#userSearch').value.trim()) loadObservers(); }
}
$$('.nav-btn').forEach((b) => b.addEventListener('click', () => showScreen(b.dataset.screen)));

/* ---------------- progress ---------------- */
function renderProgress() {
  const lifers = liferMap().size;
  const pct = ((lifers / TOTAL_SPECIES) * 100);
  $('#progressText').textContent = lifers + ' de ' + TOTAL_SPECIES.toLocaleString('pt-BR') + ' espécies';
  $('#progressBar').style.width = Math.max(pct, lifers ? 0.6 : 0) + '%';
  $('#statLifers').textContent = lifers;
  $('#statRecords').textContent = records.length;
  $('#statPct').textContent = pct.toFixed(2).replace('.', ',') + '%';
  $('#pfStatLifers').textContent = lifers;
  $('#pfStatRecords').textContent = records.length;
  $('#pfStatPct').textContent = pct.toFixed(2).replace('.', ',') + '%';
}

/* ---------------- registration form ---------------- */
let chosenSpecies = null;   // {n,s,e,o,f,st,fl}
let editingId = null;
let pendingPhotoBlob = null;
let pendingAvatarBlob = null;

const spInput = $('#spInput');
const spSuggest = $('#spSuggest');

function searchSpecies(query, limit) {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const out = [];
  for (const sp of SPECIES) {
    let ok = true;
    for (const w of words) if (!sp._n.includes(w)) { ok = false; break; }
    if (ok) out.push(sp);
    if (out.length >= limit) break;
  }
  return out;
}
function renderSuggest() {
  const q = spInput.value;
  const list = searchSpecies(q, 8);
  if (!list.length || !catalogReady) { spSuggest.classList.remove('show'); spSuggest.innerHTML = ''; return; }
  const reg = registeredSci();
  spSuggest.innerHTML = list.map((sp) => {
    const isReg = reg.has(sp.s);
    return '<div class="suggest-item" data-sci="' + esc(sp.s) + '">' +
      (isReg ? '<span class="tag">Já registrada</span>' : '') +
      '<div class="nm">' + esc(cap(sp.n)) + '</div>' +
      '<div class="sc">' + esc(sp.s) + ' • ' + esc(sp.f) + '</div></div>';
  }).join('');
  spSuggest.classList.add('show');
  $$('.suggest-item', spSuggest).forEach((el) => el.addEventListener('click', () => {
    chooseSpecies(SPECIES_BY_SCI.get(el.dataset.sci));
    spSuggest.classList.remove('show');
  }));
}
function chooseSpecies(sp) {
  if (!sp) return;
  chosenSpecies = sp;
  spInput.value = cap(sp.n);
  const isReg = registeredSci().has(sp.s);
  $('#spChosen').innerHTML = '<i>' + esc(sp.s) + '</i> • ' + esc(sp.f) + ' • ' + esc(sp.o) +
    (sp.fl.includes('endemic') ? ' • <b>Endêmica do Brasil</b>' : '');
  $('#alreadyWarn').classList.toggle('show', isReg);
}
spInput.addEventListener('input', () => {
  if (chosenSpecies && norm(spInput.value) !== norm(chosenSpecies.n) && norm(spInput.value) !== norm(chosenSpecies.s)) {
    chosenSpecies = null;
    $('#spChosen').innerHTML = '';
    $('#alreadyWarn').classList.remove('show');
  }
  renderSuggest();
});
spInput.addEventListener('focus', renderSuggest);
document.addEventListener('click', (e) => {
  if (!e.target.closest('.suggest')) spSuggest.classList.remove('show');
});

/* --- map picker (Leaflet) --- */
let map = null, marker = null, mapReady = false;
function initMap() {
  if (mapReady || typeof L === 'undefined') {
    if (typeof L === 'undefined') $('#coordsLine').textContent = 'O mapa não carregou (sem conexão?). Você ainda pode digitar o local acima.';
    return;
  }
  map = L.map('map', { zoomControl: true }).setView(NATAL, 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  marker = L.marker(NATAL, { draggable: true }).addTo(map);
  map.on('click', (e) => setPin(e.latlng.lat, e.latlng.lng, true));
  marker.on('dragend', () => {
    const ll = marker.getLatLng();
    setPin(ll.lat, ll.lng, true);
  });
  mapReady = true;
}
async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat=' + lat + '&lon=' + lng + '&zoom=14&accept-language=pt-BR');
    const d = await res.json();
    if (d && d.address) {
      const a = d.address;
      const parts = [a.suburb || a.neighbourhood || a.village || a.town, a.city || a.municipality || a.county, a.state_code || a.state].filter(Boolean);
      if (parts.length) return parts.join(', ');
    }
    return d && d.display_name ? d.display_name.split(',').slice(0, 3).join(',') : '';
  } catch (e) { return ''; }
}
async function setPin(lat, lng, geocode) {
  if (!mapReady) return;
  marker.setLatLng([lat, lng]);
  $('#coordsLine').textContent = 'Lat ' + lat.toFixed(5) + ', Lon ' + lng.toFixed(5);
  if (geocode) {
    const name = await reverseGeocode(lat, lng);
    if (name && !$('#locInput').dataset.manual) $('#locInput').value = name;
    else if (name) $('#locInput').value = name;
  }
}
$('#locInput').addEventListener('input', () => { $('#locInput').dataset.manual = '1'; });
$('#mapToggleBtn').addEventListener('click', () => {
  const wrap = $('#mapWrap');
  const open = wrap.style.display === 'none';
  wrap.style.display = open ? 'block' : 'none';
  $('#mapToggleBtn').textContent = open ? '🗺️ Esconder mapa' : '🗺️ Marcar no mapa';
  if (open) {
    initMap();
    setTimeout(() => { if (map) { map.invalidateSize(); if (marker) map.setView(marker.getLatLng(), map.getZoom()); } }, 60);
  }
});
$('#gpsBtn').addEventListener('click', () => {
  if (!navigator.geolocation) { toast('Seu aparelho não oferece GPS pelo navegador.'); return; }
  toast('Buscando sua localização…');
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude: lat, longitude: lng } = pos.coords;
    $('#mapWrap').style.display = 'block';
    $('#mapToggleBtn').textContent = '🗺️ Esconder mapa';
    initMap();
    setTimeout(async () => {
      map.setView([lat, lng], 15);
      map.invalidateSize();
      await setPin(lat, lng, true);
      toast('Localização marcada no mapa.');
    }, 80);
  }, () => toast('Não consegui obter sua localização. Verifique a permissão.'), { enableHighAccuracy: true, timeout: 10000 });
});
$('#placeSearchBtn').addEventListener('click', async () => {
  const q = $('#placeSearch').value.trim();
  if (!q) return;
  try {
    const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(q) + '&limit=1&accept-language=pt-BR&countrycodes=br');
    const d = await res.json();
    if (!d || !d.length) { toast('Lugar não encontrado. Tente outro nome.'); return; }
    const lat = parseFloat(d[0].lat), lng = parseFloat(d[0].lon);
    initMap();
    setTimeout(async () => {
      map.setView([lat, lng], 14);
      map.invalidateSize();
      await setPin(lat, lng, false);
      $('#locInput').value = d[0].display_name.split(',').slice(0, 3).join(',');
      toast('Lugar marcado no mapa.');
    }, 80);
  } catch (e) { toast('Busca indisponível sem conexão.'); }
});
$('#placeSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#placeSearchBtn').click(); } });

/* --- photo --- */
$('#photoDrop').addEventListener('click', () => $('#photoInput').click());
$('#photoInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    pendingPhotoBlob = await compressImage(file);
    const url = URL.createObjectURL(pendingPhotoBlob);
    const img = $('#photoPreview');
    img.src = url; img.style.display = 'block';
    $$('#photoDrop .ph-ic, #photoDrop div:not(.small)').forEach((el) => { if (el.id !== 'photoPreview') el.style.display = 'none'; });
    $('#photoDrop .small').style.display = 'none';
  } catch (err) { toast('Não consegui ler essa foto.'); }
});
function resetPhotoUI() {
  pendingPhotoBlob = null;
  $('#photoInput').value = '';
  const img = $('#photoPreview');
  img.src = ''; img.style.display = 'none';
  $$('#photoDrop .ph-ic, #photoDrop div').forEach((el) => { el.style.display = ''; });
}

/* --- save / edit --- */
function prefillRegister(sp, opts) {
  opts = opts || {};
  showScreen('registrar');
  if (sp) chooseSpecies(sp);
  if (opts.date) $('#regDate').value = opts.date;
  if (opts.location) $('#locInput').value = opts.location;
  window.scrollTo({ top: 0 });
  setTimeout(() => spInput.focus(), 150);
}
function loadIntoForm(rec) {
  editingId = rec.id;
  const sp = SPECIES_BY_SCI.get(rec.sci);
  if (sp) chooseSpecies(sp);
  else {
    chosenSpecies = null;
    spInput.value = rec.name;
    $('#spChosen').innerHTML = '<i>' + esc(rec.sci) + '</i> (espécie fora da lista atual)';
  }
  $('#regDate').value = rec.date || todayISO();
  $('#locInput').value = rec.location || '';
  $('#notesInput').value = rec.notes || '';
  $('#publishCheck').checked = !!(cloudMode && rec.is_public);
  $('#regTitle').textContent = 'Editar avistamento';
  $('#saveBtn').textContent = 'Salvar alterações';
  $('#cancelEditBtn').style.display = 'block';
  resetPhotoUI();
  if (rec.photoId) {
    photoURL(rec.photoId).then((url) => {
      if (url) { const img = $('#photoPreview'); img.src = url; img.style.display = 'block'; }
    });
  }
  showScreen('registrar');
}
function clearForm() {
  editingId = null;
  chosenSpecies = null;
  spInput.value = '';
  $('#spChosen').innerHTML = '';
  $('#alreadyWarn').classList.remove('show');
  $('#regDate').value = todayISO();
  $('#locInput').value = '';
  $('#locInput').dataset.manual = '';
  $('#notesInput').value = '';
  $('#placeSearch').value = '';
  $('#publishCheck').checked = false;
  $('#regTitle').textContent = 'Registrar avistamento';
  $('#saveBtn').textContent = 'Salvar registro';
  $('#cancelEditBtn').style.display = 'none';
  resetPhotoUI();
}
$('#cancelEditBtn').addEventListener('click', clearForm);

$('#regForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  let sci = '', name = '';
  if (chosenSpecies) { sci = chosenSpecies.s; name = chosenSpecies.n; }
  else {
    const q = spInput.value.trim();
    if (!q) { toast('Escolha uma espécie.'); spInput.focus(); return; }
    const hit = searchSpecies(q, 1)[0];
    if (hit && norm(hit.n) === norm(q)) { sci = hit.s; name = hit.n; }
    else { sci = 'sp. ' + q; name = q; }
  }
  const date = $('#regDate').value || todayISO();
  const location = $('#locInput').value.trim();
  const notes = $('#notesInput').value.trim();
  const publish = cloudMode && $('#publishCheck').checked;
  let lat = null, lng = null;
  if (mapReady && marker) { const ll = marker.getLatLng(); lat = +ll.lat.toFixed(6); lng = +ll.lng.toFixed(6); }

  if (cloudMode) {
    const fields = { sci, name, date, location, notes, lat, lng, publish };
    const ok = editingId ? await cloudUpdateRecord(editingId, fields) : await cloudCreateRecord(fields);
    if (!ok) return; // mantém o formulário aberto para tentar de novo
    clearForm();
    if (mapReady && marker) marker.setLatLng(NATAL);
    showScreen('lifers');
    return;
  }

  let rec;
  if (editingId) {
    rec = records.find((r) => r.id === editingId);
    if (!rec) { clearForm(); return; }
    rec.sci = sci; rec.name = name; rec.date = date; rec.location = location; rec.notes = notes;
    if (lat !== null) { rec.lat = lat; rec.lng = lng; }
    if (pendingPhotoBlob) {
      const newId = uid();
      if (await idbPut(newId, pendingPhotoBlob)) {
        if (rec.photoId && !isRemotePhoto(rec.photoId)) await idbDelete(rec.photoId);
        rec.photoId = newId;
      }
    }
    toast('Registro atualizado.');
  } else {
    const isLifer = !records.some((r) => r.sci === sci);
    rec = { id: uid(), sci, name, date, location, lat, lng, notes, photoId: null, createdAt: Date.now() };
    if (pendingPhotoBlob) {
      const pid = uid();
      if (await idbPut(pid, pendingPhotoBlob)) rec.photoId = pid;
    }
    records.push(rec);
    toast(isLifer ? '🎉 Lifer registrado: ' + cap(name) + '!' : 'Avistamento registrado.');
  }
  saveRecords();
  renderProgress();
  clearForm();
  if (mapReady && marker) marker.setLatLng(NATAL);
  showScreen('lifers');
});

/* --- nuvem: criar / atualizar registro --- */
async function cloudCreateRecord(f) {
  let photoUrl = null, photoPath = null;
  if (pendingPhotoBlob) {
    try { const up = await uploadPhoto(pendingPhotoBlob, 'sightings'); photoUrl = up.url; photoPath = up.path; }
    catch (err) { toastErr('Não consegui enviar a foto. O registro segue sem foto', err); }
  }
  const isLifer = !records.some((r) => r.sci === f.sci);
  const { data, error } = await sb.from('sightings').insert({
    user_id: cloudUser.id, sci: f.sci, common_name: f.name, sighted_on: f.date,
    location: f.location || null, lat: f.lat, lng: f.lng, notes: f.notes || null,
    photo_url: photoUrl, is_public: !!f.publish
  }).select().single();
  if (error || !data) {
    toastErr('Não consegui salvar na nuvem', error);
    if (photoPath) await sb.storage.from('photos').remove([photoPath]);
    return false;
  }
  cloudList.unshift(data);
  rebuildRecords();
  renderProgress();
  toast(isLifer ? '🎉 Lifer registrado: ' + cap(f.name) + '!' : 'Avistamento registrado na nuvem.' + (f.publish ? ' Publicado no feed.' : ''));
  return true;
}

async function cloudUpdateRecord(id, f) {
  const rec = records.find((r) => r.id === id);
  if (!rec) { toast('Registro não encontrado.'); return false; }
  if (rec._local) {
    // Ainda não está na nuvem: salva a edição neste aparelho e envia agora.
    const local = localRecords.find((r) => r.id === id) || rec;
    local.sci = f.sci; local.name = f.name; local.date = f.date; local.location = f.location;
    local.notes = f.notes; if (f.lat !== null) { local.lat = f.lat; local.lng = f.lng; }
    if (pendingPhotoBlob) {
      const newId = uid();
      if (await idbPut(newId, pendingPhotoBlob)) {
        if (local.photoId && !isRemotePhoto(local.photoId)) await idbDelete(local.photoId);
        local.photoId = newId;
      }
    }
    saveLocalRecords();
    try {
      const cloudId = await syncOneLocal(local);
      if (f.publish) {
        const { error } = await sb.from('sightings').update({ is_public: true }).eq('id', cloudId).eq('user_id', cloudUser.id);
        if (error) throw error;
      }
      await loadCloudRecords();
      renderProgress();
      toast('Registro salvo na nuvem.' + (f.publish ? ' Publicado no feed.' : ''));
    } catch (err) {
      rebuildRecords(); renderProgress(); renderLifers();
      toast('Salvo neste aparelho, mas não consegui enviar para a nuvem: ' + sbErrorText(err), 6000);
    }
    return true;
  }
  let photoUrl = rec.photoId && isRemotePhoto(rec.photoId) ? rec.photoId : null;
  const oldPath = photoUrl ? storagePathFromUrl(photoUrl) : null;
  let newPath = null;
  if (pendingPhotoBlob) {
    try { const up = await uploadPhoto(pendingPhotoBlob, 'sightings'); photoUrl = up.url; newPath = up.path; }
    catch (err) { toastErr('Não consegui enviar a foto nova. Mantive a anterior', err); }
  }
  const { data, error } = await sb.from('sightings').update({
    sci: f.sci, common_name: f.name, sighted_on: f.date,
    location: f.location || null, lat: f.lat, lng: f.lng, notes: f.notes || null,
    photo_url: photoUrl, is_public: !!f.publish
  }).eq('id', id).eq('user_id', cloudUser.id).select().single();
  if (error || !data) {
    toastErr('Não consegui atualizar na nuvem', error);
    if (newPath) await sb.storage.from('photos').remove([newPath]);
    return false;
  }
  if (newPath && oldPath) await sb.storage.from('photos').remove([oldPath]);
  const idx = cloudList.findIndex((r) => r.id === id);
  if (idx >= 0) cloudList[idx] = data;
  rebuildRecords();
  renderProgress();
  toast('Registro atualizado.' + (f.publish ? ' Publicado no feed.' : ''));
  return true;
}

/* ---------------- lifers list & detail ---------------- */
async function renderLifers() {
  renderProgress();
  const lifers = liferMap();
  const list = $('#lifersList');
  const empty = $('#lifersEmpty');
  if (!lifers.size) { list.innerHTML = ''; empty.style.display = 'block'; return; }
  empty.style.display = 'none';
  const entries = [...lifers.entries()].sort((a, b) => (a[1].date < b[1].date ? 1 : -1));
  const thumbs = {};
  for (const [sci, first] of entries) {
    if (first.photoId) thumbs[sci] = await photoURL(first.photoId);
  }
  list.innerHTML = entries.map(([sci, first]) => {
    const count = records.filter((r) => r.sci === sci).length;
    const sp = SPECIES_BY_SCI.get(sci);
    return '<div class="sp-item" data-sci="' + esc(sci) + '">' +
      '<div class="sp-thumb">' + (thumbs[sci] ? '<img src="' + thumbs[sci] + '" alt="">' : '🐦') + '</div>' +
      '<div class="sp-body">' +
        '<div class="sp-name">' + esc(cap(first.name)) + '</div>' +
        '<div class="sp-sci">' + esc(sci) + (sp ? ' • ' + esc(sp.f) : '') + '</div>' +
        '<div class="sp-meta">📅 ' + esc(fmtDate(first.date)) + (first.location ? ' • 📍 ' + esc(first.location) : '') + '</div>' +
        '<span class="badge b-lifer">★ Lifer</span>' +
        (count > 1 ? '<span class="badge b-reg">' + count + ' avistamentos</span>' : '') +
        (sp ? statusBadges(sp) : '') +
      '</div></div>';
  }).join('');
  $$('.sp-item', list).forEach((el) => el.addEventListener('click', () => openSpeciesDetail(el.dataset.sci)));
}

async function openSpeciesDetail(sci) {
  const all = records.filter((r) => r.sci === sci).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!all.length) return;
  const first = all[all.length - 1];
  const sp = SPECIES_BY_SCI.get(sci);
  const rows = [];
  for (const r of all) {
    const url = r.photoId ? await photoURL(r.photoId) : null;
    rows.push('<div class="rec-row">' +
      '<div class="rec-thumb">' + (url ? '<img src="' + url + '" alt="">' : '🐦') + '</div>' +
      '<div class="rec-body"><b>' + esc(fmtDate(r.date)) + '</b>' +
      (r.location ? '<br>📍 ' + esc(r.location) : '') +
      (r.notes ? '<br>' + esc(r.notes) : '') +
      (cloudMode ? '<br>' + (r._local
        ? '<span class="badge">📱 Neste aparelho — toque em Publicar para enviar à nuvem</span>'
        : (r.is_public
          ? '<span class="badge b-reg">🌍 Público no feed</span>'
          : '<span class="badge">🔒 Só eu</span>')) : '') +
      '<div class="btn-row" style="margin-top:6px">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-edit="' + r.id + '">Editar</button>' +
        '<button type="button" class="btn btn-danger btn-sm" data-del="' + r.id + '">Excluir</button>' +
        (cloudMode ? '<button type="button" class="btn ' + (r.is_public ? 'btn-ghost' : 'btn-outline') + ' btn-sm" data-pub="' + r.id + '">' + (r.is_public ? '🔒 Tornar privado' : '🌍 Publicar') + '</button>' : '') +
      '</div></div></div>');
  }
  const hasCoords = all.some((r) => r.lat != null && r.lng != null);
  openModal(
    '<h3>' + esc(cap(first.name)) + '</h3>' +
    '<p class="muted"><i>' + esc(sci) + '</i>' + (sp ? ' • ' + esc(sp.f) + ' • ' + esc(sp.o) : '') + '</p>' +
    '<p><span class="badge b-lifer">★ Lifer em ' + esc(fmtDate(first.date)) + '</span>' + (sp ? statusBadges(sp) : '') + '</p>' +
    (hasCoords ? '<div class="btn-row"><button type="button" class="btn btn-outline btn-sm" id="viewMapBtn">🗺️ Ver no mapa</button></div>' : '') +
    rows.join('')
  );
  $$('#modalBody [data-edit]').forEach((b) => b.addEventListener('click', () => {
    closeModal();
    loadIntoForm(records.find((r) => r.id === b.dataset.edit));
  }));
  $$('#modalBody [data-del]').forEach((b) => b.addEventListener('click', async () => {
    const rec = records.find((r) => r.id === b.dataset.del);
    if (!rec) return;
    if (!confirm('Excluir este avistamento de ' + rec.name + ' (' + fmtDate(rec.date) + ')?')) return;
    if (cloudMode) {
      if (rec._local) {
        // Só existe neste aparelho: apaga localmente.
        localRecords = localRecords.filter((r) => r.id !== rec.id);
        if (rec.photoId && !isRemotePhoto(rec.photoId)) await idbDelete(rec.photoId);
        saveLocalRecords();
        rebuildRecords();
      } else {
        const { data, error } = await sb.from('sightings').delete().eq('id', rec.id).eq('user_id', cloudUser.id).select('id');
        if (error) { toastErr('Não consegui excluir na nuvem', error); return; }
        if (!data || !data.length) { toast('Registro não encontrado na nuvem.'); return; }
        if (rec.photoId && isRemotePhoto(rec.photoId)) await deletePhotoByUrl(rec.photoId);
        cloudList = cloudList.filter((r) => r.id !== rec.id);
        rebuildRecords();
      }
    } else {
      records = records.filter((r) => r.id !== rec.id);
      if (rec.photoId && !isRemotePhoto(rec.photoId)) await idbDelete(rec.photoId);
      saveRecords();
    }
    closeModal();
    renderLifers(); renderProgress();
    toast('Avistamento excluído.');
  }));
  $$('#modalBody [data-pub]').forEach((b) => b.addEventListener('click', async () => {
    const rec = records.find((r) => r.id === b.dataset.pub);
    if (!rec) return;
    const next = !rec.is_public;
    b.disabled = true;
    try {
      let cloudId = rec.id;
      if (rec._local) {
        // Ainda não está na nuvem: envia primeiro (privado) e depois publica.
        toast('Enviando o registro para a nuvem…');
        cloudId = await syncOneLocal(rec);
        await loadCloudRecords();
      }
      const { data, error } = await sb.from('sightings').update({ is_public: next }).eq('id', cloudId).eq('user_id', cloudUser.id).select('id').single();
      if (error) throw error;
      if (!data) throw new Error('registro não encontrado na nuvem');
      const row = cloudList.find((r) => r.id === cloudId);
      if (row) row.is_public = next;
      rebuildRecords();
      toast(next ? 'Publicado no feed. O local e o ponto no mapa ficam visíveis para quem te segue.' : 'Agora só você vê este registro.');
      closeModal();
      openSpeciesDetail(sci);
    } catch (err) {
      toastErr('Não consegui mudar a privacidade', err);
      b.disabled = false;
    }
  }));
  const vm = $('#viewMapBtn');
  if (vm) vm.addEventListener('click', () => openSightingsMap(sci));
}

function openSightingsMap(sci) {
  const pts = records.filter((r) => r.sci === sci && r.lat != null && r.lng != null);
  if (!pts.length) return;
  openModal('<h3>Onde você viu</h3><p class="muted">' + esc(cap(pts[0].name)) + ' — ' + pts.length + ' ponto(s) marcado(s).</p><div class="map-modal"><div id="modalMap" style="height:340px"></div></div>');
  setTimeout(() => {
    if (typeof L === 'undefined') { $('#modalBody').innerHTML += '<p class="muted">O mapa não carregou (sem conexão?).</p>'; return; }
    const m = L.map('modalMap').setView([pts[0].lat, pts[0].lng], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
    const bounds = [];
    pts.forEach((p) => {
      L.marker([p.lat, p.lng]).addTo(m).bindPopup('<b>' + esc(fmtDate(p.date)) + '</b><br>' + esc(p.location || ''));
      bounds.push([p.lat, p.lng]);
    });
    if (bounds.length > 1) m.fitBounds(bounds, { padding: [30, 30] });
    setTimeout(() => m.invalidateSize(), 80);
  }, 60);
}

/* ---------------- modal ---------------- */
function openModal(html) {
  $('#modalBody').innerHTML = html;
  $('#modalBack').classList.add('show');
}
function closeModal() { $('#modalBack').classList.remove('show'); $('#modalBody').innerHTML = ''; }
$('#modalClose').addEventListener('click', closeModal);
$('#modalBack').addEventListener('click', (e) => { if (e.target === $('#modalBack')) closeModal(); });

/* ---------------- species catalog ---------------- */
let catFilter = 'all';
let catQuery = '';
let catLimit = 60;

function catalogFiltered() {
  const q = norm(catQuery);
  const reg = registeredSci();
  const out = [];
  for (const sp of SPECIES) {
    if (catFilter === 'registered' && !reg.has(sp.s)) continue;
    if (catFilter === 'missing' && reg.has(sp.s)) continue;
    if (catFilter === 'endemic' && !(sp.fl || []).includes('endemic')) continue;
    if (q && !sp._n.includes(q) && !norm(sp.n).includes(q)) {
      const words = q.split(/\s+/).filter(Boolean);
      let ok = true;
      for (const w of words) if (!sp._n.includes(w)) { ok = false; break; }
      if (!ok) continue;
    }
    out.push(sp);
  }
  return out;
}
async function renderCatalog() {
  if (!catalogReady) return;
  const list = catalogFiltered();
  const reg = registeredSci();
  const shown = list.slice(0, catLimit);
  $('#speciesCount').textContent = 'Mostrando ' + shown.length.toLocaleString('pt-BR') + ' de ' +
    list.length.toLocaleString('pt-BR') + ' espécies' +
    (catFilter !== 'all' || catQuery ? ' (filtradas de ' + TOTAL_SPECIES.toLocaleString('pt-BR') + ')' : ' do Brasil');
  $('#loadMoreBtn').style.display = list.length > catLimit ? 'block' : 'none';
  $('#speciesList').innerHTML = shown.map((sp) => {
    const isReg = reg.has(sp.s);
    return '<div class="sp-item" data-sci="' + esc(sp.s) + '">' +
      '<div class="sp-thumb">🐦</div>' +
      '<div class="sp-body">' +
        '<div class="sp-name">' + esc(cap(sp.n)) + '</div>' +
        '<div class="sp-sci">' + esc(sp.s) + '</div>' +
        '<div class="sp-meta">' + esc(sp.f) + ' • ' + esc(sp.o) + (sp.e ? ' • ' + esc(sp.e) : '') + '</div>' +
        (isReg ? '<span class="badge b-reg">✓ Registrada</span>' : '') +
        statusBadges(sp) +
      '</div></div>';
  }).join('');
  $$('#speciesList .sp-item').forEach((el) => el.addEventListener('click', () => {
    prefillRegister(SPECIES_BY_SCI.get(el.dataset.sci));
  }));
}
$('#spSearch').addEventListener('input', (e) => { catQuery = e.target.value; catLimit = 60; renderCatalog(); });
$('#loadMoreBtn').addEventListener('click', () => { catLimit += 120; renderCatalog(); });
$$('#filterChips .chip').forEach((chip) => chip.addEventListener('click', () => {
  $$('#filterChips .chip').forEach((c) => c.classList.remove('on'));
  chip.classList.add('on');
  catFilter = chip.dataset.filter;
  catLimit = 60;
  renderCatalog();
}));

/* ---------------- feed ---------------- */
let feedTab = 'following'; // 'following' | 'all'
let feedItems = [];
let feedOffset = 0;
let feedDone = false;
let feedLoading = false;

function authorName(item) {
  const a = item.author || {};
  return a.display_name || (a.handle ? '@' + a.handle : 'Observador(a)');
}
function authorHandle(item) {
  const a = item.author || {};
  return a.handle ? '@' + a.handle : '';
}

function setFeedTabUI() {
  $('#tabFollowing').classList.toggle('on', feedTab === 'following');
  $('#tabAll').classList.toggle('on', feedTab === 'all');
}
$('#tabFollowing').addEventListener('click', () => { feedTab = 'following'; setFeedTabUI(); renderFeed(true); });
$('#tabAll').addEventListener('click', () => { feedTab = 'all'; setFeedTabUI(); renderFeed(true); });
$('#feedMoreBtn').addEventListener('click', async () => { await loadFeedPage(); renderFeedList(); });

async function renderFeed(reset) {
  if (reset) { feedOffset = 0; feedItems = []; feedDone = false; }
  if (!sb) {
    $('#feedList').innerHTML = '';
    $('#feedEmpty').style.display = 'block';
    $('#feedEmptyText').textContent = 'O feed precisa de conexão com o servidor. Verifique a internet e recarregue.';
    $('#feedMoreBtn').style.display = 'none';
    return;
  }
  if (feedTab === 'following' && !cloudUser) {
    $('#feedList').innerHTML = '';
    $('#feedEmpty').style.display = 'block';
    $('#feedEmptyText').textContent = 'Entre com sua conta para ver o feed de quem você segue.';
    $('#feedMoreBtn').style.display = 'none';
    return;
  }
  await loadFeedPage();
  renderFeedList();
}

async function loadFeedPage() {
  if (feedLoading || feedDone || !sb) return;
  feedLoading = true;
  let q = sb.from('sightings')
    .select('*, author:profiles!sightings_user_id_profiles_fkey(display_name, handle, avatar_url)')
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .range(feedOffset, feedOffset + FEED_PAGE - 1);
  if (feedTab === 'following') {
    const ids = [...myFollowing];
    if (cloudUser) ids.push(cloudUser.id);
    if (!ids.length) { feedDone = true; feedLoading = false; return; }
    q = q.in('user_id', ids);
  }
  const { data, error } = await q;
  feedLoading = false;
  if (error) { toastErr('Não consegui carregar o feed', error); return; }
  const page = data || [];
  if (page.length < FEED_PAGE) feedDone = true;
  feedOffset += page.length;
  const ids = page.map((s) => s.id);
  let likeRows = [], commentRows = [];
  if (ids.length) {
    const lr = await sb.from('likes').select('sighting_id, user_id').in('sighting_id', ids);
    if (lr.error) console.error('[supabase] curtidas do feed:', lr.error);
    likeRows = lr.data || [];
    const cr = await sb.from('comments').select('sighting_id').in('sighting_id', ids);
    if (cr.error) console.error('[supabase] comentários do feed:', cr.error);
    commentRows = cr.data || [];
  }
  const likeCount = {}, likedByMe = new Set(), commentCount = {};
  likeRows.forEach((l) => {
    likeCount[l.sighting_id] = (likeCount[l.sighting_id] || 0) + 1;
    if (cloudUser && l.user_id === cloudUser.id) likedByMe.add(l.sighting_id);
  });
  commentRows.forEach((c) => { commentCount[c.sighting_id] = (commentCount[c.sighting_id] || 0) + 1; });
  page.forEach((s) => {
    s._likeCount = likeCount[s.id] || 0;
    s._likedByMe = likedByMe.has(s.id);
    s._commentCount = commentCount[s.id] || 0;
  });
  feedItems = feedItems.concat(page);
}

function renderFeedList() {
  const list = $('#feedList');
  const empty = $('#feedEmpty');
  if (!feedItems.length) {
    list.innerHTML = '';
    empty.style.display = 'block';
    if (feedTab === 'following') $('#feedEmptyText').textContent = 'Ninguém que você segue publicou ainda. Busque observadores acima e siga alguns.';
    else $('#feedEmptyText').textContent = 'Nenhuma publicação pública ainda. Seja a primeira pessoa a publicar um registro!';
    $('#feedMoreBtn').style.display = 'none';
    return;
  }
  empty.style.display = 'none';
  list.innerHTML = feedItems.map((s) => {
    const a = s.author || {};
    const isMine = cloudUser && s.user_id === cloudUser.id;
    return '<article class="feed-item" data-sid="' + s.id + '">' +
      '<div class="feed-head" data-author="' + s.user_id + '">' +
        '<div class="feed-avatar">' + (a.avatar_url ? '<img src="' + esc(a.avatar_url) + '" alt="">' : '🐦') + '</div>' +
        '<div class="feed-who"><b>' + esc(authorName(s)) + '</b><span>' + esc(authorHandle(s)) + (authorHandle(s) ? ' • ' : '') + esc(fmtDateTime(s.created_at)) + '</span></div>' +
        (isMine ? '<span class="badge b-reg">seu</span>' : '') +
      '</div>' +
      '<div class="sp-name">' + esc(cap(s.common_name)) + '</div>' +
      '<div class="sp-sci"><i>' + esc(s.sci) + '</i></div>' +
      (s.location ? '<div class="sp-meta">📍 ' + esc(s.location) + '</div>' : '') +
      (s.photo_url ? '<div class="feed-photo"><img src="' + esc(s.photo_url) + '" alt="Foto de ' + esc(s.common_name) + '" loading="lazy"></div>' : '') +
      (s.notes ? '<p>' + esc(s.notes) + '</p>' : '') +
      '<div class="feed-actions">' +
        '<button type="button" class="act-btn' + (s._likedByMe ? ' liked' : '') + '" data-like="' + s.id + '">♥ ' + s._likeCount + '</button>' +
        '<button type="button" class="act-btn" data-comments="' + s.id + '">💬 ' + s._commentCount + '</button>' +
        ((s.lat != null && s.lng != null) ? '<button type="button" class="act-btn" data-map="' + s.id + '">🗺️ Ver no mapa</button>' : '') +
        (!isMine ? '<button type="button" class="act-btn" data-report="' + s.id + '">⚠️ Denunciar</button>' : '') +
      '</div>' +
    '</article>';
  }).join('');
  $('#feedMoreBtn').style.display = feedDone ? 'none' : 'block';
  $$('#feedList [data-like]').forEach((b) => b.addEventListener('click', () => toggleLike(b.dataset.like, b)));
  $$('#feedList [data-comments]').forEach((b) => b.addEventListener('click', () => openComments(b.dataset.comments)));
  $$('#feedList [data-map]').forEach((b) => b.addEventListener('click', () => {
    const item = feedItems.find((s) => s.id === b.dataset.map);
    if (item) openFeedMap(item);
  }));
  $$('#feedList [data-report]').forEach((b) => b.addEventListener('click', () => reportSighting(b.dataset.report)));
  $$('#feedList [data-author]').forEach((el) => el.addEventListener('click', () => openUserProfile(el.dataset.author)));
}

function openFeedMap(item) {
  openModal('<h3>' + esc(cap(item.common_name)) + '</h3><p class="muted">📍 ' + esc(item.location || '') + ' • ' + esc(fmtDate(item.sighted_on)) + ' • por ' + esc(authorName(item)) + '</p><div class="map-modal"><div id="modalMap" style="height:340px"></div></div>');
  setTimeout(() => {
    if (typeof L === 'undefined') { $('#modalBody').innerHTML += '<p class="muted">O mapa não carregou (sem conexão?).</p>'; return; }
    const m = L.map('modalMap').setView([item.lat, item.lng], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
    L.marker([item.lat, item.lng]).addTo(m);
    setTimeout(() => m.invalidateSize(), 80);
  }, 60);
}

async function toggleLike(sightingId, btn) {
  if (!cloudUser) { toast('Entre com sua conta para curtir.'); showScreen('auth'); return; }
  const item = feedItems.find((s) => s.id === sightingId);
  if (!item) return;
  btn.disabled = true;
  if (item._likedByMe) {
    const { error } = await sb.from('likes').delete().eq('user_id', cloudUser.id).eq('sighting_id', sightingId);
    if (error) { toastErr('Não consegui descurtir', error); btn.disabled = false; return; }
    item._likedByMe = false; item._likeCount = Math.max(0, item._likeCount - 1);
  } else {
    const { error } = await sb.from('likes').insert({ user_id: cloudUser.id, sighting_id: sightingId });
    if (error) { toastErr('Não consegui curtir', error); btn.disabled = false; return; }
    item._likedByMe = true; item._likeCount += 1;
  }
  btn.disabled = false;
  renderFeedList();
}

async function reportSighting(sightingId) {
  if (!cloudUser) { toast('Entre com sua conta para denunciar.'); showScreen('auth'); return; }
  if (!confirm('Denunciar esta publicação para moderação?')) return;
  const { error } = await sb.from('reports').insert({ reporter_id: cloudUser.id, sighting_id: sightingId, reason: 'Denúncia pelo app' });
  if (error) { toastErr('Não consegui enviar a denúncia', error); return; }
  toast('Denúncia enviada. Obrigado.');
}

/* ---------------- comentários ---------------- */
async function openComments(sightingId) {
  const item = feedItems.find((s) => s.id === sightingId);
  if (!item) return;
  openModal('<h3>Comentários</h3><p class="muted">' + esc(cap(item.common_name)) + ' • ' + esc(authorName(item)) + '</p>' +
    '<div id="commentsList"><p class="muted">Carregando…</p></div>' +
    (cloudUser
      ? '<div class="search-row" style="margin-top:12px"><input type="text" id="commentInput" placeholder="Escrever um comentário…" maxlength="500"><button type="button" class="btn btn-primary btn-sm" id="commentSendBtn">Enviar</button></div>'
      : '<p class="muted">Entre com sua conta para comentar.</p>'));
  await loadComments(sightingId);
  const send = $('#commentSendBtn');
  if (send) {
    const doSend = async () => {
      const body = $('#commentInput').value.trim();
      if (!body) return;
      const { error } = await sb.from('comments').insert({ sighting_id: sightingId, user_id: cloudUser.id, body });
      if (error) { toastErr('Não consegui comentar', error); return; }
      item._commentCount += 1;
      await loadComments(sightingId);
      renderFeedList();
    };
    send.addEventListener('click', doSend);
    $('#commentInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doSend(); } });
  }
}

async function loadComments(sightingId) {
  const { data, error } = await sb.from('comments')
    .select('*, author:profiles!comments_user_id_profiles_fkey(display_name, handle, avatar_url)')
    .eq('sighting_id', sightingId).order('created_at', { ascending: true });
  const box = $('#commentsList');
  if (!box) return;
  if (error) { box.innerHTML = '<p class="muted">Não consegui carregar os comentários.</p>'; console.error('[supabase] comentários:', error); return; }
  if (!data || !data.length) { box.innerHTML = '<p class="muted">Nenhum comentário ainda.</p>'; return; }
  box.innerHTML = data.map((c) => {
    const mine = cloudUser && c.user_id === cloudUser.id;
    const item = feedItems.find((s) => s.id === sightingId);
    const owner = item && cloudUser && item.user_id === cloudUser.id;
    return '<div class="comment-row">' +
      '<div class="feed-avatar" style="width:32px;height:32px;flex-basis:32px;font-size:15px">' + (c.author && c.author.avatar_url ? '<img src="' + esc(c.author.avatar_url) + '" alt="">' : '🐦') + '</div>' +
      '<div class="comment-body"><b>' + esc(authorName(c)) + '</b> <span class="muted">' + esc(fmtDateTime(c.created_at)) + '</span><br>' + esc(c.body) +
      ((mine || owner) ? ' <button type="button" class="btn btn-danger btn-sm" data-del-comment="' + c.id + '">Excluir</button>' : '') +
      '</div></div>';
  }).join('');
  $$('#commentsList [data-del-comment]').forEach((b) => b.addEventListener('click', async () => {
    const { error } = await sb.from('comments').delete().eq('id', b.dataset.delComment);
    if (error) { toastErr('Não consegui excluir o comentário', error); return; }
    const item = feedItems.find((s) => s.id === sightingId);
    if (item) item._commentCount = Math.max(0, item._commentCount - 1);
    await loadComments(sightingId);
    renderFeedList();
  }));
}

/* ---------------- buscar observadores, seguir, bloquear ---------------- */
let userSearchTimer = null;
$('#userSearch').addEventListener('input', (e) => {
  clearTimeout(userSearchTimer);
  userSearchTimer = setTimeout(() => searchUsers(e.target.value.trim()), 350);
});

// Lista de observadores (busca ou recentes): mesmo item, mesmo clique.
function userListHTML(users) {
  return users.map((u) => {
    const isMe = cloudUser && u.id === cloudUser.id;
    const following = myFollowing.has(u.id);
    return '<div class="sp-item" data-uid="' + u.id + '">' +
      '<div class="sp-thumb" style="border-radius:50%">' + (u.avatar_url ? '<img src="' + esc(u.avatar_url) + '" alt="">' : '🐦') + '</div>' +
      '<div class="sp-body"><div class="sp-name">' + esc(u.display_name || 'Observador(a)') + '</div>' +
      '<div class="sp-sci">' + (u.handle ? '@' + esc(u.handle) + ' • ' : '') + esc(u.city || '') + '</div></div>' +
      (isMe ? '' : '<button type="button" class="btn ' + (following ? 'btn-ghost' : 'btn-outline') + ' btn-sm" data-follow="' + u.id + '">' + (following ? 'Seguindo ✓' : 'Seguir') + '</button>') +
      '</div>';
  }).join('');
}

function bindUserList() {
  $$('#userResults [data-follow]').forEach((b) => b.addEventListener('click', async (ev) => {
    ev.stopPropagation();
    await toggleFollow(b.dataset.follow);
    const q = $('#userSearch').value.trim();
    if (q.length < 2) loadObservers(); else searchUsers(q);
  }));
  $$('#userResults .sp-item').forEach((el) => el.addEventListener('click', () => openUserProfile(el.dataset.uid)));
}

// Observadores recentes — para descobrir gente sem saber o nome antes.
// Antes só havia a busca por nome: sem saber o nome de ninguém, não dava
// para chegar ao perfil de outro usuário.
async function loadObservers() {
  const box = $('#userResults');
  if (!sb) { box.innerHTML = ''; return; }
  const { data, error } = await sb.from('profiles')
    .select('id, display_name, handle, city, avatar_url')
    .order('created_at', { ascending: false }).limit(20);
  if (error || !data) { box.innerHTML = ''; return; }
  const others = data.filter((u) => !(cloudUser && u.id === cloudUser.id));
  if (!others.length) { box.innerHTML = '<p class="muted">Nenhum outro observador por aqui ainda. Convide alguém para criar uma conta!</p>'; return; }
  box.innerHTML = '<p class="muted">Observadores recentes — toque para ver o perfil:</p>' + userListHTML(others);
  bindUserList();
}

async function searchUsers(q) {
  const box = $('#userResults');
  if (!sb) { box.innerHTML = ''; return; }
  if (q.length < 2) { loadObservers(); return; }
  const clean = q.replace(/[%(),."\\]/g, '');
  const { data, error } = await sb.from('profiles')
    .select('id, display_name, handle, city, avatar_url')
    .or('display_name.ilike.%' + clean + '%,handle.ilike.%' + clean + '%')
    .limit(10);
  if (error) { box.innerHTML = '<p class="muted">Não consegui buscar observadores.</p>'; console.error('[supabase] busca de observadores:', error); return; }
  if (!data || !data.length) { box.innerHTML = '<p class="muted">Nenhum observador encontrado.</p>'; return; }
  box.innerHTML = userListHTML(data);
  bindUserList();
}

async function toggleFollow(uid) {
  if (!cloudUser) { toast('Entre com sua conta para seguir.'); showScreen('auth'); return; }
  if (myFollowing.has(uid)) {
    const { error } = await sb.from('follows').delete().eq('follower_id', cloudUser.id).eq('following_id', uid);
    if (error) { toastErr('Não consegui deixar de seguir', error); return; }
    myFollowing.delete(uid);
  } else {
    const { error } = await sb.from('follows').insert({ follower_id: cloudUser.id, following_id: uid });
    if (error) {
      toast(error.message && /bloqueado/i.test(error.message) ? 'Você foi bloqueado por este perfil.' : 'Não consegui seguir.');
      return;
    }
    myFollowing.add(uid);
  }
  if ($('#screen-feed').classList.contains('active') && feedTab === 'following') renderFeed(true);
}

async function openUserProfile(uid) {
  if (!sb) return;
  const { data: prof } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
  if (!prof) { toast('Perfil não encontrado.'); return; }
  const [followersRes, followingRes, pubsRes] = await Promise.all([
    sb.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', uid),
    sb.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', uid),
    sb.from('sightings').select('id, common_name, sci, sighted_on, location, photo_url').eq('user_id', uid).eq('is_public', true).order('sighted_on', { ascending: false }).limit(20)
  ]);
  const isMe = cloudUser && uid === cloudUser.id;
  const following = myFollowing.has(uid);
  const pubs = pubsRes.data || [];
  openModal(
    '<div class="avatar-wrap"><div class="avatar">' + (prof.avatar_url ? '<img src="' + esc(prof.avatar_url) + '" alt="">' : '🐦') + '</div>' +
    '<div class="who"><b>' + esc(prof.display_name || 'Observador(a)') + '</b><span>' + (prof.handle ? '@' + esc(prof.handle) + '<br>' : '') + esc(prof.city || '') + '</span></div></div>' +
    (prof.bio ? '<p>' + esc(prof.bio) + '</p>' : '') +
    '<p class="muted">' + (followersRes.count || 0) + ' seguidores • ' + (followingRes.count || 0) + ' seguindo • ' + pubs.length + ' publicações</p>' +
    (!isMe && cloudUser ? '<div class="btn-row"><button type="button" class="btn ' + (following ? 'btn-ghost' : 'btn-primary') + ' btn-sm" id="upFollowBtn">' + (following ? 'Seguindo ✓' : 'Seguir') + '</button>' +
    '<button type="button" class="btn btn-danger btn-sm" id="upBlockBtn">Bloquear</button></div>' : '') +
    (pubs.length
      ? pubs.map((p) => '<div class="rec-row"><div class="rec-thumb">' + (p.photo_url ? '<img src="' + esc(p.photo_url) + '" alt="">' : '🐦') + '</div><div class="rec-body"><b>' + esc(cap(p.common_name)) + '</b><br><span class="muted"><i>' + esc(p.sci) + '</i> • ' + esc(fmtDate(p.sighted_on)) + (p.location ? ' • 📍 ' + esc(p.location) : '') + '</span></div></div>').join('')
      : '<p class="muted">Nenhuma publicação pública.</p>')
  );
  const fb = $('#upFollowBtn');
  if (fb) fb.addEventListener('click', async () => {
    await toggleFollow(uid);
    closeModal();
    openUserProfile(uid);
  });
  const bb = $('#upBlockBtn');
  if (bb) bb.addEventListener('click', async () => {
    if (!confirm('Bloquear este perfil? Você não verá mais as publicações dele, e ele não verá as suas.')) return;
    const { error } = await sb.from('blocks').insert({ blocker_id: cloudUser.id, blocked_id: uid });
    if (error) { toastErr('Não consegui bloquear', error); return; }
    myFollowing.delete(uid);
    await sb.from('follows').delete().eq('follower_id', cloudUser.id).eq('following_id', uid);
    await sb.from('follows').delete().eq('follower_id', uid).eq('following_id', cloudUser.id);
    closeModal();
    toast('Perfil bloqueado.');
    if ($('#screen-feed').classList.contains('active')) renderFeed(true);
  });
}

/* ---------------- perfil & conta ---------------- */
function limparFormPerfil() {
  pendingAvatarBlob = null;
  $('#pfPhotoInput').value = '';
  const p = $('#pfPhotoPreview');
  p.removeAttribute('src');
  p.style.display = 'none';
}

// Sub-telas da aba Perfil: Meu perfil / Editar perfil.
let profileSub = 'view';
function showProfileSub(name) {
  profileSub = name;
  $('#pfSubView').style.display = name === 'view' ? 'block' : 'none';
  $('#pfSubEdit').style.display = name === 'edit' ? 'block' : 'none';
}

async function renderProfileView() {
  renderProgress();
  // Logado: mostra o perfil da CONTA. Deslogado: o perfil DESTE APARELHO.
  // Nunca misturar os dois — misturar deixava os dados da conta anterior
  // na tela depois de sair (nome, @, cidade e foto ficavam visíveis).
  const cp = cloudProfile || {};
  const v = cloudMode ? {
    name: cp.display_name || '',
    handle: cp.handle || '',
    city: cp.city || '',
    bio: cp.bio || '',
    avatarUrl: cp.avatar_url || ''
  } : {
    name: profile.name || '',
    handle: profile.handle || '',
    city: profile.city || '',
    bio: profile.bio || '',
    avatarUrl: ''
  };
  $('#pfNameView').textContent = v.name || 'Observador(a)';
  $('#pfHandleView').textContent = v.handle ? '@' + v.handle.replace(/^@/, '') : '@observador';
  $('#pfCityView').textContent = v.city || 'Brasil';
  const av = $('#pfAvatar');
  if (cloudMode && v.avatarUrl) {
    av.innerHTML = '<img src="' + esc(v.avatarUrl) + '" alt="Foto de perfil">';
  } else if (!cloudMode && profile.avatarId) {
    const url = await photoURL(profile.avatarId);
    av.innerHTML = url ? '<img src="' + url + '" alt="Foto de perfil">' : '🐦';
  } else av.textContent = '🐦';
  $('#pfName').value = v.name;
  $('#pfHandle').value = v.handle;
  $('#pfCity').value = v.city;
  $('#pfBio').value = v.bio;
  // A bio aparece no cartão do perfil (antes só ia para o formulário).
  $('#pfBioView').textContent = v.bio || '';
  $('#pfBioView').style.display = v.bio ? 'block' : 'none';
  // Deslogado: atalho para entrar (a conta agora fica em Configurações).
  $('#pfLoginHint').style.display = cloudMode ? 'none' : 'block';
  // Registros públicos do perfil (só existem com conta logada).
  // cloudList tem as linhas cruas do banco (common_name, sighted_on,
  // photo_url) — o formato local (name, date, photoId) só existe em records.
  const pubs = cloudMode ? cloudList.filter((r) => r.is_public).sort((a, b) => String(b.sighted_on || '').localeCompare(String(a.sighted_on || ''))).slice(0, 20) : [];
  $('#pfPublicList').innerHTML = pubs.length
    ? pubs.map((p) => '<div class="rec-row"><div class="rec-thumb">' + (p.photo_url ? '<img src="' + esc(p.photo_url) + '" alt="">' : '🐦') + '</div><div class="rec-body"><b>' + esc(cap(p.common_name)) + '</b><br><span class="muted"><i>' + esc(p.sci) + '</i> • ' + esc(fmtDate(p.sighted_on)) + (p.location ? ' • 📍 ' + esc(p.location) : '') + '</span></div></div>').join('')
    : '<p class="muted">Nenhum registro público ainda.</p>';
}
$('#goConfigBtn').addEventListener('click', () => showScreen('auth'));
$('#configBtn').addEventListener('click', () => showScreen('config'));
$('#editProfileBtn').addEventListener('click', () => { renderProfileView(); showProfileSub('edit'); });
$('#pfCancelBtn').addEventListener('click', () => { limparFormPerfil(); showProfileSub('view'); });
$('#pfPhotoDrop').addEventListener('click', () => $('#pfPhotoInput').click());
$('#pfPhotoInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    pendingAvatarBlob = await compressImage(file);
    const url = URL.createObjectURL(pendingAvatarBlob);
    const img = $('#pfPhotoPreview');
    img.src = url; img.style.display = 'block';
  } catch (err) { toast('Não consegui ler essa foto.'); }
});
$('#pfForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (cloudMode && !cloudProfile) {
    toast('Perfil ainda não carregou. Tente de novo.');
    return;
  }
  const name = $('#pfName').value.trim();
  const handle = $('#pfHandle').value.trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  const city = $('#pfCity').value.trim();
  const bio = $('#pfBio').value.trim();
  if (cloudMode && sb) {
    // Conta logada: salva SÓ na nuvem. Não tocar no perfil local deste
    // aparelho — ele pertence ao aparelho, não à conta.
    const payload = {
      display_name: name || null,
      handle: handle || null,
      city: city || null,
      bio: bio || null
    };
    if (pendingAvatarBlob) {
      try {
        const up = await uploadPhoto(pendingAvatarBlob, 'avatar');
        payload.avatar_url = up.url;
        if (cloudProfile && cloudProfile.avatar_url) await deletePhotoByUrl(cloudProfile.avatar_url);
      } catch (err) { toastErr('Não consegui enviar a foto de perfil', err); }
    }
    const { data, error } = await sb.from('profiles').update(payload).eq('id', cloudUser.id).select().single();
    if (error) {
      if (error.code === '23505') { toast('Esse @ já está em uso. Escolha outro.'); return; }
      toastErr('Não consegui salvar o perfil na nuvem', error);
      return;
    }
    cloudProfile = data;
    pendingAvatarBlob = null;
    renderProfileView();
    toast('Perfil salvo na nuvem.');
    showProfileSub('view');
    return;
  }
  profile.name = name;
  profile.handle = handle;
  profile.city = city;
  profile.bio = bio;
  if (pendingAvatarBlob) {
    const id = uid();
    if (await idbPut(id, pendingAvatarBlob)) {
      if (profile.avatarId && !isRemotePhoto(profile.avatarId)) await idbDelete(profile.avatarId);
      profile.avatarId = id;
    }
    pendingAvatarBlob = null;
  }
  saveProfile();
  renderProfileView();
  toast('Perfil salvo.');
  showProfileSub('view');
});

/* --- autenticação (página inicial: um card, e-mail + senha + recuperar) --- */
function authErrorText(error) {
  const m = (error.message || '').toLowerCase();
  if (m.includes('invalid login credentials')) return 'e-mail ou senha incorretos.';
  if (m.includes('email not confirmed')) return 'confirme seu e-mail antes de entrar (veja a caixa de entrada).';
  if (m.includes('user already registered')) return 'já existe uma conta com esse e-mail. Tente entrar.';
  if (m.includes('password should be at least')) return 'a senha precisa de 6 caracteres ou mais.';
  return error.message || 'erro desconhecido.';
}
let authMode = 'login'; // 'login' | 'signup' | 'recovery' | 'newpass'
function setAuthMode(mode) {
  authMode = mode;
  $('#authTitle').textContent = { login: 'Entrar', signup: 'Criar conta', recovery: 'Recuperar senha', newpass: 'Nova senha' }[mode];
  $('#authGoBtn').textContent = { login: 'Entrar', signup: 'Criar conta', recovery: 'Enviar link', newpass: 'Salvar nova senha' }[mode];
  $('#authPassRow').style.display = mode === 'recovery' ? 'none' : 'block';
  $('#forgotBtn').style.display = mode === 'login' ? '' : 'none';
  $('#authSwitchRow').style.display = (mode === 'login' || mode === 'signup') ? 'block' : 'none';
  $('#authSwitchText').textContent = mode === 'login' ? 'Ainda não tem conta?' : 'Já tem conta?';
  $('#modeToggleBtn').textContent = mode === 'login' ? 'Criar conta' : 'Entrar';
  $('#authBackRow').style.display = mode === 'recovery' ? 'block' : 'none';
  $('#authMsg').textContent = '';
}
$('#modeToggleBtn').addEventListener('click', () => setAuthMode(authMode === 'login' ? 'signup' : 'login'));
$('#forgotBtn').addEventListener('click', () => setAuthMode('recovery'));
$('#authBackBtn').addEventListener('click', () => setAuthMode('login'));
$('#authGoBtn').addEventListener('click', async () => {
  if (!sb) { toast('Sem conexão com o servidor. Verifique a internet.'); return; }
  const email = $('#authEmail').value.trim();
  if (!email) { $('#authMsg').textContent = 'Informe o e-mail.'; return; }
  if (authMode === 'recovery') {
    $('#authMsg').textContent = 'Enviando…';
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    $('#authMsg').textContent = error ? 'Não consegui enviar: ' + authErrorText(error) : 'Enviamos um link para ' + email + '. Abra o e-mail e toque no link para criar uma nova senha.';
    return;
  }
  const pass = $('#authPass').value;
  if (pass.length < 6) { $('#authMsg').textContent = 'A senha precisa de 6 caracteres ou mais.'; return; }
  if (authMode === 'newpass') {
    $('#authMsg').textContent = 'Salvando…';
    const { error } = await sb.auth.updateUser({ password: pass });
    if (error) { $('#authMsg').textContent = 'Não consegui salvar: ' + authErrorText(error); return; }
    $('#authMsg').textContent = '';
    toast('Senha alterada. Você já está logado.');
    setAuthMode('login');
    showScreen('registrar');
    return;
  }
  if (authMode === 'signup') {
    $('#authMsg').textContent = 'Criando conta…';
    const { data, error } = await sb.auth.signUp({ email, password: pass });
    if (error) { $('#authMsg').textContent = 'Não consegui criar a conta: ' + authErrorText(error); return; }
    if (data.session) { $('#authMsg').textContent = ''; toast('Conta criada! Bem-vindo(a) ao App de Aves.'); }
    else { $('#authMsg').textContent = 'Conta criada! Verifique seu e-mail para confirmar e depois entre.'; }
    return;
  }
  $('#authMsg').textContent = 'Entrando…';
  const { error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) { $('#authMsg').textContent = 'Não consegui entrar: ' + authErrorText(error); return; }
  $('#authMsg').textContent = '';
});
$('#guestBtn').addEventListener('click', () => showScreen('registrar'));
$('#configLoginBtn').addEventListener('click', () => showScreen('auth'));
$('#logoutBtn').addEventListener('click', async () => {
  if (!sb) return;
  await sb.auth.signOut();
});

/* --- sincronizar registros deste aparelho com a nuvem --- */
// Envia UM registro local para a nuvem (sempre privado) e devolve o id da
// nuvem. Lança o erro do Supabase para quem chamou mostrar o motivo.
// `stats` (opcional) conta as fotos que não puderam ser enviadas.
async function syncOneLocal(r, stats) {
  const map = loadJSON(LS_SYNC_MAP, {});
  if (map[r.id]) return map[r.id];
  let photoUrl = null;
  if (r.photoId) {
    if (isRemotePhoto(r.photoId)) photoUrl = r.photoId; // já é URL pública
    else {
      const blob = await idbGet(r.photoId);
      if (blob) {
        try { photoUrl = (await uploadPhoto(blob, 'sightings')).url; }
        catch (e) { console.warn('[supabase] foto não enviada:', e); if (stats) stats.photosFailed = (stats.photosFailed || 0) + 1; }
      }
    }
  }
  const { data, error } = await sb.from('sightings').insert({
    user_id: cloudUser.id, sci: r.sci, common_name: r.name,
    sighted_on: r.date, location: r.location || null,
    lat: r.lat ?? null, lng: r.lng ?? null, notes: r.notes || null,
    photo_url: photoUrl, is_public: false, // migração sempre privada; ele publica o que quiser
    created_at: new Date(r.createdAt || Date.now()).toISOString()
  }).select('id').single();
  if (error || !data) throw error || new Error('insert sem retorno');
  map[r.id] = data.id;
  saveJSON(LS_SYNC_MAP, map);
  return data.id;
}

$('#syncBtn').addEventListener('click', syncLocalToCloud);
async function syncLocalToCloud() {
  if (!cloudMode) { toast('Entre com sua conta para sincronizar.'); return; }
  const btn = $('#syncBtn');
  btn.disabled = true;
  btn.textContent = 'Sincronizando…';
  try {
    // Perfil: preenche na nuvem os campos vazios com os dados deste aparelho.
    if (cloudProfile) {
      const patch = {};
      if (!cloudProfile.display_name && profile.name) patch.display_name = profile.name;
      if (!cloudProfile.handle && profile.handle) patch.handle = profile.handle;
      if (!cloudProfile.city && profile.city) patch.city = profile.city;
      if (!cloudProfile.bio && profile.bio) patch.bio = profile.bio;
      if (Object.keys(patch).length) {
        const { data, error } = await sb.from('profiles').update(patch).eq('id', cloudUser.id).select().single();
        if (error) console.warn('[supabase] perfil na sincronização:', error);
        if (data) cloudProfile = data;
      }
    }
    localRecords = loadJSON(LS_RECORDS, []);
    const map = loadJSON(LS_SYNC_MAP, {});
    const stats = { photosFailed: 0 };
    let sent = 0, skipped = 0, failed = 0, firstError = null;
    for (const r of localRecords) {
      if (map[r.id]) { skipped++; continue; }
      try {
        map[r.id] = await syncOneLocal(r, stats);
        sent++;
      } catch (err) { failed++; if (!firstError) firstError = err; }
    }
    await loadCloudRecords();
    renderProgress(); renderLifers();
    const photosNote = stats.photosFailed ? ' (' + stats.photosFailed + ' foto(s) não enviada(s))' : '';
    if (failed) toastErr('Sincronização: ' + sent + ' enviado(s), ' + failed + ' falharam' + photosNote, firstError);
    else toast('Sincronização pronta: ' + sent + ' enviado(s)' +
      (skipped ? ', ' + skipped + ' já estavam na nuvem' : '') + photosNote + '.');
  } finally {
    btn.disabled = false;
    btn.textContent = '⬆️ Sincronizar registros deste aparelho';
  }
}

/* --- testar conexão com o servidor --- */
$('#testConnBtn').addEventListener('click', async () => {
  const msg = $('#connMsg');
  if (!sb) { msg.textContent = 'Sem conexão com o servidor (biblioteca não carregou). Verifique a internet e recarregue.'; return; }
  msg.textContent = 'Testando…';
  try {
    const { error } = await sb.from('profiles').select('id').limit(1);
    if (error) throw error;
    msg.textContent = '✅ Conexão OK — servidor respondendo.';
  } catch (err) {
    console.error('[supabase] teste de conexão:', err);
    msg.textContent = '❌ Falha na conexão: ' + sbErrorText(err);
  }
});

/* --- apagar a própria conta (LGPD) --- */
$('#deleteAccountBtn').addEventListener('click', async () => {
  if (!cloudMode) return;
  if (!confirm('Apagar sua conta e TODOS os seus dados (perfil, registros, fotos, curtidas e comentários)? Isso não pode ser desfeito.')) return;
  if (!confirm('Tem certeza? Seus registros na nuvem serão apagados para sempre.')) return;
  try {
    const { data: mine } = await sb.from('sightings').select('photo_url').eq('user_id', cloudUser.id);
    const paths = (mine || []).map((r) => storagePathFromUrl(r.photo_url)).filter(Boolean);
    if (paths.length) await sb.storage.from('photos').remove(paths);
    if (cloudProfile && cloudProfile.avatar_url) await deletePhotoByUrl(cloudProfile.avatar_url);
    const { error } = await sb.rpc('delete_own_account');
    if (error) throw error;
    await sb.auth.signOut();
    toast('Conta apagada.');
  } catch (err) {
    toastErr('Não consegui apagar a conta', err);
  }
});

/* --- export / import / wipe (dados deste aparelho) --- */
$('#exportBtn').addEventListener('click', async () => {
  const photos = {};
  for (const r of records) {
    if (!r.photoId) continue;
    if (isRemotePhoto(r.photoId)) {
      try {
        const res = await fetch(r.photoId);
        if (res.ok) photos[r.photoId] = await blobToDataURL(await res.blob());
      } catch (e) { /* foto da nuvem indisponível offline: segue sem ela */ }
    } else {
      const blob = await idbGet(r.photoId);
      if (blob) photos[r.photoId] = await blobToDataURL(blob);
    }
  }
  if (profile.avatarId && !isRemotePhoto(profile.avatarId)) {
    const blob = await idbGet(profile.avatarId);
    if (blob) photos[profile.avatarId] = await blobToDataURL(blob);
  }
  const data = { app: 'App de Aves (PWA)', version: 1, exportedAt: new Date().toISOString(), profile, records, photos };
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'app-de-aves-backup.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('Backup exportado.');
});
$('#importBtn').addEventListener('click', () => $('#importInput').click());
$('#importInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (cloudMode) {
    toast('Você está conectado: saia da conta para importar um backup neste aparelho, depois sincronize.');
    e.target.value = '';
    return;
  }
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.records)) throw new Error('formato');
    if (data.photos) {
      for (const [id, durl] of Object.entries(data.photos)) {
        try { await idbPut(id, dataURLToBlob(durl)); } catch (err) { /* ignora foto ruim */ }
      }
    }
    records = data.records;
    if (data.profile) profile = data.profile;
    saveRecords(); saveProfile();
    renderProgress(); renderLifers(); renderProfileView();
    toast('Backup importado: ' + records.length + ' registro(s).');
  } catch (err) { toast('Arquivo de backup inválido.'); }
  e.target.value = '';
});
$('#wipeBtn').addEventListener('click', async () => {
  if (cloudMode) {
    toast('Você está conectado: este botão só apaga os dados deste aparelho, não os da nuvem. Para apagar tudo, use "Apagar minha conta".');
    return;
  }
  if (!confirm('Apagar TODOS os seus dados deste aparelho (perfil, registros e fotos)? Isso não pode ser desfeito.')) return;
  for (const r of records) if (r.photoId && !isRemotePhoto(r.photoId)) await idbDelete(r.photoId);
  if (profile.avatarId && !isRemotePhoto(profile.avatarId)) await idbDelete(profile.avatarId);
  records = [];
  profile = { name: '', handle: '', city: '', bio: '', avatarId: '' };
  saveRecords(); saveProfile();
  try { localStorage.removeItem(LS_SYNC_MAP); } catch (e) { /* ok */ }
  renderProgress(); renderLifers(); renderProfileView();
  toast('Todos os dados foram apagados.');
});

/* ---------------- install prompt & service worker ---------------- */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $('#installBtn').classList.add('show');
});
$('#installBtn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $('#installBtn').classList.remove('show');
});
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* offline na 1ª visita: tenta de novo na próxima */ });
  });
}

/* ---------------- init ---------------- */
(async function init() {
  idb = await idbOpen();
  $('#regDate').value = todayISO();
  initSupabase();
  updateAuthUI();
  renderProgress();
  renderLifers();
  renderProfileView();
  loadSpecies();
  // Sem showScreen aqui: a página inicial é Entrar (ativa no HTML). Se
  // houver sessão salva, o setSession leva para o app quando ela voltar.
})();
