import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Package, Eye, EyeOff } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Email dan password harus diisi");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await login(email, password);
      toast.success("Login berhasil!");
    } catch (err) {
      const detail = err.response?.data?.detail;
      const msg = typeof detail === "string" ? detail : "Email atau password salah";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-slate-900 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1771530789155-b1f03fbf82b5?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1OTN8MHwxfHNlYXJjaHwyfHxjbGVhbiUyMG1vZGVybiUyMHdhcmVob3VzZXxlbnwwfHx8fDE3ODE3MTc1MjB8MA&ixlib=rb-4.1.0&q=85"
          alt="Warehouse"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="relative z-10 flex flex-col justify-between p-10 w-full">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-md flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <span className="text-white font-bold text-xl" style={{ fontFamily: "Manrope, sans-serif" }}>
              SII Berbasis Website
            </span>
          </div>
          <div>
            <h1
              className="text-4xl font-bold text-white mb-4 leading-tight"
              style={{ fontFamily: "Manrope, sans-serif" }}
            >
              Sistem Informasi<br />Inventory
            </h1>
            <p className="text-slate-300 text-lg leading-relaxed">
              Kelola inventaris, peminjaman, dan pengembalian barang secara efisien dan terorganisir.
            </p>
            <div className="mt-8 flex gap-6">
              <div className="text-center">
                <p className="text-white text-2xl font-bold">3</p>
                <p className="text-slate-400 text-sm">Level Akses</p>
              </div>
              <div className="text-center">
                <p className="text-white text-2xl font-bold">Real-time</p>
                <p className="text-slate-400 text-sm">Monitoring</p>
              </div>
              <div className="text-center">
                <p className="text-white text-2xl font-bold">PDF</p>
                <p className="text-slate-400 text-sm">Laporan</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-9 h-9 bg-blue-600 rounded-md flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-slate-900" style={{ fontFamily: "Manrope, sans-serif" }}>
              SII Berbasis Website
            </span>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-8">
            <div className="mb-6">
              <h2
                className="text-2xl font-bold text-slate-900 mb-1"
                style={{ fontFamily: "Manrope, sans-serif" }}
              >
                Selamat Datang
              </h2>
              <p className="text-slate-500 text-sm">
                Masuk ke sistem informasi inventory
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Email
                </label>
                <input
                  id="email"
                  data-testid="input-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contoh@email.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  autoComplete="email"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    data-testid="input-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full px-3 py-2 pr-10 border border-slate-300 rounded-md text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    data-testid="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  data-testid="login-error"
                  className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-md"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                data-testid="btn-login"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2.5 px-4 rounded-md text-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    Masuk...
                  </span>
                ) : (
                  "Masuk"
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs text-slate-400 text-center mb-2">Akun Demo:</p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-slate-50 rounded p-2 text-center">
                  <p className="font-semibold text-slate-700">Admin</p>
                  <p className="text-slate-500">admin@inventory.com</p>
                  <p className="text-slate-500">admin123</p>
                </div>
                <div className="bg-slate-50 rounded p-2 text-center">
                  <p className="font-semibold text-slate-700">Petugas</p>
                  <p className="text-slate-500">petugas@inventory.com</p>
                  <p className="text-slate-500">petugas123</p>
                </div>
                <div className="bg-slate-50 rounded p-2 text-center">
                  <p className="font-semibold text-slate-700">Peminjam</p>
                  <p className="text-slate-500">peminjam@inventory.com</p>
                  <p className="text-slate-500">peminjam123</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
