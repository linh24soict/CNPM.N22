import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import FeeBillingPage from '../pages/s04-s07/FeeBillingPage';
import ResidentFeesPage from '../pages/resident/ResidentFeesPage';

// Mock ResizeObserver & matchMedia cho Ant Design v6 trên môi trường jsdom
class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

window.ResizeObserver = window.ResizeObserver || MockResizeObserver;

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

describe('S04 - S07: Quản lý Khoản thu, Kỳ thu & Cổng thông tin phí Cư dân', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('TC01: Hiển thị đầy đủ 3 Tab nghiệp vụ trên FeeBillingPage', () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />
    );

    expect(container.textContent).toContain('Danh mục & Cấu hình khoản thu');
    expect(container.textContent).toContain('Tính phí dịch vụ định kỳ');
    expect(container.textContent).toContain('Lập kỳ thu & Khoản phải nộp');
  });

  it('TC02: Hiển thị đủ 3 nhóm khoản thu chuẩn đặc tả BlueMoon tại Tab 1', () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'ADMIN', username: 'admin.demo' }} />
    );

    expect(container.textContent).toContain('Phí dịch vụ chung cư');
    expect(container.textContent).toContain('Phí quản lý chung cư');
    expect(container.textContent).toMatch(/đóng góp|tự nguyện/i);
  });

   it('TC03: Phân quyền RBAC - ADMIN và ACCOUNTANT thấy nút Thêm khoản thu', () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />
    );

    expect(container.textContent).toMatch(/Thêm khoản thu/i);
  });

  it('TC04: Phân quyền RBAC - MANAGER chỉ được xem (Read-only), ẩn nút thêm mới', () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'MANAGER', username: 'manager.demo' }} />
    );

    expect(container.textContent).not.toMatch(/Thêm khoản thu/i);
  });

  it('TC05: Mở Modal thêm khoản thu khi nhấn nút thêm mới', () => {
    render(<FeeBillingPage currentUser={{ role: 'ADMIN', username: 'admin.demo' }} />);

    const addBtn = screen.getByRole('button', { name: /Thêm khoản thu/i });
    fireEvent.click(addBtn);

    expect(document.body.textContent).toMatch(/Mã|Tên/i);
  });


  it('TC07: Chuyển sang Tab 3 hiển thị danh sách kỳ thu và khoản phải nộp', () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />
    );

    const tab3 = screen.getByRole('tab', { name: /Lập kỳ thu & Khoản phải nộp/i });
    fireEvent.click(tab3);

    expect(container.textContent).toMatch(/Kỳ thu|Hạn nộp/i);
  });

  it('TC08: Giao diện Cư dân (ResidentFeesPage) hiển thị 3 thẻ tổng hợp công nợ', () => {
    localStorage.setItem(
      'bm_user',
      JSON.stringify({ role: 'RESIDENT', username: 'resident.demo', personId: '2001' })
    );
    const { container } = render(
      <ResidentFeesPage currentUser={{ role: 'RESIDENT', username: 'resident.demo', personId: '2001' }} />
    );

    expect(container.textContent).toContain('Tổng phải thanh toán');
    expect(container.textContent).toContain('Tổng đã thanh toán');
    expect(container.textContent).toContain('Tổng còn phải thanh toán');
  });

  it('TC09: Giao diện Cư dân hiển thị bảng chi tiết khoản phí và căn cứ tính', () => {
    const { container } = render(
      <ResidentFeesPage currentUser={{ role: 'RESIDENT', username: 'resident.demo', personId: '2001' }} />
    );

    expect(container.textContent).toContain('Phí dịch vụ chung cư');
    expect(container.textContent).toContain('Phí quản lý chung cư');
  });

  it('TC10: Giao diện Cư dân hỗ trợ mở chi tiết khoản thu / đóng góp tự nguyện', () => {
    render(
      <ResidentFeesPage currentUser={{ role: 'RESIDENT', username: 'resident.demo', personId: '2001' }} />
    );

    const detailButtons = screen.getAllByRole('button', { name: /Chi tiết|Đóng góp/i });
    expect(detailButtons.length).toBeGreaterThan(0);
    fireEvent.click(detailButtons[0]);

    expect(document.body.textContent).toMatch(/Căn cứ tính|Hạn nộp/i);
  });
});
