// Auto-generated types for Supabase database
// This file defines the schema types used by the Supabase client for type-safe queries.

export type TenantPlan = "free" | "starter" | "pro" | "enterprise";
export type MemberRole = "owner" | "manager" | "staff" | "viewer";
export type MovementType = "in" | "out" | "adjustment" | "waste" | "return";
export type POStatus = "draft" | "sent" | "confirmed" | "delivered" | "cancelled";
export type AlertType = "low_stock" | "out_of_stock" | "expiry_soon";
export type AlertStatus = "pending" | "sent" | "failed" | "acknowledged";

export interface TenantSettings {
    timezone?: string;
    currency?: string;
    lang?: string;
    auto_order?: boolean;
    notification_channel?: "whatsapp" | "email" | "both";
    quiet_hours?: { start: string; end: string };
    fonnte_api_key?: string;
}

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
    public: {
        Tables: {
            tenants: {
                Row: {
                    id: string;
                    name: string;
                    slug: string;
                    owner_user_id: string | null;
                    plan: TenantPlan;
                    settings: TenantSettings;
                    business_type: string | null;
                    phone_wa: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    name: string;
                    slug: string;
                    owner_user_id?: string | null;
                    plan?: TenantPlan;
                    settings?: TenantSettings;
                    business_type?: string | null;
                    phone_wa?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    name?: string;
                    slug?: string;
                    owner_user_id?: string | null;
                    plan?: TenantPlan;
                    settings?: TenantSettings;
                    business_type?: string | null;
                    phone_wa?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
            };
            tenant_members: {
                Row: {
                    id: string;
                    tenant_id: string;
                    user_id: string;
                    role: MemberRole;
                    joined_at: string;
                };
                Insert: {
                    id?: string;
                    tenant_id: string;
                    user_id: string;
                    role: MemberRole;
                    joined_at?: string;
                };
                Update: {
                    id?: string;
                    tenant_id?: string;
                    user_id?: string;
                    role?: MemberRole;
                    joined_at?: string;
                };
            };
            suppliers: {
                Row: {
                    id: string;
                    tenant_id: string;
                    name: string;
                    contact_name: string | null;
                    phone_wa: string | null;
                    email: string | null;
                    address: string | null;
                    city: string | null;
                    lead_time_days: number;
                    payment_terms: string;
                    rating: number;
                    is_active: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    tenant_id: string;
                    name: string;
                    contact_name?: string | null;
                    phone_wa?: string | null;
                    email?: string | null;
                    address?: string | null;
                    city?: string | null;
                    lead_time_days?: number;
                    payment_terms?: string;
                    rating?: number;
                    is_active?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    tenant_id?: string;
                    name?: string;
                    contact_name?: string | null;
                    phone_wa?: string | null;
                    email?: string | null;
                    address?: string | null;
                    city?: string | null;
                    lead_time_days?: number;
                    payment_terms?: string;
                    rating?: number;
                    is_active?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
            };
            ingredients: {
                Row: {
                    id: string;
                    tenant_id: string;
                    name: string;
                    sku: string | null;
                    unit: "kg" | "gram" | "liter" | "ml" | "butir" | "pcs" | "sachet" | "bungkus";
                    category: "bahan_kering" | "bahan_basah" | "bumbu" | "minuman" | "kemasan" | "lainnya" | null;
                    current_stock: number;
                    minimum_stock: number;
                    reorder_quantity: number | null;
                    cost_per_unit: number;
                    preferred_supplier_id: string | null;
                    auto_order_enabled: boolean;
                    image_url: string | null;
                    is_active: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    tenant_id: string;
                    name: string;
                    sku?: string | null;
                    unit: "kg" | "gram" | "liter" | "ml" | "butir" | "pcs" | "sachet" | "bungkus";
                    category?: "bahan_kering" | "bahan_basah" | "bumbu" | "minuman" | "kemasan" | "lainnya" | null;
                    current_stock?: number;
                    minimum_stock: number;
                    reorder_quantity?: number | null;
                    cost_per_unit?: number;
                    preferred_supplier_id?: string | null;
                    auto_order_enabled?: boolean;
                    image_url?: string | null;
                    is_active?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    tenant_id?: string;
                    name?: string;
                    sku?: string | null;
                    unit?: "kg" | "gram" | "liter" | "ml" | "butir" | "pcs" | "sachet" | "bungkus";
                    category?: "bahan_kering" | "bahan_basah" | "bumbu" | "minuman" | "kemasan" | "lainnya" | null;
                    current_stock?: number;
                    minimum_stock?: number;
                    reorder_quantity?: number | null;
                    cost_per_unit?: number;
                    preferred_supplier_id?: string | null;
                    auto_order_enabled?: boolean;
                    image_url?: string | null;
                    is_active?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
            };
            stock_movements: {
                Row: {
                    id: string;
                    tenant_id: string;
                    ingredient_id: string;
                    movement_type: MovementType;
                    quantity: number;
                    unit_cost: number | null;
                    stock_before: number | null;
                    stock_after: number | null;
                    reference_type: string | null;
                    reference_id: string | null;
                    notes: string | null;
                    created_by: string | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    tenant_id: string;
                    ingredient_id: string;
                    movement_type: MovementType;
                    quantity: number;
                    unit_cost?: number | null;
                    stock_before?: number | null;
                    stock_after?: number | null;
                    reference_type?: string | null;
                    reference_id?: string | null;
                    notes?: string | null;
                    created_by?: string | null;
                    created_at?: string;
                };
                Update: {
                    // Movements are immutable; only for internal type completion
                    id?: string;
                };
            };
            purchase_orders: {
                Row: {
                    id: string;
                    tenant_id: string;
                    po_number: string;
                    supplier_id: string;
                    status: POStatus;
                    trigger_type: "manual" | "auto_alert";
                    total_amount: number;
                    expected_delivery: string | null;
                    confirmed_at: string | null;
                    delivered_at: string | null;
                    notes: string | null;
                    created_by: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    tenant_id: string;
                    po_number?: string;
                    supplier_id: string;
                    status?: POStatus;
                    trigger_type?: "manual" | "auto_alert";
                    total_amount?: number;
                    expected_delivery?: string | null;
                    confirmed_at?: string | null;
                    delivered_at?: string | null;
                    notes?: string | null;
                    created_by?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    tenant_id?: string;
                    po_number?: string;
                    supplier_id?: string;
                    status?: POStatus;
                    trigger_type?: "manual" | "auto_alert";
                    total_amount?: number;
                    expected_delivery?: string | null;
                    confirmed_at?: string | null;
                    delivered_at?: string | null;
                    notes?: string | null;
                    created_by?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
            };
            purchase_order_items: {
                Row: {
                    id: string;
                    po_id: string;
                    ingredient_id: string;
                    quantity: number;
                    unit_price: number;
                    received_qty: number | null;
                    notes: string | null;
                };
                Insert: {
                    id?: string;
                    po_id: string;
                    ingredient_id: string;
                    quantity: number;
                    unit_price?: number;
                    received_qty?: number | null;
                    notes?: string | null;
                };
                Update: {
                    id?: string;
                    po_id?: string;
                    ingredient_id?: string;
                    quantity?: number;
                    unit_price?: number;
                    received_qty?: number | null;
                    notes?: string | null;
                };
            };
            stock_alerts: {
                Row: {
                    id: string;
                    tenant_id: string;
                    ingredient_id: string;
                    alert_type: AlertType;
                    status: AlertStatus;
                    stock_at_alert: number | null;
                    notified_at: string | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    tenant_id: string;
                    ingredient_id: string;
                    alert_type: AlertType;
                    status?: AlertStatus;
                    stock_at_alert?: number | null;
                    notified_at?: string | null;
                    created_at?: string;
                };
                Update: {
                    id?: string;
                    tenant_id?: string;
                    ingredient_id?: string;
                    alert_type?: AlertType;
                    status?: AlertStatus;
                    stock_at_alert?: number | null;
                    notified_at?: string | null;
                    created_at?: string;
                };
            };
        };
        Views: Record<string, never>;
        Functions: Record<string, never>;
        Enums: {
            tenant_plan: TenantPlan;
            member_role: MemberRole;
            movement_type: MovementType;
            po_status: POStatus;
            alert_type: AlertType;
            alert_status: AlertStatus;
        };
    };
}

// Convenience row types
export type TenantRow = Database["public"]["Tables"]["tenants"]["Row"];
export type SupplierRow = Database["public"]["Tables"]["suppliers"]["Row"];
export type IngredientRow = Database["public"]["Tables"]["ingredients"]["Row"];
export type StockMovementRow = Database["public"]["Tables"]["stock_movements"]["Row"];
export type PurchaseOrderRow = Database["public"]["Tables"]["purchase_orders"]["Row"];
export type POItemRow = Database["public"]["Tables"]["purchase_order_items"]["Row"];
export type StockAlertRow = Database["public"]["Tables"]["stock_alerts"]["Row"];

// Extended types with joins
export type IngredientWithSupplier = IngredientRow & {
    suppliers?: Pick<SupplierRow, "id" | "name" | "phone_wa"> | null;
};

export type POWithDetails = PurchaseOrderRow & {
    suppliers?: Pick<SupplierRow, "id" | "name" | "city"> | null;
    purchase_order_items?: (POItemRow & {
        ingredients?: Pick<IngredientRow, "id" | "name" | "unit"> | null;
    })[];
};

export type AlertWithIngredient = StockAlertRow & {
    ingredients?: Pick<IngredientRow, "id" | "name" | "unit" | "minimum_stock"> | null;
};
