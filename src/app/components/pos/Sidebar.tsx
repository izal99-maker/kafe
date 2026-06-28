import { NavLink, useLocation, useNavigate } from "react-router";
import { logout, getSavedUser, hasPermission } from "../../lib/api";
import { useAppStore } from "../../store/appStore";
import {
  ShoppingCart,
  Database,
  Package,
  Archive,
  BarChart2,
  Tag,
  Megaphone,
  Settings,
  Coffee,
  ChevronRight,
  Store,
  LogOut,
  Zap,
  Receipt,
} from "lucide-react";
import { c } from "./colors";

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { shift } = useAppStore();
  const user = getSavedUser();
  const role = user?.role || "kasir";

  const isActive = (to: string) => location.pathname.startsWith(to);

  const handleOutletClick = () => {
    if (hasPermission(user, "pengaturan", "buka")) {
      navigate("/pengaturan?section=outlet");
    }
  };

  // Define navigation rules based on granular permissions
  const navGroups = [
    {
      label: "UTAMA",
      items: [
        ...(hasPermission(user, "dashboard", "buka") ? [{ to: "/dashboard", icon: BarChart2, label: "Dashboard" }] : []),
        ...(hasPermission(user, "pos", "buka") ? [{ to: "/pos", icon: ShoppingCart, label: "Point of Sale" }] : []),
      ],
    },
    {
      label: "KELOLA",
      items: [
        ...(hasPermission(user, "master_data", "buka") ? [{ to: "/master-data", icon: Database, label: "Master Data" }] : []),
        ...(hasPermission(user, "produk", "buka") ? [{ to: "/produk", icon: Package, label: "Produk" }] : []),
        ...(hasPermission(user, "inventori", "buka") ? [{ to: "/inventori", icon: Archive, label: "Inventori" }] : []),
      ],
    },
    {
      label: "LAPORAN",
      items: [
        ...(hasPermission(user, "laporan", "buka") ? [{ to: "/laporan", icon: Receipt, label: user?.role === "kasir" ? "Tutup Kasir" : "Riwayat Transaksi" }] : []),
      ],
    },
    {
      label: "KAMPANYE",
      items: [
        ...(hasPermission(user, "promosi", "buka") ? [{ to: "/promosi", icon: Tag, label: "Promosi" }] : []),
        ...(hasPermission(user, "marketing", "buka") ? [{ to: "/marketing", icon: Megaphone, label: "Marketing" }] : []),
      ],
    },
    {
      label: "SISTEM",
      items: [
        ...(hasPermission(user, "pengaturan", "buka") ? [{ to: "/pengaturan", icon: Settings, label: "Pengaturan" }] : []),
      ],
    },
  ].filter(group => group.items.length > 0);

  return (
    <aside
      style={{
        width: "220px",
        minWidth: "220px",
        background: c.sidebarBg,
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        position: "sticky",
        top: 0,
        overflowY: "auto",
        borderRight: `1px solid ${c.sidebarBorder}`,
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: "20px 16px 18px",
          borderBottom: `1px solid ${c.sidebarBorder}`,
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <div
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "10px",
            background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 4px 12px ${c.primaryGlow}`,
            flexShrink: 0,
          }}
        >
          <Coffee size={17} color="#fff" strokeWidth={2} />
        </div>
        <div>
          <p style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#fff", letterSpacing: "-0.4px" }}>
            KafePro
          </p>
          <p style={{ margin: 0, fontSize: "10px", color: c.sidebarText, letterSpacing: "0.3px" }}>
            Point of Sale
          </p>
        </div>
      </div>

      {/* Outlet info — clickable, reads from store */}
      <div
        onClick={handleOutletClick}
        style={{
          margin: "12px 12px 4px",
          padding: "10px 12px",
          borderRadius: "10px",
          background: c.sidebarSection,
          border: `1px solid ${c.sidebarBorder}`,
          display: "flex",
          alignItems: "center",
          gap: "8px",
          cursor: "pointer",
          transition: "all 0.15s",
        }}
        onMouseEnter={(e) => (e.currentTarget as HTMLDivElement).style.background = c.sidebarHover}
        onMouseLeave={(e) => (e.currentTarget as HTMLDivElement).style.background = c.sidebarSection}
      >
        <div
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "8px",
            background: `${c.primary}30`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Store size={13} color={c.primary} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: "11px", fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {shift.outletName || "Outlet Pusat"}
          </p>
          <p style={{ margin: 0, fontSize: "10px", color: c.sidebarText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {shift.outletAddress || "Alamat belum diisi"}
          </p>
        </div>
        <ChevronRight size={12} color={c.sidebarText} />
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: "8px 10px", display: "flex", flexDirection: "column", gap: "4px" }}>
        {navGroups.map((group) => (
          <div key={group.label} style={{ marginBottom: "6px" }}>
            <p
              style={{
                margin: "10px 6px 4px",
                fontSize: "9px",
                fontWeight: 700,
                color: c.sidebarText,
                letterSpacing: "1px",
                textTransform: "uppercase",
                opacity: 0.7,
              }}
            >
              {group.label}
            </p>
            {group.items.map((item) => {
              const active = isActive(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "9px 12px",
                    borderRadius: "9px",
                    textDecoration: "none",
                    background: active ? c.sidebarActiveBg : "transparent",
                    color: active ? c.sidebarTextActive : c.sidebarText,
                    fontWeight: active ? 600 : 400,
                    fontSize: "13px",
                    transition: "all 0.15s",
                    position: "relative",
                    borderLeft: active ? `3px solid ${c.primary}` : "3px solid transparent",
                    marginLeft: "2px",
                  }}
                  onMouseEnter={(e) => {
                    if (!active) (e.currentTarget as HTMLAnchorElement).style.background = c.sidebarHover;
                  }}
                  onMouseLeave={(e) => {
                    if (!active) (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                  }}
                >
                  <item.icon
                    size={15}
                    color={active ? c.primary : c.sidebarText}
                    strokeWidth={active ? 2.2 : 1.8}
                  />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {active && (
                    <div
                      style={{
                        width: "5px",
                        height: "5px",
                        borderRadius: "50%",
                        background: c.primary,
                      }}
                    />
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom user */}
      <div
        style={{
          padding: "12px",
          borderTop: `1px solid ${c.sidebarBorder}`,
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        {/* Badge — disembunyikan, belum ada fungsi
        <div
          style={{
            padding: "8px 12px",
            borderRadius: "9px",
            background: `${c.primary}18`,
            border: `1px solid ${c.primary}30`,
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Zap size={13} color={c.primary} />
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: "10px", color: c.primary, fontWeight: 600 }}>Pro Plan Aktif</p>
            <p style={{ margin: 0, fontSize: "9px", color: c.sidebarText }}>Berakhir 30 Mar 2026</p>
          </div>
        </div>
        */}

        {/* User */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 10px",
            borderRadius: "9px",
            background: c.sidebarSection,
            cursor: "pointer",
          }}
        >
          <div
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "50%",
              background: `linear-gradient(135deg, ${c.primary}, ${c.green})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "11px",
              fontWeight: 700,
              color: "#fff",
              flexShrink: 0,
            }}
          >
            {(() => { const u = getSavedUser(); return u ? u.name.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase() : "AD"; })()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: "11px", fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {getSavedUser()?.name || "Admin Utama"}
            </p>
            <p style={{ margin: 0, fontSize: "10px", color: c.sidebarText }}>{getSavedUser()?.role === "owner" ? "Pemilik" : getSavedUser()?.role === "manager" ? "Manager" : "Kasir"}</p>
          </div>
          <LogOut size={13} color={c.sidebarText} style={{ cursor: "pointer" }} onClick={logout} />
        </div>
      </div>
    </aside>
  );
}
