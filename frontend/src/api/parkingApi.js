import axiosClient from './axiosClient';

const parkingApi = {
  getVehicleTypes: () => axiosClient.get('/v1/parking/vehicle-types'),

  getRegistrations: ({ status = 'ACTIVE', vehicleTypeId, keyword } = {}) =>
    axiosClient.get('/v1/parking/registrations', {
      params: {
        status,
        ...(vehicleTypeId && vehicleTypeId !== 'ALL' ? { vehicleTypeId } : {}),
        ...(keyword && keyword.trim() ? { keyword: keyword.trim() } : {}),
      },
    }),

  generateFees: (periodId) => axiosClient.post('/v1/parking/periods/' + periodId + '/fees'),

  getFeeSummary: () => axiosClient.get('/v1/parking/fee-summary'),

  registerVehicle: (payload) =>
    axiosClient.post('/v1/parking/registrations', {
      apartmentId: String(payload.apartmentId),
      vehicleTypeId: String(payload.vehicleTypeId),
      plate: payload.plate,
      description: payload.description || null,
      startDate: payload.startDate,
    }),

  endRegistration: (id, endDate) =>
    axiosClient.post(`/v1/parking/registrations/${id}/end`, {
      endDate,
    }),

  // Cư dân xem danh sách xe đã đăng ký theo căn hộ được cấp quyền
  getMyParkingRegistrations: ({ apartmentId } = {}) =>
    axiosClient.get('/v1/me/parking-registrations', {
      params: apartmentId ? { apartmentId } : {},
    }),
};

export default parkingApi;
