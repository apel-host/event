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
const tutupTxt = e => e.TanggalTutup ? fTgl(e.TanggalTutup) : '';
const tglEv = e => { if (!e.TanggalMulai) return 'Tanggal pelaksanaan belum diisi'; const a = fTgl(e.TanggalMulai), b = fTgl(e.TanggalSelesai || e.TanggalMulai); return a === b ? a : a + ' s/d ' + b; };
/** Pengumuman untuk pengguna: yang tanggalnya sudah lewat (sebelum hari ini) tidak ditampilkan. Admin tetap melihat semuanya. */
const pengAktif = arr => { const t = new Date(), h = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); return (arr || []).filter(p => !p.Tanggal || String(p.Tanggal) >= h); };
const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const APP_VER = 'v2026.11.28';   // ubah sesuai versi rilis
function toast(msg, bad) { const t = $('toast'); t.textContent = msg; t.className = bad ? 'err' : ''; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 3000); }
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

const API_ENDPOINT = 'https://appledesk.my.id';
async function api(a, p) {
  const kunci = API_LATAR.indexOf(a) < 0;
  if (kunci) sibuk(1);
  try {
    const resp = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ a: a, t: T, p: p || {} })
    });
    const r = await resp.json();
    if (r && r.ok) return r.data;
    throw new Error((r && r.error) || 'Server tidak memberi jawaban, coba lagi');
  } catch (e) {
    throw e;
  } finally {
    if (kunci) sibuk(-1);
  }
}
