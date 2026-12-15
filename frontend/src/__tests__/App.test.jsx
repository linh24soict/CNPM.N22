import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import App from '../App';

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
  it('hiển thị tên hệ thống, 2 nhóm phân quyền menu và nút Đăng xuất', () => {
    render(<App />);
    expect(screen.getByText('BlueMoon')).toBeTruthy();
    expect(screen.getByText('BAN QUẢN LÝ & KẾ TOÁN')).toBeTruthy();
    expect(screen.getByText('CƯ DÂN')).toBeTruthy();
    expect(screen.getByText('Đăng xuất')).toBeTruthy();
  });
});
