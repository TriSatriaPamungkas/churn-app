import { NextResponse } from "next/server";
import { model } from "@/lib/model";
import { prediksi, jelaskan, type InputPelanggan } from "@/lib/naiveBayes";

// POST /api/predict  body: { "Tenure Months": 2, "Contract": "Month-to-month", ... } (19 fitur)
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body harus berupa JSON" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Body harus berupa objek berisi 19 fitur pelanggan" }, { status: 400 });
  }
  try {
    const input = body as InputPelanggan;
    const hasil = prediksi(model, input);
    return NextResponse.json({
      ...hasil,
      faktor: jelaskan(model, input),
      skenario: model.skenario,
      ambang: model.ambang,
      layak: model.kelayakan.lolos,
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 422 });
  }
}
