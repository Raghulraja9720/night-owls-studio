import React, { useEffect, useState, useRef } from 'react';
import { Plus, Search, Edit2, Trash2, Video, GripVertical, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useFlipList } from '../../lib/motion';
import { ExpandingButton } from '../../components/motion/MotionPrimitives';
import { useAdminCollection } from '../hooks/useAdminCollection';
import SortableHeader from '../components/SortableHeader';

export default function MetaAds() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const tbodyRef = useRef(null);

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    try {
      const { data, error } = await supabase
        .from('meta_ads_videos')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) {
        if (error.code === '42P01') {
          console.warn('meta_ads_videos table does not exist yet.');
          setAds([]);
          return;
        }
        throw error;
      }
      setAds(data || []);
    } catch (error) {
      console.error('Error fetching meta ads:', error);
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
    tableName: 'meta_ads_videos',
    items: ads,
    setItems: setAds,
    defaultSort: 'display_order'
  });

  const deleteAd = (id, videoPath, posterPath) => {
    confirmAndDelete({
      id,
      confirmMessage: 'Are you sure you want to delete this Meta Ad?',
      performDelete: async () => {
        const { error } = await supabase.from('meta_ads_videos').delete().eq('id', id);
        if (error) throw error;

        const pathsToRemove = [];
        if (videoPath) pathsToRemove.push(videoPath);
        if (posterPath) pathsToRemove.push(posterPath);
        if (pathsToRemove.length > 0) {
          await supabase.storage.from('media').remove(pathsToRemove).catch(() => {});
        }
      }
    });
  };

  const canDragReorder = sortBy === 'display_order' && sortDir === 'asc' && !search.trim();
  const filteredAds = getSortedItems(
    ads.filter((a) =>
      a.title?.toLowerCase().includes(search.toLowerCase()) ||
      a.business_name?.toLowerCase().includes(search.toLowerCase())
    )
  );
  const flipKey = filteredAds.map((a) => a.id).join('|');
  useFlipList(tbodyRef, flipKey);

  return (
    <div className="admin-meta-ads-page" style={{ width: '100%', minWidth: 0 }}>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Meta Ads</h1>
        <Link to="/admin/meta-ads/new" className="admin-btn-primary">
          <Plus size={18} />
          <span>Add Meta Ad</span>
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
              placeholder="Search by title or business..."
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
                <SortableHeader label="Title" field="title" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <SortableHeader label="Business" field="business_name" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <SortableHeader label="Status" field="status" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <SortableHeader label="Order" field="display_order" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <th style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)', fontWeight: 500, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody ref={tbodyRef}>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>Loading meta ads...</td>
                </tr>
              ) : filteredAds.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>No meta ads found.</td>
                </tr>
              ) : (
                filteredAds.map((ad) => (
                  <tr
                    key={ad.id}
                    data-flip-id={ad.id}
                    draggable={canDragReorder}
                    onDragStart={canDragReorder ? (e) => handleDragStart(e, ad.id) : undefined}
                    onDragOver={canDragReorder ? (e) => handleDragOver(e, ad.id) : undefined}
                    onDrop={canDragReorder ? (e) => handleDrop(e, ad.id) : undefined}
                    onDragEnd={canDragReorder ? handleDragEnd : undefined}
                    className={`motion-draggable-row ${draggedId === ad.id ? 'is-dragging' : ''} ${dropTargetId === ad.id && draggedId !== ad.id ? 'is-drop-target' : ''} ${deletingId === ad.id ? 'motion-item-deleting' : ''} ${exitingId === ad.id ? 'motion-item-exiting' : ''}`}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <td style={{ padding: '0.875rem 0.5rem 0.875rem 1rem' }}>
                      {canDragReorder && (
                        <button
                          type="button"
                          className="motion-drag-handle"
                          style={{ background: 'none', border: 'none' }}
                          title="Drag to reorder or use Arrow Up / Arrow Down"
                          aria-label={`Reorder ${ad.title}. Press Up or Down arrow to move`}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              moveItemByStep(ad.id, -1);
                            } else if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              moveItemByStep(ad.id, 1);
                            }
                          }}
                        >
                          <GripVertical size={16} />
                        </button>
                      )}
                    </td>
                    <td style={{ padding: '0.875rem 1rem', fontWeight: 500 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: 38, height: 38, borderRadius: '8px', background: 'var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                          {ad.poster_path ? (
                            <img
                              src={ad.poster_path.startsWith('http') ? ad.poster_path : supabase.storage.from('media').getPublicUrl(ad.poster_path).data.publicUrl}
                              alt="Poster"
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            <Video size={18} color="var(--admin-text-muted)" />
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div>{ad.title}</div>
                          {ad.platform && <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>{ad.platform}</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)' }}>{ad.business_name || '-'}</td>
                    <td style={{ padding: '0.875rem 1rem' }}>
                      <span style={{
                        padding: '0.25rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        background: ad.status === 'PUBLISHED' ? '#f0fdf4' : 'var(--admin-bg-secondary)',
                        color: ad.status === 'PUBLISHED' ? 'var(--admin-success)' : 'var(--admin-text-muted)',
                        whiteSpace: 'nowrap'
                      }}>
                        {ad.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)' }}>{ad.display_order}</td>
                    <td style={{ padding: '0.875rem 1rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        <ExpandingButton
                          as={Link}
                          to={`/admin/meta-ads/${ad.id}`}
                          className="admin-btn-secondary"
                          style={{ padding: '0.45rem 0.6rem', minHeight: '36px' }}
                          icon={<Edit2 size={16} />}
                          label="Edit"
                          aria-label={`Edit ${ad.title}`}
                        />
                        <ExpandingButton
                          type="button"
                          onClick={() => deleteAd(ad.id, ad.video_path, ad.poster_path)}
                          disabled={deletingId === ad.id}
                          className="admin-btn-secondary"
                          style={{ padding: '0.45rem 0.6rem', minHeight: '36px', borderColor: 'rgba(239, 68, 68, 0.2)', color: 'var(--admin-danger)' }}
                          icon={<Trash2 size={16} />}
                          label="Delete"
                          aria-label={`Delete ${ad.title}`}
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
