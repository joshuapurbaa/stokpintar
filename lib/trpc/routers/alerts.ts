import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import { TRPCError } from "@trpc/server";

export const alertsRouter = createTRPCRouter({
    list: protectedProcedure
        .input(
            z.object({
                status: z.enum(["pending", "sent", "failed", "acknowledged"]).optional(),
                alert_type: z.enum(["low_stock", "out_of_stock", "expiry_soon"]).optional(),
                ingredient_id: z.string().uuid().optional(),
                from: z.string().optional(),
                to: z.string().optional(),
                page: z.number().int().min(1).default(1),
                pageSize: z.number().int().min(1).max(100).default(20),
            })
        )
        .query(async ({ ctx, input }) => {
            let query = ctx.supabase
                .from("stock_alerts")
                .select("*, ingredients(id, name, unit, minimum_stock)", { count: "exact" })
                .eq("tenant_id", ctx.tenantId)
                .order("created_at", { ascending: false });

            if (input.status) query = query.eq("status", input.status);
            if (input.alert_type) query = query.eq("alert_type", input.alert_type);
            if (input.ingredient_id) query = query.eq("ingredient_id", input.ingredient_id);
            if (input.from) query = query.gte("created_at", input.from);
            if (input.to) query = query.lte("created_at", input.to);

            const from = (input.page - 1) * input.pageSize;
            query = query.range(from, from + input.pageSize - 1);

            const { data, error, count } = await query;
            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });

            return {
                items: data ?? [],
                total: count ?? 0,
                page: input.page,
                pageSize: input.pageSize,
                totalPages: Math.ceil((count ?? 0) / input.pageSize),
            };
        }),

    acknowledge: protectedProcedure
        .input(z.object({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
            const { data, error } = await ctx.supabase
                .from("stock_alerts")
                .update({ status: "acknowledged" })
                .eq("id", input.id)
                .eq("tenant_id", ctx.tenantId)
                .select()
                .single();

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return data;
        }),

    acknowledgeAll: protectedProcedure.mutation(async ({ ctx }) => {
        const { error } = await ctx.supabase
            .from("stock_alerts")
            .update({ status: "acknowledged" })
            .eq("tenant_id", ctx.tenantId)
            .in("status", ["pending", "sent"]);

        if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
        return { success: true };
    }),

    getPendingCount: protectedProcedure.query(async ({ ctx }) => {
        const { count, error } = await ctx.supabase
            .from("stock_alerts")
            .select("id", { count: "exact", head: true })
            .eq("tenant_id", ctx.tenantId)
            .in("status", ["pending", "sent"]);

        if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
        return count ?? 0;
    }),

    getLiveAlerts: protectedProcedure.query(async ({ ctx }) => {
        const { data, error } = await ctx.supabase
            .from("stock_alerts")
            .select("*, ingredients(id, name, unit, minimum_stock)")
            .eq("tenant_id", ctx.tenantId)
            .in("status", ["pending", "sent"])
            .order("created_at", { ascending: false })
            .limit(10);

        if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
        return data ?? [];
    }),
});
