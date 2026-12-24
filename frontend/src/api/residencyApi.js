import axiosClient from './axiosClient';

const authConfig = () => {
  const token = localStorage.getItem('token') || localStorage.getItem('bm_token');
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

const residencyApi = {
  // ===== HỘ GIA ĐÌNH (HO_GIA_DINH) =====
  getHouseholds: (params = {}) =>
    axiosClient.get('/v1/households', { params, ...authConfig() }),

  getHouseholdById: (id) =>
    axiosClient.get(`/v1/households/${id}`, authConfig()),

  moveOutHousehold: (id, payload) =>
    axiosClient.post(`/v1/households/${id}/move-out`, payload, authConfig()),

  // ===== CƯ DÂN / HỒ SƠ CÁ NHÂN (CA_NHAN) =====
  getResidents: (params = {}) =>
    axiosClient.get('/v1/residents', { params, ...authConfig() }),

  getResidentById: (id) =>
    axiosClient.get(`/v1/residents/${id}`, authConfig()),

  createResident: (payload) =>
    axiosClient.post('/v1/residents', payload, authConfig()),

  updateResident: (id, payload) =>
    axiosClient.patch(`/v1/residents/${id}`, payload, authConfig()),

  deleteResident: (id) =>
    axiosClient.delete(`/v1/residents/${id}`, authConfig()),

  // ===== BIẾN ĐỘNG CƯ TRÚ (BIEN_DONG_CU_TRU) =====
  recordChange: (payload) =>
    axiosClient.post('/v1/residency-changes', payload, authConfig()),

  getResidencyChanges: (params = {}) =>
    axiosClient.get('/v1/residency-changes', { params, ...authConfig() }),

  getResidentResidencyChanges: (id, params = {}) =>
    axiosClient.get(`/v1/residents/${id}/residency-changes`, { params, ...authConfig() }),

  // ===== SỞ HỮU CĂN HỘ (SO_HUU_CAN_HO) =====
  getOwners: (apartmentId, params = {}) =>
    axiosClient.get(`/v1/apartments/${apartmentId}/owners`, { params, ...authConfig() }),

  createOwnership: (apartmentId, payload) =>
    axiosClient.post(`/v1/apartments/${apartmentId}/owners`, payload, authConfig()),

  endOwnership: (apartmentId, ownershipId, payload) =>
    axiosClient.patch(`/v1/apartments/${apartmentId}/owners/${ownershipId}`, payload, authConfig()),
};

export default residencyApi;
