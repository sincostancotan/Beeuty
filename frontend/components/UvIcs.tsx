"use client";
import { useState } from "react";

const uvBand = (v: number) => (v < 3 ? "rendah" : v < 6 ? "sedang" : v < 8 ? "tinggi" : v < 11 ? "sangat tinggi" : "ekstrem"); // WHO UV index categories
const dayName = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("id-ID", { weekday: "short" });

/** 7-day UV forecast for the user's rounded location (Open-Meteo), fetched only when the button is pressed. */
export default function UvIcs() {
  const [uv, setUv] = useState<{ date: string; v: number }[] | null>(null);
  const [msg, setMsg] = useState("");

  function loadUv() {
    setMsg("Mengambil lokasi...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          // Rounded to ~10 km: enough for a UV forecast, and nothing more precise leaves the device.
          const lat = pos.coords.latitude.toFixed(1), lon = pos.coords.longitude.toFixed(1);
          const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=uv_index_max&timezone=auto&forecast_days=7`);
          const j = await r.json();
          setUv((j.daily.time as string[]).map((date, i) => ({ date, v: j.daily.uv_index_max[i] as number })));
          setMsg("");
        } catch {
          setMsg("Gagal mengambil indeks UV. Coba lagi nanti.");
        }
      },
      () => setMsg("Izin lokasi ditolak. Indeks UV tidak bisa diambil."),
      { timeout: 10000 },
    );
  }

  return (
    <section className="card">
      <h2>Indeks UV 7 hari</h2>
      {uv ? (
        <>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Hari</th>{uv.map((u) => <th key={u.date}>{dayName(u.date)}</th>)}</tr></thead>
              <tbody><tr><td>UV maks</td>{uv.map((u) => <td key={u.date}>{u.v.toFixed(0)} <span className="muted">{uvBand(u.v)}</span></td>)}</tr></tbody>
            </table>
          </div>
          <p className="muted">{uv.some((u) => u.v >= 3) ? "Hari dengan UV sedang ke atas: pakai sunscreen dan ulangi tiap 2 jam bila di luar ruangan." : "UV rendah, sunscreen pagi tetap dianjurkan."} Data cuaca: Open-Meteo.com (CC BY 4.0).</p>
        </>
      ) : (
        <p className="muted">Ambil perkiraan UV 7 hari untuk lokasimu. Koordinat dibulatkan (sekitar 10 km) dan dikirim ke Open-Meteo hanya saat kamu menekan tombol.</p>
      )}
      {!uv && <div className="btn-row"><button className="btn" onClick={loadUv}>Lihat indeks UV</button></div>}
      {msg && <p className="muted" role="status">{msg}</p>}
    </section>
  );
}
