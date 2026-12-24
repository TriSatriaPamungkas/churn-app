// Gerbang G4: probabilitas dari inferensi TypeScript harus sama dengan scikit-learn (hasil Colab).
// Jalankan: npm run test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { validasiModel, prediksi, jelaskan, type InputPelanggan } from "../src/lib/naiveBayes.ts";

const model = validasiModel(JSON.parse(readFileSync("model/model_terbaik.json", "utf-8")));
const uji = JSON.parse(readFileSync("model/sampel_uji.json", "utf-8")) as {
  skenario: string;
  sampel: { input: InputPelanggan; proba_churn: number; label: number }[];
};
const BATAS = 1e-6;

test("sampel uji berasal dari skenario yang sama dengan model", () => {
  assert.equal(uji.skenario, model.skenario);
  assert.equal(uji.sampel.length, 50);
});

test(`G4: selisih probabilitas TS vs scikit-learn < ${BATAS} dan label identik`, () => {
  let selisihMaks = 0;
  let labelSama = 0;
  for (const s of uji.sampel) {
    const h = prediksi(model, s.input);
    selisihMaks = Math.max(selisihMaks, Math.abs(h.probaChurn - s.proba_churn));
    if (Number(h.churn) === s.label) labelSama++;
  }
  writeFileSync("model/hasil_uji_g4.json", JSON.stringify({
    skenario: model.skenario, jumlah_sampel: uji.sampel.length, selisih_maksimum: selisihMaks,
    label_sama: labelSama, batas: BATAS, lolos: selisihMaks < BATAS && labelSama === uji.sampel.length,
    waktu_uji: new Date().toISOString(),
  }, null, 2));
  console.log(`selisih maksimum = ${selisihMaks.toExponential(3)}, label sama = ${labelSama}/${uji.sampel.length}`);
  assert.ok(selisihMaks < BATAS, `selisih maksimum ${selisihMaks} melebihi batas`);
  assert.equal(labelSama, uji.sampel.length);
});

test("input tidak valid ditolak dengan pesan yang jelas", () => {
  const contoh = { ...uji.sampel[0].input };
  assert.throws(() => prediksi(model, { ...contoh, Contract: "Lifetime" }), /tidak dikenal/);
  assert.throws(() => prediksi(model, { ...contoh, "Monthly Charges": "abc" }), /harus berupa angka/);
  const tanpa = { ...contoh };
  delete tanpa["Tenure Months"];
  assert.throws(() => prediksi(model, tanpa), /belum diisi/);
});

test("kontribusi faktor konsisten dengan probabilitas (sifat aditif Naive Bayes)", () => {
  for (const s of uji.sampel.slice(0, 10)) {
    const faktor = jelaskan(model, s.input);
    const logOdds = faktor.reduce((a, f) => a + f.kontribusi, 0) + model.class_log_prior[1] - model.class_log_prior[0];
    const p = 1 / (1 + Math.exp(-logOdds));
    assert.ok(Math.abs(p - prediksi(model, s.input).probaChurn) < 1e-9);
  }
});

test("JSON dengan fitur berbeda ditolak", () => {
  const rusak = JSON.parse(JSON.stringify(model));
  rusak.fitur = rusak.fitur.slice(1);
  assert.throws(() => validasiModel(rusak), /fitur/);
});
