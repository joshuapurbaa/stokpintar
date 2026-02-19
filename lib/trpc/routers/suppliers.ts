import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import { TRPCError } from "@trpc/server";

const supplierSchema = z.object({
    name: z.string().min(1, "Nama wajib diisi").max(150),
    contact_name: z.string().max(100).optional().nullable(),
    phone_wa: z.string().max(20).optional().nullable(),
    email: z.string().email().optional().nullable(),
    address: z.string().optional().nullable(),
    city: z.string().max(60).optional().nullable(),
    lead_time_days: z.number().int().min(0).default(1),
    payment_terms: z.enum(["cod", "net7", "net14", "net30"]).default("cod"),
});

export const suppliersRouter = createTRPCRouter({
    list: protectedProcedure
        .input(
            z.object({
                search: z.string().optional(),
                city: z.string().optional(),
                payment_terms: z.string().optional(),
                page: z.number().int().min(1).default(1),
                pageSize: z.number().int().min(1).max(100).default(20),
            })
        )
        .query(async ({ ctx, input }) => {
            let query = ctx.supabase
                .from("suppliers")
                .select("*", { count: "exact" })
                .eq("tenant_id", ctx.tenantId)
                .eq("is_active", true)
                .order("name", { ascending: true });

            if (input.search) query = query.ilike("name", `%${input.search}%`);
            if (input.city) query = query.eq("city", input.city);
            if (input.payment_terms) query = query.eq("payment_terms", input.payment_terms);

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

    listAll: protectedProcedure.query(async ({ ctx }) => {
        const { data, error } = await ctx.supabase
            .from("suppliers")
            .select("id, name, phone_wa, city, lead_time_days")
            .eq("tenant_id", ctx.tenantId)
            .eq("is_active", true)
            .order("name");
        if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
        return data ?? [];
    }),

    get: protectedProcedure
        .input(z.object({ id: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
            const { data, error } = await ctx.supabase
                .from("suppliers")
                .select("*")
                .eq("id", input.id)
                .eq("tenant_id", ctx.tenantId)
                .single();

            if (error || !data) throw new TRPCError({ code: "NOT_FOUND", message: "Supplier tidak ditemukan." });
            return data;
        }),

    create: protectedProcedure
        .input(supplierSchema)
        .mutation(async ({ ctx, input }) => {
            const { data, error } = await ctx.supabase
                .from("suppliers")
                .insert({ ...input, tenant_id: ctx.tenantId })
                .select()
                .single();

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return data;
        }),

    update: protectedProcedure
        .input(supplierSchema.partial().extend({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
            const { id, ...rest } = input;
            const { data, error } = await ctx.supabase
                .from("suppliers")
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
                .from("suppliers")
                .update({ is_active: false })
                .eq("id", input.id)
                .eq("tenant_id", ctx.tenantId);

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return { success: true };
        }),
});
