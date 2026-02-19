-- Migration 001: Core Schema
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE tenant_plan AS ENUM ('free', 'starter', 'pro', 'enterprise');
CREATE TYPE member_role AS ENUM ('owner', 'manager', 'staff', 'viewer');
CREATE TYPE movement_type AS ENUM ('in', 'out', 'adjustment', 'waste', 'return');
CREATE TYPE po_status AS ENUM ('draft', 'sent', 'confirmed', 'delivered', 'cancelled');
CREATE TYPE alert_type_enum AS ENUM ('low_stock', 'out_of_stock', 'expiry_soon');
CREATE TYPE alert_status_enum AS ENUM ('pending', 'sent', 'failed', 'acknowledged');

-- TENANTS
CREATE TABLE tenants (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name            varchar(150) NOT NULL,
  slug            varchar(80) UNIQUE NOT NULL,
  owner_user_id   uuid REFERENCES auth.users(id),
  plan            tenant_plan DEFAULT 'free',
  business_type   varchar(50),
  phone_wa        varchar(20),
  settings        jsonb DEFAULT '{"timezone":"Asia/Jakarta","currency":"IDR","lang":"id","auto_order":false}',
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

-- TENANT MEMBERS (staff management)
CREATE TABLE tenant_members (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role        member_role NOT NULL DEFAULT 'staff',
  permissions jsonb DEFAULT '{}',
  joined_at   timestamptz DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);

-- SUPPLIERS
CREATE TABLE suppliers (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name              varchar(150) NOT NULL,
  contact_name      varchar(100),
  phone_wa          varchar(20),
  email             varchar(120),
  address           text,
  city              varchar(60),
  lead_time_days    integer DEFAULT 1,
  payment_terms     varchar(50) DEFAULT 'cod',
  rating            numeric(2,1) DEFAULT 5.0,
  has_portal_access boolean DEFAULT false,
  portal_user_id    uuid REFERENCES auth.users(id),
  is_active         boolean DEFAULT true,
  created_at        timestamptz DEFAULT now()
);
CREATE INDEX idx_suppliers_tenant ON suppliers(tenant_id);

-- INGREDIENTS (raw materials)
CREATE TABLE ingredients (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id               uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name                    varchar(120) NOT NULL,
  sku                     varchar(50),
  unit                    varchar(20) NOT NULL,
  current_stock           numeric(12,3) NOT NULL DEFAULT 0,
  minimum_stock           numeric(12,3) NOT NULL DEFAULT 0,
  reorder_quantity        numeric(12,3),
  cost_per_unit           numeric(14,2) DEFAULT 0,
  preferred_supplier_id   uuid REFERENCES suppliers(id),
  category                varchar(60),
  image_url               text,
  auto_order_enabled      boolean DEFAULT false,
  is_active               boolean DEFAULT true,
  created_at              timestamptz DEFAULT now(),
  updated_at              timestamptz DEFAULT now()
);
CREATE INDEX idx_ingredients_tenant ON ingredients(tenant_id);
CREATE INDEX idx_ingredients_low_stock ON ingredients(tenant_id, current_stock, minimum_stock);

-- STOCK MOVEMENTS (immutable ledger — never update or delete)
CREATE TABLE stock_movements (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id),
  ingredient_id   uuid NOT NULL REFERENCES ingredients(id),
  movement_type   movement_type NOT NULL,
  quantity        numeric(12,3) NOT NULL CHECK (quantity > 0),
  stock_before    numeric(12,3),
  stock_after     numeric(12,3),
  reference_type  varchar(30),
  reference_id    uuid,
  unit_cost       numeric(14,2),
  notes           text,
  created_by      uuid REFERENCES auth.users(id),
  created_at      timestamptz DEFAULT now()
);
CREATE INDEX idx_movements_ingredient ON stock_movements(ingredient_id, created_at DESC);
CREATE INDEX idx_movements_tenant_date ON stock_movements(tenant_id, created_at DESC);

-- PURCHASE ORDERS
CREATE TABLE purchase_orders (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         uuid NOT NULL REFERENCES tenants(id),
  po_number         varchar(30) UNIQUE NOT NULL,
  supplier_id       uuid NOT NULL REFERENCES suppliers(id),
  status            po_status DEFAULT 'draft',
  trigger_type      varchar(20) DEFAULT 'manual',
  total_amount      numeric(16,2) DEFAULT 0,
  expected_delivery date,
  notes             text,
  confirmed_at      timestamptz,
  delivered_at      timestamptz,
  created_by        uuid REFERENCES auth.users(id),
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);
CREATE INDEX idx_po_tenant ON purchase_orders(tenant_id, created_at DESC);
CREATE INDEX idx_po_supplier ON purchase_orders(supplier_id);

-- PURCHASE ORDER ITEMS
CREATE TABLE purchase_order_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id           uuid NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  ingredient_id   uuid NOT NULL REFERENCES ingredients(id),
  quantity        numeric(12,3) NOT NULL,
  unit_price      numeric(14,2) DEFAULT 0,
  total_price     numeric(16,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  received_qty    numeric(12,3) DEFAULT 0,
  notes           text
);

-- STOCK ALERTS
CREATE TABLE stock_alerts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id),
  ingredient_id   uuid NOT NULL REFERENCES ingredients(id),
  alert_type      alert_type_enum NOT NULL,
  stock_at_alert  numeric(12,3),
  channel         varchar(20) DEFAULT 'whatsapp',
  status          alert_status_enum DEFAULT 'pending',
  auto_po_id      uuid REFERENCES purchase_orders(id),
  error_message   text,
  sent_at         timestamptz,
  created_at      timestamptz DEFAULT now()
);
CREATE INDEX idx_alerts_tenant ON stock_alerts(tenant_id, created_at DESC);
CREATE INDEX idx_alerts_pending ON stock_alerts(status) WHERE status = 'pending';

-- PO CONFIRMATION TOKENS (for supplier magic link)
CREATE TABLE po_confirmation_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id       uuid NOT NULL REFERENCES purchase_orders(id),
  token       varchar(64) UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  action      varchar(20) NOT NULL,
  used_at     timestamptz,
  expires_at  timestamptz DEFAULT now() + interval '7 days',
  created_at  timestamptz DEFAULT now()
);
