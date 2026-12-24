import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import BuildingApartmentPage from '../pages/s01/BuildingApartmentPage';
import ResidentApartmentPage from '../pages/resident/ResidentApartmentPage';
import propertyApi from '../api/propertyApi';
import residencyApi from '../api/residencyApi';

vi.mock('../api/propertyApi', () => ({
  default: {
    getBuildings: vi.fn(),
    getApartments: vi.fn(),
    getApartmentById: vi.fn(),
  },
}));

vi.mock('../api/residencyApi', () => ({
  default: {
    getResidentById: vi.fn(),
  },
}));


vi.mock('../../api/residencyApi', () => ({
  default: {
    getResidentById: vi.fn(),
  },
}));

beforeEach(() => {
  propertyApi.getBuildings.mockResolvedValue({
    data: {
      items: [
        { id: '1', code: 'Tòa A', name: 'BlueMoon Tower 1', address: 'Hà Nội', status: 'DANG_HOAT_DONG' },
        { id: '2', code: 'Tòa B', name: 'BlueMoon Tower 2', address: 'Hà Nội', status: 'DANG_HOAT_DONG' },
      ],
    },
  });
  propertyApi.getApartments.mockResolvedValue({
    data: {
      items: [
        {
          id: '102',
          code: 'A-1205',
          buildingId: '1',
          floor: 12,
          area: 85.5,
          status: 'OCCUPIED',
          grantedAt: '2023-04-16T00:00:00Z',
          building: { id: '1', code: 'Tòa A', name: 'BlueMoon Tower 1', address: 'Hà Nội', status: 'DANG_HOAT_DONG' },
        },
        { id: '2', buildingId: '1', floor: 9, code: 'A-0903', area: 65.0, status: 'OCCUPIED' },
      ],
    },
  });
  propertyApi.getApartmentById.mockResolvedValue({
    data: {
      apartmentId: '102',
      apartmentCode: 'A-1205',
      residents: [
        { residentId: '2001', fullName: 'Nguyễn Văn An', relationship: 'Chủ hộ', phone: '0901234567' },
      ],
    },
  });
  residencyApi.getResidentById.mockResolvedValue({
    data: {
      residentId: '2001',
      fullName: 'Nguyễn Văn An',
      nationalId: '001085012345',
      dateOfBirth: '1985-05-12',
      phone: '0901234567',
      email: 'an.nv@gmail.com',
      residencyStatus: 'THUONG_TRU',
    },
  });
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

test('RESIDENT chỉ xem được thông tin căn hộ được cấp quyền và không có nút chỉnh sửa', async () => {
  render(<ResidentApartmentPage currentUser={{ role: 'RESIDENT', personId: '2001', fullName: 'Nguyễn Văn An' }} />);
  expect(await screen.findByText(/Thông tin Căn hộ của tôi/i)).toBeInTheDocument();
  expect(await screen.findByText(/Hồ sơ Căn hộ: A-1205/i)).toBeInTheDocument();
  expect(screen.queryByText(/Thêm căn hộ mới/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Xóa căn hộ/i)).not.toBeInTheDocument();
});

describe('S01 - Building & Apartment Management UI', () => {
  it('hiển thị đầy đủ nút Thêm căn hộ mới và Quản lý tòa nhà cho role MANAGER', async () => {
    render(<BuildingApartmentPage currentUser={{ role: 'MANAGER' }} />);
    expect(await screen.findByText('A-0903')).toBeTruthy();
    expect(screen.getByText('Tòa nhà & Căn hộ')).toBeTruthy();
    expect(screen.getByText('Quản lý tòa nhà')).toBeTruthy();
    expect(screen.getByText('Thêm căn hộ mới')).toBeTruthy();
  });

  it('ẩn nút Thêm căn hộ mới và bật chế độ Read-only cho role ACCOUNTANT', async () => {
    render(<BuildingApartmentPage currentUser={{ role: 'ACCOUNTANT' }} />);
    expect(await screen.findByText('A-0903')).toBeTruthy();
    expect(screen.queryByText('Thêm căn hộ mới')).toBeNull();
    expect(screen.getByText('Chế độ chỉ xem (Read-only)')).toBeTruthy();
  });

  it('mở Modal Quản lý Danh mục Tòa nhà khi bấm nút Quản lý tòa nhà', async () => {
    render(<BuildingApartmentPage currentUser={{ role: 'ADMIN' }} />);
    expect(await screen.findByText('A-0903')).toBeTruthy();
    fireEvent.click(screen.getByText('Quản lý tòa nhà'));
    expect(screen.getByText('Quản lý Danh mục Tòa nhà')).toBeTruthy();
  });
});
