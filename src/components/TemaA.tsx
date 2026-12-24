import { Atkinson_Hyperlegible, Source_Serif_4 } from "next/font/google";

// Tema A (formulir layanan): Atkinson Hyperlegible dirancang agar mudah dibaca semua orang,
// judul serif memberi kesan lembar formulir resmi. Token warnanya ada di globals.css (.tema-a).
const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson" });
const serif = Source_Serif_4({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-serif" });

export default function TemaA({ children }: { children: React.ReactNode }) {
  return <div className={`tema-a ${atkinson.variable} ${serif.variable} min-h-screen bg-kanvas font-sans text-teks`}>{children}</div>;
}
