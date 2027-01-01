// Menggambar gambar/kontribusi.svg dari data publik GitHub: dua ular, masing-masing memakan separuh grafik.
// Jalankan: node .github/statistik.mjs (atau lewat Actions, .github/workflows/statistik.yml).
import { readFileSync, writeFileSync } from 'node:fs'

const AKUN = 'hendraadwii'
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const ambil = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r }
const angka = (n) => n.toLocaleString('id-ID')

// ---------- Data ----------
const html = await (await ambil(`https://github.com/users/${AKUN}/contributions`)).text()
const jumlah = new Map([...html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>\s*([\d,]+|No) contribution/g)].map(([, id, n]) => [id, n === 'No' ? 0 : Number(n.replaceAll(',', ''))]))
const hari = [...html.matchAll(/<td[^>]*data-date="([\d-]+)"[^>]*id="contribution-day-component-(\d+)-(\d+)"[^>]*data-level="(\d)"/g)].map(([, tanggal, y, x, level]) => {
  const n = jumlah.get(`contribution-day-component-${y}-${x}`)
  if (n === undefined) throw new Error(`Jumlah ${tanggal} tidak terbaca`)
  return { tanggal, x: +x, y: +y, level: +level, n }
}).sort((a, b) => a.tanggal.localeCompare(b.tanggal))
if (hari.length < 300) throw new Error('Data kontribusi tidak terbaca')
const total = hari.reduce((a, h) => a + h.n, 0), aktif = hari.filter((h) => h.n).length
console.log({ total, aktif })

// ---------- Gambar ----------
const HIJAU = '#07503a', MERAH_MUDA = '#ffb3d4', W = 1280, H = 430, P = 22, K = 17, TUBUH = 6, LANGKAH = .11, JEDA = 16
const KOLOM = Math.max(...hari.map((h) => h.x)) + 1, TENGAH = Math.floor(KOLOM / 2), px = (x) => W / 2 + (x - TENGAH) * P + (P - K) / 2, py = (y) => 216 + y * P, kunci = (x, y) => `${x},${y}`
const huruf = JSON.parse(readFileSync(new URL('huruf.json', import.meta.url)))
function teks(jenis, t, x, y, ukuran, isi, kanan) {
  const s = ukuran / 100, lebar = [...t].reduce((a, c) => a + huruf[jenis][c][0], 0)
  let maju = 0
  return { lebar: lebar * s, isi: `<g fill="${isi}" transform="translate(${(kanan ? x - lebar * s : x).toFixed(1)} ${y}) scale(${s})">${[...t].map((c) => { const p = `<path transform="translate(${maju.toFixed(1)} 0)" d="${huruf[jenis][c][1]}"/>`; maju += huruf[jenis][c][0]; return p }).join('')}</g>` }
}

// Ular kiri masuk dari tepi kiri, ular kanan dari tepi kanan. Keduanya keluar lewat atas di dekat garis tengah.
function jalur(kiri) {
  const arah = kiri ? 1 : -1, [min, maks] = kiri ? [0, TENGAH - 1] : [TENGAH, KOLOM - 1], tepi = kiri ? 0 : KOLOM - 1, rute = []
  for (let i = TUBUH + 3; i >= 0; i--) rute.push([tepi - arah * i, 3])
  const sisa = new Set(hari.filter((h) => h.n && h.x >= min && h.x <= maks).map((h) => kunci(h.x, h.y)))
  sisa.delete(kunci(tepi, 3))
  const ke = (sampai) => {
    const badan = new Set(rute.slice(-TUBUH).map(([x, y]) => kunci(x, y))), awal = rute.at(-1), dari = new Map([[kunci(...awal), null]]), antre = [awal]
    while (antre.length) {
      const [x, y] = antre.shift()
      if (sampai(x, y)) { const j = []; for (let k = [x, y]; k; k = dari.get(kunci(...k))) j.unshift(k); for (const p of j.slice(1)) { rute.push(p); sisa.delete(kunci(...p)) } return }
      for (const [dx, dy] of [[arah, 0], [0, 1], [0, -1], [-arah, 0]]) { const p = [x + dx, y + dy], k = kunci(...p); if (p[1] < 0 || p[1] > 6 || p[0] < min || p[0] > maks || badan.has(k) || dari.has(k)) continue; dari.set(k, [x, y]); antre.push(p) }
    }
    sisa.clear(); rute.buntu = true // terjepit tubuh sendiri: langsung keluar
  }
  while (sisa.size) { const x0 = [...sisa].map((k) => +k.split(',')[0]).reduce((a, b) => (kiri ? a < b : a > b) ? a : b); ke((x, y) => x === x0 && sisa.has(kunci(x, y))) }
  return rute
}
const sisi = [[true, HIJAU, MERAH_MUDA], [false, MERAH_MUDA, HIJAU]].map(([kiri, bg, fg]) => ({ kiri, bg, fg, rute: jalur(kiri) }))
const n = Math.max(...sisi.map((s) => s.rute.length)) + JEDA, DUR = (n * LANGKAH).toFixed(1), persen = (i) => +(i / n * 100).toFixed(2)
let css = `.u,.m{animation-duration:${DUR}s;animation-iteration-count:infinite}.u{animation-timing-function:linear;animation-fill-mode:backwards}.m{animation-timing-function:step-end}`
const TERANG = [.13, .45, .62, .8, 1]
const gambar = sisi.map(({ kiri, bg, fg, rute }, s) => {
  const akhir = rute.length - 1, sudut = rute.map((p, i) => [p, i]).filter(([p, i]) => !i || i === akhir || p[0] - rute[i - 1][0] !== rute[i + 1][0] - p[0] || p[1] - rute[i - 1][1] !== rute[i + 1][1] - p[1])
  const pindah = (p) => `transform:translate(${px(p[0])}px,${py(p[1])}px)`
  css += `.u${s}{animation-name:u${s}}@keyframes u${s}{${sudut.map(([p, i]) => `${persen(i)}%{${pindah(p)}}`).join('')}${persen(n - 5)}%{${pindah(rute[akhir])};opacity:1}${persen(n - 2)}%,100%{${pindah(rute[akhir])};opacity:0}}`
  const kotak = hari.filter((h) => (h.x < TENGAH) === kiri).map((h) => {
    const t = h.n ? rute.findIndex(([x, y]) => x === h.x && y === h.y) : -1
    if (t >= 0) css += `.m${h.x}-${h.y}{animation-name:m${h.x}-${h.y}}@keyframes m${h.x}-${h.y}{0%{fill-opacity:${TERANG[h.level]}}${persen(t + .5)}%,100%{fill-opacity:${TERANG[0]}}}`
    return `<rect ${t < 0 ? '' : `class="m m${h.x}-${h.y}" `}x="${px(h.x)}" y="${py(h.y)}" width="${K}" height="${K}" fill-opacity="${TERANG[h.level]}"/>`
  }).join('')
  const badan = Array.from({ length: TUBUH }, (_, i) => { const u = P + 1 - i * 2.2, o = (K - u) / 2; return `<g class="u u${s}" style="animation-delay:${(i * LANGKAH).toFixed(2)}s" transform="translate(-99 0)"><rect x="${o.toFixed(1)}" y="${o.toFixed(1)}" width="${u.toFixed(1)}" height="${u.toFixed(1)}" rx="${i ? 5 : 8}"/>${i ? '' : `<circle cx="5" cy="7" r="3" fill="${bg}"/><circle cx="13" cy="7" r="3" fill="${bg}"/>`}</g>` }).reverse().join('')
  const a = teks('besar', angka(kiri ? total : aktif), kiri ? 46 : W - 52, 132, 120, fg, !kiri), label = kiri ? ['kontribusi', 'setahun'] : ['hari aktif', 'ngoding'], lx = kiri ? 46 + a.lebar + 22 : W - 52 - a.lebar - 22
  return `<path fill="${bg}" d="M${kiri ? 0 : W / 2} 0H${kiri ? W / 2 : W}V${H}H${kiri ? 0 : W / 2}z"/>${a.isi}${teks('biasa', label[0], lx, 84, 36, fg, !kiri).isi}${teks('biasa', label[1], lx, 128, 36, fg, !kiri).isi}<clipPath id="k${s}"><path d="M${kiri ? 0 : W / 2} 0H${kiri ? W / 2 : W}V${H}H${kiri ? 0 : W / 2}z"/></clipPath><g fill="${fg}" clip-path="url(#k${s})">${kotak}${badan}</g>`
}).join('')
const [th, bl, tg] = hari.at(-1).tanggal.split('-'), label = `${angka(total)} kontribusi setahun, ${aktif} hari aktif ngoding, per ${+tg} ${BULAN[bl - 1]} ${th}`
writeFileSync(new URL('../gambar/kontribusi.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}"><title>${label}</title><style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${gambar}${teks('biasa', `Data GitHub, ${+tg} ${BULAN[bl - 1]} ${th}`, 46, 406, 22, MERAH_MUDA).isi}</svg>\n`)
