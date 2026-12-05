import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AIChatProvider } from './context/AIChatContext';
import { AppHeaderProvider } from './context/AppHeaderContext';
import { appRouter } from './app/router';

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <AIChatProvider>
            <AppHeaderProvider>
              <RouterProvider router={appRouter} />
            </AppHeaderProvider>
          </AIChatProvider>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
