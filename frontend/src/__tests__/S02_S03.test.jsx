import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import ResidentsResidencyPage from '../pages/s02-s03/ResidentsResidencyPage';
import ResidentApartmentPage from '../pages/resident/ResidentApartmentPage';
import residencyApi from '../api/residencyApi';
import propertyApi from '../api/propertyApi';

vi.mock('../api/residencyApi', () => ({
  default: {
    getHouseholds: vi.fn(),
    getHouseholdById: vi.fn(),
    getResidencyChanges: vi.fn(),
    getResidentById: vi.fn(),
    createResident: vi.fn(),
    updateResident: vi.fn(),
    deleteResident: vi.fn(),
    recordChange: vi.fn(),
    moveOutHousehold: vi.fn(),
  },
}));

vi.mock('../api/propertyApi', () => ({
  default: {
    getApartments: vi.fn(),
    getApartmentById: vi.fn(),
  },
}));

// Mock matchMedia cho Ant Design v6 trên môi trường jsdom
if (!window.matchMedia) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

// Mock ResizeObserver cho Ant Design Table trên jsdom
if (!window.ResizeObserver) {
  window.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

const MOCK_HOUSEHOLDS = [
  {
    id: '1042',
    householdCode: 'Hộ GĐ-042',
    apartmentId: '903',
    apartmentCode: 'A-0903',
    buildingName: 'Tòa A',
    headPersonId: '2001',
    headFullName: 'Nguyễn Văn An',
    registrationDate: '2023-03-01',
    endDate: null,
    memberCount: 2,
  },
  {
    id: '1118',
    householdCode: 'Hộ GĐ-118',
    apartmentId: '1204',
    apartmentCode: 'B-1204',
    buildingName: 'Tòa B',
    headPersonId: '2004',
    headFullName: 'Lê Hoàng Nam',
    registrationDate: '2024-05-15',
    endDate: null,
    memberCount: 1,
  },
  {
    id: '1015',
    householdCode: 'Hộ GĐ-015',
    apartmentId: '502',
    apartmentCode: 'A-0502',
    buildingName: 'Tòa A',
    headPersonId: '2006',
    headFullName: 'Đỗ Quốc Bảo',
    registrationDate: '2023-08-10',
    endDate: null,
    memberCount: 1,
  },
];

const MOCK_MEMBERS_1042 = [
  {
    residentId: '2001',
    householdId: '1042',
    apartmentId: '903',
    apartmentCode: 'A-0903',
    fullName: 'Nguyễn Văn An',
    nationalId: '001085012345',
    dateOfBirth: '1985-05-12',
    gender: 'NAM',
    phone: '0901234567',
    email: 'an.nv@gmail.com',
    relationship: 'Chủ hộ',
    isHead: true,
    moveInDate: '2023-03-01',
    moveOutDate: null,
    status: 'ACTIVE',
    residencyStatus: 'THUONG_TRU',
  },
  {
    residentId: '2002',
    householdId: '1042',
    apartmentId: '903',
    apartmentCode: 'A-0903',
    fullName: 'Trần Thị Bình',
    nationalId: '001188054321',
    dateOfBirth: '1988-08-20',
    gender: 'NU',
    phone: '0987654321',
    email: 'binh.tt@gmail.com',
    relationship: 'Vợ',
    isHead: false,
    moveInDate: '2023-03-01',
    moveOutDate: null,
    status: 'ACTIVE',
    residencyStatus: 'THUONG_TRU',
  },
];

const MOCK_HISTORY = [
  {
    changeId: '5001',
    effectiveDate: '2026-12-10T00:00:00',
    apartmentCode: 'A-0903',
    householdId: '1042',
    householdCode: 'Hộ GĐ-042',
    changeType: 'MOVE_IN',
    residentId: '2009',
    fullName: 'Nguyễn Phương Thảo',
    nationalId: '001318005566',
    residencyStatus: 'THUONG_TRU',
    endDate: null,
    reason: 'Con mới sinh nhập hộ',
    recordedBy: 'admin.demo',
  },
  {
    changeId: '5002',
    effectiveDate: '2026-11-15T00:00:00',
    apartmentCode: 'B-1204',
    householdId: '1118',
    householdCode: 'Hộ GĐ-118',
    changeType: 'MOVE_OUT',
    residentId: '2004',
    fullName: 'Lê Hoàng Nam',
    nationalId: '001089098765',
    residencyStatus: 'DA_CHUYEN_DI',
    endDate: null,
    reason: 'Chuyển công tác sang quận khác',
    recordedBy: 'manager.demo',
  },
];

describe('Luồng S02 + S03: Quản lý Hồ sơ Hộ gia đình & Biến động Cư trú', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();

    residencyApi.getHouseholds.mockResolvedValue({ data: { items: MOCK_HOUSEHOLDS } });
    residencyApi.getHouseholdById.mockImplementation((id) =>
      Promise.resolve({
        data: {
          household: MOCK_HOUSEHOLDS.find((h) => h.id === String(id)) || MOCK_HOUSEHOLDS[0],
          members: String(id) === '1042' ? MOCK_MEMBERS_1042 : [],
        },
      })
    );
    residencyApi.getResidencyChanges.mockResolvedValue({ data: { items: MOCK_HISTORY } });
    residencyApi.getResidentById.mockResolvedValue({ data: MOCK_MEMBERS_1042[0] });

    propertyApi.getApartments.mockResolvedValue({
      data: {
        items: [
          {
            id: '1205',
            apartmentId: '1205',
            code: 'A-1205',
            apartmentCode: 'A-1205',
            floor: 12,
            area: 85.5,
            status: 'OCCUPIED',
            grantedAt: '2023-04-16T00:00:00Z',
            building: {
              id: '1',
              code: 'Tòa A',
              name: 'BlueMoon Tower 1',
              address: 'Khu đô thị BlueMoon, Hà Nội',
              status: 'DANG_HOAT_DONG',
            },
          },
        ],
      },
    });
    propertyApi.getApartmentById.mockResolvedValue({
      data: {
        apartmentId: '1205',
        apartmentCode: 'A-1205',
        residents: [
          { residentId: '2001', fullName: 'Nguyễn Văn An', relationship: 'Chủ hộ', phone: '0901234567' },
          { residentId: '2002', fullName: 'Trần Thị Bình', relationship: 'Vợ', phone: '0987654321' },
        ],
      },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('TC01: Hiển thị đúng tiêu đề trang BQL và đủ 3 Tab chức năng', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'MANAGER', username: 'manager.demo' }} />);

    expect(screen.getByText('Cư dân & Cư trú')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Hồ sơ Hộ & Cư dân' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Cập nhật biến động' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Lịch sử cư trú' })).toBeTruthy();
    await waitFor(() => expect(residencyApi.getHouseholds).toHaveBeenCalled());
  });

  it('TC02: Tab 1 hiển thị danh sách hộ gia đình, thông tin chi tiết hộ và bảng thành viên', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'ADMIN', username: 'admin.demo' }} />);

    expect(screen.getByText('Danh sách Hộ gia đình')).toBeTruthy();
    expect(await screen.findByText('Chi tiết Hồ sơ: Hộ GĐ-042')).toBeTruthy();
    expect(screen.getByText('1. Thông tin Hộ gia đình')).toBeTruthy();
    expect(screen.getByText('2. Danh sách thành viên trong hộ')).toBeTruthy();
    expect((await screen.findAllByText('Nguyễn Văn An')).length).toBeGreaterThan(0);
    expect(await screen.findByText('Trần Thị Bình')).toBeTruthy();
  });

  it('TC03: Tìm kiếm hộ gia đình theo mã căn hộ hoặc tên thành viên ở Tab 1', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'MANAGER', username: 'manager.demo' }} />);

    await screen.findByText('Hộ GĐ-118');
    const searchInput = screen.getByPlaceholderText('Tìm theo mã căn hộ, mã hộ hoặc tên thành viên...');
    fireEvent.change(searchInput, { target: { value: 'B-1204' } });

    expect(screen.getByText('Hộ GĐ-118')).toBeTruthy();
    expect(screen.queryByText('Hộ GĐ-015')).toBeNull();
  });

  it('TC04: Phân quyền RBAC - Vai trò ACCOUNTANT chỉ được xem, ẩn nút Thêm hộ mới và nút Sửa', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />);

    await screen.findByText('Chi tiết Hồ sơ: Hộ GĐ-042');
    expect(screen.queryByText('Thêm hồ sơ hộ mới')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sửa' })).toBeNull();
  });

  it('TC05: Mở Modal Thêm hồ sơ hộ gia đình mới khi bấm nút Thêm hồ sơ hộ mới', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'MANAGER', username: 'manager.demo' }} />);

    fireEvent.click(screen.getByText('Thêm hồ sơ hộ mới'));

    await waitFor(() => {
      expect(screen.getByText('2. Thông tin Chủ hộ')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Tạo hồ sơ hộ' })).toBeTruthy();
    });
  });

  it('TC06: Mở Modal Sửa thông tin cá nhân (không ghi biến động cư trú) khi bấm nút Sửa thành viên', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'MANAGER', username: 'manager.demo' }} />);

    const editButtons = await screen.findAllByRole('button', { name: 'Sửa' });
    fireEvent.click(editButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Sửa thông tin cá nhân')).toBeTruthy();
      expect(
        screen.getByText('Chỉnh sửa thông tin hành chính (Không ghi biến động cư trú)')
      ).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeTruthy();
    });
  });

  it('TC07: Chuyển sang Tab 2 (Cập nhật biến động) hiển thị bảng chọn hộ và Form ghi nhận biến động mới', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'MANAGER', username: 'manager.demo' }} />);

    await screen.findAllByText('Hộ GĐ-042');
    fireEvent.click(screen.getByRole('tab', { name: 'Cập nhật biến động' }));

    await waitFor(() => {
      expect(screen.getByText('Chọn Hộ / Căn hộ cần cập nhật')).toBeTruthy();
      expect(screen.getByText(/Form Ghi nhận Biến động Mới/)).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Lưu biến động' })).toBeTruthy();
    });
  });

  it('TC08: Vai trò ACCOUNTANT bị chặn thao tác ghi nhận biến động ở Tab 2', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />);

    await screen.findAllByText('Hộ GĐ-042');
    fireEvent.click(screen.getByRole('tab', { name: 'Cập nhật biến động' }));

    await waitFor(() => {
      expect(
        screen.getByText(
          'Tài khoản Kế toán chỉ có quyền xem dữ liệu, không được phép ghi nhận biến động cư trú.'
        )
      ).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Lưu biến động' })).toBeNull();
    });
  });

  it('TC09: Tab 3 (Lịch sử cư trú) hiển thị bộ lọc, tổng bản ghi và lọc theo từ khóa', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'ADMIN', username: 'admin.demo' }} />);

    await screen.findAllByText('Hộ GĐ-042');
    fireEvent.click(screen.getByRole('tab', { name: 'Lịch sử cư trú' }));

    await waitFor(() => {
      expect(screen.getByText('Lịch sử Biến động Cư trú')).toBeTruthy();
      expect(screen.getByText('Tổng: 2 bản ghi')).toBeTruthy();
    });

    const keywordInput = screen.getByPlaceholderText(
      'Tìm theo mã căn hộ, mã hộ, họ tên hoặc số CCCD...'
    );
    fireEvent.change(keywordInput, { target: { value: 'Nguyễn Phương Thảo' } });

    expect(screen.getByText('Nguyễn Phương Thảo')).toBeTruthy();
    expect(screen.getByText('Tổng: 1 bản ghi')).toBeTruthy();
  });

  it('TC10: Giao diện Cư dân (ResidentApartmentPage) hiển thị đầy đủ Hồ sơ cá nhân, Nhân khẩu trong hộ và Hồ sơ Căn hộ', async () => {
    localStorage.setItem(
      'bm_user',
      JSON.stringify({ role: 'RESIDENT', username: 'resident.demo', fullName: 'Nguyễn Văn An', personId: '2001' })
    );
    const { container } = render(
      <ResidentApartmentPage
        currentUser={{ role: 'RESIDENT', username: 'resident.demo', fullName: 'Nguyễn Văn An', personId: '2001' }}
      />
    );

    await screen.findByText('Hồ sơ Căn hộ: A-1205');
    expect(container.textContent).toContain('Hồ sơ cá nhân của tôi');
    expect(container.textContent).toContain('Danh sách nhân khẩu trong hộ');
    expect(container.textContent).toContain('Hồ sơ Căn hộ: A-1205');
  });
});
