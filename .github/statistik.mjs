// Menggambar ular kontribusi dan kartu statistik dari data publik GitHub.
// Jalankan: node .github/statistik.mjs (atau lewat Actions, .github/workflows/statistik.yml).
import { writeFileSync } from 'node:fs'

const AKUN = 'hendraadwii', NAMA = 'Dwi'
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const headers = { 'User-Agent': 'statistik-profil', ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) }
const ambil = async (url, h) => { const r = await fetch(url, { headers: h }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r }
const simpan = (nama, isi) => writeFileSync(new URL(`../gambar/${nama}.svg`, import.meta.url), isi + '\n')
const angka = (n) => n.toLocaleString('id-ID')

// ---------- Data ----------
const [html, akun, cari] = await Promise.all([
  ambil(`https://github.com/users/${AKUN}/contributions`).then((r) => r.text()),
  ambil(`https://api.github.com/users/${AKUN}`, headers).then((r) => r.json()),
  ambil(`https://api.github.com/search/commits?q=author:${AKUN}&per_page=1`, headers).then((r) => r.json()),
])
const jumlah = new Map([...html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>\s*([\d,]+|No) contribution/g)].map(([, id, n]) => [id, n === 'No' ? 0 : Number(n.replaceAll(',', ''))]))
const hari = [...html.matchAll(/<td[^>]*data-date="([\d-]+)"[^>]*id="contribution-day-component-(\d+)-(\d+)"[^>]*data-level="(\d)"/g)].map(([, tanggal, y, x, level]) => {
  const n = jumlah.get(`contribution-day-component-${y}-${x}`)
  if (n === undefined) throw new Error(`Jumlah ${tanggal} tidak terbaca`)
  return { tanggal, x: +x, y: +y, level: +level, n }
}).sort((a, b) => a.tanggal.localeCompare(b.tanggal))
if (hari.length < 300) throw new Error('Data kontribusi tidak terbaca')
const total = hari.reduce((a, h) => a + h.n, 0), aktif = hari.filter((h) => h.n).length, rekor = Math.max(...hari.map((h) => h.n))
const bulan = {}
for (const h of hari) bulan[h.tanggal.slice(0, 7)] = (bulan[h.tanggal.slice(0, 7)] ?? 0) + h.n
const perBulan = Object.entries(bulan).slice(-12)
console.log({ total, aktif, rekor, commit: cari.total_count, repo: akun.public_repos })

// ---------- Ular ----------
const KOLOM = Math.max(...hari.map((h) => h.x)) + 1, TUBUH = 5, kunci = (x, y) => `${x},${y}`
function jalur() {
  const rute = []
  for (let x = -TUBUH - 1; x <= -1; x++) rute.push([x, 3])
  const sisa = new Set(hari.filter((h) => h.n).map((h) => kunci(h.x, h.y)))
  // Cari jalan terpendek ke salah satu tujuan tanpa menabrak tubuh sendiri.
  const ke = (sampai) => {
    const badan = new Set(rute.slice(-TUBUH).map(([x, y]) => kunci(x, y))), awal = rute.at(-1), dari = new Map([[kunci(...awal), null]]), antre = [awal]
    while (antre.length) {
      const [x, y] = antre.shift()
      if (sampai(x, y)) { const j = []; for (let k = [x, y]; k; k = dari.get(kunci(...k))) j.unshift(k); for (const p of j.slice(1)) { rute.push(p); sisa.delete(kunci(...p)) } return }
      for (const [dx, dy] of [[1, 0], [0, 1], [0, -1], [-1, 0]]) { const p = [x + dx, y + dy], k = kunci(...p); if (p[1] < 0 || p[1] > 6 || p[0] < -1 || p[0] > KOLOM || badan.has(k) || dari.has(k)) continue; dari.set(k, [x, y]); antre.push(p) }
    }
    throw new Error('Ular buntu')
  }
  while (sisa.size) { const kiri = Math.min(...[...sisa].map((k) => +k.split(',')[0])); ke((x, y) => x === kiri && sisa.has(kunci(x, y))) }
  ke((x) => x === KOLOM)
  for (let i = 1; i <= TUBUH + 2; i++) rute.push([KOLOM + i, rute.at(-1)[1]])
  return rute
}
const rute = jalur(), LANGKAH = .1, JEDA = 14, n = rute.length + JEDA, DUR = +(n * LANGKAH).toFixed(1), P = 16, K = 12, persen = (i) => +(i / n * 100).toFixed(2)
function ular(tema) {
  const px = (v) => 8 + v * P, W = KOLOM * P + 12, sudut = rute.filter((p, i) => !i || i === rute.length - 1 || p[0] - rute[i - 1][0] !== rute[i + 1][0] - p[0] || p[1] - rute[i - 1][1] !== rute[i + 1][1] - p[1])
  let css = `.u{animation:u ${DUR}s linear infinite backwards}@keyframes u{${sudut.map((p) => `${persen(rute.indexOf(p))}%{transform:translate(${px(p[0])}px,${px(p[1])}px)}`).join('')}100%{transform:translate(${px(rute.at(-1)[0])}px,${px(rute.at(-1)[1])}px)}}.m,.b{animation-duration:${DUR}s;animation-iteration-count:infinite;animation-timing-function:step-end}`
  const isi = hari.filter((h) => h.n).map((h) => ({ ...h, t: rute.findIndex(([x, y]) => x === h.x && y === h.y) })).sort((a, b) => a.t - b.t), lebar = (W - 16) / isi.length
  isi.forEach((h, i) => { css += `.m${i}{animation-name:m${i}}@keyframes m${i}{0%{fill:${tema.hijau[h.level]}}${persen(h.t + .5)}%,100%{fill:${tema.hijau[0]}}}.b${i}{animation-name:b${i}}@keyframes b${i}{0%{opacity:0}${persen(h.t + .5)}%,100%{opacity:1}}` })
  const kotak = hari.map((h) => { const i = isi.findIndex((m) => m.x === h.x && m.y === h.y); return `<rect ${i < 0 ? '' : `class="m m${i}" `}x="${px(h.x)}" y="${px(h.y)}" width="${K}" height="${K}" rx="2.5" fill="${tema.hijau[h.level]}"/>` }).join('')
  const batang = isi.map((h, i) => `<rect class="b b${i}" x="${(8 + i * lebar).toFixed(1)}" y="134" width="${(lebar + .5).toFixed(1)}" height="10" fill="${tema.hijau[h.level]}"/>`).join('')
  const badan = Array.from({ length: TUBUH }, (_, i) => { const s = [14, 13, 12, 10, 8][i], o = (K - s) / 2; return `<g class="u" style="animation-delay:${(i * LANGKAH).toFixed(1)}s" transform="translate(-60 0)"><rect x="${o}" y="${o}" width="${s}" height="${s}" rx="${s * .32}" fill="${tema.ular}"/>${i ? '' : '<circle cx="4" cy="4.5" r="1.7" fill="#fff"/><circle cx="8.5" cy="4.5" r="1.7" fill="#fff"/>'}</g>` }).reverse().join('')
  const label = `Ular memakan grafik kontribusi ${NAMA}: ${angka(total)} kontribusi dalam ${aktif} hari aktif`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 152" width="${W}" height="152" role="img" aria-label="${label}"><title>${label}</title><style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${kotak}${batang}${badan}</svg>`
}
simpan('ular-gelap', ular({ hijau: ['#21262d', '#0e6b34', '#16a34a', '#39d353', '#8ff0a4'], ular: '#a855f7' }))
simpan('ular-terang', ular({ hijau: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'], ular: '#8b2fd6' }))

// ---------- Kartu statistik ----------
const IKON = {
  grafik: 'M1.5 1.75V13.5h13.75a.75.75 0 0 1 0 1.5H.75a.75.75 0 0 1-.75-.75V1.75a.75.75 0 0 1 1.5 0Zm14.28 2.53-5.25 5.25a.75.75 0 0 1-1.06 0L7 7.06 4.28 9.78a.751.751 0 0 1-1.06-1.06l3.25-3.25a.75.75 0 0 1 1.06 0L10 7.94l4.72-4.72a.751.751 0 0 1 1.06 1.06Z',
  commit: 'M11.93 8.5a4.002 4.002 0 0 1-7.86 0H.75a.75.75 0 0 1 0-1.5h3.32a4.002 4.002 0 0 1 7.86 0h3.32a.75.75 0 0 1 0 1.5Zm-1.43-.75a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z',
  kalender: 'M4.75 0a.75.75 0 0 1 .75.75V2h5V.75a.75.75 0 0 1 1.5 0V2h1.25c.966 0 1.75.784 1.75 1.75v10.5A1.75 1.75 0 0 1 13.25 16H2.75A1.75 1.75 0 0 1 1 14.25V3.75C1 2.784 1.784 2 2.75 2H4V.75A.75.75 0 0 1 4.75 0ZM2.5 7.5v6.75c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25V7.5Zm10.75-4H2.75a.25.25 0 0 0-.25.25V6h11V3.75a.25.25 0 0 0-.25-.25Z',
  bintang: 'M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z',
  repo: 'M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z',
}
const [th, bl, tg] = hari.at(-1).tanggal.split('-')
const baris = [['grafik', 'Kontribusi setahun', total], ['commit', 'Total commit publik', cari.total_count], ['kalender', 'Hari aktif', aktif], ['bintang', 'Rekor sehari', rekor], ['repo', 'Repo publik', akun.public_repos]]
  .map(([k, t, v], i) => `<g class="r" style="animation-delay:${.3 + i * .12}s"><path transform="translate(25 ${61 + i * 25})" fill="#f8d847" d="${IKON[k]}"/><text x="52" y="${74 + i * 25}">${t}:</text><text x="222" y="${74 + i * 25}">${angka(v)}</text></g>`).join('')
const puncak = Math.max(1, ...perBulan.map(([, v]) => v)), titik = (a, r) => `${(395 + Math.cos(a) * r).toFixed(1)} ${(112 + Math.sin(a) * r).toFixed(1)}`
const cincin = perBulan.map(([k, v], i) => { const a = -Math.PI / 2 + i * Math.PI / 6 + .06, b = a + Math.PI / 6 - .12; return `<path class="c" style="animation-delay:${(.3 + i * .08).toFixed(2)}s" d="M${titik(a, 52)}A52 52 0 0 1 ${titik(b, 52)}" stroke="#fe428e" stroke-opacity="${v ? (.5 + .5 * v / puncak).toFixed(2) : .16}"><title>${BULAN[k.slice(5) - 1]}: ${angka(v)}</title></path>` }).join('')
const label = `Statistik GitHub ${NAMA}: ${angka(total)} kontribusi setahun, ${angka(cari.total_count)} commit publik, ${aktif} hari aktif, rekor ${angka(rekor)} sehari, ${akun.public_repos} repo publik`
simpan('statistik', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 495 210" width="495" height="210" role="img" aria-label="${label}"><title>${label}</title><style>text{font:600 14px 'Segoe UI',Ubuntu,'Helvetica Neue',Arial,sans-serif;fill:#a9fef7}.j{font-size:18px;fill:#fe428e}.k{font-size:11px;font-weight:400;fill:#8d8aa8}.t{text-anchor:middle}.r{animation:r .5s ease-out backwards}@keyframes r{from{opacity:0;transform:translateX(-12px)}}.c{animation:c .4s ease-out backwards}@keyframes c{from{opacity:0}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style><rect x=".5" y=".5" width="494" height="209" rx="6" fill="#141321" stroke="#e4e2e2" stroke-opacity=".7"/><text class="j" x="25" y="36">Statistik GitHub ${NAMA}</text>${baris}<g fill="none" stroke-width="9">${cincin}</g><text class="t" x="395" y="116" style="font-size:27px">${angka(total)}</text><text class="t k" x="395" y="133">12 bulan</text><text class="k" x="25" y="195">Data GitHub, ${+tg} ${BULAN[bl - 1]} ${th}</text></svg>`)
