import React, { useEffect, useState, useRef } from 'react';
import { Search, Mail, Trash2, CheckCircle, X, PlayCircle, Archive } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useFlipList } from '../../lib/motion';
import { AnimatedNumber, ExpandingButton } from '../../components/motion/MotionPrimitives';
import { useAdminCollection } from '../hooks/useAdminCollection';
import SortableHeader from '../components/SortableHeader';

export default function Inquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const tbodyRef = useRef(null);

  useEffect(() => {
    fetchInquiries();
  }, []);

  const fetchInquiries = async () => {
    try {
      const { data, error } = await supabase
        .from('inquiries')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInquiries(data || []);
    } catch (error) {
      console.error('Error fetching inquiries:', error);
    } finally {
      setLoading(false);
    }
  };

  const {
    sortBy,
    sortDir,
    toggleSort,
    getSortedItems,
    deletingId,
    exitingId,
    confirmAndDelete
  } = useAdminCollection({
    tableName: null,
    items: inquiries,
    setItems: setInquiries,
    defaultSort: 'created_at'
  });

  const updateStatus = async (id, newStatus) => {
    if (updatingStatus) return;
    setUpdatingStatus(true);
    try {
      const { error } = await supabase.from('inquiries').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
      setInquiries((prev) => prev.map((inq) => (inq.id === id ? { ...inq, status: newStatus } : inq)));
      if (selectedInquiry && selectedInquiry.id === id) {
        setSelectedInquiry({ ...selectedInquiry, status: newStatus });
      }
    } catch (error) {
      console.error('Error updating inquiry status:', error);
      alert('Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const saveNotes = async () => {
    if (!selectedInquiry || savingNotes) return;
    setSavingNotes(true);
    try {
      const { error } = await supabase.from('inquiries').update({ internal_notes: notes }).eq('id', selectedInquiry.id);
      if (error) throw error;
      setSelectedInquiry({ ...selectedInquiry, internal_notes: notes });
      setInquiries((prev) => prev.map((inq) => (inq.id === selectedInquiry.id ? { ...inq, internal_notes: notes } : inq)));
    } catch (error) {
      console.error('Error saving notes:', error);
      alert('Failed to save notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  const deleteInquiry = (id) => {
    confirmAndDelete({
      id,
      confirmMessage: 'Are you sure you want to permanently delete this inquiry?',
      performDelete: async () => {
        const { error } = await supabase.from('inquiries').delete().eq('id', id);
        if (error) throw error;
      },
      onAfterRemove: () => {
        if (selectedInquiry && selectedInquiry.id === id) {
          setSelectedInquiry(null);
        }
      }
    });
  };

  const filteredInquiries = getSortedItems(
    inquiries.filter((i) => {
      const matchesSearch =
        i.name?.toLowerCase().includes(search.toLowerCase()) ||
        i.email?.toLowerCase().includes(search.toLowerCase()) ||
        i.company?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'ALL' || i.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
  );
  const flipKey = filteredInquiries.map((i) => i.id).join('|');
  useFlipList(tbodyRef, flipKey);

  const newInquiriesCount = inquiries.filter((i) => i.status === 'NEW').length;

  const getStatusColor = (status) => {
    switch (status) {
      case 'NEW': return { bg: '#fffbeb', color: 'var(--admin-warning)' };
      case 'CONTACTED': return { bg: 'var(--admin-bg-secondary)', color: 'var(--admin-text-strong)' };
      case 'IN_PROGRESS': return { bg: '#f0fdf4', color: 'var(--admin-success)' };
      case 'CONVERTED': return { bg: '#1A1A1A', color: '#FFFFFF' };
      case 'CLOSED': return { bg: 'var(--admin-bg-secondary)', color: 'var(--admin-text-muted)' };
      default: return { bg: 'var(--admin-bg-secondary)', color: 'var(--admin-text-muted)' };
    }
  };

  return (
    <div className="admin-inquiries-page" style={{ position: 'relative', width: '100%', minWidth: 0 }}>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Client Inquiries</h1>
        <div style={{ color: 'var(--admin-text-muted)', fontSize: '0.9rem' }}>
          <AnimatedNumber value={newInquiriesCount} /> New Inquiries
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-table-toolbar">
          <div className="admin-search-box" style={{ position: 'relative', flex: 1, minWidth: 'min(100%, 220px)' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="admin-input" 
              placeholder="Search by name, email, or company..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.5rem', width: '100%' }}
            />
          </div>
          <select 
            className="admin-input" 
            value={statusFilter} 
            onChange={e => setStatusFilter(e.target.value)}
            style={{ width: 'auto', minWidth: '130px', flexShrink: 0 }}
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="CONVERTED">Converted</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        <div className="admin-table-container">
          <table style={{ width: '100%', minWidth: '600px', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--admin-border)' }}>
                <SortableHeader label="Date" field="created_at" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <SortableHeader label="Client" field="name" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <SortableHeader label="Service" field="service" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <SortableHeader label="Status" field="status" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                <th style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)', fontWeight: 500, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody ref={tbodyRef}>
              {loading ? (
                <tr>
                  <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>Loading inquiries...</td>
                </tr>
              ) : filteredInquiries.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>No inquiries found.</td>
                </tr>
              ) : (
                filteredInquiries.map(inquiry => (
                  <tr 
                    key={inquiry.id}
                    data-flip-id={inquiry.id}
                    className={`${deletingId === inquiry.id ? 'motion-item-deleting' : ''} ${exitingId === inquiry.id ? 'motion-item-exiting' : ''}`}
                    style={{ 
                      borderBottom: '1px solid rgba(255,255,255,0.05)',
                      background: selectedInquiry?.id === inquiry.id ? 'rgba(255,255,255,0.02)' : 'transparent',
                      cursor: 'pointer',
                      transition: 'background 0.2s'
                    }}
                    onClick={() => { setSelectedInquiry(inquiry); setNotes(inquiry.internal_notes || ''); }}
                  >
                    <td style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(inquiry.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '0.875rem 1rem' }}>
                      <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {inquiry.status === 'NEW' && <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--admin-warning)', display: 'inline-block', flexShrink: 0 }}></span>}
                        <span>{inquiry.name}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>{inquiry.company || 'Individual'}</div>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)' }}>{inquiry.service}</td>
                    <td style={{ padding: '0.875rem 1rem' }}>
                      <span style={{ 
                        padding: '0.25rem 0.65rem', 
                        borderRadius: '999px', 
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        background: getStatusColor(inquiry.status).bg,
                        color: getStatusColor(inquiry.status).color,
                        whiteSpace: 'nowrap'
                      }}>
                        {inquiry.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        <ExpandingButton
                          as="a"
                          href={`mailto:${inquiry.email}`}
                          className="admin-btn-secondary"
                          style={{ padding: '0.45rem 0.6rem', minHeight: '36px' }}
                          icon={<Mail size={16} />}
                          label="Email"
                          aria-label="Reply via email"
                        />
                        <ExpandingButton
                          type="button"
                          onClick={() => deleteInquiry(inquiry.id)}
                          disabled={deletingId === inquiry.id}
                          className="admin-btn-secondary"
                          style={{ padding: '0.45rem 0.6rem', minHeight: '36px', borderColor: 'rgba(239, 68, 68, 0.2)', color: 'var(--admin-danger)' }}
                          icon={<Trash2 size={16} />}
                          label="Delete"
                          aria-label="Delete inquiry"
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

      {/* Detail Modal Overlay */}
      {selectedInquiry && (
        <div className="admin-modal-overlay" onClick={() => setSelectedInquiry(null)}>
          <div className="admin-modal-card" onClick={e => e.stopPropagation()}>
            
            <button 
              onClick={() => setSelectedInquiry(null)} 
              style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'var(--admin-text-muted)', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '44px', minHeight: '44px' }}
              aria-label="Close inquiry details modal"
            >
              <X size={22} />
            </button>

            <div style={{ paddingRight: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                <h2 style={{ color: 'var(--admin-text-strong)', margin: 0, fontSize: '1.35rem', wordBreak: 'break-word' }}>{selectedInquiry.name}</h2>
                <span style={{ 
                  padding: '0.25rem 0.65rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600,
                  background: getStatusColor(selectedInquiry.status).bg, color: getStatusColor(selectedInquiry.status).color
                }}>
                  {selectedInquiry.status.replace('_', ' ')}
                </span>
              </div>
              <p style={{ color: 'var(--admin-text-muted)', margin: 0, fontSize: '0.85rem' }}>
                Submitted on {new Date(selectedInquiry.created_at).toLocaleString()}
              </p>
            </div>

            <div className="admin-modal-grid">
              <div style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginBottom: '0.25rem' }}>Email Address</span>
                <a href={`mailto:${selectedInquiry.email}`} style={{ color: 'var(--admin-text-strong)', fontWeight: 600, textDecoration: 'none', wordBreak: 'break-all', overflowWrap: 'anywhere' }}>{selectedInquiry.email}</a>
              </div>
              <div style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginBottom: '0.25rem' }}>Phone / WhatsApp</span>
                <span style={{ color: 'var(--admin-text-strong)', fontWeight: 600, wordBreak: 'break-word' }}>{selectedInquiry.phone || 'Not provided'}</span>
              </div>
              <div style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginBottom: '0.25rem' }}>Company / Website</span>
                <span style={{ color: 'var(--admin-text-strong)', fontWeight: 600, wordBreak: 'break-word' }}>{selectedInquiry.company || 'Not provided'}</span>
              </div>
              <div style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginBottom: '0.25rem' }}>Service Required</span>
                <span style={{ color: 'var(--admin-text-strong)', fontWeight: 600, wordBreak: 'break-word' }}>{selectedInquiry.service}</span>
              </div>
            </div>

            <div style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Project Overview</span>
              <div style={{ background: 'var(--admin-bg)', border: '1px solid var(--admin-border)', padding: '1.25rem', borderRadius: '8px', color: 'var(--admin-text-strong)', lineHeight: '1.6', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {selectedInquiry.message || 'No additional details provided.'}
              </div>
            </div>

            <div>
              <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Internal Admin Notes</span>
              <textarea 
                className="admin-input" 
                rows="3" 
                value={notes} 
                onChange={e => setNotes(e.target.value)}
                placeholder="Add private notes about this inquiry..."
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button className="admin-btn-secondary" onClick={saveNotes} disabled={savingNotes}>
                  {savingNotes ? 'Saving...' : 'Save Notes'}
                </button>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {selectedInquiry.status === 'NEW' && (
                <button className="admin-btn-secondary" disabled={updatingStatus} onClick={() => updateStatus(selectedInquiry.id, 'CONTACTED')}>
                  <Mail size={16} /> <span>Mark as Contacted</span>
                </button>
              )}
              {['NEW', 'CONTACTED'].includes(selectedInquiry.status) && (
                <button className="admin-btn-secondary" disabled={updatingStatus} onClick={() => updateStatus(selectedInquiry.id, 'IN_PROGRESS')} style={{ color: 'var(--admin-success)', borderColor: '#bbf7d0' }}>
                  <PlayCircle size={16} /> <span>Mark In Progress</span>
                </button>
              )}
              {selectedInquiry.status === 'IN_PROGRESS' && (
                <button className="admin-btn-secondary" disabled={updatingStatus} onClick={() => updateStatus(selectedInquiry.id, 'CONVERTED')} style={{ color: 'var(--admin-text-strong)', borderColor: 'var(--admin-border-strong)' }}>
                  <CheckCircle size={16} /> <span>Mark Converted</span>
                </button>
              )}
              {selectedInquiry.status !== 'CLOSED' && (
                <button className="admin-btn-secondary" disabled={updatingStatus} onClick={() => updateStatus(selectedInquiry.id, 'CLOSED')}>
                  <Archive size={16} /> <span>Close Inquiry</span>
                </button>
              )}
              <button className="admin-btn-secondary" disabled={deletingId === selectedInquiry.id} onClick={() => deleteInquiry(selectedInquiry.id)} style={{ color: 'var(--admin-danger)', borderColor: 'rgba(239, 68, 68, 0.2)', marginLeft: 'auto' }}>
                <Trash2 size={16} /> <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
