'use strict';
/* App de Aves — PWA pessoal (sem servidor).
   Dados no aparelho: localStorage (perfil + registros) e IndexedDB (fotos). */

const TOTAL_SPECIES = 1971;
const LS_RECORDS = 'aves_pwa_records_v1';
const LS_PROFILE = 'aves_pwa_profile_v1';
const NATAL = [-5.7936, -35.2056];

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
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------------- storage: records & profile ---------------- */
function loadJSON(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch (e) { return fallback; }
}
function saveJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { toast('Não foi possível salvar (armazenamento cheio?)'); }
}
let records = loadJSON(LS_RECORDS, []);
let profile = loadJSON(LS_PROFILE, { name: '', handle: '', city: '', bio: '', avatarId: '' });
const saveRecords = () => saveJSON(LS_RECORDS, records);
const saveProfile = () => saveJSON(LS_PROFILE, profile);

/* ---------------- storage: photos (IndexedDB) ---------------- */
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
  window.scrollTo({ top: 0 });
  if (name === 'lifers') renderLifers();
  if (name === 'especies') renderCatalog();
  if (name === 'perfil') renderProfileView();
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
  let lat = null, lng = null;
  if (mapReady && marker) { const ll = marker.getLatLng(); lat = +ll.lat.toFixed(6); lng = +ll.lng.toFixed(6); }

  let rec;
  if (editingId) {
    rec = records.find((r) => r.id === editingId);
    if (!rec) { clearForm(); return; }
    rec.sci = sci; rec.name = name; rec.date = date; rec.location = location; rec.notes = notes;
    if (lat !== null) { rec.lat = lat; rec.lng = lng; }
    if (pendingPhotoBlob) {
      const newId = uid();
      if (await idbPut(newId, pendingPhotoBlob)) {
        if (rec.photoId) await idbDelete(rec.photoId);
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
      '<div class="btn-row" style="margin-top:6px">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-edit="' + r.id + '">Editar</button>' +
        '<button type="button" class="btn btn-danger btn-sm" data-del="' + r.id + '">Excluir</button>' +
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
    records = records.filter((r) => r.id !== rec.id);
    if (rec.photoId) await idbDelete(rec.photoId);
    saveRecords();
    closeModal();
    renderLifers(); renderProgress();
    toast('Avistamento excluído.');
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

/* ---------------- profile ---------------- */
async function renderProfileView() {
  renderProgress();
  $('#pfNameView').textContent = profile.name || 'Observador(a)';
  $('#pfHandleView').textContent = profile.handle ? '@' + profile.handle.replace(/^@/, '') : '@observador';
  $('#pfCityView').textContent = profile.city || 'Brasil';
  const av = $('#pfAvatar');
  if (profile.avatarId) {
    const url = await photoURL(profile.avatarId);
    av.innerHTML = url ? '<img src="' + url + '" alt="Foto de perfil">' : '🐦';
  } else av.textContent = '🐦';
  $('#pfName').value = profile.name || '';
  $('#pfHandle').value = profile.handle || '';
  $('#pfCity').value = profile.city || '';
  $('#pfBio').value = profile.bio || '';
}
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
  profile.name = $('#pfName').value.trim();
  profile.handle = $('#pfHandle').value.trim().replace(/^@/, '');
  profile.city = $('#pfCity').value.trim();
  profile.bio = $('#pfBio').value.trim();
  if (pendingAvatarBlob) {
    const id = uid();
    if (await idbPut(id, pendingAvatarBlob)) {
      if (profile.avatarId) await idbDelete(profile.avatarId);
      profile.avatarId = id;
    }
    pendingAvatarBlob = null;
  }
  saveProfile();
  renderProfileView();
  toast('Perfil salvo.');
});

/* --- export / import / wipe --- */
$('#exportBtn').addEventListener('click', async () => {
  const photos = {};
  for (const r of records) {
    if (r.photoId) {
      const blob = await idbGet(r.photoId);
      if (blob) photos[r.photoId] = await blobToDataURL(blob);
    }
  }
  if (profile.avatarId) {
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
  if (!confirm('Apagar TODOS os seus dados deste aparelho (perfil, registros e fotos)? Isso não pode ser desfeito.')) return;
  for (const r of records) if (r.photoId) await idbDelete(r.photoId);
  if (profile.avatarId) await idbDelete(profile.avatarId);
  records = [];
  profile = { name: '', handle: '', city: '', bio: '', avatarId: '' };
  saveRecords(); saveProfile();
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
  renderProgress();
  renderLifers();
  renderProfileView();
  loadSpecies();
  showScreen('registrar');
})();
