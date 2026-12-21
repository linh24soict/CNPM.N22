import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../App';
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

describe('App & MainLayout Render', () => {
  beforeEach(() => {
    localStorage.setItem(
      'bm_user',
      JSON.stringify({ username: 'admin', fullName: 'Admin Hệ thống', role: 'ADMIN' })
    );
  });

  it('hiển thị tên hệ thống và menu quản lý khi đã đăng nhập ADMIN', () => {
    render(<App />);
    expect(screen.getByText('BlueMoon')).toBeTruthy();
    expect(screen.getByText('BAN QUẢN LÝ & KẾ TOÁN')).toBeTruthy();
    expect(screen.getByText('Admin Hệ thống')).toBeTruthy();
  });
});
