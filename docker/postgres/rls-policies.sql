-- Idempotent PostgreSQL Row-Level Security (FORCE RLS), Audit Immutability,
-- and app_runtime privilege sync. Run after `drizzle-kit migrate` via `npm run db:rls`.

-- 1. Ensure runtime role keeps DML privileges on newly migrated tables
GRANT USAGE ON SCHEMA public TO app_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_runtime;

-- 2. Append-only immutability trigger on audit_events
CREATE OR REPLACE FUNCTION prevent_audit_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_events is append-only and cannot be modified or deleted';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_events_immutable ON audit_events;
CREATE TRIGGER trg_audit_events_immutable
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();

-- 2b. Helper function to evaluate entity_path hierarchy safely without nested-RLS deadlock on `entities`
CREATE OR REPLACE FUNCTION public.rls_entity_matches(
  target_entity_id uuid,
  allow_recursive boolean DEFAULT false
) RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.entities e
      WHERE e.id = target_entity_id
        AND (
          e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
          OR (
            allow_recursive
            AND NULLIF(current_setting('app.entity_path', true), '')::ltree <@ e.path
          )
        )
    );
$$;

REVOKE ALL ON FUNCTION public.rls_entity_matches(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rls_entity_matches(uuid, boolean) TO app_runtime;

-- 3. Entities isolation (self-path check, fail-closed on empty app.entity_path)
ALTER TABLE entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE entities FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_entities_isolation ON entities;
CREATE POLICY rls_entities_isolation ON entities
  USING (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
  )
  WITH CHECK (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
  );

-- 4. Direct entity_id-scoped tables (strict isolation: self + children only)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'departments',
    'api_tokens',
    'assets',
    'consumables',
    'components',
    'licenses',
    'handover_documents',
    'custody_transactions',
    'calendars',
    'sla_policies',
    'tickets',
    'kb_articles',
    'stock_counts',
    'asset_requests',
    'audit_events'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', 'rls_' || tbl || '_entity', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON %I
       USING (public.rls_entity_matches(%I.entity_id, false))
       WITH CHECK (public.rls_entity_matches(%I.entity_id, false))',
      'rls_' || tbl || '_entity',
      tbl,
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- 4b. Inheritable master tables (`is_recursive = true` readable by descendant PTs, writes scoped strictly)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'locations',
    'groups',
    'suppliers',
    'categories',
    'numbering_rules',
    'asset_kits'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', 'rls_' || tbl || '_entity', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON %I
       USING (public.rls_entity_matches(%I.entity_id, %I.is_recursive))
       WITH CHECK (public.rls_entity_matches(%I.entity_id, false))',
      'rls_' || tbl || '_entity',
      tbl,
      tbl,
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- 5. Child tables inheriting isolation from parent entity_id
ALTER TABLE handover_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE handover_items FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_handover_items_parent ON handover_items;
CREATE POLICY rls_handover_items_parent ON handover_items
  USING (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM handover_documents bd
      JOIN entities e ON e.id = bd.entity_id
      WHERE bd.id = handover_items.handover_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  )
  WITH CHECK (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM handover_documents bd
      JOIN entities e ON e.id = bd.entity_id
      WHERE bd.id = handover_items.handover_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  );

ALTER TABLE ticket_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_activities FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_ticket_activities_parent ON ticket_activities;
CREATE POLICY rls_ticket_activities_parent ON ticket_activities
  USING (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM tickets t
      JOIN entities e ON e.id = t.entity_id
      WHERE t.id = ticket_activities.ticket_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  )
  WITH CHECK (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM tickets t
      JOIN entities e ON e.id = t.entity_id
      WHERE t.id = ticket_activities.ticket_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  );

ALTER TABLE stock_count_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_count_items FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_stock_count_items_parent ON stock_count_items;
CREATE POLICY rls_stock_count_items_parent ON stock_count_items
  USING (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM stock_counts sc
      JOIN entities e ON e.id = sc.entity_id
      WHERE sc.id = stock_count_items.stock_count_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  )
  WITH CHECK (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM stock_counts sc
      JOIN entities e ON e.id = sc.entity_id
      WHERE sc.id = stock_count_items.stock_count_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  );

ALTER TABLE license_seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE license_seats FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_license_seats_parent ON license_seats;
CREATE POLICY rls_license_seats_parent ON license_seats
  USING (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM licenses l
      JOIN entities e ON e.id = l.entity_id
      WHERE l.id = license_seats.license_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  )
  WITH CHECK (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM licenses l
      JOIN entities e ON e.id = l.entity_id
      WHERE l.id = license_seats.license_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  );

ALTER TABLE component_installations ENABLE ROW LEVEL SECURITY;
ALTER TABLE component_installations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_component_installations_parent ON component_installations;
CREATE POLICY rls_component_installations_parent ON component_installations
  USING (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM components c
      JOIN entities e ON e.id = c.entity_id
      WHERE c.id = component_installations.component_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  )
  WITH CHECK (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM components c
      JOIN entities e ON e.id = c.entity_id
      WHERE c.id = component_installations.component_id
        AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
  );
