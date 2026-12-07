import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  Trash2,
  MessageSquare,
  ThumbsUp,
  CornerDownRight,
  AtSign,
  Bold,
  Italic,
  Underline,
  List,
  Link2,
  Paperclip,
  Activity,
  FileText,
  ExternalLink,
  Clock,
  Filter,
  UserCircle2,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../api/client';

function formatRelativeTime(iso) {
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatFullTimestamp(iso) {
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function renderFormattedBody(text) {
  const parts = text.split(/(@[\w.-]+)/g);
  return parts.map((part, idx) =>
    part.startsWith('@') ? (
      <span
        key={idx}
        style={{
          color: '#2563eb',
          fontWeight: 600,
          background: '#eff6ff',
          padding: '0 4px',
          borderRadius: 4,
        }}
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export default function ItemUpdatesDrawer({
  item,
  people = [],
  currentUser,
  onClose,
  onUpdatesChanged,
}) {
  const [activeTab, setActiveTab] = useState('updates'); // 'updates' | 'activity' | 'files'
  const [updates, setUpdates] = useState([]);
  const [activity, setActivity] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [showMentionMenu, setShowMentionMenu] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyTargetId, setReplyTargetId] = useState(null);

  // Activity Log filters
  const [activityActionFilter, setActivityActionFilter] = useState('');
  const [activityPersonFilter, setActivityPersonFilter] = useState('');

  // File attachment form
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileNote, setFileNote] = useState('');

  const composerRef = useRef(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [uData, aData, fData] = await Promise.all([
        api.getItemUpdates(item.id),
        api.getItemActivity(item.id),
        api.getItemFiles(item.id),
      ]);
      setUpdates(uData);
      setActivity(aData);
      setFiles(fData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  const insertSnippet = (prefix, suffix = '') => {
    const el = composerRef.current;
    if (!el) {
      setBody((prev) => `${prev}${prefix}${suffix}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.slice(start, end);
    const nextText =
      body.slice(0, start) + prefix + selected + suffix + body.slice(end);
    setBody(nextText);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, end + prefix.length);
    }, 0);
  };

  const handlePost = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setPosting(true);
    try {
      const created = await api.createItemUpdate(item.id, {
        body: body.trim(),
        author_id: currentUser?.id,
      });
      setUpdates((prev) => [created, ...prev]);
      setBody('');
      onUpdatesChanged();
      const aData = await api.getItemActivity(item.id);
      setActivity(aData);
    } catch (err) {
      console.error(err);
    } finally {
      setPosting(false);
    }
  };

  const handlePostReply = async (parentId) => {
    const text = (replyDrafts[parentId] || '').trim();
    if (!text) return;
    try {
      const createdReply = await api.createItemUpdate(item.id, {
        body: text,
        parent_id: parentId,
        author_id: currentUser?.id,
      });
      setUpdates((prev) =>
        prev.map((u) =>
          u.id === parentId
            ? { ...u, replies: [...(u.replies || []), createdReply] }
            : u
        )
      );
      setReplyDrafts((prev) => ({ ...prev, [parentId]: '' }));
      const aData = await api.getItemActivity(item.id);
      setActivity(aData);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleLike = async (updateId) => {
    try {
      const updated = await api.toggleUpdateLike(updateId, currentUser?.id || 1);
      setUpdates((prev) =>
        prev.map((u) =>
          u.id === updateId ? { ...u, liked_by: updated.liked_by } : u
        )
      );
      const aData = await api.getItemActivity(item.id);
      setActivity(aData);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddFile = async (e) => {
    e.preventDefault();
    if (!fileName.trim() || !fileUrl.trim()) return;
    try {
      const created = await api.createItemFile(item.id, {
        file_name: fileName.trim(),
        file_url: fileUrl.trim(),
        file_note: fileNote.trim(),
        uploader_id: currentUser?.id,
      });
      setFiles((prev) => [created, ...prev]);
      setFileName('');
      setFileUrl('');
      setFileNote('');
      const aData = await api.getItemActivity(item.id);
      setActivity(aData);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteUpdate = async (updateId) => {
    try {
      await api.deleteItemUpdate(updateId);
      setUpdates((prev) => prev.filter((u) => u.id !== updateId));
      onUpdatesChanged();
      const aData = await api.getItemActivity(item.id);
      setActivity(aData);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteFile = async (fileId) => {
    try {
      await api.deleteItemFile(fileId);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      const aData = await api.getItemActivity(item.id);
      setActivity(aData);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredActivity = activity.filter((act) => {
    if (activityActionFilter && act.action !== activityActionFilter) return false;
    if (activityPersonFilter && String(act.actor_id) !== activityPersonFilter) return false;
    return true;
  });

  const uniqueActions = Array.from(new Set(activity.map((a) => a.action)));

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="updates-drawer" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ fontSize: 19, fontWeight: 700 }}>{item.title}</h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              className="avatar-circle"
              style={{
                width: 28,
                height: 28,
                fontSize: 12,
                backgroundColor: currentUser?.avatar_color || '#40389c',
              }}
              title={currentUser?.name || 'nisha'}
            >
              {currentUser?.initials || 'N'}
            </span>
            <button className="icon-btn" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tabs: Updates / Activity Log / Files */}
        <div className="drawer-tabs-row">
          <button
            type="button"
            className={`drawer-tab-btn ${activeTab === 'updates' ? 'active' : ''}`}
            onClick={() => setActiveTab('updates')}
          >
            Updates / {updates.length}
          </button>
          <button
            type="button"
            className={`drawer-tab-btn ${activeTab === 'activity' ? 'active' : ''}`}
            onClick={() => setActiveTab('activity')}
          >
            Activity Log ({activity.length})
          </button>
          <button
            type="button"
            className={`drawer-tab-btn ${activeTab === 'files' ? 'active' : ''}`}
            onClick={() => setActiveTab('files')}
          >
            Files ({files.length})
          </button>
        </div>

        {/* UPDATES TAB */}
        {activeTab === 'updates' && (
          <>
            <form onSubmit={handlePost} className="rich-composer-box">
              <div className="rich-composer-toolbar">
                <button
                  type="button"
                  className="rich-tool-btn"
                  title="Bold"
                  onClick={() => insertSnippet('**', '**')}
                >
                  <Bold size={13} />
                </button>
                <button
                  type="button"
                  className="rich-tool-btn"
                  title="Italic"
                  onClick={() => insertSnippet('_', '_')}
                >
                  <Italic size={13} />
                </button>
                <button
                  type="button"
                  className="rich-tool-btn"
                  title="Underline"
                  onClick={() => insertSnippet('__', '__')}
                >
                  <Underline size={13} />
                </button>
                <button
                  type="button"
                  className="rich-tool-btn"
                  title="Bullet list"
                  onClick={() => insertSnippet('\n- ')}
                >
                  <List size={13} />
                </button>
                <button
                  type="button"
                  className="rich-tool-btn"
                  title="Link"
                  onClick={() => insertSnippet('[link](https://', ')')}
                >
                  <Link2 size={13} />
                </button>
              </div>

              <textarea
                ref={composerRef}
                className="rich-composer-textarea"
                placeholder="Write an update and mention others with @..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />

              <div className="rich-composer-footer">
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, position: 'relative' }}>
                  <button
                    type="button"
                    className="rich-tool-btn"
                    title="Mention teammate"
                    onClick={() => setShowMentionMenu((prev) => !prev)}
                  >
                    <AtSign size={14} />
                  </button>
                  <button
                    type="button"
                    className="rich-tool-btn"
                    title="Attach file"
                    onClick={() => setActiveTab('files')}
                  >
                    <Paperclip size={14} />
                  </button>

                  {showMentionMenu && (
                    <div className="dropdown-menu" style={{ bottom: 32, left: 0 }}>
                      <div style={{ padding: '4px 8px', fontSize: 11, color: '#64748b' }}>
                        Mention someone
                      </div>
                      {people.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className="dropdown-item"
                          onClick={() => {
                            insertSnippet(`@${p.name} `);
                            setShowMentionMenu(false);
                          }}
                        >
                          <span
                            className="avatar-circle"
                            style={{
                              width: 20,
                              height: 20,
                              fontSize: 10,
                              backgroundColor: p.avatar_color,
                            }}
                          >
                            {p.initials}
                          </span>
                          <span>{p.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={posting || !body.trim()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Send size={13} />
                  <span>{posting ? 'Updating...' : 'Update'}</span>
                </button>
              </div>
            </form>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                paddingRight: 2,
              }}
            >
              {loading ? (
                <div style={{ color: '#64748b', fontSize: 13 }}>Loading updates...</div>
              ) : updates.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    color: '#64748b',
                    padding: '44px 16px',
                  }}
                >
                  <MessageSquare size={32} color="#cbd5e1" style={{ marginBottom: 8 }} />
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>No updates yet</div>
                  <div style={{ fontSize: 12.5 }}>
                    Post progress updates, mention teammates with @, or discuss blockers.
                  </div>
                </div>
              ) : (
                updates.map((u) => {
                  const likes = Array.isArray(u.liked_by) ? u.liked_by : [];
                  const isLiked = likes.includes(currentUser?.id || 1);

                  return (
                    <div key={u.id} className="update-feed-card">
                      <div style={{ padding: '14px 16px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: 10,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span
                              className="avatar-circle"
                              style={{
                                width: 30,
                                height: 30,
                                fontSize: 12.5,
                                backgroundColor: u.author_color || '#40389c',
                              }}
                            >
                              {u.author_initials || 'N'}
                            </span>
                            <div>
                              <span style={{ fontWeight: 600, fontSize: 13.5 }}>
                                {u.author_name || 'nisha'}
                              </span>
                              <span
                                style={{
                                  marginLeft: 8,
                                  fontSize: 12,
                                  color: '#64748b',
                                }}
                                title={formatFullTimestamp(u.created_at)}
                              >
                                {formatFullTimestamp(u.created_at)}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 26, height: 26 }}
                            onClick={() => handleDeleteUpdate(u.id)}
                            title="Delete update"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div
                          style={{
                            fontSize: 14,
                            lineHeight: 1.5,
                            whiteSpace: 'pre-wrap',
                            color: '#0f172a',
                          }}
                        >
                          {renderFormattedBody(u.body)}
                        </div>
                      </div>

                      <div className="update-card-actions">
                        <button
                          type="button"
                          className={`update-action-btn ${isLiked ? 'liked' : ''}`}
                          onClick={() => handleToggleLike(u.id)}
                        >
                          <ThumbsUp size={14} />
                          <span>
                            Like{likes.length > 0 ? ` (${likes.length})` : ''}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="update-action-btn"
                          onClick={() => setReplyTargetId(u.id)}
                        >
                          <CornerDownRight size={14} />
                          <span>
                            Reply{u.replies?.length ? ` (${u.replies.length})` : ''}
                          </span>
                        </button>
                      </div>

                      {u.replies && u.replies.length > 0 && (
                        <div
                          style={{
                            background: '#f8fafc',
                            padding: '10px 14px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            borderBottom: '1px solid #e2e8f0',
                          }}
                        >
                          {u.replies.map((rep) => (
                            <div
                              key={rep.id}
                              style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}
                            >
                              <span
                                className="avatar-circle"
                                style={{
                                  width: 24,
                                  height: 24,
                                  fontSize: 10.5,
                                  backgroundColor: rep.author_color || '#40389c',
                                  marginTop: 2,
                                }}
                              >
                                {rep.author_initials || 'N'}
                              </span>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 12.5 }}>
                                  <span style={{ fontWeight: 600 }}>
                                    {rep.author_name || 'nisha'}
                                  </span>
                                  <span
                                    style={{ marginLeft: 6, color: '#64748b', fontSize: 11.5 }}
                                  >
                                    {formatFullTimestamp(rep.created_at)}
                                  </span>
                                </div>
                                <div style={{ fontSize: 13, marginTop: 2 }}>
                                  {renderFormattedBody(rep.body)}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div
                        style={{
                          padding: '10px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          background: '#ffffff',
                        }}
                      >
                        <span
                          className="avatar-circle"
                          style={{
                            width: 26,
                            height: 26,
                            fontSize: 11,
                            backgroundColor: currentUser?.avatar_color || '#40389c',
                          }}
                        >
                          {currentUser?.initials || 'N'}
                        </span>
                        <input
                          type="text"
                          className="form-input"
                          style={{ height: 34, fontSize: 13 }}
                          placeholder="Write a reply and mention others with @"
                          value={replyDrafts[u.id] || ''}
                          autoFocus={replyTargetId === u.id}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [u.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (replyDrafts[u.id] || '').trim()) {
                              e.preventDefault();
                              handlePostReply(u.id);
                            }
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* ACTIVITY LOG TAB (Permanent Immutable History) */}
        {activeTab === 'activity' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 10px',
                background: '#f8fafc',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                marginBottom: 12,
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#059669',
                }}
              >
                <ShieldCheck size={14} />
                Permanent DB Log
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Filter size={13} color="#2563eb" />
                  <select
                    className="form-input"
                    style={{ height: 28, fontSize: 12, width: 130, padding: '0 6px' }}
                    value={activityActionFilter}
                    onChange={(e) => setActivityActionFilter(e.target.value)}
                  >
                    <option value="">Filter log (All)</option>
                    {uniqueActions.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <UserCircle2 size={13} color="#64748b" />
                  <select
                    className="form-input"
                    style={{ height: 28, fontSize: 12, width: 118, padding: '0 6px' }}
                    value={activityPersonFilter}
                    onChange={(e) => setActivityPersonFilter(e.target.value)}
                  >
                    <option value="">Person (All)</option>
                    {people.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredActivity.length === 0 ? (
                <div style={{ color: '#64748b', padding: 24, textAlign: 'center' }}>
                  <Activity size={28} color="#cbd5e1" style={{ marginBottom: 8 }} />
                  <div>No activity recorded for this filter.</div>
                </div>
              ) : (
                filteredActivity.map((act) => (
                  <div
                    key={act.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '94px 28px 1fr',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                      background: '#ffffff',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11.5,
                        color: '#64748b',
                      }}
                      title={formatFullTimestamp(act.created_at)}
                    >
                      <Clock size={12} />
                      <span>{formatRelativeTime(act.created_at)}</span>
                    </div>

                    <span
                      className="avatar-circle"
                      style={{
                        width: 26,
                        height: 26,
                        fontSize: 11,
                        backgroundColor: act.actor_color || '#40389c',
                      }}
                      title={act.actor_name}
                    >
                      {act.actor_initials || 'N'}
                    </span>

                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontSize: 13, fontWeight: 600 }}>
                          {act.actor_name}
                        </span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 12,
                            fontWeight: 600,
                            color: '#2563eb',
                            background: '#eff6ff',
                            padding: '1px 7px',
                            borderRadius: 999,
                          }}
                        >
                          <PlusCircle size={11} />
                          {act.action}
                        </span>
                        {act.subitem_title && (
                          <span style={{ fontSize: 12.5, color: '#0f172a', fontWeight: 500 }}>
                            {act.subitem_title}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>
                        {act.details || `${act.old_value} -> ${act.new_value}`}
                        <span style={{ color: '#94a3b8', marginLeft: 8, fontSize: 11 }}>
                          · {formatFullTimestamp(act.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* FILES TAB */}
        {activeTab === 'files' && (
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <form
              onSubmit={handleAddFile}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: 12,
                background: '#f8fafc',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
                Attach File or Document Link
              </div>
              <input
                type="text"
                className="form-input"
                style={{ height: 32, marginBottom: 8 }}
                placeholder="Document name (e.g. Battery Spec v2.pdf)"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                required
              />
              <input
                type="text"
                className="form-input"
                style={{ height: 32, marginBottom: 8 }}
                placeholder="URL or path (e.g. https://drive.google.com/...)"
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                required
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="form-input"
                  style={{ height: 32 }}
                  placeholder="Optional note..."
                  value={fileNote}
                  onChange={(e) => setFileNote(e.target.value)}
                />
                <button type="submit" className="primary-btn" style={{ whiteSpace: 'nowrap' }}>
                  Attach
                </button>
              </div>
            </form>

            {files.length === 0 ? (
              <div style={{ color: '#64748b', padding: 24, textAlign: 'center' }}>
                <FileText size={28} color="#cbd5e1" style={{ marginBottom: 8 }} />
                <div>No files attached to this task yet.</div>
              </div>
            ) : (
              files.map((f) => (
                <div
                  key={f.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 13.5,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <FileText size={14} color="#2563eb" />
                      <span>{f.file_name}</span>
                    </div>
                    {f.file_note && (
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                        {f.file_note}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <a
                      href={f.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="icon-btn"
                      title="Open link"
                    >
                      <ExternalLink size={14} />
                    </a>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleDeleteFile(f.id)}
                      title="Delete file"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
