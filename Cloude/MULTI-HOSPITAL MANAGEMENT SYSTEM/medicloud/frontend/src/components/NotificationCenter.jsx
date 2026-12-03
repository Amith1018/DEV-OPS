import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationService } from '../services/notificationService';

export const NotificationCenter = () => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    try {
      const res = await notificationService.list({ per_page: 10 });
      setItems(res.items || []);
      setUnread(res.unread_count || 0);
    } catch {
      // Ignore silent polling failures
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 45000);
    return () => clearInterval(timer);
  }, [load]);

  const handleMarkRead = async (id) => {
    await notificationService.markRead(id);
    load();
  };

  const handleMarkAll = async () => {
    await notificationService.markAllRead();
    load();
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        className="mc-btn mc-btn-outline mc-btn-sm"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) load();
        }}
        aria-label="Notifications"
        style={{ position: 'relative' }}
      >
        <Bell size={17} />
        {unread > 0 && (
          <span
            style={{
              background: 'var(--danger)',
              color: '#fff',
              borderRadius: '9999px',
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '1px 6px',
            }}
          >
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 8px)',
            width: 340,
            maxHeight: 420,
            overflowY: 'auto',
            background: '#fff',
            border: '1px solid var(--border-light)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 60,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 14px',
              borderBottom: '1px solid var(--border-light)',
            }}
          >
            <strong style={{ fontSize: '0.9rem' }}>Notifications</strong>
            {unread > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary)',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No notifications yet.
            </div>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                onClick={() => !n.is_read && handleMarkRead(n.id)}
                style={{
                  padding: '12px 14px',
                  borderBottom: '1px solid var(--border-light)',
                  background: n.is_read ? '#fff' : '#f0f7ff',
                  cursor: n.is_read ? 'default' : 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700 }}>
                  <span>{n.title}</span>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500, fontSize: '0.74rem' }}>
                    {n.time_ago}
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 3 }}>{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
