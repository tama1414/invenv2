import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Users,
  FileText,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";

const ROLE_LABELS = {
  admin: "Administrator",
  petugas: "Petugas",
  peminjam: "Peminjam",
};

const ROLE_COLORS = {
  admin: "bg-blue-100 text-blue-700",
  petugas: "bg-green-100 text-green-700",
  peminjam: "bg-orange-100 text-orange-700",
};

function NavItem({ to, icon: Icon, label, onClick, testId }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      data-testid={testId}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${
          isActive
            ? "bg-blue-50 text-blue-700"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`
      }
    >
      <Icon className="w-4 h-4 flex-shrink-0" />
      <span>{label}</span>
    </NavLink>
  );
}

function Sidebar({ onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success("Berhasil logout");
    navigate("/login");
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand */}
      <div className="flex items-center justify-between p-4 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center flex-shrink-0">
            <Package className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-slate-900 text-sm leading-none" style={{ fontFamily: "Manrope, sans-serif" }}>
              SII Website
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Sistem Inventory</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
          Menu Utama
        </p>

        <NavItem
          to="/dashboard"
          icon={LayoutDashboard}
          label="Dashboard"
          testId="menu-dashboard"
          onClick={onClose}
        />

        {(user?.role === "admin" || user?.role === "petugas") && (
          <NavItem
            to="/barang"
            icon={Package}
            label="Manajemen Barang"
            testId="menu-barang"
            onClick={onClose}
          />
        )}

        <NavItem
          to="/peminjaman"
          icon={ClipboardList}
          label="Peminjaman"
          testId="menu-peminjaman"
          onClick={onClose}
        />

        {(user?.role === "admin" || user?.role === "petugas") && (
          <NavItem
            to="/laporan"
            icon={FileText}
            label="Laporan"
            testId="menu-laporan"
            onClick={onClose}
          />
        )}

        {user?.role === "admin" && (
          <>
            <div className="pt-3 pb-1">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3">
                Administrasi
              </p>
            </div>
            <NavItem
              to="/users"
              icon={Users}
              label="Manajemen User"
              testId="menu-users"
              onClick={onClose}
            />
          </>
        )}
      </nav>

      {/* User Info + Logout */}
      <div className="p-3 border-t border-slate-200">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-blue-700 font-semibold text-sm">
              {user?.nama?.charAt(0)?.toUpperCase() || "U"}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 truncate">{user?.nama}</p>
            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${ROLE_COLORS[user?.role] || "bg-slate-100 text-slate-600"}`}>
              {ROLE_LABELS[user?.role] || user?.role}
            </span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          data-testid="btn-logout"
          className="flex items-center gap-3 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors duration-200"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>
    </div>
  );
}

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-60 lg:flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-64">
            <Sidebar onClose={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar (Mobile) */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-slate-200">
          <button
            onClick={() => setSidebarOpen(true)}
            data-testid="btn-menu-toggle"
            className="text-slate-600 hover:text-slate-900"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
              <Package className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-900 text-sm" style={{ fontFamily: "Manrope, sans-serif" }}>
              SII Website
            </span>
          </div>
        </div>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
