// Inferensi Naive Bayes dari parameter yang diekspor notebook Colab (model_terbaik.json).
// Rumus mengikuti scikit-learn: GaussianNB, CategoricalNB, KBinsDiscretizer (uniform, ordinal),
// dan Mixed Naive Bayes (jumlah log-likelihood kedua distribusi + log prior satu kali).

export type FiturNumerik = { nama: string; tipe: "numerik"; min: number; max: number };
export type FiturKategorikal = { nama: string; tipe: "kategorikal"; kategori: string[] };
export type Fitur = FiturNumerik | FiturKategorikal;

export type ModelNB = {
  versi_skema: number;
  dibuat: string;
  skenario: string;
  nama_skenario: string;
  mode: "gauss" | "disc" | "mixed";
  ambang: number;
  kelas: string[];
  /** Nilai asli yang digabung saat pengodean ulang, misalnya "No internet service" → "No". */
  peta_nilai?: Record<string, string>;
  putaran?: number;
  keterangan_putaran?: string;
  fitur: Fitur[];
  n_bins: number | null;
  tepi_bin: number[][] | null;
  terpilih: number[];
  class_log_prior: number[];
  gaussian: { indeks: number[]; mean: number[][]; var: number[][] } | null;
  categorical: { indeks: number[]; log_prob: number[][][] } | null;
  hiperparameter: Record<string, number>;
  metrik_10_pengulangan: Record<string, number>;
  metrik_model_ekspor: Record<string, number>;
  kelayakan: { G1: boolean; G2: boolean; G3: boolean; lolos: boolean; putaran: number };
};

export type InputPelanggan = Record<string, string | number>;
export type HasilPrediksi = { probaChurn: number; churn: boolean; label: string };

const NAMA_FITUR_WAJIB = [
  "Tenure Months", "Monthly Charges", "Total Charges", "Gender", "Senior Citizen", "Partner", "Dependents",
  "Phone Service", "Multiple Lines", "Internet Service", "Online Security", "Online Backup", "Device Protection",
  "Tech Support", "Streaming TV", "Streaming Movies", "Contract", "Paperless Billing", "Payment Method",
];

/** Memeriksa bahwa JSON hasil ekspor Colab sesuai skema yang dipahami aplikasi. */
export function validasiModel(data: unknown): ModelNB {
  const m = data as ModelNB;
  const salah = (pesan: string): never => {
    throw new Error(`model_terbaik.json tidak valid: ${pesan}`);
  };
  if (!m || typeof m !== "object") salah("bukan objek JSON");
  if (m.versi_skema !== 1) salah(`versi_skema ${m.versi_skema} tidak didukung (harus 1)`);
  if (!["gauss", "disc", "mixed"].includes(m.mode)) salah(`mode '${m.mode}' tidak dikenal`);
  if (!Array.isArray(m.fitur) || m.fitur.map((f) => f.nama).join("|") !== NAMA_FITUR_WAJIB.join("|"))
    salah("daftar atau urutan fitur berbeda dari 19 fitur penelitian");
  if (!Array.isArray(m.class_log_prior) || m.class_log_prior.length !== 2) salah("class_log_prior harus 2 kelas");
  if (m.mode === "disc" && (!m.tepi_bin || m.tepi_bin.length !== 3)) salah("tepi_bin wajib untuk mode disc");
  if (!m.gaussian && !m.categorical) salah("tidak ada parameter gaussian maupun categorical");
  if (m.gaussian && m.gaussian.mean.length !== 2) salah("parameter gaussian harus 2 kelas");
  if (m.categorical && m.categorical.log_prob.length !== m.categorical.indeks.length)
    salah("jumlah tabel log_prob categorical tidak sama dengan indeks");
  return m;
}

/** Sama dengan np.searchsorted(tepi[1:-1], x, side="right") pada KBinsDiscretizer.transform. */
function nomorBin(x: number, tepi: number[]): number {
  const dalam = tepi.slice(1, -1);
  let i = 0;
  while (i < dalam.length && dalam[i] <= x) i++;
  return i;
}

/** Mengubah input pelanggan menjadi vektor 19 angka (numerik apa adanya, kategorikal menjadi kode). */
export function kodekan(model: ModelNB, input: InputPelanggan): number[] {
  return model.fitur.map((f) => {
    const nilai = input[f.nama];
    if (nilai === undefined || nilai === "") throw new Error(`Fitur '${f.nama}' belum diisi`);
    if (f.tipe === "numerik") {
      const x = typeof nilai === "number" ? nilai : Number(String(nilai).replace(",", "."));
      if (!Number.isFinite(x)) throw new Error(`Fitur '${f.nama}' harus berupa angka`);
      if (x < 0) throw new Error(`Fitur '${f.nama}' tidak boleh negatif`);
      return x;
    }
    const teks = String(nilai);
    const kode = f.kategori.indexOf(model.peta_nilai?.[teks] ?? teks);
    if (kode < 0) throw new Error(`Nilai '${nilai}' tidak dikenal untuk fitur '${f.nama}'`);
    return kode;
  });
}

/** Log-likelihood gabungan tiap kelas (sebelum normalisasi). */
export function jointLogLikelihood(model: ModelNB, input: InputPelanggan): number[] {
  const x = kodekan(model, input);
  if (model.mode === "disc" && model.tepi_bin) {
    for (let j = 0; j < model.tepi_bin.length; j++) x[j] = nomorBin(x[j], model.tepi_bin[j]);
  }
  const jll = [...model.class_log_prior];
  for (let c = 0; c < jll.length; c++) {
    if (model.gaussian) {
      const { indeks, mean, var: varians } = model.gaussian;
      let s = 0;
      for (let t = 0; t < indeks.length; t++) {
        const v = varians[c][t];
        const d = x[indeks[t]] - mean[c][t];
        s += -0.5 * Math.log(2 * Math.PI * v) - (0.5 * d * d) / v;
      }
      jll[c] += s;
    }
    if (model.categorical) {
      const { indeks, log_prob } = model.categorical;
      for (let t = 0; t < indeks.length; t++) {
        const kode = x[indeks[t]];
        const tabel = log_prob[t][c];
        if (!Number.isInteger(kode) || kode < 0 || kode >= tabel.length)
          throw new Error(`Kode kategori di luar jangkauan pada fitur ke-${indeks[t]}`);
        jll[c] += tabel[kode];
      }
    }
  }
  return jll;
}

export type Faktor = { nama: string; nilai: string | number; kontribusi: number };

/**
 * Kontribusi tiap fitur terhadap keputusan: log P(x | churn) − log P(x | bertahan).
 * Positif = mendorong ke churn, negatif = mendorong ke bertahan.
 * Jumlah semua kontribusi + selisih log prior = log-odds churn (sifat aditif Naive Bayes).
 */
export function jelaskan(model: ModelNB, input: InputPelanggan): Faktor[] {
  const x = kodekan(model, input);
  if (model.mode === "disc" && model.tepi_bin) {
    for (let j = 0; j < model.tepi_bin.length; j++) x[j] = nomorBin(x[j], model.tepi_bin[j]);
  }
  const hasil: Faktor[] = [];
  if (model.gaussian) {
    const { indeks, mean, var: v } = model.gaussian;
    indeks.forEach((j, t) => {
      const lp = (c: number) => -0.5 * Math.log(2 * Math.PI * v[c][t]) - (0.5 * (x[j] - mean[c][t]) ** 2) / v[c][t];
      hasil.push({ nama: model.fitur[j].nama, nilai: input[model.fitur[j].nama], kontribusi: lp(1) - lp(0) });
    });
  }
  if (model.categorical) {
    const { indeks, log_prob } = model.categorical;
    indeks.forEach((j, t) => {
      const tabel = log_prob[t];
      hasil.push({ nama: model.fitur[j].nama, nilai: input[model.fitur[j].nama], kontribusi: tabel[1][x[j]] - tabel[0][x[j]] });
    });
  }
  return hasil.sort((a, b) => b.kontribusi - a.kontribusi);
}

/** Probabilitas churn (kelas 1) dengan softmax yang stabil secara numerik. */
export function prediksi(model: ModelNB, input: InputPelanggan): HasilPrediksi {
  const jll = jointLogLikelihood(model, input);
  const maks = Math.max(...jll);
  const eksp = jll.map((v) => Math.exp(v - maks));
  const total = eksp.reduce((a, b) => a + b, 0);
  const probaChurn = eksp[1] / total;
  const churn = probaChurn >= model.ambang;
  return { probaChurn, churn, label: model.kelas[churn ? 1 : 0] };
}
