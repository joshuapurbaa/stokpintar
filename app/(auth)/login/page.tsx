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
import { toast } from "sonner";
import { Loader2, Eye, EyeOff, Package } from "lucide-react";

const loginSchema = z.object({
    email: z.string().email("Format email tidak valid"),
    password: z.string().min(8, "Password minimal 8 karakter"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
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



    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-950 dark:to-gray-900 p-4 font-sans">
            <div className="w-full max-w-md space-y-7">
                {/* Logo & Header */}
                <div className="text-center mb-2">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0f766e] shadow-lg mb-4">
                        <Package className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">StokPintar</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Manajemen stok bahan baku UMKM</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 ml-1">Email</label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="nama@usaha.com"
                            autoComplete="email"
                            className="h-14 rounded-full border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 text-base focus-visible:ring-[#0f766e]"
                            {...register("email")}
                        />
                        {errors.email && (
                            <p className="text-xs text-red-500 ml-1">{errors.email.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-500 dark:text-slate-400 ml-1">Password</label>
                        <div className="relative">
                            <Input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                autoComplete="current-password"
                                className="h-14 rounded-full border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-5 pr-12 text-base tracking-widest placeholder:tracking-normal focus-visible:ring-[#0f766e]"
                                {...register("password")}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            >
                                {showPassword ? (
                                    <EyeOff className="w-5 h-5" />
                                ) : (
                                    <Eye className="w-5 h-5" />
                                )}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="text-xs text-red-500 ml-1">{errors.password.message}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-between px-1 pt-1">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                defaultChecked
                                className="w-4 h-4 rounded border-slate-300 text-[#0f766e] focus:ring-[#0f766e] cursor-pointer"
                            />
                            <span className="text-sm text-slate-800 dark:text-slate-200">Ingat Saya</span>
                        </label>
                        <Link href="/forgot-password" className="text-sm text-slate-400 hover:text-[#0f766e] transition-colors">
                            Lupa Password?
                        </Link>
                    </div>

                    <Button
                        type="submit"
                        className="w-full h-14 rounded-full bg-[#0f766e] hover:bg-teal-800 text-white text-lg font-medium shadow-none mt-4"
                        disabled={isLoading}
                    >
                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Masuk"}
                    </Button>
                </form>


                <p className="text-center text-sm text-slate-500 pt-6">
                    Belum punya akun?{" "}
                    <Link href="/register" className="text-[#0f766e] font-medium hover:underline">
                        Daftar gratis
                    </Link>
                </p>
            </div>
        </div>
    );
}
