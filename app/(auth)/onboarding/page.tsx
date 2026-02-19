"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { trpc } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Package, ChevronRight, ChevronLeft, Building2, Phone, Utensils } from "lucide-react";

const onboardingSchema = z.object({
    name: z.string().min(2, "Nama usaha minimal 2 karakter").max(150),
    business_type: z.enum(["warung_makan", "bakery", "katering", "kafe", "toko_roti", "lainnya"]),
    phone_wa: z.string().min(10, "Nomor WA minimal 10 digit").max(20).optional(),
});

type OnboardingForm = z.infer<typeof onboardingSchema>;

const businessTypes = [
    { value: "warung_makan", label: "Warung Makan", icon: "🍛" },
    { value: "bakery", label: "Bakery / Toko Kue", icon: "🎂" },
    { value: "katering", label: "Katering", icon: "🍱" },
    { value: "kafe", label: "Kafe / Coffee Shop", icon: "☕" },
    { value: "toko_roti", label: "Toko Roti", icon: "🥐" },
    { value: "lainnya", label: "Lainnya", icon: "🏪" },
];

export default function OnboardingPage() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const supabase = createClient();
    const createTenant = trpc.tenants.create.useMutation();

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors },
    } = useForm<OnboardingForm>({
        resolver: zodResolver(onboardingSchema),
        defaultValues: { business_type: "warung_makan" },
    });

    const selectedType = watch("business_type");

    async function onSubmit(data: OnboardingForm) {
        setIsLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                toast.error("Sesi tidak valid. Silakan login kembali.");
                router.push("/login");
                return;
            }

            await createTenant.mutateAsync({
                name: data.name,
                business_type: data.business_type,
                phone_wa: data.phone_wa,
                user_id: user.id,
            });

            // Force session refresh to pick up new JWT claims
            await supabase.auth.refreshSession();

            toast.success(`Selamat datang di StokPintar, ${data.name}! 🎉`);
            router.push("/dashboard");
            router.refresh();
        } catch (error) {
            toast.error("Gagal membuat profil usaha. Silakan coba lagi.");
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-950 dark:to-gray-900 p-4">
            <div className="w-full max-w-xl space-y-6">
                {/* Header */}
                <div className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0f766e] shadow-lg mb-4">
                        <Package className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-[#FFFFFF]">
                        Selamat datang di StokPintar!
                    </h1>
                    <p className="text-gray-500 mt-1 dark:text-[#A0AEC0]">Isi profil usaha Anda untuk memulai</p>
                </div>

                {/* Progress */}
                <div className="flex items-center gap-2">
                    {[1, 2, 3].map((s) => (
                        <div
                            key={s}
                            className={`flex-1 h-1.5 rounded-full transition-all ${s <= step
                                ? "bg-[#0f766e] shadow-[0_0_10px_rgba(15,118,110,0.5)] border border-[#0f766e]/50"
                                : "bg-gray-200 dark:bg-gray-700"
                                }`}
                        />
                    ))}
                </div>

                <Card className="shadow-xl border-0">
                    <form onSubmit={handleSubmit(onSubmit)}>
                        {step === 1 && (
                            <>
                                <CardHeader>
                                    <div className="flex items-center gap-2 text-[#0f766e] mb-4">
                                        <Building2 className="w-5 h-5" />
                                        <span className="text-sm font-medium dark:text-[#A0AEC0]">Langkah 1 dari 3</span>
                                    </div>
                                    <CardTitle>Nama Usaha Anda</CardTitle>
                                    <CardDescription>Masukkan nama bisnis yang akan ditampilkan di StokPintar</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="space-y-1">
                                        {/* <label className="text-sm font-medium dark:text-[#CBD5E0]">Nama Usaha</label> */}
                                        <Input
                                            className="dark:border-[#2D3748] dark:placeholder:text-[#718096]"
                                            placeholder="cth: Bakery Ibu Sari, Warung Pak Budi..."
                                            {...register("name")}
                                            autoFocus
                                        />
                                        {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
                                    </div>
                                    <Button
                                        type="button"
                                        className="w-full"
                                        onClick={() => setStep(2)}
                                        disabled={!watch("name") || !!errors.name}
                                    >
                                        Lanjut <ChevronRight className="w-4 h-4" />
                                    </Button>
                                </CardContent>
                            </>
                        )}

                        {step === 2 && (
                            <>
                                <CardHeader>
                                    <div className="flex items-center gap-2 text-[#0f766e] mb-4">
                                        <Utensils className="w-5 h-5" />
                                        <span className="text-sm font-medium dark:text-[#A0AEC0]">Langkah 2 dari 3</span>
                                    </div>
                                    <CardTitle>Jenis Usaha</CardTitle>
                                    <CardDescription>Pilih kategori yang paling sesuai dengan bisnis Anda</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="grid grid-cols-2 gap-3">
                                        {businessTypes.map((type) => (
                                            <button
                                                key={type.value}
                                                type="button"
                                                onClick={() => setValue("business_type", type.value as OnboardingForm["business_type"])}
                                                className={`p-4 rounded-xl border-2 text-left transition-all ${selectedType === type.value
                                                    ? "border-[#0f766e] bg-teal-50 dark:bg-teal-950"
                                                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                                                    }`}
                                            >
                                                <div className="text-2xl mb-1">{type.icon}</div>
                                                <div className="text-sm font-medium">{type.label}</div>
                                            </button>
                                        ))}
                                    </div>
                                    <div className="flex gap-2">
                                        <Button type="button" variant="outline" onClick={() => setStep(1)}>
                                            <ChevronLeft className="w-4 h-4" /> Kembali
                                        </Button>
                                        <Button type="button" className="flex-1" onClick={() => setStep(3)}>
                                            Lanjut <ChevronRight className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </>
                        )}

                        {step === 3 && (
                            <>
                                <CardHeader>
                                    <div className="flex items-center gap-2 text-[#0f766e] mb-4">
                                        <Phone className="w-5 h-5" />
                                        <span className="text-sm font-medium dark:text-[#A0AEC0]">Langkah 3 dari 3</span>
                                    </div>
                                    <CardTitle>Nomor WhatsApp</CardTitle>
                                    <CardDescription>
                                        Untuk menerima notifikasi stok menipis langsung di WA Anda
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="space-y-1">
                                        {/* <label className="text-sm font-medium dark:text-[#CBD5E0]">Nomor WhatsApp</label> */}
                                        <Input
                                            className="dark:border-[#2D3748] dark:placeholder:text-[#718096]"
                                            type="tel"
                                            placeholder="cth: 08123456789"
                                            {...register("phone_wa")}
                                        />
                                        {errors.phone_wa && (
                                            <p className="text-xs text-red-500">{errors.phone_wa.message}</p>
                                        )}
                                        <p className="text-xs text-gray-400">
                                            Notifikasi WhatsApp dibutuhkan untuk fitur stok menipis
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button type="button" variant="outline" onClick={() => setStep(2)}>
                                            <ChevronLeft className="w-4 h-4" /> Kembali
                                        </Button>
                                        <Button type="submit" className="flex-1" disabled={isLoading}>
                                            {isLoading ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                "Mulai Kelola Stok 🚀"
                                            )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </>
                        )}
                    </form>
                </Card>
            </div>
        </div>
    );
}
