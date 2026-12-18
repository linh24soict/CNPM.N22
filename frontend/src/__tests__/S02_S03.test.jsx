import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import ResidentsResidencyPage from '../pages/ResidentsResidencyPage';
import ResidentApartmentPage from "../pages/resident/ResidentApartmentPage";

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

describe('Luồng S02 + S03: Quản lý Hồ sơ Hộ gia đình & Biến động Cư trú', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('TC01: Hiển thị đúng tiêu đề trang BQL và đủ 3 Tab chức năng', () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'MANAGER', username: 'manager.demo' }} />);

    expect(screen.getByText('Cư dân & Cư trú')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Hồ sơ Hộ & Cư dân' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Cập nhật biến động' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Lịch sử cư trú' })).toBeTruthy();
  });

  it('TC02: Tab 1 hiển thị danh sách hộ gia đình, thông tin chi tiết hộ và bảng thành viên', () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'ADMIN', username: 'admin.demo' }} />);

    expect(screen.getByText('Danh sách Hộ gia đình')).toBeTruthy();
    expect(screen.getByText('Chi tiết Hồ sơ: Hộ GĐ-042')).toBeTruthy();
    expect(screen.getByText('1. Thông tin Hộ gia đình')).toBeTruthy();
    expect(screen.getByText('2. Danh sách thành viên trong hộ')).toBeTruthy();
    expect(screen.getAllByText('Nguyễn Văn An').length).toBeGreaterThan(0);
    expect(screen.getByText('Trần Thị Bình')).toBeTruthy();
  });

  it('TC03: Tìm kiếm hộ gia đình theo mã căn hộ hoặc tên thành viên ở Tab 1', () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'MANAGER', username: 'manager.demo' }} />);

    const searchInput = screen.getByPlaceholderText('Tìm theo mã căn hộ, mã hộ hoặc tên thành viên...');
    fireEvent.change(searchInput, { target: { value: 'B-1204' } });

    expect(screen.getByText('Hộ GĐ-118')).toBeTruthy();
    expect(screen.queryByText('Hộ GĐ-015')).toBeNull();
  });

  it('TC04: Phân quyền RBAC - Vai trò ACCOUNTANT chỉ được xem, ẩn nút Thêm hộ mới và nút Sửa', () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />);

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

    const editButtons = screen.getAllByRole('button', { name: 'Sửa' });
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

    fireEvent.click(screen.getByRole('tab', { name: 'Cập nhật biến động' }));

    await waitFor(() => {
      expect(screen.getByText('Chọn Hộ / Căn hộ cần cập nhật')).toBeTruthy();
      expect(screen.getByText(/Form Ghi nhận Biến động Mới/)).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Lưu biến động' })).toBeTruthy();
    });
  });

  it('TC08: Vai trò ACCOUNTANT bị chặn thao tác ghi nhận biến động ở Tab 2', async () => {
    render(<ResidentsResidencyPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />);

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

    fireEvent.click(screen.getByRole('tab', { name: 'Lịch sử cư trú' }));

    await waitFor(() => {
      expect(screen.getByText('Lịch sử Biến động Cư trú')).toBeTruthy();
      expect(screen.getByText(/Tổng: \d+ bản ghi/)).toBeTruthy();
    });

    const keywordInput = screen.getByPlaceholderText(
      'Tìm theo mã căn hộ, mã hộ, họ tên hoặc số CCCD...'
    );
    fireEvent.change(keywordInput, { target: { value: 'Nguyễn Phương Thảo' } });

    expect(screen.getByText('Nguyễn Phương Thảo')).toBeTruthy();
    expect(screen.getByText('Tổng: 1 bản ghi')).toBeTruthy();
  });

  it('TC10: Giao diện Cư dân (ResidentApartmentPage) hiển thị đầy đủ Hồ sơ cá nhân, Nhân khẩu trong hộ và Hồ sơ Căn hộ', () => {
    localStorage.setItem(
      'bm_user',
      JSON.stringify({ role: 'RESIDENT', username: 'resident.demo', fullName: 'Nguyễn Văn An', personId: '2001' })
    );
    const { container } = render(
      <ResidentApartmentPage currentUser={{ role: 'RESIDENT', username: 'resident.demo', fullName: 'Nguyễn Văn An', personId: '2001' }} />
    );

    expect(container.textContent).toContain('Hồ sơ cá nhân của tôi');
    expect(container.textContent).toContain('Danh sách nhân khẩu trong hộ');
    expect(container.textContent).toContain('Hồ sơ Căn hộ: A-1205');
  });
});
