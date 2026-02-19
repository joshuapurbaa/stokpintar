"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/client";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
    Plus, Search, Filter, Package, Pencil, Trash2,
    ChevronLeft, ChevronRight, AlertTriangle
} from "lucide-react";
import {
    formatNumber, formatIDR, getStockStatus, getStockStatusColor
} from "@/lib/utils";
import Link from "next/link";

const ingredientSchema = z.object({
    name: z.string().min(1, "Nama wajib diisi"),
    sku: z.string().optional().nullable(),
    unit: z.enum(["kg", "gram", "liter", "ml", "butir", "pcs", "sachet", "bungkus"]),
    category: z.enum(["bahan_kering", "bahan_basah", "bumbu", "minuman", "kemasan", "lainnya"]).optional().nullable(),
    current_stock: z.number().min(0).default(0),
    minimum_stock: z.number().min(0),
    reorder_quantity: z.number().min(0).optional().nullable(),
    cost_per_unit: z.number().min(0).default(0),
    auto_order_enabled: z.boolean().default(false),
    preferred_supplier_id: z.string().uuid().optional().nullable(),
});

type IngredientForm = z.infer<typeof ingredientSchema>;

const categoryLabels: Record<string, string> = {
    bahan_kering: "Bahan Kering",
    bahan_basah: "Bahan Basah",
    bumbu: "Bumbu",
    minuman: "Minuman",
    kemasan: "Kemasan",
    lainnya: "Lainnya",
};

function IngredientFormModal({
    initial,
    onClose,
    onSuccess,
}: {
    initial?: Partial<IngredientForm> & { id?: string };
    onClose: () => void;
    onSuccess: () => void;
}) {
    const { data: suppliers } = trpc.suppliers.listAll.useQuery();
    const create = trpc.ingredients.create.useMutation({
        onSuccess: () => { toast.success("Bahan baku berhasil ditambahkan!"); onSuccess(); onClose(); },
        onError: (e) => toast.error(e.message),
    });
    const update = trpc.ingredients.update.useMutation({
        onSuccess: () => { toast.success("Bahan baku berhasil diperbarui!"); onSuccess(); onClose(); },
        onError: (e) => toast.error(e.message),
    });

    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<IngredientForm>({
        resolver: zodResolver(ingredientSchema) as Resolver<IngredientForm>,
        defaultValues: initial ?? { unit: "kg", current_stock: 0, minimum_stock: 0, auto_order_enabled: false },
    });

    const isEdit = Boolean(initial?.id);

    function onSubmit(data: IngredientForm) {
        if (isEdit && initial?.id) {
            update.mutate({ ...data, id: initial.id } as Parameters<typeof update.mutate>[0]);
        } else {
            create.mutate(data as Parameters<typeof create.mutate>[0]);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <h2 className="text-lg font-bold mb-4">
                        {isEdit ? "Edit Bahan Baku" : "Tambah Bahan Baku"}
                    </h2>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="col-span-2 space-y-1">
                                <label className="text-sm font-medium">Nama Bahan *</label>
                                <Input placeholder="cth: Tepung Terigu" {...register("name")} />
                                {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">SKU</label>
                                <Input placeholder="TT-001" {...register("sku")} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Satuan *</label>
                                <select
                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                    {...register("unit")}
                                >
                                    {["kg", "gram", "liter", "ml", "butir", "pcs", "sachet", "bungkus"].map(u => (
                                        <option key={u} value={u}>{u}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Kategori</label>
                                <select
                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                    {...register("category")}
                                >
                                    <option value="">Pilih kategori</option>
                                    {Object.entries(categoryLabels).map(([v, l]) => (
                                        <option key={v} value={v}>{l}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Stok Saat Ini</label>
                                <Input type="number" step="0.001" min="0" {...register("current_stock", { valueAsNumber: true })} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Stok Minimum * <span className="text-xs text-gray-400">(batas peringatan)</span></label>
                                <Input type="number" step="0.001" min="0" {...register("minimum_stock", { valueAsNumber: true })} />
                                {errors.minimum_stock && <p className="text-xs text-red-500">{errors.minimum_stock.message}</p>}
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Qty Reorder</label>
                                <Input type="number" step="0.001" min="0" {...register("reorder_quantity", { valueAsNumber: true, setValueAs: (v) => v === "" ? null : Number(v) })} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Harga/Satuan (IDR)</label>
                                <Input type="number" min="0" {...register("cost_per_unit", { valueAsNumber: true })} />
                            </div>
                            <div className="col-span-2 space-y-1">
                                <label className="text-sm font-medium">Supplier Utama</label>
                                <select
                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                    {...register("preferred_supplier_id")}
                                >
                                    <option value="">Pilih supplier</option>
                                    {suppliers?.map(s => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-span-2 flex items-center gap-3 py-2">
                                <input
                                    type="checkbox"
                                    id="auto_order"
                                    className="h-4 w-4 rounded border-gray-300 text-[#0f766e] accent-[#0f766e]"
                                    {...register("auto_order_enabled")}
                                />
                                <label htmlFor="auto_order" className="text-sm">
                                    <span className="font-medium">Auto Order</span>{" "}
                                    <span className="text-gray-400">— Buat PO otomatis ke supplier saat stok menipis</span>
                                </label>
                            </div>
                        </div>

                        <div className="flex gap-2 pt-2">
                            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
                            <Button type="submit" className="flex-1" disabled={create.isPending || update.isPending}>
                                {create.isPending || update.isPending ? "Menyimpan..." : isEdit ? "Perbarui" : "Simpan"}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default function IngredientsPage() {
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [category, setCategory] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editItem, setEditItem] = useState<{ id: string } & Partial<IngredientForm> | undefined>();

    const { data, isLoading, refetch } = trpc.ingredients.list.useQuery({
        search: search || undefined,
        category: category || undefined,
        page,
        pageSize: 20,
    });

    const deleteIngredient = trpc.ingredients.delete.useMutation({
        onSuccess: () => { toast.success("Bahan baku dihapus."); refetch(); },
        onError: (e) => toast.error(e.message),
    });

    return (
        <div className="space-y-6">
            {showModal && (
                <IngredientFormModal
                    initial={editItem}
                    onClose={() => { setShowModal(false); setEditItem(undefined); }}
                    onSuccess={refetch}
                />
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Bahan Baku</h1>
                    <p className="text-gray-500 text-sm">{data?.total ?? 0} bahan baku terdaftar</p>
                </div>
                <Button onClick={() => { setEditItem(undefined); setShowModal(true); }} className="gap-2">
                    <Plus className="w-4 h-4" /> Tambah Bahan Baku
                </Button>
            </div>

            {/* Filters */}
            <Card>
                <CardContent className="p-4 flex flex-wrap gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                            placeholder="Cari nama atau SKU..."
                            className="pl-9"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                        />
                    </div>
                    <select
                        className="h-9 rounded-md border border-input bg-background px-3 text-sm min-w-[150px]"
                        value={category}
                        onChange={(e) => { setCategory(e.target.value); setPage(1); }}
                    >
                        <option value="">Semua Kategori</option>
                        {Object.entries(categoryLabels).map(([v, l]) => (
                            <option key={v} value={v}>{l}</option>
                        ))}
                    </select>
                </CardContent>
            </Card>

            {/* Table */}
            <Card>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Nama Bahan</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium hidden sm:table-cell">Kategori</th>
                                <th className="text-right px-4 py-3 text-gray-500 font-medium">Stok Saat Ini</th>
                                <th className="text-right px-4 py-3 text-gray-500 font-medium hidden md:table-cell">Stok Min.</th>
                                <th className="text-right px-4 py-3 text-gray-500 font-medium hidden md:table-cell">Harga/Satuan</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium hidden lg:table-cell">Supplier</th>
                                <th className="px-4 py-3"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                [...Array(5)].map((_, i) => (
                                    <tr key={i}>
                                        {[...Array(7)].map((_, j) => (
                                            <td key={j} className="px-4 py-3">
                                                <Skeleton className="h-5 rounded" />
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : !data?.items.length ? (
                                <tr>
                                    <td colSpan={7}>
                                        <div className="text-center py-12 text-gray-400">
                                            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
                                            <p className="font-medium">Belum ada bahan baku</p>
                                            <p className="text-xs mt-1">Klik tombol &quot;Tambah Bahan Baku&quot; untuk memulai</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((item) => {
                                    const status = getStockStatus(item.current_stock, item.minimum_stock);
                                    return (
                                        <tr
                                            key={item.id}
                                            className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                                        >
                                            <td className="px-4 py-3">
                                                <Link href={`/ingredients/${item.id}`} className="font-medium text-gray-900 dark:text-white hover:text-[#0f766e] transition-colors">
                                                    {item.name}
                                                </Link>
                                                {item.sku && <p className="text-xs text-gray-400">{item.sku}</p>}
                                            </td>
                                            <td className="px-4 py-3 hidden sm:table-cell">
                                                {item.category ? (
                                                    <span className="text-xs text-gray-500">{categoryLabels[item.category] ?? item.category}</span>
                                                ) : <span className="text-gray-300">—</span>}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStockStatusColor(status)}`}>
                                                    {formatNumber(item.current_stock, item.unit)}
                                                </span>
                                                {status === "critical" || status === "out" ? (
                                                    <AlertTriangle className="w-3 h-3 text-red-500 inline ml-1" />
                                                ) : null}
                                            </td>
                                            <td className="px-4 py-3 text-right text-gray-500 hidden md:table-cell">
                                                {formatNumber(item.minimum_stock, item.unit)}
                                            </td>
                                            <td className="px-4 py-3 text-right text-gray-500 hidden md:table-cell">
                                                {item.cost_per_unit > 0 ? formatIDR(item.cost_per_unit) : "—"}
                                            </td>
                                            <td className="px-4 py-3 text-gray-500 hidden lg:table-cell text-sm">
                                                {(item as { suppliers?: { name: string } }).suppliers?.name ?? "—"}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1 justify-end">
                                                    <button
                                                        onClick={() => { setEditItem({ id: item.id, ...item }); setShowModal(true); }}
                                                        className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            if (confirm(`Hapus ${item.name}?`)) deleteIngredient.mutate({ id: item.id });
                                                        }}
                                                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {data && data.totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-sm text-gray-500">
                            {(page - 1) * 20 + 1}–{Math.min(page * 20, data.total)} dari {data.total}
                        </p>
                        <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
                                <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setPage(p => p + 1)} disabled={page >= data.totalPages}>
                                <ChevronRight className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
}
