import FormLangkah from "@/components/FormLangkah";
import TemaA from "@/components/TemaA";
import { Judul } from "@/components/isian";
import { model } from "@/lib/model";

const fmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const persen = (x: number) => `${fmt.format(x * 100)}%`;
const dariSeratus = (x: number) => Math.round(x * 100);

export default function Beranda() {
  const m = model.metrik_10_pengulangan;
  const ketepatan = [
    { angka: dariSeratus(m.recall), teks: "pelanggan yang benar-benar berhenti berhasil dikenali" },
    { angka: dariSeratus(m.precision), teks: "pelanggan yang ditandai berisiko memang benar-benar berhenti" },
    { angka: dariSeratus(m.akurasi), teks: "tebakan secara keseluruhan sesuai dengan kenyataan" },
  ];
  return (
    <TemaA>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
        <Judul keterangan="Isi data seorang pelanggan layanan telekomunikasi langkah demi langkah. Peluang pelanggan berhenti berlangganan dan alasannya muncul setelah semua langkah selesai." />

        {!model.kelayakan.lolos && (
          <div role="alert" className="mb-6 rounded-kartu bg-risiko-latar px-5 py-4 text-sm text-risiko">
            <p className="font-bold">Ketepatan model belum memenuhi target penelitian</p>
            <p className="mt-1">Gunakan hasil pengecekan dengan hati-hati.</p>
          </div>
        )}

        <FormLangkah />

        {/* Bagian ketepatan model: tertutup secara bawaan, dibuka bila pengguna ingin tahu */}
        <details className="group mt-10 border-t border-garis-kuat pt-8">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
            <span>
              <h2 className="font-judul text-xl font-semibold">Seberapa tepat hasil pengecekan ini</h2>
              <span className="mt-1 block text-sm text-teks-2">Berdasarkan pengujian pada data pelanggan yang hasil akhirnya sudah diketahui.</span>
            </span>
            <span className="mt-1 flex shrink-0 items-center gap-1.5 text-sm text-aksen">
              <span className="group-open:hidden">Tampilkan</span>
              <span className="hidden group-open:inline">Sembunyikan</span>
              <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 transition-transform duration-200 ease-out group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 6l4 4 4-4" /></svg>
            </span>
          </summary>
          <dl className="mt-6 grid gap-6 sm:grid-cols-3">
            {ketepatan.map((k) => (
              <div key={k.teks} className="border-l-2 border-aksen pl-4">
                <dt className="sr-only">{k.teks}</dt>
                <dd className="font-angka text-4xl font-semibold tabular-nums">
                  {k.angka}
                  <span className="ml-2 font-sans text-base font-normal text-teks-3">dari 100</span>
                </dd>
                <p className="mt-1 text-sm text-teks-2">{k.teks}</p>
              </div>
            ))}
          </dl>
          <details className="mt-6 text-sm text-teks-2">
            <summary className="cursor-pointer hover:text-teks">Detail teknis model</summary>
            <dl className="mt-3 grid gap-x-6 gap-y-1 font-mono text-xs sm:grid-cols-2">
              <div><dt className="inline text-teks-3">Metode </dt><dd className="inline">{model.skenario}, {model.nama_skenario}</dd></div>
              <div><dt className="inline text-teks-3">F1-score kelas churn </dt><dd className="inline">{persen(m.f1)}</dd></div>
              <div><dt className="inline text-teks-3">ROC-AUC </dt><dd className="inline">{persen(m.roc_auc)}</dd></div>
              <div><dt className="inline text-teks-3">Recall </dt><dd className="inline">{persen(m.recall)}</dd></div>
              <div><dt className="inline text-teks-3">Precision </dt><dd className="inline">{persen(m.precision)}</dd></div>
              <div><dt className="inline text-teks-3">Akurasi </dt><dd className="inline">{persen(m.akurasi)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-teks-3">
              Rata-rata 10 kali pengujian dengan 30% data uji. Model Naive Bayes diekspor dari notebook eksperimen
              (putaran {model.kelayakan.putaran}), dengan batas keputusan peluang 50% atau lebih dianggap berisiko.
            </p>
          </details>
        </details>

        <footer className="mt-10 text-xs text-teks-3">Prototipe penelitian skripsi, model Naive Bayes skenario {model.skenario}</footer>
      </main>
    </TemaA>
  );
}
