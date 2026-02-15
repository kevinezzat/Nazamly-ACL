import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import './index.css';
import 'react-toastify/dist/ReactToastify.css';
import App from './App.jsx';
import { getInitialTheme, applyTheme } from './hooks/useTheme';

// Ensure runtime matches the no-flicker script's selection before first render
applyTheme(getInitialTheme());
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        toastClassName="font-brand"
        bodyClassName={() => "text-sm text-black"}
        style={{
          '--toastify-color-light': '#ffffff',
          '--toastify-text-color-light': '#000000',
          '--toastify-color-progress-light': '#8B5CF6',
          '--toastify-color-success': '#8B5CF6',
          '--toastify-color-error': '#ef4444',
          '--toastify-color-warning': '#f59e0b',
          '--toastify-color-info': '#3b82f6',
        }}
      />
    </BrowserRouter>
  </StrictMode>,
);
