import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Plus, ClipboardList, CheckCircle, XCircle, RotateCcw, Trash2, Search } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STATUS_CONFIG = {
  menunggu: { label: "Menunggu", className: "bg-yellow-100 text-yellow-700" },
  dipinjam: { label: "Dipinjam", className: "bg-blue-100 text-blue-700" },
  dikembalikan: { label: "Dikembalikan", className: "bg-green-100 text-green-700" },
  ditolak: { label: "Ditolak", className: "bg-red-100 text-red-700" },
};

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 sticky top-0 bg-white">
          <h3 className="font-semibold text-slate-900" style={{ fontFamily: "Manrope, sans-serif" }}>{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl leading-none">&times;</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export default function ManajemenPeminjaman() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [barangList, setBarangList] = useState([]);
  const [userList, setUserList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [showModal, setShowModal] = useState(false);
  const [statusModal, setStatusModal] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    peminjam_id: "", barang_id: "", jumlah: "1",
    tanggal_pinjam: new Date().toISOString().split("T")[0],
    tanggal_kembali_rencana: "", keterangan: ""
  });
  const [statusForm, setStatusForm] = useState({ status: "", catatan_petugas: "", tanggal_kembali_actual: "" });

  useEffect(() => {
    fetchData();
    if (user?.role !== "peminjam") {
      fetchBarang();
      fetchUsers();
    }
  }, []);

  const fetchData = async () => {
    try {
      const { data } = await axios.get(`${API}/peminjaman`, { withCredentials: true });
      setList(data);
    } catch {
      toast.error("Gagal memuat data peminjaman");
    } finally {
      setLoading(false);
    }
  };

  const fetchBarang = async () => {
    try {
      const { data } = await axios.get(`${API}/barang`, { withCredentials: true });
      setBarangList(data);
    } catch {}
  };

  const fetchUsers = async () => {
    try {
      const { data } = await axios.get(`${API}/users`, { withCredentials: true });
      setUserList(data.filter(u => u.role === "peminjam"));
    } catch {}
  };

  const openAdd = () => {
    setForm({
      peminjam_id: user?.role === "peminjam" ? user.id : "",
      barang_id: "", jumlah: "1",
      tanggal_pinjam: new Date().toISOString().split("T")[0],
      tanggal_kembali_rencana: "", keterangan: ""
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.peminjam_id || !form.barang_id || !form.tanggal_kembali_rencana) {
      toast.error("Semua field wajib harus diisi");
      return;
    }
    setSaving(true);
    try {
      await axios.post(`${API}/peminjaman`, { ...form, jumlah: parseInt(form.jumlah) }, { withCredentials: true });
      toast.success("Permintaan peminjaman berhasil dibuat");
      setShowModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Gagal membuat peminjaman");
    } finally {
      setSaving(false);
    }
  };

  const openStatusModal = (item) => {
    setStatusModal(item);
    setStatusForm({ status: item.status, catatan_petugas: item.catatan_petugas || "", tanggal_kembali_actual: "" });
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.put(`${API}/peminjaman/${statusModal.id}/status`, statusForm, { withCredentials: true });
      toast.success("Status berhasil diperbarui");
      setStatusModal(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Gagal memperbarui status");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/peminjaman/${id}`, { withCredentials: true });
      toast.success("Data peminjaman dihapus");
      setDeleteConfirm(null);
      fetchData();
    } catch {
      toast.error("Gagal menghapus data");
    }
  };

  const filtered = list.filter(p => {
    const matchSearch = p.peminjam_nama?.toLowerCase().includes(search.toLowerCase()) ||
      p.barang_nama?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "semua" || p.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const inputClass = "w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors";
  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  const canManage = user?.role === "admin" || user?.role === "petugas";

  return (
    <div data-testid="peminjaman-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: "Manrope, sans-serif" }}>
            {user?.role === "peminjam" ? "Riwayat Peminjaman Saya" : "Manajemen Peminjaman"}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {user?.role === "peminjam" ? "Status peminjaman Anda" : "Kelola data peminjaman barang"}
          </p>
        </div>
        <button
          onClick={openAdd}
          data-testid="btn-tambah-peminjaman"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          {user?.role === "peminjam" ? "Buat Permintaan" : "Tambah Peminjaman"}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            data-testid="search-peminjaman"
            placeholder="Cari peminjam atau barang..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          data-testid="filter-status"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="semua">Semua Status</option>
          <option value="menunggu">Menunggu</option>
          <option value="dipinjam">Dipinjam</option>
          <option value="dikembalikan">Dikembalikan</option>
          <option value="ditolak">Ditolak</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <ClipboardList className="w-12 h-12 mb-2 opacity-30" />
              <p className="text-sm">Tidak ada data peminjaman</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Peminjam</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Barang</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Jumlah</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Tgl. Pinjam</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Tgl. Kembali</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p, i) => (
                  <tr key={p.id} data-testid={`peminjaman-row-${i}`} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-900">{p.peminjam_nama}</td>
                    <td className="px-4 py-3">
                      <p className="text-slate-900">{p.barang_nama}</p>
                      <p className="text-xs text-slate-400">{p.barang_kode}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.jumlah} {p.satuan}</td>
                    <td className="px-4 py-3 text-slate-500">{p.tanggal_pinjam}</td>
                    <td className="px-4 py-3 text-slate-500">
                      <p>{p.tanggal_kembali_rencana}</p>
                      {p.tanggal_kembali_actual && (
                        <p className="text-xs text-green-600">Kembali: {p.tanggal_kembali_actual}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_CONFIG[p.status]?.className || "bg-slate-100 text-slate-600"}`}>
                        {STATUS_CONFIG[p.status]?.label || p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canManage && (
                          <button
                            onClick={() => openStatusModal(p)}
                            data-testid={`btn-status-${i}`}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="Ubah Status"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        {canManage && (
                          <button
                            onClick={() => setDeleteConfirm(p)}
                            data-testid={`btn-delete-peminjaman-${i}`}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <p className="text-xs text-slate-400 mt-2">Total: {filtered.length} peminjaman</p>

      {/* Add Modal */}
      {showModal && (
        <Modal title={user?.role === "peminjam" ? "Buat Permintaan Peminjaman" : "Tambah Peminjaman"} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} className="space-y-4">
            {user?.role !== "peminjam" && (
              <div>
                <label className={labelClass}>Peminjam *</label>
                <select data-testid="select-peminjam" className={inputClass} value={form.peminjam_id} onChange={e => setForm({ ...form, peminjam_id: e.target.value })}>
                  <option value="">-- Pilih Peminjam --</option>
                  {userList.map(u => <option key={u.id} value={u.id}>{u.nama} ({u.email})</option>)}
                </select>
              </div>
            )}
            <div>
              <label className={labelClass}>Barang *</label>
              <select data-testid="select-barang-pinjam" className={inputClass} value={form.barang_id} onChange={e => setForm({ ...form, barang_id: e.target.value })}>
                <option value="">-- Pilih Barang --</option>
                {barangList.map(b => <option key={b.id} value={b.id}>{b.nama} - Stok: {b.stok} {b.satuan}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Jumlah *</label>
              <input data-testid="input-jumlah" type="number" min="1" className={inputClass} value={form.jumlah} onChange={e => setForm({ ...form, jumlah: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Tanggal Pinjam *</label>
                <input data-testid="input-tgl-pinjam" type="date" className={inputClass} value={form.tanggal_pinjam} onChange={e => setForm({ ...form, tanggal_pinjam: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Tgl. Kembali Rencana *</label>
                <input data-testid="input-tgl-kembali" type="date" className={inputClass} value={form.tanggal_kembali_rencana} onChange={e => setForm({ ...form, tanggal_kembali_rencana: e.target.value })} />
              </div>
            </div>
            <div>
              <label className={labelClass}>Keterangan</label>
              <textarea data-testid="input-keterangan-pinjam" className={inputClass} rows={2} value={form.keterangan} onChange={e => setForm({ ...form, keterangan: e.target.value })} placeholder="Keperluan peminjaman..." />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-md text-sm hover:bg-slate-50">Batal</button>
              <button type="submit" data-testid="btn-save-peminjaman" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-md text-sm font-medium">
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Status Modal */}
      {statusModal && (
        <Modal title="Perbarui Status Peminjaman" onClose={() => setStatusModal(null)}>
          <div className="mb-4 p-3 bg-slate-50 rounded-md text-sm">
            <p><span className="font-medium">Peminjam:</span> {statusModal.peminjam_nama}</p>
            <p><span className="font-medium">Barang:</span> {statusModal.barang_nama}</p>
            <p><span className="font-medium">Jumlah:</span> {statusModal.jumlah} {statusModal.satuan}</p>
          </div>
          <form onSubmit={handleUpdateStatus} className="space-y-4">
            <div>
              <label className={labelClass}>Status *</label>
              <select data-testid="select-status-update" className={inputClass} value={statusForm.status} onChange={e => setStatusForm({ ...statusForm, status: e.target.value })}>
                <option value="menunggu">Menunggu</option>
                <option value="dipinjam">Dipinjam (Disetujui)</option>
                <option value="dikembalikan">Dikembalikan</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>
            {statusForm.status === "dikembalikan" && (
              <div>
                <label className={labelClass}>Tanggal Kembali Aktual</label>
                <input data-testid="input-tgl-kembali-actual" type="date" className={inputClass} value={statusForm.tanggal_kembali_actual} onChange={e => setStatusForm({ ...statusForm, tanggal_kembali_actual: e.target.value })} />
              </div>
            )}
            <div>
              <label className={labelClass}>Catatan Petugas</label>
              <textarea data-testid="input-catatan-petugas" className={inputClass} rows={2} value={statusForm.catatan_petugas} onChange={e => setStatusForm({ ...statusForm, catatan_petugas: e.target.value })} placeholder="Catatan..." />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setStatusModal(null)} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-md text-sm hover:bg-slate-50">Batal</button>
              <button type="submit" data-testid="btn-update-status" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-md text-sm font-medium">
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <Modal title="Konfirmasi Hapus" onClose={() => setDeleteConfirm(null)}>
          <p className="text-slate-600 text-sm mb-5">
            Hapus data peminjaman <strong>{deleteConfirm.barang_nama}</strong> oleh <strong>{deleteConfirm.peminjam_nama}</strong>?
          </p>
          <div className="flex gap-3">
            <button onClick={() => setDeleteConfirm(null)} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-md text-sm hover:bg-slate-50">Batal</button>
            <button onClick={() => handleDelete(deleteConfirm.id)} data-testid="btn-confirm-delete-peminjaman" className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium">Hapus</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
