import React, { useEffect, useState } from 'react';
import { clearSession } from './api';
import MainLayout from './layouts/MainLayout';
import LoginPage from './pages/s00/LoginPage';

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('bm_user');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    const out = () => setUser(null);
    window.addEventListener('bm-logout', out);
    return () => window.removeEventListener('bm-logout', out);
  }, []);

  const handleLogout = () => {
    clearSession();
    setUser(null);
  };

  if (!user) {
    return <LoginPage onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <h2>Xin chào, {user.fullName}</h2>
      <p>Vai trò hiện tại: <b>{user.role}</b></p>
    </MainLayout>
  );
}

export default App;
