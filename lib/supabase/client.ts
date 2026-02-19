import { createBrowserClient } from "@supabase/ssr";

// We remove the Database generic here because our hand-written types aren't
// fully compatible with Supabase 2.x type inference for aliased joins.
// Row types are enforced at the tRPC router layer instead.
export function createClient() {
    return createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
}
