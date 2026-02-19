const FONNTE_API_URL = "https://api.fonnte.com/send";

interface SendMessageParams {
    phone: string;
    message: string;
    apiKey?: string;
}

interface FontteResponse {
    status: boolean;
    message?: string;
    id?: string;
}

export async function sendWhatsApp(params: SendMessageParams): Promise<FontteResponse> {
    const apiKey = params.apiKey ?? process.env.FONNTE_API_KEY;

    if (!apiKey) {
        console.warn("[WhatsApp] FONNTE_API_KEY not configured — skipping message");
        return { status: false, message: "API key not configured" };
    }

    const phone = params.phone.replace(/[^0-9]/g, "");

    try {
        const response = await fetch(FONNTE_API_URL, {
            method: "POST",
            headers: {
                Authorization: apiKey,
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
                target: phone,
                message: params.message,
            }).toString(),
        });

        if (!response.ok) {
            console.error("[WhatsApp] HTTP error:", response.status, response.statusText);
            return { status: false, message: `HTTP ${response.status}` };
        }

        const data = (await response.json()) as FontteResponse;
        return data;
    } catch (error) {
        console.error("[WhatsApp] Send failed:", error);
        return {
            status: false,
            message: error instanceof Error ? error.message : "Unknown error",
        };
    }
}

// Message templates
export function buildLowStockMessage(params: {
    ingredientName: string;
    currentStock: number;
    unit: string;
    minimumStock: number;
    dashboardUrl: string;
}): string {
    return `⚠️ *STOK MENIPIS* — StokPintar

Hai, stok bahan baku Anda hampir habis!

📦 *${params.ingredientName}*
Stok saat ini: *${params.currentStock} ${params.unit}*
Batas minimum: ${params.minimumStock} ${params.unit}

Segera lakukan pemesanan ke supplier Anda.
👉 Lihat detail: ${params.dashboardUrl}`;
}

export function buildOutOfStockMessage(params: {
    ingredientName: string;
    unit: string;
    dashboardUrl: string;
}): string {
    return `🚨 *STOK HABIS* — StokPintar

Stok bahan baku berikut telah *habis*!

📦 *${params.ingredientName}*
Stok saat ini: *0 ${params.unit}*

Segera lakukan pemesanan ke supplier Anda.
👉 Lihat detail: ${params.dashboardUrl}`;
}

export function buildAutoPOSupplierMessage(params: {
    supplierContactName: string;
    tenantName: string;
    poNumber: string;
    date: string;
    itemsList: string;
    totalAmount: string;
    confirmUrl: string;
    rejectUrl: string;
}): string {
    return `📋 *PURCHASE ORDER BARU* — StokPintar

Halo ${params.supplierContactName},

Anda menerima Purchase Order dari *${params.tenantName}*

No. PO: *${params.poNumber}*
Tanggal: ${params.date}

📦 Detail Pesanan:
${params.itemsList}

Total: Rp ${params.totalAmount}

Harap konfirmasi pesanan ini:
✅ Terima: ${params.confirmUrl}
❌ Tolak: ${params.rejectUrl}

Link berlaku 7 hari.`;
}

export function buildAutoPOOwnerMessage(params: {
    ingredientName: string;
    poNumber: string;
    supplierName: string;
    quantity: number;
    unit: string;
    dashboardUrl: string;
}): string {
    return `🤖 *AUTO PURCHASE ORDER* — StokPintar

Purchase Order otomatis telah dibuat!

📦 Bahan: *${params.ingredientName}*
No. PO: *${params.poNumber}*
Supplier: ${params.supplierName}
Qty: ${params.quantity} ${params.unit}

PO telah dikirim ke supplier.
👉 Lihat PO: ${params.dashboardUrl}`;
}
