# Website Penilaian Rating Film Fuzzy Tsukamoto

Project ini adalah website statis untuk menghitung rating film 1 sampai 5 menggunakan logika fuzzy metode Tsukamoto.

Versi ini difokuskan ke **Tsukamoto murni** agar lebih mudah dipahami dan dijelaskan.

## Alur Penggunaan

1. Pengguna memilih film.
2. Form rating aktif setelah film dipilih.
3. Pengguna memberi nilai desimal 1.0 sampai 5.0 untuk setiap kriteria.
4. Sistem menghitung rating akhir dengan metode Tsukamoto.

## Kriteria Input

Sistem menggunakan 5 kriteria:

- Cerita
- Akting
- Visual
- Audio
- Kesan

Semua kriteria diperlakukan sama agar perhitungan lebih mudah dipahami.

## Himpunan Fuzzy Input

Setiap input menerima angka desimal dari 1.0 sampai 5.0 dan memiliki 5 himpunan fuzzy:

| Nilai | Himpunan |
| ---: | --- |
| 1 | Sangat Rendah |
| 2 | Rendah |
| 3 | Sedang |
| 4 | Tinggi |
| 5 | Sangat Tinggi |

Contoh:

```text
Input 3 -> Sedang = 1
Input 4 -> Tinggi = 1
Input 3.7 -> Sedang = 0.3 dan Tinggi = 0.7
```

## Basis Aturan

Karena ada 5 kriteria dan setiap kriteria memiliki 5 himpunan fuzzy:

```text
5^5 = 3125 aturan
```

Contoh aturan:

```text
IF Cerita Tinggi
AND Akting Tinggi
AND Visual Sedang
AND Audio Tinggi
AND Kesan Sangat Tinggi
THEN Rating Bagus
```

Aturan dibentuk otomatis oleh kode, tidak ditulis satu per satu.

## Alpha

Alpha adalah kekuatan aturan.

Karena aturan memakai AND:

```text
alpha = min(mu_1, mu_2, mu_3, mu_4, mu_5)
```

Jika alpha = 0, aturan tidak aktif.

## Output Monoton dan Nilai z

Dalam metode Tsukamoto, konsekuen output harus monoton. Karena itu sistem memakai fungsi output monoton untuk menghasilkan nilai `z`.

Output yang digunakan:

| Konsekuen | Rumus z |
| --- | --- |
| Rating Sangat Kurang | z = 2 - alpha |
| Rating Kurang | z = 3 - alpha |
| Rating Cukup | z = 2.5 + 0.5 * alpha |
| Rating Bagus | z = 3 + alpha |
| Rating Sangat Bagus | z = 4 + alpha |

Nilai `z` adalah rating yang dihasilkan oleh satu aturan.

## Defuzzifikasi

Setelah semua aturan aktif memiliki alpha dan z, rating akhir dihitung:

```text
Z = sum(alpha_i * z_i) / sum(alpha_i)
```

## Contoh Hasil

```text
1 1 1 1 1 -> 1.00 / Sangat Kurang
2 2 2 2 2 -> 2.00 / Kurang
3 3 3 3 3 -> 3.00 / Cukup
4 4 4 4 4 -> 4.00 / Bagus
5 5 5 5 5 -> 5.00 / Sangat Bagus
5 5 5 5 1 -> 4.00 / Bagus
```

Catatan: pada versi Tsukamoto murni ini tidak ada penalti khusus. Karena itu `5 5 5 5 1` menghasilkan 4.00, bukan turun drastis.

## Data Film

Data film ada di `film-data.js`. Poster dimuat dari URL Wikipedia/Wikimedia.

## Cara Menjalankan

Buka file `index.html` langsung di browser.

## Referensi

- https://github.com/contohprogram/tsukamoto

Referensi tersebut digunakan sebagai pembanding konsep dasar metode Tsukamoto. Implementasi project ini dibuat ulang untuk kasus penilaian film.

Dokumentasi lebih lengkap:

- `fuzzy-sebelum-implementasi.md`
- `fuzzy-implementasi-kode.md`
