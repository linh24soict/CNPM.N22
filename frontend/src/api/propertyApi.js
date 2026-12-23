import axiosClient from './axiosClient';

// Đảm bảo luôn đọc được token dù đang lưu ở key 'token' hay 'bm_token'
const authConfig = () => {
  const token = localStorage.getItem('token') || localStorage.getItem('bm_token');
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

const propertyApi = {
  // ===== TÒA NHÀ (TOA_NHA) =====
  getBuildings: (params = {}) =>
    axiosClient.get('/v1/buildings', { params, ...authConfig() }),

  getBuildingById: (id) =>
    axiosClient.get(`/v1/buildings/${id}`, authConfig()),

  createBuilding: (payload) =>
    axiosClient.post('/v1/buildings', payload, authConfig()),

  updateBuilding: (id, payload) =>
    axiosClient.put(`/v1/buildings/${id}`, payload, authConfig()),

  deleteBuilding: (id) =>
    axiosClient.delete(`/v1/buildings/${id}`, authConfig()),

  // ===== CĂN HỘ (CAN_HO) =====
  getApartments: (params = {}) =>
    axiosClient.get('/v1/apartments', { params, ...authConfig() }),

  getApartmentById: (id) =>
    axiosClient.get(`/v1/apartments/${id}`, authConfig()),

  createApartment: (payload) =>
    axiosClient.post('/v1/apartments', payload, authConfig()),

  updateApartment: (id, payload) =>
    axiosClient.put(`/v1/apartments/${id}`, payload, authConfig()),

  deleteApartment: (id) =>
    axiosClient.delete(`/v1/apartments/${id}`, authConfig()),
};

export default propertyApi;
