import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import axiosClient from '../api/axiosClient';
import feeApi from '../api/feeApi';
import propertyApi from '../api/propertyApi';
import PaymentHistoryPage from '../pages/resident/PaymentHistoryPage';

vi.mock('../api/axiosClient', () => ({ default: { get: vi.fn() } }));
vi.mock('../api/feeApi', () => ({ default: { getMyPayables: vi.fn() } }));
vi.mock('../api/propertyApi', () => ({ default: { getApartments: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('uses the receipt API for list filters, details and the PDF', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
  }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  propertyApi.getApartments.mockResolvedValue({ data: { items: [{ id: '41', code: 'A-101' }] } });
  feeApi.getMyPayables.mockResolvedValue({ data: { apartments: [] } });

  const receipt = {
    receiptId: '9007199254740993', receiptNumber: 'BN-101',
    apartmentCode: 'A-101', buildingName: 'BlueMoon', receivedAmount: 450000, householdHeadName: 'Nguyễn Minh An',
  };
  const allocations = [{ paymentItemId: '34', periodName: 'Tháng 12', feeName: 'Phí quản lý', amount: 450000 }];
  const pdf = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
  axiosClient.get.mockImplementation(async (path) => {
    if (path.endsWith('/details')) return { data: { receipt, allocations } };
    if (path.endsWith('/download')) return pdf;
    return { data: { items: [{ ...receipt, allocations }], pagination: { totalItems: 1 }, totalReceivedAmount: 450000 } };
  });
  const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:receipt');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

  render(<PaymentHistoryPage />);
  await screen.findByText('BN-101');
  expect(axiosClient.get).toHaveBeenCalledWith('/v1/receipts', {
    params: { apartmentId: '41', periodId: undefined, keyword: '', page: 1, size: 8 },
  });

  const search = screen.getByPlaceholderText('Tìm biên nhận');
  fireEvent.change(search, { target: { value: 'BN-101' } });
  fireEvent.keyDown(search, { key: 'Enter', code: 'Enter' });
  await waitFor(() => expect(axiosClient.get).toHaveBeenCalledWith('/v1/receipts', {
    params: { apartmentId: '41', periodId: undefined, keyword: 'BN-101', page: 1, size: 8 },
  }));

  await screen.findByText('BN-101');
  fireEvent.click(screen.getByRole('button', { name: /xem/i }));
  await screen.findByText('Phí quản lý');
  expect(screen.getByText(/Nguyễn Minh An/)).toBeTruthy();
  expect(axiosClient.get).toHaveBeenCalledWith('/v1/receipts/BN-101/details');

  fireEvent.click(screen.getByRole('button', { name: /tải biên nhận PDF/i }));
  await waitFor(() => expect(createUrl).toHaveBeenCalledWith(pdf));
  expect(axiosClient.get).toHaveBeenCalledWith('/v1/receipts/BN-101/download', { responseType: 'blob' });
});
