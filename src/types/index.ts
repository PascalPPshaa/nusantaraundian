export type Peserta = {
  id: number;
  nama: string;
  kode_kupon: string | null;
  status: "aktif" | "menang" | "nonaktif";
  created_at: string;
};
export type Pemenang = {
  id: number;
  peserta_id: number;
  nama_peserta: string;
  nama_hadiah: string;
  tanggal_undi: string;
};
