import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import { TRPCError } from "@trpc/server";
import type { IngredientRow } from "@/types/database";

const ingredientSchema = z.object({
    name: z.string().min(1, "Nama wajib diisi").max(120),
    sku: z.string().max(50).optional().nullable(),
    unit: z.enum(["kg", "gram", "liter", "ml", "butir", "pcs", "sachet", "bungkus"]),
    category: z
        .enum(["bahan_kering", "bahan_basah", "bumbu", "minuman", "kemasan", "lainnya"])
        .optional()
        .nullable(),
    current_stock: z.number().min(0).default(0),
    minimum_stock: z.number().min(0),
    reorder_quantity: z.number().min(0).optional().nullable(),
    cost_per_unit: z.number().min(0).default(0),
    preferred_supplier_id: z.string().uuid().optional().nullable(),
    auto_order_enabled: z.boolean().default(false),
    image_url: z.string().url().optional().nullable(),
});

export const ingredientsRouter = createTRPCRouter({
    list: protectedProcedure
        .input(
            z.object({
                search: z.string().optional(),
                category: z.string().optional(),
                status: z.enum(["all", "low", "ok", "out"]).optional(),
                page: z.number().int().min(1).default(1),
                pageSize: z.number().int().min(1).max(100).default(20),
            })
        )
        .query(async ({ ctx, input }) => {
            let query = ctx.supabase
                .from("ingredients")
                .select("*, suppliers:preferred_supplier_id(id, name, phone_wa)", { count: "exact" })
                .eq("tenant_id", ctx.tenantId)
                .eq("is_active", true)
                .order("name", { ascending: true });

            if (input.search) {
                query = query.or(`name.ilike.%${input.search}%,sku.ilike.%${input.search}%`);
            }
            if (input.category) {
                query = query.eq("category", input.category as IngredientRow["category"]);
            }
            if (input.status === "out") {
                query = query.eq("current_stock", 0);
            }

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

    listLowStock: protectedProcedure.query(async ({ ctx }) => {
        // Fetch all active ingredients and filter where current_stock <= minimum_stock
        const { data, error } = await ctx.supabase
            .from("ingredients")
            .select("*, suppliers:preferred_supplier_id(id, name, phone_wa)")
            .eq("tenant_id", ctx.tenantId)
            .eq("is_active", true)
            .order("current_stock", { ascending: true });

        if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });

        return (data ?? []).filter((i) => i.current_stock <= i.minimum_stock);
    }),

    get: protectedProcedure
        .input(z.object({ id: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
            const { data, error } = await ctx.supabase
                .from("ingredients")
                .select("*, suppliers:preferred_supplier_id(id, name, phone_wa, city)")
                .eq("id", input.id)
                .eq("tenant_id", ctx.tenantId)
                .single();

            if (error || !data) throw new TRPCError({ code: "NOT_FOUND", message: "Bahan tidak ditemukan." });
            return data;
        }),

    create: protectedProcedure
        .input(ingredientSchema)
        .mutation(async ({ ctx, input }) => {
            const { data, error } = await ctx.supabase
                .from("ingredients")
                .insert({ ...input, tenant_id: ctx.tenantId })
                .select()
                .single();

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return data;
        }),

    update: protectedProcedure
        .input(ingredientSchema.partial().extend({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
            const { id, ...rest } = input;
            const { data, error } = await ctx.supabase
                .from("ingredients")
                .update(rest)
                .eq("id", id)
                .eq("tenant_id", ctx.tenantId)
                .select()
                .single();

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return data;
        }),

    delete: protectedProcedure
        .input(z.object({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
            const { error } = await ctx.supabase
                .from("ingredients")
                .update({ is_active: false })
                .eq("id", input.id)
                .eq("tenant_id", ctx.tenantId);

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return { success: true };
        }),

    getStats: protectedProcedure.query(async ({ ctx }) => {
        const { data, error } = await ctx.supabase
            .from("ingredients")
            .select("current_stock, minimum_stock")
            .eq("tenant_id", ctx.tenantId)
            .eq("is_active", true);

        if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });

        const total = data?.length ?? 0;
        const lowStock =
            data?.filter((i) => i.current_stock > 0 && i.current_stock <= i.minimum_stock).length ?? 0;
        const outOfStock = data?.filter((i) => i.current_stock === 0).length ?? 0;
        const ok = total - lowStock - outOfStock;

        return { total, lowStock, outOfStock, ok };
    }),
});
