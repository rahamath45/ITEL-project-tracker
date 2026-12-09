-- PostgreSQL Schema for HASHTIC OS (Project & Task Management Platform)

CREATE TABLE IF NOT EXISTS workspaces (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    icon_letter VARCHAR(4) NOT NULL DEFAULT 'H',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS people (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(100) DEFAULT 'Member',
    account_role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (account_role IN ('admin', 'user')),
    can_sign_in BOOLEAN NOT NULL DEFAULT TRUE,
    created_by INTEGER REFERENCES people(id) ON DELETE SET NULL,
    avatar_color VARCHAR(20) NOT NULL DEFAULT '#4f46e5',
    initials VARCHAR(4) NOT NULL,
    password_hash TEXT,
    is_registered BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE people ADD COLUMN IF NOT EXISTS account_role VARCHAR(20) NOT NULL DEFAULT 'user';
ALTER TABLE people ADD COLUMN IF NOT EXISTS can_sign_in BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE people ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES people(id) ON DELETE SET NULL;
ALTER TABLE people ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE people ADD COLUMN IF NOT EXISTS is_registered BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE people ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;

CREATE TABLE IF NOT EXISTS projects (
    id SERIAL PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT DEFAULT '',
    accent_color VARCHAR(20) DEFAULT '#2563eb',
    is_favorite BOOLEAN DEFAULT FALSE,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS board_columns (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('person', 'status', 'date', 'text', 'numbers', 'priority')),
    width INTEGER NOT NULL DEFAULT 140,
    position INTEGER NOT NULL DEFAULT 0,
    is_hidden BOOLEAN DEFAULT FALSE,
    settings JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS groups (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    color VARCHAR(20) NOT NULL DEFAULT '#3b82f6',
    position INTEGER NOT NULL DEFAULT 0,
    is_collapsed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY,
    group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    status VARCHAR(100) NOT NULL DEFAULT '',
    due_date DATE,
    position INTEGER NOT NULL DEFAULT 0,
    is_expanded BOOLEAN DEFAULT FALSE,
    custom_values JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS item_assignees (
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
    PRIMARY KEY (item_id, person_id)
);

CREATE TABLE IF NOT EXISTS subitems (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    status VARCHAR(100) NOT NULL DEFAULT '',
    due_date DATE,
    position INTEGER NOT NULL DEFAULT 0,
    custom_values JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subitem_owners (
    subitem_id INTEGER NOT NULL REFERENCES subitems(id) ON DELETE CASCADE,
    person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
    PRIMARY KEY (subitem_id, person_id)
);

CREATE TABLE IF NOT EXISTS item_updates (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES item_updates(id) ON DELETE CASCADE,
    author_id INTEGER REFERENCES people(id) ON DELETE SET NULL,
    body TEXT NOT NULL,
    liked_by JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ensure columns exist if upgrading an existing database
ALTER TABLE projects ADD COLUMN IF NOT EXISTS accent_color VARCHAR(20) DEFAULT '#2563eb';
ALTER TABLE item_updates ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES item_updates(id) ON DELETE CASCADE;
ALTER TABLE item_updates ADD COLUMN IF NOT EXISTS liked_by JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS item_activity (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    actor_id INTEGER REFERENCES people(id) ON DELETE SET NULL,
    action VARCHAR(120) NOT NULL,
    details TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Permanent immutable audit & activity log (survives for years; never deleted)
CREATE TABLE IF NOT EXISTS activity_logs (
    id SERIAL PRIMARY KEY,
    workspace_id INTEGER,
    project_id INTEGER,
    project_name VARCHAR(255) DEFAULT '',
    group_id INTEGER,
    group_name VARCHAR(255) DEFAULT '',
    item_id INTEGER,
    item_title VARCHAR(500) DEFAULT '',
    subitem_id INTEGER,
    subitem_title VARCHAR(500) DEFAULT '',
    actor_id INTEGER,
    actor_name VARCHAR(255) DEFAULT 'System',
    actor_initials VARCHAR(4) DEFAULT 'S',
    actor_color VARCHAR(20) DEFAULT '#40389c',
    entity_type VARCHAR(50) NOT NULL,
    action VARCHAR(120) NOT NULL,
    field_name VARCHAR(100) DEFAULT '',
    old_value TEXT DEFAULT '',
    new_value TEXT DEFAULT '',
    details TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS item_files (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    uploader_id INTEGER REFERENCES people(id) ON DELETE SET NULL,
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_note TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS automation_rules (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    trigger_text VARCHAR(500) NOT NULL,
    action_text VARCHAR(500) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_by INTEGER REFERENCES people(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for fast board & long-term activity log queries
CREATE INDEX IF NOT EXISTS idx_projects_workspace ON projects(workspace_id);
CREATE INDEX IF NOT EXISTS idx_groups_project ON groups(project_id);
CREATE INDEX IF NOT EXISTS idx_items_group ON items(group_id);
CREATE INDEX IF NOT EXISTS idx_items_project ON items(project_id);
CREATE INDEX IF NOT EXISTS idx_subitems_item ON subitems(item_id);
CREATE INDEX IF NOT EXISTS idx_item_updates_item ON item_updates(item_id);
CREATE INDEX IF NOT EXISTS idx_item_activity_item ON item_activity(item_id);
CREATE INDEX IF NOT EXISTS idx_item_files_item ON item_files(item_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_project ON activity_logs(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_item ON activity_logs(item_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_actor ON activity_logs(actor_id, created_at DESC);

-- Database-level immutability for activity_logs ONLY:
-- Users can manage/delete items in the dashboard, while activity_logs can NEVER be modified or deleted.
CREATE OR REPLACE FUNCTION prevent_immutable_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Permanent retention policy: % on table % is not allowed.', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    tbl TEXT;
BEGIN
    -- Immutable activity_logs (no UPDATE or DELETE ever)
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_activity_logs_no_delete') THEN
        CREATE TRIGGER trg_activity_logs_no_delete
            BEFORE DELETE ON activity_logs
            FOR EACH ROW EXECUTE FUNCTION prevent_immutable_mutation();
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_activity_logs_no_update') THEN
        CREATE TRIGGER trg_activity_logs_no_update
            BEFORE UPDATE ON activity_logs
            FOR EACH ROW EXECUTE FUNCTION prevent_immutable_mutation();
    END IF;

    -- Allow dashboard deletions on workspace/board tables (deletions are logged into activity_logs)
    FOREACH tbl IN ARRAY ARRAY['workspaces', 'projects', 'groups', 'items', 'subitems', 'item_updates', 'item_files', 'item_activity', 'people']
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_' || tbl || '_no_delete', tbl);
    END LOOP;
END $$;
