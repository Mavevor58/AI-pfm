import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { App } from './App';
import { LoginPage } from './components/Auth/LoginPage';
import { LoadingSpinner } from './components/UI/LoadingSpinner';
import { UserProvider, useUser } from './contexts/UserContext';
import { DataProvider } from './contexts/DataContext';
const AuthenticatedRoute = ({
  children
}: {
  children: React.ReactNode;
}) => {
  const {
    isAuthenticated
  } = useUser();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};
const AppRoutes = () => {
  const {
    isAuthenticated
  } = useUser();
  const [isLoading, setIsLoading] = useState(false);
  const handleLogin = () => {
    setIsLoading(true);
  };
  useEffect(() => {
    if (isLoading && isAuthenticated) {
      // Simulate loading time
      const timer = setTimeout(() => {
        setIsLoading(false);
      }, 2000); // 2 seconds loading time
      return () => clearTimeout(timer);
    }
  }, [isLoading, isAuthenticated]);
  return <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage onLogin={handleLogin} />} />
      <Route path="/*" element={<AuthenticatedRoute>
            {isLoading ? <LoadingSpinner /> : <App />}
          </AuthenticatedRoute>} />
    </Routes>;
};
export function AppRouter() {
  return <BrowserRouter>
      <DataProvider>
        <UserProvider>
          <AppRoutes />
        </UserProvider>
      </DataProvider>
    </BrowserRouter>;
}