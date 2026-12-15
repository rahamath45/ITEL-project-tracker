-- Seed Data matching the HASHTIC Engineering Workspace

INSERT INTO workspaces (name, icon_letter)
SELECT 'Main workspace', 'H'
WHERE NOT EXISTS (SELECT 1 FROM workspaces);

INSERT INTO people (name, email, role, account_role, can_sign_in, avatar_color, initials)
SELECT 'nisha', 'pk070821@gmail.com', 'Workspace Owner', 'admin', TRUE, '#40389c', 'N'
WHERE NOT EXISTS (SELECT 1 FROM people WHERE email = 'pk070821@gmail.com');

-- Ensure existing owner/primary registered account becomes admin on upgrade if no password-enabled admin exists yet
UPDATE people
SET account_role = 'admin'
WHERE NOT EXISTS (
    SELECT 1 FROM people WHERE account_role = 'admin' AND password_hash IS NOT NULL
)
AND (
    role ILIKE '%owner%'
    OR id = (SELECT id FROM people WHERE password_hash IS NOT NULL ORDER BY id ASC LIMIT 1)
);

DO $$
DECLARE
    ws_id INTEGER;
    owner_id INTEGER;
    track_proj_id INTEGER;
    hashtic_proj_id INTEGER;
    grp_battery_id INTEGER;
    grp_todo_id INTEGER;
    task1_id INTEGER;
BEGIN
    SELECT id INTO ws_id FROM workspaces ORDER BY id LIMIT 1;
    SELECT id INTO owner_id FROM people ORDER BY id LIMIT 1;

    IF NOT EXISTS (SELECT 1 FROM projects) THEN
        INSERT INTO projects (workspace_id, name, description, accent_color, position)
        VALUES (ws_id, 'Track team tasks', 'Cross-functional team execution tracker', '#0ea5e9', 0)
        RETURNING id INTO track_proj_id;

        INSERT INTO projects (workspace_id, name, description, accent_color, position)
        VALUES (ws_id, 'HASHTIC', 'EV & Hardware Systems Engineering Board', '#2563eb', 1)
        RETURNING id INTO hashtic_proj_id;

        INSERT INTO board_columns (project_id, title, type, width, position) VALUES
            (track_proj_id, 'Owner', 'person', 110, 0),
            (track_proj_id, 'Status', 'status', 140, 1),
            (track_proj_id, 'Date', 'date', 140, 2);

        INSERT INTO groups (project_id, title, color, position)
        VALUES (track_proj_id, 'To Do', '#3b82f6', 0)
        RETURNING id INTO grp_todo_id;

        INSERT INTO groups (project_id, title, color, position)
        VALUES (track_proj_id, 'Completed', '#00c875', 1);

        INSERT INTO items (group_id, project_id, title, status, position)
        VALUES (grp_todo_id, track_proj_id, 'Set up project milestones', 'Working on it', 0);

        -- Columns for HASHTIC
        INSERT INTO board_columns (project_id, title, type, width, position) VALUES
            (hashtic_proj_id, 'Owner', 'person', 110, 0),
            (hashtic_proj_id, 'Status', 'status', 140, 1),
            (hashtic_proj_id, 'Date', 'date', 140, 2);

        -- Groups: BATTERY, SOFTWARE, ELECTRONICS, MOTOR, TRACKS
        INSERT INTO groups (project_id, title, color, position)
        VALUES (hashtic_proj_id, 'BATTERY', '#579bfc', 0)
        RETURNING id INTO grp_battery_id;

        INSERT INTO groups (project_id, title, color, position)
        VALUES (hashtic_proj_id, 'SOFTWARE', '#a25ddc', 1);

        INSERT INTO groups (project_id, title, color, position)
        VALUES (hashtic_proj_id, 'ELECTRONICS', '#e2445c', 2);

        INSERT INTO groups (project_id, title, color, position)
        VALUES (hashtic_proj_id, 'MOTOR', '#7f5347', 3);

        INSERT INTO groups (project_id, title, color, position)
        VALUES (hashtic_proj_id, 'TRACKS', '#fdab3d', 4);

        -- Seed task 1 in BATTERY
        INSERT INTO items (group_id, project_id, title, status, position, is_expanded)
        VALUES (grp_battery_id, hashtic_proj_id, 'task 1', '', 0, TRUE)
        RETURNING id INTO task1_id;

        INSERT INTO item_activity (item_id, actor_id, action, details)
        VALUES (task1_id, owner_id, 'Created item', 'Added "task 1" to BATTERY');
    END IF;

    -- Backfill permanent activity_logs for existing items if empty
    IF NOT EXISTS (SELECT 1 FROM activity_logs) THEN
        INSERT INTO activity_logs (
            workspace_id, project_id, project_name, group_id, group_name,
            item_id, item_title, actor_id, actor_name, actor_initials, actor_color,
            entity_type, action, field_name, new_value, details, created_at
        )
        SELECT
            p.workspace_id, p.id, p.name, g.id, g.title,
            i.id, i.title,
            COALESCE(ia.actor_id, owner_id),
            COALESCE(pe.name, 'nisha'),
            COALESCE(pe.initials, 'N'),
            COALESCE(pe.avatar_color, '#40389c'),
            'item',
            COALESCE(ia.action, 'Created'),
            'Group',
            g.title,
            COALESCE(ia.details, 'Group: ' || g.title),
            COALESCE(ia.created_at, i.created_at)
        FROM items i
        JOIN projects p ON p.id = i.project_id
        JOIN groups g ON g.id = i.group_id
        LEFT JOIN item_activity ia ON ia.item_id = i.id
        LEFT JOIN people pe ON pe.id = ia.actor_id;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM automation_rules) THEN
        INSERT INTO automation_rules (project_id, trigger_text, action_text, enabled, created_by)
        SELECT id, 'When Status changes to Done', 'Log completion in Activity Log & notify assignees', TRUE, owner_id
        FROM projects WHERE name = 'HASHTIC' LIMIT 1;

        INSERT INTO automation_rules (project_id, trigger_text, action_text, enabled, created_by)
        SELECT id, 'When a Subitem is created', 'Automatically expand parent Item row', TRUE, owner_id
        FROM projects WHERE name = 'HASHTIC' LIMIT 1;

        INSERT INTO automation_rules (project_id, trigger_text, action_text, enabled, created_by)
        SELECT id, 'When Status changes to Stuck', 'Highlight blocker in Board Pulse KPIs', TRUE, owner_id
        FROM projects WHERE name = 'HASHTIC' LIMIT 1;
    END IF;
END $$;

UPDATE board_columns SET title = 'Owner' WHERE type = 'person' AND title = 'Person';
