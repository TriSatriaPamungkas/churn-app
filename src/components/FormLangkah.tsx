"use client";
// Form langkah demi langkah (halaman utama): satu kelompok pertanyaan per layar,
// ada penanda kemajuan, isian kosong tidak bisa dilewati, lalu ringkasan jawaban di samping hasil.

import { useRef, useState } from "react";
import { FITUR_INTERNET, NAMA_SINGKAT, tampilNilai } from "@/lib/teks";
import { IsiHasil, IsiKelompok, KELOMPOK, belumDijawab, useIsian } from "@/components/isian";

const LANGKAH = [...KELOMPOK.map((k) => k.judul), "Hasil"];

export default function FormLangkah() {
  const isian = useIsian();
  const [langkah, setLangkah] = useState(0);
  const [salah, setSalah] = useState<string[]>([]);
  const atas = useRef<HTMLHeadingElement>(null);

  function pindah(ke: number) {
    setSalah([]);
    setLangkah(ke);
    requestAnimationFrame(() => atas.current?.focus());
  }

  function lanjut() {
    const kurang = belumDijawab(isian, KELOMPOK[langkah].fitur);
    if (kurang.length) {
      setSalah(kurang);
      document.getElementById(`f-${kurang[0].replace(/\s+/g, "-")}`)?.scrollIntoView({ block: "center" });
      return;
    }
    pindah(langkah + 1);
  }

  const diHasil = langkah === KELOMPOK.length;
  const salahKini = salah.filter((n) => !isian.terisi(n)); // tanda galat hilang begitu pertanyaan dijawab
  const kelompok = KELOMPOK[langkah];

  return (
    <>
    {/* Penanda kemajuan: lingkaran bernomor yang dihubungkan garis, seperti tahapan pada formulir kertas */}
    <ol className="relative mb-8 grid grid-cols-5" aria-label="Langkah pengisian">
      <span aria-hidden className="absolute left-[10%] right-[10%] top-4 h-px bg-garis-kuat" />
      {LANGKAH.map((l, i) => (
        <li key={l} aria-current={i === langkah ? "step" : undefined} className="relative flex flex-col items-center text-center">
          <span
            className={`grid h-8 w-8 place-items-center rounded-full border font-judul text-sm ${
              i < langkah ? "border-aksen bg-aksen text-pada-aksen" : i === langkah ? "border-aksen bg-kartu text-aksen ring-4 ring-aksen/15" : "border-garis-kuat bg-kanvas text-teks-3"
            }`}
          >
            {i < langkah ? "✓" : i + 1}
          </span>
          <span className={`mt-2 text-xs ${i === langkah ? "font-bold text-teks" : "text-teks-3"}`}>{l}</span>
        </li>
      ))}
    </ol>

    <section className="rounded-kartu border border-garis border-t-4 border-t-aksen bg-kartu p-6 shadow-[0_1px_0_rgba(28,27,25,0.06),0_8px_24px_-12px_rgba(28,27,25,0.18)] sm:p-10">
      <p className="font-mono text-xs text-teks-3">Bagian {langkah + 1} dari {LANGKAH.length}</p>
      <h2 ref={atas} tabIndex={-1} className="mt-1 font-judul text-2xl font-semibold outline-none">
        {diHasil ? "Periksa jawaban dan hasil" : kelompok.judul}
      </h2>
      <p className="mt-1 text-sm text-teks-2">
        {diHasil ? "Hasil dihitung dari semua jawaban di bawah. Pilih Ubah untuk memperbaiki jawaban." : kelompok.keterangan}
      </p>

      {!diHasil && (
        <>
          <div className="mt-6">
            <IsiKelompok isian={isian} fitur={kelompok.fitur} salah={salahKini} />
          </div>
          {salahKini.length > 0 && (
            <p role="alert" className="mt-6 text-sm text-risiko">Masih ada {salahKini.length} pertanyaan yang belum dijawab.</p>
          )}
        </>
      )}

      {diHasil && (
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>{isian.hasil ? <IsiHasil hasil={isian.hasil} /> : <p className="text-sm text-risiko">Data belum lengkap.</p>}</div>
          <div className="space-y-5">
            {KELOMPOK.map((k, i) => (
              <div key={k.judul}>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-medium">{k.judul}</h3>
                  <button type="button" onClick={() => pindah(i)} className="text-sm text-aksen underline-offset-2 hover:underline">
                    Ubah<span className="sr-only"> {k.judul}</span>
                  </button>
                </div>
                <dl className="mt-2 space-y-1 text-sm">
                  {k.fitur
                    .filter((n) => !FITUR_INTERNET.includes(n))
                    .map((n) => (
                      <div key={n} className="flex justify-between gap-4">
                        <dt className="text-teks-3">{NAMA_SINGKAT[n]}</dt>
                        <dd className="text-right">{tampilNilai(n, isian.nilai[n])}</dd>
                      </div>
                    ))}
                  {k.fitur.includes(FITUR_INTERNET[0]) && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-teks-3">Layanan tambahan</dt>
                      <dd className="text-right">
                        {FITUR_INTERNET.filter((n) => isian.nilai[n] === "Yes").map((n) => NAMA_SINGKAT[n]).join(", ") || "Tidak ada"}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between border-t border-garis pt-5">
        <button
          type="button"
          onClick={() => pindah(langkah - 1)}
          className={`h-11 rounded-lg px-4 text-sm text-teks-2 transition-colors duration-150 ease-out hover:bg-naik hover:text-teks ${langkah === 0 ? "invisible" : ""}`}
        >
          Kembali
        </button>
        <span className="font-mono text-xs text-teks-3">Langkah {langkah + 1} dari {LANGKAH.length}</span>
        {diHasil ? (
          <button
            type="button"
            onClick={() => { isian.setNilai(Object.fromEntries(Object.keys(isian.nilai).map((k) => [k, ""]))); isian.aturTotalManual(false); pindah(0); }}
            className="h-11 rounded-lg border border-garis-kuat px-4 text-sm transition-colors duration-150 ease-out hover:bg-naik"
          >
            Cek pelanggan lain
          </button>
        ) : (
          <button
            type="button"
            onClick={lanjut}
            className="h-11 rounded-lg bg-aksen px-5 text-sm font-medium text-pada-aksen transition-[background-color,transform] duration-150 ease-out hover:bg-aksen-tekan active:scale-[0.98]"
          >
            {langkah === KELOMPOK.length - 1 ? "Lihat hasil" : `Lanjut ke ${LANGKAH[langkah + 1]}`}
          </button>
        )}
      </div>
    </section>
    </>
  );
}
