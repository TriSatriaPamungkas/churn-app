# Prototipe Prediksi Customer Churn (Next.js)

Prototipe ini adalah bagian **Deployment** (CRISP-DM) dari skripsi *Analisis Prediksi Customer Churn Menggunakan
Algoritma Naive Bayes dan Evaluasi Penanganan Data Campuran pada Data Telekomunikasi*. Aplikasi hanya menerima
input satu pelanggan lewat form. Aplikasi sengaja tidak menyediakan unggah dataset karena dataset dan model sudah tetap.

## Arsitektur: Colab → JSON → Next.js

```
Google Colab (eksperimen_churn.ipynb)          Next.js (folder ini)
─────────────────────────────────────          ────────────────────────────────────────
1. Latih 6 skenario, 10× pengulangan
2. Cek gerbang kelayakan G1–G3
3. Ekspor parameter model terbaik    ──JSON──▶  model/model_terbaik.json
   + 50 sampel uji (proba sklearn)   ──JSON──▶  model/sampel_uji.json
                                                src/lib/naiveBayes.ts  → hitung prediksi + faktor penjelas
                                                src/lib/teks.ts        → label & terjemahan bahasa awam
                                                tests/ (npm run test)  → gerbang G4 (kesetaraan)
                                                src/app/api/predict    → API POST
                                                src/app/page.tsx       → form 3 langkah + hasil
```

Tidak ada server Colab yang perlu tetap menyala. Colab cukup dijalankan saat model dilatih ulang. Setelah itu
seluruh perhitungan prediksi dilakukan aplikasi Next.js dari parameter di JSON.

## Yang perlu ada agar Colab dan Next.js terhubung

**Di Google Colab (sudah tersedia di notebook):**
1. Sel instalasi `imbalanced-learn` (belum terpasang bawaan di Colab).
2. Sel `drive.mount()` dengan dataset di `MyDrive/Skripsi/IBM-Telco_customer_churn.csv`
   (jika tidak memakai Drive, notebook meminta unggah manual).
3. Sel ekspor yang menulis `model_terbaik.json` dengan skema tetap (`versi_skema: 1`) beserta status gerbang
   kelayakan, lalu mengunduhnya otomatis (`files.download`).
4. Sel ekspor `sampel_uji.json` (50 baris data uji + probabilitas scikit-learn) untuk uji kesetaraan.

**Di Next.js (sudah tersedia di folder ini):**
1. Folder `model/` sebagai tempat kedua file JSON.
2. `src/lib/naiveBayes.ts`: port rumus GaussianNB, CategoricalNB, KBinsDiscretizer, dan Mixed Naive Bayes.
3. Validasi skema saat aplikasi dimuat (versi skema, 19 nama fitur, parameter). JSON yang tidak sesuai
   akan menggagalkan build.
4. `tests/naiveBayes.test.ts`: gerbang **G4**. Selisih probabilitas TypeScript vs scikit-learn harus < 1e-6
   dan semua label harus sama. Hasilnya ditulis ke `model/hasil_uji_g4.json`.

## Cara memperbarui model dari Colab

1. Buka `eksperimen_churn.ipynb` di Google Colab, lalu pilih **Runtime → Run all**.
2. Unduh `model_terbaik.json` dan `sampel_uji.json` (otomatis terunduh di akhir notebook).
3. Timpa kedua file di folder `model/`.
4. Jalankan:
   ```
   npm install
   npm run test    # gerbang G4 harus lolos
   npm run build
   npm run start   # buka http://localhost:3000
   ```

## API

`POST /api/predict` dengan body JSON berisi 19 fitur, misalnya:

```json
{ "Tenure Months": 2, "Monthly Charges": 70.7, "Total Charges": 151.65, "Gender": "Female",
  "Senior Citizen": "No", "Partner": "No", "Dependents": "Yes", "Phone Service": "Yes",
  "Multiple Lines": "No", "Internet Service": "Fiber optic", "Online Security": "No",
  "Online Backup": "No", "Device Protection": "No", "Tech Support": "No", "Streaming TV": "No",
  "Streaming Movies": "No", "Contract": "Month-to-month", "Paperless Billing": "Yes",
  "Payment Method": "Electronic check" }
```

Respons: `probaChurn`, `churn` (ambang 0,5), `label`, `faktor` (kontribusi tiap fitur, positif = mendorong
ke churn), `skenario`, dan `layak`.

## Pengembangan lanjutan (opsional)

Pembaruan model dapat diotomatiskan: sel terakhir di Colab mendorong (*push*) JSON ke repositori GitHub, lalu
Vercel melakukan build dan deploy ulang. Tes G4 dijalankan sebagai langkah build.
