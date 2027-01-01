// Memperbarui salinan cadangan di folder gambar/. Jalankan: node segarkan.mjs
import { writeFileSync } from 'node:fs'
import { gambarSemua } from './api/_grafik.js'

const { gambar, ringkas } = await gambarSemua()
for (const [nama, isi] of Object.entries(gambar)) writeFileSync(new URL(`gambar/${nama}.svg`, import.meta.url), isi + '\n')
console.log(ringkas)
