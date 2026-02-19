import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "@/lib/trpc/server";
import { TRPCError } from "@trpc/server";
import { slugify } from "@/lib/utils";
import { createServiceClient } from "@/lib/supabase/server";

export const tenantsRouter = createTRPCRouter({
    getCurrent: protectedProcedure.query(async ({ ctx }) => {
        const { data, error } = await ctx.supabase
            .from("tenants")
            .select("*")
            .eq("id", ctx.tenantId)
            .single();

        if (error || !data) throw new TRPCError({ code: "NOT_FOUND", message: "Tenant tidak ditemukan." });
        return data;
    }),

    update: protectedProcedure
        .input(
            z.object({
                name: z.string().min(1).max(150).optional(),
                business_type: z.string().max(50).optional().nullable(),
                phone_wa: z.string().max(20).optional().nullable(),
                settings: z
                    .object({
                        timezone: z.string().optional(),
                        currency: z.string().optional(),
                        lang: z.string().optional(),
                        auto_order: z.boolean().optional(),
                        notification_channel: z.enum(["whatsapp", "email", "both"]).optional(),
                        quiet_hours: z.object({ start: z.string(), end: z.string() }).optional(),
                        fonnte_api_key: z.string().optional(),
                    })
                    .optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const { data, error } = await ctx.supabase
                .from("tenants")
                .update(input)
                .eq("id", ctx.tenantId)
                .select()
                .single();

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return data;
        }),

    create: publicProcedure
        .input(
            z.object({
                name: z.string().min(1).max(150),
                business_type: z.string().max(50).optional(),
                phone_wa: z.string().max(20).optional(),
                user_id: z.string().uuid(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const slug = slugify(input.name) + "-" + Math.random().toString(36).slice(2, 7);
            const supabaseAdmin = await createServiceClient();

            const { data: tenant, error: tenantError } = await supabaseAdmin
                .from("tenants")
                .insert({
                    name: input.name,
                    slug,
                    owner_user_id: input.user_id,
                    business_type: input.business_type,
                    phone_wa: input.phone_wa,
                })
                .select()
                .single();

            if (tenantError || !tenant) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: tenantError?.message ?? "Gagal membuat tenant.",
                });
            }

            const { error: memberError } = await supabaseAdmin
                .from("tenant_members")
                .insert({
                    tenant_id: tenant.id,
                    user_id: input.user_id,
                    role: "owner",
                });

            if (memberError) {
                throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: memberError.message });
            }

            // Update user metadata with tenant_id
            await ctx.supabase.auth.updateUser({
                data: { tenant_id: tenant.id, role: "owner" },
            });

            return tenant;
        }),

    getMembers: protectedProcedure.query(async ({ ctx }) => {
        const { data, error } = await ctx.supabase
            .from("tenant_members")
            .select("*, user:user_id(id, email)")
            .eq("tenant_id", ctx.tenantId)
            .order("joined_at");

        if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
        return data ?? [];
    }),
});
