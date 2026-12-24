
import { api } from '../api.js';

function buildQuery(params) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'ALL') {
      query.set(key, value);
    }
  });

  const result = query.toString();
  return result ? `?${result}` : '';
}

export function getCollectionReport(filters = {}) {
  const params = {
    periodId: filters.periodId,
    buildingId: filters.buildingId,
  };

  return api(
    'GET',
    `/accounting/collection-reports${buildQuery(params)}`
  );
}

export function getCollectionReportItems(filters = {}) {
  const params = {
    periodId: filters.periodId,
    buildingId: filters.buildingId,
    feeTypeId: filters.feeTypeId,
    apartmentId: filters.apartmentId,
    keyword: filters.keyword?.trim(),
    status: filters.status,
  };

  return api(
    'GET',
    `/accounting/collection-reports/items${buildQuery(params)}`
  );
}
