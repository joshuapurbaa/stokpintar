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
    X,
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
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const supabase = createClient();

    async function handleSignOut() {
        await supabase.auth.signOut();
        toast.success("Berhasil keluar.");
        router.push("/login");
    }

    const NavContent = () => (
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
                            onClick={() => setIsMobileOpen(false)}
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
            {/* Mobile Toggle */}
            <button
                className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-white dark:bg-gray-900 shadow-md border border-gray-200 dark:border-gray-700"
                onClick={() => setIsMobileOpen(!isMobileOpen)}
            >
                {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Mobile Overlay */}
            {isMobileOpen && (
                <div
                    className="lg:hidden fixed inset-0 z-40 bg-black/50"
                    onClick={() => setIsMobileOpen(false)}
                />
            )}

            {/* Mobile Sidebar */}
            <div
                className={cn(
                    "lg:hidden fixed left-0 top-0 bottom-0 z-50 w-64 bg-white dark:bg-gray-900 shadow-xl transition-transform duration-300",
                    isMobileOpen ? "translate-x-0" : "-translate-x-full"
                )}
            >
                <NavContent />
            </div>

            {/* Desktop Sidebar */}
            <div className="hidden lg:flex flex-col w-64 bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 h-full fixed left-0 top-0 bottom-0">
                <NavContent />
            </div>
        </>
    );
}
