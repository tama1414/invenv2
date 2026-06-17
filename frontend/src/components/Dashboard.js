import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import {
  Package,
  ClipboardList,
  Clock,
  CheckCircle,
  Users,
  AlertCircle,
  RotateCcw,
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function StatCard({ label, value, icon: Icon, color, bg, testId }) {
  return (
    <div
      data-testid={testId}
      className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 flex items-center gap-4 hover:shadow-md transition-shadow duration-200"
    >
      <div className={`w-12 h-12 ${bg} rounded-lg flex items-center justify-center flex-shrink-0`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900" style={{ fontFamily: "Manrope, sans-serif" }}>
          {value ?? "—"}
        </p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentPeminjaman, setRecentPeminjaman] = useState([]);

  useEffect(() => {
    fetchStats();
    fetchRecent();
  }, []);

  const fetchStats = async () => {
    try {
      const { data } = await axios.get(`${API}/dashboard/stats`, { withCredentials: true });
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecent = async () => {
    try {
      const { data } = await axios.get(`${API}/peminjaman`, { withCredentials: true });
      setRecentPeminjaman(data.slice(0, 5));
    } catch (err) {
      console.error(err);
    }
  };

  const STATUS_CONFIG = {
    menunggu: { label: "Menunggu", className: "bg-yellow-100 text-yellow-700" },
    dipinjam: { label: "Dipinjam", className: "bg-blue-100 text-blue-700" },
    dikembalikan: { label: "Dikembalikan", className: "bg-green-100 text-green-700" },
    ditolak: { label: "Ditolak", className: "bg-red-100 text-red-700" },
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Selamat Pagi";
    if (hour < 15) return "Selamat Siang";
    if (hour < 18) return "Selamat Sore";
    return "Selamat Malam";
  };

  return (
    <div data-testid="dashboard-page">
      {/* Header */}
      <div className="mb-6">
        <h1
          className="text-2xl font-bold text-slate-900"
          style={{ fontFamily: "Manrope, sans-serif" }}
        >
          {getGreeting()}, {user?.nama?.split(" ")[0]}
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          {new Date().toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-lg border border-slate-200 h-24 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div data-testid="dashboard-stats">
          {user?.role === "peminjam" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard label="Total Peminjaman" value={stats?.total_peminjaman} icon={ClipboardList} color="text-blue-600" bg="bg-blue-50" testId="stat-total" />
              <StatCard label="Sedang Dipinjam" value={stats?.peminjaman_aktif} icon={Package} color="text-orange-600" bg="bg-orange-50" testId="stat-aktif" />
              <StatCard label="Menunggu Persetujuan" value={stats?.menunggu_persetujuan} icon={Clock} color="text-yellow-600" bg="bg-yellow-50" testId="stat-menunggu" />
              <StatCard label="Dikembalikan" value={stats?.peminjaman_dikembalikan} icon={CheckCircle} color="text-green-600" bg="bg-green-50" testId="stat-kembali" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard label="Total Barang" value={stats?.total_barang} icon={Package} color="text-blue-600" bg="bg-blue-50" testId="stat-barang" />
              <StatCard label="Total Stok" value={stats?.total_stok} icon={Package} color="text-indigo-600" bg="bg-indigo-50" testId="stat-stok" />
              <StatCard label="Sedang Dipinjam" value={stats?.peminjaman_aktif} icon={ClipboardList} color="text-orange-600" bg="bg-orange-50" testId="stat-aktif" />
              <StatCard label="Menunggu Persetujuan" value={stats?.menunggu_persetujuan} icon={Clock} color="text-yellow-600" bg="bg-yellow-50" testId="stat-menunggu" />
            </div>
          )}

          {user?.role !== "peminjam" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <StatCard label="Total Peminjaman" value={stats?.total_peminjaman} icon={ClipboardList} color="text-purple-600" bg="bg-purple-50" testId="stat-total" />
              <StatCard label="Dikembalikan" value={stats?.peminjaman_dikembalikan} icon={CheckCircle} color="text-green-600" bg="bg-green-50" testId="stat-kembali" />
              <StatCard label="Total Pengguna" value={stats?.total_users} icon={Users} color="text-teal-600" bg="bg-teal-50" testId="stat-users" />
            </div>
          )}
          </div>
        </>
      )}

      {/* Recent Peminjaman */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2
            className="text-base font-semibold text-slate-900"
            style={{ fontFamily: "Manrope, sans-serif" }}
          >
            Peminjaman Terbaru
          </h2>
        </div>
        <div className="overflow-x-auto">
          {recentPeminjaman.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400">
              <ClipboardList className="w-10 h-10 mb-2 opacity-40" />
              <p className="text-sm">Belum ada data peminjaman</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Peminjam</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Barang</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Tgl. Pinjam</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentPeminjaman.map((p, i) => (
                  <tr key={p.id} data-testid={`recent-row-${i}`} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 text-slate-900 font-medium">{p.peminjam_nama}</td>
                    <td className="px-5 py-3 text-slate-600">{p.barang_nama}</td>
                    <td className="px-5 py-3 text-slate-500">{p.tanggal_pinjam}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_CONFIG[p.status]?.className || "bg-slate-100 text-slate-600"}`}>
                        {STATUS_CONFIG[p.status]?.label || p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
