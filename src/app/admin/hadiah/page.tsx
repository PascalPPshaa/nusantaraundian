"use client";
import { useEffect, useState } from "react";
type H = {
  id: number;
  nama_hadiah: string;
  jumlah_kuota: number;
  urutan_undi: number;
};
export default function Hadiah() {
  const [h, setH] = useState<H[]>([]),
    [nama, setNama] = useState("");
  const load = () =>
    fetch("/api/hadiah")
      .then((r) => r.json())
      .then(setH);
  useEffect(() => {
    load();
  }, []);
  async function add() {
    await fetch("/api/hadiah", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nama_hadiah: nama }),
    });
    setNama("");
    load();
  }
  return (
    <main className="wrap">
      <h1>Hadiah</h1>
      <div className="card">
        <input
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Nama hadiah"
        />
        <button className="btn" onClick={add}>
          Tambah
        </button>
        <ul>
          {h.map((x) => (
            <li key={x.id}>
              {x.nama_hadiah} ({x.jumlah_kuota})
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
