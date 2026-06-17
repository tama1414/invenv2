import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search, Users, ShieldCheck } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin", color: "bg-blue-100 text-blue-700" },
  { value: "petugas", label: "Petugas", color: "bg-green-100 text-green-700" },
  { value: "peminjam", label: "Peminjam", color: "bg-orange-100 text-orange-700" },
];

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

export default function ManajemenUser() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("semua");
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nama: "", email: "", password: "", role: "peminjam" });

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      const { data } = await axios.get(`${API}/users`, { withCredentials: true });
      setUsers(data);
    } catch {
      toast.error("Gagal memuat data pengguna");
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditUser(null);
    setForm({ nama: "", email: "", password: "", role: "peminjam" });
    setShowModal(true);
  };

  const openEdit = (u) => {
    setEditUser(u);
    setForm({ nama: u.nama, email: u.email, password: "", role: u.role });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.nama || !form.email) {
      toast.error("Nama dan email harus diisi");
      return;
    }
    if (!editUser && !form.password) {
      toast.error("Password harus diisi untuk user baru");
      return;
    }
    setSaving(true);
    try {
      if (editUser) {
        const payload = { nama: form.nama, email: form.email, role: form.role };
        if (form.password.trim()) payload.password = form.password;
        await axios.put(`${API}/users/${editUser.id}`, payload, { withCredentials: true });
        toast.success("User berhasil diperbarui");
      } else {
        await axios.post(`${API}/users`, form, { withCredentials: true });
        toast.success("User berhasil ditambahkan");
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Gagal menyimpan data");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/users/${id}`, { withCredentials: true });
      toast.success("User berhasil dihapus");
      setDeleteConfirm(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Gagal menghapus user");
    }
  };

  const filtered = users.filter(u => {
    const matchSearch = u.nama?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    const matchRole = filterRole === "semua" || u.role === filterRole;
    return matchSearch && matchRole;
  });

  const inputClass = "w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors";
  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  const getRoleConfig = (role) => ROLE_OPTIONS.find(r => r.value === role) || { label: role, color: "bg-slate-100 text-slate-600" };

  return (
    <div data-testid="users-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: "Manrope, sans-serif" }}>
            Manajemen Pengguna
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Kelola akun pengguna sistem</p>
        </div>
        <button
          onClick={openAdd}
          data-testid="btn-tambah-user"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Tambah Pengguna
        </button>
      </div>

      {/* Role Summary */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {ROLE_OPTIONS.map(r => (
          <div key={r.value} className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 flex items-center gap-3">
            <ShieldCheck className={`w-5 h-5 ${r.value === "admin" ? "text-blue-600" : r.value === "petugas" ? "text-green-600" : "text-orange-600"}`} />
            <div>
              <p className="text-lg font-bold text-slate-900">{users.filter(u => u.role === r.value).length}</p>
              <p className="text-xs text-slate-500">{r.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            data-testid="search-user"
            placeholder="Cari nama atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          data-testid="filter-role"
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="semua">Semua Role</option>
          {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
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
              <Users className="w-12 h-12 mb-2 opacity-30" />
              <p className="text-sm">Tidak ada data pengguna</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Nama</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Bergabung</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u, i) => {
                  const roleConf = getRoleConfig(u.role);
                  return (
                    <tr key={u.id} data-testid={`user-row-${i}`} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-blue-700 text-xs font-semibold">{u.nama?.charAt(0)?.toUpperCase()}</span>
                          </div>
                          <span className="font-medium text-slate-900">{u.nama}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${roleConf.color}`}>
                          {roleConf.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString("id-ID") : "-"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEdit(u)}
                            data-testid={`btn-edit-user-${i}`}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(u)}
                            data-testid={`btn-delete-user-${i}`}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <p className="text-xs text-slate-400 mt-2">Total: {filtered.length} pengguna</p>

      {/* Add/Edit Modal */}
      {showModal && (
        <Modal title={editUser ? "Edit Pengguna" : "Tambah Pengguna"} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className={labelClass}>Nama Lengkap *</label>
              <input data-testid="input-nama-user" className={inputClass} value={form.nama} onChange={e => setForm({ ...form, nama: e.target.value })} placeholder="Nama lengkap" />
            </div>
            <div>
              <label className={labelClass}>Email *</label>
              <input data-testid="input-email-user" type="email" className={inputClass} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@contoh.com" />
            </div>
            <div>
              <label className={labelClass}>Password {editUser ? "(kosongkan jika tidak diubah)" : "*"}</label>
              <input data-testid="input-password-user" type="password" className={inputClass} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={editUser ? "Kosongkan jika tidak diubah" : "Password minimal 6 karakter"} />
            </div>
            <div>
              <label className={labelClass}>Role *</label>
              <select data-testid="select-role-user" className={inputClass} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
              <p className="text-xs text-slate-400 mt-1">
                {form.role === "admin" && "Admin: akses penuh termasuk manajemen user"}
                {form.role === "petugas" && "Petugas: kelola barang & peminjaman, tidak bisa kelola user"}
                {form.role === "peminjam" && "Peminjam: hanya bisa melihat dan mengajukan peminjaman"}
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-md text-sm hover:bg-slate-50">Batal</button>
              <button type="submit" data-testid="btn-save-user" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-md text-sm font-medium">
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
            Hapus pengguna <strong>{deleteConfirm.nama}</strong> ({deleteConfirm.email})? Tindakan ini tidak dapat dibatalkan.
          </p>
          <div className="flex gap-3">
            <button onClick={() => setDeleteConfirm(null)} className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-md text-sm hover:bg-slate-50">Batal</button>
            <button onClick={() => handleDelete(deleteConfirm.id)} data-testid="btn-confirm-delete-user" className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium">Hapus</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
