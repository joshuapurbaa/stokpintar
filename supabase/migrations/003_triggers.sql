-- Migration 003: Triggers and Functions

-- TRIGGER: Auto-update current_stock + create alert when movement inserted
CREATE OR REPLACE FUNCTION fn_process_stock_movement()
RETURNS TRIGGER AS $$
DECLARE
  v_current_stock  numeric;
  v_new_stock      numeric;
  v_minimum_stock  numeric;
  v_tenant_id      uuid;
  v_supplier_id    uuid;
  v_reorder_qty    numeric;
  v_auto_order     boolean;
BEGIN
  SELECT current_stock, minimum_stock, tenant_id,
         preferred_supplier_id, reorder_quantity, auto_order_enabled
  INTO v_current_stock, v_minimum_stock, v_tenant_id,
       v_supplier_id, v_reorder_qty, v_auto_order
  FROM ingredients WHERE id = NEW.ingredient_id;

  -- Calculate new stock
  IF NEW.movement_type IN ('in', 'return') THEN
    v_new_stock := v_current_stock + NEW.quantity;
  ELSIF NEW.movement_type IN ('out', 'waste') THEN
    v_new_stock := GREATEST(0, v_current_stock - NEW.quantity);
  ELSIF NEW.movement_type = 'adjustment' THEN
    v_new_stock := NEW.quantity;
  END IF;

  -- Snapshot before/after
  NEW.stock_before := v_current_stock;
  NEW.stock_after  := v_new_stock;

  -- Update ingredient stock
  UPDATE ingredients
  SET current_stock = v_new_stock, updated_at = now()
  WHERE id = NEW.ingredient_id;

  -- Alert threshold crossed (going DOWN only)
  IF v_new_stock <= v_minimum_stock AND v_current_stock > v_minimum_stock THEN
    INSERT INTO stock_alerts (tenant_id, ingredient_id, alert_type, stock_at_alert, channel, status)
    VALUES (
      v_tenant_id,
      NEW.ingredient_id,
      CASE WHEN v_new_stock = 0 THEN 'out_of_stock' ELSE 'low_stock' END,
      v_new_stock,
      'whatsapp',
      'pending'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_process_stock_movement
  BEFORE INSERT ON stock_movements
  FOR EACH ROW EXECUTE FUNCTION fn_process_stock_movement();

-- TRIGGER: Auto-generate PO number
CREATE SEQUENCE IF NOT EXISTS po_number_seq START 1;

CREATE OR REPLACE FUNCTION fn_generate_po_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.po_number := 'PO-' || to_char(now(), 'YYYYMMDD') || '-' ||
                   LPAD(nextval('po_number_seq')::text, 4, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_generate_po_number
  BEFORE INSERT ON purchase_orders
  FOR EACH ROW EXECUTE FUNCTION fn_generate_po_number();

-- TRIGGER: Update updated_at timestamp
CREATE OR REPLACE FUNCTION fn_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tenants_updated_at
  BEFORE UPDATE ON tenants
  FOR EACH ROW EXECUTE FUNCTION fn_updated_at();

CREATE TRIGGER trg_ingredients_updated_at
  BEFORE UPDATE ON ingredients
  FOR EACH ROW EXECUTE FUNCTION fn_updated_at();

CREATE TRIGGER trg_po_updated_at
  BEFORE UPDATE ON purchase_orders
  FOR EACH ROW EXECUTE FUNCTION fn_updated_at();

-- AUTH HOOK: Add tenant_id and role to JWT
-- Register this in Supabase Dashboard > Auth > Hooks > Custom Access Token Hook
CREATE OR REPLACE FUNCTION auth.custom_access_token_hook(event jsonb)
RETURNS jsonb AS $$
DECLARE
  claims jsonb;
  v_tenant_id uuid;
  v_role text;
BEGIN
  SELECT tm.tenant_id, tm.role::text INTO v_tenant_id, v_role
  FROM tenant_members tm
  WHERE tm.user_id = (event->>'user_id')::uuid
  LIMIT 1;

  claims := event->'claims';

  IF v_tenant_id IS NOT NULL THEN
    claims := jsonb_set(claims, '{tenant_id}', to_jsonb(v_tenant_id::text));
    claims := jsonb_set(claims, '{tenant_role}', to_jsonb(v_role));
  END IF;

  RETURN jsonb_set(event, '{claims}', claims);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Grant execute permission for the hook
GRANT EXECUTE ON FUNCTION auth.custom_access_token_hook TO supabase_auth_admin;
REVOKE EXECUTE ON FUNCTION auth.custom_access_token_hook FROM authenticated, anon, public;
