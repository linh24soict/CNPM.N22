import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../App';

global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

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

describe('Luồng S00 - Đăng nhập & Phân quyền RBAC', () => {
  beforeEach(() => {
    localStorage.clear();
    global.fetch = vi.fn(async (url) => ({
      ok: true,
      status: 200,
      json: async () => ({
        data: url.endsWith('/auth/login')
          ? { accessToken: 'a', refreshToken: 'r' }
          : { fullName: 'Cư dân A', role: 'RESIDENT' },
      }),
    }));
  });

  it('hiển thị màn hình Đăng nhập khi chưa có phiên làm việc', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: /Đăng nhập/i })).toBeTruthy();
    expect(screen.getByText('Quên mật khẩu?')).toBeTruthy();
  });

  it('đăng nhập bằng tài khoản RESIDENT chỉ hiển thị nhóm menu CƯ DÂN', async () => {
    render(<App />);
    fireEvent.change(screen.getByPlaceholderText('Tên đăng nhập'), {
      target: { value: 'resident' },
    });
    fireEvent.change(screen.getByPlaceholderText('Mật khẩu'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Đăng nhập/i }));

    expect(await screen.findByText('CƯ DÂN')).toBeTruthy();
    expect(screen.queryByText('BAN QUẢN LÝ & KẾ TOÁN')).toBeNull();
  });
});
