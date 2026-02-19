import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({ request });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) =>
                        request.cookies.set(name, value)
                    );
                    supabaseResponse = NextResponse.next({ request });
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    );
                },
            },
        }
    );

    const {
        data: { user },
    } = await supabase.auth.getUser();

    const pathname = request.nextUrl.pathname;
    const isDashboard = pathname.startsWith("/dashboard") ||
        pathname.startsWith("/ingredients") ||
        pathname.startsWith("/movements") ||
        pathname.startsWith("/suppliers") ||
        pathname.startsWith("/orders") ||
        pathname.startsWith("/alerts") ||
        pathname.startsWith("/settings");

    if (!user && isDashboard) {
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        return NextResponse.redirect(url);
    }

    if (user && isDashboard) {
        // Check if user has a tenant (tenant_id in JWT)
        const { data: { session } } = await supabase.auth.getSession();
        const tenantId = session?.user?.user_metadata?.tenant_id ??
            (session?.access_token ? JSON.parse(atob(session.access_token.split('.')[1] ?? '')).tenant_id : null);

        if (!tenantId && pathname !== "/onboarding") {
            const url = request.nextUrl.clone();
            url.pathname = "/onboarding";
            return NextResponse.redirect(url);
        }
    }

    if (user && (pathname === "/login" || pathname === "/register")) {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        return NextResponse.redirect(url);
    }

    return supabaseResponse;
}
