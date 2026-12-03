import React from 'react';

export const StatCard = ({ title, value, subtitle, icon: Icon, color = '#0066cc', bg = '#f0f7ff' }) => (
  <div className="mc-stat-card">
    <div>
      <div className="mc-stat-label">{title}</div>
      <div className="mc-stat-value">{value ?? '0'}</div>
      {subtitle && <div className="mc-stat-sub">{subtitle}</div>}
    </div>
    {Icon && (
      <div className="mc-stat-icon" style={{ background: bg, color }}>
        <Icon size={20} />
      </div>
    )}
  </div>
);
