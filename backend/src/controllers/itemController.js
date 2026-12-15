const db = require('../config/db');
const { recordActivity } = require('../utils/activityLogger');

async function getItemContext(clientOrDb, itemId) {
  const { rows } = await clientOrDb.query(
    `SELECT i.id, i.title AS item_title, i.status AS item_status,
            TO_CHAR(i.due_date, 'YYYY-MM-DD') AS item_due_date,
            i.custom_values AS item_custom_values,
            g.id AS group_id, g.title AS group_name,
            p.id AS project_id, p.name AS project_name, p.workspace_id
     FROM items i
     JOIN groups g ON g.id = i.group_id
     JOIN projects p ON p.id = i.project_id
     WHERE i.id = $1`,
    [itemId]
  );
  return rows[0] || null;
}

async function createItem(req, res, next) {
  try {
    const { groupId } = req.params;
    const { title, status = '', due_date = null, is_expanded = false } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Item title is required' });
    }

    const grpRes = await db.query(
      `SELECT g.project_id, g.title AS group_name, p.name AS project_name, p.workspace_id
       FROM groups g
       JOIN projects p ON p.id = g.project_id
       WHERE g.id = $1`,
      [groupId]
    );
    if (!grpRes.rows.length) {
      return res.status(404).json({ error: 'Group not found' });
    }
    const { project_id: projectId, group_name: groupName, project_name: projectName, workspace_id } =
      grpRes.rows[0];

    const posRes = await db.query(
      'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM items WHERE group_id = $1',
      [groupId]
    );

    const { rows } = await db.query(
      `INSERT INTO items (group_id, project_id, title, status, due_date, position, is_expanded)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, group_id, project_id, title, status,
                 TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
                 position, is_expanded, custom_values, created_at, updated_at`,
      [groupId, projectId, title.trim(), status, due_date || null, posRes.rows[0].next_pos, Boolean(is_expanded)]
    );

    await recordActivity(db, {
      workspace_id,
      project_id: projectId,
      project_name: projectName,
      group_id: Number(groupId),
      group_name: groupName,
      item_id: rows[0].id,
      item_title: rows[0].title,
      actor_id: req.user?.id,
      entity_type: 'item',
      action: 'Created',
      field_name: 'Group',
      new_value: groupName,
      details: `Group: ${groupName}`,
    });

    res.status(201).json({
      ...rows[0],
      assignees: [],
      subitems: [],
      updates_count: 0,
    });
  } catch (err) {
    next(err);
  }
}

async function updateItem(req, res, next) {
  try {
    const { id } = req.params;
    const { title, status, due_date, is_expanded, group_id, custom_values, position } = req.body;

    const prevCtx = await getItemContext(db, id);
    if (!prevCtx) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const fields = [];
    const values = [];
    let idx = 1;

    if (title !== undefined) {
      fields.push(`title = $${idx++}`);
      values.push(title.trim() || 'Untitled item');
    }
    if (status !== undefined) {
      fields.push(`status = $${idx++}`);
      values.push(status);
    }
    if (due_date !== undefined) {
      fields.push(`due_date = $${idx++}`);
      values.push(due_date || null);
    }
    if (is_expanded !== undefined) {
      fields.push(`is_expanded = $${idx++}`);
      values.push(Boolean(is_expanded));
    }
    if (group_id !== undefined) {
      fields.push(`group_id = $${idx++}`);
      values.push(Number(group_id));
    }
    if (custom_values !== undefined) {
      fields.push(`custom_values = $${idx++}`);
      values.push(JSON.stringify(custom_values));
    }
    if (position !== undefined) {
      fields.push(`position = $${idx++}`);
      values.push(Number(position));
    }

    if (!fields.length) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }

    fields.push('updated_at = NOW()');
    values.push(id);

    const { rows } = await db.query(
      `UPDATE items SET ${fields.join(', ')} WHERE id = $${idx}
       RETURNING id, group_id, project_id, title, status,
                 TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
                 position, is_expanded, custom_values, created_at, updated_at`,
      values
    );

    if (status !== undefined && status !== prevCtx.item_status) {
      await recordActivity(db, {
        ...prevCtx,
        item_id: Number(id),
        item_title: rows[0].title,
        actor_id: req.user?.id,
        entity_type: 'item',
        action: 'Status changed',
        field_name: 'Status',
        old_value: prevCtx.item_status || 'Empty',
        new_value: status || 'Empty',
        details: `${prevCtx.item_status || 'Empty'} -> ${status || 'Empty'}`,
      });
    }
    if (due_date !== undefined && (due_date || null) !== (prevCtx.item_due_date || null)) {
      await recordActivity(db, {
        ...prevCtx,
        item_id: Number(id),
        item_title: rows[0].title,
        actor_id: req.user?.id,
        entity_type: 'item',
        action: 'Date updated',
        field_name: 'Date',
        old_value: prevCtx.item_due_date || 'None',
        new_value: due_date || 'None',
        details: due_date ? `Due date set to ${due_date}` : 'Cleared due date',
      });
    }
    if (title !== undefined && rows[0].title !== prevCtx.item_title) {
      await recordActivity(db, {
        ...prevCtx,
        item_id: Number(id),
        item_title: rows[0].title,
        actor_id: req.user?.id,
        entity_type: 'item',
        action: 'Renamed',
        field_name: 'Item',
        old_value: prevCtx.item_title,
        new_value: rows[0].title,
        details: `${prevCtx.item_title} -> ${rows[0].title}`,
      });
    }
    if (custom_values !== undefined) {
      const prevComment = (prevCtx.item_custom_values && prevCtx.item_custom_values.comment) || '';
      const nextComment = (rows[0].custom_values && rows[0].custom_values.comment) || '';
      if (nextComment !== prevComment) {
        await recordActivity(db, {
          ...prevCtx,
          item_id: Number(id),
          item_title: rows[0].title,
          actor_id: req.user?.id,
          entity_type: 'item',
          action: 'Updated comment',
          field_name: 'Comments',
          old_value: prevComment,
          new_value: nextComment,
          details: nextComment ? `${rows[0].title}: "${nextComment}"` : `${rows[0].title}: cleared comment`,
        });
      } else {
        await recordActivity(db, {
          ...prevCtx,
          item_id: Number(id),
          item_title: rows[0].title,
          actor_id: req.user?.id,
          entity_type: 'item',
          action: 'Updated field',
          field_name: 'Custom column',
          details: `Updated custom column values on "${rows[0].title}"`,
        });
      }
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function setItemAssignees(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { id } = req.params;
    const { personIds } = req.body;
    if (!Array.isArray(personIds)) {
      return res.status(400).json({ error: 'personIds must be an array' });
    }

    await client.query('BEGIN');

    const ctx = await getItemContext(client, id);
    const prevRes = await client.query(
      `SELECT p.name FROM item_assignees ia JOIN people p ON p.id = ia.person_id WHERE ia.item_id = $1 ORDER BY p.id ASC`,
      [id]
    );
    const prevNames = prevRes.rows.map((r) => r.name).join(', ') || 'Unassigned';

    await client.query('DELETE FROM item_assignees WHERE item_id = $1', [id]);

    const uniqueIds = [...new Set(personIds.map(Number))];
    for (const pid of uniqueIds) {
      await client.query(
        'INSERT INTO item_assignees (item_id, person_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, pid]
      );
    }

    const { rows } = await client.query(
      `SELECT p.id, p.name, p.email, p.role, p.avatar_color, p.initials, p.is_registered
       FROM item_assignees ia
       JOIN people p ON p.id = ia.person_id
       WHERE ia.item_id = $1
       ORDER BY p.id ASC`,
      [id]
    );

    const newNames = rows.map((r) => r.name).join(', ') || 'Unassigned';
    if (ctx) {
      await recordActivity(client, {
        ...ctx,
        item_id: Number(id),
        actor_id: req.user?.id,
        entity_type: 'item',
        action: 'Owner assigned',
        field_name: 'Owner',
        old_value: prevNames,
        new_value: newNames,
        details: `${prevNames} -> ${newNames}`,
      });
    }

    await client.query('COMMIT');
    res.json(rows);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function createSubitem(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { id: itemId } = req.params;
    const { title, status = '', due_date = null } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Subitem title is required' });
    }

    await client.query('BEGIN');
    const ctx = await getItemContext(client, itemId);
    const posRes = await client.query(
      'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM subitems WHERE item_id = $1',
      [itemId]
    );

    const { rows } = await client.query(
      `INSERT INTO subitems (item_id, title, status, due_date, position)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, item_id, title, status,
                 TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
                 position, custom_values, created_at, updated_at`,
      [itemId, title.trim(), status, due_date || null, posRes.rows[0].next_pos]
    );

    await client.query('UPDATE items SET is_expanded = TRUE WHERE id = $1', [itemId]);

    if (ctx) {
      await recordActivity(client, {
        ...ctx,
        item_id: Number(itemId),
        subitem_id: rows[0].id,
        subitem_title: rows[0].title,
        actor_id: req.user?.id,
        entity_type: 'subitem',
        action: 'Added subitem',
        field_name: 'Subitem',
        new_value: rows[0].title,
        details: `Added subitem "${rows[0].title}" under "${ctx.item_title}"`,
      });
    }

    await client.query('COMMIT');
    res.status(201).json({ ...rows[0], owners: [] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function updateSubitem(req, res, next) {
  try {
    const { id } = req.params;
    const { title, status, due_date, custom_values, position } = req.body;

    const prevSubRes = await db.query(
      `SELECT s.*, TO_CHAR(s.due_date, 'YYYY-MM-DD') AS prev_due_date, s.item_id
       FROM subitems s WHERE s.id = $1`,
      [id]
    );
    if (!prevSubRes.rows.length) {
      return res.status(404).json({ error: 'Subitem not found' });
    }
    const prevSub = prevSubRes.rows[0];
    const ctx = await getItemContext(db, prevSub.item_id);

    const fields = [];
    const values = [];
    let idx = 1;

    if (title !== undefined) {
      fields.push(`title = $${idx++}`);
      values.push(title.trim() || 'Untitled subitem');
    }
    if (status !== undefined) {
      fields.push(`status = $${idx++}`);
      values.push(status);
    }
    if (due_date !== undefined) {
      fields.push(`due_date = $${idx++}`);
      values.push(due_date || null);
    }
    if (custom_values !== undefined) {
      fields.push(`custom_values = $${idx++}`);
      values.push(JSON.stringify(custom_values));
    }
    if (position !== undefined) {
      fields.push(`position = $${idx++}`);
      values.push(Number(position));
    }

    if (!fields.length) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }

    fields.push('updated_at = NOW()');
    values.push(id);

    const { rows } = await db.query(
      `UPDATE subitems SET ${fields.join(', ')} WHERE id = $${idx}
       RETURNING id, item_id, title, status,
                 TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
                 position, custom_values, created_at, updated_at`,
      values
    );

    if (ctx) {
      if (status !== undefined && status !== prevSub.status) {
        await recordActivity(db, {
          ...ctx,
          item_id: prevSub.item_id,
          subitem_id: Number(id),
          subitem_title: rows[0].title,
          actor_id: req.user?.id,
          entity_type: 'subitem',
          action: 'Subitem status changed',
          field_name: 'Status',
          old_value: prevSub.status || 'Empty',
          new_value: status || 'Empty',
          details: `${rows[0].title}: ${prevSub.status || 'Empty'} -> ${status || 'Empty'}`,
        });
      }
      if (due_date !== undefined && (due_date || null) !== (prevSub.prev_due_date || null)) {
        await recordActivity(db, {
          ...ctx,
          item_id: prevSub.item_id,
          subitem_id: Number(id),
          subitem_title: rows[0].title,
          actor_id: req.user?.id,
          entity_type: 'subitem',
          action: 'Subitem date updated',
          field_name: 'Date',
          old_value: prevSub.prev_due_date || 'None',
          new_value: due_date || 'None',
          details: `${rows[0].title}: due date ${due_date || 'cleared'}`,
        });
      }
      if (title !== undefined && rows[0].title !== prevSub.title) {
        await recordActivity(db, {
          ...ctx,
          item_id: prevSub.item_id,
          subitem_id: Number(id),
          subitem_title: rows[0].title,
          actor_id: req.user?.id,
          entity_type: 'subitem',
          action: 'Renamed subitem',
          field_name: 'Subitem',
          old_value: prevSub.title,
          new_value: rows[0].title,
          details: `${prevSub.title} -> ${rows[0].title}`,
        });
      }
      if (custom_values !== undefined) {
        const prevComment = (prevSub.custom_values && prevSub.custom_values.comment) || '';
        const nextComment = (rows[0].custom_values && rows[0].custom_values.comment) || '';
        if (nextComment !== prevComment) {
          await recordActivity(db, {
            ...ctx,
            item_id: prevSub.item_id,
            subitem_id: Number(id),
            subitem_title: rows[0].title,
            actor_id: req.user?.id,
            entity_type: 'subitem',
            action: 'Updated comment',
            field_name: 'Comments',
            old_value: prevComment,
            new_value: nextComment,
            details: nextComment ? `${rows[0].title}: "${nextComment}"` : `${rows[0].title}: cleared comment`,
          });
        }
      }
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function setSubitemOwners(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { id } = req.params;
    const { personIds } = req.body;
    if (!Array.isArray(personIds)) {
      return res.status(400).json({ error: 'personIds must be an array' });
    }

    await client.query('BEGIN');
    const subRes = await client.query('SELECT item_id, title FROM subitems WHERE id = $1', [id]);
    const subRow = subRes.rows[0];
    const ctx = subRow ? await getItemContext(client, subRow.item_id) : null;

    const prevRes = await client.query(
      `SELECT p.name FROM subitem_owners so JOIN people p ON p.id = so.person_id WHERE so.subitem_id = $1 ORDER BY p.id ASC`,
      [id]
    );
    const prevNames = prevRes.rows.map((r) => r.name).join(', ') || 'Unassigned';

    await client.query('DELETE FROM subitem_owners WHERE subitem_id = $1', [id]);

    const uniqueIds = [...new Set(personIds.map(Number))];
    for (const pid of uniqueIds) {
      await client.query(
        'INSERT INTO subitem_owners (subitem_id, person_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, pid]
      );
    }

    const { rows } = await client.query(
      `SELECT p.id, p.name, p.email, p.role, p.avatar_color, p.initials, p.is_registered
       FROM subitem_owners so
       JOIN people p ON p.id = so.person_id
       WHERE so.subitem_id = $1
       ORDER BY p.id ASC`,
      [id]
    );

    const newNames = rows.map((r) => r.name).join(', ') || 'Unassigned';
    if (ctx && subRow) {
      await recordActivity(client, {
        ...ctx,
        item_id: subRow.item_id,
        subitem_id: Number(id),
        subitem_title: subRow.title,
        actor_id: req.user?.id,
        entity_type: 'subitem',
        action: 'Owner assigned',
        field_name: 'Owner',
        old_value: prevNames,
        new_value: newNames,
        details: `${subRow.title}: ${prevNames} -> ${newNames}`,
      });
    }

    await client.query('COMMIT');
    res.json(rows);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function getItemUpdates(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      `SELECT u.*, p.name AS author_name, p.initials AS author_initials, p.avatar_color AS author_color
       FROM item_updates u
       LEFT JOIN people p ON p.id = u.author_id
       WHERE u.item_id = $1
       ORDER BY u.created_at DESC`,
      [id]
    );

    const topLevel = [];
    const repliesMap = new Map();

    for (const row of rows) {
      if (row.parent_id) {
        if (!repliesMap.has(row.parent_id)) repliesMap.set(row.parent_id, []);
        repliesMap.get(row.parent_id).unshift(row);
      } else {
        topLevel.push(row);
      }
    }

    const threaded = topLevel.map((u) => ({
      ...u,
      replies: repliesMap.get(u.id) || [],
    }));

    res.json(threaded);
  } catch (err) {
    next(err);
  }
}

async function createItemUpdate(req, res, next) {
  try {
    const { id } = req.params;
    const { body, author_id, parent_id = null } = req.body;
    if (!body || !body.trim()) {
      return res.status(400).json({ error: 'Update message is required' });
    }

    let authorId = author_id || req.user?.id;
    if (!authorId) {
      const pRes = await db.query('SELECT id FROM people ORDER BY id ASC LIMIT 1');
      authorId = pRes.rows[0]?.id || null;
    }

    const insertRes = await db.query(
      'INSERT INTO item_updates (item_id, parent_id, author_id, body) VALUES ($1, $2, $3, $4) RETURNING id',
      [id, parent_id || null, authorId, body.trim()]
    );

    const ctx = await getItemContext(db, id);
    if (ctx) {
      await recordActivity(db, {
        ...ctx,
        item_id: Number(id),
        actor_id: authorId,
        entity_type: 'update',
        action: parent_id ? 'Replied' : 'Posted update',
        field_name: 'Updates',
        new_value: body.trim().slice(0, 120),
        details: body.trim().slice(0, 140),
      });
    }

    const { rows } = await db.query(
      `SELECT u.*, p.name AS author_name, p.initials AS author_initials, p.avatar_color AS author_color
       FROM item_updates u
       LEFT JOIN people p ON p.id = u.author_id
       WHERE u.id = $1`,
      [insertRes.rows[0].id]
    );

    res.status(201).json({ ...rows[0], replies: [] });
  } catch (err) {
    next(err);
  }
}

async function toggleItemUpdateLike(req, res, next) {
  try {
    const { id } = req.params;
    const { person_id } = req.body;
    const pid = Number(person_id || req.user?.id || 1);

    const existing = await db.query('SELECT item_id, liked_by FROM item_updates WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return res.status(404).json({ error: 'Update not found' });
    }

    const currentLikes = Array.isArray(existing.rows[0].liked_by) ? existing.rows[0].liked_by : [];
    const added = !currentLikes.includes(pid);
    const nextLikes = added
      ? [...currentLikes, pid]
      : currentLikes.filter((x) => x !== pid);

    const { rows } = await db.query(
      'UPDATE item_updates SET liked_by = $1 WHERE id = $2 RETURNING *',
      [JSON.stringify(nextLikes), id]
    );

    if (added) {
      const ctx = await getItemContext(db, existing.rows[0].item_id);
      if (ctx) {
        await recordActivity(db, {
          ...ctx,
          item_id: existing.rows[0].item_id,
          actor_id: pid,
          entity_type: 'update',
          action: 'Liked update',
          field_name: 'Updates',
          details: `Liked an update on "${ctx.item_title}"`,
        });
      }
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function getItemActivity(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      `SELECT * FROM activity_logs
       WHERE item_id = $1
       ORDER BY created_at DESC, id DESC`,
      [id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function getItemFiles(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      `SELECT f.*, p.name AS uploader_name
       FROM item_files f
       LEFT JOIN people p ON p.id = f.uploader_id
       WHERE f.item_id = $1
       ORDER BY f.created_at DESC`,
      [id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function createItemFile(req, res, next) {
  try {
    const { id } = req.params;
    const { file_name, file_url, file_note = '', uploader_id } = req.body;
    if (!file_name || !file_url) {
      return res.status(400).json({ error: 'File name and URL are required' });
    }
    let uploaderId = uploader_id || req.user?.id;
    if (!uploaderId) {
      const pRes = await db.query('SELECT id FROM people ORDER BY id ASC LIMIT 1');
      uploaderId = pRes.rows[0]?.id || null;
    }

    const { rows } = await db.query(
      `INSERT INTO item_files (item_id, uploader_id, file_name, file_url, file_note)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [id, uploaderId, file_name.trim(), file_url.trim(), file_note.trim()]
    );

    const ctx = await getItemContext(db, id);
    if (ctx) {
      await recordActivity(db, {
        ...ctx,
        item_id: Number(id),
        actor_id: uploaderId,
        entity_type: 'file',
        action: 'Attached file',
        field_name: 'Files',
        new_value: file_name.trim(),
        details: `Attached "${file_name.trim()}"`,
      });
    }

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function deleteItem(req, res, next) {
  try {
    const { id } = req.params;
    const ctx = await getItemContext(db, id);
    const { rows } = await db.query('DELETE FROM items WHERE id = $1 RETURNING id, title', [id]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Item not found' });
    }
    if (ctx) {
      await recordActivity(db, {
        ...ctx,
        item_id: Number(id),
        actor_id: req.user?.id,
        entity_type: 'item',
        action: 'Deleted',
        field_name: 'Item',
        old_value: ctx.item_title,
        details: `Deleted item "${ctx.item_title}" from ${ctx.group_name}`,
      });
    }
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}

async function bulkDeleteItems(req, res, next) {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || !ids.length) {
      return res.status(400).json({ error: 'Item ids array is required' });
    }
    const contexts = [];
    for (const id of ids) {
      const ctx = await getItemContext(db, id);
      if (ctx) contexts.push(ctx);
    }
    await db.query('DELETE FROM items WHERE id = ANY($1::int[])', [ids]);
    for (const ctx of contexts) {
      await recordActivity(db, {
        ...ctx,
        item_id: ctx.id,
        actor_id: req.user?.id,
        entity_type: 'item',
        action: 'Deleted',
        field_name: 'Item',
        old_value: ctx.item_title,
        details: `Bulk deleted item "${ctx.item_title}" from ${ctx.group_name}`,
      });
    }
    res.json({ deleted: true, ids });
  } catch (err) {
    next(err);
  }
}

async function deleteSubitem(req, res, next) {
  try {
    const { id } = req.params;
    const subRes = await db.query('SELECT item_id, title FROM subitems WHERE id = $1', [id]);
    if (!subRes.rows.length) {
      return res.status(404).json({ error: 'Subitem not found' });
    }
    const subRow = subRes.rows[0];
    const ctx = await getItemContext(db, subRow.item_id);
    await db.query('DELETE FROM subitems WHERE id = $1', [id]);
    if (ctx) {
      await recordActivity(db, {
        ...ctx,
        item_id: subRow.item_id,
        subitem_id: Number(id),
        subitem_title: subRow.title,
        actor_id: req.user?.id,
        entity_type: 'subitem',
        action: 'Deleted subitem',
        field_name: 'Subitem',
        old_value: subRow.title,
        details: `Deleted subitem "${subRow.title}" from "${ctx.item_title}"`,
      });
    }
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}

async function deleteItemUpdate(req, res, next) {
  try {
    const { id } = req.params;
    const uRes = await db.query('SELECT item_id, body FROM item_updates WHERE id = $1', [id]);
    const uRow = uRes.rows[0];
    const ctx = uRow ? await getItemContext(db, uRow.item_id) : null;
    await db.query('DELETE FROM item_updates WHERE id = $1', [id]);
    if (ctx && uRow) {
      await recordActivity(db, {
        ...ctx,
        item_id: uRow.item_id,
        actor_id: req.user?.id,
        entity_type: 'update',
        action: 'Deleted update',
        field_name: 'Updates',
        old_value: uRow.body.slice(0, 120),
        details: `Deleted update on "${ctx.item_title}"`,
      });
    }
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}

async function deleteItemFile(req, res, next) {
  try {
    const { id } = req.params;
    const fRes = await db.query('SELECT item_id, file_name FROM item_files WHERE id = $1', [id]);
    const fRow = fRes.rows[0];
    const ctx = fRow ? await getItemContext(db, fRow.item_id) : null;
    await db.query('DELETE FROM item_files WHERE id = $1', [id]);
    if (ctx && fRow) {
      await recordActivity(db, {
        ...ctx,
        item_id: fRow.item_id,
        actor_id: req.user?.id,
        entity_type: 'file',
        action: 'Deleted file',
        field_name: 'Files',
        old_value: fRow.file_name,
        details: `Deleted file "${fRow.file_name}" from "${ctx.item_title}"`,
      });
    }
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createItem,
  updateItem,
  deleteItem,
  bulkDeleteItems,
  setItemAssignees,
  createSubitem,
  updateSubitem,
  deleteSubitem,
  setSubitemOwners,
  getItemUpdates,
  createItemUpdate,
  toggleItemUpdateLike,
  deleteItemUpdate,
  getItemActivity,
  getItemFiles,
  createItemFile,
  deleteItemFile,
};
