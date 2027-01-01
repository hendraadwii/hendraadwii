// Menggambar gambar/statistik.svg dari data publik GitHub. Jalankan: node .github/statistik.mjs (atau lewat Actions, .github/workflows/statistik.yml).
import { readFileSync, writeFileSync } from 'node:fs'

const AKUN = 'hendraadwii'
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const G = '#1c1420'
const ambil = async (url, headers) => { const r = await fetch(url, { headers }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r }

// Data
const html = await (await ambil(`https://github.com/users/${AKUN}/contributions`)).text()
const jumlah = new Map([...html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>\s*([\d,]+|No) contribution/g)].map(([, id, n]) => [id, n === 'No' ? 0 : Number(n.replaceAll(',', ''))]))
const hari = [...html.matchAll(/<td[^>]*data-date="([\d-]+)"[^>]*id="([^"]+)"/g)].map(([, tanggal, id]) => { if (!jumlah.has(id)) throw new Error(`Jumlah ${tanggal} tidak terbaca`); return { tanggal, n: jumlah.get(id) } }).sort((a, b) => a.tanggal.localeCompare(b.tanggal))
if (hari.length < 300) throw new Error('Data kontribusi tidak terbaca')
let beruntun = 0, terpanjang = 0
for (const h of hari) { beruntun = h.n ? beruntun + 1 : 0; terpanjang = Math.max(terpanjang, beruntun) }
const total = hari.reduce((a, h) => a + h.n, 0), aktif = hari.filter((h) => h.n).length, ramai = Math.max(...hari.map((h) => h.n))
const bulan = {}
for (const h of hari) bulan[h.tanggal.slice(0, 7)] = (bulan[h.tanggal.slice(0, 7)] ?? 0) + h.n
const perBulan = Object.entries(bulan).slice(-12).map(([k, n]) => [BULAN[k.slice(5) - 1], n])
const angka = (n) => n.toLocaleString('id-ID')
console.log({ total, aktif, terpanjang, ramai, perBulan: perBulan.join(' ') })

// Gambar
const huruf = JSON.parse(readFileSync(new URL('huruf.json', import.meta.url)))
const g = (w = 6) => `stroke="${G}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
function teks(jenis, t, x, y, ukuran, isi = G, rata = 'kiri', garis = '') {
  const s = ukuran / 100, lebar = [...t].reduce((a, c) => a + huruf[jenis][c][0], 0)
  let maju = 0
  const d = [...t].map((c) => { const p = `<path transform="translate(${maju.toFixed(1)} 0)" d="${huruf[jenis][c][1]}"/>`; maju += huruf[jenis][c][0]; return p }).join('')
  return `<g transform="translate(${(x - (rata === 'tengah' ? lebar * s / 2 : rata === 'kanan' ? lebar * s : 0)).toFixed(1)} ${y}) scale(${s})" fill="${isi}" ${garis}>${d}</g>`
}
const judul = (t, x, y, u, isi, bayang) => teks('judul', t, x + 4, y + 5, u, bayang, 'kiri', `stroke="${bayang}" stroke-width="13" stroke-linejoin="round"`) + teks('judul', t, x, y, u, G, 'kiri', `stroke="${G}" stroke-width="13" stroke-linejoin="round"`) + teks('judul', t, x, y, u, isi)

const stiker = [[angka(total), 'kontribusi setahun', '#ffd23f', -2], [angka(aktif), 'hari aktif ngoding', '#ff8fa3', 2], [angka(terpanjang), 'hari tanpa bolos', '#8fd3ff', 1.5], [angka(ramai), 'rekor sehari', '#c9a6ff', -1.5]]
  .map(([n, t, c, r], i) => `<g transform="translate(${184 + (i % 2) * 262} ${226 + (i > 1) * 194}) rotate(${r})"><g class="st" style="animation-delay:${i * .12}s"><rect x="-122" y="-80" width="244" height="168" rx="22" fill="${c}" ${g(7)}/>${teks('judul', n, 0, 28, 104, G, 'tengah')}${teks('isi', t, 0, 68, 25, G, 'tengah')}</g></g>`).join('')

const DASAR = 486, puncak = Math.max(1, ...perBulan.map(([, n]) => n)), juara = perBulan.findIndex(([, n]) => n === puncak)
const batang = perBulan.map(([b, n], i) => {
  const x = 636 + i * 48.5, t = n ? Math.max(14, n / puncak * 210) : 0, w = 38, cx = x + w / 2
  const isi = n
    ? `<g class="bt" style="animation-delay:${(.3 + i * .07).toFixed(2)}s"><rect x="${x}" y="${DASAR - t}" width="${w}" height="${t}" rx="8" fill="${i === juara ? '#ff4d5a' : '#4a6cf7'}" ${g(6)}/></g>${i === juara ? teks('isi', angka(n), cx, DASAR - t + 34, angka(n).length > 3 ? 15 : angka(n).length > 2 ? 19 : 24, '#fff', 'tengah') : teks('isi', angka(n), cx, DASAR - t - 14, angka(n).length > 3 ? 19 : 24, G, 'tengah')}`
    : `<g class="zz" style="animation-delay:${(i * .35).toFixed(2)}s">${teks('judul', 'z', cx - 8, DASAR - 14, 26)}${teks('judul', 'Z', cx + 2, DASAR - 32, 36)}</g>`
  return isi + teks('isi', b, cx, DASAR + 34, 21, G, 'tengah')
}).join('')
const kx = 636 + juara * 48.5 + 19, ky = DASAR - 210
const kucing = `<g transform="translate(${kx} ${ky})"><g class="kc"><path d="M30 -16q34 2 30 -30" fill="none" stroke="${G}" stroke-width="17" stroke-linecap="round"/><path d="M30 -16q34 2 30 -30" fill="none" stroke="#ff9d45" stroke-width="8" stroke-linecap="round"/><path d="M-32 -3Q-36 -54 0 -56T32 -3Z" fill="#ff9d45" ${g(6)}/><path d="M-38 -62L-35 -102L-15 -86H15L35 -102L38 -62Q36 -34 0 -34T-38 -62Z" fill="#ff9d45" ${g(6)}/><circle cx="-15" cy="-65" r="5" fill="${G}"/><circle cx="15" cy="-65" r="5" fill="${G}"/><path d="M-4 -56h8l-4 4zM0 -52q-5 6 -9 2M0 -52q5 6 9 2" fill="#ff7b86" ${g(3)}/></g></g>`
const [th, bl, tg] = hari.at(-1).tanggal.split('-'), per = `Data asli GitHub, ${Number(tg)} ${BULAN[bl - 1]} ${th}`
const label = `Statistik GitHub ${AKUN}: ${angka(total)} kontribusi setahun terakhir, ${aktif} hari aktif, ${terpanjang} hari beruntun, rekor ${angka(ramai)} kontribusi sehari`

writeFileSync(new URL('../gambar/statistik.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 580" width="1280" height="580" role="img" aria-label="${label}"><title>${label}</title><style>.st,.bt,.kc{transform-box:fill-box}.st{transform-origin:center;animation:st .6s cubic-bezier(.2,1.6,.4,1) backwards}@keyframes st{from{transform:scale(.3) rotate(-14deg)}}.bt{transform-origin:50% 100%;animation:bt .7s cubic-bezier(.2,1.5,.4,1) backwards}@keyframes bt{from{transform:scaleY(0)}}.kc{transform-origin:50% 100%;animation:kc 2.4s ease-in-out infinite}@keyframes kc{50%{transform:scale(1.05,.94)}}.zz{animation:zz 3.6s ease-in-out infinite}@keyframes zz{50%{transform:translateY(-9px);opacity:.45}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style><defs><pattern id="t" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="14" cy="14" r="5" fill="#1fb877"/></pattern></defs><rect x="6" y="6" width="1268" height="568" rx="28" fill="#3ddc97"/><rect x="6" y="6" width="1268" height="568" rx="28" fill="url(#t)" opacity=".5"/>${judul('STATISTIK NGODING', 62, 104, 76, '#fff', '#ff4d5a')}${teks('isi', per, 1226, 98, 30, G, 'kanan')}${stiker}<rect x="606" y="128" width="624" height="410" rx="24" fill="#fff" ${g(7)}/><path d="M630 ${DASAR}H1206" ${g(6)}/>${batang}${kucing}<rect x="6" y="6" width="1268" height="568" rx="28" fill="none" ${g(10)}/></svg>\n`)
