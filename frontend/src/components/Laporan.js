import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Search, Printer, FileText, Filter } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STATUS_CONFIG = {
  menunggu: { label: "Menunggu", className: "bg-yellow-100 text-yellow-700" },
  dipinjam: { label: "Dipinjam", className: "bg-blue-100 text-blue-700" },
  dikembalikan: { label: "Dikembalikan", className: "bg-green-100 text-green-700" },
  ditolak: { label: "Ditolak", className: "bg-red-100 text-red-700" },
};

export default function Laporan() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const printRef = useRef();

  const fetchLaporan = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tanggalMulai) params.append("tanggal_mulai", tanggalMulai);
      if (tanggalAkhir) params.append("tanggal_akhir", tanggalAkhir);
      if (filterStatus && filterStatus !== "semua") params.append("status", filterStatus);
      const { data: result } = await axios.get(`${API}/laporan?${params}`, { withCredentials: true });
      setData(result);
    } catch {
      toast.error("Gagal memuat laporan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLaporan();
  }, []);

  const handleFilter = (e) => {
    e.preventDefault();
    fetchLaporan();
  };

  const handlePrint = () => {
    window.print();
  };

  const totalDipinjam = data.filter(d => d.status === "dipinjam").length;
  const totalDikembalikan = data.filter(d => d.status === "dikembalikan").length;
  const totalMenunggu = data.filter(d => d.status === "menunggu").length;
  const totalDitolak = data.filter(d => d.status === "ditolak").length;

  return (
    <div data-testid="laporan-page">
      {/* Header - no-print */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: "Manrope, sans-serif" }}>
            Laporan Peminjaman
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Rekap data peminjaman barang</p>
        </div>
        <button
          onClick={handlePrint}
          data-testid="btn-print-laporan"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
        >
          <Printer className="w-4 h-4" />
          Cetak / PDF
        </button>
      </div>

      {/* Filter Form - no-print */}
      <div className="no-print bg-white rounded-lg border border-slate-200 shadow-sm p-4 mb-4">
        <form onSubmit={handleFilter} className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Mulai</label>
            <input
              type="date"
              data-testid="input-tgl-mulai"
              value={tanggalMulai}
              onChange={e => setTanggalMulai(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Akhir</label>
            <input
              type="date"
              data-testid="input-tgl-akhir"
              value={tanggalAkhir}
              onChange={e => setTanggalAkhir(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
            <select
              data-testid="filter-status-laporan"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="semua">Semua Status</option>
              <option value="menunggu">Menunggu</option>
              <option value="dipinjam">Dipinjam</option>
              <option value="dikembalikan">Dikembalikan</option>
              <option value="ditolak">Ditolak</option>
            </select>
          </div>
          <button
            type="submit"
            data-testid="btn-filter-laporan"
            className="flex items-center gap-2 bg-slate-700 hover:bg-slate-800 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
          >
            <Filter className="w-4 h-4" />
            Filter
          </button>
        </form>
      </div>

      {/* Print Content */}
      <div ref={printRef} className="print-content">
        {/* Print Header */}
        <div className="print-header hidden print:block mb-6 text-center border-b-2 border-slate-800 pb-4">
          <h1 className="text-xl font-bold text-slate-900" style={{ fontFamily: "Manrope, sans-serif" }}>
            LAPORAN PEMINJAMAN BARANG INVENTARIS
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Sistem Informasi Inventory Berbasis Website
          </p>
          {(tanggalMulai || tanggalAkhir) && (
            <p className="text-sm text-slate-600">
              Periode: {tanggalMulai || "Awal"} s.d. {tanggalAkhir || "Akhir"}
            </p>
          )}
          <p className="text-xs text-slate-500 mt-1">
            Dicetak: {new Date().toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div className="bg-white rounded-lg border border-slate-200 p-4 text-center print:border print:border-slate-300">
            <p className="text-xl font-bold text-slate-900">{data.length}</p>
            <p className="text-xs text-slate-500">Total</p>
          </div>
          <div className="bg-blue-50 rounded-lg border border-blue-100 p-4 text-center print:bg-white print:border print:border-slate-300">
            <p className="text-xl font-bold text-blue-700">{totalDipinjam}</p>
            <p className="text-xs text-blue-600">Dipinjam</p>
          </div>
          <div className="bg-green-50 rounded-lg border border-green-100 p-4 text-center print:bg-white print:border print:border-slate-300">
            <p className="text-xl font-bold text-green-700">{totalDikembalikan}</p>
            <p className="text-xs text-green-600">Dikembalikan</p>
          </div>
          <div className="bg-yellow-50 rounded-lg border border-yellow-100 p-4 text-center print:bg-white print:border print:border-slate-300">
            <p className="text-xl font-bold text-yellow-700">{totalMenunggu}</p>
            <p className="text-xs text-yellow-600">Menunggu</p>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-16 no-print">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : data.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400 no-print">
                <FileText className="w-12 h-12 mb-2 opacity-30" />
                <p className="text-sm">Tidak ada data laporan</p>
                <p className="text-xs mt-1">Coba ubah filter pencarian</p>
              </div>
            ) : (
              <table className="w-full text-sm" data-testid="tabel-laporan">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 print:bg-slate-200">
                    <th className="text-left px-3 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">No</th>
                    <th className="text-left px-3 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">Peminjam</th>
                    <th className="text-left px-3 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">Barang</th>
                    <th className="text-left px-3 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">Jml</th>
                    <th className="text-left px-3 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">Tgl Pinjam</th>
                    <th className="text-left px-3 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">Tgl Rencana</th>
                    <th className="text-left px-3 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">Tgl Kembali</th>
                    <th className="text-left px-3 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((item, i) => (
                    <tr key={item.id} data-testid={`laporan-row-${i}`} className="hover:bg-slate-50 print:hover:bg-white">
                      <td className="px-3 py-2 text-slate-500 text-xs">{i + 1}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">{item.peminjam_nama}</td>
                      <td className="px-3 py-2">
                        <p className="text-slate-900">{item.barang_nama}</p>
                        <p className="text-xs text-slate-400">{item.barang_kode}</p>
                      </td>
                      <td className="px-3 py-2 text-slate-600">{item.jumlah} {item.satuan}</td>
                      <td className="px-3 py-2 text-slate-500 text-xs">{item.tanggal_pinjam}</td>
                      <td className="px-3 py-2 text-slate-500 text-xs">{item.tanggal_kembali_rencana}</td>
                      <td className="px-3 py-2 text-slate-500 text-xs">{item.tanggal_kembali_actual || "-"}</td>
                      <td className="px-3 py-2">
                        <span className={`px-1.5 py-0.5 rounded text-xs font-medium print:bg-transparent print:border print:border-current ${STATUS_CONFIG[item.status]?.className || "bg-slate-100 text-slate-600"}`}>
                          {STATUS_CONFIG[item.status]?.label || item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <p className="text-xs text-slate-400 mt-2 no-print">Total: {data.length} data</p>

        {/* Print Footer */}
        <div className="hidden print:block mt-8 pt-4 border-t border-slate-300">
          <div className="flex justify-between text-xs text-slate-600">
            <div>
              <p>Mengetahui,</p>
              <p className="mt-12">(_________________)</p>
              <p>Kepala Unit</p>
            </div>
            <div className="text-right">
              <p>Petugas,</p>
              <p className="mt-12">(_________________)</p>
              <p>Petugas Inventaris</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
