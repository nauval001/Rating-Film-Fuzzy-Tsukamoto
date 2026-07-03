# Dokumentasi Implementasi Logika Fuzzy ke Kode

Dokumen ini menjelaskan bagaimana rancangan logika fuzzy metode Tsukamoto diterapkan ke dalam kode project.

File utama yang berisi logika fuzzy:

```text
app.js
```

## 1. Variabel Input di Kode

Variabel input didefinisikan di:

```js
const criteria = [...]
```

Isinya:

```js
const criteria = [
  {
    id: "cerita",
    label: "Cerita",
    description: "alur, konflik, dan konsistensi plot",
  },
  ...
];
```

Fungsi bagian ini:

```text
menentukan kriteria apa saja yang akan dinilai pengguna
```

Pada versi Tsukamoto murni ini tidak ada bobot dan tidak ada penalti di `criteria`.

## 2. Himpunan Fuzzy di Kode

Himpunan fuzzy didefinisikan di:

```js
const fuzzyLabels = {
  sangatRendah: { label: "Sangat Rendah", score: 1 },
  rendah: { label: "Rendah", score: 2 },
  sedang: { label: "Sedang", score: 3 },
  tinggi: { label: "Tinggi", score: 4 },
  sangatTinggi: { label: "Sangat Tinggi", score: 5 },
};
```

Fungsi bagian ini:

```text
menentukan nama himpunan fuzzy dan skor masing-masing himpunan
```

Skor digunakan untuk menentukan konsekuen aturan.

## 3. Input Angka dari Pengguna

Input rating dibuat di:

```js
function createCriteriaInputs()
```

Bagian input:

```html
<input type="number" min="1" max="5" step="0.1" value="3.0" />
```

Artinya pengguna dapat mengisi:

```text
1.0 sampai 5.0
```

dengan nilai desimal seperti:

```text
2.5
3.7
4.2
```

Nilai input dibatasi oleh:

```js
function normalizeRatingInput(value)
```

Fungsinya:

```text
jika nilai kurang dari 1, dikembalikan ke 1
jika nilai lebih dari 5, dikembalikan ke 5
```

## 4. Fuzzifikasi di Kode

Fuzzifikasi dilakukan oleh:

```js
function getMembership(value)
```

Kode ini menghitung derajat keanggotaan:

```js
const sangatRendah = value <= 1 ? 1 : value >= 2 ? 0 : 2 - value;
const rendah = 1 - Math.abs(value - 2);
const sedang = 1 - Math.abs(value - 3);
const tinggi = 1 - Math.abs(value - 4);
const sangatTinggi = value <= 4 ? 0 : value >= 5 ? 1 : value - 4;
```

Lalu semua nilai dibatasi antara 0 dan 1:

```js
return {
  sangatRendah: clamp(sangatRendah, 0, 1),
  rendah: clamp(rendah, 0, 1),
  sedang: clamp(sedang, 0, 1),
  tinggi: clamp(tinggi, 0, 1),
  sangatTinggi: clamp(sangatTinggi, 0, 1),
};
```

Contoh:

```text
getMembership(3.7)
```

menghasilkan:

```text
Sedang = 0.3
Tinggi = 0.7
```

## 5. Pembentukan Aturan di Kode

Aturan dibentuk oleh:

```js
function buildActiveRules(memberships)
```

Fungsi ini melakukan kombinasi semua himpunan fuzzy untuk semua kriteria.

Karena:

```text
5 kriteria
5 himpunan fuzzy
```

maka jumlah kemungkinan aturan:

```text
5^5 = 3125
```

Di dalam fungsi ini ada fungsi rekursif:

```js
function visit(index, selectedLabels, alphaValues)
```

Fungsi rekursif digunakan agar kode dapat membentuk kombinasi aturan secara otomatis.

## 6. Perhitungan Alpha di Kode

Alpha dihitung di dalam `buildActiveRules()`:

```js
const alpha = Math.min(...alphaValues);
```

Ini sesuai teori:

```text
alpha = min(mu_1, mu_2, mu_3, mu_4, mu_5)
```

Jika alpha bernilai 0:

```js
if (alpha <= 0) {
  return;
}
```

Artinya aturan tidak aktif dan tidak digunakan.

## 7. Menentukan Konsekuen di Kode

Konsekuen ditentukan oleh:

```js
function getConsequent(ruleScore)
```

Isi logikanya:

```js
if (ruleScore < 1.5) return "sangatKurang";
if (ruleScore < 2.5) return "kurang";
if (ruleScore < 3.5) return "cukup";
if (ruleScore < 4.5) return "bagus";
return "sangatBagus";
```

Artinya:

```text
skor aturan rendah -> Rating Kurang
skor aturan sedang -> Rating Cukup
skor aturan tinggi -> Rating Bagus
```

## 8. Menghitung z di Kode

Nilai z dihitung oleh:

```js
function getCrispOutput(alpha, consequent)
```

Kode:

```js
if (consequent === "sangatKurang") {
  return 2 - alpha;
}

if (consequent === "kurang") {
  return 3 - alpha;
}

if (consequent === "cukup") {
  return 2.5 + 0.5 * alpha;
}

if (consequent === "bagus") {
  return 3 + alpha;
}

return 4 + alpha;
```

Bagian ini adalah penerapan fungsi output monoton Tsukamoto.

Contoh:

```text
alpha = 1
consequent = bagus
z = 3 + 1
z = 4
```

## 9. Evaluasi Satu Aturan

Satu aturan dievaluasi oleh:

```js
function getRuleEvaluation(selectedLabels, alpha)
```

Fungsi ini menghitung:

```text
ruleScore
consequent
z
```

Kode utama:

```js
const ruleScore =
  selectedLabels.reduce((sum, { key }) => sum + fuzzyLabels[key].score, 0) /
  selectedLabels.length;

const consequent = getConsequent(ruleScore);
const z = getCrispOutput(alpha, consequent);
```

Hasilnya dikembalikan sebagai object:

```js
return {
  ruleScore,
  consequent,
  z: clamp(getCrispOutput(alpha, consequent), 1, 5),
};
```

## 10. Defuzzifikasi di Kode

Defuzzifikasi dilakukan di:

```js
function calculate(values)
```

Langkahnya:

1. Hitung membership.
2. Bentuk aturan aktif.
3. Hitung total alpha.
4. Hitung total alpha dikali z.
5. Hitung rating akhir.

Kode:

```js
const totalAlpha = rules.reduce((sum, rule) => sum + rule.alpha, 0);
const weightedOutput = rules.reduce((sum, rule) => sum + rule.alpha * rule.z, 0);
const rating = totalAlpha > 0 ? weightedOutput / totalAlpha : 0;
```

Sesuai rumus:

```text
Z = sum(alpha_i * z_i) / sum(alpha_i)
```

## 11. Menampilkan Hasil ke Website

Setelah perhitungan selesai, hasil ditampilkan oleh:

```js
function updateApp()
```

Fungsi ini:

```text
mengambil input pengguna
menghitung hasil fuzzy
menampilkan rating akhir
menampilkan derajat keanggotaan
menampilkan aturan dominan
menampilkan log perhitungan
```

## 12. Tabel Derajat Keanggotaan

Tabel derajat keanggotaan ditampilkan oleh:

```js
function renderMembershipTable(memberships)
```

Tabel ini membantu melihat hasil fuzzifikasi setiap input.

Contoh:

```text
Input 3.7
Sedang = 0.30
Tinggi = 0.70
```

## 13. Aturan Dominan

Aturan dominan ditampilkan oleh:

```js
function renderRules(rules)
```

Yang ditampilkan:

```text
kalimat aturan
alpha
z
skor aturan
```

Kalimat aturan dibuat oleh:

```js
function getRuleSentence(rule)
```

## 14. Log Perhitungan

Log perhitungan ditampilkan oleh:

```js
function renderInferenceLog(values, result)
```

Bagian ini menampilkan:

```text
1. Input
2. Fuzzifikasi
3. Inferensi aturan
4. Defuzzifikasi
```

Tujuannya agar proses Tsukamoto dapat dipelajari langsung dari website.

## 15. Pemetaan Singkat Teori ke Kode

| Teori | Kode |
| --- | --- |
| Input | `criteria` |
| Himpunan fuzzy | `fuzzyLabels` |
| Fuzzifikasi | `getMembership(value)` |
| Aturan | `buildActiveRules(memberships)` |
| Alpha | `Math.min(...alphaValues)` |
| Konsekuen | `getConsequent(ruleScore)` |
| z | `getCrispOutput(alpha, consequent)` |
| Evaluasi aturan | `getRuleEvaluation(selectedLabels, alpha)` |
| Defuzzifikasi | `calculate(values)` |
| Tampilan log | `renderInferenceLog(values, result)` |

## 16. Kesimpulan Implementasi

Implementasi kode mengikuti alur Tsukamoto:

```text
input pengguna
-> getMembership()
-> buildActiveRules()
-> alpha
-> getConsequent()
-> getCrispOutput()
-> calculate()
-> rating akhir
```

Dengan pemisahan fungsi seperti ini, bagian teori fuzzy dan bagian tampilan website lebih mudah dipahami.
