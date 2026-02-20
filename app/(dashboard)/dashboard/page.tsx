"use client";

import { trpc } from "@/lib/trpc/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Package, AlertTriangle, ShoppingCart, TrendingDown,
    Plus, Minus, ArrowLeftRight, Bell, BookOpen
} from "lucide-react";
import { formatNumber, formatDate, getMovementTypeLabel, getMovementTypeColor } from "@/lib/utils";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import Link from "next/link";
import { UserGuideDialog } from "@/components/dashboard/user-guide-dialog";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

// Stat card component
function StatCard({
    title, value, icon: Icon, color, subtitle, isLoading
}: {
    title: string;
    value: number | string;
    icon: React.ElementType;
    color: string;
    subtitle?: string;
    isLoading?: boolean;
}) {
    if (isLoading) return <Skeleton className="h-32 rounded-xl" />;
    return (
        <Card className="overflow-hidden">
            <CardContent className="p-6">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
                        <p className="text-3xl font-bold mt-1 text-gray-900 dark:text-white">{value}</p>
                        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
                    </div>
                    <div className={`p-3 rounded-xl ${color}`}>
                        <Icon className="w-5 h-5" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// Live Alert Banner
function LiveAlertBanner({ tenantId }: { tenantId: string }) {
    const { data: alerts, refetch } = trpc.alerts.getLiveAlerts.useQuery();
    const acknowledge = trpc.alerts.acknowledgeAll.useMutation({
        onSuccess: () => { refetch(); toast.success("Semua peringatan ditandai terbaca."); }
    });
    const supabase = createClient();

    useEffect(() => {
        const channel = supabase
            .channel(`alerts-${tenantId}`)
            .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "stock_alerts", filter: `tenant_id=eq.${tenantId}` },
                (payload) => {
                    console.log("[Realtime] New alert:", payload);
                    refetch();
                    toast.warning("⚠️ Peringatan stok baru!", {
                        description: "Ada bahan baku yang stoknya menipis.",
                        action: { label: "Lihat", onClick: () => window.location.href = "/alerts" },
                    });
                }
            )
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [tenantId, supabase, refetch]);

    if (!alerts?.length) return null;

    return (
        <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-500 animate-pulse-dot" />
                    <p className="font-semibold text-red-700 dark:text-red-400">
                        {alerts.length} bahan baku butuh perhatian segera
                    </p>
                </div>
                <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:text-red-700 hover:bg-red-100"
                    onClick={() => acknowledge.mutate()}
                >
                    Tandai semua terbaca
                </Button>
            </div>
            <div className="space-y-1">
                {alerts.slice(0, 3).map((alert) => (
                    <div key={alert.id} className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                        <span>
                            <strong>{alert.ingredients?.name}</strong> — stok{" "}
                            {formatNumber(alert.stock_at_alert ?? 0, alert.ingredients?.unit ?? "")}
                        </span>
                    </div>
                ))}
                {alerts.length > 3 && (
                    <Link href="/alerts" className="text-xs text-red-500 hover:underline">
                        + {alerts.length - 3} peringatan lainnya
                    </Link>
                )}
            </div>
        </div>
    );
}

// Quick Actions
function QuickActions({ onOpenGuide }: { onOpenGuide: () => void }) {
    return (
        <div className="flex flex-wrap gap-3">
            <Link href="/orders/new">
                <Button className="gap-2">
                    <ShoppingCart className="w-4 h-4" /> Buat Purchase Order
                </Button>
            </Link>
            <Button variant="outline" className="gap-2" onClick={onOpenGuide}>
                <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Panduan
            </Button>
        </div>
    );
}

// Floating Action Menu component
function FloatingActionMenu() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="fixed bottom-24 lg:bottom-8 right-6 z-50 flex flex-col items-end gap-3">
            {/* Menu Items */}
            <div className={`flex flex-col gap-3 items-end transition-all duration-200 ${isOpen ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
                <Link href="/movements?type=in" onClick={() => setIsOpen(false)}>
                    <Button className="gap-3 shadow-lg bg-white text-gray-900 border border-gray-200 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 dark:hover:bg-gray-700 rounded-full pr-5 h-12">
                        <div className="bg-green-100 dark:bg-green-900/30 p-1.5 rounded-full flex items-center justify-center">
                            <Plus className="w-4 h-4 text-green-600 dark:text-green-400" />
                        </div>
                        <span className="font-medium">Tambah Stok</span>
                    </Button>
                </Link>
                <Link href="/movements?type=out" onClick={() => setIsOpen(false)}>
                    <Button className="gap-3 shadow-lg bg-white text-gray-900 border border-gray-200 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 dark:hover:bg-gray-700 rounded-full pr-5 h-12">
                        <div className="bg-red-100 dark:bg-red-900/30 p-1.5 rounded-full flex items-center justify-center">
                            <Minus className="w-4 h-4 text-red-600 dark:text-red-400" />
                        </div>
                        <span className="font-medium">Catat Pemakaian</span>
                    </Button>
                </Link>
            </div>

            {/* Main FAB Toggle */}
            <Button
                onClick={() => setIsOpen(!isOpen)}
                size="icon"
                className="h-14 w-14 rounded-full shadow-xl bg-[#0f766e] hover:bg-[#0f766e]/90 text-white transition-transform duration-200 hover:scale-105"
            >
                <Plus className={`w-6 h-6 transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`} />
            </Button>
        </div>
    );
}

export default function DashboardPage() {
    const [tenantId, setTenantId] = useState<string>("");
    const [isGuideOpen, setIsGuideOpen] = useState(false);
    const supabase = createClient();

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session?.access_token) {
                try {
                    const payload = JSON.parse(atob(session.access_token.split(".")[1]!));
                    const currentTenantId = payload.tenant_id ?? "";
                    setTenantId(currentTenantId);

                    if (currentTenantId) {
                        const guideKey = `hasSeenGuide_${currentTenantId}`;
                        if (!localStorage.getItem(guideKey)) {
                            setIsGuideOpen(true);
                            localStorage.setItem(guideKey, "true");
                        }
                    }
                } catch { /* ignore */ }
            }
        });
    }, [supabase]);

    const { data: stats, isLoading: statsLoading } = trpc.ingredients.getStats.useQuery();
    const { data: pendingOrders } = trpc.orders.getPendingCount.useQuery();
    const { data: movements, isLoading: movLoading } = trpc.movements.list.useQuery({ pageSize: 10, page: 1 });

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Pantau stok bahan baku Anda secara real-time</p>
                </div>
                <QuickActions onOpenGuide={() => setIsGuideOpen(true)} />
            </div>

            <UserGuideDialog open={isGuideOpen} onOpenChange={setIsGuideOpen} />

            {/* Live Alert Banner */}
            {tenantId && <LiveAlertBanner tenantId={tenantId} />}

            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                    title="Total Bahan Baku"
                    value={stats?.total ?? 0}
                    icon={Package}
                    color="bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400"
                    isLoading={statsLoading}
                />
                <StatCard
                    title="Stok Menipis"
                    value={stats?.lowStock ?? 0}
                    icon={AlertTriangle}
                    color="bg-yellow-100 text-yellow-600 dark:bg-yellow-950 dark:text-yellow-400"
                    subtitle={stats?.lowStock ? "Perlu segera dipesan" : "Semua stok aman"}
                    isLoading={statsLoading}
                />
                <StatCard
                    title="Stok Habis"
                    value={stats?.outOfStock ?? 0}
                    icon={TrendingDown}
                    color="bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400"
                    subtitle={stats?.outOfStock ? "Kehabisan stok!" : "Tidak ada yang habis"}
                    isLoading={statsLoading}
                />
                <StatCard
                    title="Order Dalam Proses"
                    value={pendingOrders ?? 0}
                    icon={ShoppingCart}
                    color="bg-teal-100 text-[#0f766e] dark:bg-teal-950 dark:text-teal-400"
                    subtitle="Purchase Order aktif"
                />
            </div>

            {/* Recent Movements */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                        <ArrowLeftRight className="w-4 h-4 text-[#0f766e]" />
                        Pergerakan Stok Terbaru
                    </CardTitle>
                    <Link href="/movements" className="text-sm text-[#0f766e] hover:underline">
                        Lihat semua
                    </Link>
                </CardHeader>
                <CardContent>
                    {movLoading ? (
                        <div className="space-y-3">
                            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}
                        </div>
                    ) : !movements?.items.length ? (
                        <div className="text-center py-8 text-gray-400">
                            <ArrowLeftRight className="w-10 h-10 mx-auto mb-2 opacity-30" />
                            <p className="text-sm">Belum ada pergerakan stok</p>
                            <Link href="/movements">
                                <Button variant="link" size="sm" className="text-[#0f766e] mt-1">Catat pergerakan pertama</Button>
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {movements.items.map((mov) => (
                                <div
                                    key={mov.id}
                                    className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getMovementTypeColor(mov.movement_type)}`}>
                                            {getMovementTypeLabel(mov.movement_type)}
                                        </span>
                                        <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                            {(mov as { ingredients?: { name: string } }).ingredients?.name ?? "—"}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3 text-right flex-shrink-0">
                                        <span className={`text-sm font-semibold ${mov.movement_type === "in" || mov.movement_type === "return" ? "text-green-600" : "text-red-600"}`}>
                                            {mov.movement_type === "in" || mov.movement_type === "return" ? "+" : "-"}
                                            {formatNumber(mov.quantity, (mov as { ingredients?: { unit: string } }).ingredients?.unit)}
                                        </span>
                                        <span className="text-xs text-gray-400 hidden sm:block">
                                            {formatDate(mov.created_at)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Floating Action Menu */}
            <FloatingActionMenu />
        </div>
    );
}
