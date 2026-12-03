import React from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ label = 'Loading data...' }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 10, color: 'var(--text-muted)' }}>
    <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
    <span>{label}</span>
    <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
  </div>
);

export const EmptyState = ({ title = 'No records found', description = 'Try adjusting your search or filters.', action }) => (
  <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--text-muted)' }}>
    <Inbox size={36} style={{ margin: '0 auto 10px', opacity: 0.6 }} />
    <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>{title}</div>
    <div style={{ fontSize: '0.88rem', marginBottom: action ? 14 : 0 }}>{description}</div>
    {action}
  </div>
);

export const ErrorBanner = ({ message, onRetry }) => {
  if (!message) return null;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '12px 16px',
        borderRadius: 'var(--radius-sm)',
        background: 'var(--danger-bg)',
        border: '1px solid var(--danger-border)',
        color: 'var(--danger)',
        marginBottom: 16,
        fontSize: '0.88rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <AlertCircle size={18} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" className="mc-btn mc-btn-sm mc-btn-outline" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
};
