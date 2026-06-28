// ===================================================
// Print Service — KafePro
// Mendukung 4 tipe receipt: kasir, checker, bar, kitchen
// Format: Kuitansi thermal printer (58mm / 80mm)
// ===================================================

import { fmtRp } from "./taxUtils";

export type PrinterType = "kasir" | "checker" | "bar" | "kitchen";

export interface PrintItem {
    name: string;
    qty: number;
    price: number;
    category: string;
    note?: string;
}

export interface PrintData {
    orderNo: string;
    tableNo: string;
    cashierName: string;
    outletName: string;
    outletAddress?: string;
    outletPhone?: string;
    items: PrintItem[];
    subtotal: number;
    discountAmt: number;
    taxAmount: number;
    total: number;
    payMethod: string;
    cashReceived?: number;
    change?: number;
    customerName?: string;
    taxRate: number;
    timestamp: Date;
    wifiConfig?: { ssid: string; password: string };
}

function getPrinterLabel(type: PrinterType): string {
    const labels: Record<PrinterType, string> = {
        kasir: "KASIR",
        checker: "CHECKER",
        bar: "BAR",
        kitchen: "KITCHEN",
    };
    return labels[type];
}

function filterItemsByPrinter(items: PrintItem[], type: PrinterType): PrintItem[] {
    if (type === "kasir" || type === "checker") return items; // semua item
    if (type === "bar") return items.filter(i =>
        ["Kopi", "Non-Kopi", "Minuman"].includes(i.category)
    );
    if (type === "kitchen") return items.filter(i =>
        ["Makanan", "Dessert"].includes(i.category)
    );
    return items;
}

function buildReceiptHTML(type: PrinterType, data: PrintData): string {
    const relevantItems = filterItemsByPrinter(data.items, type);
    const isFinancial = type === "kasir";
    const label = getPrinterLabel(type);
    const time = data.timestamp.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const date = data.timestamp.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" });

    // ─── Build item rows (kuitansi style) ───
    const itemRows = relevantItems.map(item => {
        const itemTotal = item.price * item.qty;
        const priceFormatted = item.price.toLocaleString("id-ID");
        return `
        <tr>
          <td colspan="2" style="padding-top:4px;">${item.name}</td>
        </tr>
        <tr>
          <td>${item.qty}x @${priceFormatted}</td>
          <td style="text-align:right">${itemTotal.toLocaleString("id-ID")}</td>
        </tr>`;
    }).join("");

    // ─── Financial summary section ───
    const payLabel = data.payMethod === "cash" ? "Tunai" : data.payMethod === "transfer" ? "Transfer" : data.payMethod.toUpperCase();

    const financialSection = isFinancial ? `
        <tr><td colspan="2"><div class="sep"></div></td></tr>
        <tr class="sum-row">
          <td>Subtotal ${relevantItems.reduce((s, i) => s + i.qty, 0)} Produk</td>
          <td style="text-align:right">${data.subtotal.toLocaleString("id-ID")}</td>
        </tr>
        ${data.discountAmt > 0 ? `
        <tr class="sum-row">
          <td>Potongan</td>
          <td style="text-align:right">- ${data.discountAmt.toLocaleString("id-ID")}</td>
        </tr>` : ""}
        ${data.taxAmount > 0 ? `
        <tr class="sum-row">
          <td>Pajak</td>
          <td style="text-align:right">${data.taxAmount.toLocaleString("id-ID")}</td>
        </tr>` : ""}
        <tr class="sum-row">
          <td>Pembulatan</td>
          <td style="text-align:right">0</td>
        </tr>
        <tr class="total-row">
          <td><strong>Total Tagihan</strong></td>
          <td style="text-align:right"><strong>${data.total.toLocaleString("id-ID")}</strong></td>
        </tr>
        <tr><td colspan="2"><div class="line-sep">--------------------------------</div></td></tr>
        <tr class="sum-row">
          <td>${payLabel}</td>
          <td style="text-align:right">${(data.cashReceived || data.total).toLocaleString("id-ID")}</td>
        </tr>
        <tr class="sum-row">
          <td><strong>Total Bayar</strong></td>
          <td style="text-align:right"><strong>${data.total.toLocaleString("id-ID")}</strong></td>
        </tr>
    ` : "";

    // ─── Footer text ───
    const footerText = isFinancial
        ? `<div style="text-align:center;margin-top:10px;">
             <strong>WiFi : ${data.wifiConfig?.ssid || "-"}</strong><br>
             <strong>Password : ${data.wifiConfig?.password || "-"}</strong><br>
             <div style="margin-top:6px;font-weight:bold;font-size:11px">Terbayar</div>
             <div style="margin-top:4px;letter-spacing:1px">&lt;----${date} ${time}----&gt;</div>
           </div>`
        : `--- ${label} COPY ---`;

    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Kuitansi - ${data.orderNo}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Courier New', 'Consolas', monospace;
          font-size: 11px;
          color: #000;
          background: #fff;
          display: flex;
          justify-content: center;
          padding: 0;
        }
        .receipt {
          width: 260px;
          padding: 12px 10px;
          background: #fff;
        }
        .header {
          text-align: center;
          padding-bottom: 8px;
          margin-bottom: 0px;
        }
        .header .brand {
          font-size: 14px;
          font-weight: bold;
          letter-spacing: 0.5px;
          margin-bottom: 4px;
        }
        .header .addr {
          font-size: 10px;
          color: #333;
          line-height: 1.3;
        }
        .info-table {
          width: 100%;
          border-collapse: collapse;
          margin: 4px 0;
        }
        .info-table td {
          font-size: 11px;
          padding: 1px 0;
          vertical-align: top;
        }
        .info-table .label {
          width: 90px;
        }
        .info-table .val {
          text-align: left;
          padding-left: 4px;
        }
        .sep {
          border-top: 1px dashed #000;
          margin: 6px 0;
        }
        .sep-double {
          border-top: 1px double #000;
          border-bottom: 1px double #000;
          height: 3px;
          margin: 6px 0;
        }
        .line-sep {
            letter-spacing: -1px;
            font-weight: bold;
            margin: 4px 0;
        }
        .items-table {
          width: 100%;
          border-collapse: collapse;
        }
        .items-table td {
          font-size: 11px;
          padding: 0 0;
          vertical-align: top;
        }
        .sum-row td {
          font-size: 11px;
          padding: 1px 0;
        }
        .total-row td {
          font-size: 12px;
          font-weight: bold;
          padding: 3px 0;
        }
        .footer {
          text-align: center;
          margin-top: 10px;
          font-size: 10px;
          color: #000;
          line-height: 1.4;
        }
        @media print {
          @page { margin: 0; size: 80mm auto; }
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <div class="receipt">

        <!-- ═══ HEADER ═══ -->
        <div class="header">
          <div class="brand">${data.outletName.toUpperCase()}</div>
          ${data.outletAddress ? `<div class="addr">${data.outletAddress}</div>` : ""}
          ${data.outletPhone ? `<div class="addr">Kota Mojokerto</div>` : ""}
        </div>

        <div class="line-sep">================================</div>

        <!-- ═══ INFO ═══ -->
        <table class="info-table">
          <tr>
            <td class="label">No Nota</td>
            <td class="val">: ${data.orderNo}</td>
          </tr>
          <tr>
            <td class="label">Waktu</td>
            <td class="val">: ${date} ${time}</td>
          </tr>
          <tr>
            <td class="label">Order</td>
            <td class="val">: ${data.customerName || "Customer"}</td>
          </tr>
          <tr>
            <td class="label">Kasir</td>
            <td class="val">: ${data.cashierName}</td>
          </tr>
          <tr>
            <td class="label">Jenis Order</td>
            <td class="val">: Dine-in</td>
          </tr>
          <tr>
            <td class="label">Nama Order</td>
            <td class="val">: ${data.customerName || "-"}</td>
          </tr>
          <tr>
            <td class="label">Table</td>
            <td class="val">: ${data.tableNo || "Free Table"}</td>
          </tr>
        </table>

        <div class="line-sep">--------------------------------</div>

        <!-- ═══ ITEMS ═══ -->
        <table class="items-table">
          ${relevantItems.length === 0
            ? `<tr><td colspan="2" style="text-align:center;font-style:italic;padding:8px 0">Tidak ada item</td></tr>`
            : itemRows
          }
          <tr class="line-sep"><td colspan="2">--------------------------------</td></tr>
          ${financialSection}
        </table>

        <div class="line-sep">================================</div>

        <!-- ═══ FOOTER ═══ -->
        <div class="footer">
          ${footerText}
        </div>

      </div>
    </body>
    </html>
  `;
}

export function printReceipt(type: PrinterType, data: PrintData): void {
    const html = buildReceiptHTML(type, data);
    const win = window.open("", `_print_${type}`, "width=320,height=600,toolbar=no,menubar=no");
    if (!win) {
        alert("Popup diblokir! Izinkan popup untuk fitur print.");
        return;
    }
    win.document.write(html);
    win.document.close();
    setTimeout(() => {
        win.focus();
        win.print();
        setTimeout(() => win.close(), 1000);
    }, 300);
}

/** Print ke semua 4 printer sekaligus */
export function printAllReceipts(data: PrintData, activePrinters: PrinterType[] = ["kasir", "checker", "bar", "kitchen"]): void {
    // Delay antar print agar tidak crash browser
    activePrinters.forEach((type, i) => {
        setTimeout(() => printReceipt(type, data), i * 800);
    });
}

export function generateOrderNo(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `TRX-${pad(now.getHours())}${pad(now.getMinutes())}-${Math.floor(Math.random() * 9000) + 1000}`;
}
