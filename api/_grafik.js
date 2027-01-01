// Menggambar ular kontribusi dan kartu statistik dari halaman publik GitHub.
// Dipakai api/gambar.js (langsung, di Vercel) dan segarkan.mjs (salinan cadangan di folder gambar/).
const AKUN = 'hendraadwii', NAMA = 'Dwi'
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const ambil = async (url) => { const r = await fetch(url, { headers: { 'User-Agent': 'statistik-profil' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.text() }
const angka = (n) => n.toLocaleString('id-ID')

export const NAMA_GAMBAR = ['kontribusi-gelap', 'kontribusi-terang', 'statistik-gelap', 'statistik-terang']

export async function gambarSemua() {
  const gambar = {}

  // ---------- Data ----------
  const [html, profil] = await Promise.all([ambil(`https://github.com/users/${AKUN}/contributions`), ambil(`https://github.com/${AKUN}`)])
  const repo = Number(profil.match(/Repositories\s*<span title="([\d,]+)"/)?.[1].replaceAll(',', ''))
  if (!Number.isInteger(repo)) throw new Error('Jumlah repo tidak terbaca')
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
      sisa.clear() // terjepit tubuh sendiri: langsung menuju pintu keluar
    }
    while (sisa.size) { const kiri = Math.min(...[...sisa].map((k) => +k.split(',')[0])); ke((x, y) => x === kiri && sisa.has(kunci(x, y))) }
    ke((x) => x === KOLOM)
    while (rute.at(-1)[0] < KOLOM) rute.push([rute.at(-1)[0] + 1, rute.at(-1)[1]])
    for (let i = 1; i <= TUBUH + 2; i++) rute.push([KOLOM + i, rute.at(-1)[1]])
    return rute
  }
  const rute = jalur(), LANGKAH = .1, JEDA = 14, n = rute.length + JEDA, DUR = +(n * LANGKAH).toFixed(1), P = 16, K = 12, persen = (i) => +(i / n * 100).toFixed(2)
  function ular(tema) {
    const px = (v) => 8 + v * P, W = KOLOM * P + 12, sudut = rute.filter((p, i) => !i || i === rute.length - 1 || p[0] - rute[i - 1][0] !== rute[i + 1][0] - p[0] || p[1] - rute[i - 1][1] !== rute[i + 1][1] - p[1])
    let css = `.u{animation:u ${DUR}s linear infinite backwards}@keyframes u{${sudut.map((p) => `${persen(rute.indexOf(p))}%{transform:translate(${px(p[0])}px,${px(p[1])}px)}`).join('')}100%{transform:translate(${px(rute.at(-1)[0])}px,${px(rute.at(-1)[1])}px)}}.m{animation-duration:${DUR}s;animation-iteration-count:infinite;animation-timing-function:step-end}`
    const isi = hari.filter((h) => h.n).map((h) => ({ ...h, t: rute.findIndex(([x, y]) => x === h.x && y === h.y) })).sort((a, b) => a.t - b.t)
    isi.forEach((h, i) => { css += `.m${i}{animation-name:m${i}}@keyframes m${i}{0%{fill:${tema.hijau[h.level]}}${persen(h.t + .5)}%,100%{fill:${tema.hijau[0]}}}` })
    const kotak = hari.map((h) => { const i = isi.findIndex((m) => m.x === h.x && m.y === h.y); return `<rect ${i < 0 ? '' : `class="m m${i}" `}x="${px(h.x)}" y="${px(h.y)}" width="${K}" height="${K}" rx="2.5" fill="${tema.hijau[h.level]}"/>` }).join('')
    const badan = Array.from({ length: TUBUH }, (_, i) => { const s = [14, 13, 12, 10, 8][i], o = (K - s) / 2; return `<g class="u" style="animation-delay:${(i * LANGKAH).toFixed(1)}s" transform="translate(-60 0)"><rect x="${o}" y="${o}" width="${s}" height="${s}" rx="${s * .32}" fill="${tema.ular}"/>${i ? '' : '<circle cx="4" cy="4.5" r="1.7" fill="#fff"/><circle cx="8.5" cy="4.5" r="1.7" fill="#fff"/>'}</g>` }).reverse().join('')
    const label = `Ular memakan grafik kontribusi ${NAMA}: ${angka(total)} kontribusi dalam ${aktif} hari aktif`
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 124" width="${W}" height="124" role="img" aria-label="${label}"><title>${label}</title><style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${kotak}${badan}</svg>`
  }
  gambar['kontribusi-gelap'] = ular({ hijau: ['#21262d', '#0e6b34', '#16a34a', '#39d353', '#8ff0a4'], ular: '#a855f7' })
  gambar['kontribusi-terang'] = ular({ hijau: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'], ular: '#8b2fd6' })

  // ---------- Kartu statistik ----------
  const wib = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }).formatToParts().map((p) => [p.type, p.value]))
  const kapan = `${+wib.day} ${BULAN[wib.month - 1]}, ${wib.hour}.${wib.minute} WIB`, hariIni = hari.at(-1).n, puncak = Math.max(1, ...perBulan.map(([, v]) => v))
  function kartu(t) {
    const batang = perBulan.map(([k, v], i) => { const h = v ? Math.max(5, v / puncak * 66) : 3, x = 22 + i * 27.2; return `<rect class="b" style="animation-delay:${(i * .05).toFixed(2)}s" x="${x.toFixed(1)}" y="${(146 - h).toFixed(1)}" width="17" height="${h.toFixed(1)}" rx="${v ? 3 : 1.5}" fill="${v ? t.hijau : t.garis}"/><text class="k t" x="${(x + 8.5).toFixed(1)}" y="162">${BULAN[k.slice(5) - 1]}</text>` }).join('')
    const kecil = [[hariIni, 'hari ini', 22], [aktif, 'hari aktif', 102], [rekor, 'rekor sehari', 184], [repo, 'repo publik', 276]].map(([v, n, x]) => `<text x="${x}" y="199" class="s">${angka(v)}</text><text class="k" x="${x}" y="215">${n}</text>`).join('')
    const label = `${angka(total)} kontribusi setahun, ${aktif} hari aktif, rekor ${angka(rekor)} sehari, ${repo} repo publik. Diperbarui ${kapan}.`
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 232" width="360" height="232" role="img" aria-label="${label}"><title>${label}</title><style>text{font-family:-apple-system,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif;fill:${t.teks}}.a{font-size:32px;font-weight:600}.s{font-size:19px;font-weight:600}.k{font-size:11px;fill:${t.redup}}.t{text-anchor:middle;font-size:10px}.b{transform-box:fill-box;transform-origin:50% 100%;animation:b .6s cubic-bezier(.2,.8,.3,1) backwards}@keyframes b{from{transform:scaleY(0)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style><rect x=".5" y=".5" width="359" height="231" rx="8" fill="${t.latar}" stroke="${t.garis}"/><text class="a" x="21" y="46">${angka(total)}</text><text class="k" style="font-size:12px" x="22" y="64">kontribusi setahun</text><text class="k" x="338" y="38" text-anchor="end">${kapan}</text>${batang}${kecil}</svg>`
  }
  gambar['statistik-gelap'] = kartu({ latar: '#0d1117', garis: '#30363d', teks: '#f0f6fc', redup: '#9198a1', hijau: '#39d353' })
  gambar['statistik-terang'] = kartu({ latar: '#ffffff', garis: '#d1d9e0', teks: '#1f2328', redup: '#59636e', hijau: '#30a14e' })
  return { gambar, ringkas: { total, hariIni, aktif, rekor, repo } }
}
