"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/client";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Plus, Search, Truck, Phone, MapPin, Star, Pencil, ChevronLeft, ChevronRight } from "lucide-react";

const supplierSchema = z.object({
    name: z.string().min(1, "Nama wajib diisi"),
    contact_name: z.string().optional().nullable(),
    phone_wa: z.string().optional().nullable(),
    email: z.string().email().optional().nullable().or(z.literal("")),
    address: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    lead_time_days: z.number().int().min(0).default(1),
    payment_terms: z.enum(["cod", "net7", "net14", "net30"]).default("cod"),
});
type SupplierForm = z.infer<typeof supplierSchema>;

const paymentLabels: Record<string, string> = {
    cod: "COD", net7: "Net 7 Hari", net14: "Net 14 Hari", net30: "Net 30 Hari"
};

function SupplierFormModal({
    initial, onClose, onSuccess
}: { initial?: Partial<SupplierForm> & { id?: string }; onClose: () => void; onSuccess: () => void }) {
    const create = trpc.suppliers.create.useMutation({
        onSuccess: () => { toast.success("Supplier berhasil ditambahkan!"); onSuccess(); onClose(); },
        onError: (e) => toast.error(e.message),
    });
    const update = trpc.suppliers.update.useMutation({
        onSuccess: () => { toast.success("Supplier berhasil diperbarui!"); onSuccess(); onClose(); },
        onError: (e) => toast.error(e.message),
    });

    const { register, handleSubmit, formState: { errors } } = useForm<SupplierForm>({
        resolver: zodResolver(supplierSchema) as Resolver<SupplierForm>,
        defaultValues: initial ?? { lead_time_days: 1, payment_terms: "cod" },
    });

    const isEdit = Boolean(initial?.id);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <h2 className="text-lg font-bold mb-4">{isEdit ? "Edit Supplier" : "Tambah Supplier"}</h2>
                    <form onSubmit={handleSubmit((d) => {
                        const payload = { ...d, email: d.email || null };
                        if (isEdit && initial?.id) update.mutate({ ...payload, id: initial.id } as Parameters<typeof update.mutate>[0]);
                        else create.mutate(payload as Parameters<typeof create.mutate>[0]);
                    })} className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="col-span-2 space-y-1">
                                <label className="text-sm font-medium">Nama Supplier *</label>
                                <Input placeholder="cth: UD Sumber Makmur" {...register("name")} />
                                {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Nama Kontak</label>
                                <Input placeholder="Pak Budi" {...register("contact_name")} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">No. WhatsApp</label>
                                <Input placeholder="08123456789" {...register("phone_wa")} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Email</label>
                                <Input type="email" placeholder="supplier@email.com" {...register("email")} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Kota</label>
                                <Input placeholder="Jakarta" {...register("city")} />
                            </div>
                            <div className="col-span-2 space-y-1">
                                <label className="text-sm font-medium">Alamat</label>
                                <Input placeholder="Jl. ..." {...register("address")} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Lead Time (hari)</label>
                                <Input type="number" min="0" {...register("lead_time_days", { valueAsNumber: true })} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium">Termin Pembayaran</label>
                                <select className="flex h-12 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50" {...register("payment_terms")}>
                                    {Object.entries(paymentLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                                </select>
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

export default function SuppliersPage() {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editItem, setEditItem] = useState<(Partial<SupplierForm> & { id?: string }) | undefined>();

    const { data, isLoading, refetch } = trpc.suppliers.list.useQuery({ search: search || undefined, page, pageSize: 20 });

    return (
        <div className="space-y-6">
            {showModal && (
                <SupplierFormModal
                    initial={editItem}
                    onClose={() => { setShowModal(false); setEditItem(undefined); }}
                    onSuccess={refetch}
                />
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Supplier</h1>
                    <p className="text-gray-500 text-sm">{data?.total ?? 0} supplier terdaftar</p>
                </div>
                <Button onClick={() => { setEditItem(undefined); setShowModal(true); }} className="gap-2">
                    <Plus className="w-4 h-4" /> Tambah Supplier
                </Button>
            </div>

            <Card>
                <CardContent className="p-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input placeholder="Cari nama supplier..." className="pl-9" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {isLoading ? (
                    [...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)
                ) : !data?.items.length ? (
                    <div className="col-span-full text-center py-12 text-gray-400">
                        <Truck className="w-12 h-12 mx-auto mb-3 opacity-30" />
                        <p className="font-medium">Belum ada supplier</p>
                        <p className="text-xs mt-1">Tambah supplier pertama untuk mulai memesan bahan baku</p>
                    </div>
                ) : (
                    data.items.map((s) => (
                        <Card key={s.id} className="hover:shadow-md transition-shadow">
                            <CardContent className="p-5">
                                <div className="flex items-start justify-between mb-3">
                                    <div>
                                        <h3 className="font-semibold text-gray-900 dark:text-white">{s.name}</h3>
                                        {s.contact_name && <p className="text-sm text-gray-500">{s.contact_name}</p>}
                                    </div>
                                    <button
                                        onClick={() => { setEditItem(s); setShowModal(true); }}
                                        className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="space-y-1.5 text-sm text-gray-500">
                                    {s.phone_wa && (
                                        <div className="flex items-center gap-2">
                                            <Phone className="w-3.5 h-3.5" />
                                            <span>{s.phone_wa}</span>
                                        </div>
                                    )}
                                    {s.city && (
                                        <div className="flex items-center gap-2">
                                            <MapPin className="w-3.5 h-3.5" />
                                            <span>{s.city}</span>
                                        </div>
                                    )}
                                </div>
                                <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
                                    <div className="flex items-center gap-1 text-yellow-500">
                                        {[...Array(5)].map((_, i) => (
                                            <Star key={i} className={`w-3.5 h-3.5 ${i < Math.floor(s.rating) ? "fill-current" : "opacity-30"}`} />
                                        ))}
                                    </div>
                                    <div className="text-xs text-gray-400">
                                        <span className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full">
                                            {paymentLabels[s.payment_terms] ?? s.payment_terms}
                                        </span>
                                        <span className="ml-1">{s.lead_time_days}h lead time</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>

            {data && data.totalPages > 1 && (
                <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => setPage(p => p - 1)} disabled={page === 1}><ChevronLeft className="w-4 h-4" /></Button>
                    <span className="text-sm text-gray-500">Halaman {page} dari {data.totalPages}</span>
                    <Button size="sm" variant="outline" onClick={() => setPage(p => p + 1)} disabled={page >= data.totalPages}><ChevronRight className="w-4 h-4" /></Button>
                </div>
            )}
        </div>
    );
}
