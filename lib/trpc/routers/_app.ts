import { createTRPCRouter } from "@/lib/trpc/server";
import { ingredientsRouter } from "./ingredients";
import { movementsRouter } from "./movements";
import { suppliersRouter } from "./suppliers";
import { ordersRouter } from "./orders";
import { alertsRouter } from "./alerts";
import { tenantsRouter } from "./tenants";

export const appRouter = createTRPCRouter({
    ingredients: ingredientsRouter,
    movements: movementsRouter,
    suppliers: suppliersRouter,
    orders: ordersRouter,
    alerts: alertsRouter,
    tenants: tenantsRouter,
});

export type AppRouter = typeof appRouter;
