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

const loginSchema = z.object({
    email: z.string().email("Format email tidak valid"),
    password: z.string().min(8, "Password minimal 8 karakter"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const supabase = createClient();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

    async function onSubmit(data: LoginForm) {
        setIsLoading(true);
        try {
            const { error } = await supabase.auth.signInWithPassword(data);
            if (error) {
                toast.error(error.message === "Invalid login credentials"
                    ? "Email atau password salah."
                    : error.message);
                return;
            }
            toast.success("Berhasil masuk!");
            router.push("/dashboard");
            router.refresh();
        } finally {
            setIsLoading(false);
        }
    }

    async function handleMagicLink(email: string) {
        if (!email) { toast.error("Masukkan email terlebih dahulu."); return; }
        setIsLoading(true);
        try {
            const { error } = await supabase.auth.signInWithOtp({
                email,
                options: { emailRedirectTo: `${window.location.origin}/dashboard` },
            });
            if (error) { toast.error(error.message); return; }
            toast.success("Magic link telah dikirim ke email Anda.");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-950 dark:to-gray-900 p-4">
            <div className="w-full max-w-md space-y-6">
                {/* Logo */}
                <div className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0f766e] shadow-lg mb-4">
                        <Package className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">StokPintar</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Manajemen stok bahan baku UMKM</p>
                </div>

                <Card className="shadow-xl border-0">
                    <CardHeader>
                        <CardTitle>Masuk ke akun Anda</CardTitle>
                        <CardDescription>Gunakan email dan password atau magic link</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="nama@usaha.com"
                                    autoComplete="email"
                                    {...register("email")}
                                />
                                {errors.email && (
                                    <p className="text-xs text-red-500">{errors.email.message}</p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
                                <Input
                                    id="password"
                                    type="password"
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    {...register("password")}
                                />
                                {errors.password && (
                                    <p className="text-xs text-red-500">{errors.password.message}</p>
                                )}
                            </div>

                            <Button type="submit" className="w-full" disabled={isLoading}>
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Masuk"}
                            </Button>
                        </form>

                        <div className="relative my-4">
                            <div className="absolute inset-0 flex items-center">
                                <span className="w-full border-t border-gray-200" />
                            </div>
                            <div className="relative flex justify-center text-xs text-gray-400">
                                <span className="bg-white dark:bg-card px-2">atau</span>
                            </div>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            disabled={isLoading}
                            onClick={() => {
                                const emailInput = document.getElementById("email") as HTMLInputElement;
                                handleMagicLink(emailInput?.value ?? "");
                            }}
                        >
                            Kirim Magic Link
                        </Button>

                        <p className="text-center text-sm text-gray-500 mt-4">
                            Belum punya akun?{" "}
                            <Link href="/register" className="text-[#0f766e] font-medium hover:underline">
                                Daftar gratis
                            </Link>
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
