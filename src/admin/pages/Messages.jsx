import React, { useEffect, useState, useRef } from 'react';
import { Mail, Search, Trash2, Archive, MailOpen, User, X, Plus, ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useFlipList } from '../../lib/motion';
import { ExpandingButton, TabIndicator } from '../../components/motion/MotionPrimitives';

export default function Messages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [exitingId, setExitingId] = useState(null);
  const filterTabsRef = useRef(null);
  const listRef = useRef(null);
  const exitTimerRef = useRef(null);
  
  // Compose state
  const [isComposing, setIsComposing] = useState(false);
  const [composeData, setComposeData] = useState({ title: '', body: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchMessages();
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, []);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('internal_messages')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (error) {
        if (error.code === '42P01') {
          console.warn('internal_messages table missing. Please run add_messages_table.sql');
        } else {
          throw error;
        }
      }
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, newStatus, e) => {
    if (e) e.stopPropagation();
    try {
      await supabase.from('internal_messages').update({ status: newStatus }).eq('id', id);
      setMessages(messages.map(m => m.id === id ? { ...m, status: newStatus } : m));
      if (selectedMessage && selectedMessage.id === id) {
        setSelectedMessage({ ...selectedMessage, status: newStatus });
      }
    } catch (error) {
      console.error('Error updating message status:', error);
    }
  };

  const deleteMessage = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Are you sure you want to permanently delete this message?')) return;
    try {
      const { error } = await supabase.from('internal_messages').delete().eq('id', id);
      if (error) throw error;
      setExitingId(id);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      exitTimerRef.current = setTimeout(() => {
        setMessages((prev) => prev.filter((m) => m.id !== id));
        setExitingId(null);
        if (selectedMessage && selectedMessage.id === id) setSelectedMessage(null);
      }, 220);
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from('internal_messages').insert([{
        sender_email: user?.email || 'Admin',
        title: composeData.title,
        body: composeData.body,
        status: 'UNREAD'
      }]);
      
      if (error) throw error;
      
      setIsComposing(false);
      setComposeData({ title: '', body: '' });
      fetchMessages();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleOpenMessage = (msg) => {
    setSelectedMessage(msg);
    if (msg.status === 'UNREAD') {
      updateStatus(msg.id, 'READ');
    }
  };

  const filteredMessages = messages.filter(m => {
    const matchesSearch = 
      m.title.toLowerCase().includes(search.toLowerCase()) || 
      m.body.toLowerCase().includes(search.toLowerCase()) ||
      m.sender_email.toLowerCase().includes(search.toLowerCase());
    
    if (filter === 'ALL') return matchesSearch && m.status !== 'ARCHIVED';
    return matchesSearch && m.status === filter;
  });

  const messageKeys = filteredMessages.map((m) => m.id).join('|');
  useFlipList(listRef, messageKeys);

  return (
    <div className="admin-work-page" style={{ position: 'relative' }}>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Internal Team Messages</h1>
        <button className="admin-btn-primary" onClick={() => setIsComposing(true)}>
          <Plus size={18} /> Compose
        </button>
      </div>

      <div className="admin-messages-layout">
        
        {/* Left Sidebar: List */}
        <div className={`admin-messages-list-pane ${selectedMessage ? 'hidden-on-mobile' : ''}`}>
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--admin-border)' }}>
            <div className="admin-search-box" style={{ position: 'relative', marginBottom: '1rem', width: '100%' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
              <input 
                type="text" 
                className="admin-input" 
                placeholder="Search messages..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.25rem', width: '100%', fontSize: '0.85rem' }}
              />
            </div>
            
            <div ref={filterTabsRef} className="motion-tablist has-tab-indicator" role="tablist" aria-label="Message folder filter" style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
              <TabIndicator listRef={filterTabsRef} activeKey={filter} mode="pill" variantClass="motion-tab-indicator-segment" />
              <button 
                type="button"
                role="tab"
                aria-selected={filter === 'ALL'}
                data-tab-active={filter === 'ALL'}
                onClick={() => setFilter('ALL')}
                className={`admin-segment-btn ${filter === 'ALL' ? 'active' : ''}`}
                style={{ flex: 1, padding: '0.5rem 0.25rem', fontSize: '0.75rem', fontWeight: 600, borderRadius: '6px', border: '1px solid transparent', background: 'transparent', color: filter === 'ALL' ? '#FFFFFF' : 'var(--admin-text-muted)', cursor: 'pointer', minHeight: '36px' }}
              >
                Inbox
              </button>
              <button 
                type="button"
                role="tab"
                aria-selected={filter === 'UNREAD'}
                data-tab-active={filter === 'UNREAD'}
                onClick={() => setFilter('UNREAD')}
                className={`admin-segment-btn ${filter === 'UNREAD' ? 'active' : ''}`}
                style={{ flex: 1, padding: '0.5rem 0.25rem', fontSize: '0.75rem', fontWeight: 600, borderRadius: '6px', border: '1px solid transparent', background: 'transparent', color: filter === 'UNREAD' ? '#FFFFFF' : 'var(--admin-text-muted)', cursor: 'pointer', minHeight: '36px' }}
              >
                Unread
              </button>
              <button 
                type="button"
                role="tab"
                aria-selected={filter === 'ARCHIVED'}
                data-tab-active={filter === 'ARCHIVED'}
                onClick={() => setFilter('ARCHIVED')}
                className={`admin-segment-btn ${filter === 'ARCHIVED' ? 'active' : ''}`}
                style={{ flex: 1, padding: '0.5rem 0.25rem', fontSize: '0.75rem', fontWeight: 600, borderRadius: '6px', border: '1px solid transparent', background: 'transparent', color: filter === 'ARCHIVED' ? '#FFFFFF' : 'var(--admin-text-muted)', cursor: 'pointer', minHeight: '36px' }}
              >
                Archive
              </button>
            </div>
          </div>

          <div ref={listRef} style={{ flex: 1, overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>Loading...</div>
            ) : filteredMessages.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>No messages found.</div>
            ) : (
              filteredMessages.map(msg => (
                <div 
                  key={msg.id}
                  data-flip-id={msg.id}
                  className={exitingId === msg.id ? 'motion-item-exiting' : undefined}
                  onClick={() => handleOpenMessage(msg)}
                  style={{ 
                    padding: '1rem', 
                    borderBottom: '1px solid var(--admin-border)',
                    cursor: 'pointer',
                    background: selectedMessage?.id === msg.id ? 'var(--admin-surface)' : msg.status === 'UNREAD' ? '#fffbeb' : 'transparent',
                    borderLeft: msg.status === 'UNREAD' ? '3px solid var(--admin-warning)' : '3px solid transparent'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: msg.status === 'UNREAD' ? 600 : 500, color: 'var(--admin-text-strong)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {msg.sender_email.split('@')[0]}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)', flexShrink: 0, marginLeft: '0.5rem' }}>
                      {new Date(msg.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: msg.status === 'UNREAD' ? 'var(--admin-text-strong)' : 'var(--admin-text-secondary)', fontWeight: msg.status === 'UNREAD' ? 600 : 500, marginBottom: '0.25rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {msg.title}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {msg.body}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Content: Message View */}
        <div className={`admin-messages-view-pane ${!selectedMessage ? 'hidden-on-mobile' : ''}`}>
          {selectedMessage ? (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}>
              {/* Message Header */}
              <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--admin-border)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button 
                    onClick={() => setSelectedMessage(null)} 
                    className="admin-btn-secondary" 
                    style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', minHeight: '36px' }}
                  >
                    <ArrowLeft size={16} /> Back to Messages
                  </button>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {selectedMessage.status !== 'UNREAD' && (
                      <ExpandingButton
                        type="button"
                        onClick={(e) => updateStatus(selectedMessage.id, 'UNREAD', e)}
                        className="admin-btn-secondary"
                        style={{ padding: '0.5rem 0.65rem', minWidth: '40px', minHeight: '40px' }}
                        icon={<Mail size={16} />}
                        label="Unread"
                        aria-label="Mark Unread"
                      />
                    )}
                    {selectedMessage.status !== 'ARCHIVED' && (
                      <ExpandingButton
                        type="button"
                        onClick={(e) => updateStatus(selectedMessage.id, 'ARCHIVED', e)}
                        className="admin-btn-secondary"
                        style={{ padding: '0.5rem 0.65rem', minWidth: '40px', minHeight: '40px' }}
                        icon={<Archive size={16} />}
                        label="Archive"
                        aria-label="Archive"
                      />
                    )}
                    <ExpandingButton
                      type="button"
                      onClick={(e) => deleteMessage(selectedMessage.id, e)}
                      className="admin-btn-secondary"
                      style={{ padding: '0.5rem 0.65rem', minWidth: '40px', minHeight: '40px', color: 'var(--admin-danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                      icon={<Trash2 size={16} />}
                      label="Delete"
                      aria-label="Delete message"
                    />
                  </div>
                </div>

                <div>
                  <h2 style={{ fontSize: '1.25rem', color: 'var(--admin-text-strong)', margin: '0 0 0.75rem 0', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                    {selectedMessage.title}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--admin-bg-secondary)', border: '1px solid var(--admin-border-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--admin-text-strong)', flexShrink: 0 }}>
                      <User size={16} />
                    </div>
                    <div style={{ minWidth: 0, overflow: 'hidden' }}>
                      <div style={{ fontSize: '0.9rem', color: 'var(--admin-text-strong)', fontWeight: 600, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                        {selectedMessage.sender_email}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                        {new Date(selectedMessage.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Message Body */}
              <div style={{ padding: '1.5rem', flex: 1, overflowY: 'auto', color: 'var(--admin-text)', lineHeight: '1.6', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                {selectedMessage.body}
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--admin-text-muted)', padding: '3rem 1rem' }}>
              <MailOpen size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
              <p style={{ textAlign: 'center' }}>Select a message to read</p>
            </div>
          )}
        </div>
      </div>

      {/* Compose Modal */}
      {isComposing && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-card" style={{ maxWidth: '600px' }}>
            <button 
              onClick={() => setIsComposing(false)} 
              aria-label="Close compose modal"
              style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'var(--admin-text-muted)', cursor: 'pointer', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={22} />
            </button>
            
            <h2 style={{ fontSize: '1.25rem', color: 'var(--admin-text-strong)', margin: 0 }}>New Team Message</h2>
            
            <form onSubmit={handleSendMessage} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="admin-form-group">
                <label>Subject</label>
                <input 
                  type="text" 
                  className="admin-input" 
                  value={composeData.title}
                  onChange={e => setComposeData({...composeData, title: e.target.value})}
                  required
                  placeholder="Message subject..."
                />
              </div>
              
              <div className="admin-form-group">
                <label>Message</label>
                <textarea 
                  className="admin-input" 
                  rows="6"
                  value={composeData.body}
                  onChange={e => setComposeData({...composeData, body: e.target.value})}
                  required
                  placeholder="Type your message here..."
                />
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" className="admin-btn-secondary" onClick={() => setIsComposing(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-btn-primary" disabled={sending}>
                  {sending ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
