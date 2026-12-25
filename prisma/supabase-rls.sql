-- Black Arena — Supabase Row Level Security (RLS) Hardening Script
-- Run this in Supabase Dashboard -> SQL Editor to lock down public PostgREST access.
-- Note: Server-side Prisma connections (DATABASE_URL / DIRECT_URL using the postgres role)
-- bypass RLS, so Next.js API routes and server components continue working normally.

ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductVariant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OrderItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaymentAuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StoreSetting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DiscountCode" ENABLE ROW LEVEL SECURITY;

-- Revoke direct table privileges from Supabase public/anon/authenticated roles
REVOKE ALL ON TABLE "Order" FROM anon, authenticated;
REVOKE ALL ON TABLE "OrderItem" FROM anon, authenticated;
REVOKE ALL ON TABLE "Payment" FROM anon, authenticated;
REVOKE ALL ON TABLE "PaymentAuditLog" FROM anon, authenticated;
REVOKE ALL ON TABLE "StoreSetting" FROM anon, authenticated;
REVOKE ALL ON TABLE "DiscountCode" FROM anon, authenticated;
REVOKE ALL ON TABLE "Product" FROM anon, authenticated;
REVOKE ALL ON TABLE "ProductVariant" FROM anon, authenticated;

-- Explicitly deny all PostgREST access to sensitive customer/order/payment tables
DROP POLICY IF EXISTS "deny_all_order" ON "Order";
CREATE POLICY "deny_all_order" ON "Order" FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_order_item" ON "OrderItem";
CREATE POLICY "deny_all_order_item" ON "OrderItem" FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_payment" ON "Payment";
CREATE POLICY "deny_all_payment" ON "Payment" FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_payment_audit" ON "PaymentAuditLog";
CREATE POLICY "deny_all_payment_audit" ON "PaymentAuditLog" FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_store_setting" ON "StoreSetting";
CREATE POLICY "deny_all_store_setting" ON "StoreSetting" FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_discount_code" ON "DiscountCode";
CREATE POLICY "deny_all_discount_code" ON "DiscountCode" FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_product" ON "Product";
CREATE POLICY "deny_all_product" ON "Product" FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_product_variant" ON "ProductVariant";
CREATE POLICY "deny_all_product_variant" ON "ProductVariant" FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
