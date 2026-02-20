-- Migration 002: Row Level Security Policies

-- Enable RLS on all tables
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE po_confirmation_tokens ENABLE ROW LEVEL SECURITY;

-- Helper: get current tenant_id from JWT
CREATE OR REPLACE FUNCTION current_tenant_id()
RETURNS uuid AS $$
  SELECT COALESCE(
    (auth.jwt()->>'tenant_id'),
    (auth.jwt()->'user_metadata'->>'tenant_id')
  )::uuid;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Helper: get current member role
CREATE OR REPLACE FUNCTION current_member_role()
RETURNS text AS $$
  SELECT role::text FROM tenant_members
  WHERE tenant_id = current_tenant_id() AND user_id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- TENANTS policies
CREATE POLICY tenants_select ON tenants FOR SELECT
  USING (id = current_tenant_id());
CREATE POLICY tenants_update ON tenants FOR UPDATE
  USING (id = current_tenant_id() AND current_member_role() = 'owner');

-- TENANT MEMBERS policies
CREATE POLICY tenant_members_select ON tenant_members FOR SELECT
  USING (tenant_id = current_tenant_id());
CREATE POLICY tenant_members_insert ON tenant_members FOR INSERT
  WITH CHECK (tenant_id = current_tenant_id() AND current_member_role() = 'owner');
CREATE POLICY tenant_members_delete ON tenant_members FOR DELETE
  USING (tenant_id = current_tenant_id() AND current_member_role() = 'owner');

-- INGREDIENTS policies
CREATE POLICY ingredients_select ON ingredients FOR SELECT
  USING (tenant_id = current_tenant_id());
CREATE POLICY ingredients_insert ON ingredients FOR INSERT
  WITH CHECK (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager','staff'));
CREATE POLICY ingredients_update ON ingredients FOR UPDATE
  USING (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager'));
CREATE POLICY ingredients_delete ON ingredients FOR DELETE
  USING (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager'));

-- STOCK MOVEMENTS — append only, no update/delete
CREATE POLICY movements_select ON stock_movements FOR SELECT
  USING (tenant_id = current_tenant_id());
CREATE POLICY movements_insert ON stock_movements FOR INSERT
  WITH CHECK (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager','staff'));

-- SUPPLIERS
CREATE POLICY suppliers_select ON suppliers FOR SELECT
  USING (tenant_id = current_tenant_id());
CREATE POLICY suppliers_insert ON suppliers FOR INSERT
  WITH CHECK (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager'));
CREATE POLICY suppliers_update ON suppliers FOR UPDATE
  USING (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager'));
CREATE POLICY suppliers_delete ON suppliers FOR DELETE
  USING (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager'));

-- PURCHASE ORDERS
CREATE POLICY po_select ON purchase_orders FOR SELECT
  USING (tenant_id = current_tenant_id());
CREATE POLICY po_insert ON purchase_orders FOR INSERT
  WITH CHECK (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager'));
CREATE POLICY po_update ON purchase_orders FOR UPDATE
  USING (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager'));

-- PURCHASE ORDER ITEMS (access via PO join)
CREATE POLICY po_items_select ON purchase_order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM purchase_orders po
      WHERE po.id = purchase_order_items.po_id
        AND po.tenant_id = current_tenant_id()
    )
  );
CREATE POLICY po_items_insert ON purchase_order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM purchase_orders po
      WHERE po.id = purchase_order_items.po_id
        AND po.tenant_id = current_tenant_id()
        AND current_member_role() IN ('owner','manager')
    )
  );
CREATE POLICY po_items_update ON purchase_order_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM purchase_orders po
      WHERE po.id = purchase_order_items.po_id
        AND po.tenant_id = current_tenant_id()
        AND current_member_role() IN ('owner','manager')
    )
  );

-- ALERTS
CREATE POLICY alerts_select ON stock_alerts FOR SELECT
  USING (tenant_id = current_tenant_id());
CREATE POLICY alerts_update ON stock_alerts FOR UPDATE
  USING (tenant_id = current_tenant_id() AND current_member_role() IN ('owner','manager'));

-- PO CONFIRMATION TOKENS — public read for supplier portal via token
CREATE POLICY tokens_select ON po_confirmation_tokens FOR SELECT
  USING (true); -- validated by token value server-side
