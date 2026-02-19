"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Bell, CheckCheck, AlertTriangle, Package } from "lucide-react";
import { formatDate, formatNumber } from "@/lib/utils";

const alertTypeLabels: Record<string, { label: string; color: string }> = {
    low_stock: { label: "Stok Menipis", color: "text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-950" },
    out_of_stock: { label: "Stok Habis", color: "text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950" },
    expiry_soon: { label: "Kadaluarsa", color: "text-orange-600 bg-orange-50 dark:text-orange-400 dark:bg-orange-950" },
};

const statusLabels: Record<string, { label: string; color: string }> = {
    pending: { label: "Baru", color: "bg-blue-100 text-blue-600" },
    sent: { label: "Terkirim", color: "bg-green-100 text-green-600" },
    failed: { label: "Gagal", color: "bg-red-100 text-red-600" },
    acknowledged: { label: "Diterima", color: "bg-gray-100 text-gray-500" },
};

export default function AlertsPage() {
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(1);

    const { data, isLoading, refetch } = trpc.alerts.list.useQuery({
        page, pageSize: 30,
        status: statusFilter as "pending" | "sent" | "failed" | "acknowledged" | undefined || undefined,
    });

    const acknowledge = trpc.alerts.acknowledge.useMutation({
        onSuccess: () => { toast.success("Peringatan ditandai terbaca."); refetch(); },
    });

    const acknowledgeAll = trpc.alerts.acknowledgeAll.useMutation({
        onSuccess: () => { toast.success("Semua peringatan ditandai terbaca."); refetch(); },
    });

    const pendingCount = data?.items.filter(a => a.status === "pending" || a.status === "sent").length ?? 0;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Peringatan Stok</h1>
                    <p className="text-gray-500 text-sm">
                        {data?.total ?? 0} total peringatan
                        {pendingCount > 0 && ` • ${pendingCount} belum dibaca`}
                    </p>
                </div>
                {pendingCount > 0 && (
                    <Button variant="outline" onClick={() => acknowledgeAll.mutate()} className="gap-2">
                        <CheckCheck className="w-4 h-4" /> Tandai Semua Terbaca
                    </Button>
                )}
            </div>

            {/* Status Tabs */}
            <div className="flex flex-wrap gap-2">
                {[
                    { value: "", label: "Semua" },
                    { value: "pending", label: "Baru" },
                    { value: "sent", label: "Terkirim" },
                    { value: "acknowledged", label: "Diterima" },
                    { value: "failed", label: "Gagal" },
                ].map(opt => (
                    <button
                        key={opt.value}
                        onClick={() => { setStatusFilter(opt.value); setPage(1); }}
                        className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${statusFilter === opt.value
                                ? "bg-[#0f766e] text-white"
                                : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                            }`}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>

            {/* Alert List */}
            <div className="space-y-3">
                {isLoading ? (
                    [...Array(6)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)
                ) : !data?.items.length ? (
                    <div className="text-center py-16 text-gray-400">
                        <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
                        <p className="font-medium">Tidak ada peringatan</p>
                        <p className="text-xs mt-1">Stok semua bahan baku masih aman 🎉</p>
                    </div>
                ) : (
                    data.items.map((alert) => {
                        const alertType = alertTypeLabels[alert.alert_type];
                        const alertStatus = statusLabels[alert.status];
                        const isUnread = alert.status === "pending" || alert.status === "sent";
                        return (
                            <Card
                                key={alert.id}
                                className={`transition-all ${isUnread ? "border-yellow-200 dark:border-yellow-900 bg-yellow-50/30 dark:bg-yellow-950/20" : ""}`}
                            >
                                <CardContent className="p-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-start gap-3">
                                            <div className={`mt-0.5 p-2 rounded-lg ${alertType?.color ?? ""}`}>
                                                {alert.alert_type === "out_of_stock" ? (
                                                    <AlertTriangle className="w-4 h-4" />
                                                ) : (
                                                    <Package className="w-4 h-4" />
                                                )}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${alertType?.color}`}>
                                                        {alertType?.label ?? alert.alert_type}
                                                    </span>
                                                    {isUnread && (
                                                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse-dot" />
                                                    )}
                                                </div>
                                                <p className="font-semibold text-gray-900 dark:text-white mt-1">
                                                    {alert.ingredients?.name}
                                                </p>
                                                <p className="text-sm text-gray-500">
                                                    Stok saat peringatan:{" "}
                                                    <strong>{formatNumber(alert.stock_at_alert ?? 0, alert.ingredients?.unit)}</strong>
                                                    {" "}(min: {formatNumber(alert.ingredients?.minimum_stock ?? 0, alert.ingredients?.unit)})
                                                </p>
                                                <p className="text-xs text-gray-400 mt-1">{formatDate(alert.created_at)}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2 flex-shrink-0">
                                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${alertStatus?.color}`}>
                                                {alertStatus?.label ?? alert.status}
                                            </span>
                                            {isUnread && (
                                                <button
                                                    onClick={() => acknowledge.mutate({ id: alert.id })}
                                                    className="text-xs text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                                                >
                                                    <CheckCheck className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })
                )}
            </div>
        </div>
    );
}
