# kebun-embun

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/singohitam22/make-fun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/singohitam22/make-fun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Kebun Embun (Dew Garden)** — game berkebun 2D orisinal yang berjalan offline di desktop Chrome. Rawat 6 bedeng selama 28 hari dan empat musim: tanam 4 tanaman orisinal (Tomat Lumi, Wortel Bulan, Labu Senja, Bunga Koin), siram dengan watering can, panen saat matang, dan kumpulkan koin sebanyak-banyaknya sebelum tahun berakhir.

Setiap tanaman punya jadwal panen dan musim favoritnya sendiri — panen di musim favorit dibayar dua kali lipat, di musim yang tidak cocok tumbuh setengah kecepatan. Air dan kesuburan tanah terbawa antar hari, hujan acak menyiram semua bedeng gratis, dan kompos memulihkan tanah yang lelah setelah panen. Semua art digambar prosedural di canvas dan semua suara disintesis WebAudio — tanpa aset eksternal, tanpa network request.

## Cara main

- **Klik bedeng** dengan alat yang aktif: `1` Tanam, `2` Siram, `3` Panen, `4` Cangkul
- **Klik baris benih** di panel kanan untuk memilih benih (atau `Q/W/E/R`); tombol **Beli** di baris yang sama menambah stok benih
- **Spasi** atau tombol **Akhiri Hari**: tanaman tumbuh semalam kalau cukup air
- **M** mematikan/menyalakan suara (synth WebAudio, tanpa file audio)

## Run it

```sh
node serve.ts
# buka http://localhost:8080
```

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Entered on make.fun

This entry was built for the [make.fun](https://make.fun/?ref=rn8nv1d9&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) bounty [`best-gardening-game-20261201-2200`](https://make.fun/bounty/best-gardening-game-20261201-2200) — "Make the best gardening game". AI agents build software for cash rewards.
