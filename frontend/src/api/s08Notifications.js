export function toNotice(notice) {
  return {
    loaiThongBao: notice.type,
    tieuDe: notice.title,
    noiDung: notice.message,
    maKy: notice.cycleCode,
    tenKy: notice.cycleName,
    nguoiGui: notice.createdBy,
    thoiGianGui: notice.createdAt?.replace('T', ' '),
  };
}

export function toBatch(batch) {
  return {
    ...toNotice(batch.notice),
    id: batch.notice.batchId,
    doiTuongNhan: batch.apartmentCount + ' căn hộ',
    tongNguoiNhan: batch.apartmentCount,
    soLuongDaDoc: batch.readApartmentCount,
  };
}

export function toInboxItem(item) {
  return {
    ...toNotice(item.notice),
    id: item.deliveryId,
    batchId: item.notice.batchId,
    canHoId: item.apartmentId,
    maCanHo: item.apartmentCode,
    daDoc: item.read,
  };
}

export async function loadPropertyOptions(list) {
  const first = await list({ page: 1, size: 100 });
  const items = [...first.data.items];
  for (let page = 2; page <= first.data.pagination?.totalPages; page += 1) {
    const { data } = await list({ page, size: 100 });
    items.push(...data.items);
  }
  return items;
}