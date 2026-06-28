import { useMemo, useState, useRef, useCallback } from "react";
import { Header } from "./Header";
import { c } from "./colors";
import {
  TrendingUp, DollarSign,
  ShoppingBag, Crown, Package, ArrowUpRight, ArrowDownRight,
  FileText, Coffee, Receipt
} from "lucide-react";
import { useAppStore } from "../../store/appStore";
import { fmtRp } from "../../lib/taxUtils";

// Generate sample data for chart (last 7 days)
function getLast7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function getDayLabel(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric" });
}

// â”€â”€â”€ Helper: format angka ringkas (jt / rb) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function fmtShort(v: number): string {
  if (v >= 1000000) return `${(v / 1000000).toFixed(1)} jt`;
  if (v >= 1000) return `${(v / 1000).toFixed(0)} rb`;
  return String(v);
}

// â”€â”€â”€ Sales Line Chart with Hover Tooltip â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
interface ChartProps {
  data: number[];
  prevData: number[];
  labels: string[];
  dates: string[];
  prevDates: string[];
  height?: number;
}

function SalesLineChart({ data, prevData, labels, dates, prevDates, height = 200 }: ChartProps) {
  const W = 580;
  const H = height;
  const padL = 50, padR = 16, padT = 20, padB = 30;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const allVals = [...data, ...prevData];
  const max = Math.max(...allVals, 1);
  const niceMax = max <= 0 ? 100000 : Math.ceil(max / (10 ** Math.floor(Math.log10(max)))) * (10 ** Math.floor(Math.log10(max)));
  const yTicks = 5;
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const getX = (i: number) => padL + (i / Math.max(data.length - 1, 1)) * chartW;
  const getY = (v: number) => padT + chartH - (v / niceMax) * chartH;

  const buildPath = (values: number[]): string => {
    if (values.length < 2) return "";
    const pts = values.map((v, i) => ({ x: getX(i), y: getY(v) }));
    let d = `M ${pts[0].x} ${pts[0].y}`;
    const maxY = padT + chartH; // y coordinate for zero
    
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(i + 2, pts.length - 1)];
      
      let cp1y = p1.y + (p2.y - p0.y) / 6;
      let cp2y = p2.y - (p3.y - p1.y) / 6;
      
      // Mencegah kurva overshoot ke bawah garis nol (mendatar kalau di angka 0)
      cp1y = Math.min(Math.max(cp1y, padT), maxY);
      cp2y = Math.min(Math.max(cp2y, padT), maxY);

      d += ` C ${p1.x + (p2.x - p0.x) / 6} ${cp1y}, ${p2.x - (p3.x - p1.x) / 6} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  };

  const buildAreaPath = (values: number[]): string => {
    const lp = buildPath(values);
    if (!lp) return "";
    return `${lp} L ${getX(values.length - 1)} ${padT + chartH} L ${getX(0)} ${padT + chartH} Z`;
  };

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el || data.length < 2) return;
    const rect = el.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left) / rect.width * W;
    // Find nearest data point index
    let nearest = 0;
    let minDist = Infinity;
    for (let i = 0; i < data.length; i++) {
      const dist = Math.abs(mouseX - getX(i));
      if (dist < minDist) { minDist = dist; nearest = i; }
    }
    setHoverIdx(nearest);
  }, [data.length]);

  const fmtDate = (d: string) => {
    if (!d) return "-";
    return new Date(d + "T00:00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short", year: "numeric" });
  };

  const curVal = hoverIdx !== null ? data[hoverIdx] || 0 : 0;
  const prvVal = hoverIdx !== null ? prevData[hoverIdx] || 0 : 0;
  const pctChg = prvVal > 0 ? ((curVal - prvVal) / prvVal * 100).toFixed(1) : "0";
  const isUp = curVal >= prvVal;

  // Tooltip position in SVG coords â†’ convert to percentage
  const tooltipX = hoverIdx !== null ? (getX(hoverIdx) / W) * 100 : 0;
  const tooltipLeft = tooltipX > 65 ? tooltipX - 30 : tooltipX + 2;

  return (
    <div ref={containerRef} style={{ position: "relative" }} onMouseMove={handleMouseMove} onMouseLeave={() => setHoverIdx(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
        <defs>
          <linearGradient id="gFillCur" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.primary} stopOpacity="0.25" />
            <stop offset="100%" stopColor={c.primary} stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="gFillPrv" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9CA3AF" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#9CA3AF" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Y-axis grid lines & labels */}
        {Array.from({ length: yTicks + 1 }).map((_, i) => {
          const val = (niceMax / yTicks) * i;
          const y = getY(val);
          return (
            <g key={`y-${i}`}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={c.borderLight} strokeWidth="1" strokeDasharray={i === 0 ? "0" : "4,3"} />
              <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="8" fill={c.textMuted} fontFamily="inherit">{fmtShort(val)}</text>
            </g>
          );
        })}

        {/* X-axis labels */}
        {labels.map((label, i) => (
          <text key={`x-${i}`} x={getX(i)} y={H - 6} textAnchor="middle" fontSize="8" fill={c.textMuted} fontWeight="400" fontFamily="inherit">
            {label}
          </text>
        ))}

        {/* Previous period area + line */}
        <path d={buildAreaPath(prevData)} fill="url(#gFillPrv)" />
        <path d={buildPath(prevData)} fill="none" stroke="#D1D5DB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {/* Current period area + line */}
        <path d={buildAreaPath(data)} fill="url(#gFillCur)" />
        <path d={buildPath(data)} fill="none" stroke={c.primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Hover vertical dashed line */}
        {hoverIdx !== null && (
          <line x1={getX(hoverIdx)} y1={padT} x2={getX(hoverIdx)} y2={padT + chartH} stroke={c.textMuted} strokeWidth="1" strokeDasharray="4,3" />
        )}

        {/* Data dots â€” only show hovered point prominently */}
        {data.map((val, i) => (
          <circle key={`cd-${i}`} cx={getX(i)} cy={getY(val)} r={hoverIdx === i ? 5 : 3} fill="#fff" stroke={c.primary} strokeWidth={hoverIdx === i ? 2.5 : 1.5} style={{ transition: "r 0.15s" }} />
        ))}
        {prevData.map((val, i) => (
          val > 0 ? <circle key={`pd-${i}`} cx={getX(i)} cy={getY(val)} r={hoverIdx === i ? 4 : 2.5} fill="#fff" stroke="#D1D5DB" strokeWidth={hoverIdx === i ? 2 : 1} /> : null
        ))}
      </svg>

      {/* Tooltip overlay (HTML, not SVG) */}
      {hoverIdx !== null && (
        <div style={{
          position: "absolute", top: "8px", left: `${tooltipLeft}%`,
          background: "#2D3748", borderRadius: "10px", padding: "10px 14px",
          boxShadow: "0 6px 20px rgba(0,0,0,0.25)", zIndex: 10,
          pointerEvents: "none", minWidth: "200px",
        }}>
          {/* Growth badge */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: "3px", padding: "2px 8px", borderRadius: "6px", background: isUp ? "rgba(72,187,120,0.2)" : "rgba(245,101,101,0.2)", marginBottom: "8px" }}>
            <span style={{ fontSize: "10px", fontWeight: 700, color: isUp ? "#48BB78" : "#F56565" }}>{isUp ? "↗" : "↘"} {pctChg}%</span>
          </div>
          {/* Current period */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: c.primary, flexShrink: 0 }} />
            <span style={{ fontSize: "11px", color: "#A0AEC0" }}>{fmtDate(dates[hoverIdx] || "")}</span>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#F56565", marginLeft: "auto" }}>Rp {curVal.toLocaleString("id-ID")}</span>
          </div>
          {/* Previous period */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#A0AEC0", flexShrink: 0 }} />
            <span style={{ fontSize: "11px", color: "#A0AEC0" }}>{fmtDate(prevDates[hoverIdx] || "")}</span>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#fff", marginLeft: "auto" }}>Rp {prvVal.toLocaleString("id-ID")}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// â”€â”€â”€ Ranking Card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function RankCard({ title, icon: Icon, color, items, redirectPath }: {
  title: string;
  icon: React.ElementType;
  color: string;
  items: { name: string; value: string; sub?: string; pct?: number }[];
  redirectPath?: string;
}) {
  return (
    <div className="bg-surface-white rounded-card overflow-hidden shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(43,45,66,0.08)] flex flex-col">
      <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center opacity-80" style={{ backgroundColor: `${color}20` }}>
          <Icon size={16} color={color} />
        </div>
        <span className="text-[14px] font-bold font-display text-text-navy">{title}</span>
      </div>
      <div className="py-2 flex-1">
        {items.length === 0 ? (
          <div className="p-6 text-center text-text-muted text-[13px] font-body">Belum ada data</div>
        ) : items.map((item, i) => (
          <div key={i} className={`flex items-center gap-3 px-5 py-3 ${i < items.length - 1 ? 'border-b border-gray-50' : ''}`}>
            <div
              className="w-10 h-10 rounded-full text-[12px] font-bold flex items-center justify-center"
              style={{
                backgroundColor: i === 0 ? "#2ABDB920" : i === 1 ? "#F4A26120" : i === 2 ? "#E07A5F20" : "#F7F3ED",
                color: i === 0 ? "#2ABDB9" : i === 1 ? "#F4A261" : i === 2 ? "#E07A5F" : "#6B7280",
              }}
            >
              {i + 1}
            </div>
            <div className="flex-1 min-w-0">
              <p className="m-0 text-[14px] font-bold font-body text-text-navy truncate">{item.name}</p>
              {item.sub && <p className="m-0 text-[11px] font-body text-text-muted bg-bg-oatmeal px-2 py-0.5 rounded-full inline-block mt-0.5">{item.sub}</p>}
            </div>
            <div className="text-right">
              <span className="text-[13px] font-bold font-display" style={{ color }}>{item.value}</span>
            </div>
          </div>
        ))}
      </div>
      {/* Lihat Semua Footer */}
      <div className="border-t border-gray-50 px-5 py-3 flex items-center justify-between cursor-pointer hover:bg-bg-oatmeal transition-colors"
           onClick={() => redirectPath && console.log(`Redirect to: ${redirectPath}`)}>
        <span className="text-text-muted font-bold tracking-widest text-[16px] leading-none mb-1">...</span>
        <div className="flex items-center gap-1.5 text-primary-sage hover:text-[#1F8D8A] transition-colors">
          <span className="text-[12px] font-bold font-body">Lihat Semua</span>
          <span className="text-[14px] font-bold">›</span>
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { transactions, taxRate, stock } = useAppStore();

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Period state Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  type PeriodMode = "harian" | "mingguan" | "bulanan" | "custom";
  const [mode, setMode] = useState<PeriodMode>("harian");
  const [refDate, setRefDate] = useState(new Date());
  const [customStart, setCustomStart] = useState(new Date().toISOString().slice(0, 10));
  const [customEnd, setCustomEnd] = useState(new Date().toISOString().slice(0, 10));

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Compute period boundaries Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const { startDate, endDate, periodLabel, prevStart, prevEnd } = useMemo(() => {
    const ref = new Date(refDate);
    let s: Date, e: Date, ps: Date, pe: Date, label: string;

    if (mode === "harian") {
      s = new Date(ref); s.setHours(0, 0, 0, 0);
      e = new Date(ref); e.setHours(23, 59, 59, 999);
      ps = new Date(s); ps.setDate(ps.getDate() - 1);
      pe = new Date(e); pe.setDate(pe.getDate() - 1);
      label = s.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    } else if (mode === "mingguan") {
      const dow = ref.getDay() || 7; // Mon = 1
      s = new Date(ref); s.setDate(ref.getDate() - dow + 1); s.setHours(0, 0, 0, 0);
      e = new Date(s); e.setDate(s.getDate() + 6); e.setHours(23, 59, 59, 999);
      ps = new Date(s); ps.setDate(ps.getDate() - 7);
      pe = new Date(e); pe.setDate(pe.getDate() - 7);
      label = `${s.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} - ${e.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
    } else if (mode === "bulanan") {
      s = new Date(ref.getFullYear(), ref.getMonth(), 1); s.setHours(0, 0, 0, 0);
      e = new Date(ref.getFullYear(), ref.getMonth() + 1, 0); e.setHours(23, 59, 59, 999);
      ps = new Date(ref.getFullYear(), ref.getMonth() - 1, 1);
      pe = new Date(ref.getFullYear(), ref.getMonth(), 0); pe.setHours(23, 59, 59, 999);
      label = s.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
    } else {
      // custom
      s = new Date(customStart + "T00:00:00");
      e = new Date(customEnd + "T23:59:59");
      const diffMs = e.getTime() - s.getTime();
      ps = new Date(s.getTime() - diffMs - 86400000);
      pe = new Date(s.getTime() - 86400000); pe.setHours(23, 59, 59, 999);
      label = `${s.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} - ${e.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
    }

    return {
      startDate: s.toISOString().slice(0, 10),
      endDate: e.toISOString().slice(0, 10),
      periodLabel: label,
      prevStart: ps.toISOString().slice(0, 10),
      prevEnd: pe.toISOString().slice(0, 10),
    };
  }, [mode, refDate, customStart, customEnd]);

  const navigatePeriod = (dir: -1 | 1) => {
    const d = new Date(refDate);
    if (mode === "harian") d.setDate(d.getDate() + dir);
    else if (mode === "mingguan") d.setDate(d.getDate() + dir * 7);
    else if (mode === "bulanan") d.setMonth(d.getMonth() + dir);
    setRefDate(d);
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Filter transaksi sesuai periode Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const periodTxns = useMemo(() =>
    transactions.filter(t => {
      const d = t.timestamp.slice(0, 10);
      return d >= startDate && d <= endDate;
    }),
    [transactions, startDate, endDate]
  );

  const prevPeriodTxns = useMemo(() =>
    transactions.filter(t => {
      const d = t.timestamp.slice(0, 10);
      return d >= prevStart && d <= prevEnd;
    }),
    [transactions, prevStart, prevEnd]
  );

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Computed stats Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const totalOmset = periodTxns.reduce((s, t) => s + t.total, 0);
  const totalTax = periodTxns.reduce((s, t) => s + t.taxAmt, 0);
  const avgOrder = periodTxns.length > 0 ? Math.round(totalOmset / periodTxns.length) : 0;
  const totalNota = periodTxns.length;
  const totalItems = periodTxns.reduce((s, t) => s + t.items.reduce((ss, i) => ss + i.qty, 0), 0);
  const cashTxns = periodTxns.filter(t => t.payMethod === "cash");
  const qrisTxns = periodTxns.filter(t => t.payMethod === "qris");
  const transferTxns = periodTxns.filter(t => t.payMethod === "transfer");

  // Previous period stats for comparison
  const prevOmset = prevPeriodTxns.reduce((s, t) => s + t.total, 0);
  const prevNota = prevPeriodTxns.length;
  const prevAvg = prevNota > 0 ? Math.round(prevOmset / prevNota) : 0;
  const prevItems = prevPeriodTxns.reduce((s, t) => s + t.items.reduce((ss, i) => ss + i.qty, 0), 0);

  const pctChange = (cur: number, prev: number) => prev > 0 ? Math.round(((cur - prev) / prev) * 100) : 0;
  const omsetGrowth = pctChange(totalOmset, prevOmset);
  const notaGrowth = pctChange(totalNota, prevNota);
  const avgGrowth = pctChange(avgOrder, prevAvg);
  const itemsGrowth = pctChange(totalItems, prevItems);

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Chart data: generate date axis based on mode Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const { chartDates, chartLabels, prevChartDates } = useMemo(() => {
    const s = new Date(startDate + "T00:00:00");
    const e = new Date(endDate + "T00:00:00");
    const ps = new Date(prevStart + "T00:00:00");
    const dates: string[] = [];
    const labels: string[] = [];
    const pDates: string[] = [];
    const cur = new Date(s);
    const pCur = new Date(ps);

    while (cur <= e) {
      dates.push(cur.toISOString().slice(0, 10));
      labels.push(cur.toLocaleDateString("id-ID", { day: "numeric", month: "short" }));
      pDates.push(pCur.toISOString().slice(0, 10));
      cur.setDate(cur.getDate() + 1);
      pCur.setDate(pCur.getDate() + 1);
    }
    return { chartDates: dates, chartLabels: labels, prevChartDates: pDates };
  }, [startDate, endDate, prevStart]);

  const dailySales = useMemo(() =>
    chartDates.map(day => transactions.filter(t => t.timestamp.startsWith(day)).reduce((s, t) => s + t.total, 0)),
    [transactions, chartDates]
  );
  const prevDailySales = useMemo(() =>
    prevChartDates.map(day => transactions.filter(t => t.timestamp.startsWith(day)).reduce((s, t) => s + t.total, 0)),
    [transactions, prevChartDates]
  );

  // Smart labels: show fewer labels if too many data points
  const displayLabels = useMemo(() => {
    if (chartLabels.length <= 7) return chartLabels;
    const step = Math.ceil(chartLabels.length / 7);
    return chartLabels.map((l, i) => (i % step === 0 || i === chartLabels.length - 1) ? l : "");
  }, [chartLabels]);

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Top Rankings Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const productSales: Record<string, { qty: number; revenue: number; category: string }> = {};
  const categorySales: Record<string, { qty: number; revenue: number }> = {};
  periodTxns.forEach(t => {
    t.items.forEach(item => {
      if (!productSales[item.name]) productSales[item.name] = { qty: 0, revenue: 0, category: item.category };
      productSales[item.name].qty += item.qty;
      productSales[item.name].revenue += item.qty * item.price;
      if (!categorySales[item.category]) categorySales[item.category] = { qty: 0, revenue: 0 };
      categorySales[item.category].qty += item.qty;
      categorySales[item.category].revenue += item.qty * item.price;
    });
  });

  const topProducts = Object.entries(productSales)
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 5)
    .map(([name, d]) => ({
      name,
      value: fmtRp(d.revenue),
      sub: `${d.qty}x · ${d.category}`,
      pct: totalOmset > 0 ? (d.revenue / totalOmset) * 100 : 0,
    }));

  const topCategories = Object.entries(categorySales)
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 5)
    .map(([name, d]) => ({
      name,
      value: fmtRp(d.revenue),
      sub: `${d.qty} item terjual`,
      pct: totalOmset > 0 ? (d.revenue / totalOmset) * 100 : 0,
    }));

  const memberSpending: Record<string, { total: number; count: number; name: string }> = {};
  periodTxns.forEach(t => {
    if (t.customerId && t.customerName) {
      if (!memberSpending[t.customerName]) memberSpending[t.customerName] = { total: 0, count: 0, name: t.customerName };
      memberSpending[t.customerName].total += t.total;
      memberSpending[t.customerName].count += 1;
    }
  });
  const topMembers = Object.values(memberSpending)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)
    .map(d => ({
      name: d.name,
      value: fmtRp(d.total),
      sub: `${d.count}x kunjungan`,
    }));

  const topInventory = [...stock]
    .sort((a, b) => {
      const aRatio = a.stockCurrent / a.stockMax;
      const bRatio = b.stockCurrent / b.stockMax;
      return aRatio - bRatio;
    })
    .slice(0, 5)
    .map(s => ({
      name: s.name,
      value: `${s.stockCurrent} ${s.unit}`,
      sub: `Min: ${s.stockMin} · Max: ${s.stockMax}`,
      pct: (s.stockCurrent / s.stockMax) * 100,
    }));

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Badge helper Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const Badge = ({ val }: { val: number }) => (
    <div className="flex items-center gap-1 mt-1 font-body">
      {val >= 0 ? <ArrowUpRight size={12} className="text-primary-sage" /> : <ArrowDownRight size={12} className="text-[#E07A5F]" />}
      <span className={`text-[11px] font-bold ${val >= 0 ? "text-primary-sage" : "text-[#E07A5F]"}`}>{val >= 0 ? "+" : ""}{val}%</span>
    </div>
  );

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Period tab style Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const tabClass = (active: boolean) => 
    `px-4 py-[6px] rounded-button border-none text-[13px] transition-all duration-200 cursor-pointer font-body ${
      active ? "bg-primary-sage text-white font-bold shadow-sm" : "bg-transparent text-text-muted font-medium hover:text-text-navy hover:bg-[#E8F0EC]"
    }`;

  const inputClass = "px-3 py-1.5 rounded-button border border-gray-200 bg-surface-white text-[12px] text-text-navy outline-none font-body focus:border-primary-sage focus:ring-1 focus:ring-primary-sage";

  return (
    <div className="flex flex-col flex-1 overflow-auto bg-bg-oatmeal">
      <Header title="Dashboard" subtitle="Ringkasan bisnis dan performa penjualan." />

      <div className="px-6 py-5 flex flex-col gap-4 max-w-7xl mx-auto w-full">

        {/* ── Period Selector ── */}
        <div className="flex items-center justify-between bg-surface-white rounded-card p-3 shadow-soft mb-2">
          <div className="flex gap-1 bg-bg-oatmeal p-1 rounded-card">
            {(["harian", "mingguan", "bulanan", "custom"] as PeriodMode[]).map(m => (
              <button key={m} onClick={() => { setMode(m); setRefDate(new Date()); }}
                className={tabClass(mode === m)}>
                {m === "harian" ? "Hari Ini" : m === "mingguan" ? "Minggu Ini" : m === "bulanan" ? "Bulan Ini" : "Kustom"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {mode !== "custom" && (
              <>
                <button onClick={() => navigatePeriod(-1)} className="w-8 h-8 rounded-button border border-gray-200 bg-transparent flex items-center justify-center text-text-muted hover:bg-bg-oatmeal transition-colors cursor-pointer">‹</button>
                <span className="text-[14px] font-bold font-display text-text-navy min-w-[160px] text-center">{periodLabel}</span>
                <button onClick={() => navigatePeriod(1)} className="w-8 h-8 rounded-button border border-gray-200 bg-transparent flex items-center justify-center text-text-muted hover:bg-bg-oatmeal transition-colors cursor-pointer">›</button>
              </>
            )}
            {mode === "custom" && (
              <>
                <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className={inputClass} />
                <span className="text-sm text-text-muted">—</span>
                <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className={inputClass} />
              </>
            )}
          </div>
        </div>

        {/* ── KPI Hero Cards ── */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total Penjualan", value: fmtRp(totalOmset), icon: TrendingUp, fg: "text-primary-sage", bg: "bg-[#E8F0EC]", growth: omsetGrowth },
            { label: "Total Nota", value: String(totalNota), icon: FileText, fg: "text-primary-sage", bg: "bg-[#E8F0EC]", growth: notaGrowth },
            { label: "Rata-rata / Nota", value: fmtRp(avgOrder), icon: DollarSign, fg: "text-accent-peach", bg: "bg-[#FFF2E5]", growth: avgGrowth },
            { label: "Item Terjual", value: String(totalItems), icon: ShoppingBag, fg: "text-primary-sage", bg: "bg-[#E8F0EC]", growth: itemsGrowth },
          ].map(s => (
            <div key={s.label} className="bg-surface-white rounded-card p-5 shadow-soft relative overflow-hidden transition-transform duration-300 hover:-translate-y-1">
              <div className={`absolute -top-3 -right-3 w-16 h-16 rounded-full opacity-60 ${s.bg}`} />
              <div className="flex items-center justify-between mb-4 relative z-10">
                <p className="m-0 text-sm font-body text-text-muted font-medium">{s.label}</p>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${s.bg}`}>
                  <s.icon size={18} className={s.fg} />
                </div>
              </div>
              <p className="m-0 mb-1 text-[28px] font-display font-bold text-text-navy relative z-10">{s.value}</p>
              <Badge val={s.growth} />
            </div>
          ))}
        </div>

        {/* ── Sales Chart + Payment Breakdown ── */}
        <div className="grid grid-cols-[2fr_1fr] gap-4 mb-4">
          {/* Chart */}
          <div className="bg-surface-white rounded-card p-6 shadow-soft flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="m-0 mb-1 text-[16px] font-bold font-display text-text-navy">Grafik Penjualan</h4>
                <p className="m-0 text-[12px] font-body text-text-muted">{periodLabel}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-1 rounded-full bg-gray-300" />
                  <span className="text-[11px] font-body text-text-muted">Periode Sebelumnya</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-1 rounded-full bg-primary-sage" />
                  <span className="text-[11px] font-body font-bold text-primary-sage">Total Penjualan</span>
                </div>
              </div>
            </div>
            <div className="flex-1 min-h-[220px]">
              <SalesLineChart data={dailySales} prevData={prevDailySales} labels={displayLabels} dates={chartDates} prevDates={prevChartDates} height={220} />
            </div>
          </div>

          {/* Payment breakdown - Doughnut */}
          <div className="bg-surface-white rounded-card p-6 shadow-soft flex flex-col">
            <h4 className="m-0 mb-4 text-[16px] font-bold font-display text-text-navy">Metode Pembayaran</h4>
            <div className="flex-1 flex flex-col justify-center">
              {[
                { label: "Tunai", count: cashTxns.length, amount: cashTxns.reduce((s, t) => s + t.total, 0), color: "bg-[#2ABDB9]", text: "text-[#2ABDB9]", fill: "#2ABDB9", icon: "💵" },
                { label: "QRIS", count: qrisTxns.length, amount: qrisTxns.reduce((s, t) => s + t.total, 0), color: "bg-[#F4A261]", text: "text-[#F4A261]", fill: "#F4A261", icon: "📱" },
                { label: "Transfer", count: transferTxns.length, amount: transferTxns.reduce((s, t) => s + t.total, 0), color: "bg-[#E07A5F]", text: "text-[#E07A5F]", fill: "#E07A5F", icon: "🏦" },
              ].map(row => {
                const pct = totalOmset > 0 ? (row.amount / totalOmset) * 100 : 0;
                return (
                  <div key={row.label} className="mb-4">
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px]">{row.icon}</span>
                        <span className="text-[13px] font-body text-text-navy font-medium">{row.label}</span>
                        <span className="text-[10px] font-body text-text-muted bg-bg-oatmeal px-2 py-0.5 rounded-full">{row.count}x</span>
                      </div>
                      <span className={`text-[13px] font-bold font-display ${row.text}`}>{fmtRp(row.amount)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-500 w-[${pct}%]`} style={{ width: `${pct}%`, backgroundColor: row.fill }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 p-3 rounded-[12px] bg-bg-oatmeal flex justify-between items-center">
              <span className="text-[13px] font-bold font-body text-text-muted">Total</span>
              <span className="text-[16px] font-bold font-display text-primary-sage">{fmtRp(totalOmset)}</span>
            </div>
          </div>
        </div>

        {/* ── Top Rankings Grid ── */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <RankCard title="Top Produk" icon={Coffee} color="#2ABDB9" items={topProducts} redirectPath="/laporan" />
          <RankCard title="Top Kategori" icon={ShoppingBag} color="#F4A261" items={topCategories} redirectPath="/laporan" />
          <RankCard title="Top Member" icon={Crown} color="#E07A5F" items={topMembers} redirectPath="/marketing" />
          <RankCard title="Stok Kritis" icon={Package} color="#D81E5B" items={topInventory} redirectPath="/inventori" />
        </div>

        {/* ── Quick Stats Row ── */}
        <div className="grid grid-cols-3 gap-4 pb-8">
          {[
            { label: "PPN Terkumpul", value: fmtRp(totalTax), desc: `${taxRate}% dari omset`, color: "text-[#2ABDB9]", bg: "bg-[#2ABDB9]/10", icon: Receipt },
            { label: "Nota Manual (1/5)", value: fmtRp(Math.round(totalTax / 5)), desc: "Porsi nota manual", color: "text-[#F4A261]", bg: "bg-[#F4A261]/10", icon: FileText },
            { label: "Pajak Nasional (4/5)", value: fmtRp(totalTax - Math.round(totalTax / 5)), desc: "Disetorkan ke negara", color: "text-[#E07A5F]", bg: "bg-[#E07A5F]/10", icon: DollarSign },
          ].map(row => (
            <div key={row.label} className="bg-surface-white rounded-[16px] p-5 shadow-sm flex items-center gap-4 transition-transform duration-300 hover:-translate-y-1">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${row.bg}`}>
                <row.icon size={20} className={row.color} />
              </div>
              <div>
                <p className="m-0 mb-1 text-[12px] font-body text-text-muted font-medium">{row.label}</p>
                <p className={`m-0 text-[18px] font-bold font-display ${row.color}`}>{row.value}</p>
                <p className="m-0 mt-1 text-[11px] font-body text-text-muted">{row.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}




