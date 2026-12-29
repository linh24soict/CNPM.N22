import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import FeeBillingPage from '../pages/s04-s07/FeeBillingPage';
import ResidentFeesPage from '../pages/resident/ResidentFeesPage';
import feeApi from '../api/feeApi';
import propertyApi from '../api/propertyApi';

vi.mock('../api/feeApi', () => ({
  default: {
    getCategories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    cancelCategory: vi.fn(),
    getConfigurations: vi.fn(),
    createConfiguration: vi.fn(),
    applyConfiguration: vi.fn(),
    getPeriods: vi.fn(),
    createPeriod: vi.fn(),
    closePeriod: vi.fn(),
    getPeriodObligations: vi.fn(),
    previewAreaFees: vi.fn(),
    generateAreaFees: vi.fn(),
    getMyPayables: vi.fn(),
    getVoluntaryCampaigns: vi.fn(),
    getResidentDebt: vi.fn(),
    getResidentPaymentHistory: vi.fn(),
    registerVoluntaryFee: vi.fn(),
  },
}));

vi.mock('../api/propertyApi', () => ({
  default: {
    getBuildings: vi.fn(),
    getApartments: vi.fn(),
  },
}));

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
    feeApi.getVoluntaryCampaigns.mockResolvedValue({ data: [] });
    feeApi.getResidentDebt.mockResolvedValue({ data: { totalDebt: 0, overdueDebt: 0 } });
    feeApi.getResidentPaymentHistory.mockResolvedValue({ data: { items: [], pagination: { totalItems: 0 } } });
    propertyApi.getBuildings.mockResolvedValue({
      data: { items: [{ id: '1', code: 'Tòa A', name: 'BlueMoon Tower 1' }] },
    });
    propertyApi.getApartments.mockResolvedValue({
      data: {
        items: [
          { id: '1001', code: 'A-101', buildingId: '1', area: 85.5, status: 'OCCUPIED' },
          { id: '1002', code: 'A-102', buildingId: '1', area: 72.0, status: 'OCCUPIED' },
        ],
      },
    });
    feeApi.getCategories.mockResolvedValue({
      data: [
          {
            id: '101',
            code: 'P-DVCC',
            name: 'Phí dịch vụ chung cư',
            group: 'BAT_BUOC',
            description: 'Vệ sinh, an ninh 24/7 (2.500 - 16.500đ/m²/tháng).',
            status: 'ACTIVE',
          },
          {
            id: '102',
            code: 'P-QLCC',
            name: 'Phí quản lý chung cư',
            group: 'BAT_BUOC',
            description: 'Chi phí vận hành BQL BlueMoon (từ 7.000đ/m²/tháng).',
            status: 'ACTIVE',
          },
          {
            id: '103',
            code: 'Q-VINGHEO',
            name: 'Quỹ vì người nghèo & Biển đảo',
            group: 'TU_NGUYEN',
            description: 'Đóng góp tự nguyện theo đợt.',
            status: 'ACTIVE',
          },
        ],
    });
    feeApi.getConfigurations.mockResolvedValue({
      data: [
          {
            id: '201',
            categoryId: '101',
            unitPrice: 10500,
            calculationMethod: 'DIEN_TICH',
            cycle: 'HANG_THANG',
            roundingRule: 'LAM_TRON_NGHIN',
            validFrom: '2026-01-01',
            validTo: null,
            status: 'ACTIVE',
          },
        ],
    });
    feeApi.getPeriods.mockResolvedValue({
      data: [
          {
            id: '301',
            code: 'KT-2026-12',
            name: 'Kỳ thu phí tháng 12/2026',
            startDate: '2026-12-01',
            endDate: '2027-01-01',
            dueDate: '2026-12-31',
            status: 'OPEN',
          },
        ],
    });
    feeApi.getPeriodObligations.mockResolvedValue({
      data: {
        items: [
          {
            payableId: '4001',
            apartmentId: '1001',
            apartmentCode: 'A-101',
            feeCode: 'P-DVCC',
            feeName: 'Phí dịch vụ chung cư',
            quantity: 85.5,
            unitPrice: 10500,
            amount: 898000,
            calculationBasis: '85.5 m² × 10.500đ',
          },
        ],
      },
    });
    feeApi.getMyPayables.mockResolvedValue({
      data: {
        apartments: [
          {
            apartmentId: '1001',
            apartmentCode: 'A-101',
            periods: [
              {
                periodId: '301',
                periodCode: 'KT-2026-12',
                periodName: 'Kỳ thu phí tháng 12/2026',
                fees: [
                  {
                    payableId: '4001',
                    feeCode: 'P-DVCC',
                    feeName: 'Phí dịch vụ chung cư',
                    quantity: 85.5,
                    unitPrice: 10500,
                    amount: 898000,
                    calculationBasis: '85.5 m² × 10.500đ',
                  },
                  {
                    payableId: '4002',
                    feeCode: 'P-QLCC',
                    feeName: 'Phí quản lý chung cư',
                    quantity: 85.5,
                    unitPrice: 7000,
                    amount: 599000,
                    calculationBasis: '85.5 m² × 7.000đ',
                  },
                ],
              },
            ],
          },
        ],
      },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('TC01: Hiển thị đầy đủ 3 Tab nghiệp vụ trên FeeBillingPage', async () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />
    );

    expect(await screen.findByText('Danh mục & Cấu hình khoản thu')).toBeTruthy();
    expect(container.textContent).toContain('Tính phí dịch vụ định kỳ');
    expect(container.textContent).toContain('Lập kỳ thu & Khoản phải nộp');
  });

  it('TC02: Hiển thị đủ 3 nhóm khoản thu chuẩn đặc tả BlueMoon tại Tab 1', async () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'ADMIN', username: 'admin.demo' }} />
    );

    expect(await screen.findByText('Phí dịch vụ chung cư')).toBeTruthy();
    expect(container.textContent).toContain('Phí quản lý chung cư');
    expect(container.textContent).toMatch(/đóng góp|tự nguyện/i);
  });

  it('TC03: Phân quyền RBAC - ADMIN và ACCOUNTANT thấy nút Thêm khoản thu', async () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />
    );

    expect(await screen.findByText('Phí dịch vụ chung cư')).toBeTruthy();
    expect(container.textContent).toMatch(/Thêm khoản thu/i);
    expect(container.textContent).toMatch(/Hủy khoản thu/i);
  });

  it('TC04: Phân quyền RBAC - MANAGER chỉ được xem (Read-only), ẩn nút thêm mới', async () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'MANAGER', username: 'manager.demo' }} />
    );

    expect(await screen.findByText('Phí dịch vụ chung cư')).toBeTruthy();
    expect(container.textContent).not.toMatch(/Thêm khoản thu/i);
    expect(container.textContent).toMatch(/Hủy khoản thu/i);
  });

  it('cho phép ADMIN xác nhận hủy khoản thu với lý do', async () => {
    feeApi.cancelCategory.mockResolvedValue({ data: { status: 'DA_HUY' } });
    render(<FeeBillingPage currentUser={{ role: 'ADMIN', username: 'admin.demo' }} />);
    fireEvent.click(await screen.findByText('Hủy khoản thu'));
    expect(await screen.findByText(/Khoản phải nộp và lịch sử thanh toán đã phát sinh sẽ được giữ nguyên/i))
      .toBeTruthy();
    fireEvent.change(await screen.findByPlaceholderText('Nhập lý do hủy khoản thu'), {
      target: { value: 'Tạo nhầm loại khoản thu' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hủy' }));
    expect(await screen.findByText('Đã hủy khoản thu')).toBeTruthy();
    expect(feeApi.cancelCategory).toHaveBeenCalledWith('101', { reason: 'Tạo nhầm loại khoản thu' });
  });

  it('hiển thị trạng thái đã hủy và ẩn thao tác hủy hoặc thêm cấu hình', async () => {
    feeApi.getCategories.mockResolvedValueOnce({ data: [{
      id: '101', code: 'P-DVCC', name: 'Phí dịch vụ chung cư', group: 'BAT_BUOC',
      description: 'Khoản thu đã dừng', status: 'DA_HUY', cancellationReason: 'Tạo nhầm',
    }] });
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'ADMIN', username: 'admin.demo' }} />
    );
    expect(await screen.findAllByText('Đã hủy')).toHaveLength(2);
    expect(container.textContent).not.toMatch(/Hủy khoản thu/i);
    expect(container.textContent).not.toMatch(/Thêm phiên bản cấu hình/i);
  });

  it('TC05: Mở Modal thêm khoản thu khi nhấn nút thêm mới', async () => {
    render(<FeeBillingPage currentUser={{ role: 'ADMIN', username: 'admin.demo' }} />);

    const addBtn = await screen.findByRole('button', { name: /Thêm khoản thu/i });
    fireEvent.click(addBtn);

    expect(document.body.textContent).toMatch(/Mã|Tên/i);
  });

  it('TC07: Chuyển sang Tab 3 hiển thị danh sách kỳ thu và khoản phải nộp', async () => {
    const { container } = render(
      <FeeBillingPage currentUser={{ role: 'ACCOUNTANT', username: 'accountant.demo' }} />
    );

    const tab3 = await screen.findByRole('tab', { name: /Lập kỳ thu & Khoản phải nộp/i });
    fireEvent.click(tab3);

    expect(container.textContent).toMatch(/Kỳ thu|Hạn nộp/i);
  });

   it('TC08: Giao diện Cư dân (ResidentFeesPage) hiển thị 3 thẻ tổng hợp công nợ', async () => {
    localStorage.setItem(
      'bm_user',
      JSON.stringify({ role: 'RESIDENT', username: 'resident.demo', personId: '2001' })
    );
    const { container } = render(
      <ResidentFeesPage currentUser={{ role: 'RESIDENT', username: 'resident.demo', personId: '2001' }} />
    );

    expect(await screen.findByText(/Bảng kê chi tiết khoản phí/i)).toBeTruthy();
    expect(container.textContent).toContain('Tổng phải thanh toán');
    expect(container.textContent).toContain('Tổng đã thanh toán');
    expect(container.textContent).toContain('Tổng còn phải thanh toán');
  });

  it('TC09: Giao diện Cư dân hiển thị bảng chi tiết khoản phí và căn cứ tính', async () => {
    const { container } = render(
      <ResidentFeesPage currentUser={{ role: 'RESIDENT', username: 'resident.demo', personId: '2001' }} />
    );

    expect(await screen.findByText('Phí dịch vụ chung cư')).toBeTruthy();
    expect(container.textContent).toContain('Phí quản lý chung cư');
  });

  it('TC10: Giao diện Cư dân hỗ trợ mở chi tiết khoản thu / đóng góp tự nguyện', async () => {
    render(
      <ResidentFeesPage currentUser={{ role: 'RESIDENT', username: 'resident.demo', personId: '2001' }} />
    );

    const detailButtons = await screen.findAllByRole('button', { name: /Chi tiết|Đóng góp/i });
    expect(detailButtons.length).toBeGreaterThan(0);
    fireEvent.click(detailButtons[0]);

    expect(document.body.textContent).toMatch(/Căn cứ tính|Hạn nộp/i);
  });
});
