import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import { TRPCError } from "@trpc/server";

const poItemSchema = z.object({
    ingredient_id: z.string().uuid(),
    quantity: z.number().min(0.001),
    unit_price: z.number().min(0).default(0),
    notes: z.string().optional().nullable(),
});

export const ordersRouter = createTRPCRouter({
    list: protectedProcedure
        .input(
            z.object({
                status: z.enum(["draft", "sent", "confirmed", "delivered", "cancelled"]).optional(),
                supplier_id: z.string().uuid().optional(),
                trigger_type: z.enum(["manual", "auto_alert"]).optional(),
                from: z.string().optional(),
                to: z.string().optional(),
                page: z.number().int().min(1).default(1),
                pageSize: z.number().int().min(1).max(100).default(20),
            })
        )
        .query(async ({ ctx, input }) => {
            let query = ctx.supabase
                .from("purchase_orders")
                .select("*, suppliers(id, name, city)", { count: "exact" })
                .eq("tenant_id", ctx.tenantId)
                .order("created_at", { ascending: false });

            if (input.status) query = query.eq("status", input.status);
            if (input.supplier_id) query = query.eq("supplier_id", input.supplier_id);
            if (input.trigger_type) query = query.eq("trigger_type", input.trigger_type);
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

    get: protectedProcedure
        .input(z.object({ id: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
            const { data, error } = await ctx.supabase
                .from("purchase_orders")
                .select("*, suppliers(*), purchase_order_items(*, ingredients(id, name, unit))")
                .eq("id", input.id)
                .eq("tenant_id", ctx.tenantId)
                .single();

            if (error || !data) throw new TRPCError({ code: "NOT_FOUND", message: "Purchase order tidak ditemukan." });
            return data;
        }),

    create: protectedProcedure
        .input(
            z.object({
                supplier_id: z.string().uuid(),
                expected_delivery: z.string().optional().nullable(),
                notes: z.string().optional().nullable(),
                trigger_type: z.enum(["manual", "auto_alert"]).default("manual"),
                items: z.array(poItemSchema).min(1, "Tambahkan minimal 1 item"),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const totalAmount = input.items.reduce(
                (sum, item) => sum + item.quantity * item.unit_price,
                0
            );

            const { data: po, error: poError } = await ctx.supabase
                .from("purchase_orders")
                .insert({
                    tenant_id: ctx.tenantId,
                    supplier_id: input.supplier_id,
                    expected_delivery: input.expected_delivery,
                    notes: input.notes,
                    trigger_type: input.trigger_type,
                    total_amount: totalAmount,
                    created_by: ctx.user.id,
                })
                .select()
                .single();

            if (poError || !po) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: poError?.message ?? "Gagal membuat PO." });

            const { error: itemsError } = await ctx.supabase
                .from("purchase_order_items")
                .insert(input.items.map((item) => ({ ...item, po_id: po.id })));

            if (itemsError) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: itemsError.message });

            return po;
        }),

    updateStatus: protectedProcedure
        .input(
            z.object({
                id: z.string().uuid(),
                status: z.enum(["draft", "sent", "confirmed", "delivered", "cancelled"]),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const updates: Record<string, unknown> = { status: input.status };
            if (input.status === "confirmed") updates.confirmed_at = new Date().toISOString();
            if (input.status === "delivered") updates.delivered_at = new Date().toISOString();

            const { data, error } = await ctx.supabase
                .from("purchase_orders")
                .update(updates)
                .eq("id", input.id)
                .eq("tenant_id", ctx.tenantId)
                .select()
                .single();

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return data;
        }),

    receiveDelivery: protectedProcedure
        .input(
            z.object({
                po_id: z.string().uuid(),
                items: z.array(
                    z.object({
                        item_id: z.string().uuid(),
                        ingredient_id: z.string().uuid(),
                        received_qty: z.number().min(0),
                        unit_cost: z.number().min(0).optional(),
                    })
                ),
                notes: z.string().optional().nullable(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            // Create stock movements for received items
            const movements = input.items
                .filter((item) => item.received_qty > 0)
                .map((item) => ({
                    tenant_id: ctx.tenantId,
                    ingredient_id: item.ingredient_id,
                    movement_type: "in" as const,
                    quantity: item.received_qty,
                    unit_cost: item.unit_cost,
                    reference_type: "purchase_order",
                    reference_id: input.po_id,
                    notes: input.notes,
                    created_by: ctx.user.id,
                }));

            if (movements.length > 0) {
                const { error: movErr } = await ctx.supabase
                    .from("stock_movements")
                    .insert(movements);
                if (movErr) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: movErr.message });
            }

            // Update received_qty on each item
            for (const item of input.items) {
                await ctx.supabase
                    .from("purchase_order_items")
                    .update({ received_qty: item.received_qty })
                    .eq("id", item.item_id);
            }

            // Mark PO as delivered
            const { data, error } = await ctx.supabase
                .from("purchase_orders")
                .update({ status: "delivered", delivered_at: new Date().toISOString() })
                .eq("id", input.po_id)
                .eq("tenant_id", ctx.tenantId)
                .select()
                .single();

            if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
            return data;
        }),

    getPendingCount: protectedProcedure.query(async ({ ctx }) => {
        const { count, error } = await ctx.supabase
            .from("purchase_orders")
            .select("id", { count: "exact", head: true })
            .eq("tenant_id", ctx.tenantId)
            .in("status", ["draft", "sent", "confirmed"]);

        if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error.message });
        return count ?? 0;
    }),
});
