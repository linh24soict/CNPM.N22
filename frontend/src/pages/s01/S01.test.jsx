import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeAll } from 'vitest';
import BuildingApartmentPage from './BuildingApartmentPage';
import ResidentApartmentPage from "../resident/ResidentApartmentPage";

test('RESIDENT chỉ xem được thông tin căn hộ được cấp quyền và không có nút chỉnh sửa', () => {
  render(<ResidentApartmentPage />);
  expect(screen.getByText(/Thông tin Căn hộ của tôi/i)).toBeInTheDocument();
  expect(screen.getByText(/Hồ sơ Căn hộ: A-1205/i)).toBeInTheDocument();
  expect(screen.queryByText(/Thêm căn hộ mới/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Xóa căn hộ/i)).not.toBeInTheDocument();
});

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
    }),
  });
});

describe('S01 - Building & Apartment Management UI', () => {
  it('hiển thị đầy đủ nút Thêm căn hộ mới và Quản lý tòa nhà cho role MANAGER', () => {
    render(<BuildingApartmentPage currentUser={{ role: 'MANAGER' }} />);
    expect(screen.getByText('Tòa nhà & Căn hộ')).toBeTruthy();
    expect(screen.getByText('Quản lý tòa nhà')).toBeTruthy();
    expect(screen.getByText('Thêm căn hộ mới')).toBeTruthy();
  });

  it('ẩn nút Thêm căn hộ mới và bật chế độ Read-only cho role ACCOUNTANT', () => {
    render(<BuildingApartmentPage currentUser={{ role: 'ACCOUNTANT' }} />);
    expect(screen.queryByText('Thêm căn hộ mới')).toBeNull();
    expect(screen.getByText('Chế độ chỉ xem (Read-only)')).toBeTruthy();
  });

  it('mở Modal Quản lý Danh mục Tòa nhà khi bấm nút Quản lý tòa nhà', () => {
    render(<BuildingApartmentPage currentUser={{ role: 'ADMIN' }} />);
    fireEvent.click(screen.getByText('Quản lý tòa nhà'));
    expect(screen.getByText('Quản lý Danh mục Tòa nhà')).toBeTruthy();
  });
});
