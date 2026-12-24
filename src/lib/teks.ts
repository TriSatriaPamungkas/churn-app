// Teks berbahasa awam untuk antarmuka. Nilai asli dataset (bahasa Inggris) tetap dipakai untuk perhitungan;
// yang diterjemahkan hanya tampilannya.

export const LABEL: Record<string, string> = {
  "Tenure Months": "Sudah berapa lama berlangganan?",
  "Monthly Charges": "Tagihan per bulan",
  "Total Charges": "Total yang sudah dibayar",
  Gender: "Jenis kelamin",
  "Senior Citizen": "Berusia lanjut (65 tahun ke atas)?",
  Partner: "Sudah menikah / punya pasangan?",
  Dependents: "Punya tanggungan (anak/keluarga)?",
  "Phone Service": "Berlangganan telepon rumah?",
  "Multiple Lines": "Punya lebih dari satu nomor telepon?",
  "Internet Service": "Jenis internet yang dipakai",
  "Online Security": "Layanan keamanan online",
  "Online Backup": "Layanan cadangan data online",
  "Device Protection": "Perlindungan perangkat",
  "Tech Support": "Bantuan teknis khusus",
  "Streaming TV": "Layanan TV streaming",
  "Streaming Movies": "Layanan film streaming",
  Contract: "Jenis kontrak",
  "Paperless Billing": "Tagihan dikirim lewat email (tanpa kertas)?",
  "Payment Method": "Cara membayar tagihan",
};

/** Nama singkat untuk daftar faktor pada hasil prediksi. */
export const NAMA_SINGKAT: Record<string, string> = {
  "Tenure Months": "Lama berlangganan",
  "Monthly Charges": "Tagihan per bulan",
  "Total Charges": "Total yang sudah dibayar",
  Gender: "Jenis kelamin",
  "Senior Citizen": "Usia lanjut",
  Partner: "Punya pasangan",
  Dependents: "Punya tanggungan",
  "Phone Service": "Telepon rumah",
  "Multiple Lines": "Lebih dari satu nomor",
  "Internet Service": "Jenis internet",
  "Online Security": "Keamanan online",
  "Online Backup": "Cadangan data online",
  "Device Protection": "Perlindungan perangkat",
  "Tech Support": "Bantuan teknis",
  "Streaming TV": "TV streaming",
  "Streaming Movies": "Film streaming",
  Contract: "Jenis kontrak",
  "Paperless Billing": "Tagihan lewat email",
  "Payment Method": "Cara membayar",
};

export const BANTUAN: Record<string, string> = {
  "Tenure Months": "Dalam bulan. Contoh: 2 tahun = 24 bulan.",
  "Monthly Charges": "Dalam dolar AS, sesuai satuan pada data penelitian.",
  "Internet Service": "Jika tidak berlangganan internet, layanan tambahan internet otomatis diisi \"Tidak\".",
  Contract: "Kontrak bulanan bisa berhenti kapan saja; kontrak tahunan terikat waktu.",
};

const NILAI: Record<string, string> = {
  Yes: "Ya",
  No: "Tidak",
  Female: "Perempuan",
  Male: "Laki-laki",
  DSL: "DSL (lewat kabel telepon)",
  "Fiber optic": "Fiber optik",
  "Month-to-month": "Bulanan (tanpa kontrak)",
  "One year": "Kontrak 1 tahun",
  "Two year": "Kontrak 2 tahun",
  "Bank transfer (automatic)": "Transfer bank otomatis",
  "Credit card (automatic)": "Kartu kredit otomatis",
  "Electronic check": "Cek elektronik",
  "Mailed check": "Cek dikirim lewat pos",
};

export function tampilNilai(fitur: string, nilai: string | number): string {
  if (fitur === "Internet Service" && nilai === "No") return "Tidak berlangganan internet";
  if (fitur === "Tenure Months") return `${nilai} bulan`;
  if (fitur === "Monthly Charges" || fitur === "Total Charges") return `$${Number(nilai).toLocaleString("id-ID")}`;
  return NILAI[String(nilai)] ?? String(nilai);
}

export const FITUR_INTERNET = ["Online Security", "Online Backup", "Device Protection", "Tech Support", "Streaming TV", "Streaming Movies"];

export const LANGKAH: { judul: string; keterangan: string; fitur: string[] }[] = [
  { judul: "Tentang pelanggan", keterangan: "Data diri singkat pelanggan.",
    fitur: ["Gender", "Senior Citizen", "Partner", "Dependents"] },
  { judul: "Langganan dan pembayaran", keterangan: "Lama berlangganan, kontrak, dan tagihan.",
    fitur: ["Tenure Months", "Contract", "Payment Method", "Paperless Billing", "Monthly Charges", "Total Charges"] },
  { judul: "Layanan yang dipakai", keterangan: "Layanan telepon, internet, dan layanan tambahan.",
    fitur: ["Phone Service", "Multiple Lines", "Internet Service", "Online Security", "Online Backup", "Device Protection", "Tech Support", "Streaming TV", "Streaming Movies"] },
];
