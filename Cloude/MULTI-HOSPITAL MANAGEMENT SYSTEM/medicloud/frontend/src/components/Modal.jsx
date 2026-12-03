import React from 'react';
import { X } from 'lucide-react';

export const Modal = ({ open, title, onClose, children, maxWidth = '580px' }) => {
  if (!open) return null;
  return (
    <div className="mc-modal-backdrop" onClick={onClose}>
      <div
        className="mc-modal"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 18,
            paddingBottom: 12,
            borderBottom: '1px solid var(--border-light)',
          }}
        >
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{title}</h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
