# Dokumentasi Logika Fuzzy Sebelum Implementasi Kode

Dokumen ini menjelaskan rancangan logika fuzzy metode Tsukamoto sebelum diterjemahkan menjadi kode program.

## 1. Tujuan Perhitungan

Tujuan sistem adalah menghitung rating akhir film berdasarkan penilaian pengguna.

Input dari pengguna:

```text
Cerita
Akting
Visual
Audio
Kesan
```

Setiap input bernilai:

```text
1.0 sampai 5.0
```

Output sistem:

```text
Rating akhir film 1.0 sampai 5.0
```

## 2. Variabel Input

Variabel input yang digunakan:

| No | Variabel | Penjelasan |
| ---: | --- | --- |
| 1 | Cerita | Menilai alur, konflik, dan konsistensi plot. |
| 2 | Akting | Menilai pemeranan, ekspresi, dan chemistry pemain. |
| 3 | Visual | Menilai sinematografi, warna, efek, dan tampilan film. |
| 4 | Audio | Menilai musik, efek suara, dan kejernihan dialog. |
| 5 | Kesan | Menilai kepuasan dan kesan keseluruhan penonton. |

Pada versi Tsukamoto murni ini semua variabel diperlakukan sama.

Artinya:

```text
tidak ada bobot
tidak ada penalti
tidak ada batas maksimum khusus
```

## 3. Semesta Pembicaraan

Semesta pembicaraan input dan output:

```text
[1, 5]
```

Artinya nilai terkecil adalah 1 dan nilai terbesar adalah 5.

## 4. Himpunan Fuzzy Input

Setiap variabel input memiliki 5 himpunan fuzzy:

| Himpunan | Titik Utama |
| --- | ---: |
| Sangat Rendah | 1 |
| Rendah | 2 |
| Sedang | 3 |
| Tinggi | 4 |
| Sangat Tinggi | 5 |

Nilai input boleh desimal, misalnya:

```text
3.7
```

Dengan nilai desimal, satu input bisa masuk ke dua himpunan fuzzy sekaligus.

Contoh:

```text
Input 3.7
Sedang = 0.3
Tinggi = 0.7
```

## 5. Fungsi Keanggotaan Input

Fungsi keanggotaan dibuat dengan bentuk bahu dan segitiga sederhana.

### Sangat Rendah

```text
mu_sangat_rendah(x) = 1, jika x <= 1
mu_sangat_rendah(x) = 0, jika x >= 2
mu_sangat_rendah(x) = 2 - x, jika 1 < x < 2
```

### Rendah

```text
mu_rendah(x) = 1 - |x - 2|
```

Nilainya dibatasi antara 0 dan 1.

### Sedang

```text
mu_sedang(x) = 1 - |x - 3|
```

Nilainya dibatasi antara 0 dan 1.

### Tinggi

```text
mu_tinggi(x) = 1 - |x - 4|
```

Nilainya dibatasi antara 0 dan 1.

### Sangat Tinggi

```text
mu_sangat_tinggi(x) = 0, jika x <= 4
mu_sangat_tinggi(x) = 1, jika x >= 5
mu_sangat_tinggi(x) = x - 4, jika 4 < x < 5
```

## 6. Basis Aturan

Aturan fuzzy berbentuk:

```text
IF kondisi input THEN kondisi output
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

Karena terdapat 5 input dan setiap input memiliki 5 himpunan fuzzy, jumlah kemungkinan aturan:

```text
5^5 = 3125 aturan
```

Aturan tidak perlu ditulis satu per satu secara manual. Aturan dapat dibentuk dari kombinasi semua himpunan fuzzy.

## 7. Perhitungan Alpha

Alpha adalah kekuatan atau derajat kebenaran aturan.

Karena aturan menggunakan operator AND, alpha dihitung dengan nilai minimum:

```text
alpha = min(mu_1, mu_2, mu_3, mu_4, mu_5)
```

Jika:

```text
alpha = 0
```

maka aturan tidak aktif.

Jika:

```text
alpha > 0
```

maka aturan aktif dan digunakan dalam perhitungan.

## 8. Menentukan Konsekuen Output

Setiap label fuzzy input memiliki skor:

| Label Input | Skor |
| --- | ---: |
| Sangat Rendah | 1 |
| Rendah | 2 |
| Sedang | 3 |
| Tinggi | 4 |
| Sangat Tinggi | 5 |

Skor aturan dihitung dari rata-rata skor label pada aturan:

```text
skor_aturan = jumlah_skor_label / jumlah_input
```

Contoh:

```text
Cerita Tinggi = 4
Akting Tinggi = 4
Visual Sedang = 3
Audio Tinggi = 4
Kesan Sangat Tinggi = 5
```

Maka:

```text
skor_aturan = (4 + 4 + 3 + 4 + 5) / 5
skor_aturan = 4
```

Jika skor aturan 4, maka konsekuennya:

```text
Rating Bagus
```

Kategori konsekuen:

| Skor Aturan | Konsekuen |
| --- | --- |
| < 1.5 | Rating Sangat Kurang |
| < 2.5 | Rating Kurang |
| < 3.5 | Rating Cukup |
| < 4.5 | Rating Bagus |
| >= 4.5 | Rating Sangat Bagus |

## 9. Fungsi Output Monoton

Dalam metode Tsukamoto, konsekuen output harus memiliki fungsi monoton agar nilai `z` dapat dicari dari alpha.

Fungsi output yang digunakan:

| Konsekuen | Rumus z |
| --- | --- |
| Rating Sangat Kurang | z = 2 - alpha |
| Rating Kurang | z = 3 - alpha |
| Rating Cukup | z = 2.5 + 0.5 * alpha |
| Rating Bagus | z = 3 + alpha |
| Rating Sangat Bagus | z = 4 + alpha |

Contoh:

```text
alpha = 1
konsekuen = Rating Bagus
z = 3 + alpha
z = 4
```

## 10. Defuzzifikasi

Setelah semua aturan aktif menghasilkan alpha dan z, rating akhir dihitung dengan:

```text
Z = sum(alpha_i * z_i) / sum(alpha_i)
```

Keterangan:

```text
Z = rating akhir
alpha_i = kekuatan aturan ke-i
z_i = output crisp aturan ke-i
```

## 11. Contoh Alur Perhitungan

Input:

```text
Cerita = 4
Akting = 4
Visual = 4
Audio = 4
Kesan = 4
```

Fuzzifikasi:

```text
Semua input masuk ke himpunan Tinggi dengan derajat 1
```

Aturan aktif:

```text
IF semua kriteria Tinggi THEN Rating Bagus
```

Alpha:

```text
alpha = min(1, 1, 1, 1, 1)
alpha = 1
```

z:

```text
z = 3 + alpha
z = 4
```

Rating akhir:

```text
Z = 4
```

## 12. Kesimpulan Rancangan

Rancangan logika fuzzy sebelum implementasi kode adalah:

```text
1. Tentukan input.
2. Tentukan himpunan fuzzy.
3. Hitung derajat keanggotaan.
4. Bentuk aturan IF-THEN.
5. Hitung alpha dengan operator minimum.
6. Tentukan konsekuen output.
7. Hitung z dari fungsi output monoton.
8. Hitung rating akhir dengan defuzzifikasi Tsukamoto.
```
