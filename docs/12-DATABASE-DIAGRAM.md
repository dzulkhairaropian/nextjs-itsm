# Database Diagram (dbdiagram.io / DBML)

Diagram ini merefleksikan **schema yang benar-benar diimplementasikan** di `src/modules/*/schema.ts` (Drizzle ORM, PostgreSQL) — 46 tabel.

## Cara pakai (penting)

1. Buka <https://dbdiagram.io/d>
2. Salin **HANYA isi blok `dbml` di bawah** (mulai dari baris `//`, sampai `}` terakhir). Jangan ikutkan judul, penjelasan, atau fence ``` di atas/bawahnya.
   - Lebih mudah lagi: buka file `docs/12-database-diagram.dbml` lalu salin seluruh isinya.
3. Layout otomatis muncul; **Save** / **Export** (PNG / SVG / PDF).

> Error "Expect an identifier" di baris 1 hampir selalu karena yang ditempel adalah file Markdown ini (dimulai dari `#`), bukan kode DBML-nya.

> Catatan: referensi polimorfik (`assigned_type`/`assigned_id`, `item_type`, `resource_type`, `target_type`/`target_id`, `manager_user_id`) sengaja **bukan** foreign key dan diberi `note`.

```dbml
// ============================================================
// ITSM & ITAM Platform - PostgreSQL schema (Drizzle ORM)
// Paste this ENTIRE file into https://dbdiagram.io/d
// ============================================================

// ---------- Organization & IAM -----------------------------
Table entities [group: 'Organization & IAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  parent_id uuid [ref: > entities.id, note: 'self-reference: Group -> Company -> Branch']
  entity_kind varchar(20) [not null, default: 'company', note: 'group | company | branch']
  name varchar(180) [not null]
  code varchar(20) [not null, unique]
  path ltree [not null]
  level integer [not null, default: 0]
  tax_id varchar(100)
  email varchar(255)
  phone varchar(50)
  address text
  logo_url text
  settings jsonb [not null, default: `'{}'::jsonb`]
  is_active boolean [not null, default: true]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}

Table locations [group: 'Organization & IAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  parent_id uuid [ref: > locations.id]
  code varchar(20)
  name varchar(180) [not null]
  path ltree [not null]
  address text
  city varchar(100)
  country varchar(100)
  postal_code varchar(30)
  is_recursive boolean [not null, default: false]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}

Table departments [group: 'Organization & IAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  location_id uuid [ref: > locations.id]
  code varchar(20) [not null]
  name varchar(150) [not null]
  manager_user_id uuid [note: 'polymorphic -> users.id (no FK)']
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (entity_id, code) [unique]
  }
}

Table positions [group: 'Organization & IAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [ref: > entities.id]
  is_recursive boolean [not null, default: true]
  name varchar(120) [not null]
}

Table users [group: 'Organization & IAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  department_id uuid [ref: > departments.id]
  position_id uuid [ref: > positions.id]
  location_id uuid [ref: > locations.id]
  manager_id uuid [ref: > users.id]
  username varchar(120) [not null, unique]
  email varchar(255) [not null, unique]
  password_hash text
  first_name varchar(120) [not null]
  last_name varchar(120)
  employee_number varchar(80)
  job_title varchar(120)
  phone varchar(50)
  avatar_url text
  auth_provider varchar(40) [not null, default: 'local']
  external_id varchar(255)
  is_active boolean [not null, default: true]
  can_login boolean [not null, default: true]
  last_login_at timestamptz
  deleted_at timestamptz
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}

Table groups [group: 'Organization & IAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  name varchar(150) [not null]
  is_recursive boolean [not null, default: false]
  is_requester boolean [not null, default: true]
  is_assignable boolean [not null, default: true]
  is_approver boolean [not null, default: false]
  created_at timestamptz [not null, default: `now()`]
}

Table group_users [group: 'Organization & IAM'] {
  group_id uuid [not null, ref: > groups.id]
  user_id uuid [not null, ref: > users.id]
  is_manager boolean [not null, default: false]

  indexes {
    (group_id, user_id) [pk]
  }
}

Table roles [group: 'Organization & IAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  slug varchar(80) [not null, unique]
  name varchar(120) [not null]
  description text
  permissions jsonb [not null, default: `'[]'::jsonb`, note: 'string[] (CASL actions)']
  is_system boolean [not null, default: false]
  created_at timestamptz [not null, default: `now()`]
}

Table user_role_assignments [group: 'Organization & IAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [not null, ref: > users.id]
  role_id uuid [not null, ref: > roles.id]
  entity_id uuid [not null, ref: > entities.id]
  is_recursive boolean [not null, default: true]

  indexes {
    (user_id, role_id, entity_id) [unique]
  }
}

Table api_tokens [group: 'Organization & IAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  user_id uuid [ref: > users.id]
  name varchar(120) [not null]
  token_hash char(64) [not null, unique]
  scopes jsonb [not null, default: `'[]'::jsonb`]
  expires_at timestamptz
  revoked_at timestamptz
  last_used_at timestamptz
  created_at timestamptz [not null, default: `now()`]
}

// ---------- Better Auth -----------------------------
Table auth_user [group: 'Better Auth'] {
  id text [pk]
  name text [not null]
  email text [not null, unique]
  email_verified boolean [not null, default: false]
  image text
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}

Table auth_session [group: 'Better Auth'] {
  id text [pk]
  expires_at timestamptz [not null]
  token text [not null, unique]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
  ip_address text
  user_agent text
  user_id text [not null, ref: > auth_user.id]
}

Table auth_account [group: 'Better Auth'] {
  id text [pk]
  account_id text [not null]
  provider_id text [not null]
  user_id text [not null, ref: > auth_user.id]
  access_token text
  refresh_token text
  id_token text
  access_token_expires_at timestamptz
  refresh_token_expires_at timestamptz
  scope text
  password text
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}

Table auth_verification [group: 'Better Auth'] {
  id text [pk]
  identifier text [not null]
  value text [not null]
  expires_at timestamptz [not null]
  created_at timestamptz
  updated_at timestamptz
}

// ---------- Master Data -----------------------------
Table manufacturers [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  name varchar(150) [not null, unique]
  support_url text
  support_phone varchar(50)
  support_email varchar(255)
  created_at timestamptz [not null, default: `now()`]
}

Table suppliers [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  is_recursive boolean [not null, default: true]
  name varchar(180) [not null]
  contact_name varchar(150)
  email varchar(255)
  phone varchar(50)
  address text
  website text
  notes text
  created_at timestamptz [not null, default: `now()`]
}

Table categories [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  is_recursive boolean [not null, default: true]
  code varchar(20) [not null, default: 'GEN']
  name varchar(150) [not null]
  category_type varchar(40) [not null]
  eula_text text
  require_acceptance boolean [not null, default: false]
  checkin_email boolean [not null, default: false]
  created_at timestamptz [not null, default: `now()`]
}

Table master_categories [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  code varchar(40) [not null, unique]
  name varchar(120) [not null]
}

Table status_labels [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [ref: > entities.id]
  master_category_id uuid [ref: > master_categories.id]
  is_recursive boolean [not null, default: true]
  code varchar(30) [not null]
  name varchar(100) [not null]
  icon varchar(60) [not null, default: 'circle-dot']
  color_tone varchar(20) [not null, default: 'stone']
  is_initial boolean [not null, default: false]
  is_deployable boolean [not null, default: false]
  is_deployed boolean [not null, default: false]
  is_in_repair boolean [not null, default: false]
  is_broken boolean [not null, default: false]
  is_paused boolean [not null, default: false]
  is_closed boolean [not null, default: false]
  is_terminal boolean [not null, default: false]
  show_in_nav boolean [not null, default: true]
  notes text
}

Table priorities [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [ref: > entities.id]
  is_recursive boolean [not null, default: true]
  code varchar(30) [not null]
  name varchar(100) [not null]
  icon varchar(60) [not null, default: 'minus']
  color_tone varchar(20) [not null, default: 'stone']
  sort_order integer [not null, default: 0]
  default_tto_minutes integer [not null, default: 60]
  default_ttr_minutes integer [not null, default: 480]
  is_active boolean [not null, default: true]
}

Table numbering_rules [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  is_recursive boolean [not null, default: true]
  target_field varchar(40) [not null]
  pattern varchar(180) [not null]
  reset_scope varchar(20) [not null, default: 'per_day']
  is_active boolean [not null, default: true]
}

Table numbering_sequences [group: 'Master Data'] {
  rule_id uuid [not null, ref: > numbering_rules.id]
  scope_key varchar(180) [not null]
  last_seq integer [not null, default: 0]
  updated_at timestamptz [not null, default: `now()`]

  indexes {
    (rule_id, scope_key) [pk]
  }
}

Table depreciation_rules [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  name varchar(120) [not null]
  months integer [not null]
  minimum_value numeric(15,2) [not null, default: 0]
  method varchar(30) [not null, default: 'straight_line']
}

Table custom_fieldsets [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  name varchar(150) [not null, unique]
  description text
}

Table custom_fields [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  fieldset_id uuid [not null, ref: > custom_fieldsets.id]
  field_key varchar(80) [not null]
  label varchar(120) [not null]
  field_type varchar(40) [not null]
  options jsonb [not null, default: `'[]'::jsonb`]
  validation_rule text
  is_required boolean [not null, default: false]
  is_encrypted boolean [not null, default: false]
  display_order integer [not null, default: 0]

  indexes {
    (fieldset_id, field_key) [unique]
  }
}

Table asset_definitions [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  system_name varchar(80) [not null, unique]
  code varchar(20) [not null, unique]
  label varchar(120) [not null]
  icon varchar(80)
  fieldset_id uuid [ref: > custom_fieldsets.id]
  capacities jsonb [not null, default: `'{"checkoutable":true,"auditable":true,"inventory_agent":false,"itsm_linkable":true}'::jsonb`]
  is_active boolean [not null, default: true]
}

Table asset_models [group: 'Master Data'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [ref: > entities.id]
  is_recursive boolean [not null, default: true]
  definition_id uuid [not null, ref: > asset_definitions.id]
  manufacturer_id uuid [ref: > manufacturers.id]
  category_id uuid [ref: > categories.id]
  fieldset_id uuid [ref: > custom_fieldsets.id]
  depreciation_id uuid [ref: > depreciation_rules.id]
  product_code varchar(20) [not null]
  name varchar(180) [not null]
  model_number varchar(120)
  eol_months integer
  requestable boolean [not null, default: false]
  image_url text
  notes text
  created_at timestamptz [not null, default: `now()`]
}

// ---------- ITAM -----------------------------
Table assets [group: 'ITAM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  definition_id uuid [not null, ref: > asset_definitions.id]
  model_id uuid [ref: > asset_models.id]
  status_id uuid [not null, ref: > status_labels.id]
  department_id uuid [ref: > departments.id]
  rtd_location_id uuid [ref: > locations.id]
  location_id uuid [ref: > locations.id]
  supplier_id uuid [ref: > suppliers.id]
  depreciation_id uuid [ref: > depreciation_rules.id]
  asset_tag varchar(100) [not null]
  device_name varchar(120)
  name varchar(200)
  serial varchar(200)
  system_uuid varchar(120)
  assigned_type varchar(20) [note: 'user | location | null (polymorphic)']
  assigned_id uuid [note: 'polymorphic -> users.id / locations.id (no FK)']
  accepted_at timestamptz
  requestable boolean [not null, default: false]
  is_dynamic boolean [not null, default: false]
  purchase_date date
  purchase_cost numeric(15,2)
  warranty_months integer
  eol_date date
  order_number varchar(100)
  last_checkin_at timestamptz
  last_audit_at timestamptz
  next_audit_date date
  last_inventory_at timestamptz
  custom_values jsonb [not null, default: `'{}'::jsonb`]
  notes text
  deleted_at timestamptz
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]

  indexes {
    (entity_id, asset_tag) [unique, note: 'partial WHERE deleted_at IS NULL']
    (entity_id, device_name) [unique, note: 'partial WHERE device_name NOT NULL AND deleted_at IS NULL']
    (assigned_type, assigned_id)
  }
}

// ---------- Consumables & Components -----------------------------
Table consumables [group: 'Consumables & Components'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  category_id uuid [ref: > categories.id]
  manufacturer_id uuid [ref: > manufacturers.id]
  location_id uuid [ref: > locations.id]
  code varchar(40) [not null]
  item_no varchar(100)
  name varchar(180) [not null]
  unit varchar(30) [not null, default: 'pcs']
  qty_available integer [not null, default: 0]
  min_amt integer [not null, default: 0]
  purchase_cost numeric(15,2)
  requestable boolean [not null, default: false]
  notes text
  deleted_at timestamptz
  created_at timestamptz [not null, default: `now()`]
}

Table components [group: 'Consumables & Components'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  category_id uuid [ref: > categories.id]
  manufacturer_id uuid [ref: > manufacturers.id]
  location_id uuid [ref: > locations.id]
  part_code varchar(40) [not null]
  name varchar(180) [not null]
  serial varchar(150)
  qty_total integer [not null, default: 0]
  min_amt integer [not null, default: 0]
  purchase_cost numeric(15,2)
  purchase_date date
  notes text
  deleted_at timestamptz
  created_at timestamptz [not null, default: `now()`]
}

Table component_installations [group: 'Consumables & Components'] {
  id uuid [pk, default: `gen_random_uuid()`]
  component_id uuid [not null, ref: > components.id]
  asset_id uuid [not null, ref: > assets.id]
  quantity integer [not null, default: 1]
  installed_by varchar(120) [not null]
  installed_at date [not null]
  detached_at date
  notes text
  created_at timestamptz [not null, default: `now()`]
}

// ---------- Licenses -----------------------------
Table licenses [group: 'Licenses'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  category_id uuid [ref: > categories.id]
  manufacturer_id uuid [ref: > manufacturers.id]
  supplier_id uuid [ref: > suppliers.id]
  license_code varchar(40) [not null]
  name varchar(200) [not null]
  product_key_enc text
  total_seats integer [not null, default: 1]
  licensed_to_name varchar(180)
  licensed_to_email varchar(255)
  purchase_date date
  purchase_cost numeric(15,2)
  expiration_date date
  termination_date date
  maintained boolean [not null, default: false]
  reassignable boolean [not null, default: true]
  notes text
  deleted_at timestamptz
  created_at timestamptz [not null, default: `now()`]
}

Table license_seats [group: 'Licenses'] {
  id uuid [pk, default: `gen_random_uuid()`]
  license_id uuid [not null, ref: > licenses.id]
  seat_number integer [not null]
  assigned_user_id uuid [ref: > users.id]
  assigned_asset_id uuid [ref: > assets.id]
  notes text
  previous_assignee_name varchar(180)
  previous_assigned_at timestamptz
  assigned_at timestamptz
}

// ---------- ITSM -----------------------------
Table calendars [group: 'ITSM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  name varchar(120) [not null]
  timezone varchar(80) [not null, default: 'Asia/Jakarta']
  working_hours jsonb [not null]
  holidays jsonb [not null, default: `'[]'::jsonb`]
}

Table sla_policies [group: 'ITSM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  calendar_id uuid [ref: > calendars.id]
  name varchar(150) [not null]
  tto_minutes integer [not null]
  ttr_minutes integer [not null]
  escalation_rules jsonb [not null, default: `'[]'::jsonb`]
  is_active boolean [not null, default: true]
}

Table tickets [group: 'ITSM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  ticket_code varchar(80) [not null, unique]
  ticket_type varchar(20) [not null, default: 'INC']
  subject varchar(220) [not null]
  description text [not null]
  category_name varchar(120) [not null]
  status_code varchar(30) [not null, default: 'NEW']
  priority_code varchar(30) [not null, default: 'P3_MED']
  requester_id uuid [ref: > users.id]
  requester_name varchar(150) [not null]
  assignee_id uuid [ref: > users.id]
  assignee_name varchar(150)
  asset_id uuid [ref: > assets.id]
  handover_id uuid [ref: > handover_documents.id]
  sla_policy_id uuid [ref: > sla_policies.id]
  paused_minutes integer [not null, default: 0]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}

Table ticket_activities [group: 'ITSM'] {
  id uuid [pk, default: `gen_random_uuid()`]
  ticket_id uuid [not null, ref: > tickets.id]
  actor_name varchar(150) [not null]
  activity_type varchar(40) [not null, default: 'comment']
  is_private boolean [not null, default: false]
  body text [not null]
  created_at timestamptz [not null, default: `now()`]
}

// ---------- Handover & Custody -----------------------------
Table handover_documents [group: 'handover & Custody'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  handover_number varchar(80) [not null, unique]
  handover_type_code varchar(20) [not null]
  status_code varchar(30) [not null, default: 'PENDING_SIG']
  issued_by_id uuid [ref: > users.id]
  received_by_id uuid [ref: > users.id]
  received_by_name varchar(180) [not null]
  department_id uuid [ref: > departments.id]
  verification_token varchar(80) [not null, unique]
  signature_payload jsonb
  expected_return_date date
  signed_at timestamptz
  rejected_reason text
  notes text
  created_at timestamptz [not null, default: `now()`]
}

Table handover_items [group: 'handover & Custody'] {
  id uuid [pk, default: `gen_random_uuid()`]
  handover_id uuid [not null, ref: > handover_documents.id]
  item_type varchar(30) [not null, note: 'asset | consumable | license | component']
  asset_id uuid [ref: > assets.id]
  consumable_id uuid [ref: > consumables.id]
  item_code varchar(100) [not null]
  item_name varchar(200) [not null]
  quantity integer [not null, default: 1]
  unit varchar(30) [not null, default: 'unit']
  condition_note varchar(150) [default: 'Baik / Normal']
}

Table custody_transactions [group: 'handover & Custody'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  resource_type varchar(30) [not null, note: 'asset | consumable | component | license_seat']
  asset_id uuid [ref: > assets.id]
  consumable_id uuid [ref: > consumables.id]
  handover_id uuid [ref: > handover_documents.id]
  event_type varchar(40) [not null]
  qty_delta integer [not null, default: 0]
  actor_name varchar(150) [not null]
  target_name varchar(150) [not null]
  notes text
  occurred_at timestamptz [not null, default: `now()`]
}

// ---------- Requests & Kits -----------------------------
Table asset_requests [group: 'Requests & Kits'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  request_number varchar(60) [not null, unique]
  request_type varchar(30) [not null, default: 'asset']
  requester_id uuid [ref: > users.id]
  requester_name varchar(150) [not null]
  requester_email varchar(255) [not null]
  product_model_id uuid [ref: > asset_models.id]
  consumable_id uuid [ref: > consumables.id]
  item_name varchar(200) [not null]
  quantity integer [not null, default: 1]
  reason text [not null]
  status_code varchar(30) [not null, default: 'PENDING']
  reviewed_by_name varchar(150)
  reviewed_at timestamptz
  review_notes text
  linked_handover_id uuid [ref: > handover_documents.id]
  created_at timestamptz [not null, default: `now()`]
}

Table asset_kits [group: 'Requests & Kits'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  is_recursive boolean [not null, default: true]
  code varchar(40) [not null, unique]
  name varchar(180) [not null]
  description text
  items jsonb [not null, default: `'[]'::jsonb`, note: 'KitItemTemplate[]']
  is_active boolean [not null, default: true]
  created_at timestamptz [not null, default: `now()`]
}

// ---------- Knowledge Base -----------------------------
Table kb_articles [group: 'Knowledge Base'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  code varchar(40) [not null, unique]
  title varchar(220) [not null]
  category varchar(100) [not null]
  audience varchar(30) [not null, default: 'public_portal']
  summary text [not null]
  steps jsonb [not null, default: `'[]'::jsonb`]
  tags jsonb [not null, default: `'[]'::jsonb`]
  helpful_count integer [not null, default: 0]
  views integer [not null, default: 0]
  author_name varchar(150) [not null]
  is_pinned boolean [not null, default: false]
  is_published boolean [not null, default: true]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}

// ---------- Audit -----------------------------
Table audit_events [group: 'Audit'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [ref: > entities.id]
  actor_user_id uuid [ref: > users.id]
  source varchar(30) [not null, default: 'web']
  user_agent text
  ip_address inet
  action_type varchar(60) [not null]
  item_type varchar(60) [not null, note: 'polymorphic target entity name']
  item_id uuid [not null, note: 'polymorphic target id (no FK)']
  target_type varchar(60) [note: 'optional secondary target type']
  target_id uuid
  diff_meta jsonb [not null, default: `'{}'::jsonb`]
  occurred_at timestamptz [not null, default: `now()`]
}

// ---------- Stock Counts -----------------------------
Table stock_counts [group: 'Stock Counts'] {
  id uuid [pk, default: `gen_random_uuid()`]
  entity_id uuid [not null, ref: > entities.id]
  count_number varchar(60) [not null, unique]
  title varchar(200) [not null]
  location_name varchar(180) [not null]
  scope_type varchar(30) [not null, default: 'mixed']
  status_code varchar(30) [not null, default: 'IN_PROGRESS']
  auditor_name varchar(150) [not null]
  notes text
  started_at timestamptz [not null, default: `now()`]
  completed_at timestamptz
}

Table stock_count_items [group: 'Stock Counts'] {
  id uuid [pk, default: `gen_random_uuid()`]
  stock_count_id uuid [not null, ref: > stock_counts.id]
  item_type varchar(30) [not null, note: 'asset | consumable | component']
  code varchar(100) [not null]
  secondary_code varchar(100)
  name varchar(200) [not null]
  location_name varchar(180) [not null]
  expected_qty integer [not null, default: 0]
  counted_qty integer [not null, default: 0]
  verified_by varchar(150)
  scanned_at timestamptz
  notes text
}
```

## Ringkasan 46 tabel

| Grup | Tabel |
| --- | --- |
| Organization & IAM (10) | `entities`, `locations`, `departments`, `positions`, `users`, `groups`, `group_users`, `roles`, `user_role_assignments`, `api_tokens` |
| Better Auth (4) | `auth_user`, `auth_session`, `auth_account`, `auth_verification` |
| Master Data (13) | `manufacturers`, `suppliers`, `categories`, `master_categories`, `status_labels`, `priorities`, `numbering_rules`, `numbering_sequences`, `depreciation_rules`, `custom_fieldsets`, `custom_fields`, `asset_definitions`, `asset_models` |
| ITAM (1) | `assets` |
| Consumables & Components (3) | `consumables`, `components`, `component_installations` |
| Licenses (2) | `licenses`, `license_seats` |
| ITSM (4) | `calendars`, `sla_policies`, `tickets`, `ticket_activities` |
| Handover & Custody (3) | `handover_documents`, `handover_items`, `custody_transactions` |
| Requests & Kits (2) | `asset_requests`, `asset_kits` |
| Knowledge Base (1) | `kb_articles` |
| Audit (1) | `audit_events` |
| Stock Counts (2) | `stock_counts`, `stock_count_items` |
