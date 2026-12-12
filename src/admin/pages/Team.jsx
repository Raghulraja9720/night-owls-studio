import React, { useEffect, useState, useRef } from 'react';
import { Search, Edit2, Trash2, Plus, GripVertical, AlertCircle, ArrowUp, ArrowDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { parsePhotoFrame, getPhotoFrameImgStyle } from '../../lib/imageUrlUtils';
import { useFlipList } from '../../lib/motion';
import { ExpandingButton } from '../../components/motion/MotionPrimitives';
import { useAdminCollection } from '../hooks/useAdminCollection';
import SortableHeader from '../components/SortableHeader';

export default function Team() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const tbodyRef = useRef(null);

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;
      setMembers(data || []);
    } catch (error) {
      console.error('Error fetching team members:', error);
    } finally {
      setLoading(false);
    }
  };

  const {
    sortBy,
    sortDir,
    toggleSort,
    getSortedItems,
    draggedId,
    dropTargetId,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    moveItemByStep,
    deletingId,
    exitingId,
    actionError,
    confirmAndDelete
  } = useAdminCollection({
    tableName: 'team_members',
    items: members,
    setItems: setMembers,
    defaultSort: 'display_order'
  });

  const deleteMember = (id) => {
    confirmAndDelete({
      id,
      confirmMessage: 'Are you sure you want to delete this team member?',
      normalizeOrderAfterDelete: true,
      performDelete: async () => {
        const { error } = await supabase.from('team_members').delete().eq('id', id);
        if (error) throw error;
      }
    });
  };

  const canDragReorder = sortBy === 'display_order' && sortDir === 'asc' && !search.trim();
  const filteredMembers = getSortedItems(
    members.filter((m) =>
      m.name?.toLowerCase().includes(search.toLowerCase()) ||
      m.role?.toLowerCase().includes(search.toLowerCase())
    )
  );
  const flipKey = filteredMembers.map((m) => m.id).join('|');
  useFlipList(tbodyRef, flipKey);

  return (
    <div className="admin-team-page" style={{ width: '100%', minWidth: 0 }}>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Team Members</h1>
        <Link to="/admin/team/new" className="admin-btn-primary">
          <Plus size={18} />
          <span>Add Member</span>
        </Link>
      </div>

      {actionError && (
        <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1rem', marginBottom: '1rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#dc2626', fontSize: '0.88rem' }}>
          <AlertCircle size={16} />
          <span>{actionError}</span>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-table-toolbar">
          <div className="admin-search-box" style={{ position: 'relative', flex: 1, minWidth: 'min(100%, 260px)' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input
              type="text"
              className="admin-input"
              placeholder="Search by name or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.5rem', width: '100%' }}
            />
          </div>
        </div>

        <div className="admin-table-container">
          <table style={{ width: '100%', minWidth: '580px', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--admin-border)' }}>
                <th style={{ padding: '0.875rem 0.5rem 0.875rem 1rem', width: '36px' }}><span className="sr-only">Drag</span></th>
                <SortableHeader label="Name" field="name" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <SortableHeader label="Role" field="role" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <SortableHeader label="Status" field="status" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <SortableHeader label="Order" field="display_order" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <th style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)', fontWeight: 500, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody ref={tbodyRef}>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>Loading team...</td>
                </tr>
              ) : filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>No team members found.</td>
                </tr>
              ) : (
                filteredMembers.map((member) => (
                  <tr
                    key={member.id}
                    data-flip-id={member.id}
                    draggable={canDragReorder}
                    onDragStart={canDragReorder ? (e) => handleDragStart(e, member.id) : undefined}
                    onDragOver={canDragReorder ? (e) => handleDragOver(e, member.id) : undefined}
                    onDrop={canDragReorder ? (e) => handleDrop(e, member.id) : undefined}
                    onDragEnd={canDragReorder ? handleDragEnd : undefined}
                    className={`motion-draggable-row ${draggedId === member.id ? 'is-dragging' : ''} ${dropTargetId === member.id && draggedId !== member.id ? 'is-drop-target' : ''} ${deletingId === member.id ? 'motion-item-deleting' : ''} ${exitingId === member.id ? 'motion-item-exiting' : ''}`}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <td style={{ padding: '0.875rem 0.5rem 0.875rem 1rem' }}>
                      {canDragReorder && (
                        <button
                          type="button"
                          className="motion-drag-handle"
                          style={{ background: 'none', border: 'none' }}
                          title="Drag to reorder or use Arrow Up / Arrow Down"
                          aria-label={`Reorder ${member.name}. Press Up or Down arrow to move`}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              moveItemByStep(member.id, -1);
                            } else if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              moveItemByStep(member.id, 1);
                            }
                          }}
                        >
                          <GripVertical size={16} />
                        </button>
                      )}
                    </td>
                    <td style={{ padding: '0.875rem 1rem', fontWeight: 500 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--admin-border)', overflow: 'hidden', flexShrink: 0 }}>
                          {(member.image_url || member.image) ? (() => {
                            const frame = parsePhotoFrame(member.image_url || member.image);
                            return (
                              <img
                                src={frame.cleanUrl}
                                alt={member.name}
                                style={{ width: '100%', height: '100%', ...getPhotoFrameImgStyle(frame) }}
                              />
                            );
                          })() : null}
                        </div>
                        <span>{member.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)' }}>{member.role}</td>
                    <td style={{ padding: '0.875rem 1rem' }}>
                      <span style={{
                        padding: '0.25rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        background: member.status === 'PUBLISHED' ? '#f0fdf4' : 'var(--admin-bg-secondary)',
                        color: member.status === 'PUBLISHED' ? 'var(--admin-success)' : 'var(--admin-text-muted)',
                        whiteSpace: 'nowrap'
                      }}>
                        {member.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ fontWeight: 600, color: 'var(--admin-text-strong)', minWidth: '1.25rem' }}>{member.display_order}</span>
                        {canDragReorder && (
                          <span style={{ display: 'inline-flex', gap: '0.2rem' }}>
                            <button
                              type="button"
                              className="admin-btn-secondary"
                              onClick={() => moveItemByStep(member.id, -1)}
                              disabled={filteredMembers[0]?.id === member.id}
                              style={{ padding: '0.2rem', minWidth: '26px', minHeight: '26px' }}
                              title="Move up (decrease order)"
                              aria-label={`Move ${member.name} up`}
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              className="admin-btn-secondary"
                              onClick={() => moveItemByStep(member.id, 1)}
                              disabled={filteredMembers[filteredMembers.length - 1]?.id === member.id}
                              style={{ padding: '0.2rem', minWidth: '26px', minHeight: '26px' }}
                              title="Move down (increase order)"
                              aria-label={`Move ${member.name} down`}
                            >
                              <ArrowDown size={13} />
                            </button>
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        <ExpandingButton
                          as={Link}
                          to={`/admin/team/${member.id}`}
                          className="admin-btn-secondary"
                          style={{ padding: '0.45rem 0.6rem', minHeight: '36px' }}
                          icon={<Edit2 size={16} />}
                          label="Edit"
                          aria-label={`Edit ${member.name}`}
                        />
                        <ExpandingButton
                          type="button"
                          onClick={() => deleteMember(member.id)}
                          disabled={deletingId === member.id}
                          className="admin-btn-secondary"
                          style={{ padding: '0.45rem 0.6rem', minHeight: '36px', borderColor: 'rgba(239, 68, 68, 0.2)', color: 'var(--admin-danger)' }}
                          icon={<Trash2 size={16} />}
                          label="Delete"
                          aria-label={`Delete ${member.name}`}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
