import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './platform/AppRoutes';
import { AuthProvider } from './services/auth/context/AuthContext';

// Global look first (theme, buttons, borders), then layout, then each service's own styles.
import './styles/main.css';
import './styles/layout.css';
import './styles/marketplace.css';
import './services/auth/auth.css';
import './services/studio/studio.css';
import './services/booking/booking.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
