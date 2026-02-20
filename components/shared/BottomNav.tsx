"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, ShoppingCart, Bell } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Bahan Baku", href: "/ingredients", icon: Package },
    { label: "Purchase Order", href: "/orders", icon: ShoppingCart },
    { label: "Peringatan", href: "/alerts", icon: Bell, hasNotification: true },
];

export function BottomNav() {
    const pathname = usePathname();

    return (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-[#0f172a] border-t border-gray-200 dark:border-gray-800 pb-[env(safe-area-inset-bottom)]">
            <nav className="flex items-center justify-around px-2 h-16">
                {items.map((item) => {
                    const isActive =
                        item.href === "/dashboard"
                            ? pathname === "/dashboard"
                            : pathname.startsWith(item.href);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "relative flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors",
                                isActive
                                    ? "text-[#2dd4bf]"
                                    : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                            )}
                        >
                            <div className="relative">
                                <item.icon className="w-5 h-5 sm:w-6 sm:h-6" />
                                {item.hasNotification && (
                                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-[#0f172a]"></span>
                                )}
                            </div>
                            <span className="text-[10px] font-medium leading-none">
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
