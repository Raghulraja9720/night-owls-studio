import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, ArrowLeft, LayoutGrid, CheckCircle, Type, List, Image as ImageIcon, Upload, Trash2, Crop, Minus, Plus, RotateCcw, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import {
  DEFAULT_PHOTO_FRAME,
  parsePhotoFrame,
  buildPhotoFrameUrl,
  getPhotoFrameImgStyle,
  prepareTeamPhotoForUpload,
  prepareTeamPhotoDataUrl
} from '../../lib/imageUrlUtils';
import PhotoCropModal from '../components/PhotoCropModal';
import { ExpandingButton, TabIndicator, UndoToast } from '../../components/motion/MotionPrimitives';

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const SUPPORTED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif']);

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
  const [cropModal, setCropModal] = useState({
    isOpen: false,
    src: '',
    file: null,
    isNewFile: false,
    initialFrame: DEFAULT_PHOTO_FRAME
  });
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef('');
  const pendingUrlRef = useRef('');
  
  const [formData, setFormData] = useState({
    name: '', role: '', department: '', bio: '', image_url: '',
    icon: 'Crown', skills: [], status: 'DRAFT', display_order: 0
  });

  const [skillInput, setSkillInput] = useState('');
  const [undoItem, setUndoItem] = useState(null);
  const [totalMembersCount, setTotalMembersCount] = useState(0);
  const [autoNextOrder, setAutoNextOrder] = useState(1);
  const [saveError, setSaveError] = useState('');
  const tabsRef = useRef(null);
  const undoTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadMemberAndOrder = async () => {
      try {
        const { data: allMembers } = await supabase
          .from('team_members')
          .select('id, display_order')
          .order('display_order', { ascending: true });

        if (active && Array.isArray(allMembers)) {
          const maxOrder = allMembers.reduce((max, m) => Math.max(max, Number(m.display_order) || 0), 0);
          const nextOrder = Math.max(allMembers.length + 1, maxOrder + 1);
          setTotalMembersCount(allMembers.length);
          setAutoNextOrder(nextOrder);
          if (!id) {
            setFormData((prev) => ({ ...prev, display_order: nextOrder }));
          }
        }

        if (id) {
          const { data, error } = await supabase.from('team_members').select('*').eq('id', id).single();
          if (active && data && !error) {
            setFormData(data);
            setOriginalImageUrl(data.image_url || '');
            setPhotoFrame(parsePhotoFrame(data.image_url || ''));
          }
        }
      } catch (err) {
        console.error('Error loading team member data:', err);
      }
    };
    loadMemberAndOrder();
    return () => {
      active = false;
    };
  }, [id]);

  // Keep refs synced for reliable unmount cleanup without premature revocation
  useEffect(() => {
    previewUrlRef.current = photoPreview;
  }, [photoPreview]);

  useEffect(() => {
    pendingUrlRef.current = cropModal.isOpen && cropModal.isNewFile ? cropModal.src : '';
  }, [cropModal]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current && previewUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      if (pendingUrlRef.current && pendingUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(pendingUrlRef.current);
      }
    };
  }, []);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'bio', label: 'Biography', icon: Type },
    { id: 'skills', label: 'Skills', icon: List },
    { id: 'media', label: 'Photo', icon: ImageIcon },
    { id: 'publishing', label: 'Publishing', icon: CheckCircle }
  ];

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');

    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const isSupportedType =
      SUPPORTED_MIME_TYPES.has(file.type) ||
      ['jpg', 'jpeg', 'png', 'webp', 'avif'].includes(ext);

    if (!isSupportedType) {
      setPhotoError('Unsupported format. Please select a JPG, PNG, WebP, or AVIF image.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setPhotoError('Photo must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    const pendingUrl = URL.createObjectURL(file);
    e.target.value = '';
    setCropModal({
      isOpen: true,
      src: pendingUrl,
      file,
      isNewFile: true,
      initialFrame: DEFAULT_PHOTO_FRAME
    });
  };

  const handleOpenAdjustModal = () => {
    const activeSrc = photoPreview || parsePhotoFrame(formData.image_url).cleanUrl;
    if (!activeSrc) return;
    setPhotoError('');
    setCropModal({
      isOpen: true,
      src: activeSrc,
      file: null,
      isNewFile: false,
      initialFrame: photoFrame
    });
  };

  const handleCancelCropModal = () => {
    if (cropModal.isNewFile && cropModal.src && cropModal.src.startsWith('blob:')) {
      URL.revokeObjectURL(cropModal.src);
    }
    setCropModal({
      isOpen: false,
      src: '',
      file: null,
      isNewFile: false,
      initialFrame: DEFAULT_PHOTO_FRAME
    });
  };

  const handleApplyCropModal = (appliedFrame) => {
    if (cropModal.isNewFile && cropModal.file) {
      if (photoPreview && photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview);
      }
      setPhotoFile(cropModal.file);
      setPhotoPreview(cropModal.src);
    }
    setPhotoFrame(appliedFrame);
    setCropModal({
      isOpen: false,
      src: '',
      file: null,
      isNewFile: false,
      initialFrame: DEFAULT_PHOTO_FRAME
    });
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

  const isBucketMissingError = (err) => {
    if (!err) return false;
    const msg = String(err.message || err.error || '').toLowerCase();
    return msg.includes('bucket not found') || msg.includes('not found') || err.statusCode === '404' || err.status === 404;
  };

  const uploadTeamPhotoWithFallback = async (file, memberName) => {
    const uploadFile = await prepareTeamPhotoForUpload(file);
    const ext = (uploadFile.name.split('.').pop() || 'webp').toLowerCase().replace(/[^a-z0-9]/g, '') || 'webp';
    const safeName =
      (memberName || 'member')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'member';
    const filePath = `team/${safeName}-${Date.now()}.${ext}`;

    let { error: uploadError } = await supabase.storage
      .from('media')
      .upload(filePath, uploadFile, {
        cacheControl: '31536000',
        upsert: false
      });

    if (uploadError && isBucketMissingError(uploadError)) {
      // Attempt to provision the 'media' bucket automatically if permitted
      const { error: bucketErr } = await supabase.storage.createBucket('media', { public: true });
      if (!bucketErr) {
        const retryRes = await supabase.storage
          .from('media')
          .upload(filePath, uploadFile, {
            cacheControl: '31536000',
            upsert: false
          });
        uploadError = retryRes.error;
      }
    }

    if (!uploadError) {
      const { data: pubData } = supabase.storage.from('media').getPublicUrl(filePath);
      return { url: pubData?.publicUrl || '', filePath };
    }

    // If the 'media' storage bucket does not exist on this Supabase project,
    // encode an optimized 480px WebP Data URL so saving still succeeds cleanly.
    if (isBucketMissingError(uploadError)) {
      const dataUrl = await prepareTeamPhotoDataUrl(file, 480);
      if (dataUrl) {
        return { url: dataUrl, filePath: null };
      }
    }

    throw uploadError;
  };

  const handleSave = async () => {
    setLoading(true);
    setPhotoError('');
    setSaveError('');
    try {
      if (!formData.name?.trim()) {
        setActiveTab('overview');
        throw new Error('Full Name is required.');
      }
      if (!formData.role?.trim()) {
        setActiveTab('overview');
        throw new Error('Role is required.');
      }

      const payload = {
        name: formData.name.trim(),
        role: formData.role.trim(),
        department: formData.department?.trim() || '',
        bio: formData.bio || '',
        image_url: formData.image_url || '',
        icon: formData.icon?.trim() || 'Crown',
        skills: Array.isArray(formData.skills) ? formData.skills : [],
        status: formData.status || 'DRAFT',
        display_order: parseInt(formData.display_order, 10) || 1,
        updated_at: new Date().toISOString()
      };
      const oldStoragePath = extractTeamStoragePath(originalImageUrl);

      if (photoFile) {
        const { url: uploadedUrl, filePath } = await uploadTeamPhotoWithFallback(photoFile, payload.name);
        payload.image_url = uploadedUrl ? buildPhotoFrameUrl(uploadedUrl, photoFrame) : '';

        if (oldStoragePath && filePath && oldStoragePath !== filePath) {
          await supabase.storage.from('media').remove([oldStoragePath]).catch(() => {});
        }
      } else if (payload.image_url) {
        payload.image_url = buildPhotoFrameUrl(payload.image_url, photoFrame);
      } else if (oldStoragePath) {
        await supabase.storage.from('media').remove([oldStoragePath]).catch(() => {});
      }

      // Automatic + manual conflict-free display_order management (1..N)
      const { data: allRows, error: listErr } = await supabase
        .from('team_members')
        .select('id, display_order, created_at')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (listErr) throw listErr;

      const others = (allRows || []).filter((row) => isNew || row.id !== id);
      const maxSlots = others.length + 1;
      const requestedRaw = parseInt(payload.display_order, 10);
      const targetOrder = Number.isFinite(requestedRaw)
        ? Math.min(maxSlots, Math.max(1, requestedRaw))
        : maxSlots;

      const placeholder = { id: '__CURRENT__', isCurrent: true };
      const reordered = [...others];
      reordered.splice(targetOrder - 1, 0, placeholder);

      const shiftedUpdates = [];
      reordered.forEach((row, idx) => {
        const nextOrder = idx + 1;
        if (!row.isCurrent && Number(row.display_order) !== nextOrder) {
          shiftedUpdates.push(
            supabase.from('team_members').update({ display_order: nextOrder }).eq('id', row.id)
          );
        }
      });

      if (shiftedUpdates.length > 0) {
        const shiftResults = await Promise.all(shiftedUpdates);
        const shiftErr = shiftResults.find((r) => r.error)?.error;
        if (shiftErr) throw shiftErr;
      }

      payload.display_order = targetOrder;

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
      setSaveError(message);
      setPhotoError(message);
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
    const [removed] = newSkills.splice(index, 1);
    setFormData({ ...formData, skills: newSkills });
    if (removed) {
      setUndoItem({ value: removed, index });
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      undoTimerRef.current = setTimeout(() => setUndoItem(null), 6000);
    }
  };

  const handleUndoSkill = () => {
    if (!undoItem) return;
    setFormData((prev) => {
      const current = [...(prev.skills || [])];
      if (current.includes(undoItem.value)) return prev;
      const targetIdx = Math.min(Math.max(0, undoItem.index), current.length);
      current.splice(targetIdx, 0, undoItem.value);
      return { ...prev, skills: current };
    });
    setUndoItem(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  };

  const maxOrderBound = isNew ? Math.max(1, totalMembersCount + 1) : Math.max(1, totalMembersCount || 1);
  const adjustOrder = (delta) => {
    setFormData((prev) => {
      const current = parseInt(prev.display_order, 10) || 1;
      const next = Math.min(maxOrderBound, Math.max(1, current + delta));
      return { ...prev, display_order: next };
    });
  };

  return (
    <div className="admin-team-editor" style={{ width: '100%', minWidth: 0 }}>
      <div className="admin-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
          <ExpandingButton
            type="button"
            onClick={() => navigate('/admin/team')}
            className="admin-btn-secondary"
            style={{ padding: '0.5rem 0.65rem', minWidth: '40px', minHeight: '40px' }}
            icon={<ArrowLeft size={18} />}
            label="Back"
            aria-label="Back to team members"
          />
          <h1 className="admin-page-title">{isNew ? 'Add Team Member' : 'Edit Team Member'}</h1>
        </div>
        <button onClick={handleSave} className="admin-btn-primary" disabled={loading}>
          <Save size={18} />
          <span>{loading ? 'Saving...' : 'Save Member'}</span>
        </button>
      </div>

      {saveError && (
        <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.85rem 1.1rem', marginBottom: '1.25rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#dc2626', fontSize: '0.88rem', fontWeight: 500 }}>
          <AlertCircle size={17} style={{ flexShrink: 0 }} />
          <span>{saveError}</span>
        </div>
      )}

      <div className="admin-editor-layout">
        <div className="admin-card admin-editor-sidebar">
          <div ref={tabsRef} className="admin-editor-tabs motion-tablist has-tab-indicator" role="tablist" aria-label="Team member editor sections">
            <TabIndicator listRef={tabsRef} activeKey={activeTab} mode="pill" variantClass="motion-tab-indicator-sidebar" />
            {tabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                data-tab-active={activeTab === tab.id}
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
              <div className="admin-form-group">
                <label htmlFor="overview-display-order">Display Order (Auto &amp; Manual)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    onClick={() => adjustOrder(-1)}
                    disabled={(parseInt(formData.display_order, 10) || 1) <= 1}
                    style={{ padding: '0.5rem', minWidth: '42px', minHeight: '42px' }}
                    aria-label="Decrease display order"
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    id="overview-display-order"
                    type="number"
                    min="1"
                    max={maxOrderBound}
                    className="admin-input"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value, 10) || 1 })}
                    style={{ width: '100px', textAlign: 'center', fontWeight: 600 }}
                  />
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    onClick={() => adjustOrder(1)}
                    disabled={(parseInt(formData.display_order, 10) || 1) >= maxOrderBound}
                    style={{ padding: '0.5rem', minWidth: '42px', minHeight: '42px' }}
                    aria-label="Increase display order"
                  >
                    <Plus size={16} />
                  </button>
                  {isNew && (
                    <button
                      type="button"
                      className="admin-btn-secondary"
                      onClick={() => setFormData({ ...formData, display_order: autoNextOrder })}
                      style={{ minHeight: '42px', fontSize: '0.82rem' }}
                    >
                      <RotateCcw size={14} />
                      <span>Auto (#{autoNextOrder})</span>
                    </button>
                  )}
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginTop: '0.35rem', display: 'block' }}>
                  {isNew
                    ? `Automatically assigned position #${autoNextOrder} (${totalMembersCount} existing). Adjust manually anytime — other members shift automatically.`
                    : `Position within ${maxOrderBound} team members. Changing this automatically shifts other members up or down.`}
                </span>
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

                <div className="admin-photo-upload-row">
                  <div className="admin-photo-preview-ring">
                    <div className="admin-photo-preview-clip">
                      {photoPreview || formData.image_url ? (
                        <img
                          src={photoPreview || parsePhotoFrame(formData.image_url).cleanUrl}
                          alt={formData.name || 'Team member preview'}
                          draggable={false}
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'block',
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

                  <div className="admin-photo-upload-meta">
                    <div className="admin-photo-action-buttons">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="admin-btn-primary"
                      >
                        <Upload size={16} />
                        <span>{photoPreview || formData.image_url ? 'Change Photo' : 'Upload Photo'}</span>
                      </button>

                      {(photoPreview || formData.image_url) && (
                        <>
                          <button
                            type="button"
                            onClick={handleOpenAdjustModal}
                            className="admin-btn-secondary"
                          >
                            <Crop size={16} />
                            <span>Adjust Photo</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleRemovePhoto}
                            className="admin-btn-secondary"
                            style={{ color: 'var(--admin-danger)' }}
                          >
                            <Trash2 size={16} />
                            <span>Remove</span>
                          </button>
                        </>
                      )}
                    </div>

                    <span style={{ fontSize: '0.82rem', color: 'var(--admin-text-muted)', lineHeight: 1.5 }}>
                      Select a JPG, PNG, WebP, or AVIF photo from your device (max 5 MB). A cropping popup will open immediately to adjust position and zoom.
                    </span>

                    {photoFile && (
                      <span className="admin-photo-filename">
                        Ready to save: {photoFile.name}
                      </span>
                    )}
                  </div>
                </div>

                {photoError && (
                  <p style={{ color: 'var(--admin-danger)', fontSize: '0.85rem', marginTop: '0.75rem', marginBottom: 0 }}>
                    {photoError}
                  </p>
                )}

                <div className="admin-form-group" style={{ marginTop: '1.25rem' }}>
                  <label htmlFor="team-photo-url-fallback">Or Paste Public Photo URL (Optional)</label>
                  <input
                    id="team-photo-url-fallback"
                    type="text"
                    className="admin-input"
                    value={formData.image_url?.startsWith('data:') ? '' : (formData.image_url || '')}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPhotoFile(null);
                      setPhotoPreview('');
                      setFormData((prev) => ({ ...prev, image_url: val }));
                      setPhotoFrame(parsePhotoFrame(val));
                    }}
                    placeholder="https://... or /assets/images/member.jpg"
                  />
                </div>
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
                <label htmlFor="publishing-display-order">Display Order</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    onClick={() => adjustOrder(-1)}
                    disabled={(parseInt(formData.display_order, 10) || 1) <= 1}
                    style={{ padding: '0.5rem', minWidth: '42px', minHeight: '42px' }}
                    aria-label="Decrease display order"
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    id="publishing-display-order"
                    type="number"
                    min="1"
                    max={maxOrderBound}
                    className="admin-input"
                    value={formData.display_order}
                    onChange={e => setFormData({...formData, display_order: parseInt(e.target.value, 10) || 1})}
                    style={{ width: '100px', textAlign: 'center', fontWeight: 600 }}
                  />
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    onClick={() => adjustOrder(1)}
                    disabled={(parseInt(formData.display_order, 10) || 1) >= maxOrderBound}
                    style={{ padding: '0.5rem', minWidth: '42px', minHeight: '42px' }}
                    aria-label="Increase display order"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginTop: '0.35rem', display: 'block' }}>
                  Automatically keeps positions 1–{maxOrderBound} unique when saving.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <PhotoCropModal
        isOpen={cropModal.isOpen}
        imageSrc={cropModal.src}
        initialFrame={cropModal.initialFrame}
        onApply={handleApplyCropModal}
        onCancel={handleCancelCropModal}
      />
      <UndoToast
        message={undoItem ? `Removed skill "${undoItem.value}".` : ''}
        onUndo={handleUndoSkill}
        onDismiss={() => setUndoItem(null)}
      />
    </div>
  );
}
