"use client";
// Komponen isian form dan panel hasil yang dipakai halaman utama (form langkah demi langkah).
// Prediksi dihitung langsung di peramban dengan modul yang sama dengan API (naiveBayes.ts), sehingga hasilnya identik.

import { useMemo, useState } from "react";
import { model } from "@/lib/model";
import { jelaskan, prediksi, type Faktor } from "@/lib/naiveBayes";
import { BANTUAN, FITUR_INTERNET, LABEL, NAMA_SINGKAT, tampilNilai } from "@/lib/teks";

export const FITUR = model.fitur;
const PETA = Object.fromEntries(FITUR.map((f) => [f.nama, f]));
export const kategori = (nama: string) => {
  const f = PETA[nama];
  return f && f.tipe === "kategorikal" ? f.kategori : [];
};

export type Nilai = Record<string, string>;
export type Hasil = { probaChurn: number; churn: boolean; faktor: Faktor[] };

/** Isian kosong untuk semua fitur: pengguna harus menjawab sendiri, tidak ada jawaban yang diisikan diam-diam. */
export const KOSONG: Nilai = Object.fromEntries(FITUR.map((f) => [f.nama, ""]));

export function useIsian(awal: Nilai = KOSONG) {
  const [nilai, setNilai] = useState<Nilai>(awal);
  const [totalManual, setTotalManual] = useState(false);

  function hitungTotal(n: Nilai) {
    if (n["Tenure Months"] === "" || n["Monthly Charges"] === "") return "";
    const t = Number(n["Tenure Months"]) * Number(n["Monthly Charges"]);
    return Number.isFinite(t) ? String(Math.round(t * 100) / 100) : "";
  }

  function ubah(nama: string, v: string) {
    setNilai((lama) => {
      const n = { ...lama, [nama]: v };
      // Aturan yang sama dengan pengodean ulang putaran 2: tanpa internet berarti semua layanan tambahan "Tidak"
      if (nama === "Internet Service" && v === "No") FITUR_INTERNET.forEach((f) => (n[f] = "No"));
      // Daftar centang: layanan yang tidak dicentang berarti "Tidak"
      if (nama === "Internet Service" && v !== "No") FITUR_INTERNET.forEach((f) => (n[f] = n[f] === "" ? "No" : n[f]));
      if (nama === "Phone Service" && v === "No") n["Multiple Lines"] = "No";
      if (nama === "Phone Service" && v === "Yes" && lama["Phone Service"] === "No") n["Multiple Lines"] = "";
      if (!totalManual && (nama === "Tenure Months" || nama === "Monthly Charges")) n["Total Charges"] = hitungTotal(n);
      return n;
    });
  }

  function aturTotalManual(manual: boolean) {
    setTotalManual(manual);
    if (!manual) setNilai((n) => ({ ...n, "Total Charges": hitungTotal(n) }));
  }

  const terisi = (nama: string) => nilai[nama] !== "" && !(PETA[nama]?.tipe === "numerik" && !(Number(nilai[nama]) >= 0));
  const jumlahTerisi = FITUR.filter((f) => terisi(f.nama)).length;
  const lengkap = jumlahTerisi === FITUR.length;

  const hasil = useMemo<Hasil | null>(() => {
    if (!lengkap) return null;
    try {
      const h = prediksi(model, nilai);
      return { probaChurn: h.probaChurn, churn: h.churn, faktor: jelaskan(model, nilai) };
    } catch {
      return null;
    }
  }, [nilai, lengkap]);

  return { nilai, setNilai, ubah, terisi, jumlahTerisi, lengkap, hasil, totalManual, aturTotalManual };
}
export type Isian = ReturnType<typeof useIsian>;

const idDari = (nama: string) => `f-${nama.replace(/\s+/g, "-")}`;

/** Satu pertanyaan pilihan (tombol). */
export function Pilihan({ isian, nama, kolom, salah }: { isian: Isian; nama: string; kolom?: 1 | 2 | 3; salah?: boolean }) {
  const opsi = kategori(nama);
  const id = idDari(nama);
  const grid = kolom === 1 ? "grid-cols-1" : kolom === 3 ? "grid-cols-1 sm:grid-cols-3" : opsi.length > 3 ? "grid-cols-1 sm:grid-cols-2" : opsi.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2";
  return (
    <fieldset id={id} className="scroll-mt-24" aria-describedby={salah ? `${id}-galat` : BANTUAN[nama] ? `${id}-bantu` : undefined}>
      <legend className="mb-2 text-[15px] font-medium">{LABEL[nama]}</legend>
      <div className={`grid gap-2 ${grid}`}>
        {opsi.map((v) => {
          const aktif = isian.nilai[nama] === v;
          return (
            <label
              key={v}
              data-aktif={aktif || undefined} className={`opsi flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors duration-150 ease-out has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-aksen ${
                aktif ? "border-aksen bg-aksen/5 font-medium" : salah ? "border-risiko/60" : "border-garis-kuat hover:bg-naik"
              }`}
            >
              <input type="radio" name={id} value={v} checked={aktif} onChange={() => isian.ubah(nama, v)} className="sr-only" />
              <span aria-hidden className={`opsi-tanda grid h-4 w-4 shrink-0 place-items-center rounded-full border ${aktif ? "border-aksen" : "border-garis-kuat"}`}>
                {aktif && <span className="h-2 w-2 rounded-full bg-aksen" />}
              </span>
              {tampilNilai(nama, v)}
            </label>
          );
        })}
      </div>
      {salah && <p id={`${id}-galat`} className="mt-2 text-xs text-risiko">Pilih salah satu jawaban</p>}
      {!salah && BANTUAN[nama] && <p id={`${id}-bantu`} className="mt-2 text-xs text-teks-3">{BANTUAN[nama]}</p>}
    </fieldset>
  );
}

/** Satu pertanyaan angka (bulan atau dolar). */
export function Angka({ isian, nama, salah }: { isian: Isian; nama: string; salah?: boolean }) {
  const id = idDari(nama);
  const bulan = nama === "Tenure Months";
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[15px] font-medium">{LABEL[nama]}</label>
      <div className={`kotak-isian flex h-11 max-w-xs items-center gap-2 rounded-lg border bg-kartu px-3 focus-within:border-aksen ${salah ? "border-risiko/60" : "border-garis-kuat"}`}>
        {!bulan && <span className="font-mono text-sm text-teks-3">$</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          placeholder={bulan ? "contoh: 12" : "contoh: 70"}
          aria-invalid={salah || undefined}
          aria-describedby={salah ? `${id}-galat` : BANTUAN[nama] ? `${id}-bantu` : undefined}
          value={isian.nilai[nama]}
          onChange={(e) => isian.ubah(nama, e.target.value)}
          className="w-full bg-transparent font-mono text-[15px] tabular-nums outline-none placeholder:text-teks-3/70"
        />
        {bulan && <span className="text-sm text-teks-3">bulan</span>}
      </div>
      {salah && <p id={`${id}-galat`} className="mt-2 text-xs text-risiko">Isi dengan angka 0 atau lebih</p>}
      {!salah && BANTUAN[nama] && <p id={`${id}-bantu`} className="mt-2 text-xs text-teks-3">{BANTUAN[nama]}</p>}
    </div>
  );
}

/** Total yang sudah dibayar: dihitung otomatis, bisa diisi sendiri jika diketahui. */
export function Total({ isian }: { isian: Isian }) {
  const t = isian.nilai["Total Charges"];
  if (isian.totalManual)
    return (
      <div>
        <Angka isian={isian} nama="Total Charges" />
        <button type="button" onClick={() => isian.aturTotalManual(false)} className="mt-2 text-xs text-aksen underline-offset-2 hover:underline">
          Hitung otomatis saja
        </button>
      </div>
    );
  return (
    <div className="kotak-total rounded-lg bg-naik px-4 py-3 text-sm">
      <p className="text-teks-2">{LABEL["Total Charges"]}</p>
      <p className="mt-1 font-mono tabular-nums">{t === "" ? "Terisi otomatis setelah lama berlangganan dan tagihan diisi" : `± ${tampilNilai("Total Charges", t)}`}</p>
      <p className="mt-1 text-xs text-teks-3">
        Lama berlangganan × tagihan per bulan.{" "}
        <button type="button" onClick={() => isian.aturTotalManual(true)} className="text-aksen underline-offset-2 hover:underline">
          Isi sendiri
        </button>
      </p>
    </div>
  );
}

/** Layanan tambahan internet sebagai daftar centang: lebih cepat daripada enam pertanyaan Ya/Tidak. */
export function LayananTambahan({ isian }: { isian: Isian }) {
  const tanpaInternet = isian.nilai["Internet Service"] === "No";
  return (
    <fieldset disabled={tanpaInternet}>
      <legend className="mb-1 text-[15px] font-medium">Layanan tambahan internet yang dipakai</legend>
      <p className="mb-3 text-xs text-teks-3">
        {tanpaInternet ? "Tidak berlangganan internet, jadi semua layanan tambahan otomatis \"Tidak\"." : "Centang yang dipakai. Yang tidak dicentang dianggap tidak dipakai."}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {FITUR_INTERNET.map((nama) => {
          const ya = isian.nilai[nama] === "Yes";
          return (
            <label
              key={nama}
              data-aktif={ya || undefined} className={`opsi flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm transition-colors duration-150 ease-out has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 ${
                ya ? "border-aksen bg-aksen/5" : "border-garis-kuat hover:bg-naik"
              }`}
            >
              <input type="checkbox" checked={ya} onChange={(e) => isian.ubah(nama, e.target.checked ? "Yes" : "No")} className="h-4 w-4 accent-aksen" />
              {NAMA_SINGKAT[nama]}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Urutan pertanyaan: yang paling berpengaruh pada churn (kontrak, lama berlangganan) lebih dulu, data diri terakhir. */
export const KELOMPOK = [
  { judul: "Langganan", keterangan: "Sejak kapan pelanggan berlangganan dan bagaimana ia membayar.", fitur: ["Tenure Months", "Contract", "Payment Method", "Paperless Billing"] },
  { judul: "Layanan", keterangan: "Layanan telepon, internet, dan layanan tambahan yang dipakai.", fitur: ["Phone Service", "Multiple Lines", "Internet Service", ...FITUR_INTERNET] },
  { judul: "Tagihan", keterangan: "Besar tagihan bulanan pelanggan.", fitur: ["Monthly Charges", "Total Charges"] },
  { judul: "Data diri", keterangan: "Data singkat tentang pelanggan.", fitur: ["Gender", "Senior Citizen", "Partner", "Dependents"] },
];

/** Menampilkan semua pertanyaan satu kelompok. `salah` berisi nama isian yang belum dijawab dan perlu ditandai. */
export function IsiKelompok({ isian, fitur, salah = [] }: { isian: Isian; fitur: string[]; salah?: string[] }) {
  return (
    <div className="space-y-6">
      {fitur.map((nama) => {
        if (FITUR_INTERNET.includes(nama)) return nama === FITUR_INTERNET[0] ? <LayananTambahan key="layanan" isian={isian} /> : null;
        if (nama === "Multiple Lines" && isian.nilai["Phone Service"] !== "Yes") return null;
        if (nama === "Total Charges") return <Total key={nama} isian={isian} />;
        if (PETA[nama]?.tipe === "numerik") return <Angka key={nama} isian={isian} nama={nama} salah={salah.includes(nama)} />;
        return <Pilihan key={nama} isian={isian} nama={nama} salah={salah.includes(nama)} />;
      })}
    </div>
  );
}

/** Isian dalam satu kelompok yang belum dijawab (yang tersembunyi karena aturan otomatis sudah terisi sendiri). */
export const belumDijawab = (isian: Isian, fitur: string[]) =>
  fitur.filter((n) => !isian.terisi(n) && !(FITUR_INTERNET.includes(n) && isian.nilai["Internet Service"] === "") && !(n === "Multiple Lines" && isian.nilai["Phone Service"] === "") && !(n === "Total Charges" && !isian.totalManual));

const persen1 = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export function formatPersen(p: number) {
  const x = p * 100;
  if (x < 0.1) return "< 0,1%";
  if (x > 99.9) return "> 99,9%";
  return `${persen1.format(x)}%`;
}

function Alasan({ judul, faktor, maks, warna }: { judul: string; faktor: Faktor[]; maks: number; warna: string }) {
  if (faktor.length === 0) return null;
  return (
    <div>
      <p className="text-sm text-teks-2">{judul}</p>
      <ul className="mt-2 space-y-2">
        {faktor.map((f) => (
          <li key={f.nama} className="grid grid-cols-[minmax(0,1fr)_64px] items-center gap-4 text-sm">
            <span className="truncate">
              <span className="text-teks-3">{NAMA_SINGKAT[f.nama]}: </span>
              {tampilNilai(f.nama, f.nilai)}
            </span>
            <span className="h-1 rounded-full bg-naik" aria-hidden>
              <span className={`block h-1 rounded-full ${warna}`} style={{ width: `${Math.max(8, (100 * Math.abs(f.kontribusi)) / maks)}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Isi hasil prediksi: peluang, keputusan, saran tindakan, dan alasan utama. */
export function IsiHasil({ hasil }: { hasil: Hasil }) {
  const naik = hasil.faktor.filter((f) => f.kontribusi > 0).slice(0, 3);
  const turun = [...hasil.faktor].reverse().filter((f) => f.kontribusi < 0).slice(0, 3);
  const maks = Math.max(...[...naik, ...turun].map((f) => Math.abs(f.kontribusi)), 1e-9);
  const ambang = model.ambang ?? 0.5;
  return (
    <div>
      <p className="text-sm text-teks-2">Peluang berhenti berlangganan</p>
      <p className={`angka-hasil mt-2 font-angka text-6xl font-medium tracking-[-0.03em] tabular-nums ${hasil.churn ? "text-risiko" : "text-aman"}`}>{formatPersen(hasil.probaChurn)}</p>
      <p className="mt-3 text-lg font-medium">{hasil.churn ? "Berisiko berhenti berlangganan" : "Kemungkinan tetap berlangganan"}</p>
      <div className="relative mt-5" role="img" aria-label={`Peluang ${formatPersen(hasil.probaChurn)}, batas keputusan ${ambang * 100}%`}>
        <div className="relative h-2 overflow-hidden rounded-full bg-naik">
          <div className={`h-2 rounded-full ${hasil.churn ? "bg-risiko" : "bg-aman"}`} style={{ width: `${hasil.probaChurn * 100}%` }} />
          <span className="absolute top-0 h-2 w-0.5 -translate-x-1/2 bg-kartu" style={{ left: `${ambang * 100}%` }} aria-hidden />
        </div>
        <div className="relative mt-2 h-4 font-mono text-xs text-teks-3">
          <span className="absolute left-0">0%</span>
          <span className="absolute -translate-x-1/2" style={{ left: `${ambang * 100}%` }}>batas {ambang * 100}%</span>
          <span className="absolute right-0">100%</span>
        </div>
      </div>
      <p className="mt-5 text-sm leading-relaxed text-teks-2">
        {hasil.churn
          ? "Masukkan ke daftar pelanggan yang dihubungi lebih dulu, misalnya tawarkan kontrak lebih panjang atau promo."
          : "Tidak perlu diprioritaskan. Tetap jaga kualitas layanan seperti biasa."}
      </p>
      <hr className="my-5 border-garis" />
      <h3 className="text-sm font-medium">Alasan utama</h3>
      <div className="mt-3 space-y-4">
        <Alasan judul="Menaikkan risiko" faktor={naik} maks={maks} warna="bg-risiko" />
        <Alasan judul="Menurunkan risiko" faktor={turun} maks={maks} warna="bg-aman" />
      </div>
    </div>
  );
}

export function Judul({ keterangan }: { keterangan: string }) {
  return (
    <header className="mb-8 max-w-3xl">
      <h1 className="judul-halaman font-judul text-2xl font-medium tracking-[0.01em] sm:text-3xl">CEK RISIKO PELANGGAN BERHENTI BERLANGGANAN</h1>
      <p className="mt-3 text-teks-2">{keterangan}</p>
    </header>
  );
}
