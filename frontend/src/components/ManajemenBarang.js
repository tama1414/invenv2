import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search, Package } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const KONDISI_OPTIONS = ["baik", "rusak", "diperbaiki"];
const KATEGORI_OPTIONS = ["Elektronik", "Furnitur", "Alat Kantor", "Kendaraan", "Perlengkapan", "Lainnya"];

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-900" style={{ fontFamily: "Manrope, sans-serif" }}>{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl leading-none">&times;</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

const KONDISI_COLORS = {
  baik: "bg-green-100 text-green-700",
  rusak: "bg-red-100 text-red-700",
  diperbaiki: "bg-yellow-100 text-yellow-700",
};

export default function ManajemenBarang() {
  const [barangList, setBarangList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [form, setForm] = useState({
    kode: "", nama: "", kategori: "Elektronik", stok: "", satuan: "unit", kondisi: "baik", keterangan: ""
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchBarang(); }, []);

  const fetchBarang = async () => {
    try {
      const { data } = await axios.get(`${API}/barang`, { withCredentials: true });
      setBarangList(data);
    } catch (err) {
      toast.error("Gagal memuat data barang");
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditItem(null);
    setForm({ kode: "", nama: "", kategori: "Elektronik", stok: "", satuan: "unit", kondisi: "baik", keterangan: "" });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      kode: item.kode, nama: item.nama, kategori: item.kategori,
      stok: item.stok, satuan: item.satuan, kondisi: item.kondisi, keterangan: item.keterangan || ""
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.kode || !form.nama || !form.stok) {
      toast.error("Kode, nama, dan stok harus diisi");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, stok: parseInt(form.stok) };
      if (editItem) {
        await axios.put(`${API}/barang/${editItem.id}`, payload, { withCredentials: true });
        toast.success("Barang berhasil diperbarui");
      } else {
        await axios.post(`${API}/barang`, payload, { withCredentials: true });
        toast.success("Barang berhasil ditambahkan");
      }
      setShowModal(false);
      fetchBarang();
    } catch (err) {
      const msg = err.response?.data?.detail || "Gagal menyimpan data";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/barang/${id}`, { withCredentials: true });
      toast.success("Barang berhasil dihapus");
      setDeleteConfirm(null);
      fetchBarang();
    } catch (err) {
      toast.error("Gagal menghapus barang");
    }
  };

  const filtered = barangList.filter(b =>
    b.nama.toLowerCase().includes(search.toLowerCase()) ||
    b.kode.toLowerCase().includes(search.toLowerCase()) ||
    b.kategori.toLowerCase().includes(search.toLowerCase())
  );

  const inputClass = "w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors";
  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <div data-testid="barang-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: "Manrope, sans-serif" }}>
            Manajemen Barang
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Kelola data barang inventaris</p>
        </div>
        <button
          onClick={openAdd}
          data-testid="btn-tambah-barang"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200"
        >
          <Plus className="w-4 h-4" />
          Tambah Barang
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          data-testid="search-barang"
          placeholder="Cari barang..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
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
              <Package className="w-12 h-12 mb-2 opacity-30" />
              <p className="text-sm">Tidak ada data barang</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Kode</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Nama Barang</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Kategori</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Stok</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Kondisi</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item, i) => (
                  <tr key={item.id} data-testid={`barang-row-${i}`} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-slate-700 text-xs">{item.kode}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{item.nama}</p>
                      {item.keterangan && <p className="text-xs text-slate-400 truncate max-w-xs">{item.keterangan}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.kategori}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900">{item.stok}</span>
                      <span className="text-slate-400 ml-1 text-xs">{item.satuan}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${KONDISI_COLORS[item.kondisi] || "bg-slate-100 text-slate-600"}`}>
                        {item.kondisi}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEdit(item)}
                          data-testid={`btn-edit-barang-${i}`}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(item)}
                          data-testid={`btn-delete-barang-${i}`}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Total */}
      <p className="text-xs text-slate-400 mt-2">Total: {filtered.length} barang</p>

      {/* Add/Edit Modal */}
      {showModal && (
        <Modal title={editItem ? "Edit Barang" : "Tambah Barang"} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Kode Barang *</label>
                <input data-testid="input-kode" className={inputClass} value={form.kode} onChange={e => setForm({ ...form, kode: e.target.value })} placeholder="ELK001" />
              </div>
              <div>
                <label className={labelClass}>Satuan</label>
                <input data-testid="input-satuan" className={inputClass} value={form.satuan} onChange={e => setForm({ ...form, satuan: e.target.value })} placeholder="unit" />
              </div>
            </div>
            <div>
              <label className={labelClass}>Nama Barang *</label>
              <input data-testid="input-nama-barang" className={inputClass} value={form.nama} onChange={e => setForm({ ...form, nama: e.target.value })} placeholder="Nama barang" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Kategori</label>
                <select data-testid="select-kategori" className={inputClass} value={form.kategori} onChange={e => setForm({ ...form, kategori: e.target.value })}>
                  {KATEGORI_OPTIONS.map(k => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>Stok *</label>
                <input data-testid="input-stok" type="number" min="0" className={inputClass} value={form.stok} onChange={e => setForm({ ...form, stok: e.target.value })} placeholder="0" />
              </div>
            </div>
            <div>
              <label className={labelClass}>Kondisi</label>
              <select data-testid="select-kondisi" className={inputClass} value={form.kondisi} onChange={e => setForm({ ...form, kondisi: e.target.value })}>
                {KONDISI_OPTIONS.map(k => <option key={k} value={k} className="capitalize">{k.charAt(0).toUpperCase() + k.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Keterangan</label>
              <textarea data-testid="input-keterangan-barang" className={inputClass} rows={2} value={form.keterangan} onChange={e => setForm({ ...form, keterangan: e.target.value })} placeholder="Keterangan tambahan..." />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-md text-sm hover:bg-slate-50 transition-colors">
                Batal
              </button>
              <button type="submit" data-testid="btn-save-barang" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors">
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
            Apakah Anda yakin ingin menghapus barang <strong>{deleteConfirm.nama}</strong>? Tindakan ini tidak dapat dibatalkan.
          </p>
          <div className="flex gap-3">
            <button onClick={() => setDeleteConfirm(null)} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-md text-sm hover:bg-slate-50">
              Batal
            </button>
            <button onClick={() => handleDelete(deleteConfirm.id)} data-testid="btn-confirm-delete" className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium">
              Hapus
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
