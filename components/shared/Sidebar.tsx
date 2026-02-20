"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Package,
    ArrowLeftRight,
    Truck,
    ShoppingCart,
    Bell,
    Settings,
    Menu,
    LogOut,
    ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/ingredients", label: "Bahan Baku", icon: Package },
    { href: "/movements", label: "Pergerakan Stok", icon: ArrowLeftRight },
    { href: "/suppliers", label: "Supplier", icon: Truck },
    { href: "/orders", label: "Purchase Order", icon: ShoppingCart },
    { href: "/alerts", label: "Peringatan", icon: Bell },
    { href: "/settings", label: "Pengaturan", icon: Settings },
];

interface SidebarProps {
    tenantName?: string;
    tenantPlan?: string;
}

export function Sidebar({ tenantName, tenantPlan }: SidebarProps) {
    const pathname = usePathname();
    const router = useRouter();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const supabase = createClient();

    async function handleSignOut() {
        await supabase.auth.signOut();
        toast.success("Berhasil keluar.");
        router.push("/login");
    }

    const DesktopNavContent = () => (
        <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="px-4 py-5 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#0f766e] flex items-center justify-center shadow-sm">
                        <Package className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <p className="font-bold text-gray-900 dark:text-white text-sm">StokPintar</p>
                        {tenantName && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[140px]">
                                {tenantName}
                            </p>
                        )}
                    </div>
                </div>
                {tenantPlan && (
                    <div className="mt-2">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-teal-50 text-[#0f766e] dark:bg-teal-950 dark:text-teal-400 font-medium capitalize">
                            {tenantPlan}
                        </span>
                    </div>
                )}
            </div>

            {/* Nav Items */}
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                    const isActive =
                        item.href === "/dashboard"
                            ? pathname === "/dashboard"
                            : pathname.startsWith(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                                isActive
                                    ? "bg-[#0f766e] text-white shadow-sm"
                                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"
                            )}
                        >
                            <item.icon className="w-4 h-4 flex-shrink-0" />
                            <span className="flex-1">{item.label}</span>
                            {isActive && <ChevronRight className="w-3.5 h-3.5" />}
                        </Link>
                    );
                })}
            </nav>

            {/* Sign Out */}
            <div className="px-3 py-4 border-t border-gray-100 dark:border-gray-800">
                <button
                    onClick={handleSignOut}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400 transition-colors w-full"
                >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                </button>
            </div>
        </div>
    );

    return (
        <>
            {/* Mobile Top Navigation */}
            <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white dark:bg-[#0f172a] border-b border-gray-200 dark:border-gray-800 z-40 flex items-center justify-between px-4">
                {/* Left: Logo & Tenant */}
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#0f766e] flex items-center justify-center shadow-sm">
                        <Package className="w-4 h-4 text-white" />
                    </div>
                    <div>
                        <p className="font-bold text-gray-900 dark:text-white text-sm leading-tight">StokPintar</p>
                        {tenantName && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[140px] leading-tight mt-0.5">
                                {tenantName}
                            </p>
                        )}
                    </div>
                </div>

                {/* Right: Menu */}
                <div className="relative">
                    <button
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="p-2 -mr-2 text-gray-700 dark:text-gray-300 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                    >
                        <Menu className="w-6 h-6" />
                    </button>
                    {isMobileMenuOpen && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsMobileMenuOpen(false)} />
                            <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-[#0f172a] rounded-xl shadow-lg border border-gray-200 dark:border-gray-800 py-1 overflow-hidden z-50">
                                <span className="block px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Menu Lainnya
                                </span>
                                <Link
                                    href="/movements"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                >
                                    <ArrowLeftRight className="w-4 h-4" />
                                    Pergerakan Stok
                                </Link>
                                <Link
                                    href="/suppliers"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                >
                                    <Truck className="w-4 h-4" />
                                    Supplier
                                </Link>
                                <div className="h-px bg-gray-100 dark:bg-gray-800 my-1 font-medium" />
                                <Link
                                    href="/settings"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                >
                                    <Settings className="w-4 h-4" />
                                    Pengaturan
                                </Link>
                                <div className="h-px bg-gray-100 dark:bg-gray-800 my-1 font-medium" />
                                <button
                                    onClick={() => {
                                        setIsMobileMenuOpen(false);
                                        handleSignOut();
                                    }}
                                    className="flex items-center gap-3 w-full text-left px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                                >
                                    <LogOut className="w-4 h-4" />
                                    Keluar
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Desktop Sidebar */}
            <div className="hidden lg:flex flex-col w-64 bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 h-full fixed left-0 top-0 bottom-0">
                <DesktopNavContent />
            </div>
        </>
    );
}
