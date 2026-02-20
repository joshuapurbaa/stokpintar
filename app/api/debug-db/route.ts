import { createServiceClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
    const supabaseAdmin = await createServiceClient();

    // 1. Get all users
    const { data: users, error: uErr } = await supabaseAdmin.auth.admin.listUsers();

    // 2. Get all tenants
    const { data: tenants, error: tErr } = await supabaseAdmin.from("tenants").select("*");

    // 3. Get all members
    const { data: members, error: mErr } = await supabaseAdmin.from("tenant_members").select("*");

    return NextResponse.json({
        users: users?.users.map(u => ({ id: u.id, email: u.email, meta: u.user_metadata })),
        tenants,
        members,
        errors: { uErr, tErr, mErr }
    });
}
