const HOME = 'user';   // satu URL untuk admin & peserta; PAGE mengikuti peran akun yang login
let PAGE = HOME;
/* penyimpanan sesi aman: jika sessionStorage diblokir browser (mode privasi / browser bawaan aplikasi), pakai memori */
const SS = (() => {
  try { sessionStorage.setItem('__t', '1'); sessionStorage.removeItem('__t'); return sessionStorage; }
  catch (e) { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, clear: () => { for (const k in m) delete m[k]; } }; }
})();
/* tampilkan pesan jika ada error skrip, agar tidak sekadar layar kosong di HP */
window.addEventListener('error', e => {
  if (/ResizeObserver/.test(e.message || '')) return;
  const b = document.createElement('div');
  b.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99;background:#c62828;color:#fff;padding:8px 12px;font:13px sans-serif';
  b.textContent = 'Terjadi kesalahan: ' + (e.message || 'tidak diketahui') + '. Muat ulang halaman atau buka di Chrome/Safari.';
  document.body.appendChild(b);
});
let EV = '', EPID = '', DBEV = '', ED = '', T = SS.getItem('t'), R = SS.getItem('r'), D = {}, tab = '';
const $ = id => document.getElementById(id);
const num = x => String(x == null ? '' : x).replace(/\D/g, '');                       // "250.000" -> "250000"
const fmtN = n => { const d = num(n).replace(/^0+(?=\d)/, ''); return d.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };   // 250000 -> "250.000"
/* ---------- Input tanggal berformat dd/mm/yyyy (disimpan & dikirim ke server sebagai yyyy-MM-dd) ---------- */
const dmy = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s == null ? '' : s)); return m ? m[3] + '/' + m[2] + '/' + m[1] : String(s == null ? '' : s); };
function dmyIso(s) {
  s = String(s || '').trim(); if (!s) return '';
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3], t = new Date(y, mo - 1, d);
  return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d ? y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0') : null;
}
function tglMask(el) {
  const g = el.value.replace(/\D/g, '').slice(0, 8);
  el.value = g.length > 4 ? g.slice(0, 2) + '/' + g.slice(2, 4) + '/' + g.slice(4) : g.length > 2 ? g.slice(0, 2) + '/' + g.slice(2) : g;
  el.style.borderColor = '';
}
function tglCek(el) {
  if (el.value && dmyIso(el.value) === null) { el.style.borderColor = '#ef5350'; toast('Format tanggal harus dd/mm/yyyy (contoh 17/05/2012) dan tanggalnya harus valid', 1); }
}
function tglSync(id) { const t = $(id), p = $(id + '_p'); if (t && p) p.value = dmyIso(t.value) || ''; }   // isi kalender dari teks sebelum dibuka
function tglInp(id, iso) {
  return `<span class="tgw"><input id="${id}" class="tgl" type="text" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="dd/mm/yyyy" value="${esc(dmy(iso))}" oninput="tglMask(this)" onblur="tglCek(this)">
  <span class="tgb" aria-hidden="true">📅</span><input id="${id}_p" class="tgp" type="date" tabindex="-1" title="Pilih dari kalender" onmousedown="tglSync('${id}')" onfocus="tglSync('${id}')" onclick="try{this.showPicker()}catch(e){}" onchange="$('${id}').value=dmy(this.value);$('${id}').style.borderColor=''"></span>`;
}
(() => { const st = document.createElement('style'); st.textContent = '.tgw{position:relative;display:block}.tgw .tgl{padding-right:44px}.tgw .tgb{position:absolute;right:12px;top:50%;transform:translateY(-50%);font-size:16px;line-height:1;pointer-events:none}.tgw .tgp{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:36px;height:32px;opacity:0;cursor:pointer;border:0;padding:0;margin:0;z-index:2}.tgw .tgp::-webkit-calendar-picker-indicator{position:absolute;top:0;left:0;width:100%;height:100%;margin:0;padding:0;cursor:pointer}'; document.head.appendChild(st); })();
const v = id => {
  const e = $(id);
  if (e.classList && e.classList.contains('tgl')) { const r = dmyIso(e.value); if (r === null) { e.style.borderColor = '#ef5350'; toast('Format tanggal harus dd/mm/yyyy (contoh 17/05/2012)', 1); throw new Error('Format tanggal tidak valid'); } return r; }
  return e.classList && e.classList.contains('uang') ? num(e.value) : e.value;
};
/* semua kolom bernominal (class "uang") otomatis berformat titik ribuan saat diketik */
document.addEventListener('input', e => {
  const el = e.target;
  if (!el || !el.classList || !el.classList.contains('uang')) return;
  const pos = el.selectionStart == null ? el.value.length : el.selectionStart, before = num(el.value.slice(0, pos)).length;
  el.value = fmtN(el.value);
  let n = 0, i = 0; while (i < el.value.length && n < before) { if (/\d/.test(el.value[i])) n++; i++; }
  if (el.setSelectionRange) try { el.setSelectionRange(i, i); } catch (x) {}
});
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const fTgl = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || '')); return m ? `${+m[3]} ${BLN[+m[2] - 1]} ${m[1]}` : '-'; };
const lokHtml = (e, mb) => e.Lokasi ? `<p style="margin:0 0 ${mb || 4}px">📍 Lokasi: ${esc(e.Lokasi)}</p>` : '';
/* Hari terakhir pendaftaran: H-2 (mulai H-1 ditutup), atau TanggalTutup jika lebih awal. Harus sama dengan batasDaftar_ di Code.gs */
const batasDaftar = e => {
  const tutup = String(e.TanggalTutup || ''), mulai = String(e.TanggalMulai || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(mulai)) return tutup;
  const h2 = new Date(Date.parse(mulai + 'T00:00:00Z') - 2 * 864e5).toISOString().slice(0, 10);
  return tutup && tutup < h2 ? tutup : h2;
};
const tutupTxt = e => batasDaftar(e) ? fTgl(batasDaftar(e)) : '';
const tglEv = e => { if (!e.TanggalMulai) return 'Tanggal pelaksanaan belum diisi'; const a = fTgl(e.TanggalMulai), b = fTgl(e.TanggalSelesai || e.TanggalMulai); return a === b ? a : a + ' s/d ' + b; };
/** Pengumuman untuk pengguna: yang tanggalnya sudah lewat (sebelum hari ini) tidak ditampilkan. Admin tetap melihat semuanya. */
const pengAktif = arr => { const t = new Date(), h = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); return (arr || []).filter(p => !p.Tanggal || String(p.Tanggal) >= h); };
const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const APP_VER = 'v2026.11.28';   // ubah sesuai versi rilis
/* ---------- Notifikasi pop up di tengah halaman: sukses, gagal, info, proses, peringatan, konfirmasi ---------- */
const POP_JENIS = {
  sukses: ['✓', '#2e7d32', 'Berhasil'], gagal: ['✕', '#c62828', 'Gagal'], info: ['i', '#1565c0', 'Informasi'],
  proses: ['', '#1565c0', 'Mohon tunggu'], peringatan: ['!', '#ef6c00', 'Perhatian'], tanya: ['?', '#ef6c00', 'Konfirmasi'], hapus: ['🗑', '#c62828', 'Konfirmasi Hapus']
};
function popCss() {
  if (document.getElementById('popcss')) return;
  const c = document.createElement('style'); c.id = 'popcss';
  c.textContent = `.pop{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;z-index:200;pointer-events:none}
.pop.kunci{z-index:210;pointer-events:auto;background:#000a;backdrop-filter:blur(3px)}
.popk{pointer-events:auto;position:relative;overflow:hidden;width:min(400px,100%);max-height:85vh;display:flex;flex-direction:column;background:var(--card,#fff);color:var(--t,#222);border:1px solid var(--bd,#ddd);border-top:5px solid var(--w);border-radius:18px;padding:22px 22px 20px;text-align:center;box-shadow:0 24px 70px #000a;animation:popm .28s cubic-bezier(.2,1.4,.4,1)}
.popi{width:68px;height:68px;flex:none;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 34px/1 system-ui,sans-serif;color:#fff;background:var(--w);box-shadow:0 0 0 9px color-mix(in srgb,var(--w) 22%,transparent)}
.popi.putar{background:none;box-shadow:none;border:6px solid color-mix(in srgb,var(--w) 25%,transparent);border-top-color:var(--w);animation:popp .8s linear infinite}
.popk h3{margin:4px 0 6px}
.popk p{margin:0;white-space:pre-line;overflow:auto;overflow-wrap:anywhere}
.popb{display:flex;gap:10px;justify-content:center;margin-top:18px}
.popb button{min-width:110px;margin:0}
.popg{position:absolute;left:0;bottom:0;height:4px;background:var(--w);animation:popg linear forwards}
@keyframes popm{from{opacity:0;transform:scale(.7) translateY(20px)}}
@keyframes popp{to{transform:rotate(360deg)}}
@keyframes popg{from{width:100%}to{width:0}}
@media(prefers-reduced-motion:reduce){.popk,.popi.putar{animation:none}}`;
  document.head.appendChild(c);
}
function popBuat(jenis, pesan) {
  popCss();
  const [ikon, warna, judul] = POP_JENIS[jenis], el = document.createElement('div');
  el.className = 'pop';
  el.innerHTML = `<div class="popk" style="--w:${warna}" role="alertdialog" aria-modal="true"><div class="popi${jenis === 'proses' ? ' putar' : ''}">${ikon}</div><h3>${judul}</h3><p></p></div>`;
  el.querySelector('p').textContent = msg2teks(pesan);
  return el;
}
const msg2teks = m => String(m == null ? '' : m);
let popAktif, popWaktu;
/** Notifikasi singkat, menutup sendiri. Pesan berakhiran "…" (atau "… 1/5") tampil sebagai proses. */
function toast(msg, bad) {
  const jenis = bad ? 'gagal' : /(…|\.\.\.)(\s*\d+\/\d+)?$/.test(msg2teks(msg)) ? 'proses' : 'sukses';
  const el = popBuat(jenis, msg), lama = bad ? 4500 : jenis === 'proses' ? 60000 : 2200;
  clearTimeout(popWaktu); if (popAktif) popAktif.remove();
  popAktif = el;
  if (jenis !== 'proses') {
    const k = el.firstChild, g = document.createElement('div');
    g.className = 'popg'; g.style.animationDuration = lama + 'ms'; k.appendChild(g);
    k.style.cursor = 'pointer'; k.onclick = () => el.remove();
  }
  document.body.appendChild(el);
  popWaktu = setTimeout(() => el.remove(), lama);
}
/** Dialog yang menunggu tombol ditekan. Hasil: true = setuju. Dialog berikutnya antre. */
let popAntre = Promise.resolve();
function popDialog(jenis, pesan, tombol) {
  const hasil = popAntre.then(() => new Promise(selesai => {
    clearTimeout(popWaktu); if (popAktif) popAktif.remove();
    const el = popBuat(jenis, pesan), baris = document.createElement('div'), sebelum = document.activeElement;
    el.classList.add('kunci'); baris.className = 'popb';
    const tutup = ya => { document.removeEventListener('keydown', tekan, true); el.remove(); if (sebelum && sebelum.focus) sebelum.focus(); selesai(ya); };
    const tekan = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tutup(false); } };
    tombol.forEach(([label, kelas, ya]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = kelas; b.onclick = () => tutup(ya); baris.appendChild(b); });
    el.firstChild.appendChild(baris);
    document.addEventListener('keydown', tekan, true);
    document.body.appendChild(el);
    baris.firstChild.focus();   // tombol pertama: Batal pada konfirmasi, OK pada pemberitahuan
  }));
  popAntre = hasil;
  return hasil;
}
function tanya(pesan) {
  const hapus = /hapus|kosongkan|batalkan/i.test(pesan.split('\n')[0]);
  return popDialog(hapus ? 'hapus' : 'tanya', pesan, [['Batal', 's', false], [hapus ? 'Ya, Hapus' : 'Ya, Lanjutkan', 'g', true]]);
}
function beritahu(pesan) {
  const jenis = /dilewati|tidak disimpan|tidak ditemukan|dua kali/i.test(pesan) ? 'peringatan' : /berhasil/i.test(pesan) ? 'sukses' : 'info';
  return popDialog(jenis, pesan, [['OK', 'g', true]]);
}
/* indikator loading: selama menunggu server, layar dikunci agar tombol tidak terklik dua kali */
let SIBUK = 0, tTampil, tTutup;
const API_LATAR = ['logout', 'appLogo', 'jumlahPeserta', 'publicPoster', 'notif', 'percakapan', 'kirimPesan'];   // berjalan di belakang, tanpa mengunci layar
function sibuk(n) {
  SIBUK = Math.max(0, SIBUK + n);
  let el = $('sibuk');
  if (SIBUK) {
    clearTimeout(tTutup);
    if (el) return;
    el = document.createElement('div'); el.id = 'sibuk'; el.setAttribute('role', 'status');
    el.innerHTML = '<div><i></i>Memproses…</div>';
    document.body.appendChild(el);
    tTampil = setTimeout(() => el.classList.add('lihat'), 250);   // proses cepat tidak berkedip
  } else {
    tTutup = setTimeout(() => { clearTimeout(tTampil); const x = $('sibuk'); if (x) x.remove(); }, 80);   // jeda antar panggilan beruntun
  }
}
window.addEventListener('keydown', e => { if (SIBUK && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); } }, true);
/* Enter = pindah ke isian berikutnya; di isian terakhir fokus ke tombol simpan (Enter sekali lagi untuk menyimpan) */
document.addEventListener('keydown', e => {
  const t = e.target;
  if ((e.key !== 'Enter' && e.keyCode !== 13) || e.repeat || e.defaultPrevented || e.isComposing || !t.matches('input, select') || /^(button|submit|file|hidden)$/.test(t.type)) return;
  e.preventDefault();
  isianBerikut(t);
});
function isianBerikut(t) {
  const area = t.closest('.card') || $('m').contains(t) && $('m') || document.body;
  const tampak = x => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length > 0;   // tabIndex -1: kalender tersembunyi
  const isian = [...area.querySelectorAll('input:not([type=hidden]):not([type=file]), select, textarea')].filter(x => tampak(x) && !x.readOnly);
  const n = isian[isian.indexOf(t) + 1];
  if (n) { n.focus(); if (n.select && n.tagName === 'INPUT') n.select(); return; }
  const b = [...area.querySelectorAll('button:not(.s):not(.r)')].find(x => tampak(x) && t.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING);
  if (b) { if (t.closest('.auth')) b.click(); else b.focus(); }   // Login/Daftar: langsung dijalankan
}
const API_ENDPOINT = 'https://api.appledesk.my.id';
const API_GET = ['publicHome', 'publicDashboard', 'publicData', 'publicPoster', 'appLogo', 'hasilPublik', 'hasilPdfPublik'];   // HANYA data publik; aksi lain lewat POST

async function api(a, p) {
  const kunci = API_LATAR.indexOf(a) < 0;
  if (kunci) sibuk(1);
  try {
    const pakaiGet = API_GET.indexOf(a) >= 0;
    const url = pakaiGet
      ? API_ENDPOINT + '?' + new URLSearchParams(Object.assign({ action: a, payload: JSON.stringify(p || {}) }, T ? { nc: Date.now() } : {})).toString()
      : API_ENDPOINT;
    const opt = pakaiGet
      ? { method: 'GET' }
      : { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: a, token: T, payload: p || {} }) };
    const resp = await fetch(url, opt);
    const r = await resp.json();
    if (r && r.ok) return r.data;
    throw new Error((r && r.error) || 'Server tidak memberi jawaban, coba lagi');
  } catch (e) {
    throw e;
  } finally {
    if (kunci) sibuk(-1);
  }
}
async function run(a, p, okMsg, after) {
  try { const r = await api(a, p); if (okMsg) toast(okMsg); if (after) await after(r); return r; }
  catch (e) { toast(e.message, 1); if (/Sesi/.test(e.message)) logout(true); }
}
const opts = (arr, val, txt, ph) => '<option value="">' + (ph || '-- pilih --') + '</option>' + arr.map(x => `<option value="${esc(x[val])}">${esc(x[txt])}</option>`).join('');
const tbl = (cols, rows, act) => rows.length ? `<div class="tw"><table><tr>${cols.map(c => '<th>' + c[0] + '</th>').join('')}${act ? '<th></th>' : ''}</tr>${rows.map(r => '<tr>' + cols.map(c => '<td>' + (c[2] ? c[2](r) : esc(r[c[1]])) + '</td>').join('') + (act ? '<td>' + act(r) + '</td>' : '') + '</tr>').join('')}</table></div>` : '<p><i>Belum ada data.</i></p>';
const klabel = l => { if (!l || !l.ID) return '-'; const j = byId(D.jenis || [], l.JenisID); return [j.JenisEvent, l.Nama, j.Nama, byId(D.kategori || [], l.KategoriID).Nama, l.JenisKelamin].filter(Boolean).join(' '); };
const jnOpts = je => { const ada = (D.jenis || []).filter(j => j.EventID === EV && j.JenisEvent === je).map(j => j.Nama); const o = ['Perorangan', 'Beregu'].filter(n => ada.indexOf(n) < 0); return o.length ? o.map(n => `<option>${n}</option>`).join('') : '<option value="">(semua sudah ditambahkan)</option>'; };
const kopts = arr => '<option value="">-- pilih kelas --</option>' + arr.map(l => `<option value="${esc(l.ID)}">${esc(klabel(l))} (${rp(l.Biaya)})</option>`).join('');
const byId = (arr, id) => arr.find(x => x.ID === id) || {};

/* Tampilan dashboard statistik: adm=true (admin, lengkap) / false (publik: tanpa biaya & tanpa notifikasi admin) */
/* Kartu Jadwal Event pada Overview */
function jadwalCard(id, adm) {
  const e = byId((adm || R === 'user' ? D.events : HM && HM.events) || [], id);
  if (!e.ID) return '';
  const hari = t => Math.round((new Date(t + 'T00:00:00') - new Date().setHours(0, 0, 0, 0)) / 864e5);
  const mulai = e.TanggalMulai || '', akhir = e.TanggalSelesai || mulai;
  const status = e.Selesai ? 'Event selesai' : !mulai ? 'Tanggal belum diatur' : hari(mulai) > 0 ? 'H-' + hari(mulai) : hari(akhir) >= 0 ? 'Sedang berlangsung' : 'Event selesai';
  const sisa = batasDaftar(e) ? hari(batasDaftar(e)) : null;
  const daftar = e.Selesai || sisa === null ? '' : sisa < 0 ? 'Pendaftaran ditutup' : sisa === 0 ? 'Hari terakhir pendaftaran' : 'Pendaftaran berakhir ' + sisa + ' hari lagi';
  const hasil = !e.HasilBuka ? '' : adm ? `<button class="g" onclick="openHasil('${esc(e.ID)}')">📊 Hasil Event</button>` : R === 'user' ? juaraBtn(e) : `<button class="g" onclick="showHasilPub('${esc(e.ID)}')">📊 Hasil Event</button>`;
  return `<div class="card"><h4 style="margin-top:0">Jadwal Event</h4>
    <p style="margin:0 0 10px;font:700 34px/1.1 'Barlow Condensed',sans-serif">${status}</p>
    ${mulai ? `<p style="margin:4px 0">📅 ${tglPanjang(mulai)}${akhir !== mulai ? ' s.d. ' + tglPanjang(akhir) : ''}</p>` : ''}
    <p style="margin:4px 0">📍 ${esc(e.Lokasi || '-')}</p>
    ${daftar ? `<p style="margin:4px 0">⏳ ${daftar}</p>` : ''}${hasil}</div>`;
}

function dashHtml(d, adm) {
    const cur = d.ringkasan.find(e => e.ID === d.eventId) || {};
    const head = `<div class="card"><h3 style="margin:0">📈 Overview · ${esc(cur.Nama || '')}</h3></div>`;
    if (!d.kpi) return '<div class="card"><i>Data event tidak ditemukan.</i></div>';
    const k = d.kpi, tot = k.putra + k.putri, pp = tot ? Math.round(k.putra / tot * 100) : 0;
    const pct = k.kelasTotal ? Math.round(k.kelasTerisi / k.kelasTotal * 100) : 0;
    const bars = (arr, a, b, col) => { const mx = Math.max(1, ...arr.map(x => x[b])); return arr.length ? arr.map(x => `<div class="bar"><span class="bl" title="${esc(x[a])}">${esc(x[a])}</span><div class="bt"><i style="width:${Math.max(4, x[b] / mx * 100)}%;background:${col}"></i></div><b>${x[b]}</b></div>`).join('') : '<p><i>Belum ada data.</i></p>'; };
    const h7 = d.harian.slice(-7), mxh = Math.max(1, ...h7.map(x => x.v));
    const spark = `<svg viewBox="0 0 280 70" width="100%" height="70">${h7.map((x, i) => { const h = x.v ? Math.max(3, x.v / mxh * 58) : 1; return `<rect x="${i * 40 + 2}" y="${64 - h}" width="16" height="${h}" rx="2" style="fill:${x.v ? 'var(--c)' : 'var(--track)'}"><title>${x.t}: ${x.v} pendaftaran</title></rect>`; }).join('')}</svg>`;
    const w7 = d.harian.slice(-7).reduce((a, x) => a + x.v, 0), peak = h7.reduce((a, x) => x.v > a.v ? x : a, { v: 0 });
    const ins = [];
    if (d.perKontingen[0]) ins.push(`Kontingen terbesar: <b>${esc(d.perKontingen[0].n)}</b> (${d.perKontingen[0].atlet} atlet, ${d.perKontingen[0].kelas} kelas).`);
    if (tot) ins.push(`Perbandingan atlet Putra : Putri = <b>${k.putra} : ${k.putri}</b>.`);
    if (k.kelasTotal) ins.push(`<b>${k.kelasTerisi}</b> dari ${k.kelasTotal} kelas sudah terisi (${pct}%)${k.kelasTotal - k.kelasTerisi ? `, <b>${k.kelasTotal - k.kelasTerisi}</b> kelas belum ada peserta` : ''}.`);
    if (d.topKelas[0] && d.topKelas[0].n !== '-') ins.push(`Kelas terpopuler: <b>${esc(d.topKelas[0].n)}</b> (${d.topKelas[0].v} peserta).`);
    ins.push(`Pendaftaran 7 hari terakhir: <b>${w7}</b>${peak.v ? `; puncak pada ${esc(peak.t)} (${peak.v})` : ''}.`);
    if (d.perguruan[0] && d.perguruan[0].n !== '-') ins.push(`Perguruan terbanyak: <b>${esc(d.perguruan[0].n)}</b> (${d.perguruan[0].v} pendaftaran).`);
    return head + `
    <div class="kpis">
      <div class="kpi"><div class="ki">🚩</div><div><div class="kv">${k.kontingen}</div><div class="kl">Kontingen</div></div></div>
      <div class="kpi"><div class="ki">🥋</div><div><div class="kv">${k.atlet}</div><div class="kl">Atlet</div></div></div>
      <div class="kpi"><div class="ki">📋</div><div><div class="kv">${k.pendaftaran}</div><div class="kl">Pendaftaran Kelas</div></div></div>
      <div class="kpi"><div class="ki" style="color:#1e88e5">♂</div><div><div class="kv">${k.putra}</div><div class="kl">Atlet Putra</div></div></div>
      <div class="kpi"><div class="ki" style="color:#ec407a">♀</div><div><div class="kv">${k.putri}</div><div class="kl">Atlet Putri</div></div></div>
      <div class="kpi"><div class="ki">🏯</div><div><div class="kv">${k.perguruan || 0}</div><div class="kl">Perguruan</div></div></div>
      ${adm ? `<div class="kpi"><div class="ki">💰</div><div><div class="kv" style="font-size:18px">${rp(k.biaya)}</div><div class="kl">Total Biaya Pendaftaran</div></div></div>` : ''}
    </div>
    <div class="ovr">
    <div class="dg">
      ${jadwalCard(d.eventId, adm)}
      <div class="card"><h4 style="margin-top:0">Tren Pendaftaran (7 hari)</h4>${spark}</div>
      <div class="card"><h4 style="margin-top:0">Komposisi Putra / Putri</h4><div style="display:flex;gap:16px;align-items:center">
        <div class="donut" style="background:${tot ? `conic-gradient(#1e88e5 0 ${pp}%,#ec407a ${pp}% 100%)` : '#e0e0e0'}"><div><b>${tot}</b>atlet</div></div>
        <div><p style="margin:4px 0"><span style="color:#1e88e5">●</span> Putra: <b>${k.putra}</b></p><p style="margin:4px 0"><span style="color:#ec407a">●</span> Putri: <b>${k.putri}</b></p></div></div></div>
    </div>
    <div class="baris4">
      <div class="card"><h4 style="margin-top:0">Kelas Terisi</h4><div class="bar"><div class="bt" style="height:18px"><i style="width:${pct}%;background:#43a047"></i></div><b style="min-width:44px">${pct}%</b></div>
        <p style="margin:4px 0">${k.kelasTerisi} dari ${k.kelasTotal} kelas memiliki peserta.</p>
        ${d.kelasKosong.length ? `<p style="margin:6px 0 2px"><small>Belum ada peserta:</small></p>${d.kelasKosong.map(x => `<span class="chip">${esc(x)}</span>`).join('')}` : ''}</div>
      <div class="card"><h4 style="margin-top:0">Pendaftaran per Jenis Event & Pertandingan</h4>${bars(d.perJenis, 'n', 'v', '#ef6c00')}</div>
      <div class="card"><h4 style="margin-top:0">5 Perguruan Terbanyak</h4>${bars(d.perguruan, 'n', 'v', '#7cb342')}</div>
      <div class="card"><h4 style="margin-top:0">Pendaftaran per Kelompok Umur</h4>${bars(d.perUmur, 'n', 'v', '#8e24aa')}</div>
    </div>
    <div class="dg">
      <div class="card"><h4 style="margin-top:0">Atlet per Kontingen</h4>${bars(d.perKontingen, 'n', 'atlet', '#e53935')}${d.kontingenLain ? `<p><small>+${d.kontingenLain} kontingen lainnya</small></p>` : ''}</div>
      <div class="card"><h4 style="margin-top:0">5 Kelas Terpopuler</h4>${bars(d.topKelas, 'n', 'v', '#00acc1')}</div>
      <div class="card"><h4 style="margin-top:0">💡 Insight</h4><ul class="ins">${ins.map(x => `<li>${x}</li>`).join('')}</ul></div>
    </div>
    </div>`;
}

/* ---------- Auth ---------- */
/* kanan atas header: halaman publik -> tombol Masuk/Daftar; sudah login -> nama */
/* tombol Keluar di header, di kanan sapaan (hanya setelah login) */
const BTN_KELUAR = '<button type="button" class="keluar" onclick="logout()" title="Keluar" aria-label="Keluar"><img src="data:image/png;base64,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" alt="Keluar" width="46" height="45"></button>';
function setHdr(nama, html) {
  const isi = html ? html : nama ? esc(nama) : '';
  $('who').innerHTML = isi ? `${T ? loncengHtml() : ''}<details class="akunm"><summary><span class="ik">👤</span><span class="nm">${isi}</span></summary><div><button onclick="bukaProfil()">Profil</button><button onclick="logout()">Keluar</button></div></details>` : (PAGE === 'user' ? '<span class="hbs"><button class="hb member" onclick="showAuth()">LOGIN</button></span>' : '');
}
/* ---------- Hasil Event (publik, tombol di Dashboard) ---------- */
async function showHasilPub(id) {
  $('m').innerHTML = '<div id="c"><div class="card"><i>Memuat hasil event…</i></div></div>';
  const kotak = $('c');
  const d = await run('hasilPublik', { eventId: id });
  if (!kotak.isConnected) return;
  if (!d) { showEvent(id); return; }
  JU = { p: [], j: d.juara || [] };
  const ord = { Emas: 1, Perak: 2, Perunggu: 3 }, ico = { Emas: '🥇', Perak: '🥈', Perunggu: '🥉' };
  const grp = (arr) => { const g = {}; arr.forEach(x => (g[x.KelasID] = g[x.KelasID] || { k: x.Kelas, l: [] }).l.push(x)); return Object.keys(g).map(k => g[k]).sort((a, b) => a.k.localeCompare(b.k, 'id')); };
  const jk = grp(d.juara || []), pk = grp(d.peserta || []);
  $('c').innerHTML = `<p><button class="s" onclick="showEvent('${esc(d.event.ID)}')">← Kembali ke Event</button></p>
  <div class="card"><h3 style="margin-top:0">📊 Hasil Event · ${esc(d.event.Nama)}</h3>
  <p style="margin:0 0 8px"><small>Berisi Daftar Perolehan Medali, Daftar Juara per Kelas dan Daftar Peserta per Kelas. File PDF (A4 portrait) juga mencantumkan nama Bagan Pertandingan sebelum dan sesudah dipertandingkan. File bagan dapat dilihat di bagian Bagan Pertandingan.</small></p>
  <button class="g" onclick="pdfHasilPub('${esc(d.event.ID)}')">⬇ Unduh PDF</button></div>
  <div class="card"><h3 style="margin-top:0">🏅 Daftar Perolehan Medali Berdasarkan Kontingen</h3>${medaliHtml('Kontingen')}</div>
    ${adaPg() ? `<div class="card"><h3 style="margin-top:0">🏅 Daftar Perolehan Medali Berdasarkan Perguruan</h3>${medaliHtml('Perguruan')}</div>` : ''}
  <div class="card"><h3 style="margin-top:0">🥇 Daftar Juara per Kelas</h3>${jk.length ? jk.map((o, i) => `<h4 style="margin:12px 0 6px">${i + 1}. ${esc(o.k)}</h4><div class="tw rapi juara"><table><tr><th style="width:90px">Peringkat</th><th>Nama Atlet</th><th>Kontingen</th><th>Perguruan</th></tr>${o.l.slice().sort((x, y) => ord[x.Peringkat] - ord[y.Peringkat]).map(j => `<tr><td>${ico[j.Peringkat]} ${ord[j.Peringkat]}</td><td>${esc(j.Nama)}</td><td>${esc(j.Kontingen)}</td><td>${esc(j.Perguruan)}</td></tr>`).join('')}</table></div>`).join('') : '<p><i>Belum ada data juara.</i></p>'}</div>
  ${(d.bob || []).length ? `<div class="card"><h3 style="margin-top:0">🏆 BOB (Best of the Best)</h3>${tbl([['Kelas BOB', 'Kelas'], ['Peringkat', '', j => `${ico[j.Peringkat] || ''} ${ord[j.Peringkat] || esc(j.Peringkat)}`], ['Nama Atlet', 'Nama'], ['Kontingen', 'Kontingen'], ['Perguruan', 'Perguruan']], d.bob.slice().sort((a, b) => a.Kelas.localeCompare(b.Kelas, 'id') || ord[a.Peringkat] - ord[b.Peringkat]))}</div>` : ''}
  ${[['Belum', '⏳ Bagan Sebelum Pertandingan'], ['Sudah', '✅ Bagan Sesudah Pertandingan']].map(([st, jd]) => { const l = (d.bagan || []).filter(x => x.Status === st); return !l.length ? '' : `<div class="card"><h3 style="margin-top:0">${jd}</h3>${l.length ? tbl([['Nama Bagan', 'Nama']], l, x => `<button class="s g" onclick="bacaBagan('${esc(x.ID)}')">📄 Lihat</button>`) : '<p><i>Belum ada bagan.</i></p>'}</div>`; }).join('')}
  <div class="card"><h3 style="margin-top:0">🥋 Daftar Peserta per Kelas</h3>${pk.length ? pk.map((o, i) => { const l = o.l.slice().sort((a, b) => String(a.NamaLengkap).localeCompare(String(b.NamaLengkap))); return `<h4 style="margin:12px 0 6px">${i + 1}. ${esc(o.k)} <small style="color:var(--mut)">(${l.length} peserta)</small></h4>${tbl([['No', '', r => r._n], ['Nama Lengkap', 'NamaLengkap'], ['Nama Tim', 'Kontingen'], ['Nama Perguruan', 'Perguruan']], l.map((r, j) => Object.assign({}, r, { _n: j + 1 })))}`; }).join('') : '<p><i>Belum ada peserta.</i></p>'}</div>`;
}
async function pdfHasilPub(id) { unduhHasil(await run('hasilPdfPublik', { eventId: id })); }
/* Overview (statistik) satu event, halaman publik tanpa login */
async function showOverview(id) {
  if (!T) setHdr();
  pubShell('home', `<p><button class="s" onclick="showEvent('${esc(id)}')">← Kembali ke Event</button></p><div id="c"><div class="card"><i>Memuat overview…</i></div></div>`);
  window.scrollTo(0, 0);
  const kotak = $('c');
  if (!HM) await ambilHome();
  const d = await run('publicDashboard', { eventId: id });
  if (!kotak.isConnected) return;
  kotak.innerHTML = !d ? '<div class="card"><i>Overview gagal dimuat. Muat ulang halaman.</i></div>' : dashHtml(d.eventId === id ? d : { ringkasan: [] }, false);
}
/* ===== Halaman depan publik ===== */
/* Isi kontak panitia di sini. Baris yang kosong tidak ditampilkan. */
const KONTAK = { nama: 'AppleDesk', alamat: '', email: '', telepon: '', wa: '', facebook: '', youtube: '', instagram: '' };   // wa: 628xxxxxxxxxx
const IKON_KONTAK = 'data:image/png;base64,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';
let HM = null, HMI = 0, HMT = 0;
const POSTER = {};
const BLNP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tglPanjang = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? +m[3] + ' ' + BLNP[m[2] - 1] + ' ' + m[1] : '-'; };
const waLink = () => /^\d{8,15}$/.test(KONTAK.wa) ? 'https://wa.me/' + KONTAK.wa : '';
const urlAman = u => /^https:\/\//.test(u) ? u : '';

const keMenu = () => go(R === 'admin' ? 'event' : 'info');
function pubShell(aktif, isi) {
  clearInterval(HMT);
  if (aktif !== 'home') DAFTAR_TUTUP = false;
  document.body.classList.add('publik');
  const menu = [['home', '🏠 Home', 'showHome()'], ['tutor', '📘 Tutorial', 'showTutorial()'], ['about', 'ℹ️ Tentang', 'showTentang()']];
  if (T) menu.unshift(['menu', '👤 Menu Saya', 'keMenu()']);
  const link = [['Pendaftaran Peserta Karate', 'showAuth()'], ['Daftar Akun Manajer / Official', 'showReg()']].filter(x => !DAFTAR_TUTUP || x[1] !== 'showReg()');
  const sos = [['Facebook', KONTAK.facebook], ['YouTube', KONTAK.youtube], ['Instagram', KONTAK.instagram]].filter(x => urlAman(x[1]));
  $('m').innerHTML = `<div class="pnav"><div>${menu.map(x => `<button class="${x[0] === aktif ? 'on' : ''}" onclick="${x[2]}">${x[1]}</button>`).join('')}</div></div>
    <div class="pbody">${isi}</div>
    <footer class="pfoot"><div>
      <section><h4>${esc(KONTAK.nama)}</h4><p>Sistem Administrasi Event Karate</p>${[['Alamat', KONTAK.alamat], ['Email', KONTAK.email], ['Telepon', KONTAK.telepon]].filter(x => x[1]).map(x => `<p>${x[0]}: ${esc(x[1])}</p>`).join('')}<p><b>${esc(KONTAK.nama)}</b> © ${new Date().getFullYear()}</p><a href="https://wa.me/6281238384422" target="_blank" rel="noopener" class="wa-kaki"><img src="data:image/png;base64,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" alt="WhatsApp" width="112" height="37"></a></section>
      <section><h4>Layanan</h4>${link.map(x => `<p><a href="#" onclick="${x[1]};return false">${x[0]}</a></p>`).join('')}</section>
      ${sos.length ? `<section><h4>Media Sosial</h4>${sos.map(x => `<a class="sos" href="${esc(x[1])}" target="_blank" rel="noopener">${x[0]}</a>`).join('')}</section>` : ''}
    </div></footer>`;
}
async function ambilHome() {
  if (window.__pre && window.__pre.home) { HM = window.__pre.home; window.__pre.home = null; return HM; }
  const d = await run('publicHome'); if (d) HM = d; return HM;
}
function urutEvent() {
  const t = e => String(e.TanggalMulai || '');
  const aktif = HM.events.filter(e => !e.Selesai).sort((a, b) => t(a).localeCompare(t(b)));
  const lalu = HM.events.filter(e => e.Selesai).sort((a, b) => t(b).localeCompare(t(a)));
  return { aktif: aktif, lalu: lalu };
}
const gbr = (e, cls) => `<div class="${cls} poster" data-ev="${esc(e.ID)}"><span>🥋<br>${esc(e.Nama)}</span></div>`;
function isiPoster() {
  if (!HM) return;
  HM.events.filter(e => e.Poster).forEach(async e => {
    if (!(e.ID in POSTER)) POSTER[e.ID] = api('publicPoster', { eventId: e.ID }).catch(() => { delete POSTER[e.ID]; return ''; });
    const src = await POSTER[e.ID]; if (!src) return;
    document.querySelectorAll('.poster').forEach(el => {
      if (el.dataset.ev !== e.ID) return;
      const im = document.createElement('img'); im.src = src; im.alt = 'Poster ' + e.Nama; el.innerHTML = ''; el.appendChild(im);
    });
  });
}
function barisEvent(e) {
  const b = (i, l, v) => v ? `<div>${i} ${l}: ${esc(v)}</div>` : '';
  return `<article class="ev">${gbr(e, 'evimg')}<div class="evinfo"><a href="#" onclick="showEvent('${esc(e.ID)}');return false">${esc(e.Nama)}</a>
    ${b('📍', 'Lokasi', e.Lokasi)}${b('📅', 'Mulai', tglPanjang(e.TanggalMulai))}${b('📅', 'Selesai', tglPanjang(e.TanggalSelesai || e.TanggalMulai))}${b('👤', 'Ketua Panitia', e.KetuaPanitia)}
    <button class="det" onclick="showEvent('${esc(e.ID)}')">Detail</button></div></article>`;
}
function geser(n) {
  const s = document.querySelectorAll('.slide'); if (!s.length) return clearInterval(HMT);
  HMI = (HMI + n + s.length) % s.length;
  s.forEach((x, i) => x.classList.toggle('on', i === HMI));
}
async function showHome() {
  DAFTAR_TUTUP = false;
  if (!T) setHdr();
  pubShell('home', '<div class="card muat"><span></span><i>Memuat…</i></div>');
  const tanda = document.querySelector('.pbody');
  if (!await ambilHome()) { tanda.innerHTML = '<div class="card">Data gagal dimuat. Muat ulang halaman.</div>'; return; }
  if (!tanda.isConnected) return;   // pengguna sudah pindah halaman
  const u = urutEvent(), slide = (u.aktif.length ? u.aktif : u.lalu).slice(0, 5);
  HMI = 0;
  const daftar = (judul, arr, kosong) => `<div class="pcard"><h4>${judul}</h4>${arr.length ? arr.map(barisEvent).join('') : `<p class="kosong">${kosong}</p>`}</div>`;
  tanda.innerHTML = `<h3 class="pjudul">HOME</h3><div class="pgrid satu"><div>
      ${slide.length ? `<div class="slider">${slide.map((e, i) => `<div class="slide${i ? '' : ' on'}" onclick="showEvent('${esc(e.ID)}')">${gbr(e, 'slimg')}<div class="cap"><b>${esc(e.Nama)}</b><small>📍 ${esc(e.Lokasi || '-')}</small></div></div>`).join('')}
        ${slide.length > 1 ? '<button class="ar l" aria-label="Sebelumnya" onclick="geser(-1)">‹</button><button class="ar r" aria-label="Berikutnya" onclick="geser(1)">›</button>' : ''}</div>` : ''}
      ${daftar('EVENT AKTIF', u.aktif, 'Belum ada event aktif.')}
      ${u.lalu.length ? daftar('EVENT SEBELUMNYA', u.lalu, '') : ''}
    </div><aside>
      <div class="kontak"><span class="pil">HUBUNGI KAMI SEKARANG</span><div class="ikon"><img src="${IKON_KONTAK}" alt="Kontak" width="96" height="96"></div><p>Ada pertanyaan seputar pendaftaran? Hubungi panitia.</p>
        ${waLink() ? `<a class="wa" href="${waLink()}" target="_blank" rel="noopener">Chat WhatsApp</a>` : ''}</div>
      <div class="pcard ket"><h4>Ketentuan</h4>
        <p>Aplikasi ini digunakan untuk pendaftaran dan administrasi event karate yang diselenggarakan oleh panitia masing-masing.</p>
        <p>Jadwal, biaya, pembatalan, dan pengembalian dana mengikuti kebijakan panitia penyelenggara.</p>
        <p>Peserta wajib mengisi data dengan benar. Data yang tidak sesuai dapat menyebabkan pendaftaran ditolak.</p></div>
    </aside></div>`;
  if (slide.length > 1) HMT = setInterval(() => { if (document.querySelector('.slider:hover')) return; geser(1); }, 5000);
  isiPoster();
}
/* Kontak Person: satu tombol, berisi WA Panitia dan WA Admin */
function tombolKontak(e) {
  const link = [['Panitia', e.WA], ['Admin', e.Selesai ? '' : e.WAAdmin]].filter(   // event selesai: hanya kontak panitia
    x => /^\d{8,15}$/.test(x[1] || ''))
    .map(x => `<a href="https://wa.me/${x[1]}?text=${encodeURIComponent('Halo, saya ingin bertanya tentang ' + e.Nama)}" target="_blank" rel="noopener">💬 WA ${x[0]}</a>`).join('');
  return link ? ` <details class="kp"><summary>📞 Kontak Person</summary><div>${link}</div></details>` : '';
}
/* true bila tanggal hari ini sudah melewati batas pendaftaran event */
const lewatBatas = e => !!batasDaftar(e) && new Date().setHours(0, 0, 0, 0) > new Date(batasDaftar(e) + 'T00:00:00').getTime();
let DAFTAR_TUTUP = false;   // diisi saat halaman event dibuka; menyembunyikan pendaftaran akun baru
async function showEvent(id) {
  if (!HM && !await ambilHome()) return;
  const e = byId(HM.events, id); if (!e.ID) return showHome();
  DAFTAR_TUTUP = lewatBatas(e);
  pubShell('home', `<p><button class="s" onclick="showHome()">← Kembali</button></p><div class="pgrid"><div class="card">
      <h3 style="margin-top:0">${esc(e.Nama)}</h3><p>📍 ${esc(e.Lokasi || '-')}<br>📅 ${tglPanjang(e.TanggalMulai)} s.d. ${tglPanjang(e.TanggalSelesai || e.TanggalMulai)}
      ${batasDaftar(e) ? '<br>⏳ Batas pendaftaran: ' + tglPanjang(batasDaftar(e)) : ''}${e.KetuaPanitia ? '<br>👤 Ketua Panitia: ' + esc(e.KetuaPanitia) : ''}</p>
      <p style="white-space:pre-wrap">${esc(e.Informasi)}</p>
      <div class="tbar">${e.HasilBuka ? `<button class="g" onclick="showHasilPub('${esc(e.ID)}')">📊 Hasil Event</button>` : ''} ${e.Selesai ? '' : `<button onclick="showAuth()">${T ? 'Buka Menu Saya' : DAFTAR_TUTUP ? 'Login' : 'Daftar / Login'}</button>`} <button class="g" onclick="showPesertaPub('${esc(e.ID)}')">👥 Daftar Peserta</button>${!e.Selesai && e.BaganPra ? ` <button class="g" onclick="lihatBaganEvent('${esc(e.ID)}')">🗂️ Bagan</button>` : ''} <button class="g" onclick="showOverview('${esc(e.ID)}')">📈 Overview</button>${e.Proposal ? ` <button class="g" onclick="bacaProposal('${esc(e.ID)}')">📄 Proposal</button>` : ''}${tombolKontak(e)}</div></div>
    <aside>${gbr(e, 'dtimg')}</aside></div>
    ${infoEv(HM.pengumuman, e.ID).length ? `<div class="card"><h3 style="margin-top:0">📢 Info Event</h3>${isiInfo(infoEv(HM.pengumuman, e.ID))}</div>` : ''}`);
  $('m').querySelector('.pbody').id = 'c';   // tempat tampilan Hasil Event
  window.scrollTo(0, 0); isiPoster();
}
/* ---------- Info Event (per event; info lama tanpa event tampil di semua event) ---------- */
const infoEv = (arr, id) => pengAktif(arr).filter(x => !x.EventID || x.EventID === id).reverse();
const isiInfo = arr => arr.length ? arr.map(x => `<div class="infoit"><b>${esc(x.Judul)}</b><p style="white-space:pre-wrap;margin:4px 0">${esc(x.Deskripsi)}</p><small>${[x.Tempat && '📍 ' + esc(x.Tempat), x.Tanggal && '📅 ' + tglPanjang(x.Tanggal), x.Waktu && '🕒 ' + esc(x.Waktu)].filter(Boolean).join(' · ')}</small></div>`).join('') : '<i>Belum ada info untuk event ini.</i>';
function bukaInfo(id) { const el = $('inf-' + id); if (el) el.style.display = el.style.display === 'none' ? '' : 'none'; fitEdit(); }
/* ---------- Tutorial Manajer/Official ---------- */
/* Gambar tutorial disimpan di GitHub; halaman Apps Script mengambilnya dari alamat yang sama. */
const TUT_URL = typeof API_URL === 'undefined' ? 'https://apel-host.github.io/event/' : '';
const TUTORIAL = [
  ['Buat akun', ['Tekan <b>LOGIN</b>, lalu <b>Daftar</b>.', 'Isi Nama User, Email, No. WA, dan Password (min. 6 karakter). Tekan <b>Daftar</b>.', 'Tunggu akun <b>disetujui admin</b>.', 'Jika akun dibuatkan admin, langsung ke langkah 2.']],
  ['Login', ['Tekan <b>LOGIN</b>, isi Email dan Password, lalu <b>Masuk</b>.', 'Lupa password? Tekan <b>Lupa password?</b> dan ikuti kode yang dikirim ke email.']],
  ['Lengkapi profil', ['Tekan nama Anda (kanan atas) → <b>Profil</b>.', 'Isi <b>Nama Lengkap, Nama Kontingen, Alamat, No. WA</b>, lalu <b>Simpan</b>.', 'Password awal dari admin sebaiknya segera diganti di <b>Ganti Password</b>.']],
  ['Input atlet', ['Buka menu <b>Daftar Nama Atlet</b> → <b>+ Tambah Atlet</b>.', 'Isi Nama, Tempat dan Tanggal Lahir, Jenis Kelamin, Perguruan. Tekan <b>Simpan</b>.', 'Banyak atlet: <b>Unduh Template Excel</b>, isi, lalu unggah di <b>Import Atlet dari Excel</b>.']],
  ['Pilih event', ['Buka menu <b>Info Kejuaraan</b>.', 'Periksa tanggal, lokasi, biaya, dan <b>batas akhir pendaftaran</b>.', 'Tekan <b>Ajukan Akses</b>.']],
  ['Bayar biaya kontingen', ['Transfer sesuai nominal ke rekening yang <b>tampil di aplikasi</b>.', 'Unggah bukti (PNG, JPEG, atau PDF), lalu <b>Kirim Pengajuan</b>.', 'Tunggu admin menyetujui. Event tanpa biaya kontingen tidak perlu bukti.']],
  ['Daftarkan peserta', ['Setelah disetujui, tekan <b>Buka Event / Peserta Saya</b>.', 'Pilih <b>Nama Atlet</b>, isi <b>Tinggi</b> dan <b>Berat</b> badan.', 'Centang kelas yang muncul, lalu <b>Simpan Peserta</b>.', 'Kelas Open: maksimal 1 Kumite, 1 Kata, dan 1 Beregu per atlet.']],
  ['Periksa dan cetak', ['Cek nama, kelas, dan <b>total biaya</b> pada daftar peserta.', 'Salah data? Tekan <b>Edit</b> atau <b>Hapus</b>.', 'Tekan <b>PDF</b> untuk menyimpan daftar peserta.']]
];
function showTutorial() {
  if (!T) setHdr();
  pubShell('tutor', `<h3 class="pjudul">TUTORIAL MANAJER / OFFICIAL</h3><p>Dari membuat akun sampai mendaftarkan atlet ke event. Gambar memakai data contoh.</p>
    <div class="tut">${TUTORIAL.map((t, i) => `<section class="pcard"><h4>${i + 1}. ${t[0]}</h4><ul>${t[1].map(x => `<li>${x}</li>`).join('')}</ul>
      <a href="${TUT_URL}tutorial-${i + 1}.jpg" target="_blank" rel="noopener" title="Perbesar gambar"><img src="${TUT_URL}tutorial-${i + 1}.jpg" alt="Langkah ${i + 1}: ${t[0]}" loading="lazy"></a></section>`).join('')}</div>`);
  window.scrollTo(0, 0);
}
function showTentang() {
  pubShell('about', `<h3 class="pjudul">TENTANG</h3><div class="card"><p><b>${esc(KONTAK.nama)}</b> adalah sistem administrasi event karate: pendaftaran atlet, kelas pertandingan, bagan, dan hasil kejuaraan.</p>
    <p>Cara mendaftar: buat akun lewat tombol LOGIN, tunggu persetujuan admin, lalu masuk dan daftarkan atlet pada event yang aktif.</p></div>`);
}

/* ---------- Sampul PDF Hasil Event (admin) ---------- */
async function loadSampul() {
  const id = EV, src = await api('getSampul', { eventId: id }).catch(() => null), el = $('smp');
  if (!el || id !== EV) return;
  el.innerHTML = src === null ? '<i>Sampul gagal dimuat</i>' : src ? `<img src="${src}" alt="Sampul" style="max-width:100%;max-height:220px;border-radius:6px"><br><button class="s" onclick="delSampul()">Hapus</button>` : '<i>Belum ada sampul</i>';
}
function pickSampul(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  if (!/^image\//.test(f.type)) { inp.value = ''; return toast('File harus berupa gambar', 1); }
  const rd = new FileReader();
  rd.onload = () => {
    const im = new Image();
    im.onerror = () => toast('Gambar tidak dapat dibaca', 1);
    im.onload = async () => {
      let out = '';
      for (const [mx, q] of [[2200, .85], [2000, .8], [1700, .75], [1400, .7], [1100, .65], [800, .6]]) {
        const k = Math.min(1, mx / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        out = c.toDataURL('image/jpeg', q);
        if (out.length <= 440000) break;
      }
      inp.value = '';
      await run('saveSampul', { eventId: EV, data: out }, 'Sampul disimpan', loadSampul);
    };
    im.src = rd.result;
  };
  rd.readAsDataURL(f);
}
async function delSampul() { if (await tanya('Hapus sampul?')) await run('delSampul', { eventId: EV }, 'Sampul dihapus', loadSampul); }

/* ---------- Poster event (admin) ---------- */
async function loadPoster() {
  const id = EV, src = await api('publicPoster', { eventId: id }).catch(() => null), el = $('pst');
  if (!el || id !== EV) return;
  el.innerHTML = src === null ? '<i>Poster gagal dimuat</i>' : src ? `<img src="${src}" alt="Poster" style="max-width:100%;max-height:220px;border-radius:6px"><br><button class="s" onclick="delPoster()">Hapus</button>` : '<i>Belum ada poster</i>';
}
function pickPoster(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  if (!/^image\//.test(f.type)) { inp.value = ''; return toast('File harus berupa gambar', 1); }
  const rd = new FileReader();
  rd.onload = () => {
    const im = new Image();
    im.onerror = () => toast('Gambar tidak dapat dibaca', 1);
    im.onload = async () => {
      let out = '';
      for (const [mx, q] of [[1200, .85], [1100, .8], [1000, .75], [900, .7], [800, .65], [640, .6], [480, .55]]) {
        const k = Math.min(1, mx / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        out = c.toDataURL('image/jpeg', q);
        if (out.length <= 178000) break;
      }
      inp.value = '';
      await run('savePoster', { eventId: EV, data: out }, 'Poster disimpan', () => { delete POSTER[EV]; HM = null; return loadPoster(); });
    };
    im.src = rd.result;
  };
  rd.readAsDataURL(f);
}
async function delPoster() { if (await tanya('Hapus poster?')) await run('delPoster', { eventId: EV }, 'Poster dihapus', () => { delete POSTER[EV]; HM = null; return loadPoster(); }); }

/* ---------- Proposal Kegiatan ---------- */
async function loadProposal() {
  const id = EV; await ambilHome(); const el = $('prp');
  if (!el || id !== EV || !HM) return;
  el.innerHTML = byId(HM.events, id).Proposal ? `✅ Proposal sudah diunggah<br><button class="s g" onclick="bacaProposal('${esc(id)}')">📄 Baca</button> <button class="s" onclick="delProposal()">Hapus</button>` : '<i>Belum ada proposal</i>';
}
async function pickProposal(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  inp.value = '';
  if (!/\.pdf$/i.test(f.name)) return toast('Hanya file PDF yang bisa diunggah', 1);
  if (f.size > BG_MAX) return toast('Ukuran melebihi 6 MB', 1);
  await run('saveProposal', { eventId: EV, data: await bacaB64(f) }, 'Proposal disimpan', () => { HM = null; return loadProposal(); });
}
async function delProposal() { if (await tanya('Hapus proposal?')) await run('delProposal', { eventId: EV }, 'Proposal dihapus', () => { HM = null; return loadProposal(); }); }
/* Proposal ditampilkan langsung di halaman (PDF.js), juga di ponsel */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
function muatPdfJs() {
  return window.pdfjsLib ? Promise.resolve() : new Promise((res, rej) => {
    const sc = document.createElement('script'); sc.src = PDFJS + 'pdf.min.js';
    sc.onload = res; sc.onerror = () => { sc.remove(); rej(new Error('Penampil PDF gagal dimuat')); };
    document.head.appendChild(sc);
  });
}
async function bacaProposal(id) { lihatPdf(await run('publicProposal', { eventId: id }), 'Proposal Kegiatan'); }
async function bacaBagan(id) {
  const r = await run('publicBagan', { id: id }); if (!r) return;
  if (r.mime === 'application/pdf') lihatPdf(r, 'Bagan Pertandingan'); else dlFile(r);
}
/* Cetak: hanya halaman PDF yang sedang dibuka */
document.head.insertAdjacentHTML('beforeend', `<style>@page mendatar{size:A4 landscape;margin:0}@page tegak{size:A4 portrait;margin:0}
@media print{body:has(.pdfv){overflow:visible!important;background:#fff!important;margin:0;padding:0}body:has(.pdfv)>:not(.pdfv){display:none!important}
.pdfv{position:static!important;display:block!important;height:auto!important;background:#fff!important}.pdfb{display:none!important}.pdfi{display:block!important;overflow:visible!important;height:auto!important;padding:0!important}
.pdfi canvas{display:block;width:100%!important;height:auto!important;max-height:100vh;object-fit:contain;margin:0!important;box-shadow:none!important;break-after:page}.pdfi canvas:last-child{break-after:auto}}</style>`);
async function lihatPdf(r, judul) {
  if (!r) return;
  const box = document.createElement('div'); box.className = 'pdfv';
  box.innerHTML = `<div class="pdfb"><b>${judul}</b><span><button class="g">⬇ Unduh</button> <button class="g" disabled>🖨️ Cetak</button> <button>✕ Tutup</button></span></div><div class="pdfi"><p>Memuat file…</p></div>`;
  const [unduh, cetak, tutup] = box.querySelectorAll('button'), isi = box.querySelector('.pdfi');
  const selesai = () => { box.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', esck); };
  const esck = e => { if (e.key === 'Escape') selesai(); };
  unduh.onclick = () => dlFile(r); tutup.onclick = selesai; cetak.onclick = () => window.print();
  document.addEventListener('keydown', esck);
  document.body.appendChild(box); document.body.style.overflow = 'hidden';
  try {
    await muatPdfJs();
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(r.b64), c => c.charCodeAt(0)), isEvalSupported: false }).promise;
    isi.innerHTML = '';
    for (let i = 1; i <= pdf.numPages && box.isConnected; i++) {
      const hal = await pdf.getPage(i), lebar = Math.min(isi.clientWidth - 24, 900);
      const vp = hal.getViewport({ scale: lebar / hal.getViewport({ scale: 1 }).width * Math.min(window.devicePixelRatio || 1, 2) });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.width = lebar + 'px';
      c.style.page = vp.width > vp.height ? 'mendatar' : 'tegak';   // orientasi cetak tiap halaman
      isi.appendChild(c);
      await hal.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }
    cetak.disabled = false;   // aktif setelah semua halaman siap
  } catch (e) { console.error(e); isi.innerHTML = '<p>File tidak dapat ditampilkan. Gunakan tombol Unduh.</p>'; }
}

function showAuth() {
  if (T) return keMenu();
  document.body.classList.remove('publik');
  setHdr();
  $('m').innerHTML = `<div class="card auth"><h3>Login</h3>
  <label>Email</label><input id="le" type="email"><label>Password</label><input id="lp" type="password">
  <div id="pinbox" style="display:none"><label>Kode PIN</label><input id="lpin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="6 digit angka"></div>
  <button onclick="doLogin()">Masuk</button>
  <p><a href="#" onclick="showForgot();return false">Lupa password?</a></p>
  ${DAFTAR_TUTUP ? '<p><small>Pendaftaran event ini sudah ditutup.</small></p>' : '<p>Peserta belum punya akun? <a href="#" onclick="showReg();return false">Daftar</a></p>'}<p><a href="#" onclick="showHome();return false">← Kembali ke Home</a></p></div>`;
}
function showReg() {
  if (T) return keMenu();
  if (DAFTAR_TUTUP) return showAuth();
  document.body.classList.remove('publik');
  $('m').innerHTML = `<div class="card auth"><h3>Daftar User</h3>
  <label>Nama User</label><input id="rn"><label>Email</label><input id="re" type="email"><label>No. WA</label><input id="rw" type="tel">
  <label>Password (min. 6)</label><input id="rp" type="password">
  <button onclick="doReg()">Daftar</button> <button class="s" onclick="showAuth()">Kembali</button></div>`;
}
function showForgot() {
  $('m').innerHTML = `<div class="card auth"><h3>Lupa Password</h3>
  <div id="f1"><label>Email Akun</label><input id="fe1" type="email">
  <button onclick="fgSend()">Kirim Kode Reset</button> <button class="s" onclick="showAuth()">Kembali</button></div>
  <div id="f2" style="display:none"><p>Kode 6 digit dikirim ke email (berlaku 15 menit). Periksa juga folder spam.</p>
  <label>Kode Reset</label><input id="fc" inputmode="numeric" maxlength="6" autocomplete="one-time-code">
  <label>Password Baru (min. 6)</label><input id="fp1" type="password"><p style="margin:0 0 6px"><small><i>Akun admin: minimal 8 karakter, kombinasi huruf, angka, dan simbol (mis. Apel@2026).</i></small></p><label>Ulangi Password Baru</label><input id="fp2" type="password">
  <button onclick="fgReset()">Reset Password</button> <button class="s" onclick="showAuth()">Batal</button></div></div>`;
}
async function fgSend() {
  const r = await run('forgotRequest', { email: v('fe1') });
  if (r) { toast(r); $('f1').style.display = 'none'; $('f2').style.display = 'block'; }
}
async function fgReset() {
  if (v('fp1') !== v('fp2')) return toast('Konfirmasi password tidak sama', 1);
  await run('forgotReset', { email: v('fe1'), code: v('fc'), password: v('fp1') }, 'Password berhasil direset, silakan login', showAuth);
}
function pinCard(set) {
  return `<div class="card"><h3>Kode PIN Login</h3>
  <p>${set ? '✅ PIN sudah diatur. PIN diminta setiap login admin, selain email dan password.' : '⚠️ PIN belum diatur: login admin saat ini hanya memakai email dan password. Atur PIN 6 digit untuk keamanan tambahan.'}</p>
  ${set ? '<label>PIN Saat Ini</label><input id="pnl" type="password" inputmode="numeric" maxlength="6" autocomplete="off">' : ''}
  <div class="grid"><div><label>${set ? 'PIN Baru' : 'PIN'} (6 digit angka)</label><input id="pn1" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></div>
  <div><label>Ulangi PIN</label><input id="pn2" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></div>
  <div><label>Password Saat Ini</label><input id="pnp" type="password" autocomplete="current-password"></div></div>
  <button onclick="savePin(${set ? 1 : 0})">${set ? 'Ganti PIN' : 'Simpan PIN'}</button></div>`;
}
async function savePin(set) {
  const pin = v('pn1');
  if (!/^\d{6}$/.test(pin)) return toast('PIN harus 6 digit angka', 1);
  if (pin !== v('pn2')) return toast('Konfirmasi PIN tidak sama', 1);
  await run('setPin', { pin: pin, pinLama: set ? v('pnl') : '', password: v('pnp') }, null, async r => { toast(r); go(tab); });
}
function emailCard(cur) {
  return `<div class="card"><h3>Ganti Email</h3><p>Email saat ini: <b>${esc(cur)}</b></p>
  <div id="ec1"><label>Email Baru</label><input id="ecn" type="email"><label>Password Saat Ini</label><input id="ecp" type="password">
  <button onclick="ecSend()">Kirim Kode Verifikasi</button></div>
  <div id="ec2" style="display:none"><p>Kode 6 digit dikirim ke email baru (berlaku 10 menit).</p>
  <label>Kode Verifikasi</label><input id="ecc" inputmode="numeric" maxlength="6" autocomplete="one-time-code">
  <button onclick="ecConfirm()">Konfirmasi Ganti Email</button> <button class="s" onclick="go(tab)">Batal</button></div></div>`;
}
async function ecSend() {
  const r = await run('changeEmailRequest', { newEmail: v('ecn'), password: v('ecp') });
  if (r) { toast(r); $('ec1').style.display = 'none'; $('ec2').style.display = 'block'; }
}
async function ecConfirm() { await run('changeEmailConfirm', { code: v('ecc') }, 'Email berhasil diganti', () => go(tab)); }
async function doReg() {
  await run('register', { nama: v('rn'), email: v('re'), wa: v('rw'), password: v('rp') }, 'Berhasil, tunggu persetujuan admin', showAuth);
}
async function doLogin() {
  const r = await run('login', { email: v('le'), password: v('lp'), pin: $('lpin') ? v('lpin') : '' });
  if (!r) return;
  if (r.needPin) { $('pinbox').style.display = 'block'; $('lpin').value = ''; $('lpin').focus(); return toast('Masukkan Kode PIN'); }
  T = r.token; R = r.role; PAGE = r.role; SS.setItem('t', T); SS.setItem('r', R); SS.setItem('n', r.nama || '');
  start(r.nama);
}
function logout(silent) {
  if (T && !silent) api('logout').catch(() => {});
  T = R = null; SS.clear(); PAGE = HOME; HOME === 'user' ? showHome() : showAuth();
}
let SUP = false, PEMILIK = {};
async function loadPub() {
  const [d, saya] = await Promise.all([api('publicData'), R === 'admin' ? api('eventSaya') : null]);
  SUP = !!(saya && saya.super); PEMILIK = (saya && saya.pemilik) || {};
  if (saya && !saya.super) {   // server juga menolak event milik admin lain
    const ok = id => saya.ids.indexOf(id) >= 0;
    d.events = d.events.filter(e => ok(e.ID));
    ['kategori', 'jenis', 'kelas', 'pengumuman'].forEach(n => d[n] = d[n].filter(x => ok(x.EventID)));
  }
  D = d;
}

/* ---------- Shell ---------- */
/* sapaan kanan atas (pengguna): Selamat Datang <Nama Lengkap>, Manajer/Official Tim <Kontingen> */
async function refreshSalam() {
  const p = await api('getProfile').catch(() => null);
  if (!p || R !== 'user') return;
  SS.setItem('n', p.NamaLengkap || p.Nama || '');
  setHdr(p.NamaLengkap || p.Nama || 'Pengguna');
  return p;
}
async function start(nama) {
  if (R !== PAGE) { logout(true); return; }
  setHdr(nama || (R === 'admin' ? 'Administrator' : 'Pengguna'));
  mulaiNotif();
  const profil = R === 'user' ? refreshSalam() : null;
  try { await loadPub(); } catch (e) { toast(e.message, 1); return logout(true); }
  const p = await profil;
  if (p && !(p.NamaLengkap && p.Kontingen && p.Alamat && p.WA)) { toast('Silakan lengkapi profil Anda terlebih dahulu'); return go('profil'); }
  go(R === 'admin' ? 'event' : 'info');
}
function bukaProfil() { tutupMenu(); go(R === 'admin' ? 'akun' : 'profil'); }
document.addEventListener('click', e => { document.querySelectorAll('.akunm[open]').forEach(m => { if (!m.contains(e.target)) m.open = false; }); });
function go(t) {
  tab = t;
  clearInterval(HMT);
  document.body.classList.remove('publik');
  const tabs = R === 'admin'
    ? [['event', 'Event'], ...(SUP ? [['users', 'Akun User'], ['admins', 'Akun Admin']] : []), ['akun', 'Akun Saya'], ['tutor', 'Tutorial']]
    : [['info', 'Info Kejuaraan'], ['atlet', 'Daftar Nama Atlet'], ['profil', 'Profil Pengguna']];
  $('m').innerHTML = `<div class="layout"><aside class="side"><nav>${tabs.map(x => `<button class="${x[0] === t || (['detail', 'plist', 'pkelas', 'edit', 'akses', 'juara', 'hasil', 'bagan', 'bob', 'umum', 'overview'].indexOf(t) >= 0 && x[0] === 'event') || (['event', 'pedit', 'juara', 'overview'].indexOf(t) >= 0 && R === 'user' && x[0] === 'info') ? 'on' : ''}" onclick="go('${x[0]}')">${x[1]}</button>`).join('')}</nav></aside><div id="c"></div></div>`;
  (V[R + '_' + t] || (() => {}))();
}

function openEvent(id) {
  if (byId(D.events || [], id).Selesai) return toast('Event sudah selesai. Hanya admin yang dapat mengakses', 1);
  EV = id; go('event');
}
function openEventA(id) { EV = id; ED = ''; go('detail'); }
function openOv(id) { EV = id; go('overview'); }
async function tampilOverview() {
  const adm = R === 'admin', id = EV;
  $('c').innerHTML = `<p><button class="s" onclick="go('${adm ? 'event' : 'info'}')">← Kembali</button></p><div id="ov"><div class="card"><i>Memuat overview…</i></div></div>`;
  const kotak = $('ov');
  const d = await run(adm ? 'dashboard' : 'publicDashboard', { eventId: id });
  if (!kotak.isConnected) return;
  kotak.innerHTML = !d ? '<div class="card"><i>Overview gagal dimuat. Coba lagi.</i></div>' : dashHtml(d.eventId === id ? d : { ringkasan: [] }, adm);
}
const kuTipe = () => (document.querySelector('input[name=kt]:checked') || {}).value || '';
function kuPreview() {
  const n = $('kn').value.trim(), a = +$('ku1').value, b = +$('ku2').value;
  let t = (n || '(nama)') + (a && b ? ', ' + a + '-' + b + ' tahun' : '') + (kuTipe() ? ', ' + kuTipe() : '');
  $('kcd').style.display = $('kc').checked ? '' : 'none';
  if ($('kc').checked && $('kcd').value && a && b >= a) {
    const [y, m, h] = $('kcd').value.split('-').map(Number), f = x => x.toISOString().slice(0, 10);
    t += '. Lahir ' + dmy(f(new Date(Date.UTC(y - b - 1, m - 1, h + 1)))) + ' s.d. ' + dmy(f(new Date(Date.UTC(y - a, m - 1, h))));
  }
  $('kpv').textContent = t;
}
function kuSimpan(id) {
  const p = { id: id, eventId: EV, nama: $('kn').value, tipe: kuTipe(), dari: $('ku1').value, sampai: $('ku2').value, cutOff: $('kc').checked ? $('kcd').value : '' };
  saveEd(id ? 'editKategori' : 'addKategori', p, 'Kategori umur disimpan');
}
function kelasCard(e, kat) {
  const kel = (D.kelas || []).filter(k => k.EventID === EV), J = id => byId(D.jenis || [], id), K = id => byId(kat, id);
  const id = ED.split(':')[0] === 'l' ? ED.split(':')[1] : '', d = id && id !== 'new' ? byId(kel, id) : {}, dj = d.ID ? J(d.JenisID) : {};
  const match = k => k.Match || (/kumite/i.test(k.Nama) ? 'Kumite' : /kata/i.test(k.Nama) ? 'Kata' : '-');
  const sel = (i, list, cur, ph, ch) => `<select id="${i}"${ch ? ` onchange="${ch}"` : ''}><option value="">${ph}</option>${list.map(x => `<option${x === cur ? ' selected' : ''}>${x}</option>`).join('')}</select>`;
  const form = !id ? '' : `<div id="edc" style="border:2px solid var(--a);border-radius:10px;padding:12px;margin:12px 0;max-width:640px">
    <h4 style="margin-top:0">${d.ID ? 'Edit' : 'Baru'}: Kelas Pertandingan</h4>
    <label>Nama Kelas *</label><input id="ln" value="${esc(d.Nama || '')}" placeholder="mis. Kumite -35 kg">
    <div class="grid"><div><label>Tipe Kelas *</label>${sel('lt', ['Perorangan', 'Beregu'], dj.Nama, '-- pilih --', "$('lts').disabled=this.value!=='Beregu'")}</div>
    <div><label>Jumlah Anggota Tim</label><input id="lts" type="number" min="2" max="10" value="${esc(d.TimSize || 3)}"${dj.Nama === 'Beregu' ? '' : ' disabled'}></div>
    <div><label>Jenis Pertandingan *</label>${sel('lm', ['Kumite', 'Kata'], d.ID ? match(d) : '', '-- pilih --')}</div>
    <div><label>Gender *</label>${sel('lg', ['Putra', 'Putri', 'Campuran'], d.JenisKelamin, '-- pilih --')}</div>
    <div><label>Tipe Kompetisi *</label>${sel('lc', ['Open', 'Debutan'], dj.JenisEvent, '-- pilih --')}</div></div>
    <label>Kelompok Umur *</label><div style="margin:4px 0 10px">${kat.length ? kat.map(k => `<label style="margin-right:14px;white-space:nowrap"><input class="lku" name="lku" type="${d.ID ? 'radio' : 'checkbox'}" value="${k.ID}" style="width:auto;margin:0 4px 0 0"${k.ID === d.KategoriID ? ' checked' : ''}>${esc(k.Nama)}</label>`).join('') : '<i>Buat Kategori Umur dulu.</i>'}</div>
    <label><input id="lw" type="checkbox" style="width:auto;margin:0 6px 0 0" onchange="$('lw1').disabled=$('lw2').disabled=!this.checked"${d.BeratMin || d.BeratMax ? ' checked' : ''}>Berat badan jadi syarat</label>
    <div class="grid">${['Min', 'Max'].map((n, i) => `<div><label>Berat ${n} (kg)</label><input id="lw${i + 1}" type="number" min="0" step="0.1" value="${esc(d['Berat' + n] || '')}"${d.BeratMin || d.BeratMax ? '' : ' disabled'}></div>`).join('')}</div>
    <label>Format Eliminasi (opsional)</label>${sel('lf', ['Dua Perunggu dengan Repechage', 'Satu Perunggu (perebutan juara 3)'], d.Format, 'Ikut format umum')}
    <button onclick="kelasSimpan('${d.ID || ''}')">Simpan</button> <button class="s" onclick="editRow('')">Tutup</button></div>`;
  const rows = kel.map((k, i) => { const j = J(k.JenisID), u = K(k.KategoriID);
    return `<tr class="klr" data-c="${esc(j.JenisEvent || '')}" data-m="${match(k)}" data-g="${esc(k.JenisKelamin)}"><td>${i + 1}</td>
    <td style="white-space:nowrap"><button class="s" title="Hapus" onclick="tanya('Hapus kelas ini beserta pesertanya?').then(y=>y&&act('delKelas',{id:'${k.ID}'},'Dihapus'))">✕</button> <button class="s g" title="Edit" onclick="editRow('l:${k.ID}')">✎</button></td>
    <td data-n="${k.ID}">-</td><td>${esc(u.Nama || '-')}</td><td data-nm="${k.ID}">${esc(k.Nama)}</td><td>${esc(k.Kode || '-')}</td><td>${esc(j.JenisEvent || '-')}</td><td>${esc(j.Nama || '-')} · ${match(k)}</td><td>${esc(k.JenisKelamin)}</td>
    <td>${u.UsiaDari ? esc(u.UsiaDari + '-' + u.UsiaSampai) : '-'}</td><td>${k.BeratMin || k.BeratMax ? esc((k.BeratMin || 0) + ' - ' + (k.BeratMax || '∞')) : '-'}</td></tr>`; }).join('');
  const fil = (i, ph, list) => `<select id="${i}" style="width:auto;margin:0" onchange="kelasFilter()"><option value="">${ph}</option>${list.map(x => `<option>${x}</option>`).join('')}</select>`;
  const jml = t => kel.filter(k => J(k.JenisID).JenisEvent === t).length;
  return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">Kelas Pertandingan</h3><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${impBtn('kls', kat.length > 0)}${kel.length ? `<button class="s" id="nmEdit" onclick="namaKelasMode()">✎ Edit Nama Sekaligus</button><button class="g" id="nmSave" style="display:none" onclick="namaKelasSimpan()">💾 Simpan Semua</button><button class="s" id="nmBatal" style="display:none" onclick="namaKelasBatal()">Batal</button>` : ''}<button onclick="editRow('l:new')">+ Tambah Kelas</button></div></div>${form}
    <p><span class="chip">Total ${kel.length}</span><span class="chip">Open ${jml('Open')}</span><span class="chip">Debutan ${jml('Debutan')}</span></p>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${fil('f1', 'Semua Kompetisi', ['Open', 'Debutan'])}${fil('f2', 'Semua Jenis', ['Kumite', 'Kata'])}${fil('f3', 'Semua Gender', ['Putra', 'Putri', 'Campuran'])}<input id="f4" placeholder="Cari..." style="max-width:220px;margin:0" oninput="kelasFilter()"></div>
    ${kel.length ? `<div class="tw"><table><tr>${['No', '', 'Peserta', 'Kelompok Umur', 'Kelas', 'Kode', 'Kompetisi', 'Tipe', 'Gender', 'Umur', 'Berat (kg)'].map(x => `<th>${x}</th>`).join('')}</tr>${rows}</table></div>` : '<p><i>Belum ada data.</i></p>'}</div>`;
}
function kelasFilter() {
  const [c, m, g, q] = ['f1', 'f2', 'f3', 'f4'].map(i => $(i).value);
  document.querySelectorAll('.klr').forEach(r => r.style.display = (!c || r.dataset.c === c) && (!m || r.dataset.m === m) && (!g || r.dataset.g === g) && (r.textContent + ' ' + [...r.querySelectorAll('.nmk')].map(x => x.value).join(' ')).toLowerCase().includes(q.toLowerCase()) ? '' : 'none');
}
/* ---------- Edit nama kelas sekaligus ---------- */
function namaTombol(edit) { $('nmEdit').style.display = edit ? 'none' : ''; $('nmSave').style.display = $('nmBatal').style.display = edit ? '' : 'none'; }
function namaKelasMode() {
  document.querySelectorAll('[data-nm]').forEach(td => td.innerHTML = `<input class="nmk" data-id="${esc(td.dataset.nm)}" value="${esc(byId(D.kelas, td.dataset.nm).Nama)}" style="margin:0;min-width:260px">`);
  namaTombol(true);
}
function namaKelasBatal() {
  document.querySelectorAll('[data-nm]').forEach(td => td.textContent = byId(D.kelas, td.dataset.nm).Nama);
  namaTombol(false);
}
async function namaKelasSimpan() {
  const daftar = [...document.querySelectorAll('.nmk')].filter(x => x.value.trim() !== String(byId(D.kelas, x.dataset.id).Nama)).map(x => ({ id: x.dataset.id, nama: x.value.trim() }));
  if (!daftar.length) return toast('Tidak ada nama yang diubah');
  await run('saveNamaKelas', { eventId: EV, daftar: daftar }, daftar.length + ' nama kelas disimpan', async () => { await loadPub(); go(tab); });
}
function kelasSimpan(id) {
  const w = $('lw').checked, p = { id: id, eventId: EV, nama: $('ln').value, tipe: $('lt').value, tim: $('lts').value, match: $('lm').value, gender: $('lg').value, kompetisi: $('lc').value,
    kategori: [...document.querySelectorAll('.lku:checked')].map(x => x.value), min: w ? $('lw1').value : '', max: w ? $('lw2').value : '', format: $('lf').value };
  saveEd('saveKelas', p, 'Kelas disimpan');
}
function biayaCard() {
  const list = (D.jenis || []).filter(j => j.EventID === EV), id = ED.split(':')[0] === 'b' ? ED.split(':')[1] : '', d = id && id !== 'new' ? byId(list, id) : {};
  const sel = (i, opt, cur) => `<select id="${i}"><option value="">-- pilih --</option>${opt.map(x => `<option${x === cur ? ' selected' : ''}>${x}</option>`).join('')}</select>`;
  const form = !id ? '' : `<div id="edc" style="border:2px solid var(--a);border-radius:10px;padding:12px;margin:12px 0;max-width:560px">
    <h4 style="margin-top:0">${d.ID ? 'Edit' : 'Tambah'} Biaya</h4>
    <label>Kompetisi *</label>${sel('bk', ['Open', 'Debutan'], d.JenisEvent)}
    <label>Tipe Kelas *</label>${sel('bt2', ['Perorangan', 'Beregu'], d.Nama)}
    <label>Biaya (Rp) *</label><input id="bb" class="uang" type="text" inputmode="numeric" autocomplete="off" value="${d.ID ? fmtN(d.Biaya) : ''}">
    <button onclick="saveEd('saveBiaya',{id:'${d.ID || ''}',eventId:EV,kompetisi:v('bk'),tipe:v('bt2'),biaya:v('bb')},'Biaya disimpan')">Simpan</button> <button class="s" onclick="editRow('')">Tutup</button></div>`;
  const rows = list.map((j, i) => `<tr><td>${i + 1}</td><td>${esc(j.JenisEvent || '-')}</td><td>${esc(j.Nama)}</td><td>${rp(j.Biaya)}</td>
    <td style="white-space:nowrap"><button class="s" title="Hapus" onclick="tanya('Hapus biaya ini?').then(y=>y&&act('delBiaya',{id:'${j.ID}'},'Dihapus'))">✕</button> <button class="s g" title="Edit" onclick="editRow('b:${j.ID}')">✎</button></td></tr>`).join('');
  return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">Biaya Pendaftaran</h3><button onclick="editRow('b:new')">+ Tambah Biaya</button></div>${form}
    ${list.length ? `<div class="tw"><table><tr><th>No</th><th>Kompetisi</th><th>Tipe Kelas</th><th>Biaya</th><th></th></tr>${rows}</table></div>` : '<p><i>Belum ada data.</i></p>'}</div>`;
}
/* ---------- Import Excel: Kategori Umur ('kat') & Kelas Pertandingan ('kls') ---------- */
const XIMP = {
  kat: { judul: 'Kategori Umur', aksi: 'importKategori', file: 'template_kategori_umur.xlsx',
    head: ['Kategori Umur', 'Tipe Kompetisi', 'Umur Dari', 'Umur Sampai', 'Tanggal Cut Off (dd/mm/yyyy)'], key: ['nama', 'tipe', 'dari', 'sampai', 'cutOff'],
    pilih: () => ({ 1: ['Open', 'Debutan'] }) },
  kls: { judul: 'Kelas Pertandingan', aksi: 'importKelas', file: 'template_kelas_pertandingan.xlsx',
    head: ['Nama Kelas', 'Tipe Kelas', 'Jenis Pertandingan', 'Gender', 'Tipe Kompetisi', 'Kelompok Umur', 'Berat Min', 'Berat Max', 'Anggota Tim'], key: ['nama', 'tipe', 'match', 'gender', 'kompetisi', 'kelompok', 'min', 'max', 'tim'],
    pilih: () => ({ 1: ['Perorangan', 'Beregu'], 2: ['Kumite', 'Kata'], 3: ['Putra', 'Putri', 'Campuran'], 4: ['Open', 'Debutan'], 5: (D.kategori || []).filter(k => k.EventID === EV).map(k => k.Nama) }) }
};
const impBtn = (t, aktif) => `<button class="s g" onclick="impTpl('${t}')"${aktif ? '' : ' disabled style="opacity:.5" title="Buat Kategori Umur dulu"'}>⬇ Template Excel</button>
  <button class="s g" onclick="$('imp_${t}').click()"${aktif ? '' : ' disabled style="opacity:.5"'}>📥 Import Excel</button><input id="imp_${t}" type="file" accept=".xlsx,.xls" style="display:none" onchange="impBaca('${t}',this)">`;
async function impTpl(t) {
  const c = XIMP[t];
  try {
    const E = await loadExcelJS(), wb = new E.Workbook(), ws = wb.addWorksheet('Data', { views: [{ state: 'frozen', ySplit: 1 }] }), dl = wb.addWorksheet('Daftar', { state: 'hidden' }), pilih = c.pilih();
    c.head.forEach((h, i) => {
      const col = ws.getColumn(i + 1), x = ws.getCell(1, i + 1); col.width = Math.max(h.length + 4, 18); if (c.key[i] === 'cutOff') col.numFmt = '@';
      x.value = h; x.font = { bold: true, color: { argb: 'FFFFFFFF' } }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB71C1C' } };
    });
    Object.keys(pilih).forEach(i => {
      const n = +i + 1, L = String.fromCharCode(64 + n);
      pilih[i].forEach((val, r) => { dl.getCell(r + 1, n).value = val; });
      for (let r = 2; r <= 301; r++) ws.getCell(r, n).dataValidation = { type: 'list', allowBlank: true, formulae: ['Daftar!$' + L + '$1:$' + L + '$' + pilih[i].length], showErrorMessage: true, error: 'Pilih dari daftar.' };
    });
    dlBlob(c.file, new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) { toast('Template gagal dibuat: ' + e.message, 1); }
}
async function impBaca(t, inp) {
  const c = XIMP[t], f = inp.files && inp.files[0]; if (!f) return;
  let rows;
  try {
    const X = await loadXlsx(), wb = X.read(await f.arrayBuffer(), { type: 'array', cellDates: true });
    const aoa = X.utils.sheet_to_json(wb.Sheets.Data || wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
    if (String(aoa[0] && aoa[0][0]).trim() !== c.head[0]) throw new Error('Gunakan template ' + c.judul);
    rows = aoa.slice(1).map((r, n) => {
      const o = { baris: n + 2 };
      c.key.forEach((k, i) => {
        let x = r[i];
        if (x instanceof Date) x = new Date(x.getTime() + 43200000).toISOString().slice(0, 10);
        x = String(x == null ? '' : x).trim();
        const m = k === 'cutOff' && x.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        o[k] = m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : x;
      });
      return o;
    }).filter(o => c.key.some(k => o[k]));
  } catch (e) { inp.value = ''; return toast('File tidak dapat dibaca: ' + e.message, 1); }
  inp.value = '';
  if (!rows.length || rows.length > 300) return toast('Isi 1 sampai 300 baris data', 1);
  if (!await tanya('Import ' + rows.length + ' baris ' + c.judul + '?')) return;
  let ok = 0; const lewat = [];
  for (let i = 0; i < rows.length; i += 20) {
    toast('Mengimpor… ' + i + '/' + rows.length);
    const r = await run(c.aksi, { eventId: EV, rows: rows.slice(i, i + 20) });
    if (!r) break;
    ok += r.berhasil; lewat.push(...r.dilewati);
  }
  await loadPub(); go(tab);
  beritahu(ok + ' baris berhasil diimpor.' + (lewat.length ? '\n' + lewat.length + ' dilewati:\n' + lewat.slice(0, 15).join('\n') : ''));
}
/* ---------- Unggah peserta oleh admin (tanpa akun user) ---------- */
const HEAD_PESERTA = ['Nama Lengkap', 'Tempat Lahir', 'Tanggal Lahir (dd/mm/yyyy)', 'Jenis Kelamin', 'Tinggi (cm)', 'Berat (kg)', 'Kontingen', 'Perguruan', 'Kelas'];
/** Label kelas event aktif -> ID (label kembar diberi nomor agar tetap bisa dipilih). */
function labelKelas() {
  const o = {};
  (D.kelas || []).filter(l => l.EventID === EV).forEach(l => { let t = klabel(l), n = 2; while (o[t]) t = klabel(l) + ' (' + n++ + ')'; o[t] = l.ID; });
  return o;
}
async function periksaData() {
  const h = await run('periksaPeserta', { eventId: EV });
  if (!h) return;
  const box = document.createElement('div'); box.className = 'pdfv';
  box.innerHTML = `<div class="pdfb"><b>Periksa Data Peserta</b><span><button>✕ Tutup</button></span></div><div class="pdfi" style="display:block;overflow:auto"><div class="card">${h.length ? `<p>${h.length} hal perlu dicek.</p>` + tbl([['Nama', 'Nama'], ['Kontingen', 'Kontingen'], ['Kelas', 'Kelas'], ['Masalah', 'Masalah']], h) : '<p>✅ Tidak ditemukan masalah.</p>'}</div></div>`;
  box.querySelector('button').onclick = () => box.remove();
  document.body.appendChild(box);
}
/* ---------- Rekap pembayaran & kuitansi ---------- */
let BYR = [];
const statusBayar = r => r.Akses === 'Disetujui' ? 'Lunas' : r.Akses === 'Menunggu' ? 'Menunggu verifikasi' : 'Belum bayar';
function rekapBayar(u, e) {
  const biaya = Number(e.BiayaKontingen) || 0;
  if (!biaya) return '';
  BYR = u.filter(r => r.Akses !== 'Belum' || r.Jml > 0);
  const jml = st => BYR.filter(r => statusBayar(r) === st).length;
  return `<div class="card"><h3>💳 Rekap Pembayaran</h3><p>${['Lunas', 'Menunggu verifikasi', 'Belum bayar'].map(st => `${st}: <b>${jml(st)}</b> (${rp(jml(st) * biaya)})`).join(' · ')}</p>
  ${tbl([['Kontingen', 'Kontingen'], ['Penanggung Jawab', 'Nama'], ['Peserta', 'Jml'], ['Status', '', r => statusBayar(r)], ['Kuitansi', '', r => r.Akses === 'Disetujui' ? `<button class="s g" onclick="kuitansi('${esc(r.ID)}')">🧾 PDF</button>` : '-']], BYR)}</div>`;
}
function terbilang(n) {
  const a = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const t = x => x < 12 ? a[x] : x < 20 ? t(x - 10) + ' belas' : x < 100 ? t(Math.floor(x / 10)) + ' puluh ' + t(x % 10) : x < 200 ? 'seratus ' + t(x - 100)
    : x < 1000 ? t(Math.floor(x / 100)) + ' ratus ' + t(x % 100) : x < 2000 ? 'seribu ' + t(x - 1000) : x < 1e6 ? t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000) : t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6);
  return (t(n).replace(/\s+/g, ' ').trim() + ' rupiah').replace(/\b[a-z]/g, h => h.toUpperCase());
}
async function kuitansi(id) {
  try {
    await loadPdfLib();
    const r = BYR.find(x => x.ID === id), e = byId(D.events || [], EV), biaya = Number(e.BiayaKontingen) || 0;
    const pdf = await PDFLib.PDFDocument.create(), hal = pdf.addPage([595.28, 419.53]);
    const f = await pdf.embedFont(PDFLib.StandardFonts.Helvetica), tb = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const miring = await pdf.embedFont(PDFLib.StandardFonts.HelveticaOblique);
    const tulis = (t, x, y, u, font) => {
      const v = String(t).replace(/[^\x20-\x7E\xA0-\xFF]/g, ''), ff = font || f;
      hal.drawText(v, { x, y, font: ff, size: Math.min(u || 11, (u || 11) * (560 - x) / ff.widthOfTextAtSize(v, u || 11)) });
    };
    tulis('KUITANSI', 40, 372, 20, tb); tulis(e.Nama, 40, 352, 12);
    tulis('No: ' + String(id).slice(-6).toUpperCase() + '/' + String(EV).slice(-4).toUpperCase(), 420, 372);
    [['Diterima dari', r.Nama], ['Kontingen', r.Kontingen], ['Jumlah', rp(biaya)], ['Terbilang', terbilang(biaya)], ['Untuk pembayaran', 'Biaya kontingen']]
      .forEach((b, i) => { tulis(b[0], 40, 305 - i * 26); tulis(': ' + b[1], 160, 305 - i * 26, 11, i === 2 ? tb : i === 3 ? miring : f); });
    tulis('Dicetak: ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 380, 150);
    const ketua = e.KetuaPanitia || '(..............................)';
    const tanda = [{ nama: r.Kontingen, isi: 'Kuitansi ' + String(id).slice(-6).toUpperCase() + ' · ' + rp(biaya) + ' · Ketua Panitia: ' + ketua, acara: e.Nama }];
    await pasangKodeQr(tanda);
    tulis('Ketua Panitia,', 380, 132); gambarQr(hal, tanda[0].qr, 385, 60, 62, ''); tulis(ketua, 380, 38, 11, tb);
    lihatPdf({ b64: await pdf.saveAsBase64(), name: 'kuitansi_' + String(r.Kontingen).replace(/[^\w-]+/g, '_') + '.pdf', mime: 'application/pdf' }, 'Kuitansi');
  } catch (err) { console.error(err); toast('Kuitansi gagal dibuat: ' + err.message, 1); }
}
/* ---------- Kartu peserta & daftar ulang ---------- */
async function kartuPeserta() {
  const d = await run('daftarUlang', { eventId: EV });
  if (!d || !d.length) return toast('Belum ada peserta', 1);
  try {
    await loadPdfLib(); await muatQr();
    const pdf = await PDFLib.PDFDocument.create(), acara = byId(D.events || [], EV).Nama;
    const f = await pdf.embedFont(PDFLib.StandardFonts.Helvetica), tb = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
    let hal;
    d.forEach((p, i) => {
      if (i % 8 === 0) hal = pdf.addPage([595.28, 841.89]);
      const x = 20 + (i % 2) * 280, y = 841.89 - 210 - Math.floor((i % 8) / 2) * 203;
      const tulis = (t, dy, u, font, lebar) => {
        const v = String(t).replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
        hal.drawText(v, { x: x + 10, y: y + dy, font, size: Math.min(u, u * lebar / font.widthOfTextAtSize(v, u)) });
      };
      hal.drawRectangle({ x, y, width: 275, height: 195, borderWidth: 1, borderColor: PDFLib.rgb(0.5, 0.5, 0.5) });
      tulis('KARTU PESERTA', 176, 9, tb, 255); tulis(acara, 162, 10, f, 255);
      tulis(p.nama, 138, 16, tb, 255); tulis(p.kontingen, 122, 11, f, 255);
      p.kelas.slice(0, 5).forEach((k, n) => tulis(k.nama, 98 - n * 14, 9, f, 160));
      gambarQr(hal, 'DU:' + p.id, x + 182, y + 14, 80, '');
    });
    lihatPdf({ b64: await pdf.saveAsBase64(), name: 'kartu_peserta.pdf', mime: 'application/pdf' }, 'Kartu Peserta');
  } catch (e) { console.error(e); toast('Kartu gagal dibuat: ' + e.message, 1); }
}
async function layarUlang() {
  let d = await run('daftarUlang', { eventId: EV });
  if (!d) return;
  const box = document.createElement('div'); box.className = 'pdfv';
  box.innerHTML = `<div class="pdfb"><b>Daftar Ulang & Timbang</b><span><button class="g">📷 Pindai</button> <button>✕ Tutup</button></span></div>
    <div class="pdfi" style="display:block;overflow:auto"><div style="max-width:480px;margin:auto"><div id="duCam"></div><p id="duJml"></p>
    <input id="duCari" placeholder="Pindai kartu atau ketik nama…" list="duList" autocomplete="off"><datalist id="duList">${d.map(p => `<option value="${esc(p.nama + ' · ' + p.kontingen)}">`).join('')}</datalist><div id="duHasil"></div></div></div>`;
  document.body.appendChild(box);
  const [pindai, tutup] = box.querySelectorAll('.pdfb button');
  let kamera = null;
  const stop = async () => { const k = kamera; kamera = null; if (k) try { await k.stop(); k.clear(); } catch (e) { console.error(e); } };
  const hitung = () => $('duJml').textContent = `Sudah daftar ulang: ${d.filter(p => p.ulang).length} dari ${d.length} atlet`;
  const tampil = p => {
    const cek = () => {
      const b = Number($('duBerat').value);
      $('duCek').innerHTML = p.kelas.map(k => `<div>${!(k.min || k.max) ? '➖' : !b ? '⏳' : (k.min && b < k.min) || (k.max && b > k.max) ? '❌' : '✅'} ${esc(k.nama)}</div>`).join('');
    };
    $('duHasil').innerHTML = `<div class="card"><h3>${esc(p.nama)}</h3><p>${esc(p.kontingen)}${p.ulang ? `<br><b>Sudah daftar ulang ${esc(p.ulang.jam)}</b>` : ''}</p><label>Berat timbang (kg)</label><input id="duBerat" type="number" step="0.1" inputmode="decimal" value="${p.ulang && p.ulang.berat || ''}"><div id="duCek"></div><p><button class="g" id="duSimpan">✔ Simpan Hadir</button></p></div>`;
    $('duBerat').oninput = cek; cek();
    $('duSimpan').onclick = async () => {
      const berat = Number($('duBerat').value) || 0;
      try {
        await api('simpanUlang', { eventId: EV, id: p.id, berat });
        d = await api('daftarUlang', { eventId: EV }); hitung();
        $('duHasil').innerHTML = ''; $('duCari').value = ''; toast('Daftar ulang tersimpan');
      } catch (e) { toast(e.message, 1); }
    };
  };
  hitung();
  $('duCari').oninput = e => { const p = d.find(x => x.nama + ' · ' + x.kontingen === e.target.value); if (p) tampil(p); };
  tutup.onclick = async () => { await stop(); box.remove(); };
  pindai.onclick = async () => {
    if (kamera) return stop();
    try {
      if (!window.Html5Qrcode) await new Promise((ok, gagal) => {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js'; s.onload = ok; s.onerror = gagal;
        document.head.appendChild(s);
      });
      kamera = new Html5Qrcode('duCam');
      await kamera.start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, teks => {
        const p = d.find(x => x.ids.some(i => teks === 'DU:' + i));
        if (!p) return toast('Kartu tidak dikenal untuk event ini', 1);
        stop(); tampil(p);
      });
    } catch (e) { console.error(e); kamera = null; toast('Kamera tidak bisa dibuka. Cari lewat nama', 1); }
  };
}
async function tplPeserta() {
  const kelas = Object.keys(labelKelas());
  if (!kelas.length) return toast('Buat kelas pertandingan dulu', 1);
  try {
    const E = await loadExcelJS(), wb = new E.Workbook(), ws = wb.addWorksheet('Data', { views: [{ state: 'frozen', ySplit: 1 }] }), dl = wb.addWorksheet('Daftar', { state: 'hidden' });
    HEAD_PESERTA.forEach((h, i) => {
      const col = ws.getColumn(i + 1), x = ws.getCell(1, i + 1); col.width = [32, 20, 28, 16, 12, 12, 24, 24, 60][i]; if (i === 2) col.numFmt = '@';
      x.value = h; x.font = { bold: true, color: { argb: 'FFFFFFFF' } }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB71C1C' } };
    });
    kelas.forEach((k, i) => { dl.getCell(i + 1, 1).value = k; });
    for (let r = 2; r <= 301; r++) {
      ws.getCell(r, 4).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Putra,Putri"'], showErrorMessage: true, error: 'Pilih Putra atau Putri.' };
      ws.getCell(r, 9).dataValidation = { type: 'list', allowBlank: true, formulae: ['Daftar!$A$1:$A$' + kelas.length], showErrorMessage: true, error: 'Pilih kelas dari daftar.' };
    }
    dlBlob('template_peserta.xlsx', new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) { toast('Template gagal dibuat: ' + e.message, 1); }
}
/** aoa = isi sheet; baris pertama judul kolom. */
function barisPeserta(aoa, kelas) {
  const s = v => String(v == null ? '' : v).trim();
  return aoa.slice(1).map((r, n) => ({ r: r, baris: n + 2 })).filter(o => o.r.some(v => s(v))).map(o => {
    const r = o.r, jk = s(r[3]).toLowerCase();
    return { baris: o.baris, nama: s(r[0]), tempatLahir: s(r[1]), tanggalLahir: tglISO(r[2]) || s(r[2]), jenisKelamin: /^(putra|l|laki)/.test(jk) ? 'Putra' : /^(putri|p|perempuan)/.test(jk) ? 'Putri' : '',
      tinggi: s(r[4]).replace(',', '.'), berat: s(r[5]).replace(',', '.'), kontingen: s(r[6]), perguruan: s(r[7]), kelasId: kelas[s(r[8])] || '' };
  });
}
async function impPeserta(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  let rows;
  try {
    const X = await loadXlsx(), wb = X.read(await f.arrayBuffer(), { type: 'array' });
    const aoa = X.utils.sheet_to_json(wb.Sheets.Data || wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
    if (String((aoa[0] || [])[8]).trim() !== 'Kelas') throw new Error('Gunakan template peserta');
    rows = barisPeserta(aoa, labelKelas());
  } catch (e) { inp.value = ''; return toast('File tidak dapat dibaca: ' + e.message, 1); }
  inp.value = '';
  if (!rows.length || rows.length > 300) return toast('Isi 1 sampai 300 baris data', 1);
  if (!await tanya('Unggah ' + rows.length + ' baris peserta?')) return;
  let ok = 0; const lewat = [];
  for (let i = 0; i < rows.length; i += 50) {
    toast('Mengunggah… ' + i + '/' + rows.length);
    const r = await run('importPeserta', { eventId: EV, rows: rows.slice(i, i + 50) });
    if (!r) break;
    ok += r.berhasil; lewat.push(...r.dilewati);
  }
  go(tab);
  beritahu(ok + ' baris berhasil diunggah.' + (lewat.length ? '\n' + lewat.length + ' dilewati:\n' + lewat.slice(0, 15).join('\n') : ''));
}
/* ---------- Daftar peserta publik ---------- */
async function showPesertaPub(id) {
  const kotak = $('c');
  const d = await run('pesertaPublik', { eventId: id });
  if (!d || !kotak.isConnected) return;
  const e = byId((HM && HM.events) || [], id);
  if (!Array.isArray(d)) {   // sebelum hari H: rekap saja
    kotak.innerHTML = `<p><button class="s" onclick="showEvent('${esc(id)}')">← Kembali</button></p><div class="card"><h3 style="margin-top:0">👥 Daftar Peserta · ${esc(e.Nama || '')}</h3><p>${d.total} pendaftaran kelas · ${d.kontingen.length} kontingen<br><small>Nama peserta ditampilkan mulai hari H.</small></p></div>
      <div class="card"><h4 style="margin-top:0">Jumlah Peserta per Kelas</h4>${tbl([['No', 'No'], ['Kelas', 'Kelas'], ['Jumlah', 'Jumlah']], d.rekap.map((x, i) => Object.assign({ No: i + 1 }, x)))}</div>
      <div class="card"><h4 style="margin-top:0">Daftar Nama Kontingen</h4>${tbl([['No', 'No'], ['Kontingen', 'Kontingen']], d.kontingen.map((k, i) => ({ No: i + 1, Kontingen: k })))}</div>`;
    window.scrollTo(0, 0);
    return;
  }
  const g = {}; d.forEach(x => (g[x.Kelas] = g[x.Kelas] || []).push(x));
  kotak.innerHTML = `<p><button class="s" onclick="showEvent('${esc(id)}')">← Kembali</button></p><div class="card"><h3 style="margin-top:0">👥 Daftar Peserta · ${esc(e.Nama || '')}</h3><p>${d.length ? d.length + ' pendaftaran kelas' : 'Belum ada peserta.'}</p></div>` +
    Object.keys(g).sort((a, b) => a.localeCompare(b, 'id')).map((k, i) => `<div class="card"><h4 style="margin-top:0">${i + 1}. ${esc(k)} <small style="color:var(--mut)">(${g[k].length} peserta)</small></h4>${tbl([['No', 'No'], ['Nama Lengkap', 'Nama'], ['Kontingen', 'Kontingen'], ['Perguruan', 'Perguruan']],
      g[k].sort((a, b) => String(a.Nama).localeCompare(String(b.Nama))).map((x, j) => Object.assign({ No: j + 1 }, x)))}</div>`).join('');
  window.scrollTo(0, 0);
}
/* ---------- Pendaftaran peserta: kelas disaring menurut umur, jenis kelamin & berat ---------- */
let DPA = [];
function umurPada(lahir, acuan) {
  const [y, m, d] = String(lahir).split('-').map(Number), [Y, M, D2] = String(acuan).split('-').map(Number);
  return Y - y - (M < m || (M === m && D2 < d) ? 1 : 0);
}
function kelasCocok(a, berat) {
  const e = byId(D.events || [], EV);
  return (D.kelas || []).filter(l => {
    if (l.EventID !== EV) return false;
    const u = byId(D.kategori || [], l.KategoriID), umur = umurPada(a.TanggalLahir, u.CutOff || e.TanggalMulai);
    if (u.UsiaDari && !(umur >= +u.UsiaDari && umur <= +u.UsiaSampai)) return false;
    if (l.JenisKelamin !== 'Campuran' && l.JenisKelamin !== a.JenisKelamin) return false;
    if ((l.BeratMin || l.BeratMax) && !(berat > 0)) return false;
    return !(l.BeratMin && berat < +l.BeratMin) && !(l.BeratMax && berat > +l.BeratMax);
  });
}
/* pencarian atlet di form Tambah Peserta: ID atlet terpilih disimpan di input tersembunyi #xa */
function dpCari() {
  const q = $('xa').value ? '' : $('xaq').value.trim().toLowerCase();
  const l = DPA.filter(a => (a.NamaLengkap + ' ' + (a.Perguruan || '')).toLowerCase().includes(q)).sort((x, y) => String(x.NamaLengkap).localeCompare(String(y.NamaLengkap), 'id'));
  $('xal').innerHTML = l.map(a => `<div data-id="${esc(a.ID)}" style="padding:8px;border:1px solid var(--bd2);cursor:pointer;background:var(--card)" onmousedown="event.preventDefault();dpPilih(this.dataset.id)">${esc(a.NamaLengkap)} <small>(${esc(a.Perguruan)})</small></div>`).join('') || '<div style="padding:8px"><i>Atlet tidak ditemukan.</i></div>';
}
function dpPilih(id) {
  const a = byId(DPA, id);
  $('xa').value = a.ID || '';
  if (a.ID) { $('xaq').value = a.NamaLengkap + ' (' + (a.Perguruan || '-') + ')'; $('xal').innerHTML = ''; }
  dpCocok();
}
function dpCocok() {
  const a = byId(DPA, $('xa').value), berat = +$('xb').value;
  if (!a.ID) { $('xinfo').textContent = 'Pilih atlet untuk melihat kelas yang cocok.'; $('xkl').innerHTML = ''; return; }
  if (!a.JenisKelamin) { $('xinfo').textContent = 'Jenis kelamin atlet ini belum diisi. Lengkapi di menu Daftar Nama Atlet.'; $('xkl').innerHTML = ''; return; }
  const pilih = [...document.querySelectorAll('.xkc:checked')].map(x => x.value), list = kelasCocok(a, berat);
  $('xinfo').textContent = a.JenisKelamin + ', ' + umurPada(a.TanggalLahir, byId(D.events || [], EV).TanggalMulai) + ' tahun (saat event), ' + a.Perguruan + (berat > 0 ? '' : '. Isi berat badan untuk melihat kelas berdasarkan berat.');
  $('xkl').innerHTML = (list.map(l => `<label style="display:block;margin-bottom:4px"><input type="checkbox" class="xkc" value="${l.ID}" style="width:auto;margin:0 6px 0 0" onchange="dpTotal()"${pilih.indexOf(l.ID) >= 0 ? ' checked' : ''}>${esc(klabel(l))}: <b>${rp(l.Biaya)}</b></label>`).join('') || '<p><i>Tidak ada kelas yang cocok.</i></p>') + '<p>Total biaya: <b id="xtot"></b></p>';
  dpTotal();
}
function dpTotal() { $('xtot').textContent = rp([...document.querySelectorAll('.xkc:checked')].reduce((t, x) => t + Number(byId(D.kelas || [], x.value).Biaya || 0), 0)); }
async function dpKirim(rows) {
  let ok = 0; const gagal = [];
  for (let i = 0; i < rows.length; i += 10) {
    const r = await run('daftarPeserta', { eventId: EV, rows: rows.slice(i, i + 10) });
    if (!r) break;
    ok += r.berhasil; gagal.push(...r.dilewati);
  }
  if (ok) { await loadPub(); go(tab); }
  return { ok: ok, gagal: gagal };
}
async function dpSimpan() {
  const kelas = [...document.querySelectorAll('.xkc:checked')].map(x => x.value);
  if (!kelas.length) return toast('Pilih atlet dan minimal satu kelas', 1);
  const r = await dpKirim([{ baris: 1, atletId: $('xa').value, tinggi: $('xh').value, berat: $('xb').value, kelas: kelas }]);
  if (r.gagal.length) beritahu(r.gagal.join('\n')); else if (r.ok) toast(r.ok + ' pendaftaran disimpan');
}
const dpNama = a => a.NamaLengkap + ' (' + dmy(a.TanggalLahir) + ')';
const dpKelas = l => klabel(l) + ' [' + (l.Kode || l.ID) + ']';
async function dpTpl() {
  try {
    const E = await loadExcelJS(), wb = new E.Workbook(), ws = wb.addWorksheet('Peserta', { views: [{ state: 'frozen', ySplit: 1 }] }), dl = wb.addWorksheet('Daftar', { state: 'hidden' });
    const nama = DPA.map(dpNama), kelas = (D.kelas || []).filter(l => l.EventID === EV).map(dpKelas);
    nama.forEach((x, i) => { dl.getCell(i + 1, 1).value = x; }); kelas.forEach((x, i) => { dl.getCell(i + 1, 2).value = x; });
    ['Nama Atlet', 'Tinggi (cm)', 'Berat (kg)', 'Kelas 1', 'Kelas 2', 'Kelas 3'].forEach((h, i) => {
      const c = ws.getCell(1, i + 1); ws.getColumn(i + 1).width = [38, 14, 14, 55, 55, 55][i];
      c.value = h; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB71C1C' } };
    });
    for (let r = 2; r <= 301; r++) [[1, 'A', nama.length], [4, 'B', kelas.length], [5, 'B', kelas.length], [6, 'B', kelas.length]].forEach(([col, L, n]) => {
      if (n) ws.getCell(r, col).dataValidation = { type: 'list', allowBlank: true, formulae: ['Daftar!$' + L + '$1:$' + L + '$' + n], showErrorMessage: true, error: 'Pilih dari daftar.' };
    });
    dlBlob('template_peserta.xlsx', new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) { toast('Template gagal dibuat: ' + e.message, 1); }
}
async function dpImport(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  let aoa;
  try {
    const X = await loadXlsx(), wb = X.read(await f.arrayBuffer(), { type: 'array' });
    aoa = X.utils.sheet_to_json(wb.Sheets.Peserta || wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
  } catch (e) { inp.value = ''; return toast('File tidak dapat dibaca: ' + e.message, 1); }
  inp.value = '';
  if (String(aoa[0] && aoa[0][0]).trim() !== 'Nama Atlet') return toast('Gunakan template peserta', 1);
  const rows = [], salah = [], kelasEv = (D.kelas || []).filter(l => l.EventID === EV);
  aoa.slice(1).forEach((r, n) => {
    if (!r.some(x => String(x).trim())) return;
    const a = DPA.find(x => dpNama(x) === String(r[0]).trim()), isi = r.slice(3, 6).map(x => String(x).trim()).filter(Boolean);
    const kelas = isi.map(t => (kelasEv.find(l => dpKelas(l) === t) || {}).ID);
    if (!a || !isi.length || kelas.some(x => !x)) return salah.push('Baris ' + (n + 2) + ': nama atlet atau kelas tidak dikenali');
    rows.push({ baris: n + 2, atletId: a.ID, tinggi: r[1], berat: r[2], kelas: kelas });
  });
  if (rows.length > 300) return toast('Maksimal 300 baris', 1);
  if (rows.length && !await tanya('Import ' + rows.length + ' baris peserta?')) return;
  toast('Mengimpor…');
  const h = await dpKirim(rows), semua = salah.concat(h.gagal);
  beritahu(h.ok + ' pendaftaran berhasil.' + (semua.length ? '\n' + semua.length + ' dilewati:\n' + semua.slice(0, 15).join('\n') : ''));
}
function editRow(k) { ED = k; go('detail'); }
async function saveEd(a, p, msg) { await run(a, p, msg, async () => { ED = ''; await loadPub(); go('detail'); }); }
function openP(id) { EV = id; go('plist'); }
function openPK(id) { EV = id; go('pkelas'); }
function openJuara(id) { EV = id; go('juara'); }
function openBob(id) { EV = id; go('bob'); }
/* ---------- Bagan Pertandingan (admin) ---------- */
function openBagan(id) { EV = id; go('bagan'); }
let BG = [];
const BG_MAX = 6 * 1024 * 1024;
const fmtUk = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
function baganList(st) {
  const l = BG.filter(x => x.Status === st);
  return l.length ? `<div class="tw"><table><tr><th>Nama Bagan</th><th>Format</th><th>Ukuran</th><th>Diunggah</th><th></th></tr>${l.map(x => `<tr><td>${esc(x.Nama)}</td><td>${x.Mime === 'application/pdf' ? 'PDF' : x.Mime === 'image/png' ? 'PNG' : 'JPEG'}</td><td>${fmtUk(x.Ukuran)}</td><td>${esc(x.CreatedAt)}</td>
    <td style="white-space:nowrap">${x.Mime === 'application/pdf' ? '' : `<button class="s g" onclick="lihatBagan('${x.ID}')">Lihat</button> `}<button class="s g" onclick="unduhBagan('${x.ID}')">⬇ Unduh</button> <button class="s" onclick="hapusBagan('${x.ID}')">Hapus</button></td></tr>`).join('')}</table></div>` : '<p><i>Belum ada bagan.</i></p>';
}
function renderBagan() {
  ['Belum', 'Sudah'].forEach(st => { const el = $('bg_' + st); if (el) el.innerHTML = baganList(st); const form = $('bform_' + st); if (form) form.style.display = BG.some(x => x.Status === st) ? 'none' : ''; });
}
async function reloadBagan() { BG = (await run('listBagan', { eventId: EV })) || []; renderBagan(); }
function baganCard(st, judul, ico) {
  const e = byId(D.events || [], EV), now = new Date();
  const hariH = !!e.TanggalMulai && now >= new Date(e.TanggalMulai + 'T00:00:00');
  const boleh = st === 'Belum' ? SUP || !(e.TanggalMulai && now >= new Date(e.TanggalMulai + 'T08:00:00')) : hariH;
  return `<div class="card"><h3 style="margin-top:0">${ico} ${judul}</h3>
  ${boleh ? `<div id="bform_${st}" style="display:none"><div class="grid"><div><label>Nama / keterangan bagan (opsional)</label><input id="bn_${st}" placeholder="mis. Kumite -50Kg Putra"></div>
  <div><label>Pilih file PDF (satu file berisi semua bagan, maks. 6 MB)</label><input id="bf_${st}" type="file" accept=".pdf,application/pdf"></div></div>
  <button class="g" onclick="uploadBagan('${st}')">⬆ Upload Bagan</button></div>` : `<p><i>${st === 'Belum' ? 'Unggah bagan sebelum pertandingan sudah ditutup (batas hari pertama pukul 08.00).' : 'Bagan sesudah pertandingan bisa diunggah mulai hari H.'}</i></p>`}
  <div id="bg_${st}" style="margin-top:12px"></div></div>`;
}
const bacaB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(new Error('Gagal membaca file')); r.readAsDataURL(f); });
async function uploadBagan(st) {
  const fi = $('bf_' + st), nm = $('bn_' + st).value.trim(), fs = fi && fi.files ? Array.from(fi.files) : [];
  if (!fs.length) return toast('Pilih file bagan terlebih dahulu', 1);
  for (const f of fs) {
    if (!/\.pdf$/i.test(f.name)) return toast(f.name + ': hanya file PDF yang bisa diunggah', 1);
    if (f.size > BG_MAX) return toast(f.name + ': ukuran melebihi 6 MB', 1);
  }
  let ok = 0;
  try {
    for (const f of fs) {
      const nama = (fs.length === 1 && nm) ? nm : (nm ? nm + ' - ' : '') + f.name.replace(/\.[^.]+$/, '');
      const r = await run('saveBagan', { eventId: EV, status: st, nama: nama, mime: 'application/pdf', data: await bacaB64(f) });
      if (!r) break;
      ok++;
    }
  } catch (e) { toast(e.message, 1); }
  if (ok) { toast(ok + ' bagan berhasil diunggah'); fi.value = ''; $('bn_' + st).value = ''; reloadBagan(); }
}
async function unduhBagan(id) { dlFile(await run('getBagan', { id: id })); }
async function lihatBagan(id) {
  const r = await run('getBagan', { id: id });
  if (!r) return;
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;padding:16px;cursor:zoom-out';
  ov.onclick = () => ov.remove();
  ov.innerHTML = `<img src="data:${r.mime};base64,${r.b64}" alt="Bagan" style="max-width:100%;max-height:100%;background:#fff;border-radius:8px">`;
  document.body.appendChild(ov);
}
async function hapusBagan(id) { if (await tanya('Hapus bagan ini?')) run('delBagan', { id: id }, 'Bagan dihapus', reloadBagan); }

function openHasil(id) {
  if (!byId(D.events || [], id).HasilBuka) return toast('Hasil Event tersedia mulai hari H', 1);
  EV = id; go('hasil');
}
async function pdfHasil() {
  const r = await run('hasilEvent', { eventId: EV });
  unduhHasil(r);
}

/* ---------- Logo kop PDF (admin) ---------- */
async function loadLogos() {
  const d = await api('getLogo', { eventId: EV }).catch(() => null);
  ['kiri', 'kanan'].forEach(sisi => {
    const el = $('lg-' + sisi); if (!el) return;
    el.innerHTML = d && d[sisi] ? `<img src="${d[sisi]}" alt="Logo ${sisi}" style="max-height:72px;max-width:100%;background:#fff;padding:4px;border-radius:6px;vertical-align:middle"> <button class="s" onclick="delLogo('${sisi}')">Hapus</button>` : '<i>Belum ada logo</i>';
  });
}
function pickLogo(sisi, inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  if (!/^image\//.test(f.type)) { inp.value = ''; return toast('File harus berupa gambar', 1); }
  const rd = new FileReader();
  rd.onload = () => {
    const im = new Image();
    im.onerror = () => toast('Gambar tidak dapat dibaca', 1);
    im.onload = async () => {
      // coba dari kualitas terbaik: PNG (transparan) -> JPEG latar putih, diperkecil bertahap sampai muat di batas sel Sheets
      let out = '', w = 0, h = 0;
      for (const [fmt, mx, q] of [['png', 200], ['jpeg', 320, .9], ['jpeg', 260, .9], ['jpeg', 220, .88], ['jpeg', 180, .85], ['jpeg', 140, .8]]) {
        const k = Math.min(1, mx / Math.max(im.width, im.height)), c = document.createElement('canvas');
        w = Math.max(1, Math.round(im.width * k)); h = Math.max(1, Math.round(im.height * k)); c.width = w; c.height = h;
        const g = c.getContext('2d');
        if (fmt === 'jpeg') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }
        g.drawImage(im, 0, 0, w, h);
        out = fmt === 'png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', q);
        if (out.length <= 44900) break;
      }
      inp.value = '';
      await run('saveLogo', { eventId: EV, sisi: sisi, data: out, w: w, h: h }, 'Logo disimpan', loadLogos);
    };
    im.src = rd.result;
  };
  rd.readAsDataURL(f);
}
async function delLogo(sisi) { if (await tanya('Hapus logo ' + sisi + '?')) await run('delLogo', { eventId: EV, sisi: sisi }, 'Logo dihapus', loadLogos); }
function openAk(id) { EV = id; go('akses'); }
function setBuka(uid, on) { run('setBukaLagi', { eventId: EV, userId: uid, buka: on }, on ? 'Pendaftaran dibuka untuk user ini' : 'Pendaftaran ditutup kembali', () => go('akses')); }
function setAk(uid, st) { run('setAkses', { eventId: EV, userId: uid, status: st }, 'Akses diperbarui', () => go('akses')); }
function aksesBtn(id, st, selesai) {
  if (selesai) return '<span class="chip">Event telah selesai - hanya admin yang dapat mengakses</span>';
  if (st === 'Disetujui') return `<button onclick="openEvent('${id}')">Buka Event / Peserta Saya</button>`;
  if (st === 'Menunggu') return `<button class="s" disabled style="opacity:.7">⏳ Menunggu persetujuan admin</button>`;
  return `<button class="s g" onclick="ajukanAkses('${id}')">${st === 'Ditolak' ? 'Akses ditolak/dicabut - Ajukan Ulang' : 'Ajukan Akses'}</button>`;
}
/* ---------- Popup pembayaran biaya kontingen saat Ajukan Akses ---------- */
let AKSR = {};   // baris akses milik user per event (untuk tahu apakah bukti transfer sudah pernah diunggah)
const BUKTI_TIPE = ['image/png', 'image/jpeg', 'application/pdf'];
/** Foto bukti diperkecil (sisi terpanjang 1600 px, JPEG) agar upload cepat; PDF dikirim apa adanya. */
async function siapkanBukti(f) {
  if (f.type === 'application/pdf') return { mime: f.type, data: await bacaB64(f) };
  const url = URL.createObjectURL(f);
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Gambar tidak dapat dibaca')); i.src = url; });
    const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    return { mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.85).split(',')[1] };
  } finally { URL.revokeObjectURL(url); }
}
async function ajukanAkses(id) {
  const baru = await run('myAkses');   // ambil status terbaru: admin mungkin sudah menyetujui sejak halaman dibuka
  if (!baru) return;
  AKSR = {}; baru.forEach(x => { AKSR[x.EventID] = x; });
  const st = (AKSR[id] || {}).Status;
  if (st === 'Disetujui' || st === 'Menunggu') { toast(st === 'Disetujui' ? 'Akses sudah diberikan' : 'Pengajuan masih menunggu persetujuan admin'); return go(tab); }
  const e = byId(D.events || [], id), biaya = Number(e.BiayaKontingen) || 0;
  if (!biaya) return act('requestAkses', { eventId: id }, 'Permintaan akses dikirim ke admin');   // event tanpa biaya kontingen: langsung ajukan
  const sudah = !!(AKSR[id] && AKSR[id].Bukti === 'Ya');
  const rek = (e.NamaBank || e.NoRek || e.NamaRekening) ? `<div style="border:1px solid var(--bd2);border-radius:8px;padding:10px 12px;margin:0 0 12px;background:var(--chip)">
      <div style="margin-bottom:6px"><b>Transfer ke rekening:</b></div>
      <table style="width:100%;border:0;margin:0"><tr><td style="border:0;padding:2px 8px 2px 0;width:110px">Nama Bank</td><td style="border:0;padding:2px 0"><b>${esc(e.NamaBank || '-')}</b></td></tr>
      <tr><td style="border:0;padding:2px 8px 2px 0">No. Rekening</td><td style="border:0;padding:2px 0"><b id="bz_no" style="font-size:16px;letter-spacing:.5px">${esc(e.NoRek || '-')}</b>${e.NoRek ? ` <button class="s" type="button" style="padding:2px 8px" onclick="salinRek()">Salin</button>` : ''}</td></tr>
      <tr><td style="border:0;padding:2px 8px 2px 0">Nama Rekening</td><td style="border:0;padding:2px 0"><b>${esc(e.NamaRekening || '-')}</b></td></tr></table></div>` : '';
  const ov = document.createElement('div');
  ov.id = 'bayarov';
  ov.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML = `<div class="card" style="max-width:460px;width:100%;margin:0;max-height:92vh;overflow:auto">
    <h3 style="margin-top:0">💳 Pembayaran Biaya Kontingen</h3>
    <p style="margin:0 0 8px"><b>${esc(e.Nama)}</b></p>
    <p>Silakan lakukan pembayaran biaya kontingen sebesar <b style="font-size:18px">${rp(biaya)}</b> dan upload bukti transfer di sini.</p>
    ${rek}
    <label>Bukti Transfer (foto/screenshot PNG, JPEG atau PDF, maks. 6 MB)${sudah ? ' - opsional, bukti sebelumnya sudah ada' : ''}</label>
    <input id="bz_f" type="file" accept="image/png,image/jpeg,application/pdf">
    <div id="bz_pv" style="margin:8px 0"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
      <button class="g" id="bz_ok" onclick="kirimAjuan('${esc(id)}')">Kirim Pengajuan</button>
      <button class="s" onclick="tutupBayar()">Batal</button></div>
    <p><small><i>Admin akan memeriksa bukti transfer sebelum memberi hak akses ke event.</i></small></p></div>`;
  document.body.appendChild(ov);
  $('bz_f').onchange = function () {
    const f = this.files[0], pv = $('bz_pv');
    if (pv.firstChild && pv.firstChild.src) URL.revokeObjectURL(pv.firstChild.src);
    pv.innerHTML = '';
    if (f && f.type.indexOf('image/') === 0) pv.innerHTML = `<img src="${URL.createObjectURL(f)}" alt="Pratinjau" style="max-width:100%;max-height:220px;border-radius:6px;border:1px solid var(--bd)">`;
    else if (f) pv.innerHTML = '<small>📄 ' + esc(f.name) + '</small>';
  };
}
function salinRek() {
  const t = ($('bz_no') || {}).textContent || '';
  try { navigator.clipboard.writeText(t).then(() => toast('No. rekening disalin'), () => toast('Gagal menyalin, salin manual', 1)); }
  catch (x) { toast('Gagal menyalin, salin manual', 1); }
}
function tutupBayar() { const o = $('bayarov'); if (o) o.remove(); }
async function kirimAjuan(id) {
  const fi = $('bz_f'), f = fi && fi.files ? fi.files[0] : null, sudah = !!(AKSR[id] && AKSR[id].Bukti === 'Ya');
  if (!f && !sudah) return toast('Unggah bukti transfer terlebih dahulu', 1);
  const p = { eventId: id };
  if (f) {
    if (BUKTI_TIPE.indexOf(f.type) < 0) return toast('Format bukti harus PNG, JPEG atau PDF', 1);
    if (f.size > BG_MAX) return toast('Ukuran file melebihi 6 MB', 1);
    $('bz_ok').disabled = true; toast('Mengunggah bukti transfer…');
    try { const b = await siapkanBukti(f); p.mime = b.mime; p.data = b.data; } catch (e) { $('bz_ok').disabled = false; return toast(e.message, 1); }
  }
  $('bz_ok').disabled = true;
  const r = await run('requestAkses', p, 'Pengajuan akses & bukti transfer dikirim ke admin', async () => { tutupBayar(); await loadPub(); go(tab); });
  if (r === undefined && $('bz_ok')) $('bz_ok').disabled = false;
}
async function lihatBukti(uid) {
  const r = await run('getBukti', { eventId: EV, userId: uid });
  if (!r) return;
  if (r.mime === 'application/pdf') return dlFile(r);
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;padding:16px;cursor:zoom-out';
  ov.onclick = () => ov.remove();
  ov.innerHTML = `<img src="data:${r.mime};base64,${r.b64}" alt="Bukti transfer" style="max-width:100%;max-height:100%;background:#fff;border-radius:8px">`;
  document.body.appendChild(ov);
}
/* ---------- BOB (Best of the Best): tombol BOB menambah daftar Juara 1 menurut Jenis Kelamin + Kelompok Umur + Jenis BOB (Kata/Kumite) ---------- */
let BOBD = { kandidat: [], bob: [] };
const bobKand = (jk, kid, jb) => BOBD.kandidat.filter(x => x.JenisKelamin === jk && x.KategoriID === kid && x.JenisBob === jb).sort((p, q) => String(p.Nama).localeCompare(String(q.Nama), 'id'));
const bobJudul = (b, no) => no + '. BOB ' + b.JenisBob + ' ' + (byId(D.kategori || [], b.KategoriID).Nama || '-') + ' ' + b.JenisKelamin;
function renderBob() {
  $('bobl').innerHTML = BOBD.bob.length ? BOBD.bob.map((b, i) => {
    const l = bobKand(b.JenisKelamin, b.KategoriID, b.JenisBob);
    return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><h3 style="margin:0">${esc(bobJudul(b, i + 1))}</h3><button class="s" onclick="hapusBob('${b.ID}')">Hapus</button></div>
    ${l.length ? tbl([['No', '', r => r._n], ['Nama', 'Nama'], ['Nama Tim', 'Kontingen'], ['Nama Perguruan', 'Perguruan'], ['Kelas (Juara 1)', '', r => esc(klabel(byId(D.kelas || [], r.KelasID)))]], l.map((x, j) => Object.assign({}, x, { _n: j + 1 }))) : '<p><i>Belum ada Juara 1 ' + esc(b.JenisBob) + ' pada kelompok ini.</i></p>'}</div>`;
  }).join('') : '<div class="card"><i>Belum ada BOB. Pilih Jenis Kelamin, Kelompok Umur dan Jenis BOB, lalu klik tombol BOB.</i></div>';
}
async function reloadBob() { BOBD = (await run('listBob', { eventId: EV })) || { kandidat: [], bob: [] }; renderBob(); }
function bobTambah() {
  const kid = $('bk').value;
  if (!kid) return toast('Pilih kelompok umur terlebih dahulu', 1);
  run('setBob', { eventId: EV, kategoriId: kid, jenisKelamin: $('bj').value, jenisBob: $('bt').value }, 'BOB ditambahkan', reloadBob);
}
async function hapusBob(id) { if (await tanya('Hapus BOB ini?')) run('delBob', { id: id }, 'BOB dihapus', reloadBob); }
function csvBob() {
  const rows = [];
  BOBD.bob.forEach((b, i) => bobKand(b.JenisKelamin, b.KategoriID, b.JenisBob).forEach((x, j) => rows.push(csvRow([bobJudul(b, i + 1), j + 1, x.Nama, x.Kontingen, x.Perguruan, klabel(byId(D.kelas || [], x.KelasID))]))));
  if (!rows.length) return toast('Belum ada data BOB untuk diunduh', 1);
  dlText('bob_' + slug(byId(D.events || [], EV).Nama) + '.csv', [csvRow(['BOB', 'No', 'Nama', 'Nama Tim', 'Nama Perguruan', 'Kelas'])].concat(rows).join('\r\n'));
}
function juaraBtn(e) {
  return e.HasilBuka ? `<button class="s g" onclick="openJuara('${e.ID}')">🏅 Lihat Juara &amp; Medali</button>` : '<span class="chip">🏅 Juara &amp; medali tersedia mulai hari H</span>';
}
function editP(id) { EPID = id; go('pedit'); }
async function saveP() {
  await run('updatePeserta', { id: EPID, atletId: v('ea'), tinggi: v('eh'), berat: v('eb'), kategoriId: v('ek'), kelasId: v('el') }, 'Peserta diperbarui', () => go('event'));
}
function openEdit(id) { EV = id; go('edit'); }
/* tinggi kartu Edit Event & Logo Kop PDF disamakan dengan tinggi sidebar (layar lebar) */
function fitEdit() {
  const w = $('edwrap'), sd = document.querySelector('.side');
  if (!w || !sd) return;
  w.style.minHeight = '';
  if (window.innerWidth <= 700) return;
  const h = Math.round(sd.getBoundingClientRect().bottom - w.getBoundingClientRect().top);
  if (h > 0) w.style.minHeight = h + 'px';
}
window.addEventListener('resize', () => { if ($('edwrap')) fitEdit(); });
async function saveEdit() {
  await run('editEvent', { id: EV, nama: v('en'), ketuaPanitia: v('eket'), wa: v('ewa'), waAdmin: v('ewad'), informasi: v('ei'), lokasi: v('eloc'), tanggalMulai: v('et1'), tanggalSelesai: v('et2'), tanggalTutup: v('et3'), biayaKontingen: v('ebk'), namaBank: v('ebank'), noRek: v('erek'), namaRekening: v('erekn') },
    'Event diperbarui', async () => { HM = null; await loadPub(); go('event'); });
}
function delEv(id) { run('delEvent', { id }, 'Event dihapus', async () => { await loadPub(); go('event'); }); }

/* ---------- Ekspor ---------- */
const EXPBTN = `<button class="s g" onclick="exp('pdf')">⬇ PDF</button>`;
async function exp(fmt) {
  const pm = $('pm'), pk = $('pk');
  const r = await run('exportPeserta', { format: fmt, eventId: ((R === 'user' && tab === 'event') || tab === 'plist') ? EV : '', mode: pm ? pm.value : 'semua', kontingen: pm && pm.value === 'kontingen' && pk ? pk.value : '' });
  dlFile(r);
}
/* ---------- PDF Hasil Event: halaman sampul + halaman judul, keduanya tanpa catatan kaki ---------- */
const PDFLIB_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
function loadPdfLib() {
  if (window.PDFLib) return Promise.resolve();
  return new Promise((ok, gagal) => {
    const s = document.createElement('script'); s.src = PDFLIB_URL;
    s.onload = ok; s.onerror = () => { s.remove(); gagal(new Error('Pustaka PDF gagal dimuat')); };
    document.head.appendChild(s);
  });
}
async function pasangSampul(b64, r) {
  await loadPdfLib();
  const pdf = await PDFLib.PDFDocument.load(b64);
  const [W, H] = [595.28, 841.89];   // A4 portrait
  // Sampul (bila diunggah) di halaman 1, lalu halaman judul; tanpa sampul, halaman judul menjadi halaman 1
  if (r.sampul) {
    const depan = pdf.insertPage(0, [W, H]), img = await pdf.embedJpg(r.sampul);
    const beda = Math.abs(img.width / img.height / (W / H) - 1);
    const k = (beda < 0.06 ? Math.max : Math.min)(W / img.width, H / img.height);
    depan.drawImage(img, { x: (W - img.width * k) / 2, y: (H - img.height * k) / 2, width: img.width * k, height: img.height * k });
  }
  if (r.judul) await halamanJudul(pdf, pdf.insertPage(r.sampul ? 1 : 0, [W, H]), r.judul);
  return pdf.saveAsBase64();
}
/** Halaman judul: nama event, logo, tanggal, dan tempat. */
async function halamanJudul(pdf, hal, j) {
  const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica), { width: W, height: H } = hal.getSize();
  const bersih = t => String(t || '').replace(/[^\x20-\x7E\xA0-\xFF’‘“”–—]/g, '').trim();
  const tulis = (teks, atas, ukuran) => {   // rata tengah, turun baris bila terlalu panjang
    const baris = [''];
    bersih(teks).split(/\s+/).forEach(k => {
      const i = baris.length - 1, coba = (baris[i] + ' ' + k).trim();
      if (baris[i] && font.widthOfTextAtSize(coba, ukuran) > W - 90) baris.push(k); else baris[i] = coba;
    });
    baris.forEach((t, i) => hal.drawText(t, { x: (W - font.widthOfTextAtSize(t, ukuran)) / 2, y: H - atas - i * ukuran * 1.3, size: ukuran, font: font }));
    return atas + baris.length * ukuran * 1.3;
  };
  const nama = bersih(j.nama).toUpperCase(), m = /^(KEJUARAAN\s+(?:OPEN\s+)?KARATE)\s+(.+)$/.exec(nama);
  if (m) tulis(m[2], Math.max(tulis(m[1], 124, 22) + 20, 174), 30); else tulis(nama, 140, 28);
  if (j.logo) {
    try {
      const url = 'data:' + j.logo.mime + ';base64,' + j.logo.d;
      const img = /png/.test(j.logo.mime) ? await pdf.embedPng(url) : await pdf.embedJpg(url);
      const k = Math.min(130 / img.width, 130 / img.height);
      hal.drawImage(img, { x: (W - img.width * k) / 2, y: (H - img.height * k) / 2, width: img.width * k, height: img.height * k });
    } catch (e) { console.error(e); }
  }
  const tgl = s => /^\d{4}-\d{2}-\d{2}/.test(String(s || '')) ? new Date(String(s).slice(0, 10) + 'T00:00:00Z').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
  const a = tgl(j.mulai), b = tgl(j.selesai);
  let atas = 717;
  if (a) atas = tulis(b && b !== a ? a + ' s/d ' + b : a, atas, 13) + 7;
  if (j.lokasi) tulis(j.lokasi, atas, 13);
}
/** Menempel file bagan di akhir PDF apa adanya: ukuran dan orientasi mengikuti file yang diunggah. */
async function pasangBagan(b64, daftar, pub) {
  await loadPdfLib();
  const pdf = b64 ? await PDFLib.PDFDocument.load(b64) : await PDFLib.PDFDocument.create(), gagal = [];
  for (const [i, x] of daftar.entries()) {
    try {
      toast('Memuat bagan… ' + (i + 1) + '/' + daftar.length);
      const f = await api(pub ? 'publicBagan' : 'getBagan', { id: x.id });
      if (f.mime === 'application/pdf') {
        const asal = await PDFLib.PDFDocument.load(f.b64);
        (await pdf.copyPages(asal, asal.getPageIndices())).forEach(h => pdf.addPage(h));
      } else {   // bagan lama berupa gambar
        const img = await (f.mime === 'image/png' ? pdf.embedPng(f.b64) : pdf.embedJpg(f.b64));
        const [W, H] = img.width > img.height ? [841.89, 595.28] : [595.28, 841.89];
        const k = Math.min(W / img.width, H / img.height);
        pdf.addPage([W, H]).drawImage(img, { x: (W - img.width * k) / 2, y: (H - img.height * k) / 2, width: img.width * k, height: img.height * k });
      }
    } catch (e) { console.error(e); gagal.push(x.nama); }
  }
  if (gagal.length) toast('Bagan gagal dimuat: ' + gagal.join(', '), 1);
  else toast('Bagan selesai dimuat');
  return pdf.saveAsBase64();
}
/** Tombol Bagan di event aktif: semua bagan "Sebelum Dipertandingkan" dalam satu penampil. */
async function lihatBaganEvent(id) {
  const e = byId((HM && HM.events) || [], id);
  if (!e.BaganPra) return;
  try {
    const b64 = await pasangBagan(null, e.BaganPra, true);
    lihatPdf({ b64, name: 'bagan_' + String(e.Nama).replace(/[^\w-]+/g, '_') + '.pdf', mime: 'application/pdf' }, 'Bagan Pertandingan');
  } catch (err) { console.error(err); toast('Bagan gagal dibuka: ' + err.message, 1); }
}
async function unduhHasil(r) {
  if (!r) return;
  try { r.b64 = await pasangSampul(r.b64, r); }
  catch (e) { console.error(e); toast('Sampul gagal dibuat, PDF ditampilkan tanpa sampul', 1); }
  if (r.bagan && r.bagan.length) {
    try { r.b64 = await pasangBagan(r.b64, r.bagan, r.pub); }
    catch (e) { console.error(e); toast('Bagan gagal digabungkan: ' + e.message, 1); }
  }
  lihatPdf(r, 'Hasil Event');   // tampilkan dulu; diunduh lewat tombol Unduh di penampil
}
function dlFile(r) {
  if (!r) return;
  const b = atob(r.b64), a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  const u = URL.createObjectURL(new Blob([a], { type: r.mime })), l = document.createElement('a');
  l.href = u; l.download = r.name; document.body.appendChild(l); l.click(); l.remove();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
}
/* PDF "Daftar Nama Peserta per Kelas" untuk satu event (tombol di kartu event, admin) */
async function pdfPerKelas(id) { dlFile(await run('exportPeserta', { format: 'pdf', eventId: id, mode: 'perkelas' })); }

/* ---------- Juara & Perolehan Medali (admin) ---------- */
let JU = { p: [], j: [] };
const MEDALI = [['Emas', '🥇', 'Juara 1 (Emas)', 1], ['Perak', '🥈', 'Juara 2 (Perak)', 1], ['Perunggu', '🥉', 'Juara 3 (Perunggu)', 2]];
function kelasEv() { return (D.kelas || []).filter(k => k.EventID === EV).sort((x, y) => klabel(x).localeCompare(klabel(y), 'id')); }
function renderJuara() {
  const q = ($('jq') ? $('jq').value : '').trim().toLowerCase(), kt = $('jk') ? $('jk').value : '';
  const jg = $('jg') ? $('jg').value : '', jt = $('jt') ? $('jt').value : '';
  const jenisTanding = k => k.Match || (/kumite/i.test(k.Nama) ? 'Kumite' : /kata/i.test(k.Nama) ? 'Kata' : '');
  const ks = kelasEv().filter(k => (!kt || k.KategoriID === kt) && (!jg || k.JenisKelamin === jg) && (!jt || jenisTanding(k) === jt) && (!q || klabel(k).toLowerCase().indexOf(q) >= 0));
  if (R !== 'admin') {   // tampilan user: hanya baca
    const ord = { Emas: 1, Perak: 2, Perunggu: 3 }, ico = { Emas: '🥇', Perak: '🥈', Perunggu: '🥉' }, sh = ks.filter(k => JU.j.some(j => j.KelasID === k.ID));
    $('jl').innerHTML = sh.length ? sh.map((k, i) => `<div class="card"><h4 style="margin:0 0 6px">${i + 1}. ${esc(klabel(k))}</h4><div class="tw rapi juara"><table><tr><th style="width:90px">Peringkat</th><th>Nama Atlet</th><th>Kontingen</th><th>Perguruan</th></tr>${JU.j.filter(j => j.KelasID === k.ID).sort((x, y) => ord[x.Peringkat] - ord[y.Peringkat]).map(j => `<tr><td>${ico[j.Peringkat]} ${ord[j.Peringkat]}</td><td>${esc(j.Nama)}</td><td>${esc(j.Kontingen)}</td><td>${esc(j.Perguruan)}</td></tr>`).join('')}</table></div></div>`).join('') : '<div class="card"><i>Belum ada juara untuk ditampilkan.</i></div>';
    return;
  }
  // status dihitung dari juara yang sudah tersimpan; "lengkap" = terisi sebanyak slot, atau sebanyak peserta bila kurang dari 4
  const st = $('js') ? $('js').value : '';
  const status = k => {
    const isi = JU.j.filter(j => j.KelasID === k.ID).length, perlu = Math.min(SLOT_JUARA.length, JU.p.filter(x => x.KelasID === k.ID).length);
    return !isi ? 'belum' : isi < perlu ? 'sebagian' : 'sudah';
  };
  const berpeserta = ks.filter(k => JU.p.some(x => x.KelasID === k.ID));
  const ada = berpeserta.filter(k => !st || status(k) === st);
  const kosong = ks.length - berpeserta.length;
  $('jl').innerHTML = (ada.length ? '<p><button class="g" onclick="simpanSemua()">💾 Simpan Semua Kelas</button></p>' : '') + ada.map(k => {
    const pil = Object.keys(pilihanJuara(k.ID)), val = isiJuara(k.ID), id = esc(k.ID);
    const rows = SLOT_JUARA.map((m, i) => `<tr><td style="white-space:nowrap">${m[1]}</td><td>${matchMedia('(max-width:700px)').matches ? `<select onchange="ketikJuara('${id}',${i},this.value)"><option value="">-- pilih atlet --</option>${pil.map(n => `<option${n === val[i] ? ' selected' : ''} value="${esc(n)}">${esc(n)}</option>`).join('')}</select>` : `<input list="dl_${id}_${i}" value="${esc(val[i])}" placeholder="ketik nama atlet…" autocomplete="off" style="width:375px;max-width:100%;margin:0" oninput="ketikJuara('${id}',${i},this.value)"><datalist id="dl_${id}_${i}">${opsiJuara(k.ID, i)}</datalist>`}</td></tr>`).join('');
    return `<div class="card"><h4 style="margin:0 0 6px">${esc(klabel(k))} <small style="color:var(--mut)">(${pil.length} peserta)</small></h4><div class="tw"><table class="jhp"><tr><td></td><td><button class="g" onclick="simpanKelas('${id}')">Simpan</button> <button class="s" onclick="batalKelas('${id}')">Batal</button></td></tr>${rows}</table></div>
      <button class="s g" onclick="tplJuara('${id}')">⬇ Template Excel</button> <button class="s g" onclick="$('up_${id}').click()">📥 Unggah Juara</button><input id="up_${id}" type="file" accept=".xlsx,.xls" style="display:none" onchange="impJuara('${id}',this)"></div>`;
  }).join('') + (ada.length ? '' : '<div class="card"><i>' + (berpeserta.length ? 'Tidak ada kelas dengan status ini.' : 'Belum ada kelas yang memiliki peserta.') + '</i></div>')
    + (kosong ? `<p><small>${kosong} kelas tanpa peserta tidak ditampilkan.</small></p>` : '');
}
/* ---------- Isi juara per kelas: cari nama, sekali simpan, atau unggah Excel ---------- */
const SLOT_JUARA = [['Emas', '🥇 Juara 1 (Emas)'], ['Perak', '🥈 Juara 2 (Perak)'], ['Perunggu', '🥉 Juara 3 (Perunggu)'], ['Perunggu', '🥉 Juara 3 (Perunggu)']];
/** Label atlet satu kelas -> ID peserta (nama kembar diberi nomor). */
function pilihanJuara(kid) {
  const o = {};
  JU.p.filter(x => x.KelasID === kid).forEach(x => { const d = x.NamaLengkap + ' · ' + (x.Kontingen || '-'); let t = d, n = 2; while (o[t]) t = d + ' (' + n++ + ')'; o[t] = x.ID; });
  return o;
}
function isiJuara(kid) {
  if (JU.d && JU.d[kid]) return JU.d[kid];
  const p = pilihanJuara(kid), ke = {};
  return SLOT_JUARA.map(m => {
    const n = ke[m[0]] = (ke[m[0]] || 0) + 1, j = JU.j.filter(x => x.KelasID === kid && x.Peringkat === m[0])[n - 1];
    return j ? Object.keys(p).find(t => p[t] === j.PesertaID) || '' : '';
  });
}
/** Pilihan pencarian slot ke-i: nama yang sudah dipakai di slot lain kelas ini tidak ditampilkan. */
function opsiJuara(kid, i) {
  const pakai = isiJuara(kid).filter((t, j) => j !== i).map(t => String(t).trim().toLowerCase());
  return Object.keys(pilihanJuara(kid)).filter(t => pakai.indexOf(t.toLowerCase()) < 0).map(t => `<option value="${esc(t)}"></option>`).join('');
}
function ketikJuara(kid, i, val) {
  JU.d = JU.d || {}; const d = JU.d[kid] || isiJuara(kid).slice(); d[i] = val; JU.d[kid] = d;
  SLOT_JUARA.forEach((m, j) => { const el = $('dl_' + kid + '_' + j); if (j !== i && el) el.innerHTML = opsiJuara(kid, j); });
}
/** Isian satu kelas -> {isi} untuk disimpan, atau {salah} bila tidak valid. */
function susunJuara(kid) {
  const p = pilihanJuara(kid), isi = [], val = isiJuara(kid);
  for (let i = 0; i < SLOT_JUARA.length; i++) {
    const t = String(val[i] || '').trim(); if (!t) continue;
    const key = Object.keys(p).find(k => k.toLowerCase() === t.toLowerCase());
    if (!key) return { salah: 'Atlet tidak ditemukan di kelas ini: ' + t };
    if (isi.some(r => r.pesertaId === p[key])) return { salah: 'Atlet dipilih dua kali: ' + t };
    isi.push({ peringkat: SLOT_JUARA[i][0], pesertaId: p[key] });
  }
  return { isi: isi };
}
async function simpanKelas(kid) {
  const r = susunJuara(kid);
  if (r.salah) return toast(r.salah, 1);
  if (!r.isi.length && !(JU.j.some(j => j.KelasID === kid) && await tanya('Kosongkan semua juara kelas ini?'))) return;
  await run('setJuaraKelas', { kelasId: kid, isi: r.isi }, 'Juara disimpan', async () => { if (JU.d) delete JU.d[kid]; await reloadJuara(); });
}
/** Batal: buang isian yang belum disimpan; bila tidak ada, tawarkan menghapus juara yang sudah tersimpan. */
async function batalKelas(kid) {
  if (JU.d && JU.d[kid]) { delete JU.d[kid]; renderJuara(); return toast('Isian dibatalkan'); }
  if (!JU.j.some(j => j.KelasID === kid)) return toast('Tidak ada isian untuk dibatalkan');
  if (!await tanya('Batalkan juara yang sudah tersimpan di kelas ini?')) return;
  await run('setJuaraKelas', { kelasId: kid, isi: [] }, 'Juara kelas dibatalkan', reloadJuara);
}
/** Simpan sekaligus semua kelas yang sudah diisi tetapi belum disimpan (termasuk yang tersembunyi oleh filter). */
let sedangSimpan = false;
async function simpanSemua() {
  if (sedangSimpan) return;
  const antre = [], lewat = [];
  Object.keys(JU.d || {}).forEach(kid => {
    const r = susunJuara(kid);
    if (r.salah) lewat.push(klabel(byId(D.kelas || [], kid)) + ': ' + r.salah);
    else if (r.isi.length) antre.push({ kid: kid, isi: r.isi });
  });
  if (!antre.length) return lewat.length ? beritahu(lewat.join('\n')) : toast('Belum ada isian juara baru', 1);
  if (!await tanya('Simpan juara ' + antre.length + ' kelas sekaligus?')) return;
  sedangSimpan = true;
  let ok = 0;
  for (const o of antre) {
    toast('Menyimpan… ' + (ok + 1) + '/' + antre.length);
    let berhasil = false;
    await run('setJuaraKelas', { kelasId: o.kid, isi: o.isi }, '', () => { berhasil = true; });
    if (!berhasil) break;
    delete JU.d[o.kid]; ok++;
  }
  sedangSimpan = false;
  await reloadJuara();
  beritahu(ok + ' dari ' + antre.length + ' kelas berhasil disimpan.' + (lewat.length ? '\nTidak disimpan:\n' + lewat.slice(0, 15).join('\n') : ''));
}
async function tplJuara(kid) {
  const nama = Object.keys(pilihanJuara(kid)), k = byId(D.kelas || [], kid);
  try {
    const E = await loadExcelJS(), wb = new E.Workbook(), ws = wb.addWorksheet('Juara'), dl = wb.addWorksheet('Daftar', { state: 'hidden' });
    ws.getColumn(1).width = 26; ws.getColumn(2).width = 55;
    nama.forEach((n, i) => { dl.getCell(i + 1, 1).value = n; });
    dl.getCell('B1').value = kid;
    const val = isiJuara(kid);
    [['Peringkat', 'Nama Atlet']].concat(SLOT_JUARA.map((m, i) => [m[1].slice(m[1].indexOf('Juara')), val[i] || ''])).forEach((r, i) => {
      ws.getCell(i + 1, 1).value = r[0]; ws.getCell(i + 1, 2).value = r[1];
      if (i) ws.getCell(i + 1, 2).dataValidation = { type: 'list', allowBlank: true, formulae: ['Daftar!$A$1:$A$' + nama.length], showErrorMessage: true, error: 'Pilih dari daftar.' };
      else ws.getRow(1).font = { bold: true };
    });
    ws.getCell('A7').value = klabel(k);
    dlBlob('juara_' + slug(klabel(k)) + '.xlsx', new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) { toast('Template gagal dibuat: ' + e.message, 1); }
}
async function impJuara(kid, inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  let val;
  try {
    const X = await loadXlsx(), wb = X.read(await f.arrayBuffer(), { type: 'array' });
    if (!wb.Sheets.Juara || !wb.Sheets.Daftar || (wb.Sheets.Daftar.B1 || {}).v !== kid) throw new Error('Gunakan template milik kelas ini');
    val = SLOT_JUARA.map((m, i) => String((wb.Sheets.Juara['B' + (i + 2)] || {}).v || '').trim());
  } catch (e) { inp.value = ''; return toast(e.message, 1); }
  inp.value = '';
  if (!val.some(Boolean)) return toast('Nama juara masih kosong', 1);
  if (!await tanya('Simpan juara dari file ini? Isi lama kelas ini akan diganti.')) return;
  JU.d = JU.d || {}; JU.d[kid] = val;
  renderJuara();
  await simpanKelas(kid);
}
/** Kelas BOB di halaman Juara & Medali: admin menentukan Juara 1/2/3 dari Juara 1 pada kelompok BOB. Disimpan terpisah (BOBJuara) -> TIDAK dihitung dalam perolehan medali (JU.j tidak disentuh). */
function renderBobJuara() {
  const el = $('jbob'); if (!el) return;
  const bb = (JU.b || {}).bob || [], kd = (JU.b || {}).kandidat || [], rj = (JU.b || {}).juara || [], adm = R === 'admin';
  const ord = { Emas: 1, Perak: 2, Perunggu: 3 }, ico = { Emas: '🥇', Perak: '🥈', Perunggu: '🥉' };
  const tampil = bb.map((b, i) => ({ b: b, no: i + 1, l: kd.filter(x => x.JenisKelamin === b.JenisKelamin && x.KategoriID === b.KategoriID && x.JenisBob === b.JenisBob), r: rj.filter(x => x.BobID === b.ID) })).filter(o => adm || o.r.length);
  const head = `<div class="card"><h3 style="margin-top:0">🏆 BOB (Best of the Best)</h3><p style="margin:0"><small>${adm ? 'Tentukan Juara 1, 2 dan 3 pada tiap kelas BOB; pilihan atlet diambil dari Juara 1 pada kelompok tersebut. ' : ''}Hasil BOB hanya sebagai informasi dan <b>tidak dihitung</b> dalam perolehan medali.</small></p></div>`;
  if (!tampil.length) { el.innerHTML = ''; return; }
  el.innerHTML = head + tampil.map(o => {
    const dipakai = {}; o.r.forEach(x => dipakai[x.PesertaID] = 1);
    const pil = o.l.filter(x => !dipakai[x.PesertaID]);
    if (!adm) return `<div class="card"><h4 style="margin:0 0 6px">${esc(bobJudul(o.b, o.no))}</h4>${tbl([['Peringkat', '', r => ico[r.Peringkat] + ' ' + ord[r.Peringkat]], ['Nama Atlet', 'Nama'], ['Kontingen', 'Kontingen'], ['Perguruan', 'Perguruan']], o.r.slice().sort((x, y) => ord[x.Peringkat] - ord[y.Peringkat]).map(x => Object.assign({}, kd.find(y => y.PesertaID === x.PesertaID) || {}, { Peringkat: x.Peringkat })))}</div>`;
    const rows = MEDALI.map(m => {
      const isi = o.r.filter(x => x.Peringkat === m[0]), out = [];
      for (let i = 0; i < m[3]; i++) {
        const x = isi[i], k = x ? kd.find(y => y.PesertaID === x.PesertaID) : null;
        out.push(`<tr><td style="white-space:nowrap">${m[1]} ${m[2]}</td><td>${x && k
          ? `<b>${esc(k.Nama)}</b> · ${esc(k.Kontingen)} <small>(${esc(k.Perguruan)})</small> <button class="s" onclick="hapusBobJuara('${x.ID}')">Hapus</button>`
          : (pil.length ? `<select id="jbs_${o.b.ID}_${m[0]}_${i}" style="width:520px;max-width:100%;margin:0"><option value="">-- pilih atlet --</option>${pil.map(y => `<option value="${esc(y.PesertaID)}">${esc(y.Nama)} · ${esc(y.Kontingen || '-')} · ${esc(klabel(byId(D.kelas || [], y.KelasID)))}</option>`).join('')}</select> <button class="s g" onclick="simpanBobJuara('${o.b.ID}','${m[0]}',${i})">Simpan</button>` : '<i>-</i>')}</td></tr>`);
      }
      return out.join('');
    }).join('');
    return `<div class="card"><h4 style="margin:0 0 6px">${esc(bobJudul(o.b, o.no))} <small style="color:var(--mut)">(${o.l.length} peserta)</small></h4><div class="tw"><table>${rows}</table></div></div>`;
  }).join('');
}
async function reloadBobJuara() { JU.b = (await run('listBob', { eventId: EV })) || JU.b; renderBobJuara(); }
async function simpanBobJuara(bid, pr, i) {
  const s = $('jbs_' + bid + '_' + pr + '_' + i);
  if (!s || !s.value) return toast('Pilih atlet terlebih dahulu', 1);
  await run('setBobJuara', { bobId: bid, peringkat: pr, pesertaId: s.value }, 'Juara BOB disimpan', reloadBobJuara);
}
async function hapusBobJuara(id) { if (await tanya('Hapus juara BOB ini?')) run('delBobJuara', { id: id }, 'Juara BOB dihapus', reloadBobJuara); }
const adaPg = () => JU.j.some(j => j.Perguruan && j.Perguruan !== '-');
function hitungMedali(by) {
  const g = {};
  (by === 'Perguruan' ? JU.j.filter(j => j.Perguruan && j.Perguruan !== '-') : JU.j).forEach(j => { const n = (by === 'Perguruan' ? j.Perguruan : j.Kontingen) || '-', o = g[n] = g[n] || { n: n, Emas: 0, Perak: 0, Perunggu: 0 }; o[j.Peringkat]++; });
  const arr = Object.keys(g).map(k => Object.assign(g[k], { total: g[k].Emas + g[k].Perak + g[k].Perunggu }));
  arr.sort((x, y) => y.Emas - x.Emas || y.Perak - x.Perak || y.Perunggu - x.Perunggu || x.n.localeCompare(y.n, 'id'));
  let r = 0;
  arr.forEach((o, i) => { const p = arr[i - 1]; r = (p && p.Emas === o.Emas && p.Perak === o.Perak && p.Perunggu === o.Perunggu) ? r : i + 1; o.rank = r; });
  return arr;
}
function renderMedali() {
  const sel = $('jb');
  if (sel) { const pakai = adaPg() && sel.value === 'Perguruan'; sel.innerHTML = '<option value="Kontingen">Kontingen</option>' + (adaPg() ? '<option value="Perguruan">Perguruan</option>' : ''); if (pakai) sel.value = 'Perguruan'; }
  const by = $('jb') ? $('jb').value : 'Kontingen', m = hitungMedali(by);
  const sum = k => m.reduce((a, x) => a + x[k], 0);
  $('jm').innerHTML = m.length ? `<div class="tw rapi medali"><table><tr><th>Peringkat</th><th>${by}</th><th>🥇 Emas</th><th>🥈 Perak</th><th>🥉 Perunggu</th><th>Total</th></tr>
    ${m.map(x => `<tr><td>${x.rank}</td><td>${esc(x.n)}</td><td>${x.Emas}</td><td>${x.Perak}</td><td>${x.Perunggu}</td><td><b>${x.total}</b></td></tr>`).join('')}
    <tr><th></th><th>TOTAL</th><th>${sum('Emas')}</th><th>${sum('Perak')}</th><th>${sum('Perunggu')}</th><th>${sum('total')}</th></tr></table></div>
    <p><small>Urutan: jumlah emas, lalu perak, lalu perunggu.</small></p>` : (R === 'admin' ? '<p><i>Belum ada juara yang diinput. Isi daftar juara per kelas di bawah.</i></p>' : '<p><i>Belum ada data juara untuk event ini.</i></p>');
}
function medaliHtml(by) {
  const m = hitungMedali(by), sum = k => m.reduce((a, x) => a + x[k], 0);
  return m.length ? `<div class="tw rapi medali"><table><tr><th>Peringkat</th><th>${by}</th><th>🥇 Emas</th><th>🥈 Perak</th><th>🥉 Perunggu</th><th>Total</th></tr>
    ${m.map(x => `<tr><td>${x.rank}</td><td>${esc(x.n)}</td><td>${x.Emas}</td><td>${x.Perak}</td><td>${x.Perunggu}</td><td><b>${x.total}</b></td></tr>`).join('')}
    <tr><th></th><th>TOTAL</th><th>${sum('Emas')}</th><th>${sum('Perak')}</th><th>${sum('Perunggu')}</th><th>${sum('total')}</th></tr></table></div>
    <p><small>Urutan: jumlah emas, lalu perak, lalu perunggu.</small></p>` : '<p><i>Belum ada data juara.</i></p>';
}
/* ---------- Piagam juara ---------- */
const FONT_NAMA_CSS = 'https://fonts.googleapis.com/css2?family=Tangerine:wght@700&display=swap';
async function muatFontPiagam() {
  if (!$('fontPiagam')) await new Promise((ok, gagal) => {
    const l = document.createElement('link');
    l.id = 'fontPiagam'; l.rel = 'stylesheet'; l.href = FONT_NAMA_CSS;
    l.onload = ok; l.onerror = () => { l.remove(); gagal(new Error('Gagal memuat font, periksa internet')); };
    document.head.appendChild(l);
  });
  const f = await document.fonts.load('700 100px Tangerine');
  if (!f.length) throw new Error('Font nama tidak tersedia, periksa internet');
}
/** Nama digambar di canvas (4x agar tajam) lalu ditempel ke PDF. Selalu satu baris; bila terlalu panjang diperkecil. */
function gambarNama(teks, ukMaks, lebarMaks) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), K = 4;
  const font = u => '700 ' + u * K + 'px Tangerine';
  x.font = font(ukMaks);
  const uk = Math.min(ukMaks, ukMaks * lebarMaks * K / x.measureText(teks).width);
  x.font = font(uk);
  const m = x.measureText(teks), p = 4 * K, lebar = m.width;
  const kiri = Math.ceil(m.actualBoundingBoxLeft) + p, atas = Math.ceil(m.actualBoundingBoxAscent) + p;
  c.width = kiri + Math.ceil(Math.max(m.actualBoundingBoxRight, lebar)) + p;
  c.height = atas + Math.ceil(m.actualBoundingBoxDescent) + p;
  x.font = font(uk);   // ukuran canvas diubah, font harus diatur ulang
  x.fillText(teks, kiri, atas);
  return { png: c.toDataURL('image/png'), w: c.width / K, h: c.height / K, kiri: kiri / K, bawah: (c.height - atas) / K, lebar: lebar / K };
}
const URL_CEK = 'https://appledesk.my.id/';
const QR_URL = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
async function muatQr() {
  if (!window.qrcode) await new Promise((ok, gagal) => {
    const s = document.createElement('script');
    s.src = QR_URL; s.onload = ok; s.onerror = () => { s.remove(); gagal(new Error('Gagal memuat pembuat QR, periksa internet')); };
    document.head.appendChild(s);
  });
}
async function pasangKodeQr(daftar) {
  await muatQr();
  const acara = byId(D.events || [], EV).Nama;
  const token = await api('signPiagam', { list: daftar.map(d => ({ nama: d.nama, isi: d.isi, acara: d.acara || acara })) });
  daftar.forEach((d, i) => d.qr = URL_CEK + '?cek=' + token[i]);
}
function gambarQr(hal, teks, x0 = 36, y0 = 40, sisi = 84, ket = 'Scan untuk verifikasi') {
  const q = window.qrcode(0, 'M'); q.addData(teks); q.make();
  const n = q.getModuleCount(), m = sisi / n;
  hal.drawRectangle({ x: x0 - 5, y: y0 - 5, width: sisi + 10, height: sisi + 10, color: PDFLib.rgb(1, 1, 1) });
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++)
    if (q.isDark(r, k)) hal.drawRectangle({ x: x0 + k * m, y: y0 + sisi - (r + 1) * m, width: m, height: m, color: PDFLib.rgb(0, 0, 0) });
  if (ket) hal.drawText(ket, { x: x0, y: y0 - 16, size: 8 });
}
async function buatPiagam(daftar, jarakMm, latar, judul) {
  await loadPdfLib();
  const pdf = await PDFLib.PDFDocument.create(), W = 841.89, H = 595.28;
  await muatFontPiagam();
  const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica), tebal = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
  const img = latar ? await (latar.png ? pdf.embedPng(latar.data) : pdf.embedJpg(latar.data)) : null;
  for (const d of daftar) {
    const hal = pdf.addPage([W, H]);
    if (img) hal.drawImage(img, { x: 0, y: 0, width: W, height: H });
    const atas = jarakMm * 72 / 25.4;
    const bersih = t => String(t).replace(/[^\x20-\x7E\xA0-\xFF’‘“”–—]/g, '');
    const tengah = (teks, uk, y, f) => {
      const t = bersih(teks), u = Math.min(uk, (W - 100) / f.widthOfTextAtSize(t, 1));
      hal.drawText(t, { x: (W - f.widthOfTextAtSize(t, u)) / 2, y, size: u, font: f });
    };
    if (judul) tengah(judul, 30, Math.min(H - 40, H - atas + 60), tebal);
    if (d.acara) tengah(d.acara, 16, H - atas - 98, font);
    if (d.qr) gambarQr(hal, d.qr);
    const g = gambarNama(bersih(d.nama), 44, W - 100), dasar = H - atas, awal = (W - g.lebar) / 2;
    hal.drawImage(await pdf.embedPng(g.png), { x: awal - g.kiri, y: dasar - g.bawah, width: g.w, height: g.h });
    hal.drawLine({ start: { x: awal, y: dasar - 4 }, end: { x: awal + g.lebar, y: dasar - 4 }, thickness: 1.2 });   // garis bawah nama
    [['Sebagai', 12, 37], [d.isi, 18, 70]].forEach(([teks, uk, turun]) => {
      const t = String(teks).replace(/[^\x20-\x7E\xA0-\xFF’‘“”–—]/g, '');
      const u = Math.min(uk, (W - 100) / font.widthOfTextAtSize(t, 1));   // diperkecil bila terlalu panjang
      const lebar = font.widthOfTextAtSize(t, u), x = (W - lebar) / 2, y = H - atas - turun;
      hal.drawText(t, { x, y, size: u, font: font });
    });
  }
  return pdf.saveAsBase64();
}
function pilihPiagam() {
  const t = $('pgt').value;
  $('pgkw').style.display = t === 'panitia' ? 'none' : '';
  $('pgm').style.display = t === 'panitia' ? '' : 'none';
}
async function cetakPiagam() {
  const kid = $('pgk').value, no = { Emas: 1, Perak: 2, Perunggu: 3 }, jenis = $('pgt').value;
  const urut = (D.kelas || []).map(k => k.ID), acara = byId(D.events || [], EV).Nama;
  let daftar;
  if (jenis === 'prestasi') {
  daftar = JU.j.filter(j => !kid || j.KelasID === kid)
    .sort((a, b) => urut.indexOf(a.KelasID) - urut.indexOf(b.KelasID) || no[a.Peringkat] - no[b.Peringkat])
    .map(j => {
      // Juara X + jenis kompetisi + kelas pertandingan + kategori umur + jenis kelamin
      const k = byId(D.kelas, j.KelasID) || {}, jn = byId(D.jenis || [], k.JenisID) || {}, ku = byId(D.kategori || [], k.KategoriID) || {};
      const beregu = jn.Nama === 'Beregu' && !/beregu/i.test(k.Nama) ? 'Beregu' : '';
      return { nama: String(j.Nama), isi: ['Juara ' + no[j.Peringkat], jn.JenisEvent, k.Nama, beregu, ku.Nama, k.JenisKelamin].filter(Boolean).join(' ') };
    });
  } else if (jenis === 'atlet') {
    // satu piagam per atlet walaupun ikut beberapa kelas
    const unik = new Map();
    JU.p.filter(x => !kid || x.KelasID === kid).forEach(x => unik.set(x.AtletID || x.NamaLengkap + '|' + x.TanggalLahir, x));
    daftar = [...unik.values()].sort((a, b) => String(a.NamaLengkap).localeCompare(b.NamaLengkap))
      .map(x => ({ nama: String(x.NamaLengkap), isi: 'Peserta', acara }));
  } else {
    const peran = $('pgp').value.trim();
    if (!peran) return toast('Isi peran terlebih dahulu', 1);
    daftar = $('pgn').value.split('\n').map(n => n.trim()).filter(Boolean).map(nama => ({ nama, isi: peran, acara }));
  }
  if (!daftar.length) return toast(jenis === 'panitia' ? 'Isi nama terlebih dahulu' : 'Belum ada data ' + (jenis === 'atlet' ? 'atlet' : 'juara'), 1);
  const f = $('pgb').files[0], mm = Math.min(170, Math.max(20, Number($('pgy').value) || 90));
  try {
    const latar = f ? { png: f.type === 'image/png', data: await f.arrayBuffer() } : null;
    if ($('pgq').checked) await pasangKodeQr(daftar);
    lihatPdf({ b64: await buatPiagam(daftar, mm, latar, $('pgj').checked ? (jenis === 'prestasi' ? 'PIAGAM PRESTASI' : 'PIAGAM PENGHARGAAN') : ''), name: 'piagam_' + jenis + '.pdf', mime: 'application/pdf' }, 'Piagam');
  } catch (e) { console.error(e); toast('Piagam gagal dibuat: ' + e.message, 1); }
}
async function reloadJuara() { JU.j = (await run('listJuara', { eventId: EV })) || []; JU.b = (await run('listBob', { eventId: EV })) || JU.b; renderMedali(); renderJuara(); renderBobJuara(); }
async function simpanJuara(kid, pr, i) {
  const s = $('js_' + kid + '_' + pr + '_' + i);
  if (!s || !s.value) return toast('Pilih atlet terlebih dahulu', 1);
  await run('setJuara', { kelasId: kid, peringkat: pr, pesertaId: s.value }, 'Juara disimpan', reloadJuara);
}
async function hapusJuara(id) { if (await tanya('Hapus juara ini?')) run('delJuara', { id: id }, 'Juara dihapus', reloadJuara); }
async function pdfJuara(jenis) {
  if (!JU.j.length) return toast('Belum ada data juara', 1);
  const r = await run('exportJuara', { eventId: EV, jenis: jenis, by: $('jb') ? $('jb').value : 'Kontingen' });
  if (!r) return;
  const b = atob(r.b64), arr = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) arr[i] = b.charCodeAt(i);
  const u = URL.createObjectURL(new Blob([arr], { type: r.mime })), l = document.createElement('a');
  l.href = u; l.download = r.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
}
function dlText(name, text) {
  const u = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' })), l = document.createElement('a');
  l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
}
const csvRow = r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',');
const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'event';
function csvMedali() {
  const by = $('jb') ? $('jb').value : 'Kontingen', m = hitungMedali(by);
  if (!m.length) return toast('Belum ada data medali', 1);
  const ev = byId(D.events || [], EV), ex = [tglEv(ev), ev.Lokasi || ''];
  dlText('perolehan_medali_' + slug(ev.Nama) + '.csv', [csvRow(['Peringkat', by, 'Emas', 'Perak', 'Perunggu', 'Total', 'Tanggal Pelaksanaan', 'Lokasi'])].concat(m.map(x => csvRow([x.rank, x.n, x.Emas, x.Perak, x.Perunggu, x.total].concat(ex)))).join('\r\n'));
}
function csvJuara() {
  if (!JU.j.length) return toast('Belum ada data juara', 1);
  const ord = { Emas: 1, Perak: 2, Perunggu: 3 }, rows = [], ev = byId(D.events || [], EV), ex = [tglEv(ev), ev.Lokasi || ''];
  kelasEv().forEach(k => JU.j.filter(j => j.KelasID === k.ID).sort((x, y) => ord[x.Peringkat] - ord[y.Peringkat]).forEach(j => rows.push(csvRow([klabel(k), j.Peringkat, j.Nama, j.Perguruan, j.Kontingen].concat(ex)))));
  const kd = (JU.b || {}).kandidat || [], bj = (JU.b || {}).juara || [];
  ((JU.b || {}).bob || []).forEach((b, i) => bj.filter(r => r.BobID === b.ID).sort((x, y) => ord[x.Peringkat] - ord[y.Peringkat]).forEach(r => { const x = kd.find(y => y.PesertaID === r.PesertaID); if (x) rows.push(csvRow([bobJudul(b, i + 1) + ' [BOB, tidak dihitung medali]', 'BOB ' + r.Peringkat, x.Nama, x.Perguruan, x.Kontingen].concat(ex))); }));
  dlText('daftar_juara_' + slug(byId(D.events || [], EV).Nama) + '.csv', [csvRow(['Kelas', 'Peringkat', 'Nama Atlet', 'Perguruan', 'Kontingen', 'Tanggal Pelaksanaan', 'Lokasi'])].concat(rows).join('\r\n'));
}

/* ---------- Import atlet dari Excel (user) ---------- */
const XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
let ATK = {}, IMP = [];
function loadXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = XLSX_URL;
    s.onload = () => window.XLSX ? res(window.XLSX) : rej(new Error('Pustaka Excel tidak tersedia'));
    s.onerror = () => rej(new Error('Pustaka Excel gagal dimuat. Periksa koneksi internet lalu coba lagi.'));
    document.head.appendChild(s);
  });
}
const p2 = n => String(n).padStart(2, '0');
/** Menormalkan tanggal dari Excel (angka seri / teks) ke yyyy-MM-dd; '' jika tidak valid. */
function tglISO(v) {
  if (v == null || v === '') return '';
  let y, m, d;
  if (v instanceof Date) { y = v.getFullYear(); m = v.getMonth() + 1; d = v.getDate(); }
  else if (typeof v === 'number') {
    if (v < 1 || v > 80000) return '';
    const t = new Date(Math.round((v - 25569) * 864e5)); y = t.getUTCFullYear(); m = t.getUTCMonth() + 1; d = t.getUTCDate();
  } else {
    const s = String(v).trim();
    let r = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s);
    if (r) { y = +r[1]; m = +r[2]; d = +r[3]; }
    else if ((r = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/.exec(s))) { d = +r[1]; m = +r[2]; y = +r[3]; }   // dd/mm/yyyy (format Indonesia)
    else return '';
  }
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d || y < 1900) return '';
  const iso = y + '-' + p2(m) + '-' + p2(d);
  return iso > new Date().toISOString().slice(0, 10) ? '' : iso;
}
/** aoa = baris-baris sheet (array of array). Mendeteksi baris judul; jika tidak ada, urutan kolom: Nama, Tempat Lahir, Tanggal Lahir, Perguruan. */
function parseAtlet(aoa, existing) {
  const norm = x => String(x == null ? '' : x).toLowerCase().replace(/[^a-z]/g, '');
  const hdr = (aoa[0] || []).map(norm), f = re => hdr.findIndex(h => re.test(h));
  let ix = { n: 0, t: 1, d: 2, j: 3, p: 4 }, start = 0;
  const iN = f(/^nama(lengkap|atlet)?$/), iT = f(/tempat/), iD = f(/tanggal|tgllahir/), iP = f(/perguruan|institusi|dojo|klub/), iJ = f(/kelamin|gender/);
  if (iT >= 0 && iD >= 0) { ix = { n: iN >= 0 ? iN : 0, t: iT, d: iD, j: iJ, p: iP >= 0 ? iP : 4 }; start = 1; }
  const seen = Object.assign({}, existing || {}), out = [];
  for (let i = start; i < aoa.length; i++) {
    const r = aoa[i] || [];
    if (!r.some(c => String(c == null ? '' : c).trim() !== '')) continue;
    const s = c => String(c == null ? '' : c).trim();
    const o = { baris: i + 1, namaLengkap: s(r[ix.n]), tempatLahir: s(r[ix.t]), tglAsal: s(r[ix.d]), perguruan: s(r[ix.p]), err: '' };
    o.tanggalLahir = tglISO(r[ix.d]);
    const jk = s(r[ix.j]).toLowerCase();
    o.jenisKelamin = /^(putra|l|laki)/.test(jk) ? 'Putra' : /^(putri|p|perempuan)/.test(jk) ? 'Putri' : '';
    if (!o.namaLengkap) o.err = 'Nama lengkap kosong';
    else if (!o.tempatLahir) o.err = 'Tempat lahir kosong';
    else if (!o.jenisKelamin) o.err = 'Jenis kelamin harus Putra atau Putri';
    else if (!o.perguruan) o.err = 'Perguruan/institusi kosong';
    else if (!o.tanggalLahir) o.err = 'Tanggal lahir kosong/tidak valid (gunakan dd/mm/yyyy)';
    else {
      const k = o.namaLengkap.toLowerCase() + '|' + o.tanggalLahir;
      if (seen[k]) o.err = 'Duplikat (nama dan tanggal lahir sama)'; else seen[k] = 1;
    }
    out.push(o);
  }
  return out;
}
function dlBlob(name, blob) {
  const u = URL.createObjectURL(blob), l = document.createElement('a');
  l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
}
/* Perguruan anggota FORKI (disusun dari sumber publik; sesuaikan dengan daftar resmi terbaru) */
const PERGURUAN = ['AMURA', 'ASKI', 'BKC', 'BLACK PANTHER', 'BUDOKAI', 'FUNAKOSHI', 'GABDIKA SHITORYU', 'GOJU RYU ASS', 'GOJUKAI', 'GOKASI', 'INKADO', 'INKAI', 'INKANAS', 'KALA HITAM', 'KEI SHIN KAN', 'KKI', 'KKNSI', 'KYOKUSHINKAI', 'LEMKARI', 'PORBIKAWA', 'PORDIBYA', 'SHINDOKA', 'SHI ROI TE', 'SHOKAIDO', 'SHOTOKAI', 'TAKO INDONESIA', 'WADOKAI'];
const PG_PANJANG = { AMURA: 'Karate-Do Indonesia', ASKI: 'Akademi Seni Beladiri Karate Indonesia', BKC: 'Bandung Karate Club', BUDOKAI: 'Budo Kyokai Karate Indonesia', 'GABDIKA SHITORYU': 'Gabungan Beladiri Karate-Do Shitoryu', 'GOJU RYU ASS': 'Gojuryu Karate-Do Association', GOJUKAI: 'Gojuryu Karate-Do Indonesia', GOKASI: 'Gojuryu Karate-Do Shinbukan Seluruh Indonesia', INKADO: 'Indonesia Karate-Do', INKAI: 'Institut Karate-Do Indonesia', INKANAS: 'Institut Karate-Do Nasional', KKI: 'Kushin Ryu Karate-Do Indonesia', KKNSI: 'Kesatuan Karate-Do Naga Sakti Indonesia', LEMKARI: 'Lembaga Karate-Do Indonesia', SHINDOKA: 'Shito-ryu Karate-Do Indonesia', SHOKAIDO: 'Shotokan Kandaga Indonesia', WADOKAI: 'Wadoryu Karate-Do Indonesia' };
function pgSelect(cur) {
  return `<input id="ap" value="${esc(cur || '')}" autocomplete="off" placeholder="Ketik minimal 3 huruf" oninput="pgCari(this.value)" onblur="setTimeout(()=>{const b=$('pgl');if(b)b.innerHTML=''},200)"><div id="pgl" style="max-height:220px;overflow:auto;margin:-6px 0 10px"></div>`;
}
function pgCari(q) {
  q = q.trim().toLowerCase();
  const hasil = q.length < 3 ? [] : PERGURUAN.filter(x => (x + ' ' + (PG_PANJANG[x] || '')).toLowerCase().includes(q));
  $('pgl').innerHTML = q.length < 3 ? '' : hasil.map(x => `<div style="padding:8px;border:1px solid var(--bd2);cursor:pointer;background:var(--card)" onmousedown="event.preventDefault();$('ap').value='${x}';$('pgl').innerHTML=''"><b>${x}</b>${PG_PANJANG[x] ? ' <small>' + PG_PANJANG[x] + '</small>' : ''}</div>`).join('') || '<small><i>Tidak ada di daftar. Nama yang diketik tetap bisa disimpan.</i></small>';
}
async function tplAtlet() {
  const head = ['Nama Lengkap', 'Tempat Lahir', 'Tanggal Lahir (dd/mm/yyyy)', 'Jenis Kelamin', 'Perguruan/Institusi'];
  try {
    const E = await loadExcelJS(), wb = new E.Workbook(), ws = wb.addWorksheet('Atlet', { views: [{ state: 'frozen', ySplit: 1 }] });
    head.forEach((h, i) => {
      const col = ws.getColumn(i + 1), c = ws.getCell(1, i + 1); col.width = [32, 22, 28, 18, 32][i]; if (i === 2) col.numFmt = '@';
      c.value = h; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB71C1C' } };
    });
    for (let r = 2; r <= 1001; r++) ws.getCell(r, 4).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Putra,Putri"'], showErrorMessage: true, error: 'Pilih Putra atau Putri.' };
    const dl = wb.addWorksheet('Daftar', { state: 'hidden' }); PERGURUAN.forEach((x, i) => { dl.getCell(i + 1, 1).value = x; });
    for (let r = 2; r <= 1001; r++) ws.getCell(r, 5).dataValidation = { type: 'list', allowBlank: true, formulae: ['Daftar!$A$1:$A$' + PERGURUAN.length], showErrorMessage: false };
    dlBlob('template_atlet.xlsx', new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) {
    toast(e.message + ' Template diunduh dalam format CSV (bisa dibuka di Excel).', 1);
    dlText('template_atlet.csv', csvRow(head));
  }
}
async function bacaImport(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  const box = $('impv'); box.innerHTML = '<p><i>Membaca file…</i></p>';
  try {
    const X = await loadXlsx(), wb = X.read(await f.arrayBuffer(), { type: 'array' });
    const nm = wb.SheetNames.indexOf('Atlet') >= 0 ? 'Atlet' : wb.SheetNames[0];
    const aoa = X.utils.sheet_to_json(wb.Sheets[nm], { header: 1, raw: true, defval: '' });
    IMP = parseAtlet(aoa, ATK);
  } catch (e) { box.innerHTML = ''; return toast('File tidak dapat dibaca: ' + e.message, 1); }
  if (!IMP.length) { box.innerHTML = ''; return toast('Tidak ada data atlet pada file. Pastikan data diisi mulai baris ke-2.', 1); }
  if (IMP.length > 1000) { IMP = []; box.innerHTML = ''; return toast('Maksimal 1000 baris per file', 1); }
  const ok = IMP.filter(r => !r.err).length, bad = IMP.length - ok;
  box.innerHTML = `<p><b>${IMP.length}</b> baris terbaca · <b style="color:#66bb6a">${ok}</b> siap diimpor · <b style="color:#ef5350">${bad}</b> dilewati</p>
  <div class="tw" style="max-height:340px;overflow:auto"><table><tr><th>Baris</th><th>Nama Lengkap</th><th>Tempat Lahir</th><th>Tanggal Lahir</th><th>Jenis Kelamin</th><th>Perguruan</th><th>Status</th></tr>
  ${IMP.map(r => `<tr${r.err ? ' style="color:#ef9a9a"' : ''}><td>${r.baris}</td><td>${esc(r.namaLengkap)}</td><td>${esc(r.tempatLahir)}</td><td>${esc(dmy(r.tanggalLahir) || r.tglAsal)}</td><td>${esc(r.jenisKelamin)}</td><td>${esc(r.perguruan)}</td><td>${r.err ? esc(r.err) : '✔ Siap'}</td></tr>`).join('')}</table></div>
  <p style="margin-top:10px">${ok ? `<button id="impgo" onclick="jalankanImport()">Import ${ok} Atlet</button> ` : ''}<button class="s" onclick="batalImport()">Batal</button></p>`;
}
function batalImport() { IMP = []; $('impv').innerHTML = ''; const i = $('impf'); if (i) i.value = ''; }
async function jalankanImport() {
  const rows = IMP.filter(r => !r.err).map(r => ({ baris: r.baris, namaLengkap: r.namaLengkap, tempatLahir: r.tempatLahir, tanggalLahir: r.tanggalLahir, jenisKelamin: r.jenisKelamin, perguruan: r.perguruan }));
  if (!rows.length) return;
  const b = $('impgo'); if (b) { b.disabled = true; b.textContent = 'Mengimpor…'; }
  let ok = 0, lewat = 0;
  for (let i = 0; i < rows.length; i += 200) {
    const r = await run('addAtletBulk', { rows: rows.slice(i, i + 200) });
    if (!r) { if (b) { b.disabled = false; b.textContent = 'Coba lagi'; } toast(ok ? ok + ' atlet sudah masuk sebelum terjadi kendala. Periksa daftar atlet.' : 'Import gagal', 1); if (ok) go('atlet'); return; }
    ok += r.berhasil; lewat += (r.dilewati || []).length;
  }
  toast(ok + ' atlet berhasil diimpor' + (lewat ? ', ' + lewat + ' dilewati' : ''));
  IMP = []; go('atlet');
}

/* ---------- Import kelas pertandingan dari Excel (admin) ---------- */
let KIMP = [];
const KJK = s => { const t = String(s == null ? '' : s).trim().toLowerCase(); return /^(putra|pa|l|laki[- ]?laki|pria|male)$/.test(t) ? 'Putra' : /^(putri|pi|p|perempuan|wanita|female)$/.test(t) ? 'Putri' : ''; };
/** aoa = baris sheet. Mendeteksi baris judul; jika tidak ada, urutan kolom: Jenis Kelamin, Jenis Event, Jenis Pertandingan, Kelompok Umur, Nama Kelas. */
function parseKelas(aoa) {
  const norm = x => String(x == null ? '' : x).toLowerCase().replace(/[^a-z]/g, '');
  const hdr = (aoa[0] || []).map(norm), f = re => hdr.findIndex(h => re.test(h));
  let ix = { g: 0, e: 1, p: 2, u: 3, n: 4 }, start = 0;
  const iG = f(/^(jeniskelamin|gender|jk)$/), iE = f(/^jenisevent$/), iP = f(/^jenispertandingan$/), iU = f(/umur/), iN = f(/^namakelas/);
  if (iG >= 0 && iE >= 0 && iP >= 0 && iU >= 0 && iN >= 0) { ix = { g: iG, e: iE, p: iP, u: iU, n: iN }; start = 1; }
  const low = s => String(s == null ? '' : s).trim().toLowerCase();
  const js = (D.jenis || []).filter(j => j.EventID === EV), kt = (D.kategori || []).filter(k => k.EventID === EV), seen = {};
  (D.kelas || []).filter(k => k.EventID === EV).forEach(k => seen[[k.JenisKelamin, k.JenisID, k.KategoriID, low(k.Nama)].join('|')] = 1);
  const out = [], s = c => String(c == null ? '' : c).trim();
  for (let i = start; i < aoa.length; i++) {
    const r = aoa[i] || [];
    if (!r.some(c => s(c) !== '')) continue;
    const o = { baris: i + 1, jenisKelamin: KJK(r[ix.g]), jkAsal: s(r[ix.g]), jenisEvent: s(r[ix.e]), jenisPertandingan: s(r[ix.p]), kelompokUmur: s(r[ix.u]), nama: s(r[ix.n]), biaya: '', err: '' };
    const j = js.find(x => low(x.JenisEvent) === low(o.jenisEvent) && low(x.Nama) === low(o.jenisPertandingan)), k = kt.find(x => low(x.Nama) === low(o.kelompokUmur));
    if (!o.jenisKelamin) o.err = 'Jenis kelamin harus Putra atau Putri';
    else if (!j) o.err = 'Jenis event & pertandingan belum ada di event ini (tambahkan di bagian 1)';
    else if (!k) o.err = 'Kelompok umur belum ada di event ini (tambahkan di bagian 2)';
    else if (!o.nama) o.err = 'Nama kelas kosong';
    else {
      o.jenisEvent = j.JenisEvent; o.jenisPertandingan = j.Nama; o.kelompokUmur = k.Nama; o.biaya = j.Biaya;
      const key = [o.jenisKelamin, j.ID, k.ID, low(o.nama)].join('|');
      if (seen[key]) o.err = 'Kelas sudah ada / duplikat di file'; else seen[key] = 1;
    }
    out.push(o);
  }
  return out;
}
const EXCELJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
function loadExcelJS() {
  if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  return new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = EXCELJS_URL;
    s.onload = () => window.ExcelJS ? res(window.ExcelJS) : rej(new Error('Pustaka Excel tidak tersedia'));
    s.onerror = () => rej(new Error('Pustaka Excel gagal dimuat'));
    document.head.appendChild(s);
  });
}
/** Template Excel dengan dropdown (data validation) pada kolom Jenis Kelamin, Jenis Event, Jenis Pertandingan & Kelompok Umur. */
async function tplKelas() {
  const js = (D.jenis || []).filter(j => j.EventID === EV), kt = (D.kategori || []).filter(k => k.EventID === EV);
  const uniq = arr => arr.filter((x, i) => x && arr.indexOf(x) === i);
  const lists = [['Putra', 'Putri'], uniq(js.map(j => j.JenisEvent)), uniq(js.map(j => j.Nama)), uniq(kt.map(k => k.Nama))];
  const head = ['Jenis Kelamin', 'Jenis Event', 'Jenis Pertandingan', 'Kelompok Umur', 'Nama Kelas Pertandingan'], wid = [16, 16, 22, 24, 34];
  try {
    const E = await loadExcelJS(), wb = new E.Workbook();
    const ws = wb.addWorksheet('Kelas', { views: [{ state: 'frozen', ySplit: 1 }] });
    head.forEach((h, i) => {
      ws.getColumn(i + 1).width = wid[i];
      const c = ws.getCell(1, i + 1); c.value = h;
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB71C1C' } };
    });
    // daftar pilihan disimpan di sheet tersembunyi "Daftar" (sumber dropdown)
    const dl = wb.addWorksheet('Daftar', { state: 'hidden' });
    lists.forEach((arr, ci) => { dl.getCell(1, ci + 1).value = head[ci]; arr.forEach((x, ri) => { dl.getCell(ri + 2, ci + 1).value = x; }); });
    const L = ['A', 'B', 'C', 'D'];
    for (let r = 2; r <= 1001; r++) lists.forEach((arr, ci) => {
      if (!arr.length) return;
      ws.getCell(r, ci + 1).dataValidation = { type: 'list', allowBlank: true, formulae: ['Daftar!$' + L[ci] + '$2:$' + L[ci] + '$' + (arr.length + 1)],
        showErrorMessage: true, errorStyle: 'stop', errorTitle: 'Nilai tidak valid', error: 'Pilih salah satu nilai dari daftar pilihan.' };
    });
    const info = wb.addWorksheet('Petunjuk'); info.getColumn(1).width = 120;
    ['PETUNJUK PENGISIAN TEMPLATE KELAS PERTANDINGAN', '',
      '1. Isi data pada sheet "Kelas", satu kelas per baris, mulai baris ke-2 (di bawah judul kolom). Jangan mengubah judul kolom.',
      '2. Kolom Jenis Kelamin, Jenis Event, Jenis Pertandingan dan Kelompok Umur berupa daftar pilihan (dropdown): klik selnya lalu pilih nilainya.',
      '3. Pilihan mengikuti data event ini. Jika pilihan belum ada, tambahkan dulu di bagian 1 (Jenis) atau bagian 2 (Kelompok Umur), lalu unduh template lagi.',
      '4. Kolom Nama Kelas Pertandingan diisi bebas, contoh: Kata, Kumite -50Kg.',
      '5. Biaya tidak perlu diisi: otomatis mengikuti biaya jenis pertandingan.',
      '6. Kelas yang sama persis (jenis kelamin, jenis, kelompok umur, nama) dengan yang sudah ada akan dilewati.',
      '7. Simpan sebagai .xlsx lalu unggah di Kelola Event > Kelas Pertandingan > Import Kelas dari Excel.', '',
      'Contoh isi baris:  Putra | Open | Perorangan | Usia Dini | Kumite -50Kg'].forEach((t, i) => { info.getCell(i + 1, 1).value = t; });
    info.getCell(1, 1).font = { bold: true };
    const buf = await wb.xlsx.writeBuffer();
    dlBlob('template_kelas_pertandingan.xlsx', new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) {
    toast('Dropdown tidak tersedia (' + e.message + '). Template diunduh tanpa dropdown.', 1);
    tplKelasBasic();
  }
}
async function tplKelasBasic() {
  const head = ['Jenis Kelamin', 'Jenis Event', 'Jenis Pertandingan', 'Kelompok Umur', 'Nama Kelas Pertandingan'];
  const js = (D.jenis || []).filter(j => j.EventID === EV), kt = (D.kategori || []).filter(k => k.EventID === EV);
  try {
    const X = await loadXlsx(), wb = X.utils.book_new();
    const ws = X.utils.aoa_to_sheet([head]); ws['!cols'] = [{ wch: 16 }, { wch: 16 }, { wch: 22 }, { wch: 24 }, { wch: 32 }];
    X.utils.book_append_sheet(wb, ws, 'Kelas');
    const ref = [['DAFTAR NILAI YANG VALID UNTUK EVENT INI'], [''], ['Jenis Kelamin', 'Jenis Event', 'Jenis Pertandingan', 'Biaya (Rp) - otomatis', 'Kelompok Umur']];
    const n = Math.max(js.length, kt.length, 2);
    for (let i = 0; i < n; i++) ref.push([['Putra', 'Putri'][i] || '', (js[i] || {}).JenisEvent || '', (js[i] || {}).Nama || '', js[i] ? Number(js[i].Biaya) || 0 : '', (kt[i] || {}).Nama || '']);
    const wr = X.utils.aoa_to_sheet(ref); wr['!cols'] = [{ wch: 16 }, { wch: 16 }, { wch: 22 }, { wch: 22 }, { wch: 26 }];
    X.utils.book_append_sheet(wb, wr, 'Referensi');
    const info = X.utils.aoa_to_sheet([['PETUNJUK PENGISIAN TEMPLATE KELAS PERTANDINGAN'], [''],
      ['1. Isi data pada sheet "Kelas", satu kelas per baris, mulai baris ke-2 (di bawah judul kolom). Jangan mengubah judul kolom.'],
      ['2. Semua kolom wajib diisi.'],
      ['3. Jenis Kelamin: Putra atau Putri.'],
      ['4. Jenis Event dan Jenis Pertandingan harus sudah ada di event ini (bagian "1. Jenis Event, Pertandingan & Biaya Pendaftaran"). Lihat sheet "Referensi".'],
      ['5. Kelompok Umur harus sudah ada di event ini (bagian "2. Kategori Kelompok Umur"). Lihat sheet "Referensi".'],
      ['6. Biaya tidak perlu diisi: otomatis mengikuti biaya jenis pertandingan.'],
      ['7. Kelas yang sama persis (jenis kelamin, jenis, kelompok umur, nama) dengan yang sudah ada akan dilewati.'],
      ['8. Simpan sebagai .xlsx lalu unggah di Kelola Event > Kelas Pertandingan > Import Kelas dari Excel.'], [''],
      ['Contoh isi baris:  Putra | Open | Perorangan | Usia Dini | Kumite -50Kg']]);
    info['!cols'] = [{ wch: 120 }];
    X.utils.book_append_sheet(wb, info, 'Petunjuk');
    dlBlob('template_kelas_pertandingan.xlsx', new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) {
    toast(e.message + ' Template diunduh dalam format CSV (bisa dibuka di Excel).', 1);
    dlText('template_kelas_pertandingan.csv', csvRow(head));
  }
}
async function bacaImportKelas(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  const box = $('kimpv'); box.innerHTML = '<p><i>Membaca file…</i></p>';
  try {
    const X = await loadXlsx(), wb = X.read(await f.arrayBuffer(), { type: 'array' });
    const nm = wb.SheetNames.indexOf('Kelas') >= 0 ? 'Kelas' : wb.SheetNames[0];
    const aoa = X.utils.sheet_to_json(wb.Sheets[nm], { header: 1, raw: true, defval: '' });
    KIMP = parseKelas(aoa);
  } catch (e) { box.innerHTML = ''; return toast('File tidak dapat dibaca: ' + e.message, 1); }
  if (!KIMP.length) { box.innerHTML = ''; return toast('Tidak ada data kelas pada file. Pastikan data diisi mulai baris ke-2.', 1); }
  if (KIMP.length > 1000) { KIMP = []; box.innerHTML = ''; return toast('Maksimal 1000 baris per file', 1); }
  const ok = KIMP.filter(r => !r.err).length, bad = KIMP.length - ok;
  box.innerHTML = `<p><b>${KIMP.length}</b> baris terbaca · <b style="color:#66bb6a">${ok}</b> siap diimpor · <b style="color:#ef5350">${bad}</b> dilewati</p>
  <div class="tw" style="max-height:340px;overflow:auto"><table><tr><th>Baris</th><th>Jenis Kelamin</th><th>Jenis Event</th><th>Jenis Pertandingan</th><th>Kelompok Umur</th><th>Nama Kelas</th><th>Biaya (Rp)</th><th>Status</th></tr>
  ${KIMP.map(r => `<tr${r.err ? ' style="color:#ef9a9a"' : ''}><td>${r.baris}</td><td>${esc(r.jenisKelamin || r.jkAsal)}</td><td>${esc(r.jenisEvent)}</td><td>${esc(r.jenisPertandingan)}</td><td>${esc(r.kelompokUmur)}</td><td>${esc(r.nama)}</td><td>${r.biaya === '' ? '-' : fmtN(r.biaya)}</td><td>${r.err ? esc(r.err) : '✔ Siap'}</td></tr>`).join('')}</table></div>
  <p style="margin-top:10px">${ok ? `<button id="kimpgo" onclick="jalankanImportKelas()">Import ${ok} Kelas</button> ` : ''}<button class="s" onclick="batalImportKelas()">Batal</button></p>`;
}
function batalImportKelas() { KIMP = []; const b = $('kimpv'); if (b) b.innerHTML = ''; const i = $('kimpf'); if (i) i.value = ''; }
async function jalankanImportKelas() {
  const rows = KIMP.filter(r => !r.err).map(r => ({ baris: r.baris, jenisKelamin: r.jenisKelamin, jenisEvent: r.jenisEvent, jenisPertandingan: r.jenisPertandingan, kelompokUmur: r.kelompokUmur, nama: r.nama }));
  if (!rows.length) return;
  const b = $('kimpgo'); if (b) { b.disabled = true; b.textContent = 'Mengimpor…'; }
  let ok = 0, lewat = 0;
  for (let i = 0; i < rows.length; i += 200) {
    const r = await run('addKelasBulk', { eventId: EV, rows: rows.slice(i, i + 200) });
    if (!r) { if (b) { b.disabled = false; b.textContent = 'Coba lagi'; } toast(ok ? ok + ' kelas sudah masuk sebelum terjadi kendala. Periksa daftar kelas.' : 'Import gagal', 1); if (ok) { await loadPub(); go(tab); } return; }
    ok += r.berhasil; lewat += (r.dilewati || []).length;
  }
  toast(ok + ' kelas berhasil diimpor' + (lewat ? ', ' + lewat + ' dilewati' : ''));
  KIMP = []; await loadPub(); go(tab);
}

/* ---------- Views ---------- */
const V = {
  async admin_akun() {
    const m = await run('me') || {};
    const kolom = (h, w) => h.replace('<div class="card">', `<div class="card" style="${w};margin:0">`);
    $('c').innerHTML = `<div class="card"><h3>Akun Saya</h3><p>${esc(m.Nama)} · ${m.Role === 'Admin' ? 'Superadmin' : 'Admin'}</p></div>
    <div id="edwrap" style="display:flex;gap:16px;align-items:stretch;flex-wrap:wrap">${kolom(pinCard(!!m.PinSet), 'flex:1 1 520px;min-width:0')}${kolom(emailCard(m.Email || ''), 'flex:0 1 440px;min-width:280px')}</div>
    <div class="card" style="max-width:520px;margin-top:16px"><h3>Ganti Password</h3><label>Password Saat Ini</label><input id="cp0" type="password" autocomplete="current-password">
    <label>Password Baru (min. 8: huruf, angka, simbol)</label><input id="cp1" type="password" autocomplete="new-password"><label>Ulangi Password Baru</label><input id="cp2" type="password" autocomplete="new-password">
    <button onclick="gantiPassword()">Ganti Password</button></div>`;
    fitEdit();
  },
  admin_overview: tampilOverview,
  user_overview: tampilOverview,
  admin_event() {
    const ev = D.events || [];
    $('c').innerHTML = `<div id="edwrap" style="display:flex;gap:16px;align-items:stretch;flex-wrap:wrap">
    <div class="card" style="flex:1 1 560px;min-width:0;margin:0"><h3>Daftar Event</h3>${ev.length ? ev.map(e => `<div style="border:1px solid var(--bd);border-radius:8px;padding:12px;margin-bottom:10px">
      <h4 style="margin:0 0 4px">${esc(e.Nama)} ${e.Selesai ? '<span class="chip">Selesai - akses pengguna ditutup</span>' : ''}</h4>
      ${PEMILIK[e.ID] ? `<p style="margin:0 0 4px">👤 Dibuat oleh admin: ${esc(PEMILIK[e.ID])}</p>` : ''}<p style="margin:0 0 4px">📅 ${esc(tglEv(e))}</p>${lokHtml(e)}<p style="margin:0 0 4px">📝 Batas akhir pendaftaran peserta: ${batasDaftar(e) ? esc(tutupTxt(e)) + (e.Tutup ? ' <span class="chip">Pendaftaran ditutup</span>' : '') : '<i>belum diatur</i>'}</p><p style="margin:0 0 8px">${esc(e.Informasi)}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
      ${e.HasilBuka ? `<button class="s g" onclick="openHasil('${e.ID}')">📊 Hasil Event</button>` : '<button class="s" disabled style="opacity:.55;cursor:not-allowed" title="Tersedia mulai hari H">📊 Hasil Event</button>'}
      <button class="s g" onclick="openOv('${e.ID}')">📈 Overview</button>
      <button class="s g" onclick="openP('${e.ID}')">Daftar Peserta</button>
      <button class="s g" onclick="openPK('${e.ID}')">Daftar Nama Peserta per Kelas</button>
      <button class="s g" onclick="openAk('${e.ID}')">Hak Akses</button>
      <button class="s g" onclick="openEventA('${e.ID}')">Kelola</button>
      <button class="s g" onclick="openInfo('${e.ID}')">📢 Buat Info</button>
      <button class="s g" onclick="openBagan('${e.ID}')">🗂 Bagan</button>
      <button class="s g" onclick="openJuara('${e.ID}')">🏅 Juara &amp; Medali</button>
      <button class="s g" onclick="openBob('${e.ID}')">🏆 BOB</button>
      <button class="s" onclick="openEdit('${e.ID}')">Edit Event</button>
      <button class="s" onclick="tanya('Hapus event beserta jenis, kelompok umur, kelas & peserta?').then(y=>y&&delEv('${e.ID}'))">Hapus Event</button></div></div>`).join('') : '<p><i>Belum ada event.</i></p>'}</div>
    <div class="card" style="flex:0 1 380px;min-width:280px;margin:0"><h3>Tambah Event</h3><label>Nama Event</label><input id="en">
    <label>Nama Ketua Panitia</label><input id="eket" placeholder="nama lengkap beserta gelar">
    <div class="grid"><div><label>Kontak Person: WA Panitia (opsional)</label><input id="ewa" type="tel" inputmode="tel" autocomplete="off" placeholder="mis. 081234567890"></div>
    <div><label>Kontak Person: WA Admin (opsional)</label><input id="ewad" type="tel" inputmode="tel" autocomplete="off" placeholder="mis. 081234567890"></div></div>
    <label>Informasi Kejuaraan</label><textarea id="ei" rows="3"></textarea>
    <label>Lokasi Kegiatan</label><input id="eloc" placeholder="mis. GOR Gianyar">
    <div class="grid"><div><label>Tanggal Pelaksanaan (Mulai)</label>${tglInp('et1')}</div>
    <div><label>Tanggal Selesai (kosongkan jika 1 hari)</label>${tglInp('et2')}</div>
    <div><label>Batas Akhir Pendaftaran Peserta (opsional; otomatis ditutup mulai H-1)</label>${tglInp('et3')}</div></div>
    <label>Biaya Kontingen (Rp) - opsional, kosongkan jika tanpa biaya</label><input id="ebk" class="uang" type="text" inputmode="numeric" autocomplete="off" placeholder="mis. 500.000">
    <div class="grid"><div><label>Nama Bank</label><input id="ebank" placeholder="mis. BPD Bali"></div>
    <div><label>No. Rekening</label><input id="erek" inputmode="numeric" autocomplete="off" placeholder="mis. 0123456789"></div>
    <div><label>Nama Rekening</label><input id="erekn" placeholder="atas nama"></div></div>
    <button onclick="act('addEvent',{nama:v('en'),ketuaPanitia:v('eket'),wa:v('ewa'),waAdmin:v('ewad'),informasi:v('ei'),lokasi:v('eloc'),tanggalMulai:v('et1'),tanggalSelesai:v('et2'),tanggalTutup:v('et3'),biayaKontingen:v('ebk'),namaBank:v('ebank'),noRek:v('erek'),namaRekening:v('erekn')},'Event ditambahkan')">Simpan</button></div>
    </div>`;
    fitEdit();
  },
  admin_edit() {
    const e = byId(D.events || [], EV);
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p>
    <div id="edwrap" style="display:flex;gap:16px;align-items:stretch;flex-wrap:wrap">
    <div class="card" style="flex:1 1 520px;min-width:0;margin:0"><h3>Edit Event</h3><label>Nama Event</label><input id="en" value="${esc(e.Nama)}">
    <label>Nama Ketua Panitia</label><input id="eket" value="${esc(e.KetuaPanitia)}" placeholder="nama lengkap beserta gelar">
    <div class="grid"><div><label>Kontak Person: WA Panitia (opsional)</label><input id="ewa" type="tel" inputmode="tel" autocomplete="off" placeholder="mis. 081234567890" value="${esc(e.WA || '')}"></div>
    <div><label>Kontak Person: WA Admin (opsional)</label><input id="ewad" type="tel" inputmode="tel" autocomplete="off" placeholder="mis. 081234567890" value="${esc(e.WAAdmin || '')}"></div></div>
    <label>Informasi Kejuaraan</label><textarea id="ei" rows="3">${esc(e.Informasi)}</textarea>
    <label>Lokasi Kegiatan</label><input id="eloc" value="${esc(e.Lokasi)}" placeholder="mis. GOR Gianyar">
    <div class="grid"><div><label>Tanggal Pelaksanaan (Mulai)</label>${tglInp('et1', e.TanggalMulai)}</div>
    <div><label>Tanggal Selesai (kosongkan jika 1 hari)</label>${tglInp('et2', e.TanggalSelesai)}</div>
    <div><label>Batas Akhir Pendaftaran Peserta (opsional; otomatis ditutup mulai H-1)</label>${tglInp('et3', e.TanggalTutup)}</div></div>
    <label>Biaya Kontingen (Rp) - opsional, kosongkan jika tanpa biaya</label><input id="ebk" class="uang" type="text" inputmode="numeric" autocomplete="off" value="${fmtN(e.BiayaKontingen)}" placeholder="mis. 500.000">
    <div class="grid"><div><label>Nama Bank</label><input id="ebank" value="${esc(e.NamaBank)}" placeholder="mis. BPD Bali"></div>
    <div><label>No. Rekening</label><input id="erek" value="${esc(e.NoRek)}" inputmode="numeric" autocomplete="off" placeholder="mis. 0123456789"></div>
    <div><label>Nama Rekening</label><input id="erekn" value="${esc(e.NamaRekening)}" placeholder="atas nama"></div></div>
    <p><small><i>Nama ketua tampil di bagian tanda tangan halaman terakhir PDF (kosongkan jika ingin ditulis tangan). Setelah tanggal selesai lewat, pengguna tidak dapat mengakses event ini; admin tetap bisa, dan memperpanjang tanggal membuka kembali akses pengguna. Setelah batas akhir pendaftaran lewat, pengguna tidak dapat menambah peserta kecuali admin membuka kembali di menu Hak Akses; mengubah batas akhir mereset pembukaan khusus tersebut.</i></small></p>
    <button onclick="saveEdit()">Simpan</button> <button class="s" onclick="go('event')">Batal</button></div>

    <div class="card" style="flex:0 1 340px;min-width:260px;margin:0"><h3>🖼️ Logo Kop PDF</h3>
    <p><i>Logo tampil di kiri dan kanan kop PDF (admin dan pengguna) untuk event ini. Gambar otomatis diperkecil.</i></p>
    <div style="margin-bottom:14px"><b>Logo Kiri</b><div id="lg-kiri" style="min-height:76px;margin:6px 0"></div><input type="file" accept="image/*" onchange="pickLogo('kiri',this)"></div>
    <div><b>Logo Kanan</b><div id="lg-kanan" style="min-height:76px;margin:6px 0"></div><input type="file" accept="image/*" onchange="pickLogo('kanan',this)"></div>
    <hr><h3>📰 Poster Event</h3><p><i>Tampil di halaman depan (slider dan daftar event).</i></p>
    <div id="pst" style="min-height:40px;margin:6px 0"></div><input type="file" accept="image/*" onchange="pickPoster(this)">
    <hr><h3>📕 Sampul PDF Hasil Event</h3><p><i>Halaman depan PDF, sebaiknya gambar tegak ukuran A4 (2480 × 3508 px). Halaman judul otomatis dibuat setelah sampul; tanpa sampul, halaman judul menjadi halaman depan.</i></p>
    <div id="smp" style="min-height:40px;margin:6px 0"></div><input type="file" accept="image/*" onchange="pickSampul(this)">
    <hr><h3>📄 Proposal Kegiatan</h3><p><i>File PDF (maks. 6 MB). Bisa dibaca publik dari halaman detail event.</i></p>
    <div id="prp" style="margin:6px 0"></div><input type="file" accept="application/pdf,.pdf" onchange="pickProposal(this)"></div>
    </div>`;
    fitEdit(); loadLogos(); loadPoster(); loadSampul(); loadProposal();
  },
  async admin_akses() {
    const e = byId(D.events || [], EV);
    const u = await run('listAkses', { eventId: EV }) || [];
    const bdg = a => ({ Disetujui: '✅ Disetujui', Menunggu: '⏳ Menunggu', Ditolak: '⛔ Ditolak' }[a] || '—');
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p>
    <div class="card"><h3>Hak Akses · ${esc(e.Nama)}</h3>
    <p><i>Pengguna hanya bisa membuka event dan mendaftarkan peserta setelah aksesnya disetujui di sini.</i></p>
    ${Number(e.BiayaKontingen) > 0 ? `<p><i>💳 Biaya kontingen: <b>${rp(e.BiayaKontingen)}</b>. Periksa bukti transfer sebelum menekan <b>Beri Akses</b>.</i></p>` : ''}
    <p><i>📝 Batas akhir pendaftaran peserta: ${batasDaftar(e) ? esc(tutupTxt(e)) + (e.Tutup ? ' (sudah lewat)' : '') : 'belum diatur'}.${e.Tutup ? ' Setelah batas, user hanya bisa menambah peserta jika Anda menekan <b>Buka Pendaftaran</b> atau memberi akses ulang.' : ''}</i></p>
    ${tbl([['Nama', 'Nama'], ['Email', 'Email'], ['Kontingen', 'Kontingen'], ['Status Akses', '', r => bdg(r.Akses)], ['Bukti Transfer', '', r => r.Bukti ? `<button class="s" onclick="lihatBukti('${r.ID}')">🧾 Lihat</button>` : (Number(e.BiayaKontingen) > 0 ? '<small>belum ada</small>' : '—')], ['Pendaftaran Peserta', '', r => !e.Tutup ? (batasDaftar(e) ? 'Masih dibuka' : '—') : r.Akses !== 'Disetujui' ? '—' : r.BukaLagi === 'Ya' ? '🔓 Dibuka admin' : '🔒 Ditutup']], u,
      r => (r.Akses === 'Disetujui' ? (e.Tutup ? (r.BukaLagi === 'Ya' ? `<button class="s" onclick="setBuka('${r.ID}',false)">Tutup Lagi</button> ` : `<button class="s g" onclick="setBuka('${r.ID}',true)">Buka Pendaftaran</button> `) : '') + `<button class="s" onclick="setAk('${r.ID}','Ditolak')">Cabut Akses</button>`
        : `<button class="s g" onclick="setAk('${r.ID}','Disetujui')">Beri Akses</button>` + (r.Akses === 'Menunggu' ? ` <button class="s" onclick="setAk('${r.ID}','Ditolak')">Tolak</button>` : '')))}</div>${rekapBayar(u, e)}`;
  },
  admin_detail() {
    const e = byId(D.events || [], EV), kat = (D.kategori || []).filter(k => k.EventID === EV);
    const id = ED.split(':')[0] === 'k' ? ED.split(':')[1] : '', d = id && id !== 'new' ? byId(kat, id) : {};
    const lain = (D.events || []).filter(x => x.ID !== EV && (D.kategori || []).some(k => k.EventID === x.ID));
    const radio = (val, txt) => `<label style="margin-right:16px;white-space:nowrap"><input type="radio" name="kt" value="${val}" style="width:auto;margin:0 4px 0 0" onchange="kuPreview()"${d.TipeKompetisi === val ? ' checked' : ''}>${txt}</label>`;
    const form = !id ? '' : `<div id="edc" style="border:2px solid var(--a);border-radius:10px;padding:12px;margin:12px 0;max-width:560px">
      <h4 style="margin-top:0">${d.ID ? 'Edit' : 'Baru'}: Kategori Umur</h4>
      <label>Kategori Umur *</label><input id="kn" value="${esc(d.Nama || '')}" oninput="kuPreview()" placeholder="mis. Pemula">
      <label>Tipe Kompetisi *</label><div style="margin:4px 0 10px">${radio('Open', 'Open')}${radio('Debutan', 'Debutan (medali tidak resmi)')}</div>
      <div class="grid"><div><label>Umur Dari (tahun)</label><input id="ku1" type="number" min="1" max="99" value="${esc(d.UsiaDari || '')}" oninput="kuPreview()"></div>
      <div><label>Umur Sampai (tahun)</label><input id="ku2" type="number" min="1" max="99" value="${esc(d.UsiaSampai || '')}" oninput="kuPreview()"></div></div>
      <label><input id="kc" type="checkbox" style="width:auto;margin:0 6px 0 0" onchange="kuPreview()"${d.CutOff ? ' checked' : ''}>Tanggal batas umur (cut off)</label>
      <input id="kcd" type="date" value="${esc(d.CutOff || e.TanggalMulai || '')}" onchange="kuPreview()">
      <label>Pratinjau</label><div id="kpv" class="alert" style="margin:4px 0 10px"></div>
      <button onclick="kuSimpan('${d.ID || ''}')">Simpan</button> <button class="s" onclick="editRow('')">Tutup</button></div>`;
    const rows = kat.map((k, i) => `<tr class="kur"><td>${i + 1}</td>
      <td style="white-space:nowrap"><button class="s" title="Hapus" onclick="tanya('Hapus kategori umur beserta kelas & pesertanya?').then(y=>y&&act('delKategori',{id:'${k.ID}'},'Dihapus'))">✕</button> <button class="s g" title="Edit" onclick="editRow('k:${k.ID}')">✎</button></td>
      <td>${esc(k.Nama)}</td><td>${k.UsiaDari ? esc(k.UsiaDari + '-' + k.UsiaSampai) : '-'}</td><td>${esc(k.TipeKompetisi || '-')}</td><td>${k.CutOff ? esc(dmy(k.CutOff)) : '-'}</td></tr>`).join('');
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p>
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(e.Nama)}</h3>
    <button class="s" onclick="tanya('Hapus event beserta seluruh jenis, kelompok umur, kelas & peserta?').then(y=>y&&delEv('${EV}'))">Hapus Event</button></div></div>
    ${biayaCard()}
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Kategori Umur</h3>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${lain.length ? `<select id="ksrc" style="width:auto;margin:0">${opts(lain, 'ID', 'Nama', '-- pilih event asal --')}</select>
    <button class="s g" onclick="if(v('ksrc'))act('copyKategori',{eventId:EV,dariId:v('ksrc')},'Kategori umur disalin');else toast('Pilih event asal',1)">Salin dari Event Lain</button>` : ''}
    ${impBtn('kat', true)}
    <button onclick="editRow('k:new')">+ Baru</button></div></div>${form}
    <input placeholder="Cari..." style="max-width:220px;margin-top:10px" oninput="const q=this.value.toLowerCase();document.querySelectorAll('.kur').forEach(r=>r.style.display=r.textContent.toLowerCase().includes(q)?'':'none')">
    ${kat.length ? `<div class="tw"><table><tr><th>No</th><th></th><th>Kategori Umur</th><th>Rentang Umur</th><th>Tipe Kompetisi</th><th>Cut Off</th></tr>${rows}</table></div>` : '<p><i>Belum ada kategori umur. Klik + Baru.</i></p>'}</div>${kelasCard(e, kat)}`;
    if (id) kuPreview();
    if ($('edc')) $('edc').scrollIntoView({ block: 'nearest' });
    api('jumlahPeserta', { eventId: EV }).then(n => document.querySelectorAll('[data-n]').forEach(x => x.textContent = n[x.dataset.n] || 0)).catch(err => toast(err.message, 1));
  },
  admin_umum() {
    const pe = PGE; PGE = '';
    const ed = pe ? (D.pengumuman || []).find(x => x.ID === pe) : null;
    const e = byId(D.events || [], EV);
    const daftar = (D.pengumuman || []).filter(x => x.EventID === EV || (SUP && !x.EventID));
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p><h3>📢 Info Event · ${esc(e.Nama)}</h3>
    <div id="edwrap" style="display:flex;gap:16px;align-items:stretch;flex-wrap:wrap">
    <div id="edc" class="card" style="flex:0 1 400px;min-width:280px;margin:0${ed ? ';border:2px solid var(--a)' : ''}"><h3>${ed ? '✏️ Edit Info' : 'Buat Info'}</h3><div class="grid"><div><label>Judul</label><input id="pj" value="${esc(ed ? ed.Judul : '')}"></div><div><label>Tempat</label><input id="pt" value="${esc(ed ? ed.Tempat : '')}"></div>
    <div><label>Tanggal</label>${tglInp('pg', ed ? ed.Tanggal : '')}</div><div><label>Waktu</label><input id="pw" type="time" value="${esc(ed ? ed.Waktu : '')}"></div></div>
    <label>Deskripsi</label><textarea id="pd" rows="3">${esc(ed ? ed.Deskripsi : '')}</textarea>
    ${ed ? `<button onclick="act('editPengumuman',{id:'${ed.ID}',judul:v('pj'),deskripsi:v('pd'),tempat:v('pt'),tanggal:v('pg'),waktu:v('pw')},'Info diperbarui')">Simpan Perubahan</button> <button class="s" onclick="go('umum')">Batal</button>`
      : `<button onclick="act('addPengumuman',{eventId:EV,judul:v('pj'),deskripsi:v('pd'),tempat:v('pt'),tanggal:v('pg'),waktu:v('pw')},'Info ditambahkan')">Simpan</button>`}</div>
    <div class="card" style="flex:1 1 560px;min-width:0;margin:0">${tbl([['Judul', '', r => esc(r.Judul) + (r.EventID ? '' : ' <span class="chip">Umum: semua event</span>')], ['Deskripsi', 'Deskripsi'], ['Tempat', 'Tempat'], ['Tanggal', '', r => esc(dmy(r.Tanggal))], ['Waktu', 'Waktu']], daftar, r => `<button class="s g" onclick="editPengumuman('${r.ID}')">Edit</button> <button class="s" onclick="act('delPengumuman',{id:'${r.ID}'},'Dihapus')">Hapus</button>`)}</div>
    </div>`;
    fitEdit();
    if (ed) { const x = $('pj'); if (x && x.focus) x.focus(); }
  },
  async admin_admins() {
    const u = await run('listAdmin') || [];
    $('c').innerHTML = `<div class="card"><h3>Buat Akun Admin</h3><p><i>Admin dapat membuat event dan hanya mengelola event buatannya sendiri.</i></p>
    <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><div style="flex:1 1 180px"><label>Nama</label><input id="an" autocomplete="off"></div>
    <div style="flex:1 1 220px"><label>Email</label><input id="ae" type="email" autocomplete="off"></div>
    <div style="flex:1 1 220px"><label>Password Awal (min. 8: huruf, angka, simbol)</label><input id="ap" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
    <button style="margin-bottom:10px" onclick="buatAdmin()">+ Buat Akun Admin</button></div></div>
    <div class="card"><h3>Daftar Admin</h3>${tbl([['Nama', 'Nama'], ['Email', 'Email'], ['Jumlah Event', 'JumlahEvent']], u,
      r => `<button class="s" style="background:#b71c1c" onclick="hapusAdmin('${r.ID}')">Hapus</button>`)}</div>`;
  },
  async admin_users() {
    const u = await run('listUsers') || [];
    u.forEach(x => x.Nama = x.Nama || x.NamaLengkap || '(belum dilengkapi)');
    $('c').innerHTML = `<div class="card"><h3>Buat Akun User</h3><p><i>Cukup isi email dan password awal. Data lain dilengkapi user setelah login.</i></p>
    <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><div style="flex:1 1 240px"><label>Email</label><input id="ue" type="email" autocomplete="off"></div>
    <div style="flex:1 1 200px"><label>Password Awal (min. 6)</label><input id="up" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
    <button style="margin-bottom:10px" onclick="buatUser()">+ Buat Akun</button></div></div>
    <div class="card"><h3>Persetujuan Akun User</h3>${tbl([['Nama', 'Nama'], ['Email', 'Email'], ['WA', 'WA'], ['Kontingen', 'Kontingen'], ['Status', 'Status']], u,
      r => `<button class="s g" onclick="setSt('${r.ID}','Aktif')">Setujui</button> <button class="s" onclick="setSt('${r.ID}','Ditolak')">Tolak</button> <button class="s" style="background:#b71c1c" onclick="hapusUser('${r.ID}')">Hapus</button>`)}</div>`;
  },
  async admin_juara() {
    const e = byId(D.events || [], EV);
    const [pp, jj, bb] = await Promise.all([run('allPeserta'), run('listJuara', { eventId: EV }), run('listBob', { eventId: EV })]);
    JU = { p: (pp || []).filter(x => x.EventID === EV), j: jj || [], b: bb || { kandidat: [], bob: [] } };
    const kat = (D.kategori || []).filter(k => k.EventID === EV);
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p>
    <div class="card"><h3 style="margin-top:0">🏅 Daftar Perolehan Medali · ${esc(e.Nama)}</h3>
    <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><div><label>Rekap berdasarkan</label><select id="jb" style="width:auto" onchange="renderMedali()"><option value="Kontingen">Kontingen</option><option value="Perguruan">Perguruan</option></select></div>
    <button class="s g" style="margin-bottom:10px" onclick="csvMedali()">⬇ CSV</button> <button class="s g" style="margin-bottom:10px" onclick="pdfJuara('medali')">⬇ PDF</button></div>
    <div id="jm"></div></div>
    <div class="card"><h3 style="margin-top:0">📜 Piagam</h3>
    <p style="margin:0 0 8px"><small>A4 mendatar, satu halaman per nama. Hilangkan centang judul bila kertas sudah berjudul. Tanpa gambar latar, yang dicetak hanya tulisan (untuk kertas piagam yang sudah jadi).</small></p>
    <div class="grid"><div><label>Jenis piagam</label><select id="pgt" onchange="pilihPiagam()"><option value="prestasi">Prestasi (juara)</option><option value="atlet">Penghargaan semua atlet</option><option value="panitia">Penghargaan panitia / wasit / juri</option></select></div>
    <div id="pgkw"><label>Kelas</label><select id="pgk"><option value="">Semua kelas</option>${(D.kelas || []).filter(k => k.EventID === EV).map(k => `<option value="${esc(k.ID)}">${esc(k.Nama)}</option>`).join('')}</select></div>
    <div><label>Jarak nama dari atas (mm)</label><input id="pgy" type="number" min="20" max="170" value="90"></div>
    <div><label>Gambar latar (opsional)</label><input id="pgb" type="file" accept="image/jpeg,image/png"></div></div>
    <div id="pgm" style="display:none"><label>Peran</label><input id="pgp" list="pgpl" value="Panitia"><datalist id="pgpl"><option value="Panitia"><option value="Wasit"><option value="Juri"><option value="Wasit Juri"></datalist>
    <label>Nama (satu nama per baris)</label><textarea id="pgn" rows="6"></textarea></div>
    <label><input id="pgj" type="checkbox" checked style="width:auto"> Cetak judul piagam</label>
    <label><input id="pgq" type="checkbox" checked style="width:auto"> Cetak QR verifikasi</label>
    <button onclick="cetakPiagam()">📜 Buat Piagam</button></div>
    <div class="card"><h3 style="margin-top:0">🥇 Daftar Juara per Kelas</h3>
    <p style="margin:0 0 8px"><small>Pilih atlet untuk Juara 1 (Emas), Juara 2 (Perak) dan Juara 3 (Perunggu, maksimal 2 atlet) di setiap kelas. Hanya atlet yang terdaftar di kelas tersebut yang bisa dipilih.</small></p>
    <div class="grid"><div><label>Cari kelas</label><input id="jq" oninput="renderJuara()" placeholder="ketik nama kelas…"></div>
    <div><label>Kelompok Umur</label><select id="jk" onchange="renderJuara()">${opts(kat, 'ID', 'Nama', 'Semua kelompok umur')}</select></div>
    <div><label>Putra / Putri</label><select id="jg" onchange="renderJuara()"><option value="">Semua</option><option>Putra</option><option>Putri</option></select></div>
    <div><label>Kumite / Kata</label><select id="jt" onchange="renderJuara()"><option value="">Semua</option><option>Kumite</option><option>Kata</option></select></div>
    <div><label>Status Juara</label><select id="js" onchange="renderJuara()"><option value="">Semua</option><option value="belum">Belum diisi</option><option value="sebagian">Belum lengkap</option><option value="sudah">Sudah lengkap</option></select></div></div>
    <button class="s g" onclick="csvJuara()">⬇ CSV Daftar Juara</button> <button class="s g" onclick="pdfJuara('juara')">⬇ PDF Daftar Juara</button></div>
    <div id="jl"></div><div id="jbob"></div>`;
    renderMedali(); renderJuara(); renderBobJuara();
  },
  async admin_bob() {
    const e = byId(D.events || [], EV), kat = (D.kategori || []).filter(k => k.EventID === EV);
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p>
    <div class="card"><h3 style="margin-top:0">🏆 BOB (Best of the Best) · ${esc(e.Nama)}</h3>
    <p style="margin:0 0 8px"><small>Pilih Jenis Kelamin, Kelompok Umur dan Jenis BOB (Kata/Kumite), lalu klik tombol <b>BOB</b>. Daftar atlet <b>Juara 1 (Emas)</b> pada kelas yang sesuai tampil otomatis di bawahnya.</small></p>
    <div class="grid"><div><label>Jenis Kelamin</label><select id="bj"><option>Putra</option><option>Putri</option></select></div>
    <div><label>Kelompok Umur</label>${'<select id="bk">' + opts(kat, 'ID', 'Nama', '-- pilih kelompok umur --') + '</select>'}</div>
    <div><label>Jenis BOB</label><select id="bt"><option>Kata</option><option>Kumite</option></select></div></div>
    <button class="g" onclick="bobTambah()">🏆 BOB</button> <button class="s g" onclick="csvBob()">⬇ CSV Daftar BOB</button></div>
    <div id="bobl"></div>`;
    await reloadBob();
  },
  async admin_bagan() {
    const e = byId(D.events || [], EV);
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p>
    <div class="card"><h3 style="margin-top:0">🗂 Bagan Pertandingan · ${esc(e.Nama)}</h3>
    <p style="margin:0"><small>Unggah bagan sebelum dan sesudah pertandingan masing-masing satu file PDF. Untuk mengganti, hapus file lama lalu unggah lagi.</small></p></div>
    ${baganCard('Belum', 'Bagan Belum Dipertandingkan', '⏳')}
    ${baganCard('Sudah', 'Bagan Sudah Dipertandingkan', '✅')}`;
    await reloadBagan();
  },
  async admin_hasil() {
    const e = byId(D.events || [], EV);
    if (!e.ID || !e.HasilBuka) { $('c').innerHTML = '<p><button class="s" onclick="go(\'event\')">← Kembali ke Daftar Event</button></p><div class="card"><i>Hasil Event tersedia mulai hari H.</i></div>'; return; }
    const [pp, jj] = await Promise.all([run('allPeserta'), run('listJuara', { eventId: EV })]);
    JU = { p: (pp || []).filter(x => x.EventID === EV), j: jj || [] };
    const ord = { Emas: 1, Perak: 2, Perunggu: 3 }, ico = { Emas: '🥇', Perak: '🥈', Perunggu: '🥉' };
    const tgl = t => dmy(t);
    const ks = kelasEv();
    const juaraKelas = ks.filter(k => JU.j.some(j => j.KelasID === k.ID));
    const pesertaKelas = ks.filter(k => JU.p.some(x => x.KelasID === k.ID));
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p>
    <div class="card"><h3 style="margin-top:0">📊 Hasil Event · ${esc(e.Nama)}</h3>
    <p style="margin:0 0 8px"><small>Berisi Daftar Perolehan Medali, Daftar Juara per Kelas dan Daftar Peserta per Kelas. File PDF (A4 portrait) juga mencantumkan nama Bagan Pertandingan sebelum dan sesudah dipertandingkan. File bagan PDF diunduh terpisah dari menu Bagan.</small></p>
    <button class="g" onclick="pdfHasil()">⬇ Unduh PDF</button></div>
    <div class="card"><h3 style="margin-top:0">🏅 Daftar Perolehan Medali Berdasarkan Kontingen</h3>${medaliHtml('Kontingen')}</div>
    ${adaPg() ? `<div class="card"><h3 style="margin-top:0">🏅 Daftar Perolehan Medali Berdasarkan Perguruan</h3>${medaliHtml('Perguruan')}</div>` : ''}
    <div class="card"><h3 style="margin-top:0">🥇 Daftar Juara per Kelas</h3>${juaraKelas.length ? juaraKelas.map((k, i) => `<h4 style="margin:12px 0 6px">${i + 1}. ${esc(klabel(k))}</h4><div class="tw rapi juara"><table><tr><th style="width:90px">Peringkat</th><th>Nama Atlet</th><th>Kontingen</th><th>Perguruan</th></tr>${JU.j.filter(j => j.KelasID === k.ID).sort((x, y) => ord[x.Peringkat] - ord[y.Peringkat]).map(j => `<tr><td>${ico[j.Peringkat]} ${ord[j.Peringkat]}</td><td>${esc(j.Nama)}</td><td>${esc(j.Kontingen)}</td><td>${esc(j.Perguruan)}</td></tr>`).join('')}</table></div>`).join('') : '<p><i>Belum ada data juara.</i></p>'}</div>
    <div class="card"><h3 style="margin-top:0">🥋 Daftar Peserta per Kelas</h3>${pesertaKelas.length ? pesertaKelas.map((k, i) => { const l = JU.p.filter(x => x.KelasID === k.ID).sort((a, b) => String(a.NamaLengkap).localeCompare(String(b.NamaLengkap))); return `<h4 style="margin:12px 0 6px">${i + 1}. ${esc(klabel(k))} <small style="color:var(--mut)">(${l.length} peserta)</small></h4>${tbl([['No', '', r => r._n], ['Nama Lengkap', 'NamaLengkap'], ['Tempat, Tanggal Lahir', '', r => esc([String(r.TempatLahir || '').trim(), tgl(r.TanggalLahir)].filter(Boolean).join(', '))], ['Nama Tim', 'Kontingen'], ['Nama Perguruan', 'Perguruan']], l.map((r, j) => Object.assign({}, r, { _n: j + 1 })))}`; }).join('') : '<p><i>Belum ada peserta.</i></p>'}</div>`;
  },
  async admin_plist() {
    const e = byId(D.events || [], EV);
    const p = ((await run('allPeserta')) || []).filter(x => x.EventID === EV);
    const ks = Array.from(new Set(p.map(x => x.Kontingen || '-'))).sort();
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p>
    <div class="card"><h3>Daftar Peserta · ${esc(e.Nama)} (${p.length})</h3>
    <p>Total biaya pendaftaran: <b>${rp(p.reduce((a, x) => a + Number(x.Biaya || 0), 0))}</b></p><p><button class="s g" onclick="exp('csv')">⬇ CSV</button></p>
    <div style="border:1px solid var(--bd);border-radius:8px;padding:10px;margin-bottom:10px"><b>Download PDF</b><div class="grid" style="margin-top:6px">
    <div><label>Pilihan PDF</label><select id="pm" onchange="$('pkw').style.display=this.value==='kontingen'?'block':'none'">
      <option value="semua">PDF seluruh peserta</option><option value="kontingen">PDF peserta per kontingen</option><option value="rekap">PDF rekap kontingen</option></select></div>
    <div id="pkw" style="display:none"><label>Kontingen</label><select id="pk"><option value="">Semua kontingen (per halaman)</option>${ks.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('')}</select></div></div>
    <button class="s g" style="margin-top:4px" onclick="exp('pdf')">⬇ Download PDF</button></div>
    <div style="border:1px solid var(--bd);border-radius:8px;padding:10px;margin-bottom:10px"><b>Unggah Peserta (tanpa akun user)</b>
    <p style="margin:4px 0"><small>Satu baris untuk satu atlet di satu kelas. Tanggal lahir dan perguruan boleh kosong (tanggal lahir diisi otomatis 31 Desember sesuai kelompok umur). Nama, kelas, kontingen, dan perguruan tampil di halaman publik.</small></p>
    <button class="s g" onclick="tplPeserta()">⬇ Template Excel</button> <button class="s g" onclick="$('impp').click()">📥 Unggah Excel</button><button class="s g" onclick="kartuPeserta()">🪪 Kartu Peserta</button> <button class="s g" onclick="layarUlang()">📷 Daftar Ulang</button> <button class="s" onclick="periksaData()">🔍 Periksa Data</button> <input id="impp" type="file" accept=".xlsx,.xls" style="display:none" onchange="impPeserta(this)"></div>
    ${pTbl(p, r => `<button class="s" onclick="tanya('Hapus peserta ini?').then(y=>y&&act('delPesertaAdmin',{id:'${r.ID}'},'Dihapus'))">Hapus</button>`, true)}</div>`;
  },
  async admin_pkelas() {
    const e = byId(D.events || [], EV);
    const p = ((await run('allPeserta')) || []).filter(x => x.EventID === EV);
    const tgl = t => dmy(t);
    const g = {};
    p.forEach(x => (g[x.KelasID] = g[x.KelasID] || []).push(x));
    const ks = Object.keys(g).map(id => ({ k: klabel(byId(D.kelas || [], id)), l: g[id].slice().sort((a, b) => String(a.NamaLengkap).localeCompare(String(b.NamaLengkap))) }))
      .sort((a, b) => a.k.localeCompare(b.k));
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali ke Daftar Event</button></p>
    <div class="card"><h3>Daftar Nama Peserta per Kelas · ${esc(e.Nama)}</h3>
    <p>Jumlah kelas berisi peserta: <b>${ks.length}</b> · Jumlah pendaftaran: <b>${p.length}</b></p>
    ${p.length ? '<button class="s g" onclick="pdfPerKelas(EV)">⬇ Download PDF</button>' : '<p><i>Belum ada peserta pada event ini.</i></p>'}</div>
    ${ks.map((o, i) => `<div class="card"><h3 style="margin-top:0">${i + 1}. ${esc(o.k)} <small>(${o.l.length} peserta)</small></h3>
    ${tbl([['No', '', r => r._n], ['Nama Lengkap', 'NamaLengkap'], ['Tempat, Tanggal Lahir', '', r => esc([String(r.TempatLahir || '').trim(), tgl(r.TanggalLahir)].filter(Boolean).join(', '))], ['Nama Tim', 'Kontingen'], ['Nama Perguruan', 'Perguruan']], o.l.map((r, j) => Object.assign({}, r, { _n: j + 1 })))}</div>`).join('')}`;
  },
  async user_info() {
    const ev = D.events || [], ak = {};
    AKSR = {}; (await run('myAkses') || []).forEach(a => { ak[a.EventID] = a.Status; AKSR[a.EventID] = a; });
    $('c').innerHTML = `<div id="edwrap" style="display:flex;gap:16px;align-items:stretch;flex-wrap:wrap">
    <div class="card" style="flex:1 1 520px;min-width:0;margin:0"><h3>Info Kejuaraan</h3><p><i>Event dapat dibuka setelah admin memberi hak akses.</i></p>${ev.length ? ev.map(e => `<div class="evk"><div class="evk-isi">
      <h4 style="margin:0 0 4px">${esc(e.Nama)}</h4><p style="margin:0 0 4px">📅 ${esc(tglEv(e))}</p>${lokHtml(e)}${batasDaftar(e) ? `<p style="margin:0 0 4px">📝 Batas akhir pendaftaran peserta: ${esc(tutupTxt(e))}${e.Tutup ? ' <span class="chip">Pendaftaran ditutup</span>' : ''}</p>` : ''}${Number(e.BiayaKontingen) > 0 ? `<p style="margin:0 0 4px">💳 Biaya kontingen: ${rp(e.BiayaKontingen)}</p>` : ''}<p style="margin:0 0 8px">${esc(e.Informasi)}</p>
      ${aksesBtn(e.ID, ak[e.ID], e.Selesai)} <button class="s g" onclick="openOv('${e.ID}')">📈 Overview</button> <button class="s g" onclick="bukaInfo('${e.ID}')">📢 Info Event${infoEv(D.pengumuman, e.ID).length ? ' (' + infoEv(D.pengumuman, e.ID).length + ')' : ''}</button> ${juaraBtn(e)}
      <div id="inf-${e.ID}" style="display:none">${isiInfo(infoEv(D.pengumuman, e.ID))}</div></div>${gbr(e, 'evk-pst')}</div>`).join('') : '<p><i>Belum ada event.</i></p>'}</div>
    </div>`;
    fitEdit();
    ambilHome().then(() => { isiPoster(); fitEdit(); });
  },
  async user_juara() {
    const e = byId(D.events || [], EV), back = '<p><button class="s" onclick="go(\'info\')">← Kembali ke Info Kejuaraan</button></p>';
    if (!e.ID) { $('c').innerHTML = back + '<div class="card"><i>Event tidak ditemukan.</i></div>'; return; }
    if (!e.HasilBuka) { $('c').innerHTML = back + '<div class="card"><i>Juara &amp; medali baru dapat dilihat mulai hari H.</i></div>'; return; }
    const kat = (D.kategori || []).filter(k => k.EventID === EV);
    const [jj, bb] = await Promise.all([run('listJuara', { eventId: EV }), run('listBob', { eventId: EV })]);
    JU = { p: [], j: jj || [], b: bb || { kandidat: [], bob: [] } };
    $('c').innerHTML = back + `<div class="card"><h3 style="margin-top:0">🏅 Daftar Perolehan Medali · ${esc(e.Nama)}</h3>
    <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><div><label>Rekap berdasarkan</label><select id="jb" style="width:auto" onchange="renderMedali()"><option value="Kontingen">Kontingen</option><option value="Perguruan">Perguruan</option></select></div>
    <button class="s g" style="margin-bottom:10px" onclick="pdfJuara('medali')">⬇ PDF</button></div>
    <div id="jm"></div></div>
    <div class="card"><h3 style="margin-top:0">🥇 Daftar Juara per Kelas</h3>
    <div class="grid"><div><label>Cari kelas</label><input id="jq" oninput="renderJuara()" placeholder="ketik nama kelas…"></div>
    <div><label>Kelompok Umur</label><select id="jk" onchange="renderJuara()">${opts(kat, 'ID', 'Nama', 'Semua kelompok umur')}</select></div>
    <div><label>Putra / Putri</label><select id="jg" onchange="renderJuara()"><option value="">Semua</option><option>Putra</option><option>Putri</option></select></div>
    <div><label>Kumite / Kata</label><select id="jt" onchange="renderJuara()"><option value="">Semua</option><option>Kumite</option><option>Kata</option></select></div></div>
    <button class="s g" onclick="pdfJuara('juara')">⬇ PDF Daftar Juara</button></div>
    <div id="jl"></div><div id="jbob"></div>`;
    renderMedali(); renderJuara(); renderBobJuara();
  },
  async user_profil() {
    const p = await run('getProfile') || {};
    $('c').innerHTML = `<div id="edwrap" style="display:flex;gap:16px;align-items:stretch;flex-wrap:wrap">
    <div class="card" style="flex:1 1 520px;min-width:0;margin:0"><h3>Profil User</h3><p>${esc(p.Nama)} · ${esc(p.Email)} · ${esc(p.WA)}</p>
    <label>Nama Lengkap</label><input id="pn" value="${esc(p.NamaLengkap)}"><label>Nama Kontingen</label><input id="pk" value="${esc(p.Kontingen)}">
    <label>Alamat</label><textarea id="pa" rows="2">${esc(p.Alamat)}</textarea>
    <label>No. HP/WA</label><input id="pwa" type="tel" inputmode="tel" autocomplete="tel" value="${esc(p.WA)}" placeholder="mis. 081234567890">
    <button onclick="run('saveProfile',{namaLengkap:v('pn'),kontingen:v('pk'),alamat:v('pa'),wa:v('pwa')},'Profil disimpan',async()=>{await refreshSalam();go('profil')})">Simpan</button></div>
    ${emailCard(p.Email || '').replace('<div class="card">', '<div class="card" style="flex:0 1 440px;min-width:280px;margin:0">')}</div>
    <div class="card" style="max-width:520px;margin-top:16px"><h3>Ganti Password</h3><label>Password Saat Ini</label><input id="cp0" type="password" autocomplete="current-password">
    <label>Password Baru (min. 6)</label><input id="cp1" type="password" autocomplete="new-password"><label>Ulangi Password Baru</label><input id="cp2" type="password" autocomplete="new-password">
    <button onclick="gantiPassword()">Ganti Password</button></div>`;
    fitEdit();
  },
  async user_atlet() {
    const a = await run('myAtlet') || [];
    ATK = {}; IMP = []; a.forEach(x => ATK[String(x.NamaLengkap).trim().toLowerCase() + '|' + x.TanggalLahir] = 1);
    const ate = ATE; ATE = '';
    const ea = ate ? a.find(x => x.ID === ate) : null;
    const f = ea || {};
    const form = !ate || (ate !== 'new' && !ea) ? '' : `<div id="edc" class="card" style="border:2px solid var(--a)"><h3>${ea ? '✏️ Edit' : 'Tambah'} Atlet</h3><div class="grid">
    <div><label>Nama Lengkap</label><input id="an" value="${esc(f.NamaLengkap || '')}"></div><div><label>Tempat Lahir</label><input id="at" value="${esc(f.TempatLahir || '')}"></div>
    <div><label>Tanggal Lahir</label>${tglInp('ad', f.TanggalLahir)}</div>
    <div><label>Jenis Kelamin</label><select id="aj"><option value="">-- pilih --</option>${['Putra', 'Putri'].map(x => `<option${x === f.JenisKelamin ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
    <div><label>Perguruan/Institusi</label>${pgSelect(f.Perguruan)}</div></div>
    <button onclick="run('${ea ? 'editAtlet' : 'addAtlet'}',{id:'${f.ID || ''}',namaLengkap:v('an'),tempatLahir:v('at'),tanggalLahir:v('ad'),jenisKelamin:v('aj'),perguruan:v('ap')},'Atlet disimpan',()=>go('atlet'))">Simpan</button> <button class="s" onclick="go('atlet')">Tutup</button></div>`;
    $('c').innerHTML = `<p style="text-align:right"><button onclick="editAtlet('new')">+ Tambah Atlet</button></p>` + form + `
    <div class="card"><h3>Import Atlet dari Excel</h3><p style="margin:0 0 8px"><small>Untuk memasukkan banyak atlet sekaligus: unduh template, isi data atlet, lalu unggah kembali di sini. Data akan diperiksa dulu sebelum disimpan.</small></p>
    <button class="s g" onclick="tplAtlet()">⬇ Unduh Template Excel</button>
    <div style="margin-top:10px"><label>Pilih file Excel (.xlsx / .xls / .csv)</label><input id="impf" type="file" accept=".xlsx,.xls,.csv" onchange="bacaImport(this)"></div><div id="impv"></div></div>
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Daftar Nama Atlet (${a.length})</h3>${a.length ? '<button id="atdel" class="s" style="background:#b71c1c" disabled onclick="hapusAtletTerpilih()">Hapus Terpilih (0)</button>' : ''}</div>${tbl([['<input type="checkbox" title="Pilih semua" onclick="atPilihSemua(this)">', '', r => `<input type="checkbox" class="atc" value="${r.ID}" onchange="atHitung()">`], ['Nama Lengkap', 'NamaLengkap'], ['Jenis Kelamin', '', r => esc(r.JenisKelamin || '-')], ['Tempat Lahir', 'TempatLahir'], ['Tanggal Lahir', '', r => esc(dmy(r.TanggalLahir))], ['Perguruan/Institusi', 'Perguruan']], a,
      r => `<button class="s g" onclick="editAtlet('${r.ID}')">Edit</button> <button class="s" onclick="tanya('Hapus atlet ini dari daftar?').then(y=>y&&act('delAtlet',{id:'${r.ID}'},'Atlet dihapus'))">Hapus</button>`)}</div>`;
    const x = $('edc'); if (x && x.scrollIntoView) x.scrollIntoView({ block: 'center' });
  },
  async user_event() {
    const e = byId(D.events || [], EV), kat = (D.kategori || []).filter(k => k.EventID === EV);
    const [pp, at, aks] = await Promise.all([run('myPeserta'), run('myAtlet'), run('myAkses')]);
    const p = (pp || []).filter(x => x.EventID === EV), atl = at || [];
    DPA = atl;
    const ak = (aks || []).find(x => x.EventID === EV), tutup = !!e.Tutup && !(ak && ak.BukaLagi === 'Ya');
    $('c').innerHTML = `<p><button class="s" onclick="go('info')">← Kembali ke Info Kejuaraan</button></p>
    <div class="card"><h3>Tambah Peserta</h3>${tutup ? `<p>🔒 <b>Pendaftaran peserta sudah ditutup</b> pada ${esc(tutupTxt(e))}. Untuk menambah peserta, hubungi admin agar akses Anda dibuka kembali.</p>` : atl.length ? `<div class="grid">
    <div><label>Nama Atlet</label><input id="xaq" autocomplete="off" placeholder="Ketik nama atau perguruan untuk mencari" oninput="dpPilih('');dpCari()" onfocus="dpCari()" onblur="setTimeout(()=>{const b=$('xal');if(b)b.innerHTML=''},200)" onkeydown="if(event.key==='Enter'){event.preventDefault();const o=$('xal').querySelector('[data-id]');if(o){dpPilih(o.dataset.id);isianBerikut(this)}}"><input id="xa" type="hidden"><div id="xal" style="max-height:220px;overflow:auto;margin:-6px 0 10px"></div></div>
    <div><label>Tinggi Badan (cm)</label><input id="xh" type="number"></div>
    <div><label>Berat Badan (kg)</label><input id="xb" type="number" step="0.1" oninput="dpCocok()"></div></div>
    <div id="xinfo" class="alert" style="margin:0 0 10px">Pilih atlet untuk melihat kelas yang cocok.</div><div id="xkl"></div>
    <p style="margin:0 0 10px"><small>Open: 1 atlet maksimal 1 kelas Kumite, 1 kelas Kata dan 1 kelas Beregu. Debutan bebas.</small></p>
    <button onclick="dpSimpan()">Simpan Peserta</button>
    <p style="margin-top:14px"><button class="s g" onclick="dpTpl()">⬇ Template Excel</button> <button class="s g" onclick="$('dpf').click()">📥 Import Peserta</button><input id="dpf" type="file" accept=".xlsx,.xls" style="display:none" onchange="dpImport(this)"></p>`
    : `<p>Belum ada atlet. Tambahkan dulu di menu <a href="#" onclick="go('atlet');return false"><b>Daftar Nama Atlet</b></a>.</p>`}</div>
    <div class="card"><h3>${esc(e.Nama)} - Jumlah ${p.length} Kelas - Total Biaya Rp. ${p.reduce((a, x) => a + Number(x.Biaya || 0), 0).toLocaleString('id-ID')}</h3><p>${EXPBTN}</p>
    ${pTbl(p, r => `<button class="s g" onclick="editP('${r.ID}')">Edit</button> <button class="s" onclick="tanya('Hapus peserta ini?').then(y=>y&&act('delPeserta',{id:'${r.ID}'},'Dihapus'))">Hapus</button>`)}</div>`;
  },
  async user_pedit() {
    const [pp, at] = await Promise.all([run('myPeserta'), run('myAtlet')]);
    const x = (pp || []).find(r => r.ID === EPID);
    if (!x) { toast('Data peserta tidak ditemukan', 1); return go('event'); }
    const kat = (D.kategori || []).filter(k => k.EventID === x.EventID);
    $('c').innerHTML = `<p><button class="s" onclick="go('event')">← Kembali</button></p>
    <div class="card"><h3>Edit Peserta · ${esc(x.NamaLengkap)}</h3><div class="grid">
    <div><label>Nama Atlet</label><select id="ea"><option value="">-- pilih atlet --</option>${(at || []).map(a => `<option value="${esc(a.ID)}"${a.ID === x.AtletID ? ' selected' : ''}>${esc(a.NamaLengkap)} (${esc(a.Perguruan)})</option>`).join('')}</select></div>
    <div><label>Tinggi Badan (cm)</label><input id="eh" type="number" value="${esc(x.Tinggi)}"></div>
    <div><label>Berat Badan (kg)</label><input id="eb" type="number" step="0.1" value="${esc(x.Berat)}"></div>
    <div><label>Kelompok Umur</label><select id="ek" onchange="$('el').innerHTML=kopts((D.kelas||[]).filter(k=>k.KategoriID===this.value&&k.EventID==='${esc(x.EventID)}'))">${kat.map(k => `<option value="${esc(k.ID)}"${k.ID === x.KategoriID ? ' selected' : ''}>${esc(k.Nama)}</option>`).join('')}</select></div>
    <div><label>Kelas Pertandingan</label><select id="el">${kopts((D.kelas || []).filter(k => k.KategoriID === x.KategoriID && k.EventID === x.EventID))}</select></div></div>
    <button onclick="saveP()">Simpan Perubahan</button> <button class="s" onclick="go('event')">Batal</button></div>`;
    $('el').value = x.KelasID;
  }
};
/* daftar peserta: satu baris per atlet (per event); kelas berupa poin, biaya dijumlahkan, tombol aksi per kelas */
function pTbl(p, act, k) {
  const jenis = r => byId(D.jenis || [], byId(D.kelas || [], r.KelasID).JenisID);
  const label = r => { const l = byId(D.kelas || [], r.KelasID); return l.ID ? [l.Nama, jenis(r).Nama, byId(D.kategori || [], l.KategoriID).Nama, l.JenisKelamin].filter(Boolean).join(' ') : '-'; };
  const urut = r => ['Open', 'Debutan'].indexOf(jenis(r).JenisEvent);
  const g = new Map();
  p.forEach(r => {
    const key = r.EventID + '|' + (r.AtletID || [r.UserID, r.NamaLengkap, r.TanggalLahir].join('|'));
    if (!g.has(key)) g.set(key, []);
    g.get(key).push(r);
  });
  const rows = Array.from(g.values()).map(l => { l.sort((a, b) => urut(a) - urut(b)); return Object.assign({}, l[0], { _l: l }); });
  const unik = (r, f) => Array.from(new Set(r._l.map(f)));
  const baris = isi => `<div style="min-height:30px;white-space:nowrap">${isi}</div>`;
  const cols = [['Nama', 'NamaLengkap'], ['TTL', '', r => esc(r.TempatLahir + ', ' + dmy(r.TanggalLahir))], ['TB/BB', '', r => unik(r, x => x.Tinggi + '/' + x.Berat).map(esc).join('<br>')]]
    .concat([['Jenis Event', '', r => esc(unik(r, x => jenis(x).JenisEvent || '-').join(', '))], ['Kelas', '', r => r._l.map(x => baris('• ' + esc(label(x)))).join('')]])
    .concat(k ? [['Kontingen', 'Kontingen']] : [])
    .concat([['Perguruan', 'Perguruan'], ['Biaya', '', r => rp(r._l.reduce((t, x) => t + Number(x.Biaya || 0), 0))]]);
  return tbl(cols, rows, r => r._l.map(x => baris(act(x))).join(''));
}
async function act(a, p, msg) { await run(a, p, msg, async () => { if (a === 'addEvent') HM = null; await loadPub(); go(tab); }); }
async function hapusUser(id) {
  if (!await tanya('Hapus akun user ini?\n\nSeluruh atlet, pendaftaran peserta (termasuk data juaranya) dan hak akses event milik user ini juga ikut terhapus. Tindakan ini tidak dapat dibatalkan.')) return;
  run('delUser', { id: id }, 'Akun user dihapus', () => go('users'));
}
let PGE = '';
function editPengumuman(id) { PGE = id; go('umum'); }
function openInfo(id) { EV = id; PGE = ''; go('umum'); }
async function buatAdmin() { await run('addAdmin', { nama: v('an'), email: v('ae'), password: v('ap') }, 'Akun admin dibuat', () => go('admins')); }
async function hapusAdmin(id) {
  if (!await tanya('Hapus akun admin ini?\n\nEvent buatannya tidak ikut terhapus dan selanjutnya dikelola Superadmin.')) return;
  run('delAdmin', { id: id }, 'Akun admin dihapus', () => go('admins'));
}
let ATE = '';
function editAtlet(id) { ATE = id; go('atlet'); }
/* hapus atlet terpilih (user) */
function atHitung() {
  const n = document.querySelectorAll('.atc:checked').length, b = $('atdel');
  if (b) { b.disabled = !n; b.textContent = 'Hapus Terpilih (' + n + ')'; }
}
function atPilihSemua(cb) { document.querySelectorAll('.atc').forEach(x => { x.checked = cb.checked && !x.closest('.pg-x'); }); atHitung(); }
async function hapusAtletTerpilih() {
  const ids = Array.from(document.querySelectorAll('.atc:checked')).map(x => x.value);
  if (!ids.length) return;
  if (!await tanya('Hapus ' + ids.length + ' atlet terpilih dari daftar?\n\nAtlet yang sudah terdaftar di event tidak akan dihapus.')) return;
  const r = await run('delAtletMulti', { ids: ids.join(',') });
  if (!r) return;
  toast(r.dihapus + ' atlet dihapus' + (r.dilewati ? ', ' + r.dilewati + ' dilewati karena sudah terdaftar di event (hapus dulu pendaftarannya)' : ''), r.dihapus ? 0 : 1);
  go('atlet');
}
async function buatUser() {
  await run('addUser', { email: v('ue'), password: v('up') }, 'Akun dibuat', () => go('users'));
}
async function gantiPassword() {
  if (v('cp1') !== v('cp2')) return toast('Password baru tidak sama', 1);
  await run('changePassword', { lama: v('cp0'), baru: v('cp1') }, 'Password diganti', () => go(tab));
}
async function setSt(id, status) { const r = await run('setUserStatus', { id, status }); if (typeof r === 'string') toast(r); go('users'); }

/* ---------- Pesan (DM) & Notifikasi ---------- */
let NOTIF = { pesan: [], item: [] }, NTM = null, CHAT = '', CTM = null, KONTAK_DM = [], BANYAK = false;
const kunciDilihat = () => 'lihat_' + (SS.getItem('n') || '') + '_' + R;
const dilihat = () => { try { return JSON.parse(localStorage.getItem(kunciDilihat()) || '[]'); } catch (e) { return []; } };
function jumlahNotif() {
  const d = dilihat();
  return NOTIF.pesan.reduce((t, x) => t + x.jumlah, 0) + NOTIF.item.filter(x => x.aksi || d.indexOf(x.k) < 0).length;
}
function isiNotif() {
  const pesan = NOTIF.pesan.map(x => `<button onclick="bukaPesan('${esc(x.id)}')">✉️ <b>${esc(x.nama)}</b> (${x.jumlah})<small>${esc(x.cuplikan)}</small></button>`);
  const item = NOTIF.item.map((x, i) => `<button onclick="bukaNotif(${i})">🔔 ${esc(x.teks)}</button>`);
  return `<h4>Pesan &amp; Notifikasi</h4>${pesan.concat(item).join('') || '<p>Belum Ada Pesan Baru</p>'}<button class="semua" onclick="bukaPesan('')">✉️ Buka Pesan</button>`;
}
const loncengHtml = () => { const n = jumlahNotif(); return `<details class="akunm notif" ontoggle="if(this.open)tandaiDilihat()"><summary aria-label="Pesan dan Notifikasi">🔔<b class="bdg"${n ? '' : ' style="display:none"'}>${n > 99 ? '99+' : n}</b></summary><div>${isiNotif()}</div></details>`; };
function lukisNotif() {
  const el = document.querySelector('.notif'); if (!el) return;
  const n = jumlahNotif(), b = el.querySelector('.bdg');
  b.textContent = n > 99 ? '99+' : n; b.style.display = n ? '' : 'none';
  el.querySelector('div').innerHTML = isiNotif();
}
function tandaiDilihat() {
  try { localStorage.setItem(kunciDilihat(), JSON.stringify(NOTIF.item.map(x => x.k))); } catch (e) {}
  const b = document.querySelector('.notif .bdg'), n = jumlahNotif();
  if (b) { b.textContent = n; b.style.display = n ? '' : 'none'; }
}
async function cekNotif() {
  if (!T || document.hidden) return;
  const t = T;
  try { const d = await api('notif'); if (T === t && d && d.item) { NOTIF = d; lukisNotif(); } }
  catch (e) { if (/Sesi/.test(e.message) && T === t) logout(true); }
}
function mulaiNotif() { clearInterval(NTM); NOTIF = { pesan: [], item: [] }; NTM = setInterval(cekNotif, 60000); cekNotif(); }
const tutupMenu = () => document.querySelectorAll('.akunm[open]').forEach(m => m.open = false);
function bukaPesan(id) { tutupMenu(); CHAT = id || ''; BANYAK = false; go('pesan'); }
function bukaNotif(i) {
  const x = NOTIF.item[i]; if (!x) return;
  tutupMenu(); if (x.ev) EV = x.ev; go(x.tab);
}
async function halPesan() {
  clearInterval(CTM);
  $('c').innerHTML = '<div class="card"><i>Memuat pesan…</i></div>';
  const k = await run('kontak'); if (!k || tab !== 'pesan') return;
  KONTAK_DM = k;
  const lawan = k.find(x => x.ID === CHAT);
  if (!lawan) CHAT = '';
  if (R !== 'admin') BANYAK = false;
  if (BANYAK) CHAT = '';
  $('c').innerHTML = `<div class="dm${CHAT || BANYAK ? ' buka' : ''}"><div class="card dmk"><h3>Pesan</h3>
    ${R === 'admin' && k.length ? '<button class="g dmbc" onclick="BANYAK=true;halPesan()">✉️ Kirim ke Banyak</button>' : ''}
    <input placeholder="Cari nama..." oninput="const q=this.value.toLowerCase();document.querySelectorAll('.dmk button').forEach(b=>b.style.display=b.textContent.toLowerCase().includes(q)?'':'none')">
    <div class="dmd">${k.length ? k.map(x => `<button class="${x.ID === CHAT ? 'on' : ''}" onclick="CHAT='${esc(x.ID)}';BANYAK=false;halPesan()"><span><b>${esc(x.Nama)}</b><small>${esc(x.Peran)}${x.Ket ? ' · ' + esc(x.Ket) : ''}</small></span>${x.Baru && x.ID !== CHAT ? `<i class="bdg">${x.Baru}</i>` : ''}</button>`).join('') : '<p><i>Belum ada kontak.</i></p>'}</div></div>
    <div class="card dmc">${BANYAK ? formBanyak(k) : CHAT ? `<div class="dmh"><button class="s dmb" onclick="CHAT='';halPesan()">←</button><b>${esc(lawan.Nama)}</b> <small>${esc(lawan.Peran)}</small></div>
      <div id="dmisi" class="dmisi"><i>Memuat…</i></div>
      <div class="dmt"><textarea id="dmx" rows="2" maxlength="1000" placeholder="Tulis pesan..." onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();kirimDm()}"></textarea><button id="dmk" onclick="kirimDm()">Kirim</button></div>`
    : '<p><i>Pilih nama untuk mulai berkirim pesan.</i></p>'}</div></div>`;
  if (!CHAT) return;
  await muatChat();
  CTM = setInterval(() => { if (!T || tab !== 'pesan' || !$('dmisi')) return clearInterval(CTM); if (!document.hidden) muatChat(); }, 15000);
}
function formBanyak(k) {
  const user = k.filter(x => x.Peran === 'Manajer/Official'), lain = k.filter(x => x.Peran !== 'Manajer/Official');
  const baris = x => `<label class="bcr"><input type="checkbox" value="${esc(x.ID)}" data-user="${x.Peran === 'Manajer/Official' ? 1 : ''}" onchange="hitungBanyak()"><span><b>${esc(x.Nama)}</b> <small>${esc(x.Peran)}${x.Ket ? ' · ' + esc(x.Ket) : ''}</small></span></label>`;
  return `<div class="dmh"><button class="s" onclick="BANYAK=false;halPesan()">← Batal</button> <b>Kirim ke Banyak</b></div>
    <p style="margin:8px 0"><small>Tiap penerima mendapat pesan pribadi dan tidak melihat penerima lain.</small></p>
    <input placeholder="Cari nama atau kontingen..." oninput="const q=this.value.toLowerCase();document.querySelectorAll('.bcr').forEach(r=>r.style.display=r.textContent.toLowerCase().includes(q)?'':'none')">
    <label class="bcr"><input type="checkbox" id="bcsemua" onchange="pilihSemua(this.checked)"><span><b>Pilih semua Manajer/Official yang tampil</b></span></label>
    <div class="bcl">${user.concat(lain).map(baris).join('')}</div>
    <p style="margin:8px 0"><b id="bcn">0</b> penerima dipilih</p>
    <div class="dmt"><textarea id="bcx" rows="2" maxlength="1000" placeholder="Tulis pesan..."></textarea><button id="bck" onclick="kirimBanyak()">Kirim</button></div>`;
}
const terpilih = () => Array.from(document.querySelectorAll('.bcl input:checked')).map(x => x.value);
function hitungBanyak() { $('bcn').textContent = terpilih().length; }
function pilihSemua(on) {
  document.querySelectorAll('.bcl input[data-user="1"]').forEach(x => { if (!on || x.closest('.bcr').style.display !== 'none') x.checked = on; });
  hitungBanyak();
}
async function kirimBanyak() {
  const ke = terpilih(), isi = $('bcx').value.trim();
  if (!ke.length) return toast('Pilih minimal satu penerima', 1);
  if (!isi) return toast('Pesan masih kosong', 1);
  if (ke.length > 1 && !await tanya('Kirim pesan ini ke ' + ke.length + ' penerima?')) return;
  await run('kirimBanyak', { ke: ke, isi: isi }, 'Pesan terkirim ke ' + ke.length + ' penerima', () => { BANYAK = false; return halPesan(); });
}
async function muatChat() {
  const id = CHAT;
  let d; try { d = await api('percakapan', { id: id }); } catch (e) { if (/Sesi/.test(e.message)) logout(true); return; }
  const el = $('dmisi'); if (!el || id !== CHAT) return;
  const html = d.length ? d.map(m => `<div class="msg${m.Saya ? ' saya' : ''}"><div>${esc(m.Isi)}</div><small>${esc(dmy(String(m.Waktu).slice(0, 10)))} ${esc(String(m.Waktu).slice(11, 16))}${m.Saya && m.Dibaca ? ' · dibaca' : ''}</small></div>`).join('') : '<i>Belum ada pesan.</i>';
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; el.scrollTop = el.scrollHeight; cekNotif(); }
}
async function kirimDm() {
  const x = $('dmx'), b = $('dmk'), isi = x.value.trim();
  if (!isi || b.disabled) return;
  b.disabled = true;
  try { await api('kirimPesan', { ke: CHAT, isi: isi }); x.value = ''; await muatChat(); }
  catch (e) { toast(e.message, 1); if (/Sesi/.test(e.message)) logout(true); }
  b.disabled = false;
}
V.admin_pesan = V.user_pesan = halPesan;

const TUTORIAL_ADMIN = [
  ['Login admin', 1, ['Akun admin <b>dibuat oleh Superadmin</b>, tidak bisa daftar sendiri.', 'Tekan <b>LOGIN</b>, isi Email dan Password, lalu <b>Masuk</b>.', 'Jika PIN sudah diatur, isi juga <b>PIN 6 digit</b>.']],
  ['Amankan akun', 2, ['Buka menu <b>Akun Saya</b>.', 'Ganti password awal di <b>Ganti Password</b> (min. 8: huruf, angka, simbol).', 'Atur <b>Kode PIN Login</b> 6 digit. Email bisa diganti di <b>Ganti Email</b>.']],
  ['Buat event', 3, ['Buka menu <b>Event</b>, isi formulir <b>Tambah Event</b>.', 'Isi nama, ketua panitia, informasi, lokasi, tanggal mulai dan selesai, serta <b>batas akhir pendaftaran</b>.', 'Ada biaya kontingen? Isi nominal dan rekeningnya. Kosongkan jika gratis.', 'Tekan <b>Simpan</b>.']],
  ['Kenali kartu event', 4, ['Semua pekerjaan event dilakukan lewat tombol pada kartunya.', '<b>Kelola</b> (biaya dan kelas), <b>Hak Akses</b>, <b>Buat Info</b>, <b>Bagan</b>, <b>Juara &amp; Medali</b>, <b>BOB</b>.', '<b>Hasil Event</b> baru aktif setelah event selesai.', '<b>Hapus Event</b> ikut menghapus kelas dan peserta, dan tidak bisa dibatalkan.']],
  ['Logo dan poster', 5, ['Tekan <b>Edit Event</b>. Data event juga bisa diubah di sini.', 'Unggah <b>Logo Kiri</b> dan <b>Logo Kanan</b> untuk kop PDF.', 'Unggah <b>Poster Event</b> untuk halaman depan.', 'Unggah <b>Sampul PDF Hasil Event</b> (tegak, ukuran A4) untuk halaman depan PDF.']],
  ['Atur biaya pendaftaran', 6, ['Tekan <b>Kelola</b> → <b>Biaya Pendaftaran</b> → <b>+ Tambah Biaya</b>.', 'Pilih Kompetisi (Open/Debutan) dan Tipe Kelas (Perorangan/Beregu), isi biaya, lalu <b>Simpan</b>.', 'Buat biaya untuk setiap kombinasi yang dipertandingkan, sebelum membuat kelas.']],
  ['Buat kategori umur', 7, ['Di halaman Kelola, pada <b>Kategori Umur</b> tekan <b>+ Baru</b>.', 'Isi nama, tipe kompetisi, umur dari dan sampai. Isi <b>cut off</b> bila umur dihitung pada tanggal tertentu.', 'Bisa juga <b>Salin dari Event Lain</b> atau <b>Import Excel</b>.']],
  ['Buat kelas pertandingan', 8, ['Pada <b>Kelas Pertandingan</b> tekan <b>+ Tambah Kelas</b>.', 'Isi nama kelas, tipe, jenis (Kata/Kumite), gender, kompetisi, dan kelompok umur.', 'Kumite per berat: centang <b>Berat badan jadi syarat</b>. Tekan <b>Simpan</b>.', 'Kelas banyak: gunakan <b>Template Excel</b> lalu <b>Import Excel</b>.']],
  ['Umumkan info event', 9, ['Di kartu event tekan <b>Buat Info</b>.', 'Isi judul, tempat, tanggal, waktu, dan deskripsi, lalu <b>Simpan</b>.', 'Info tampil di tombol <b>Info Event</b> milik manajer/official.']],
  ['Setujui hak akses', 10, ['Tekan <b>Hak Akses</b>. Permintaan baru juga muncul di <b>lonceng</b>.', 'Ada biaya kontingen? Tekan <b>Lihat</b> dan periksa bukti transfer.', 'Tekan <b>Beri Akses</b> atau <b>Tolak</b>.', 'Lewat batas daftar, gunakan <b>Buka Pendaftaran</b> bila peserta masih boleh menambah atlet.']],
  ['Pantau peserta', 11, ['Tekan <b>Daftar Peserta</b> untuk melihat peserta dan total biaya.', 'Unduh <b>CSV</b> atau <b>PDF</b> (seluruh, per kontingen, atau rekap).', 'Tombol <b>Hapus</b> membatalkan pendaftaran yang keliru.']],
  ['Cetak peserta per kelas', 12, ['Setelah pendaftaran ditutup, tekan <b>Daftar Nama Peserta per Kelas</b>.', 'Periksa isi tiap kelas, lalu <b>Download PDF</b> untuk technical meeting dan penyusunan bagan.']],
  ['Unggah bagan', 13, ['Susun bagan di luar aplikasi dan simpan sebagai <b>PDF</b> (maks. 6 MB).', 'Tekan <b>Bagan</b>, unggah pada <b>Bagan Belum Dipertandingkan</b>.', 'Setelah kelas selesai, tekan <b>Tandai sudah dipertandingkan</b>.']],
  ['Isi juara dan medali', 14, ['Saat hari pertandingan, tekan <b>Juara &amp; Medali</b>.', 'Di tiap kelas pilih atlet Emas, Perak, dan Perunggu (maks. 2), lalu tekan <b>Simpan</b> di tiap baris.', 'Perolehan medali terhitung otomatis. Unduh CSV atau PDF bila perlu.']],
  ['Buat kelas BOB (bila ada)', 15, ['Isi dulu juara 1 tiap kelas, lalu tekan <b>BOB</b>.', 'Pilih jenis kelamin, kelompok umur, dan Kata/Kumite, lalu tekan tombol <b>BOB</b>.', 'Calonnya otomatis diambil dari peraih Emas.']],
  ['Isi juara BOB', 18, ['Buka lagi <b>Juara &amp; Medali</b>, gulir ke bagian <b>BOB</b>.', 'Pilih Juara 1, 2, dan 3 dari daftar calon, lalu tekan <b>Simpan</b>.']],
  ['Event berakhir', 16, ['Event dianggap selesai bila <b>semua kelas berpeserta sudah punya Juara 1</b>, atau sehari setelah tanggal selesai. Akses manajer ke event ditutup otomatis.', 'Pastikan semua juara terisi, lalu tekan <b>Hasil Event</b>.', 'Tekan <b>Unduh PDF</b> dan simpan sebagai arsip.', 'Unduh juga file bagan dari menu Bagan. Jangan hapus event bila hasilnya masih dibutuhkan.']],
  ['Khusus Superadmin: akun', 17, ['<b>Akun Admin</b>: isi nama, email, password awal, lalu <b>Buat Akun Admin</b>. Admin hanya mengelola event buatannya.', '<b>Akun User</b>: setujui, tolak, atau buat akun manajer/official.']]
];
function admTutor() {
  $('c').innerHTML = `<div class="card"><h3 style="margin-top:0">📘 Tutorial Admin: dari membuat event sampai selesai</h3><p>Gambar memakai data contoh. Ketuk gambar untuk memperbesar.</p></div>
    <div class="tut">${TUTORIAL_ADMIN.map((t, i) => `<section class="pcard"><h4>${i + 1}. ${t[0]}</h4><ul>${t[2].map(x => `<li>${x}</li>`).join('')}</ul>
      <a href="${TUT_URL}admin-${t[1]}.jpg" target="_blank" rel="noopener"><img src="${TUT_URL}admin-${t[1]}.jpg" alt="Langkah ${i + 1}: ${t[0]}" loading="lazy"></a></section>`).join('')}</div>`;
}
V.admin_tutor = admTutor;

/* ---------- Init ---------- */
function fitBrand() {
  const a = $('b1'), b = $('b2'); if (!a || !b) return;
  a.style.fontSize = '20px';
  const w1 = a.offsetWidth, w2 = b.offsetWidth;
  if (w1 && w2) a.style.fontSize = Math.max(14, Math.min(32, 20 * w2 / w1)) + 'px';
}
fitBrand(); window.addEventListener('resize', fitBrand);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBrand);
/* logo & judul di header: kembali ke Home tanpa keluar dari akun */
(() => {
  const h = document.querySelector('header > div');
  h.style.cursor = 'pointer'; h.title = 'Kembali ke Home'; h.tabIndex = 0; h.setAttribute('role', 'button');
  h.onclick = () => showHome();
  h.onkeydown = e => { if (e.key === 'Enter') showHome(); };
})();
window.__boot = true;
if (window.__pre && window.__pre.logo) $('logo').src = window.__pre.logo;
else api('appLogo').then(u => { if (u) $('logo').src = u; }).catch(() => {});
if (T && R) PAGE = R;   // sesi tersimpan: ikuti peran akun, bukan URL
(T && R === PAGE) ? start() : (PAGE === 'user' ? showHome() : showAuth());
/* ===== Halaman untuk daftar panjang: 50 baris per tabel, 10 kartu kelas per halaman ===== */
function pgPasang(items, size, sebelum, cari) {
  let hal = 0, q = '';
  const bar = document.createElement('div');
  bar.className = 'pg';
  bar.innerHTML = (cari ? '<input placeholder="Cari nama / kontingen..." style="max-width:240px;margin:0">' : '') + '<button class="s">‹</button><span></span><button class="s">›</button>';
  const [prev, next] = bar.querySelectorAll('button'), info = bar.querySelector('span'), inp = bar.querySelector('input');
  const tampil = () => {
    const cocok = items.filter(x => x.style.display !== 'none' && (!q || x.textContent.toLowerCase().includes(q)));
    const n = Math.max(1, Math.ceil(cocok.length / size));
    hal = Math.max(0, Math.min(hal, n - 1));
    const lihat = new Set(cocok.slice(hal * size, (hal + 1) * size));
    items.forEach(x => x.classList.toggle('pg-x', !lihat.has(x)));
    info.textContent = 'Halaman ' + (hal + 1) + ' / ' + n + ' (' + cocok.length + ' data)';
    prev.disabled = !hal; next.disabled = hal >= n - 1;
  };
  prev.onclick = () => { hal--; tampil(); };
  next.onclick = () => { hal++; tampil(); };
  if (inp) inp.oninput = () => { q = inp.value.trim().toLowerCase(); hal = 0; tampil(); };
  bar.pgUlang = () => { hal = 0; tampil(); };
  sebelum.parentNode.insertBefore(bar, sebelum);
  tampil();
}
function pgPindai() {
  const c = document.getElementById('c');
  if (!c) return;
  const kartu = [...c.children].filter(x => x.matches('.card') && x.querySelector('table'));
  if (kartu.length > 10 && !kartu[0].dataset.pg) { kartu[0].dataset.pg = 1; pgPasang(kartu, 10, kartu[0], true); }
  c.querySelectorAll('.tw > table').forEach(t => {
    if (t.dataset.pg) return;
    const rows = [...t.rows].filter(r => !r.querySelector('th'));
    if (rows.length <= 50) return;
    t.dataset.pg = 1;
    pgPasang(rows, 50, t.parentNode, !rows[0].matches('.klr,.kur'));   // dua ini sudah punya filter sendiri
  });
}
document.head.insertAdjacentHTML('beforeend', '<style>.pg{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}.pg-x{display:none!important}</style>');
new MutationObserver(pgPindai).observe(document.body, { childList: true, subtree: true });
/* filter bawaan berubah: hitung ulang halaman */
['input', 'change'].forEach(ev => document.addEventListener(ev, e => {
  if (!e.target.closest('.pg')) document.querySelectorAll('#c .pg').forEach(b => { if (e.target.type !== 'checkbox') b.pgUlang(); });
}));

/* ---------- Verifikasi piagam dari kode QR: ?cek=... ---------- */
(async () => {
  const t = new URLSearchParams(location.search).get('cek');
  if (!t) return;
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(5,10,25,.94);display:flex;align-items:center;justify-content:center;padding:16px';
  const isi = h => el.innerHTML = `<div style="background:#fff;color:#111;border-radius:16px;padding:24px;max-width:420px;width:100%;text-align:center">${h}<p><button class="g" onclick="location.href=location.pathname">Tutup</button></p></div>`;
  document.body.appendChild(el); isi('<p>Memeriksa dokumen…</p>');
  try {
    const d = await api('cekPiagam', { t });
    isi(`<h2 style="color:#15803d">✅ ${String(d.isi).startsWith('Kuitansi') ? 'Kuitansi' : 'Piagam'} Asli</h2><h3>${esc(d.nama)}</h3><p>${esc(d.isi)}</p><p><b>${esc(d.acara)}</b></p>`);
  } catch (e) { isi(`<h2 style="color:#b91c1c">❌ Tidak Valid</h2><p>${esc(e.message)}</p>`); }
})();
