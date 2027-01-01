// Alamatnya /statistik-gelap.svg dan seterusnya (lihat vercel.json). Gambar dibuat dari data GitHub saat diminta.
import { gambarSemua, NAMA_GAMBAR } from './_grafik.js'

export default async function handler(req, res) {
  const nama = new URL(req.url, 'http://x').searchParams.get('nama')
  if (!NAMA_GAMBAR.includes(nama)) { res.statusCode = 404; return res.end('Tidak ada') }
  try {
    const { gambar } = await gambarSemua()
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120')
    res.end(gambar[nama])
  } catch (e) {
    console.error(e.message)
    res.statusCode = 302 // GitHub sedang tidak bisa dibaca: pakai salinan terakhir
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Location', `/gambar/${nama}.svg`)
    res.end()
  }
}
