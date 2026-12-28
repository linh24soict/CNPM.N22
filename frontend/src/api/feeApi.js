import axiosClient from './axiosClient';

const feeApi = {
  // === S04: Danh mục & Cấu hình khoản thu ===
  getCategories: () => axiosClient.get('/v1/fee-categories'),

  getCategoryById: (id) => axiosClient.get(`/v1/fee-categories/${id}`),

  createCategory: (payload) => axiosClient.post('/v1/fee-categories', payload),

  updateCategory: (id, payload) => axiosClient.put(`/v1/fee-categories/${id}`, payload),

  cancelCategory: (id, payload) =>
    axiosClient.patch('/v1/fee-categories/' + id + '/cancel', payload),

  getConfigurations: (categoryId) =>
    axiosClient.get(`/v1/fee-categories/${categoryId}/configurations`),

  createConfiguration: (categoryId, payload) =>
    axiosClient.post(`/v1/fee-categories/${categoryId}/configurations`, payload),

  applyConfiguration: (configurationId, payload) =>
    axiosClient.post(`/v1/fee-configurations/${configurationId}/applications`, payload),

  // === S05 & S06: Kỳ thu & Tính phí diện tích ===
  getPeriods: () => axiosClient.get('/v1/fee-periods'),

  getPeriodById: (id) => axiosClient.get(`/v1/fee-periods/${id}`),

  createPeriod: (payload) => axiosClient.post('/v1/fee-periods', payload),

  updatePeriod: (id, payload) => axiosClient.put(`/v1/fee-periods/${id}`, payload),

  closePeriod: (id) => axiosClient.post(`/v1/fee-periods/${id}/close`),

  getPeriodObligations: (periodId, buildingId) =>
    axiosClient.get(`/v1/fee-periods/${periodId}/obligations`, {
      params: buildingId && buildingId !== 'ALL' ? { buildingId } : {},
    }),

  previewAreaFees: (periodId, buildingId) =>
    axiosClient.post(`/v1/fee-periods/${periodId}/area-fees/preview`, null, {
      params: buildingId && buildingId !== 'ALL' ? { buildingId } : {},
    }),

  generateAreaFees: (periodId, buildingId) =>
    axiosClient.post(`/v1/fee-periods/${periodId}/area-fees`, null, {
      params: buildingId && buildingId !== 'ALL' ? { buildingId } : {},
    }),

  // === S07: Cổng nộp phí & Đóng góp tự nguyện của Cư dân ===
  getMyPayables: (periodId) =>
    axiosClient.get('/v1/me/payables', {
      params: periodId && periodId !== 'ALL' ? { periodId } : {},
    }),

  getVoluntaryCampaigns: (apartmentId) =>
    axiosClient.get('/v1/me/voluntary-campaigns', { params: { apartmentId } }),

  registerVoluntaryFee: (categoryId, payload) =>
    axiosClient.post(`/v1/fee-categories/${categoryId}/registrations`, payload),

  // S09: Lấy tổng hợp công nợ & nợ quá hạn của cư dân
  getResidentDebt(params = {}) {
    return axiosClient.get('/v1/resident/debt', { params });
  },

  // S09: Lấy lịch sử thanh toán & minh chứng của cư dân
  getResidentPaymentHistory(params = {}) {
    return axiosClient.get('/v1/resident/payment-history', { params });
  },

};

export default feeApi;
