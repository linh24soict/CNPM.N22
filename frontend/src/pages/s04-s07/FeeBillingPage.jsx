import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Tabs,
  Row,
  Col,
  Card,
  Table,
  Tag,
  Button,
  Input,
  Select,
  DatePicker,
  Space,
  Modal,
  Form,
  InputNumber,
  Radio,
  Typography,
  Statistic,
  Badge,
  Empty,
  Alert,
  message,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  CalculatorOutlined,
  CheckCircleOutlined,
  FileAddOutlined,
  SearchOutlined,
  DollarOutlined,
  TeamOutlined,
  SendOutlined,
  FilterOutlined,
  StopOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import feeApi from '../../api/feeApi';
import propertyApi from '../../api/propertyApi';
import api from '../../api/axiosClient';
import { loadPropertyOptions } from '../../api/s08Notifications';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const FEE_GROUP_META = {
  THU_HO: { label: 'Thu hộ tiện ích', color: 'cyan' },
  BAT_BUOC: { label: 'Khoản thu bắt buộc', color: 'green' },
  TU_NGUYEN: { label: 'Đóng góp tự nguyện', color: 'blue' },
};

const CALC_METHOD_META = {
  DIEN_TICH: 'Theo diện tích căn hộ (m²)',
  DIEN_TICH_BAC_THANG: 'Theo diện tích bậc thang (m²)',
  CO_DINH: 'Cố định theo căn hộ',
  SO_TIEN_TU_NGUYEN: 'Tự nguyện theo hộ đóng góp',
  SO_TIEN_CO_DINH: 'Tự nguyện mức cố định',
};

const ROUNDING_META = {
  LAM_TRON_DONG: 'Làm tròn đến đồng (Half-up)',
  LAM_TRON_NGHIN: 'Làm tròn 1.000đ (Half-up)',
};

const OBLIGATION_STATUS_META = {
  CHUA_NOP: { label: 'Chưa nộp', color: 'orange' },
  NOP_MOT_PHAN: { label: 'Nộp một phần', color: 'gold' },
  DA_NOP_DU: { label: 'Đã nộp đủ', color: 'green' },
  QUA_HAN: { label: 'Quá hạn', color: 'red' },
  DA_DONG_GOP: { label: 'Đã đóng góp (Tự nguyện)', color: 'blue' },
};


function applyRounding(amount, rule) {
  if (rule === 'LAM_TRON_NGHIN') return Math.round(amount / 1000) * 1000;
  if (rule === 'LAM_TRON_2_SO') return Math.round(amount * 100) / 100;
  return Math.round(amount);
}

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

// Ngày kết thúc (validTo) không tính vào thời gian hiệu lực
function configState(validFrom, validTo) {
  const today = dayjs().format('YYYY-MM-DD');
  if (validFrom > today) return 'CHUA_HIEU_LUC';
  return !validTo || validTo > today ? 'DANG_HIEU_LUC' : 'HET_HIEU_LUC';
}

function mapConfigs(data, categoryId) {
  return (data || []).map((c) => ({
    id: String(c.id),
    loaiKhoanThuId: String(categoryId),
    phienBan: `v${c.version}`,
    donGia: Number(c.unitPrice || 0),
    cachTinh: c.calculationMethod,
    chuKy: c.cycle,
    quyTacLamTron: c.roundingRule,
    tuNgay: c.validFrom,
    denNgay: c.validTo,
    trangThai: configState(c.validFrom, c.validTo),
  }));
}

// Backend từ chối cả lô nếu có một căn đã áp dụng, khi đó thử từng căn và bỏ qua căn trùng
async function applyToApartments(configurationId, apartmentIds, validFrom, validTo) {
  let skipped = 0;
  for (let i = 0; i < apartmentIds.length; i += 500) {
    const batch = apartmentIds.slice(i, i + 500);
    try {
      await feeApi.applyConfiguration(configurationId, { apartmentIds: batch, validFrom, validTo });
    } catch {
      for (const id of batch) {
        try {
          await feeApi.applyConfiguration(configurationId, { apartmentIds: [id], validFrom, validTo });
        } catch (err) {
          // axiosClient có thể trả lỗi ở dạng khác nhau
          const status = err?.status ?? err?.response?.status;
          if (status && status !== 409) throw err;
          skipped += 1;
        }
      }
    }
  }
  return skipped;
}

export default function FeeBillingPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'ACCOUNTANT', username: 'accountant.demo' };
    } catch {
      return { role: 'ACCOUNTANT', username: 'accountant.demo' };
    }
  }, [currentUser]);

  // RBAC: ADMIN và ACCOUNTANT được quản lý cấu hình; ADMIN, MANAGER, ACCOUNTANT được hủy loại khoản thu.
  const canEdit = user?.role === 'ADMIN' || user?.role === 'ACCOUNTANT';
  const canCancel = ['ADMIN', 'MANAGER', 'ACCOUNTANT'].includes(user?.role);

  const [activeTab, setActiveTab] = useState('configs');
  const [feeTypes, setFeeTypes] = useState([]);
  const [feeConfigs, setFeeConfigs] = useState([]);
  const [billingPeriods, setBillingPeriods] = useState([]);
  const [obligations, setObligations] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Tab 1 states
  const [selectedFeeTypeId, setSelectedFeeTypeId] = useState('');
  const [feeTypeSearch, setFeeTypeSearch] = useState('');
  const [isAddFeeTypeOpen, setIsAddFeeTypeOpen] = useState(false);
  const [isAddConfigOpen, setIsAddConfigOpen] = useState(false);
  const [isCancelFeeTypeOpen, setIsCancelFeeTypeOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancellingFeeType, setIsCancellingFeeType] = useState(false);
  const [feeTypeForm] = Form.useForm();
  const [configForm] = Form.useForm();

  // Tab 2 states (Tính phí dịch vụ & quản lý định kỳ)
  const [calcPeriodId, setCalcPeriodId] = useState('');

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, perRes, buildingItems, apartmentItems] = await Promise.all([
        feeApi.getCategories(),
        feeApi.getPeriods(),
        loadPropertyOptions(propertyApi.getBuildings),
        loadPropertyOptions(propertyApi.getApartments),
      ]);

const mappedTypes = (catRes?.data || []).map((c) => {
  const isVol = c.group === 'TU_NGUYEN';
  return {
    id: String(c.id),
    maLoai: c.code,
    tenLoai: c.name,
    nhomKhoanThu: isVol ? 'TU_NGUYEN' : c.group === 'THU_HO' ? 'THU_HO' : 'BAT_BUOC',
    batBuoc: !isVol,
    moTa: c.description || '',
    trangThai: c.status || 'HOAT_DONG',
    lyDoHuy: c.cancellationReason || '',
  };
});

      const mappedPeriods = (perRes?.data || []).map((p) => ({
        id: String(p.id),
        maKy: p.code,
        tenKy: p.name,
        loaiKy: String(p.code || '').startsWith('DOT-') ? 'DONG_GOP_THEO_DOT' : 'DINH_KY_THANG',
        tuNgay: p.startDate,
        denNgay: p.endDate,
        hanNop: p.dueDate || p.endDate,
        trangThai: p.closedAt ? 'DA_CHOT' : 'DANG_MO',
        chotLuc: p.closedAt || null,
      }));

      const mappedBuildings = buildingItems.map((b) => ({
        id: String(b.buildingId),
        code: b.buildingCode,
        name: b.name,
      }));

      const mappedApartments = apartmentItems.map((a) => ({
        id: String(a.id),
        maCanHo: a.code || a.apartmentCode,
        buildingId: String(a.buildingId || a.building?.id || ''),
        tenToaNha: a.building?.code || 'Tòa nhà',
        chuHo: a.ownerName || '—',
        dienTich: Number(a.area || 0),
      }));

      setFeeTypes(mappedTypes);
      setSelectedFeeTypeId((prev) =>
        prev && mappedTypes.some((t) => t.id === prev) ? prev : mappedTypes[0]?.id || ''
      );

      setBillingPeriods(mappedPeriods);
      const monthly = mappedPeriods.filter((p) => p.loaiKy === 'DINH_KY_THANG');
      setCalcPeriodId((prev) =>
        monthly.some((p) => p.id === prev)
          ? prev
          : (monthly.find((p) => p.trangThai === 'DANG_MO') || monthly[0])?.id || ''
      );

      setBuildings(mappedBuildings);
      setApartments(mappedApartments);

    } catch (err) {
      message.error(err?.message || 'Không tải được dữ liệu quản lý thu phí');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    if (!selectedFeeTypeId) return;
    let active = true;
    setFeeConfigs([]);
    feeApi
      .getConfigurations(selectedFeeTypeId)
      .then((res) => {
        if (active) setFeeConfigs(mapConfigs(res?.data, selectedFeeTypeId));
      })
      .catch((err) => {
        if (active) message.error(err?.message || 'Không tải được cấu hình đơn giá');
      });
    return () => {
      active = false;
    };
  }, [selectedFeeTypeId]);

  const [calcBuildingFilter, setCalcBuildingFilter] = useState('ALL');
  const [previewRows, setPreviewRows] = useState([]);

  // Tab 3 states (Lập kỳ thu & Khoản phải nộp / Đóng góp)
  const [selectedPeriodFilter, setSelectedPeriodFilter] = useState('ALL');
  const [obligationStatusFilter, setObligationStatusFilter] = useState('ALL');
  const [obligationKeyword, setObligationKeyword] = useState('');
  const [isCreatePeriodOpen, setIsCreatePeriodOpen] = useState(false);
  const [periodForm] = Form.useForm();

  const [obligationRevision, setObligationRevision] = useState(0);

  useEffect(() => {
    const targets =
      selectedPeriodFilter === 'ALL'
        ? billingPeriods
        : billingPeriods.filter((p) => p.id === selectedPeriodFilter);
    let active = true;
    setObligations([]);
    Promise.all(
      targets.map(async (period) => {
        const obRes = await feeApi.getPeriodObligations(period.id);
        const list = obRes?.data?.obligations || [];
        return list.map((o) => ({
          id: String(o.payableId),
          kyThuId: period.id,
          maKy: period.maKy,
          tenKy: period.tenKy,
          canHoId: String(o.apartmentId),
          maCanHo: o.apartmentCode || '—',
          chuHo: apartments.find((a) => a.id === String(o.apartmentId))?.chuHo || '—',
          loaiKhoanThuId: '',
          tenKhoanThu: o.feeName || o.feeCode || 'Khoản phí',
          nhomKhoanThu:
            o.group === 'THU_HO' ? 'THU_HO' :
              o.group === 'TU_NGUYEN' || String(o.feeCode || '').startsWith('Q-') ? 'TU_NGUYEN' : 'BAT_BUOC',
          soLuong: Number(o.quantity || 0),
          donGiaChot: Number(o.unitPrice || 0),
          thanhTien: Number(o.amount || 0),
          daNop: Number(o.paidAmount || 0),
          hanNop: period.hanNop,
          trangThai: o.status || 'CHUA_NOP',
          canCuTinhChat:
            o.group === 'TU_NGUYEN'
              ? 'Đăng ký tự nguyện'
              : o.calculationBasis?.cach_tinh === 'DIEN_TICH_BAC_THANG'
              ? `${Number(o.quantity || 0)} m² theo bậc giá`
              : `${Number(o.quantity || 0)} × ${formatVND(o.unitPrice)}`,
        }));
      })
    )
      .then((groups) => {
        if (active) setObligations(groups.flat());
      })
      .catch((err) => {
        if (active) message.error(err?.message || 'Không tải được danh sách khoản phải nộp');
      });
    return () => {
      active = false;
    };
  }, [selectedPeriodFilter, billingPeriods, apartments, obligationRevision]);

  const selectedFeeType = useMemo(
    () => feeTypes.find((f) => f.id === selectedFeeTypeId) || feeTypes[0] || null,
    [feeTypes, selectedFeeTypeId]
  );

  const filteredFeeTypes = useMemo(() => {
    const q = feeTypeSearch.trim().toLowerCase();
    if (!q) return feeTypes;
    return feeTypes.filter(
      (f) => f.tenLoai.toLowerCase().includes(q) || f.maLoai.toLowerCase().includes(q)
    );
  }, [feeTypes, feeTypeSearch]);

  const currentTypeConfigs = useMemo(
    () => feeConfigs.filter((c) => c.loaiKhoanThuId === selectedFeeType?.id),
    [feeConfigs, selectedFeeType]
  );

  // Đơn giá đang hiệu lực của các khoản bắt buộc
  const [activePrices, setActivePrices] = useState([]);
  useEffect(() => {
    let active = true;
    Promise.all(
      feeTypes
        .filter((t) => t.batBuoc)
        .map(async (t) => {
          const res = await feeApi.getConfigurations(t.id);
          const current = mapConfigs(res?.data, t.id).find((c) => c.trangThai === 'DANG_HIEU_LUC');
          return current ? { ...current, tenLoai: t.tenLoai } : null;
        })
    )
      .then((list) => {
        if (active) setActivePrices(list.filter(Boolean));
      })
      .catch(() => {
        if (active) setActivePrices([]);
      });
    return () => {
      active = false;
    };
  }, [feeTypes, feeConfigs]);

  // Tab 1: Tạo loại khoản thu mới
   // Tab 1: Tạo loại khoản thu mới
const handleCreateFeeType = async (values) => {
  try {
    const isVoluntary = values.nhomKhoanThu === 'TU_NGUYEN';
    const res = await feeApi.createCategory({
      code: values.maLoai.trim().toUpperCase(),
      name: values.tenLoai.trim(),
      group: isVoluntary ? 'TU_NGUYEN' : 'BAT_BUOC',
      description: values.moTa?.trim() || '',
    });
    setIsAddFeeTypeOpen(false);
    feeTypeForm.resetFields();
    message.success(`Đã thêm khoản thu "${values.tenLoai.trim()}"`);
    await loadInitialData();
    if (res?.data?.id) setSelectedFeeTypeId(String(res.data.id));
  } catch (err) {
    message.error(err?.message || 'Thêm khoản thu thất bại');
  }
};

const handleCancelFeeType = async () => {
  const reason = cancelReason.trim();
  if (!reason || !selectedFeeType) {
    message.warning('Vui lòng nhập lý do hủy khoản thu');
    return;
  }
  setIsCancellingFeeType(true);
  try {
    await feeApi.cancelCategory(selectedFeeType.id, { reason });
    message.success('Đã hủy khoản thu');
    setIsCancelFeeTypeOpen(false);
    setCancelReason('');
    await loadInitialData();
  } catch (err) {
    message.error(err?.message || err?.response?.data?.message || 'Hủy khoản thu thất bại');
  } finally {
    setIsCancellingFeeType(false);
  }
};

  // Tab 1: Thêm phiên bản cấu hình đơn giá mới
const handleCreateConfig = async (values) => {
  if (!selectedFeeType) return;
  const isVoluntary = selectedFeeType.nhomKhoanThu === 'TU_NGUYEN';
  const codeUpper = String(selectedFeeType.maLoai || '').toUpperCase();
  const nameLower = String(selectedFeeType.tenLoai || '').toLowerCase();

  const isServiceFee = codeUpper === 'P-DVCC' || nameLower.includes('dịch vụ');
  const isMgmtFee = codeUpper === 'P-QLCC' || nameLower.includes('quản lý');

  if (isServiceFee && (values.donGia < 2500 || values.donGia > 16500)) {
    message.warning('Phí dịch vụ chung cư theo quy định dao động từ 2.500 đến 16.500 đ/m²/tháng');
    return;
  }
  if (isMgmtFee && values.donGia < 7000) {
    message.warning('Phí quản lý chung cư BlueMoon áp dụng mức từ 7.000 đ/m²/tháng');
    return;
  }

    try {
      const cfgRes = await feeApi.createConfiguration(selectedFeeType.id, {
        unitPrice: isVoluntary ? 0 : Number(values.donGia),
        calculationMethod: isVoluntary ? 'SO_TIEN_TU_NGUYEN' : values.cachTinh,
        cycle: 'THANG',
        roundingRule: values.quyTacLamTron,
        validFrom: values.tuNgay.format('YYYY-MM-DD'),
        validTo: values.denNgay ? values.denNgay.format('YYYY-MM-DD') : null,
      });

      const createdConfigId = cfgRes?.data?.id;
      // Không áp dụng trước khoản tự nguyện, nếu không cư dân sẽ không đăng ký được
      const targetIds = isVoluntary
        ? []
        : values.phamViApDung === 'TOAN_BO'
        ? apartments.map((a) => a.id)
        : values.canHoIds || [];

      setIsAddConfigOpen(false);
      configForm.resetFields();

      // Cấu hình đã được tạo: lỗi áp dụng phải báo riêng để không tạo lại lần nữa
      try {
        if (createdConfigId && targetIds.length > 0) {
          await applyToApartments(
            createdConfigId,
            targetIds,
            values.tuNgay.format('YYYY-MM-DD'),
            values.denNgay ? values.denNgay.format('YYYY-MM-DD') : null
          );
        }
        message.success(`Đã lưu cấu hình mới cho ${selectedFeeType.tenLoai}`);
      } catch (err) {
        message.warning(`Đã tạo cấu hình nhưng chưa áp dụng đủ căn hộ: ${err?.message || 'lỗi không rõ'}`);
      }

      const reloadCfg = await feeApi.getConfigurations(selectedFeeType.id);
      setFeeConfigs(mapConfigs(reloadCfg?.data, selectedFeeType.id));
    } catch (err) {
      message.error(err?.message || 'Lưu cấu hình đơn giá thất bại');
    }
  };

  // Tab 2: Tính phí tự động theo diện tích căn hộ
  const handleRunFeeCalculation = async () => {
    if (!calcPeriodId) {
      message.warning('Vui lòng chọn kỳ thu áp dụng');
      return;
    }
    try {
      const res = await feeApi.previewAreaFees(calcPeriodId, calcBuildingFilter);
      const items = res?.data?.fees || [];
      const byApt = new Map();
      items.forEach((it) => {
        const aptId = String(it.apartmentId);
        if (!byApt.has(aptId)) {
          const aptInfo = apartments.find((a) => a.id === aptId);
          byApt.set(aptId, {
            key: aptId,
            canHoId: aptId,
            maCanHo: it.apartmentCode || aptInfo?.maCanHo || '—',
            tenToaNha: aptInfo?.tenToaNha || '—',
            chuHo: aptInfo?.chuHo || '—',
            dienTich: Number(it.area || aptInfo?.dienTich || 0),
            phiDichVu: 0,
            phiQuanLy: 0,
            tongCong: 0,
            trangThai: it.payableId ? 'DA_CHOT' : 'CHO_CHOT',
          });
        }
        const row = byApt.get(aptId);
        const amt = Number(it.amount || 0);
        if (String(it.feeCode || '').includes('QL')) {
          row.phiQuanLy += amt;
        } else {
          row.phiDichVu += amt;
        }
        row.tongCong += amt;
      });
      const rows = Array.from(byApt.values());
      setPreviewRows(rows);
      message.success(`Đã tính phí tự động cho ${rows.length} căn hộ theo diện tích`);
    } catch (err) {
      message.error(err?.message || 'Tính phí tự động thất bại');
    }
  };

  // Tab 2 -> Tab 3: Chốt số liệu & Phát sinh KHOAN_PHAI_NOP vào kỳ thu
  const handleFinalizeToBillingPeriod = async () => {
    if (previewRows.length === 0 || !calcPeriodId) {
      message.warning('Vui lòng bấm "Tính phí tự động hàng loạt" trước khi chốt số liệu');
      return;
    }
    try {
      await feeApi.generateAreaFees(calcPeriodId, calcBuildingFilter);
      setPreviewRows((prev) => prev.map((r) => ({ ...r, trangThai: 'DA_CHOT' })));
      message.success('Đã chốt khoản phải nộp sang kỳ thu thành công');
      setSelectedPeriodFilter(calcPeriodId);
      setObligationRevision((value) => value + 1);
      setActiveTab('billing');
    } catch (err) {
      message.error(err?.message || 'Chốt số liệu thất bại');
    }
  };

  // Tab 3: Lập kỳ thu / đợt vận động mới
  const handleCreatePeriod = async (values) => {
    const isCampaignCode = values.maKy.trim().toUpperCase().startsWith('DOT-');
    if (isCampaignCode !== (values.loaiKy === 'DONG_GOP_THEO_DOT')) {
      message.warning('Mã đợt đóng góp phải bắt đầu bằng "DOT-", mã kỳ thu hàng tháng thì không');
      return;
    }
    try {
      await feeApi.createPeriod({
        code: values.maKy.trim().toUpperCase(),
        name: values.tenKy.trim(),
        // Backend yêu cầu đúng một tháng: từ ngày 1 đến ngày 1 tháng kế tiếp
        startDate: values.thang.startOf('month').format('YYYY-MM-DD'),
        endDate: values.thang.startOf('month').add(1, 'month').format('YYYY-MM-DD'),
        dueDate: values.hanNop.format('YYYY-MM-DD'),
      });
      setIsCreatePeriodOpen(false);
      periodForm.resetFields();
      message.success(`Đã lập ${values.tenKy.trim()}`);
      await loadInitialData();
    } catch (err) {
      message.error(err?.message || 'Tạo kỳ thu thất bại');
    }
  };

  const handleClosePeriod = async (periodId) => {
    try {
      await feeApi.closePeriod(periodId);
      message.success('Đã đóng/chốt kỳ thu thành công');
      await loadInitialData();
    } catch (err) {
      message.error(err?.message || 'Đóng kỳ thu thất bại');
    }
  };

  // Tab 3: Gửi thông báo thu tiền cho các căn còn nợ của kỳ đang chọn
  const handleSendNotice = () => {
    if (selectedPeriodFilter === 'ALL') {
      message.warning('Vui lòng chọn một kỳ thu cụ thể để gửi thông báo');
      return;
    }
    const period = billingPeriods.find((p) => p.id === selectedPeriodFilter);
    Modal.confirm({
      title: 'Gửi thông báo thu tiền',
      content: `Gửi tới các căn hộ còn dư nợ của ${period?.tenKy || 'kỳ đã chọn'}?`,
      okText: 'Gửi',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await api.post('/v1/notifications/billing', {
            billingCycleId: selectedPeriodFilter,
            channels: ['IN_APP'],
            type: 'THONG_BAO_KY_THU',
            targetStatus: 'UNPAID_ONLY',
          });
          message.success('Đã gửi thông báo trong ứng dụng');
        } catch (err) {
          message.error(err?.message || 'Gửi thông báo thất bại');
        }
      },
    });
  };

  const filteredObligations = useMemo(() => {
    return obligations.filter((item) => {
      const matchPeriod =
        selectedPeriodFilter === 'ALL' || item.kyThuId === selectedPeriodFilter;
      const matchStatus =
        obligationStatusFilter === 'ALL' || item.trangThai === obligationStatusFilter;
      const q = obligationKeyword.trim().toLowerCase();
      const matchKeyword =
        !q ||
        item.maCanHo.toLowerCase().includes(q) ||
        item.chuHo.toLowerCase().includes(q) ||
        item.tenKhoanThu.toLowerCase().includes(q) ||
        item.maKy.toLowerCase().includes(q);
      return matchPeriod && matchStatus && matchKeyword;
    });
  }, [obligations, selectedPeriodFilter, obligationStatusFilter, obligationKeyword]);

    const billingSummary = useMemo(() => {
    let tongPhaiThuBatBuoc = 0;
    let daThuBatBuoc = 0;
    let tongDongGopTuNguyen = 0;
    const paidApartmentSet = new Set();
    const totalApartmentSet = new Set();

    filteredObligations.forEach((item) => {
      totalApartmentSet.add(item.canHoId);
      if (item.nhomKhoanThu === 'TU_NGUYEN') {
        tongDongGopTuNguyen += item.daNop;
        if (item.daNop > 0) paidApartmentSet.add(item.canHoId);
      } else {
        tongPhaiThuBatBuoc += item.thanhTien;
        daThuBatBuoc += item.daNop;
        if (item.trangThai === 'DA_NOP_DU') paidApartmentSet.add(item.canHoId);
      }
    });

    return {
      tongPhaiThuBatBuoc,
      daThuBatBuoc,
      conNoBatBuoc: Math.max(0, tongPhaiThuBatBuoc - daThuBatBuoc),
      tongDongGopTuNguyen,
      soHoDaNop: paidApartmentSet.size,
      tongSoHo: totalApartmentSet.size,
    };
  }, [filteredObligations]);


  // TAB 1: Danh mục & Cấu hình khoản thu
  const renderTabConfigs = () => (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={8}>
        <Card
          title="Danh mục loại khoản thu"
          extra={
            canEdit && (
              <Button
                type="primary"
                size="small"
                icon={<PlusOutlined />}
                style={{ backgroundColor: PRIMARY_COLOR }}
                onClick={() => setIsAddFeeTypeOpen(true)}
              >
                Thêm khoản thu
              </Button>
            )
          }
          styles={{ body: { padding: 12 } }}
        >
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm mã hoặc tên khoản thu..."
            value={feeTypeSearch}
            onChange={(e) => setFeeTypeSearch(e.target.value)}
            style={{ marginBottom: 12 }}
          />
          <Space direction="vertical" style={{ width: '100%' }} size={8}>
            {filteredFeeTypes.map((item) => {
              const isSelected = selectedFeeType?.id === item.id;
              const groupMeta = FEE_GROUP_META[item.nhomKhoanThu] || {
                label: item.nhomKhoanThu,
                color: 'default',
              };
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedFeeTypeId(item.id)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    border: isSelected ? `1.5px solid ${PRIMARY_COLOR}` : '1px solid #f0f0f0',
                    backgroundColor: isSelected ? ACCENT_BG : '#fff',
                  }}
                >
                  <Row justify="space-between" align="middle">
                    <Text strong style={{ color: PRIMARY_COLOR }}>
                      {item.tenLoai}
                    </Text>
                    <Space size={4}>
                      {item.trangThai === 'DA_HUY' && <Tag color="red">Đã hủy</Tag>}
                      <Tag color={groupMeta.color}>{groupMeta.label}</Tag>
                    </Space>
                  </Row>
                  <div style={{ marginTop: 4 }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Mã: {item.maLoai} · {item.batBuoc ? 'Bắt buộc hàng tháng' : 'Tự nguyện theo đợt'}
                    </Text>
                  </div>
                </div>
              );
            })}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={16}>
        {selectedFeeType ? (
          <Card
            title={
              <Space>
                <span>Chi tiết cấu hình đơn giá: {selectedFeeType.tenLoai}</span>
                <Tag>{selectedFeeType.maLoai}</Tag>
                {selectedFeeType.trangThai === 'DA_HUY' && <Tag color="red">Đã hủy</Tag>}
              </Space>
            }
            extra={
              <Space>
                {canCancel && selectedFeeType.trangThai !== 'DA_HUY' && (
                  <Button danger size="small" icon={<StopOutlined />}
                    onClick={() => setIsCancelFeeTypeOpen(true)}>
                    Hủy khoản thu
                  </Button>
                )}
                {canEdit && selectedFeeType.trangThai !== 'DA_HUY' && (
                <Button
                  type="primary"
                  size="small"
                  icon={<PlusOutlined />}
                  style={{ backgroundColor: PRIMARY_COLOR }}
                  onClick={() => {
                    const isVoluntary = selectedFeeType?.nhomKhoanThu === 'TU_NGUYEN';
                    const codeUpper = String(selectedFeeType?.maLoai || '').toUpperCase();
                    const isStandardAreaFee = codeUpper === 'P-DVCC' || codeUpper === 'P-QLCC';

                    configForm.resetFields();
                    configForm.setFieldsValue({
                      cachTinh: isVoluntary
                        ? 'SO_TIEN_TU_NGUYEN'
                        : isStandardAreaFee
                        ? 'DIEN_TICH'
                        : undefined,
                      donGia: isVoluntary ? 0 : undefined,
                      quyTacLamTron: 'LAM_TRON_NGHIN',
                      phamViApDung: 'TOAN_BO',
                      tuNgay: dayjs(),
                    });
                    setIsAddConfigOpen(true);
                  }}
                >
                  Thêm phiên bản cấu hình
                </Button>
                )}
              </Space>
            }
          >
            {selectedFeeType.trangThai === 'DA_HUY' && (
              <Alert type="warning" showIcon style={{ marginBottom: 16 }}
                message="Khoản thu đã hủy" description={selectedFeeType.lyDoHuy || undefined} />
            )}
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
              message={selectedFeeType.moTa}
            />

            <Table
              rowKey="id"
              size="middle"
              pagination={false}
              scroll={{ x: 780 }}
              dataSource={currentTypeConfigs}
              columns={[
                {
                  title: 'Phiên bản',
                  dataIndex: 'phienBan',
                  key: 'phienBan',
                  render: (val) => <Text strong>{val}</Text>,
                },
                {
                  title: 'Đơn giá',
                  dataIndex: 'donGia',
                  key: 'donGia',
render: (val, rec) =>
  rec.cachTinh === 'DIEN_TICH_BAC_THANG' ? (
    <Tag>Theo bậc giá</Tag>
  ) : rec.cachTinh !== 'SO_TIEN_CO_DINH' && selectedFeeType?.nhomKhoanThu === 'TU_NGUYEN' ? (
    <Tag color="blue">Tự nguyện theo đợt</Tag>
  ) : (
    <Text strong>
      {formatVND(val)} / {rec.cachTinh === 'DIEN_TICH' ? 'm²' : 'căn hộ'}
    </Text>
  ),
                },
                {
                  title: 'Cách tính',
                  dataIndex: 'cachTinh',
                  key: 'cachTinh',
                  render: (val) => CALC_METHOD_META[val] || val,
                },
                {
                  title: 'Quy tắc làm tròn',
                  dataIndex: 'quyTacLamTron',
                  key: 'quyTacLamTron',
                  render: (val) => ROUNDING_META[val] || val,
                },
                {
                  title: 'Thời gian áp dụng',
                  key: 'period',
                  render: (_, rec) => `${rec.tuNgay} → ${rec.denNgay || 'Không thời hạn'}`,
                },
                {
                  title: 'Trạng thái',
                  dataIndex: 'trangThai',
                  key: 'trangThai',
                  render: (st) =>
                    st === 'DANG_HIEU_LUC' ? (
                      <Tag color="green">Đang hiệu lực</Tag>
                    ) : st === 'CHUA_HIEU_LUC' ? (
                      <Tag color="blue">Chưa hiệu lực</Tag>
                    ) : (
                      <Tag color="default">Hết hiệu lực</Tag>
                    ),
                },
              ]}
            />
          </Card>
        ) : (
          <Card>
            <Empty description="Chọn một loại khoản thu bên trái để xem cấu hình đơn giá" />
          </Card>
        )}
      </Col>
    </Row>
  );

  // TAB 2: Tính phí dịch vụ & quản lý định kỳ
  const renderTabCalculation = () => {
    const totalPreviewAmount = previewRows.reduce((acc, r) => acc + r.tongCong, 0);

    return (
      <Card
        title="Tính phí dịch vụ & phí quản lý định kỳ theo diện tích căn hộ"
        extra={
          canEdit && (
            <Space>
              <Button
                type="primary"
                icon={<CalculatorOutlined />}
                style={{ backgroundColor: PRIMARY_COLOR }}
                onClick={handleRunFeeCalculation}
              >
                Tính phí tự động hàng loạt
              </Button>
              <Button
                icon={<CheckCircleOutlined />}
                disabled={previewRows.length === 0}
                onClick={handleFinalizeToBillingPeriod}
              >
                Chốt số liệu & Chuyển sang kỳ thu
              </Button>
            </Space>
          )
        }
      >
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={8}>
            <Text strong>Kỳ thu tháng áp dụng:</Text>
            <Select
              style={{ width: '100%', marginTop: 4 }}
              value={calcPeriodId}
              onChange={(value) => { setCalcPeriodId(value); setPreviewRows([]); }}
              options={billingPeriods
                .filter((p) => p.loaiKy === 'DINH_KY_THANG')
                .map((p) => ({ label: `${p.tenKy} (${p.maKy})`, value: p.id }))}
            />
          </Col>
          <Col xs={24} md={8}>
            <Text strong>Phạm vi tòa nhà:</Text>
                     <Select
           style={{ width: '100%', marginTop: 4 }}
           value={calcBuildingFilter}
           onChange={(value) => { setCalcBuildingFilter(value); setPreviewRows([]); }}
           options={[
             { label: 'Tất cả tòa nhà (BlueMoon)', value: 'ALL' },
             ...buildings.map((b) => ({ label: `${b.code} - ${b.name}`, value: b.id })),
           ]}
         />
          </Col>
          <Col xs={24} md={8}>
            <Text strong>Đơn giá đang hiệu lực:</Text>
            <div style={{ marginTop: 6 }}>
              {activePrices.length === 0 && <Text type="secondary">Chưa có đơn giá hiệu lực</Text>}
              {activePrices.map((c) => (
                <Tag color="green" key={c.loaiKhoanThuId}>
                  {c.tenLoai}:{' '}
                  {c.cachTinh === 'DIEN_TICH_BAC_THANG'
                    ? 'theo bậc giá'
                    : `${formatVND(c.donGia)}/${c.cachTinh === 'DIEN_TICH' ? 'm²' : 'căn hộ'}`}
                </Tag>
              ))}
            </div>
          </Col>
        </Row>

        <Table
          rowKey="key"
          dataSource={previewRows}
          locale={{
            emptyText: (
              <Empty description='Nhấn "Tính phí tự động hàng loạt" để xem bảng tính chi tiết từng căn hộ' />
            ),
          }}
          pagination={false}
          scroll={{ x: 860 }}
          columns={[
            {
              title: 'Mã căn hộ',
              dataIndex: 'maCanHo',
              key: 'maCanHo',
              render: (val, rec) => (
                <Space direction="vertical" size={0}>
                  <Text strong>{val}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {rec.tenToaNha}
                  </Text>
                </Space>
              ),
            },
            { title: 'Chủ hộ', dataIndex: 'chuHo', key: 'chuHo' },
            {
              title: 'Diện tích (m²)',
              dataIndex: 'dienTich',
              key: 'dienTich',
              align: 'right',
              render: (v) => `${v.toFixed(1)} m²`,
            },
            {
              title: 'Phí dịch vụ (VNĐ)',
              dataIndex: 'phiDichVu',
              key: 'phiDichVu',
              align: 'right',
              render: (v) => formatVND(v),
            },
            {
              title: 'Phí quản lý (VNĐ)',
              dataIndex: 'phiQuanLy',
              key: 'phiQuanLy',
              align: 'right',
              render: (v) => formatVND(v),
            },
            {
              title: 'Tổng cộng (VNĐ)',
              dataIndex: 'tongCong',
              key: 'tongCong',
              align: 'right',
              render: (v) => (
                <Text strong style={{ color: PRIMARY_COLOR }}>
                  {formatVND(v)}
                </Text>
              ),
            },
            {
              title: 'Trạng thái',
              dataIndex: 'trangThai',
              key: 'trangThai',
              render: (st) =>
                st === 'DA_CHOT' ? (
                  <Tag color="green">Đã chốt sang kỳ thu</Tag>
                ) : (
                  <Tag color="gold">Chờ chốt</Tag>
                ),
            },
          ]}
          footer={() => (
            <Row justify="space-between" align="middle">
              <Text>Tổng số căn hộ tính phí: {previewRows.length} căn</Text>
              <Text strong style={{ fontSize: 15, color: PRIMARY_COLOR }}>
                Tổng tiền dự thu định kỳ: {formatVND(totalPreviewAmount)}
              </Text>
            </Row>
          )}
        />
      </Card>
    );
  };

  // TAB 3: Lập kỳ thu & Khoản phải nộp / Đóng góp
  const renderTabBilling = () => (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Tổng phải thu (Phí dịch vụ & Quản lý bắt buộc)"
              value={billingSummary.tongPhaiThuBatBuoc}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: PRIMARY_COLOR }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Đã thu phí bắt buộc / Còn nợ"
              value={billingSummary.daThuBatBuoc}
              suffix={`đ (Nợ: ${billingSummary.conNoBatBuoc.toLocaleString('vi-VN')}đ)`}
              valueStyle={{ color: '#2e7d32' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Quỹ đóng góp tự nguyện đã vận động"
              value={billingSummary.tongDongGopTuNguyen}
              suffix={`đ (${billingSummary.soHoDaNop}/${billingSummary.tongSoHo} hộ đã nộp)`}
              prefix={<TeamOutlined />}
              valueStyle={{ color: '#0958d9' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="Danh sách Kỳ thu & Khoản phải nộp / Đóng góp theo hộ gia đình"
        extra={
          canEdit && (
            <Space wrap>
              <Button
                type="primary"
                icon={<FileAddOutlined />}
                style={{ backgroundColor: PRIMARY_COLOR }}
                onClick={() => setIsCreatePeriodOpen(true)}
              >
                Lập kỳ thu / Đợt đóng góp
              </Button>
              <Button
                icon={<SendOutlined />}
                onClick={handleSendNotice}
              >
                 Gửi thông báo thu tiền
              </Button>
              {selectedPeriodFilter !== 'ALL' &&
                billingPeriods.find((p) => p.id === selectedPeriodFilter)?.trangThai === 'DANG_MO' && (
                  <Button
                    danger
                    icon={<CheckCircleOutlined />}
                    onClick={() => handleClosePeriod(selectedPeriodFilter)}
                  >
                    Đóng kỳ thu
                  </Button>
                )}
            </Space>
          )
        }
      >
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={8}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm mã căn hộ, chủ hộ, tên khoản thu..."
              value={obligationKeyword}
              onChange={(e) => setObligationKeyword(e.target.value)}
            />
          </Col>
          <Col xs={24} md={8}>
            <Select
              style={{ width: '100%' }}
              value={selectedPeriodFilter}
              onChange={setSelectedPeriodFilter}
              options={[
                { label: 'Tất cả kỳ thu & đợt vận động', value: 'ALL' },
                ...billingPeriods.map((p) => ({
                  label: `${p.tenKy} (${p.maKy})`,
                  value: p.id,
                })),
              ]}
            />
          </Col>
          <Col xs={24} md={8}>
            <Select
              style={{ width: '100%' }}
              suffixIcon={<FilterOutlined />}
              value={obligationStatusFilter}
              onChange={setObligationStatusFilter}
              options={[
                { label: 'Tất cả trạng thái nộp', value: 'ALL' },
                { label: 'Chưa nộp (Bắt buộc)', value: 'CHUA_NOP' },
                { label: 'Nộp một phần (Bắt buộc)', value: 'NOP_MOT_PHAN' },
                { label: 'Quá hạn (Bắt buộc)', value: 'QUA_HAN' },
                { label: 'Đã nộp đủ (Bắt buộc)', value: 'DA_NOP_DU' },
                { label: 'Đã đóng góp (Tự nguyện)', value: 'DA_DONG_GOP' },
              ]}
            />
          </Col>
        </Row>

        <Table
          rowKey="id"
          dataSource={filteredObligations}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} khoản thu` }}
          scroll={{ x: 960 }}
          columns={[
            {
              title: 'Kỳ / Đợt thu',
              key: 'period',
              width: 210,
              render: (_, rec) => (
                <Space direction="vertical" size={0}>
                  <Text strong>{rec.maKy}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {rec.tenKy}
                  </Text>
                </Space>
              ),
            },
            {
              title: 'Căn hộ & Chủ hộ',
              key: 'apartment',
              width: 170,
              render: (_, rec) => (
                <Space direction="vertical" size={0}>
                  <Text strong>{rec.maCanHo}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {rec.chuHo}
                  </Text>
                </Space>
              ),
            },
            {
              title: 'Loại khoản thu',
              key: 'feeType',
              width: 210,
              render: (_, rec) => (
                <Space direction="vertical" size={2}>
                  <Text strong>{rec.tenKhoanThu}</Text>
                  <Tag color={FEE_GROUP_META[rec.nhomKhoanThu]?.color || 'default'}>
                    {FEE_GROUP_META[rec.nhomKhoanThu]?.label}
                  </Tag>
                </Space>
              ),
            },
            {
              title: 'Số tiền (VNĐ)',
              dataIndex: 'thanhTien',
              key: 'thanhTien',
              align: 'right',
              width: 140,
              render: (v) => <Text strong>{formatVND(v)}</Text>,
            },
            {
              title: 'Hạn nộp',
              dataIndex: 'hanNop',
              key: 'hanNop',
              width: 115,
            },
            {
              title: 'Trạng thái',
              dataIndex: 'trangThai',
              key: 'trangThai',
              width: 165,
              render: (st) => {
                const cfg = OBLIGATION_STATUS_META[st] || { label: st, color: 'default' };
                return <Tag color={cfg.color}>{cfg.label}</Tag>;
              },
            },
            {
              title: 'Căn cứ tính / Ghi chú',
              dataIndex: 'canCuTinhChat',
              key: 'canCuTinhChat',
            },
          ]}
        />
      </Card>
    </Space>
  );

  const tabItems = [
    {
      key: 'configs',
      label: 'Danh mục & Cấu hình khoản thu',
      children: renderTabConfigs(),
    },
    {
      key: 'calculation',
      label: 'Tính phí dịch vụ định kỳ',
      children: renderTabCalculation(),
    },
    {
      key: 'billing',
      label: 'Lập kỳ thu & Khoản phải nộp',
      children: renderTabBilling(),
    },
  ];

  return (
    <div style={{ padding: 4 }}>
      <div
        style={{
          marginBottom: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, color: PRIMARY_COLOR }}>
            Quản lý Khoản thu & Kỳ thu
          </Title>
          <Text type="secondary">
            Cấu hình phí dịch vụ, phí quản lý bắt buộc theo diện tích căn hộ và các đợt đóng góp tự nguyện
          </Text>
        </div>
        {!canEdit && (
          <Badge status="warning" text="Chỉ xem cấu hình; có thể hủy loại khoản thu" />
        )}
      </div>

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />

      {/* MODAL THÊM LOẠI KHOẢN THU */}
      <Modal
        title="Thêm loại khoản thu mới"
        open={isAddFeeTypeOpen}
        onCancel={() => setIsAddFeeTypeOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={feeTypeForm}
          layout="vertical"
          initialValues={{ nhomKhoanThu: 'BAT_BUOC' }}
          onFinish={handleCreateFeeType}
        >
          <Form.Item
            name="maLoai"
            label="Mã khoản thu"
            rules={[{ required: true, message: 'Nhập mã khoản thu (VD: Q-BAOLU)' }]}
          >
            <Input placeholder="VD: P-DVCC, P-QLCC, Q-BAOLU" />
          </Form.Item>
          <Form.Item
            name="tenLoai"
            label="Tên khoản thu"
            rules={[{ required: true, message: 'Nhập tên khoản thu' }]}
          >
            <Input placeholder="VD: Quỹ ủng hộ đồng bào lũ lụt" />
          </Form.Item>
<Form.Item
  name="nhomKhoanThu"
  label="Nhóm khoản thu"
  initialValue="BAT_BUOC"
  rules={[{ required: true, message: 'Vui lòng chọn nhóm khoản thu' }]}
>
  <Select
    options={[
      {
        label: 'Khoản thu bắt buộc (Thu định kỳ / Cố định theo căn hộ)',
        value: 'BAT_BUOC',
      },
      {
        label: 'Khoản đóng góp tự nguyện (Không bắt buộc - Thu theo đợt)',
        value: 'TU_NGUYEN',
      },
    ]}
  />
</Form.Item>
          <Form.Item name="moTa" label="Mô tả chi tiết">
            <Input.TextArea rows={2} placeholder="Mục đích thu và căn cứ áp dụng..." />
          </Form.Item>
          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsAddFeeTypeOpen(false)}>Hủy</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: PRIMARY_COLOR }}>
              Lưu khoản thu
            </Button>
          </Space>
        </Form>
      </Modal>

      <Modal
        title={'Hủy khoản thu — ' + (selectedFeeType?.tenLoai || '')}
        open={isCancelFeeTypeOpen}
        onCancel={() => {
          if (!isCancellingFeeType) {
            setIsCancelFeeTypeOpen(false);
            setCancelReason('');
          }
        }}
        onOk={handleCancelFeeType}
        okText="Xác nhận hủy"
        cancelText="Đóng"
        okButtonProps={{ danger: true, loading: isCancellingFeeType, disabled: !cancelReason.trim() }}
        cancelButtonProps={{ disabled: isCancellingFeeType }}
      >
        <Alert type="warning" showIcon title="Khoản phải nộp và lịch sử thanh toán đã phát sinh sẽ được giữ nguyên. Sau khi hủy, loại khoản thu không thể tạo công nợ mới."
          style={{ marginBottom: 16 }} />
        <Input.TextArea value={cancelReason} onChange={(event) => setCancelReason(event.target.value)}
          maxLength={500} showCount rows={4} placeholder="Nhập lý do hủy khoản thu" />
      </Modal>

      {/* MODAL THÊM PHIÊN BẢN CẤU HÌNH ĐƠN GIÁ */}
      <Modal
        title={`Thêm cấu hình đơn giá — ${selectedFeeType?.tenLoai || ''}`}
        open={isAddConfigOpen}
        onCancel={() => setIsAddConfigOpen(false)}
        footer={null}
        width={600}
        destroyOnHidden
      >
        <Form form={configForm} layout="vertical" onFinish={handleCreateConfig}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                noStyle
                shouldUpdate={(prev, cur) => prev.cachTinh !== cur.cachTinh}
              >
                {({ getFieldValue }) => {
                  const isVoluntary = selectedFeeType?.nhomKhoanThu === 'TU_NGUYEN';
                  const method = getFieldValue('cachTinh');
                  const label = isVoluntary
                    ? 'Mức định trước (Tự nguyện)'
                    : method === 'CO_DINH'
                    ? 'Số tiền cố định (VNĐ/căn hộ)'
                    : 'Đơn giá (VNĐ/m²/tháng)';

                  return (
                    <Form.Item
                      name="donGia"
                      label={label}
                      rules={
                        isVoluntary
                          ? []
                          : [{ required: true, message: 'Nhập đơn giá' }]
                      }
                    >
                      <InputNumber
                        min={isVoluntary ? 0 : 1}
                        step={500}
                        disabled={isVoluntary}
                        placeholder={
                          isVoluntary
                            ? '0 (Cư dân đóng tùy tâm)'
                            : method === 'CO_DINH'
                            ? 'VD: 50000'
                            : 'VD: 10500'
                        }
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  );
                }}
              </Form.Item>
            </Col>
                </Row>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
                            <Form.Item
                name="cachTinh"
                label="Phương thức tính"
                rules={[{ required: true, message: 'Vui lòng chọn phương thức tính' }]}
              >
                <Select
                  placeholder="Chọn phương thức tính"
                  disabled={selectedFeeType?.nhomKhoanThu === 'TU_NGUYEN'}
                  options={
                    selectedFeeType?.nhomKhoanThu === 'TU_NGUYEN'
                      ? [{ label: 'Tự nguyện theo hộ đóng góp', value: 'SO_TIEN_TU_NGUYEN' }]
                      : [
                          { label: 'Theo diện tích căn hộ (m²)', value: 'DIEN_TICH' },
                          { label: 'Cố định theo căn hộ', value: 'CO_DINH' },
                        ]
                  }
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="quyTacLamTron" label="Quy tắc làm tròn">
                <Select
options={[
  { label: 'Làm tròn 1.000đ (Half-up)', value: 'LAM_TRON_NGHIN' },
  { label: 'Làm tròn đến đồng (Half-up)', value: 'LAM_TRON_DONG' },
]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="tuNgay"
                label="Áp dụng từ ngày"
                rules={[{ required: true, message: 'Chọn ngày bắt đầu' }]}
              >
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="denNgay" label="Đến ngày (để trống nếu vô thời hạn)">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          {selectedFeeType?.nhomKhoanThu !== 'TU_NGUYEN' && (
          <>
          <Form.Item name="phamViApDung" label="Đối tượng căn hộ áp dụng">
            <Radio.Group>
              <Radio value="TOAN_BO">Toàn bộ căn hộ chung cư</Radio>
              <Radio value="TUY_CHON">Chọn danh sách căn hộ cụ thể</Radio>
            </Radio.Group>
          </Form.Item>

          <Form.Item
            noStyle
            shouldUpdate={(prev, cur) => prev.phamViApDung !== cur.phamViApDung}
          >
            {({ getFieldValue }) =>
              getFieldValue('phamViApDung') === 'TUY_CHON' && (
                <Form.Item
                  name="canHoIds"
                  label="Chọn các căn hộ áp dụng"
                  rules={[{ required: true, message: 'Chọn ít nhất 1 căn hộ' }]}
                >
                  <Select
                    mode="multiple"
                    placeholder="Chọn căn hộ"
                    options={apartments.map((a) => ({
                      label: `${a.maCanHo} — ${a.chuHo} (${a.dienTich} m²)`,
                      value: a.id,
                    }))}
                  />
                </Form.Item>
              )
            }
          </Form.Item>

          </>
          )}

          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
<Button onClick={() => setIsAddConfigOpen(false)}>Hủy</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: PRIMARY_COLOR }}>
              Lưu cấu hình
            </Button>
          </Space>
        </Form>
      </Modal>

      {/* MODAL LẬP KỲ THU / ĐỢT ĐÓNG GÓP */}
      <Modal
        title="Lập kỳ thu định kỳ / Đợt vận động đóng góp"
        open={isCreatePeriodOpen}
        onCancel={() => setIsCreatePeriodOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={periodForm}
          layout="vertical"
          initialValues={{ loaiKy: 'DINH_KY_THANG' }}
          onFinish={handleCreatePeriod}
        >
          <Form.Item name="loaiKy" label="Loại kỳ thu">
            <Radio.Group>
              <Radio value="DINH_KY_THANG">Kỳ thu phí bắt buộc hàng tháng</Radio>
              <Radio value="DONG_GOP_THEO_DOT">Đợt vận động đóng góp tự nguyện</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item
            name="maKy"
            label="Mã kỳ / đợt thu"
            rules={[{ required: true, message: 'Nhập mã kỳ thu' }]}
          >
            <Input placeholder="VD: KT-2027-01 hoặc DOT-2027-TET" />
          </Form.Item>
          <Form.Item
            name="tenKy"
            label="Tên kỳ / đợt thu"
            rules={[{ required: true, message: 'Nhập tên kỳ thu' }]}
          >
            <Input placeholder="VD: Kỳ thu phí dịch vụ & quản lý tháng 01/2027" />
          </Form.Item>
          <Form.Item
            name="thang"
            label="Tháng thu phí"
            rules={[{ required: true, message: 'Chọn tháng' }]}
          >
            <DatePicker picker="month" style={{ width: '100%' }} format="MM/YYYY" />
          </Form.Item>
          <Form.Item
            name="hanNop"
            label="Hạn nộp / Kết thúc đợt"
            rules={[{ required: true, message: 'Chọn hạn nộp' }]}
          >
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
          </Form.Item>
          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
<Button onClick={() => setIsCreatePeriodOpen(false)}>Hủy</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: PRIMARY_COLOR }}>
              Tạo kỳ thu
            </Button>
          </Space>
        </Form>
      </Modal>

    </div>
  );
}
