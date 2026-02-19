"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Plus, Search, ArrowLeftRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
    formatNumber, formatDate, getMovementTypeLabel, getMovementTypeColor
} from "@/lib/utils";

const movementSchema = z.object({
    ingredient_id: z.string().uuid("Pilih bahan baku"),
    movement_type: z.enum(["in", "out", "adjustment", "waste", "return"]),
    quantity: z.number().min(0.001, "Jumlah harus > 0"),
    unit_cost: z.number().min(0).optional().nullable(),
    notes: z.string().max(500).optional().nullable(),
});
type MovementForm = z.infer<typeof movementSchema>;

function AddMovementModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
    const { data: ingredients } = trpc.ingredients.list.useQuery({ pageSize: 100, page: 1 });
    const create = trpc.movements.create.useMutation({
        onSuccess: () => { toast.success("Pergerakan stok berhasil dicatat!"); onSuccess(); onClose(); },
        onError: (e) => toast.error(e.message),
    });
    const { register, handleSubmit, watch, formState: { errors } } = useForm<MovementForm>({
        resolver: zodResolver(movementSchema),
        defaultValues: { movement_type: "out", quantity: 0, unit_cost: null },
    });

    const type = watch("movement_type");

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md">
                <div className="p-6 space-y-4">
                    <h2 className="text-lg font-bold">Catat Pergerakan Stok</h2>
                    <form onSubmit={handleSubmit((d) => create.mutate(d))} className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Bahan Baku *</label>
                            <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm" {...register("ingredient_id")}>
                                <option value="">Pilih bahan baku</option>
                                {ingredients?.items.map(i => (
                                    <option key={i.id} value={i.id}>{i.name} ({i.unit}) — stok: {formatNumber(i.current_stock)}</option>
                                ))}
                            </select>
                            {errors.ingredient_id && <p className="text-xs text-red-500">{errors.ingredient_id.message}</p>}
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Tipe Pergerakan *</label>
                            <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm" {...register("movement_type")}>
                                <option value="out">Keluar (Pemakaian)</option>
                                <option value="in">Masuk (Pembelian)</option>
                                <option value="waste">Terbuang / Rusak</option>
                                <option value="adjustment">Penyesuaian Stok</option>
                                <option value="return">Retur ke Supplier</option>
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Jumlah *</label>
                                <Input type="number" step="0.001" min="0.001" placeholder="0" {...register("quantity", { valueAsNumber: true })} />
                                {errors.quantity && <p className="text-xs text-red-500">{errors.quantity.message}</p>}
                            </div>
                            {type === "in" && (
                                <div className="space-y-1">
                                    <label className="text-sm font-medium">Harga/Satuan (IDR)</label>
                                    <Input type="number" min="0" placeholder="0" {...register("unit_cost", { valueAsNumber: true })} />
                                </div>
                            )}
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Catatan</label>
                            <Input placeholder="Opsional..." {...register("notes")} />
                        </div>
                        <div className="flex gap-2 pt-2">
                            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
                            <Button type="submit" className="flex-1" disabled={create.isPending}>
                                {create.isPending ? "Menyimpan..." : "Simpan"}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default function MovementsPage() {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [typeFilter, setTypeFilter] = useState("");
    const [showModal, setShowModal] = useState(false);

    const { data, isLoading, refetch } = trpc.movements.list.useQuery({
        page,
        pageSize: 20,
        movement_type: typeFilter as "in" | "out" | "adjustment" | "waste" | "return" | undefined || undefined,
    });

    return (
        <div className="space-y-6">
            {showModal && (
                <AddMovementModal onClose={() => setShowModal(false)} onSuccess={refetch} />
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Pergerakan Stok</h1>
                    <p className="text-gray-500 text-sm">Riwayat seluruh pergerakan bahan baku</p>
                </div>
                <Button onClick={() => setShowModal(true)} className="gap-2">
                    <Plus className="w-4 h-4" /> Catat Pergerakan
                </Button>
            </div>

            {/* Filter Bar */}
            <Card>
                <CardContent className="p-4 flex flex-wrap gap-3">
                    <select
                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                        value={typeFilter}
                        onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
                    >
                        <option value="">Semua Tipe</option>
                        <option value="in">Masuk</option>
                        <option value="out">Keluar</option>
                        <option value="waste">Terbuang</option>
                        <option value="adjustment">Penyesuaian</option>
                        <option value="return">Retur</option>
                    </select>
                </CardContent>
            </Card>

            {/* Table */}
            <Card>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Tanggal</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Bahan</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Tipe</th>
                                <th className="text-right px-4 py-3 text-gray-500 font-medium">Jumlah</th>
                                <th className="text-right px-4 py-3 text-gray-500 font-medium hidden md:table-cell">Sebelum → Sesudah</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium hidden lg:table-cell">Catatan</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                [...Array(10)].map((_, i) => (
                                    <tr key={i}>
                                        {[...Array(6)].map((_, j) => (
                                            <td key={j} className="px-4 py-3"><Skeleton className="h-5 rounded" /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : !data?.items.length ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className="text-center py-12 text-gray-400">
                                            <ArrowLeftRight className="w-12 h-12 mx-auto mb-3 opacity-30" />
                                            <p className="font-medium">Belum ada pergerakan stok</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((mov) => (
                                    <tr key={mov.id} className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(mov.created_at)}</td>
                                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                                            {(mov as { ingredients?: { name: string } }).ingredients?.name ?? "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getMovementTypeColor(mov.movement_type)}`}>
                                                {getMovementTypeLabel(mov.movement_type)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right font-semibold">
                                            <span className={mov.movement_type === "in" || mov.movement_type === "return" ? "text-green-600" : "text-red-600"}>
                                                {mov.movement_type === "in" || mov.movement_type === "return" ? "+" : "-"}
                                                {formatNumber(mov.quantity, (mov as { ingredients?: { unit: string } }).ingredients?.unit)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-gray-400 text-xs hidden md:table-cell">
                                            {mov.stock_before != null ? `${formatNumber(mov.stock_before)} → ${formatNumber(mov.stock_after ?? 0)}` : "—"}
                                        </td>
                                        <td className="px-4 py-3 text-gray-500 text-xs hidden lg:table-cell max-w-[200px] truncate">
                                            {mov.notes ?? "—"}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {data && data.totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-sm text-gray-500">{(page - 1) * 20 + 1}–{Math.min(page * 20, data.total)} dari {data.total}</p>
                        <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => setPage(p => p - 1)} disabled={page === 1}><ChevronLeft className="w-4 h-4" /></Button>
                            <Button size="sm" variant="outline" onClick={() => setPage(p => p + 1)} disabled={page >= data.totalPages}><ChevronRight className="w-4 h-4" /></Button>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
}
