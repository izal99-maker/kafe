import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Coffee, LogIn, CheckCircle2, ShieldCheck } from "lucide-react";
import { c } from "./colors";
import { clearToken, getSavedUser } from "../../lib/api";

export function LogoutPage() {
    const navigate = useNavigate();
    const [userName] = useState(() => getSavedUser()?.name || "User");
    const [animate, setAnimate] = useState(false);

    useEffect(() => {
        clearToken();
        setTimeout(() => setAnimate(true), 100);
    }, []);

    return (
        <div style={{ height: "100vh", display: "flex", overflow: "hidden", fontFamily: "'Inter', sans-serif" }}>
            {/* Left Brand Panel — mirror of login */}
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
                        Terima Kasih &<br />
                        <span style={{ background: `linear-gradient(90deg, ${c.primary}, ${c.green})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Sampai Jumpa!</span>
                    </h2>
                    <p style={{ margin: "0 0 32px", fontSize: "13px", color: c.sidebarText, lineHeight: 1.7, maxWidth: "340px" }}>
                        Sesi Anda telah berakhir. Data dan transaksi Anda telah tersimpan.
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {[
                            { icon: ShieldCheck, text: "Data tersimpan dengan aman" },
                            { icon: CheckCircle2, text: "Sesi berhasil ditutup" },
                        ].map((f) => (
                            <div key={f.text} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: `${c.green}20`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                    <f.icon size={13} color={c.green} />
                                </div>
                                <span style={{ fontSize: "12px", color: c.sidebarText }}>{f.text}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <p style={{ margin: 0, fontSize: "11px", color: `${c.sidebarText}70`, zIndex: 1 }}>© 2026 KafePro by Gama Dev. All rights reserved.</p>
            </div>

            {/* Right — Logout confirmation */}
            <div style={{ flex: 1, background: c.pageBg, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px" }}>
                <div style={{ width: "100%", maxWidth: "400px", textAlign: "center", opacity: animate ? 1 : 0, transform: animate ? "translateY(0)" : "translateY(20px)", transition: "all 0.6s cubic-bezier(0.16, 1, 0.3, 1)" }}>
                    {/* Checkmark */}
                    <div style={{
                        width: "80px", height: "80px", borderRadius: "50%",
                        background: `linear-gradient(135deg, ${c.green}20, ${c.green}10)`,
                        border: `2px solid ${c.green}40`,
                        display: "inline-flex", alignItems: "center", justifyContent: "center",
                        marginBottom: "24px",
                        boxShadow: `0 8px 24px ${c.green}15`,
                    }}>
                        <CheckCircle2 size={36} color={c.green} />
                    </div>

                    <h2 style={{ margin: "0 0 8px", fontSize: "24px", fontWeight: 800, color: c.textPrimary, letterSpacing: "-0.5px" }}>
                        Anda Telah Logout 👋
                    </h2>
                    <p style={{ margin: "0 0 8px", fontSize: "14px", color: c.textSecondary }}>
                        Sampai jumpa, <strong>{userName}</strong>!
                    </p>
                    <p style={{ margin: "0 0 32px", fontSize: "13px", color: c.textMuted, lineHeight: 1.6 }}>
                        Sesi Anda telah berakhir dengan aman. Silakan login kembali untuk melanjutkan.
                    </p>

                    {/* Login button */}
                    <button onClick={() => navigate("/login")}
                        style={{
                            width: "100%", padding: "14px", borderRadius: "12px", border: "none",
                            background: `linear-gradient(135deg, ${c.primary} 0%, ${c.primaryDark} 100%)`,
                            color: "#fff", fontSize: "14px", fontWeight: 700, cursor: "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                            boxShadow: `0 8px 20px ${c.primaryGlow}`,
                            transition: "all 0.2s", fontFamily: "inherit",
                        }}>
                        <LogIn size={18} />
                        Login Kembali
                    </button>

                    {/* Timestamp */}
                    <p style={{ margin: "20px 0 0", fontSize: "11px", color: c.textMuted }}>
                        Logout pada {new Date().toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}
                    </p>
                </div>
            </div>

            <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
        </div>
    );
}
