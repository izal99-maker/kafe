import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Coffee, Eye, EyeOff, ArrowRight, Wifi, Shield, Zap, AlertCircle } from "lucide-react";
import { c } from "./colors";
import { login as apiLogin, isAuthenticated } from "../../lib/api";
import { useAppStore } from "../../store/appStore";

export function LoginPage() {
  const navigate = useNavigate();
  const { loadData } = useAppStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusField, setFocusField] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated()) navigate("/pos", { replace: true });
  }, [navigate]);

  const handleLogin = async () => {
    if (!username || !password) { setError("Username dan password wajib diisi"); return; }
    setLoading(true);
    setError("");
    try {
      await apiLogin(username, password);
      await loadData();
      navigate("/pos", { replace: true });
    } catch (err: any) {
      setError(err.message || "Login gagal");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setLoading(true);
    setError("");
    try {
      await apiLogin(user, pass);
      await loadData();
      navigate("/pos", { replace: true });
    } catch (err: any) {
      setError(err.message || "Login gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ height: "100vh", display: "flex", overflow: "hidden", fontFamily: "'Inter', sans-serif" }}>
      {/* Left Brand Panel */}
      <div style={{ width: "42%", background: `linear-gradient(145deg, ${c.sidebarBg} 0%, #153232 50%, #0A1E1E 100%)`, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "40px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "-60px", right: "-60px", width: "220px", height: "220px", borderRadius: "50%", background: `${c.primary}15`, border: `1px solid ${c.primary}20` }} />
        <div style={{ position: "absolute", bottom: "80px", left: "-40px", width: "160px", height: "160px", borderRadius: "50%", background: `${c.green}15`, border: `1px solid ${c.green}20` }} />
        <div style={{ position: "absolute", bottom: "-40px", right: "60px", width: "100px", height: "100px", borderRadius: "50%", background: `${c.primary}10` }} />

        <div style={{ display: "flex", alignItems: "center", gap: "12px", zIndex: 1 }}>
          <div style={{ width: "44px", height: "44px", borderRadius: "14px", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 8px 20px ${c.primaryGlow}` }}>
            <Coffee size={22} color="#fff" strokeWidth={2} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#fff", letterSpacing: "-0.5px" }}>KafePro</p>
            <p style={{ margin: 0, fontSize: "11px", color: c.sidebarText, letterSpacing: "0.5px" }}>Point of Sale System</p>
          </div>
        </div>

        <div style={{ zIndex: 1 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: "30px", fontWeight: 800, color: "#fff", lineHeight: 1.25, letterSpacing: "-0.8px" }}>
            Kelola Kafe Anda<br />
            <span style={{ background: `linear-gradient(90deg, ${c.primary}, ${c.green})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Lebih Cerdas & Efisien</span>
          </h2>
          <p style={{ margin: "0 0 32px", fontSize: "13px", color: c.sidebarText, lineHeight: 1.7, maxWidth: "340px" }}>
            Platform POS modern yang dirancang khusus untuk bisnis kafe. Kelola penjualan, inventori, dan laporan dalam satu platform terpadu.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[
              { icon: Zap, text: "Transaksi cepat & responsif" },
              { icon: Shield, text: "Keamanaan data terjamin" },
              { icon: Wifi, text: "Akses mudah kapan saja" },
            ].map((f) => (
              <div key={f.text} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: `${c.primary}20`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <f.icon size={13} color={c.primary} />
                </div>
                <span style={{ fontSize: "12px", color: c.sidebarText }}>{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p style={{ margin: 0, fontSize: "11px", color: `${c.sidebarText}70`, zIndex: 1 }}>© 2026 KafePro by Gama Dev. All rights reserved.</p>
      </div>

      {/* Right Login Form */}
      <div style={{ flex: 1, background: c.pageBg, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px" }}>
        <div style={{ width: "100%", maxWidth: "400px" }}>
          <div style={{ marginBottom: "36px" }}>
            <h2 style={{ margin: "0 0 6px", fontSize: "24px", fontWeight: 800, color: c.textPrimary, letterSpacing: "-0.5px" }}>Selamat Datang 👋</h2>
            <p style={{ margin: 0, fontSize: "13px", color: c.textMuted }}>Masuk ke akun KafePro Anda untuk melanjutkan.</p>
          </div>

          {error && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 14px", borderRadius: "10px", background: c.errorSoft, border: `1px solid ${c.error}30`, marginBottom: "16px" }}>
              <AlertCircle size={14} color={c.errorDark} />
              <span style={{ fontSize: "12px", color: c.errorDark }}>{error}</span>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Username</label>
              <input
                name="kafepro_username"
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onFocus={() => setFocusField("username")}
                onBlur={() => setFocusField(null)}
                onKeyDown={e => e.key === "Enter" && handleLogin()}
                placeholder="Masukkan username"
                style={{ width: "100%", padding: "12px 14px", borderRadius: "11px", border: `1.5px solid ${focusField === "username" ? c.primary : c.border}`, background: focusField === "username" ? c.white : c.surface, fontSize: "13px", color: c.textPrimary, outline: "none", boxSizing: "border-box", transition: "all 0.2s", boxShadow: focusField === "username" ? `0 0 0 3px ${c.primaryGlow}` : "none" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Password</label>
              <div style={{ position: "relative" }}>
                <input
                  name="kafepro_password"
                  autoComplete="new-password"
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusField("password")}
                  onBlur={() => setFocusField(null)}
                  onKeyDown={e => e.key === "Enter" && handleLogin()}
                  placeholder="Masukkan password"
                  style={{ width: "100%", padding: "12px 44px 12px 14px", borderRadius: "11px", border: `1.5px solid ${focusField === "password" ? c.primary : c.border}`, background: focusField === "password" ? c.white : c.surface, fontSize: "13px", color: c.textPrimary, outline: "none", boxSizing: "border-box", transition: "all 0.2s", boxShadow: focusField === "password" ? `0 0 0 3px ${c.primaryGlow}` : "none" }} />
                <button onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: c.textMuted, padding: "2px" }}>
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button onClick={handleLogin} disabled={loading}
              style={{ width: "100%", padding: "13px", borderRadius: "11px", border: "none", background: loading ? c.border : `linear-gradient(135deg, ${c.primary} 0%, ${c.primaryDark} 100%)`, color: loading ? c.textMuted : "#fff", fontSize: "14px", fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", transition: "all 0.2s", boxShadow: loading ? "none" : `0 8px 20px ${c.primaryGlow}`, marginTop: "4px" }}>
              {loading ? (<><div style={{ width: "16px", height: "16px", borderRadius: "50%", border: `2px solid ${c.textMuted}`, borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />Memproses...</>) : (<>Masuk ke Dasbor <ArrowRight size={16} /></>)}
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "4px 0" }}>
              <div style={{ flex: 1, height: "1px", background: c.border }} />
              <span style={{ fontSize: "11px", color: c.textMuted }}>akun demo</span>
              <div style={{ flex: 1, height: "1px", background: c.border }} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <button onClick={() => handleDemoLogin("admin", "admin123")} disabled={loading}
                style={{ padding: "10px", borderRadius: "10px", border: `1px solid ${c.border}`, background: c.white, color: c.textSecondary, fontSize: "12px", cursor: "pointer", fontWeight: 500 }}>
                👤 Admin (Owner)
              </button>
              <button onClick={() => handleDemoLogin("kasir1", "kasir123")} disabled={loading}
                style={{ padding: "10px", borderRadius: "10px", border: `1px solid ${c.border}`, background: c.white, color: c.textSecondary, fontSize: "12px", cursor: "pointer", fontWeight: 500 }}>
                🧑‍💻 Kasir
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
