import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ParkingManagementPage from '../pages/s14/ParkingManagementPage';
import parkingApi from '../api/parkingApi';
import feeApi from '../api/feeApi';
import propertyApi from '../api/propertyApi';

vi.mock('../api/parkingApi', () => ({
  default: { getVehicleTypes: vi.fn(), getRegistrations: vi.fn(), getFeeSummary: vi.fn(), generateFees: vi.fn() },
}));
vi.mock('../api/feeApi', () => ({ default: { getPeriods: vi.fn() } }));
vi.mock('../api/propertyApi', () => ({ default: { getApartments: vi.fn() } }));

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
  }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  parkingApi.getVehicleTypes.mockResolvedValue({ data: [] });
  parkingApi.getRegistrations.mockResolvedValue({ data: [] });
  parkingApi.getFeeSummary.mockResolvedValue({ data: [] });
  parkingApi.generateFees.mockResolvedValue({ data: { createdCount: 1, skippedCount: 0 } });
  propertyApi.getApartments.mockResolvedValue({ data: { items: [] } });
  feeApi.getPeriods.mockResolvedValue({ data: [
    { id: '9007199254740993', code: 'KT-12', name: 'Tháng 12', startDate: '2026-12-01', endDate: '2027-01-01' },
    { id: '51', code: 'OLD', name: 'Kỳ đã chốt', startDate: '2026-11-01', endDate: '2026-12-01', status: 'DA_CHOT' },
  ] });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it('lets an accountant generate parking fees for a selected open month', async () => {
  render(<ParkingManagementPage currentUser={{ role: 'ACCOUNTANT' }} />);
  fireEvent.click(screen.getByRole('tab', { name: /biểu phí chuẩn/i }));
  const select = await screen.findByRole('combobox', { name: 'Kỳ thu phí gửi xe' });
  fireEvent.mouseDown(select);
  expect(screen.queryByText('Kỳ đã chốt (OLD)')).toBeNull();
  fireEvent.click(await screen.findByText('Tháng 12 (KT-12)'));
  fireEvent.click(screen.getByRole('button', { name: 'Lập phí gửi xe vào kỳ' }));
  await waitFor(() => expect(parkingApi.generateFees).toHaveBeenCalledWith('9007199254740993'));
});
