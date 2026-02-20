import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/shared/Sidebar";
import { BottomNav } from "@/components/shared/BottomNav";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect("/login");

    // Check tenant using service role to bypass RLS since the JWT might not have the fresh tenant_id yet
    const { createServiceClient } = await import("@/lib/supabase/server");
    const supabaseAdmin = await createServiceClient();
    const { data: member } = await supabaseAdmin
        .from("tenant_members")
        .select("tenant_id, role, tenants(name, plan)")
        .eq("user_id", user.id)
        .order("joined_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (!member) redirect("/onboarding");

    const tenant = (member.tenants as unknown) as { name: string; plan: string } | null;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-16 lg:pb-0">
            <Sidebar tenantName={tenant?.name} tenantPlan={tenant?.plan} />
            <div className="lg:pl-64 pt-16 lg:pt-0">
                <main className="p-4 sm:p-6 lg:p-8">{children}</main>
            </div>
            <BottomNav />
        </div>
    );
}
