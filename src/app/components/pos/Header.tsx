import { useState } from "react";
import { Bell, Search, ChevronDown, Clock } from "lucide-react";
import { c } from "./colors";

interface HeaderProps {
  title: string;
  subtitle?: string;
  rightContent?: React.ReactNode;
}

export function Header({ title, subtitle, rightContent }: HeaderProps) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <header
      style={{
        background: c.cardBg,
        borderBottom: `1px solid ${c.border}`,
        padding: "12px 24px",
        display: "flex",
        alignItems: "center",
        gap: "16px",
        position: "sticky",
        top: 0,
        zIndex: 20,
        boxShadow: "0 1px 8px rgba(42,189,185,0.06)",
      }}
    >
      <div style={{ flex: 1 }}>
        <h1 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: c.textPrimary, letterSpacing: "-0.3px" }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>
            {subtitle}
          </p>
        )}
      </div>

      {rightContent}

      {/* Date & Time */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "6px 12px",
          borderRadius: "9px",
          background: c.primarySoft,
          border: `1px solid ${c.borderLight}`,
        }}
      >
        <Clock size={12} color={c.primary} />
        <div>
          <p style={{ margin: 0, fontSize: "11px", fontWeight: 600, color: c.primary }}>{timeStr}</p>
          <p style={{ margin: 0, fontSize: "9px", color: c.textMuted }}>{dateStr}</p>
        </div>
      </div>

      {/* Notification */}
      <button
        style={{
          width: "36px",
          height: "36px",
          borderRadius: "9px",
          border: `1px solid ${c.border}`,
          background: c.surface,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        <Bell size={15} color={c.textMuted} strokeWidth={1.8} />
        <span
          style={{
            position: "absolute",
            top: "7px",
            right: "7px",
            width: "7px",
            height: "7px",
            borderRadius: "50%",
            background: c.error,
            border: "1.5px solid white",
          }}
        />
      </button>
    </header>
  );
}
