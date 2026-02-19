"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/client";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, ShoppingCart, ChevronLeft, ChevronRight, Eye, CheckCircle, X, Truck } from "lucide-react";
import { formatIDR, formatDate, getPOStatusLabel, getPOStatusColor } from "@/lib/utils";
import Link from "next/link";

const poSchema = z.object({
    supplier_id: z.string().uuid("Pilih supplier"),
    expected_delivery: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    items: z.array(z.object({
        ingredient_id: z.string().uuid(),
        quantity: z.number().min(0.001),
        unit_price: z.number().min(0).default(0),
    })).min(1, "Tambahkan minimal 1 item"),
});
type POForm = z.infer<typeof poSchema>;

function NewPOModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
    const { data: suppliers } = trpc.suppliers.listAll.useQuery();
    const { data: ingredients } = trpc.ingredients.list.useQuery({ pageSize: 100, page: 1 });
    const [items, setItems] = useState([{ ingredient_id: "", quantity: 0, unit_price: 0 }]);
    const create = trpc.orders.create.useMutation({
        onSuccess: () => { toast.success("Purchase Order berhasil dibuat!"); onSuccess(); onClose(); },
        onError: (e) => toast.error(e.message),
    });

    const { register, handleSubmit, formState: { errors } } = useForm<POForm>({
        resolver: zodResolver(poSchema) as any, // eslint-disable-line
        defaultValues: { items: [{ ingredient_id: "", quantity: 0, unit_price: 0 }] },
    });

    function addItem() { setItems(prev => [...prev, { ingredient_id: "", quantity: 0, unit_price: 0 }]); }
    function removeItem(i: number) { setItems(prev => prev.filter((_, idx) => idx !== i)); }

    const totalAmount = items.reduce((s, i) => s + (i.quantity * i.unit_price), 0);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <h2 className="text-lg font-bold mb-4">Buat Purchase Order Baru</h2>
                    <form onSubmit={handleSubmit((d) => create.mutate({ ...d, items } as unknown as Parameters<typeof create.mutate>[0]))} className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="col-span-2 space-y-1">
                                <label className="text-sm font-medium">Supplier *</label>
                                <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm" {...register("supplier_id")}>
                                    <option value="">Pilih supplier</option>
                                    {suppliers?.map(s => <option key={s.id} value={s.id}>{s.name}{s.city ? ` — ${s.city}` : ""}</option>)}
                                </select>
                                {errors.supplier_id && <p className="text-xs text-red-500">{errors.supplier_id.message}</p>}
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Target Pengiriman</label>
                                <Input type="date" {...register("expected_delivery")} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Catatan</label>
                                <Input placeholder="Opsional..." {...register("notes")} />
                            </div>
                        </div>

                        {/* Items */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-medium">Item Pesanan *</label>
                                <Button type="button" size="sm" variant="outline" onClick={addItem}>
                                    <Plus className="w-3 h-3 mr-1" /> Tambah Item
                                </Button>
                            </div>
                            <div className="space-y-2">
                                {items.map((item, i) => (
                                    <div key={i} className="flex gap-2 items-center">
                                        <select
                                            className="flex-1 h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                                            value={item.ingredient_id}
                                            onChange={(e) => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, ingredient_id: e.target.value } : it))}
                                        >
                                            <option value="">Pilih bahan</option>
                                            {ingredients?.items.map(ing => <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>)}
                                        </select>
                                        <Input
                                            type="number" step="0.001" min="0.001" placeholder="Qty" className="w-24"
                                            value={item.quantity}
                                            onChange={(e) => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, quantity: Number(e.target.value) } : it))}
                                        />
                                        <Input
                                            type="number" min="0" placeholder="Harga" className="w-28"
                                            value={item.unit_price}
                                            onChange={(e) => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, unit_price: Number(e.target.value) } : it))}
                                        />
                                        {items.length > 1 && (
                                            <button type="button" onClick={() => removeItem(i)} className="text-gray-400 hover:text-red-500">
                                                <X className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                            {totalAmount > 0 && (
                                <p className="text-sm font-semibold text-right text-[#0f766e]">
                                    Total: {formatIDR(totalAmount)}
                                </p>
                            )}
                        </div>

                        <div className="flex gap-2 pt-2">
                            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
                            <Button type="submit" className="flex-1" disabled={create.isPending}>
                                {create.isPending ? "Membuat..." : "Buat PO"}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default function OrdersPage() {
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("");
    const [showModal, setShowModal] = useState(false);

    const { data, isLoading, refetch } = trpc.orders.list.useQuery({
        page, pageSize: 20,
        status: status as "draft" | "sent" | "confirmed" | "delivered" | "cancelled" | undefined || undefined,
    });

    const updateStatus = trpc.orders.updateStatus.useMutation({
        onSuccess: () => { toast.success("Status PO diperbarui!"); refetch(); },
        onError: (e) => toast.error(e.message),
    });

    return (
        <div className="space-y-6">
            {showModal && <NewPOModal onClose={() => setShowModal(false)} onSuccess={refetch} />}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchase Order</h1>
                    <p className="text-gray-500 text-sm">{data?.total ?? 0} total PO</p>
                </div>
                <Button onClick={() => setShowModal(true)} className="gap-2">
                    <Plus className="w-4 h-4" /> Buat PO Baru
                </Button>
            </div>

            {/* Status Filter */}
            <div className="flex flex-wrap gap-2">
                {[
                    { value: "", label: "Semua" },
                    { value: "draft", label: "Draft" },
                    { value: "sent", label: "Terkirim" },
                    { value: "confirmed", label: "Dikonfirmasi" },
                    { value: "delivered", label: "Diterima" },
                    { value: "cancelled", label: "Dibatalkan" },
                ].map(opt => (
                    <button
                        key={opt.value}
                        onClick={() => { setStatus(opt.value); setPage(1); }}
                        className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${status === opt.value
                            ? "bg-[#0f766e] text-white"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                            }`}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>

            {/* PO Table */}
            <Card>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">No. PO</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Supplier</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium hidden sm:table-cell">Tanggal</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Status</th>
                                <th className="text-right px-4 py-3 text-gray-500 font-medium hidden md:table-cell">Total</th>
                                <th className="px-4 py-3"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                [...Array(5)].map((_, i) => (
                                    <tr key={i}>{[...Array(6)].map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-5 rounded" /></td>)}</tr>
                                ))
                            ) : !data?.items.length ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className="text-center py-12 text-gray-400">
                                            <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-30" />
                                            <p className="font-medium">Belum ada purchase order</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((po) => (
                                    <tr key={po.id} className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="px-4 py-3 font-mono text-xs font-medium text-gray-700 dark:text-gray-300">{po.po_number}</td>
                                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                                            {(po as { suppliers?: { name: string } }).suppliers?.name ?? "—"}
                                        </td>
                                        <td className="px-4 py-3 text-gray-500 text-xs hidden sm:table-cell">{formatDate(po.created_at)}</td>
                                        <td className="px-4 py-3">
                                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getPOStatusColor(po.status)}`}>
                                                {getPOStatusLabel(po.status)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300 font-medium hidden md:table-cell">
                                            {po.total_amount > 0 ? formatIDR(po.total_amount) : "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-end gap-1">
                                                <Link href={`/orders/${po.id}`}>
                                                    <button className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800">
                                                        <Eye className="w-3.5 h-3.5" />
                                                    </button>
                                                </Link>
                                                {po.status === "draft" && (
                                                    <button
                                                        onClick={() => updateStatus.mutate({ id: po.id, status: "sent" })}
                                                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50"
                                                        title="Tandai Terkirim"
                                                    >
                                                        <Truck className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                {po.status === "sent" && (
                                                    <button
                                                        onClick={() => updateStatus.mutate({ id: po.id, status: "confirmed" })}
                                                        className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50"
                                                        title="Konfirmasi"
                                                    >
                                                        <CheckCircle className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {data && data.totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-sm text-gray-500">Halaman {page} dari {data.totalPages}</p>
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
