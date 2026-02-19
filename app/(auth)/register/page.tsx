"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Package } from "lucide-react";

const registerSchema = z.object({
    email: z.string().email("Format email tidak valid"),
    password: z.string().min(8, "Password minimal 8 karakter"),
    confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Password tidak cocok",
    path: ["confirmPassword"],
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const supabase = createClient();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

    async function onSubmit(data: RegisterForm) {
        setIsLoading(true);
        try {
            const { error } = await supabase.auth.signUp({
                email: data.email,
                password: data.password,
                options: {
                    emailRedirectTo: `${window.location.origin}/onboarding`,
                },
            });

            if (error) {
                toast.error(error.message);
                return;
            }

            toast.success("Akun berhasil dibuat! Silakan periksa email untuk verifikasi.");
            router.push("/onboarding");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-950 dark:to-gray-900 p-4">
            <div className="w-full max-w-md space-y-6">
                <div className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0f766e] shadow-lg mb-4">
                        <Package className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">StokPintar</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Daftar gratis, mulai kelola stok Anda</p>
                </div>

                <Card className="shadow-xl border-0">
                    <CardHeader>
                        <CardTitle>Buat akun baru</CardTitle>
                        <CardDescription>Gratis selamanya untuk 1 pengguna</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                                <Input
                                    type="email"
                                    placeholder="nama@usaha.com"
                                    autoComplete="email"
                                    {...register("email")}
                                />
                                {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
                            </div>

                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
                                <Input
                                    type="password"
                                    placeholder="Minimal 8 karakter"
                                    autoComplete="new-password"
                                    {...register("password")}
                                />
                                {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
                            </div>

                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Konfirmasi Password</label>
                                <Input
                                    type="password"
                                    placeholder="Ulangi password"
                                    autoComplete="new-password"
                                    {...register("confirmPassword")}
                                />
                                {errors.confirmPassword && (
                                    <p className="text-xs text-red-500">{errors.confirmPassword.message}</p>
                                )}
                            </div>

                            <Button type="submit" className="w-full" disabled={isLoading}>
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Daftar Sekarang"}
                            </Button>
                        </form>

                        <p className="text-center text-sm text-gray-500 mt-4">
                            Sudah punya akun?{" "}
                            <Link href="/login" className="text-[#0f766e] font-medium hover:underline">
                                Masuk di sini
                            </Link>
                        </p>
                    </CardContent>
                </Card>

                <p className="text-center text-xs text-gray-400">
                    Dengan mendaftar, Anda menyetujui Syarat & Ketentuan StokPintar
                </p>
            </div>
        </div>
    );
}
