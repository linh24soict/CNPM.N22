import React, { useState } from 'react';
import MainLayout from './layouts/MainLayout';
import LoginPage from './pages/s00/LoginPage';

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('bm_user');
    return saved ? JSON.parse(saved) : null;
  });

  const handleLogout = () => {
    localStorage.removeItem('bm_token');
    localStorage.removeItem('bm_user');
    setUser(null);
  };

  if (!user) {
    return <LoginPage onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  return (
    <MainLayout user={user} onLogout={handleLogout}>
      <h2>Xin chào, {user.fullName}</h2>
      <p>Vai trò hiện tại: <b>{user.role}</b> — Danh sách menu bên trái đã tự động lọc theo ma trận phân quyền.</p>
    </MainLayout>
  );
}

export default App;
