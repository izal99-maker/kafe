// ===================================================
// Tax Utilities — KafePro
// Aturan Majoo 1:4:
//   Dari setiap Rp 5 pajak → Rp 1 nota manual, Rp 4 pajak nasional
//   Artinya: nota manual = (1/5) PPN, pajak nasional = (4/5) PPN
// ===================================================

export const DEFAULT_TAX_RATE = 11; // 11% PPN

/** Ambil tax rate dari localStorage, fallback ke default */
export function getTaxRate(): number {
    try {
        const saved = localStorage.getItem("kafepro_tax_rate");
        if (saved) return parseFloat(saved);
    } catch { }
    return DEFAULT_TAX_RATE;
}

export function saveTaxRate(rate: number) {
    try {
        localStorage.setItem("kafepro_tax_rate", String(rate));
    } catch { }
}

export interface TaxBreakdown {
    subtotal: number;
    discountAmount: number;
    taxableAmount: number;
    taxRate: number;
    taxAmount: number;
    manualNotaPortion: number;   // 1/5 dari pajak (nota manual)
    nationalTaxPortion: number;  // 4/5 dari pajak (nasional)
    total: number;
}

/**
 * Hitung pajak dengan aturan Majoo 1:4
 * @param subtotal  jumlah sebelum diskon & pajak
 * @param discountPct  persen diskon (0-100)
 * @param taxRate  persen pajak (default getTaxRate())
 */
export function calcTax(
    subtotal: number,
    discountPct: number = 0,
    taxRate?: number
): TaxBreakdown {
    const rate = taxRate ?? getTaxRate();
    const discountAmount = Math.round((subtotal * discountPct) / 100);
    const taxableAmount = subtotal - discountAmount;
    const taxAmount = Math.round((taxableAmount * rate) / 100);
    // Majoo 1:4 → total 5 bagian: 1 nota manual, 4 nasional
    const manualNotaPortion = Math.round(taxAmount / 5);
    const nationalTaxPortion = taxAmount - manualNotaPortion;
    const total = taxableAmount + taxAmount;

    return {
        subtotal,
        discountAmount,
        taxableAmount,
        taxRate: rate,
        taxAmount,
        manualNotaPortion,
        nationalTaxPortion,
        total,
    };
}

/**
 * Hitung laporan pajak harian berdasarkan omset
 * Simulasi omset default: Rp 3.000.000/hari
 */
export function calcDailyTaxReport(omset: number = 3_000_000, taxRate?: number) {
    const rate = taxRate ?? getTaxRate();
    const ppn = Math.round((omset * rate) / 100);
    const manualNota = Math.round(ppn / 5);
    const nationalTax = ppn - manualNota;
    const netAfterTax = omset - ppn;

    return {
        omset,
        taxRate: rate,
        ppn,
        manualNota,
        nationalTax,
        netAfterTax,
        breakdown: `${rate}% dari Rp ${omset.toLocaleString("id-ID")} = Rp ${ppn.toLocaleString("id-ID")} PPN. Rasio 1:4 → Nota Manual Rp ${manualNota.toLocaleString("id-ID")}, Pajak Nasional Rp ${nationalTax.toLocaleString("id-ID")}`,
    };
}

export const fmtRp = (v: number) =>
    "Rp " + Math.abs(v).toLocaleString("id-ID");
