import React from 'react';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';

export const PublicLayout = ({ children }) => (
  <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
    <PublicNavbar />
    <main style={{ flex: 1 }}>{children}</main>
    <PublicFooter />
  </div>
);
