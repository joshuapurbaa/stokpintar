"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X, BookOpen, Truck, PackagePlus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UserGuideDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-white dark:bg-gray-950 p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-2xl border-gray-200 dark:border-gray-800">
                    <div className="flex flex-col space-y-1.5 text-center sm:text-left">
                        <DialogPrimitive.Title className="text-xl font-semibold leading-none tracking-tight flex items-center justify-center sm:justify-start gap-2">
                            <BookOpen className="w-5 h-5 text-[#0f766e]" /> Panduan Penggunaan
                        </DialogPrimitive.Title>
                        <DialogPrimitive.Description className="text-sm text-gray-500 dark:text-gray-400">
                            Selamat datang di StokPintar! Berikut adalah langkah-langkah untuk memulai.
                        </DialogPrimitive.Description>
                    </div>

                    <div className="py-4 space-y-6">
                        <div className="flex gap-4 items-start">
                            <div className="bg-blue-100 dark:bg-blue-900/30 p-2.5 rounded-full shrink-0 mt-0.5">
                                <Truck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <h4 className="font-medium text-gray-900 dark:text-gray-100">1. Tambah Supplier Pertama Anda</h4>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    Sebelum dapat mencatat bahan baku atau membuat pesanan, Anda perlu menambahkan setidaknya satu supplier di menu <strong>Supplier</strong>.
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-4 items-start opacity-80">
                            <div className="bg-green-100 dark:bg-green-900/30 p-2.5 rounded-full shrink-0 mt-0.5">
                                <PackagePlus className="w-5 h-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                                <h4 className="font-medium text-gray-900 dark:text-gray-100">2. Catat Bahan Baku & Stok</h4>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    Setelah memiliki supplier, Anda dapat mulai menambahkan data bahan baku beserta stok awalnya di menu <strong>Bahan Baku</strong>.
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-4 items-start opacity-80">
                            <div className="bg-orange-100 dark:bg-orange-900/30 p-2.5 rounded-full shrink-0 mt-0.5">
                                <ShoppingCart className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                            </div>
                            <div>
                                <h4 className="font-medium text-gray-900 dark:text-gray-100">3. Buat Purchase Order (PO)</h4>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    Pesan barang dari supplier dan lacak status pesanannya untuk menjaga ketersediaan stok Anda di menu <strong>Order</strong>.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
                        <Button type="button" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
                            Mengerti, Mulai Gunakan!
                        </Button>
                    </div>
                    <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-gray-100 data-[state=open]:text-gray-500 dark:ring-offset-gray-950 dark:focus:ring-gray-800 dark:data-[state=open]:bg-gray-800 dark:data-[state=open]:text-gray-400">
                        <X className="h-4 w-4" />
                        <span className="sr-only">Tutup</span>
                    </DialogPrimitive.Close>
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}
