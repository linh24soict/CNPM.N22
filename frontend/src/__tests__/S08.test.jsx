import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import api from '../api/axiosClient';
import feeApi from '../api/feeApi';
import propertyApi from '../api/propertyApi';
import NotificationsPage from '../pages/s08/NotificationsPage';
import ResidentNotificationsPage from '../pages/resident/ResidentNotificationsPage';

vi.mock('../api/axiosClient', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));
vi.mock('../api/feeApi', () => ({ default: { getPeriods: vi.fn() } }));
vi.mock('../api/propertyApi', () => ({
  default: { getApartments: vi.fn(), getBuildings: vi.fn() },
}));

const notice = {
  batchId: '9007199254740993', title: 'Nhắc phí tháng 12', message: 'Căn hộ còn dư nợ',
  type: 'NHAC_NO_QUA_HAN', cycleCode: 'KT-12', cycleName: 'Tháng 12',
};
const inboxItem = { notice, deliveryId: '42', apartmentId: '10', apartmentCode: 'A-101', read: false };

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
  }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  feeApi.getPeriods.mockResolvedValue({ data: [{ id: '51', name: 'Tháng 12', code: 'KT-12', status: 'DA_CHOT' }] });
  propertyApi.getBuildings.mockResolvedValue({ data: { items: [] } });
  propertyApi.getApartments.mockResolvedValue({ data: { items: [{ id: '10', code: 'A-101' }] } });
  api.post.mockResolvedValue({ data: { batchId: notice.batchId } });
  api.patch.mockResolvedValue({ data: { updatedDeliveries: 1 } });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it('sends an In-App reminder for a closed cycle and reloads history', async () => {
  const batch = { notice, apartmentCount: 1, readApartmentCount: 0 };
  api.get.mockImplementation(async (path) => {
    if (path.endsWith('/summary')) return { data: { batchCount: 1 } };
    return { data: { items: [batch], pagination: { totalItems: 1 } } };
  });
  localStorage.setItem('bm_noti_draft', JSON.stringify({ kyThuId: '51', loaiThongBao: 'NHAC_NO_QUA_HAN' }));
  render(<NotificationsPage currentUser={{ role: 'ACCOUNTANT' }} />);

  await screen.findByRole('button', { name: /phát hành thông báo/i });
  fireEvent.click(screen.getByRole('button', { name: /phát hành thông báo/i }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/v1/notifications/billing', {
    billingCycleId: '51', channels: ['IN_APP'], type: 'NHAC_NO_QUA_HAN', targetStatus: 'OVERDUE_ONLY',
    buildingId: undefined, apartmentId: undefined, title: undefined, message: undefined,
  }));
  await waitFor(() => expect(api.get.mock.calls.filter(([path]) => path === '/v1/notifications')).toHaveLength(2));
});

it('opens and marks a resident notification read for its own apartment', async () => {
  api.get.mockImplementation(async (path) => {
    if (path.endsWith(notice.batchId)) return { data: inboxItem };
    return { data: { items: [inboxItem], pagination: { totalItems: 1 } } };
  });
  render(<ResidentNotificationsPage />);

  fireEvent.click(await screen.findByText(notice.title));
  await screen.findByText('Chi tiết thông báo từ Ban Quản Lý');
  expect(api.patch).toHaveBeenCalledWith('/v1/me/notifications/' + notice.batchId + '/read', null, {
    params: { apartmentId: '10' },
  });
  fireEvent.click(screen.getByRole('button', { name: /đánh dấu đã đọc hết/i }));
  await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/v1/me/notifications/read-all'));
});


it('loads delivery pages and displays the recipient and read state', async () => {
  const batch = { notice, apartmentCount: 6, readApartmentCount: 1 };
  const path = '/v1/notifications/' + notice.batchId;
  api.get.mockImplementation(async (url, config) => {
    if (url === path + '/deliveries') {
      const page = config.params.page;
      return { data: {
        items: [{
          deliveryId: page === 1 ? '42' : '43', apartmentCode: page === 1 ? 'A-101' : 'A-102',
          recipientName: page === 1 ? 'Nguyễn Minh An' : 'Trần Thu Hà',
          status: 'SENT', readAt: page === 1 ? '2026-12-23T08:00:00' : null,
        }],
        pagination: { totalItems: 6 },
      } };
    }
    if (url === path) return { data: batch };
    if (url.endsWith('/summary')) return { data: { batchCount: 1 } };
    return { data: { items: [batch], pagination: { totalItems: 1 } } };
  });
  render(<NotificationsPage currentUser={{ role: 'ACCOUNTANT' }} />);

  fireEvent.click(await screen.findByRole('button', { name: /chi tiết/i }));
  await screen.findByText('Nguyễn Minh An');
  expect(screen.getByText('Đã đọc')).toBeTruthy();
  expect(api.get).toHaveBeenCalledWith(path + '/deliveries', { params: { page: 1, size: 5 } });

  fireEvent.click(screen.getByTitle('2').querySelector('a'));
  await waitFor(() => expect(api.get).toHaveBeenCalledWith(path + '/deliveries', { params: { page: 2, size: 5 } }));
  await screen.findByText('Trần Thu Hà');
  expect(screen.getByText('Đã gửi')).toBeTruthy();
});
