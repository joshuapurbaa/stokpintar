"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, Package, ArrowLeft } from "lucide-react";

const forgotPasswordSchema = z.object({
    email: z.string().email("Format email tidak valid"),
});

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const supabase = createClient();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ForgotPasswordForm>({ resolver: zodResolver(forgotPasswordSchema) });

    async function onSubmit(data: ForgotPasswordForm) {
        setIsLoading(true);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
                redirectTo: `${window.location.origin}/reset-password`,
            });
            if (error) {
                toast.error(error.message);
                return;
            }
            setIsSuccess(true);
            toast.success("Tautan reset password telah dikirim ke email Anda.");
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
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Lupa Password</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">
                        {!isSuccess
                            ? "Masukkan email Anda untuk menerima tautan reset password."
                            : "Cek kotak masuk email Anda dan klik tautan untuk melanjutkan."}
                    </p>
                </div>

                {!isSuccess ? (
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

                        <Button
                            type="submit"
                            className="w-full h-14 rounded-full bg-[#0f766e] hover:bg-teal-800 text-white text-lg font-medium shadow-none mt-4"
                            disabled={isLoading}
                        >
                            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Kirim Tautan"}
                        </Button>
                    </form>
                ) : (
                    <div className="bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-2xl p-6 text-center">
                        <div className="mx-auto w-12 h-12 bg-teal-100 dark:bg-teal-800 rounded-full flex items-center justify-center mb-4">
                            <svg className="w-6 h-6 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">Email Terkirim!</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            Kami telah mengirimkan instruksi ke email Anda. Silakan cek folder Spam jika tidak menemukannya di kotak masuk utama.
                        </p>
                    </div>
                )}

                <div className="text-center pt-6">
                    <Link href="/login" className="inline-flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-[#0f766e] transition-colors font-medium">
                        <ArrowLeft className="w-4 h-4" />
                        Kembali ke Login
                    </Link>
                </div>
            </div>
        </div>
    );
}
