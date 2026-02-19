import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import { TRPCError } from "@trpc/server";

export const movementsRouter = createTRPCRouter({
    list: protectedProcedure
        .input(
            z.object({
                ingredient_id: z.string().uuid().optional(),
                movement_type: z.enum(["in", "out", "adjustment", "waste", "return"]).optional(),
                from: z.string().optional(),
                to: z.string().optional(),
                page: z.number().int().min(1).default(1),
                pageSize: z.number().int().min(1).max(100).default(20),
            })
        )
        .query(async ({ ctx, input }) => {
            let query = ctx.supabase
                .from("stock_movements")
                .select(
                    "*, ingredients(id, name, unit)",
                    { count: "exact" }
                )
                .eq("tenant_id", ctx.tenantId)
                .order("created_at", { ascending: false });

            if (input.ingredient_id) query = query.eq("ingredient_id", input.ingredient_id);
            if (input.movement_type) query = query.eq("movement_type", input.movement_type);
            if (input.from) query = query.gte("created_at", input.from);
            if (input.to) query = query.lte("created_at", input.to);

            const from = (input.page - 1) * input.pageSize;
            const to = from + input.pageSize - 1;
            query = query.range(from, to);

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

    create: protectedProcedure
        .input(
            z.object({
                ingredient_id: z.string().uuid(),
                movement_type: z.enum(["in", "out", "adjustment", "waste", "return"]),
                quantity: z.number().min(0.001, "Jumlah harus lebih dari 0"),
                unit_cost: z.number().min(0).optional().nullable(),
                reference_type: z.string().optional().nullable(),
                reference_id: z.string().uuid().optional().nullable(),
                notes: z.string().max(500).optional().nullable(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const { data, error } = await ctx.supabase
                .from("stock_movements")
                .insert({
                    ...input,
                    tenant_id: ctx.tenantId,
                    created_by: ctx.user.id,
                })
                .select("*, ingredients(id, name, unit)")
                .single();

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return data;
        }),

    getStockHistory: protectedProcedure
        .input(
            z.object({
                ingredient_id: z.string().uuid(),
                days: z.number().int().min(1).max(365).default(30),
            })
        )
        .query(async ({ ctx, input }) => {
            const from = new Date();
            from.setDate(from.getDate() - input.days);

            const { data, error } = await ctx.supabase
                .from("stock_movements")
                .select("created_at, stock_after, movement_type, quantity")
                .eq("ingredient_id", input.ingredient_id)
                .eq("tenant_id", ctx.tenantId)
                .gte("created_at", from.toISOString())
                .order("created_at", { ascending: true });

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return data ?? [];
        }),
});
