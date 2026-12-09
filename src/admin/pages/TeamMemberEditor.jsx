import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, ArrowLeft, LayoutGrid, CheckCircle, Type, List, Image as ImageIcon, Upload, Trash2, Move, RotateCcw, Maximize2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { DEFAULT_PHOTO_FRAME, parsePhotoFrame, buildPhotoFrameUrl, getPhotoFrameImgStyle } from '../../lib/imageUrlUtils';

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function extractTeamStoragePath(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string') return null;
  const marker = '/storage/v1/object/public/media/';
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const storagePath = decodeURIComponent(publicUrl.slice(idx + marker.length).split(/[?#]/)[0]);
  return storagePath.startsWith('team/') ? storagePath : null;
}

export default function TeamMemberEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [originalImageUrl, setOriginalImageUrl] = useState('');
  const [photoFrame, setPhotoFrame] = useState(DEFAULT_PHOTO_FRAME);
  const fileInputRef = useRef(null);
  const dragStateRef = useRef(null);
  
  const [formData, setFormData] = useState({
    name: '', role: '', department: '', bio: '', image_url: '',
    icon: 'Crown', skills: [], linkedin_url: '', status: 'DRAFT', display_order: 0
  });

  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    if (id) {
      const fetchMember = async () => {
        const { data, error } = await supabase.from('team_members').select('*').eq('id', id).single();
        if (data && !error) {
          setFormData(data);
          setOriginalImageUrl(data.image_url || '');
          setPhotoFrame(parsePhotoFrame(data.image_url || ''));
        }
      };
      fetchMember();
    }
  }, [id]);

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'bio', label: 'Biography', icon: Type },
    { id: 'skills', label: 'Skills & Links', icon: List },
    { id: 'media', label: 'Photo', icon: ImageIcon },
    { id: 'publishing', label: 'Publishing', icon: CheckCircle }
  ];

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');

    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose a valid image file (JPG, PNG, WebP, or AVIF).');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setPhotoError('Photo must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    if (photoPreview && photoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreview);
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoFrame(DEFAULT_PHOTO_FRAME);
  };

  const handleRemovePhoto = () => {
    if (photoPreview && photoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(null);
    setPhotoPreview('');
    setPhotoError('');
    setPhotoFrame(DEFAULT_PHOTO_FRAME);
    setFormData((prev) => ({ ...prev, image_url: '' }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFramePointerDown = (e) => {
    if (!(photoPreview || formData.image_url)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: photoFrame.x,
      originY: photoFrame.y
    };
  };

  const handleFramePointerMove = (e) => {
    if (!dragStateRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    const sensitivity = 0.55;
    const nextX = Math.round(Math.min(100, Math.max(0, dragStateRef.current.originX - dx * sensitivity)));
    const nextY = Math.round(Math.min(100, Math.max(0, dragStateRef.current.originY - dy * sensitivity)));
    setPhotoFrame((prev) => ({ ...prev, x: nextX, y: nextY }));
  };

  const handleFramePointerUp = () => {
    dragStateRef.current = null;
  };

  const handleSave = async () => {
    setLoading(true);
    setPhotoError('');
    try {
      const payload = { ...formData };
      const oldStoragePath = extractTeamStoragePath(originalImageUrl);

      if (photoFile) {
        const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const safeName = (formData.name || 'member')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'member';
        const filePath = `team/${safeName}-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('media')
          .upload(filePath, photoFile, {
            cacheControl: '31536000',
            upsert: false
          });

        if (uploadError) throw uploadError;

        const { data: pubData } = supabase.storage.from('media').getPublicUrl(filePath);
        payload.image_url = pubData?.publicUrl ? buildPhotoFrameUrl(pubData.publicUrl, photoFrame) : '';

        if (oldStoragePath && oldStoragePath !== filePath) {
          await supabase.storage.from('media').remove([oldStoragePath]).catch(() => {});
        }
      } else if (payload.image_url) {
        payload.image_url = buildPhotoFrameUrl(payload.image_url, photoFrame);
      } else if (oldStoragePath) {
        await supabase.storage.from('media').remove([oldStoragePath]).catch(() => {});
      }

      if (isNew) {
        const { error } = await supabase.from('team_members').insert([payload]);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('team_members').update(payload).eq('id', id);
        if (error) throw error;
      }
      navigate('/admin/team');
    } catch (error) {
      console.error('Error saving team member:', error);
      const message = error?.message || 'Failed to save team member. Please check console.';
      setPhotoError(message);
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  const addSkill = () => {
    if (!skillInput.trim()) return;
    setFormData({ ...formData, skills: [...(formData.skills || []), skillInput.trim()] });
    setSkillInput('');
  };

  const removeSkill = (index) => {
    const newSkills = [...(formData.skills || [])];
    newSkills.splice(index, 1);
    setFormData({ ...formData, skills: newSkills });
  };

  return (
    <div className="admin-team-editor" style={{ width: '100%', minWidth: 0 }}>
      <div className="admin-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
          <button 
            onClick={() => navigate('/admin/team')} 
            className="admin-btn-secondary" 
            style={{ padding: '0.5rem', minWidth: '40px', minHeight: '40px' }}
            aria-label="Back to team members"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="admin-page-title">{isNew ? 'Add Team Member' : 'Edit Team Member'}</h1>
        </div>
        <button onClick={handleSave} className="admin-btn-primary" disabled={loading}>
          <Save size={18} />
          <span>{loading ? 'Saving...' : 'Save Member'}</span>
        </button>
      </div>

      <div className="admin-editor-layout">
        <div className="admin-card admin-editor-sidebar">
          <div className="admin-editor-tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`admin-editor-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              >
                <tab.icon size={18} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="admin-card admin-editor-content">
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
              <div className="admin-form-group">
                <label>Full Name</label>
                <input type="text" className="admin-input" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. John Doe" />
              </div>
              <div className="admin-form-group">
                <label>Role</label>
                <input type="text" className="admin-input" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} placeholder="e.g. Lead Designer" />
              </div>
              <div className="admin-form-group">
                <label>Department</label>
                <input type="text" className="admin-input" value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} placeholder="e.g. Web & App Development" />
              </div>
              <div className="admin-form-group">
                <label>Badge Icon</label>
                <input type="text" className="admin-input" value={formData.icon || ''} onChange={e => setFormData({...formData, icon: e.target.value})} placeholder="e.g. Crown" />
                <span style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginTop: '0.5rem', display: 'block' }}>Lucide icon name.</span>
              </div>
            </div>
          )}

          {activeTab === 'bio' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="admin-form-group">
                <label>Biography</label>
                <textarea className="admin-input" rows={6} value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} placeholder="Enter a short bio for this team member..." />
              </div>
            </div>
          )}

          {activeTab === 'skills' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="admin-form-group">
                <label>LinkedIn URL</label>
                <input type="url" className="admin-input" value={formData.linkedin_url || ''} onChange={e => setFormData({...formData, linkedin_url: e.target.value})} placeholder="https://linkedin.com/in/..." />
              </div>
              
              <div className="admin-form-group">
                <label>Skills</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                  <input 
                    type="text" 
                    className="admin-input" 
                    value={skillInput} 
                    onChange={e => setSkillInput(e.target.value)} 
                    placeholder="e.g. React.js"
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                  />
                  <button onClick={addSkill} className="admin-btn-secondary">Add</button>
                </div>
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {(formData.skills || []).map((skill, i) => (
                    <div key={i} style={{ 
                      background: 'var(--admin-bg)', border: '1px solid var(--admin-border)', 
                      padding: '0.5rem 0.75rem', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '0.5rem'
                    }}>
                      <span>{skill}</span>
                      <button onClick={() => removeSkill(i)} style={{ background: 'none', border: 'none', color: 'var(--admin-danger)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>&times;</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="admin-form-group">
                <label htmlFor="team-photo-upload">Team Member Photo</label>
                <input
                  ref={fileInputRef}
                  id="team-photo-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  onChange={handlePhotoSelect}
                  style={{ display: 'none' }}
                />

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.5rem', marginTop: '0.5rem' }}>
                  <div
                    onPointerDown={handleFramePointerDown}
                    onPointerMove={handleFramePointerMove}
                    onPointerUp={handleFramePointerUp}
                    onPointerCancel={handleFramePointerUp}
                    title={photoPreview || formData.image_url ? 'Drag inside circle to position photo' : undefined}
                    style={{
                      width: '150px',
                      height: '150px',
                      borderRadius: '50%',
                      padding: '4px',
                      background: 'linear-gradient(135deg, #262626 0%, #C0C0C0 50%, #404040 100%)',
                      boxShadow: '0 8px 20px rgba(0, 0, 0, 0.12)',
                      flexShrink: 0,
                      cursor: photoPreview || formData.image_url ? 'grab' : 'default',
                      touchAction: 'none',
                      userSelect: 'none'
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        border: '2.5px solid #FFFFFF',
                        background: 'var(--admin-bg-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {photoPreview || formData.image_url ? (
                        <img
                          src={photoPreview || parsePhotoFrame(formData.image_url).cleanUrl}
                          alt={formData.name || 'Team member preview'}
                          draggable={false}
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'block',
                            pointerEvents: 'none',
                            ...getPhotoFrameImgStyle(photoFrame)
                          }}
                          onError={(e) => {
                            e.currentTarget.src = '/assets/images/placeholder.jpg';
                            e.currentTarget.onerror = null;
                          }}
                        />
                      ) : (
                        <ImageIcon size={36} style={{ color: 'var(--admin-text-muted)' }} />
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: 'min(100%, 240px)', flex: 1 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="admin-btn-primary"
                        style={{ minHeight: '44px' }}
                      >
                        <Upload size={16} />
                        <span>{photoPreview || formData.image_url ? 'Change Photo' : 'Upload Photo'}</span>
                      </button>

                      {(photoPreview || formData.image_url) && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className="admin-btn-secondary"
                          style={{ minHeight: '44px', color: 'var(--admin-danger)' }}
                        >
                          <Trash2 size={16} />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <span style={{ fontSize: '0.82rem', color: 'var(--admin-text-muted)', lineHeight: 1.5 }}>
                      Select a JPG, PNG, WebP, or AVIF photo from your device (max 5 MB). Drag inside the circular frame or use the controls below to fit perfectly.
                    </span>

                    {photoFile && (
                      <span style={{ fontSize: '0.82rem', color: 'var(--admin-text-strong)', fontWeight: 500 }}>
                        Selected: {photoFile.name}
                      </span>
                    )}
                  </div>
                </div>

                {(photoPreview || formData.image_url) && (
                  <div
                    style={{
                      marginTop: '1.5rem',
                      padding: '1.15rem',
                      borderRadius: '12px',
                      background: 'var(--admin-bg-secondary)',
                      border: '1px solid var(--admin-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '1rem'
                    }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--admin-text-strong)' }}>
                        <Move size={15} />
                        Adjust Photo Fit in Frame
                      </span>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => setPhotoFrame((prev) => ({ ...prev, fit: 'cover', zoom: Math.max(1, prev.zoom) }))}
                          className={photoFrame.fit === 'cover' ? 'admin-btn-primary' : 'admin-btn-secondary'}
                          style={{ padding: '0.45rem 0.85rem', minHeight: '38px', fontSize: '0.8rem' }}
                        >
                          <Maximize2 size={14} />
                          <span>Fill Frame</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoFrame((prev) => ({ ...prev, fit: 'contain' }))}
                          className={photoFrame.fit === 'contain' ? 'admin-btn-primary' : 'admin-btn-secondary'}
                          style={{ padding: '0.45rem 0.85rem', minHeight: '38px', fontSize: '0.8rem' }}
                        >
                          <span>Fit Whole Photo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoFrame((prev) => ({ ...prev, x: 50, y: 18 }))}
                          className="admin-btn-secondary"
                          style={{ padding: '0.45rem 0.85rem', minHeight: '38px', fontSize: '0.8rem' }}
                        >
                          <span>Focus Face (Top)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoFrame(DEFAULT_PHOTO_FRAME)}
                          className="admin-btn-secondary"
                          style={{ padding: '0.45rem 0.85rem', minHeight: '38px', fontSize: '0.8rem' }}
                        >
                          <RotateCcw size={14} />
                          <span>Reset</span>
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem', color: 'var(--admin-text-muted)' }}>
                        <span>Zoom: <strong style={{ color: 'var(--admin-text-strong)' }}>{photoFrame.zoom.toFixed(2)}x</strong></span>
                        <input
                          type="range"
                          min={photoFrame.fit === 'contain' ? '0.75' : '1'}
                          max="2.4"
                          step="0.05"
                          value={photoFrame.zoom}
                          onChange={(e) => setPhotoFrame((prev) => ({ ...prev, zoom: Number(e.target.value) }))}
                          style={{ accentColor: '#1A1A1A', minHeight: '28px', cursor: 'pointer' }}
                        />
                      </label>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem', color: 'var(--admin-text-muted)' }}>
                        <span>Horizontal Position: <strong style={{ color: 'var(--admin-text-strong)' }}>{Math.round(photoFrame.x)}%</strong></span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="1"
                          value={photoFrame.x}
                          onChange={(e) => setPhotoFrame((prev) => ({ ...prev, x: Number(e.target.value) }))}
                          style={{ accentColor: '#1A1A1A', minHeight: '28px', cursor: 'pointer' }}
                        />
                      </label>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem', color: 'var(--admin-text-muted)' }}>
                        <span>Vertical Position: <strong style={{ color: 'var(--admin-text-strong)' }}>{Math.round(photoFrame.y)}%</strong></span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="1"
                          value={photoFrame.y}
                          onChange={(e) => setPhotoFrame((prev) => ({ ...prev, y: Number(e.target.value) }))}
                          style={{ accentColor: '#1A1A1A', minHeight: '28px', cursor: 'pointer' }}
                        />
                      </label>
                    </div>
                  </div>
                )}

                {photoError && (
                  <p style={{ color: 'var(--admin-danger)', fontSize: '0.85rem', marginTop: '0.75rem', marginBottom: 0 }}>
                    {photoError}
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'publishing' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="admin-form-group">
                <label>Status</label>
                <select className="admin-input" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
              <div className="admin-form-group">
                <label>Display Order</label>
                <input type="number" className="admin-input" value={formData.display_order} onChange={e => setFormData({...formData, display_order: parseInt(e.target.value) || 0})} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
