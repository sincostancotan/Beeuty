"use client";
import { useState } from "react";
import { compatibility, parseIngredients, type Compat, type ParseResult } from "@/lib/api";
import { loadProfile } from "@/lib/storage";

const COLOR: Record<string, string> = {
  Cocok: "bg-green-100 border-green-600",
  "Cocok dengan catatan": "bg-yellow-100 border-yellow-600",
  "Kurang disarankan saat ini": "bg-orange-100 border-orange-600",
  Hindari: "bg-red-100 border-red-600",
  "Tidak ada verdict": "bg-neutral-100 border-neutral-500",
};

export default function Cek() {
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [res, setRes] = useState<Compat | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setErr("");
    setRes(null);
    try {
      const pr = await parseIngredients(text);
      setParsed(pr);
      setRes(await compatibility(pr.items.map((i) => i.raw), loadProfile()));
    } catch {
      setErr("Gagal menghubungi API. Pastikan backend jalan di port 8000.");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Cek produk</h1>
      <textarea
        className="h-36 w-full rounded border p-2"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Tempel daftar bahan, mis. Aqua, Glycerin, Niacinamide, Parfum"
      />
      <button disabled={!text.trim() || busy} onClick={run} className="rounded bg-black px-4 py-2 text-white disabled:opacity-40">
        {busy ? "Menghitung..." : "Analisis"}
      </button>
      {err && <p className="text-red-700">{err}</p>}
      {res && (
        <section className="space-y-3">
          <div className={`rounded border-l-4 p-3 ${COLOR[res.verdict] ?? ""}`}>
            <div className="text-xl font-bold">{res.verdict}</div>
            {res.score !== null && <div className="text-sm">Skor {res.score}/100</div>}
            {res.data_kurang && <div className="text-sm">Data kurang: banyak bahan tidak dikenal.</div>}
          </div>
          {res.reasons.length > 0 && (
            <div>
              <h2 className="font-semibold">Alasan</h2>
              <ul className="list-disc pl-5">{res.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </div>
          )}
          {res.info.length > 0 && (
            <div>
              <h2 className="font-semibold">Catatan</h2>
              <ul className="list-disc pl-5 text-sm">{res.info.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </div>
          )}
          {parsed && (
            <details>
              <summary className="cursor-pointer font-semibold">
                Bahan terbaca ({parsed.items.length}, tidak dikenal {parsed.unknown})
              </summary>
              <table className="mt-2 w-full text-sm">
                <tbody>
                  {parsed.items.map((i, k) => (
                    <tr key={k} className="border-t">
                      <td className="py-1">{i.raw}</td>
                      <td>{i.inci}</td>
                      <td className="text-neutral-500">{i.match}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
          <p className="text-xs text-neutral-600">{res.disclaimer}</p>
        </section>
      )}
    </main>
  );
}
