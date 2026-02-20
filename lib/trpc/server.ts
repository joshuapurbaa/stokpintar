import { initTRPC, TRPCError } from "@trpc/server";
import { type NextRequest } from "next/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { createClient } from "@/lib/supabase/server";

export const createTRPCContext = async (opts: { req: NextRequest }) => {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { data: { session } } = await supabase.auth.getSession();

    let tenantId: string | null = null;
    if (session?.access_token) {
        try {
            const payload = JSON.parse(
                Buffer.from(session.access_token.split(".")[1]!, "base64").toString()
            );
            tenantId = payload?.tenant_id ?? payload?.user_metadata?.tenant_id ?? payload?.app_metadata?.tenant_id ?? null;
        } catch {
            tenantId = null;
        }
    }

    if (!tenantId && user) {
        // Fallback to service role to bypass RLS since the JWT might not have the fresh tenant_id yet
        const { createServiceClient } = await import("@/lib/supabase/server");
        const supabaseAdmin = await createServiceClient();
        const { data: member } = await supabaseAdmin
            .from("tenant_members")
            .select("tenant_id")
            .eq("user_id", user.id)
            .order("joined_at", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (member) {
            tenantId = member.tenant_id;
        }
    }

    return {
        supabase,
        user,
        tenantId,
        req: opts.req,
    };
};

const t = initTRPC.context<typeof createTRPCContext>().create({
    transformer: superjson,
    errorFormatter({ shape, error }) {
        return {
            ...shape,
            data: {
                ...shape.data,
                zodError:
                    error.cause instanceof ZodError ? error.cause.flatten() : null,
            },
        };
    },
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
    if (!ctx.user) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Silakan login terlebih dahulu." });
    }
    if (!ctx.tenantId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Akun belum dikonfigurasi. Selesaikan proses onboarding." });
    }
    return next({
        ctx: {
            ...ctx,
            user: ctx.user,
            tenantId: ctx.tenantId,
        },
    });
});
