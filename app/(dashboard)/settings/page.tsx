"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Building2, Bell, MessageSquare, Key } from "lucide-react";

const settingsSchema = z.object({
    name: z.string().min(1).max(150),
    business_type: z.string().optional().nullable(),
    phone_wa: z.string().optional().nullable(),
    settings: z.object({
        timezone: z.string().default("Asia/Jakarta"),
        auto_order: z.boolean().default(false),
        notification_channel: z.enum(["whatsapp", "email", "both"]).default("whatsapp"),
        fonnte_api_key: z.string().optional(),
    }).optional(),
});
type SettingsForm = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
    const { data: tenant, isLoading } = trpc.tenants.getCurrent.useQuery();
    const update = trpc.tenants.update.useMutation({
        onSuccess: () => toast.success("Pengaturan berhasil disimpan!"),
        onError: (e) => toast.error(e.message),
    });

    const { register, handleSubmit, formState: { errors } } = useForm<SettingsForm>({
        resolver: zodResolver(settingsSchema) as any, // eslint-disable-line
        values: tenant ? {
            name: tenant.name,
            business_type: tenant.business_type,
            phone_wa: tenant.phone_wa,
            settings: {
                timezone: (tenant.settings as { timezone?: string })?.timezone ?? "Asia/Jakarta",
                auto_order: (tenant.settings as { auto_order?: boolean })?.auto_order ?? false,
                notification_channel: ((tenant.settings as { notification_channel?: string })?.notification_channel as "whatsapp" | "email" | "both") ?? "whatsapp",
                fonnte_api_key: (tenant.settings as { fonnte_api_key?: string })?.fonnte_api_key ?? "",
            },
        } : undefined,
    });

    if (isLoading) return (
        <div className="flex items-center justify-center h-48">
            <Loader2 className="w-8 h-8 animate-spin text-[#0f766e]" />
        </div>
    );

    return (
        <div className="space-y-6 max-w-2xl">
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Pengaturan</h1>
                <p className="text-gray-500 text-sm">Kelola profil usaha dan konfigurasi StokPintar</p>
            </div>

            <form onSubmit={handleSubmit((d) => update.mutate(d))} className="space-y-6">
                {/* Business Profile */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Building2 className="w-4 h-4 text-[#0f766e]" />
                            Profil Usaha
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Nama Usaha *</label>
                            <Input {...register("name")} />
                            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Jenis Usaha</label>
                                <select
                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                    {...register("business_type")}
                                >
                                    <option value="">Pilih jenis</option>
                                    <option value="warung_makan">Warung Makan</option>
                                    <option value="bakery">Bakery</option>
                                    <option value="katering">Katering</option>
                                    <option value="kafe">Kafe</option>
                                    <option value="toko_roti">Toko Roti</option>
                                    <option value="lainnya">Lainnya</option>
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">No. WhatsApp Pemilik</label>
                                <Input placeholder="08123456789" {...register("phone_wa")} />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Notifications */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Bell className="w-4 h-4 text-[#0f766e]" />
                            Notifikasi
                        </CardTitle>
                        <CardDescription>Atur bagaimana Anda ingin menerima peringatan stok</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Channel Notifikasi</label>
                            <select
                                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                {...register("settings.notification_channel")}
                            >
                                <option value="whatsapp">WhatsApp saja</option>
                                <option value="email">Email saja</option>
                                <option value="both">WhatsApp + Email</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-3 py-2">
                            <input
                                type="checkbox"
                                id="auto_order"
                                className="h-4 w-4 rounded border-gray-300 accent-[#0f766e]"
                                {...register("settings.auto_order")}
                            />
                            <div>
                                <label htmlFor="auto_order" className="text-sm font-medium cursor-pointer">
                                    Auto Purchase Order
                                </label>
                                <p className="text-xs text-gray-400">
                                    Buat PO otomatis ke supplier saat stok menipis (butuh reorder_qty & supplier pada bahan baku)
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Fonnte API */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <MessageSquare className="w-4 h-4 text-[#0f766e]" />
                            Integrasi WhatsApp (Fonnte)
                        </CardTitle>
                        <CardDescription>
                            Diperlukan untuk mengirim notifikasi WA. Daftar di{" "}
                            <a href="https://fonnte.com" target="_blank" rel="noopener noreferrer" className="text-[#0f766e] hover:underline">fonnte.com</a>
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="space-y-1">
                            <label className="text-sm font-medium flex items-center gap-1">
                                <Key className="w-3.5 h-3.5" /> API Key Fonnte
                            </label>
                            <Input
                                type="password"
                                placeholder="Masukkan API key dari Fonnte"
                                {...register("settings.fonnte_api_key")}
                            />
                            <p className="text-xs text-gray-400">API key disimpan terenkripsi dan tidak pernah ditampilkan.</p>
                        </div>
                    </CardContent>
                </Card>

                {/* Timezone */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Zona Waktu</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <select
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                            {...register("settings.timezone")}
                        >
                            <option value="Asia/Jakarta">WIB (Asia/Jakarta)</option>
                            <option value="Asia/Makassar">WITA (Asia/Makassar)</option>
                            <option value="Asia/Jayapura">WIT (Asia/Jayapura)</option>
                        </select>
                    </CardContent>
                </Card>

                <Button type="submit" disabled={update.isPending} className="w-full sm:w-auto px-8">
                    {update.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Pengaturan"}
                </Button>
            </form>
        </div>
    );
}
