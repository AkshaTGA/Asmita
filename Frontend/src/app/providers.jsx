import React from 'react';
import { AuthProvider } from '../features/auth/AuthContext';

export default function Providers({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
