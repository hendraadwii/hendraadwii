// Membuat gambar/statistik.svg dari data publik GitHub. Dijalankan setiap hari oleh .github/workflows/statistik.yml.
import { writeFileSync } from 'node:fs'

const AKUN = 'hendraadwii'
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const WARNA = { TypeScript: '#3178c6', JavaScript: '#f1e05a', Vue: '#41b883', Go: '#00add8', HTML: '#e34c26', PHP: '#8892bf', CSS: '#8957e5' }
const headers = { 'User-Agent': 'statistik-profil', ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) }
const ambil = async (url, h = {}) => { const r = await fetch(url, { headers: h }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r }

const html = await (await ambil(`https://github.com/users/${AKUN}/contributions`)).text()
const jumlah = new Map([...html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>\s*([\d,]+|No) contribution/g)].map(([, id, n]) => [id, n === 'No' ? 0 : Number(n.replace(',', ''))]))
const hari = [...html.matchAll(/<td[^>]*data-date="([\d-]+)"[^>]*id="([^"]+)"/g)].map(([, tanggal, id]) => ({ tanggal, n: jumlah.get(id) ?? 0 })).sort((a, b) => a.tanggal.localeCompare(b.tanggal))
if (hari.length < 300) throw new Error('Data kontribusi tidak terbaca')

const repo = (await (await ambil(`https://api.github.com/users/${AKUN}/repos?per_page=100`, headers)).json()).filter((r) => !r.fork && r.name !== AKUN)
const bahasa = {}
for (const b of await Promise.all(repo.map(async (r) => (await ambil(r.languages_url, headers)).json()))) for (const [k, v] of Object.entries(b)) bahasa[k] = (bahasa[k] ?? 0) + v

let beruntun = 0, terpanjang = 0
for (const h of hari) { beruntun = h.n ? beruntun + 1 : 0; terpanjang = Math.max(terpanjang, beruntun) }
const total = hari.reduce((a, h) => a + h.n, 0), aktif = hari.filter((h) => h.n).length, ramai = hari.reduce((a, h) => h.n > a.n ? h : a)
const perBulan = [...Map.groupBy(hari, (h) => h.tanggal.slice(0, 7))].slice(-12).map(([k, isi]) => [BULAN[k.slice(5) - 1], isi.reduce((a, h) => a + h.n, 0)])
const angka = (n) => n.toLocaleString('id-ID')
console.log({ total, aktif, terpanjang, ramai, repo: repo.length, perBulan: perBulan.join(' ') })

const teks = (t, x, y, ukuran, warna = '#e6edf3', tebal = 400, rata = 'start') => `<text x="${x}" y="${y}" font-size="${ukuran}" fill="${warna}" font-weight="${tebal}" text-anchor="${rata}">${t}</text>`
const baris = [['Kontribusi setahun terakhir', angka(total)], ['Hari aktif', `${aktif} hari`], ['Beruntun terpanjang', `${terpanjang} hari`], ['Hari tersibuk', `${angka(ramai.n)} kontribusi`], ['Repo publik', angka(repo.length)]]
const kiri = baris.map(([a, b], i) => `<g class="m" style="animation-delay:${.15 * i}s"><rect x="48" y="${109 + i * 46}" width="18" height="18" rx="4" fill="${['#39d353', '#2ea043', '#26a641', '#006d32', '#0e4429'][i]}"/>${teks(a, 84, 126 + i * 46, 25, '#c9d1d9')}${teks(b, 590, 126 + i * 46, 25, '#f0f6fc', 700, 'end')}</g>`).join('')
const puncak = Math.max(1, ...perBulan.map(([, n]) => n))
const batang = perBulan.map(([b, n], i) => { const t = Math.max(6, n / puncak * 196), x = 668 + i * 47.5; return `<rect class="b" style="animation-delay:${.06 * i + .2}s" x="${x}" y="${312 - t}" width="34" height="${t}" rx="5" fill="${n > puncak * .6 ? '#39d353' : n > puncak * .25 ? '#26a641' : n ? '#006d32' : '#161b22'}"/>${teks(b, x + 17, 340, 18, '#8b949e', 400, 'middle')}` }).join('')
const atas = Object.entries(bahasa).sort((a, b) => b[1] - a[1]).slice(0, 5), semua = atas.reduce((a, [, v]) => a + v, 0)
let x = 48, lx = 48
const garis = atas.map(([k, v]) => { const w = v / semua * 1184, r = `<rect x="${x}" y="376" width="${Math.max(1, w - 3)}" height="14" fill="${WARNA[k] ?? '#8b949e'}"/>`; x += w; return r }).join('')
const daftar = atas.map(([k, v]) => { const t = `${k} ${Math.round(v / semua * 100)}%`, r = `<circle cx="${lx + 8}" cy="420" r="8" fill="${WARNA[k] ?? '#8b949e'}"/>${teks(t, lx + 26, 428, 22, '#c9d1d9')}`; lx += 237; return r }).join('')
const judul = `Statistik GitHub ${AKUN}: ${angka(total)} kontribusi setahun terakhir, ${aktif} hari aktif, beruntun terpanjang ${terpanjang} hari`

writeFileSync(new URL('../gambar/statistik.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 456" width="1280" height="456" role="img" aria-label="${judul}" font-family="-apple-system,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif"><title>${judul}</title><style>.b{transform-box:fill-box;transform-origin:bottom;animation:b .7s cubic-bezier(.2,.9,.3,1.2) backwards}@keyframes b{from{transform:scaleY(0)}}.m{animation:m .5s ease-out backwards}@keyframes m{from{opacity:0;transform:translateX(-16px)}}.g{transform-origin:48px 0;animation:g 1s .5s ease-out backwards}@keyframes g{from{transform:scaleX(0)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style><rect x="1" y="1" width="1278" height="454" rx="16" fill="#0d1117" stroke="#30363d" stroke-width="2"/>${teks('Statistik GitHub saya', 48, 66, 32, '#39d353', 700)}${teks('12 bulan terakhir', 1232, 66, 22, '#8b949e', 400, 'end')}${kiri}${batang}<clipPath id="k"><rect x="48" y="376" width="1184" height="14" rx="7"/></clipPath><g clip-path="url(#k)"><g class="g">${garis}</g></g>${daftar}</svg>\n`)
