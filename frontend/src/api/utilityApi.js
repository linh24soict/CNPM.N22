import axiosClient from './axiosClient';

const utilityApi = {
  getRecords: (periodId, { service, keyword } = {}) =>
    axiosClient.get(`/v1/utilities/periods/${periodId}/records`, {
      params: {
        ...(service && service !== 'ALL' ? { service } : {}),
        ...(keyword && keyword.trim() ? { keyword: keyword.trim() } : {}),
      },
    }),

  addRecord: (periodId, payload) =>
    axiosClient.post(`/v1/utilities/periods/${periodId}/records`, {
      apartmentId: Number(payload.apartmentId),
      service: payload.service,
      provider: payload.provider,
      customerCode: payload.customerCode || null,
      oldIndex: payload.oldIndex ?? null,
      newIndex: payload.newIndex ?? null,
      amount: Number(payload.amount),
    }),

  importCsv: (periodId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return axiosClient.post(`/v1/utilities/periods/${periodId}/imports`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  confirmBatch: (periodId) =>
    axiosClient.post(`/v1/utilities/periods/${periodId}/confirm`),
};

export default utilityApi;
