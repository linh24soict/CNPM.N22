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
} from '@ant-design/icons';
import dayjs from 'dayjs';
import feeApi from '../../api/feeApi';
import propertyApi from '../../api/propertyApi';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const FEE_GROUP_META = {
  BAT_BUOC: { label: 'Khoản thu bắt buộc', color: 'green' },
  TU_NGUYEN: { label: 'Đóng góp tự nguyện', color: 'blue' },
};

const CALC_METHOD_META = {
  DIEN_TICH: 'Theo diện tích căn hộ (m²)',
  DIEN_TICH_BAC_THANG: 'Theo diện tích bậc thang (m²)',
  SO_TIEN_CO_DINH: 'Cố định theo căn hộ',
  SO_TIEN_TU_NGUYEN: 'Tự nguyện theo hộ đóng góp',
};

const ROUNDING_META = {
  LAM_TRON_DONG: 'Làm tròn đến đồng (Half-up)',
  LAM_TRON_NGHIN: 'Làm tròn 1.000đ (Half-up)',
  LAM_TRON_2_SO: 'Làm tròn 2 chữ số thập phân',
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

  // RBAC: ADMIN và ACCOUNTANT được Thêm/Sửa/Tính phí/Lập kỳ thu (Y*); MANAGER chỉ xem (R)
  const canEdit = user?.role === 'ADMIN' || user?.role === 'ACCOUNTANT';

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
  const [feeTypeForm] = Form.useForm();
  const [configForm] = Form.useForm();

  // Tab 2 states (Tính phí dịch vụ & quản lý định kỳ)
  const [calcPeriodId, setCalcPeriodId] = useState('');

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, perRes, bldRes, aptRes] = await Promise.all([
        feeApi.getCategories(),
        feeApi.getPeriods(),
        propertyApi.getBuildings({ page: 1, size: 100 }),
        propertyApi.getApartments({ page: 1, size: 100 }),
      ]);

const mappedTypes = (catRes?.data?.items || []).map((c) => {
  const isVol = c.group === 'TU_NGUYEN' || String(c.code || '').startsWith('Q-');
  return {
    id: String(c.id),
    maLoai: c.code,
    tenLoai: c.name,
    nhomKhoanThu: isVol ? 'TU_NGUYEN' : 'BAT_BUOC',
    batBuoc: !isVol,
    moTa: c.description || '',
    trangThai: c.status === 'ACTIVE' ? 'DANG_AP_DUNG' : 'NGUNG_AP_DUNG',
  };
});

      const mappedPeriods = (perRes?.data?.items || []).map((p) => ({
        id: String(p.id),
        maKy: p.code,
        tenKy: p.name,
        loaiKy: String(p.code || '').startsWith('DOT-') ? 'DONG_GOP_THEO_DOT' : 'DINH_KY_THANG',
        tuNgay: p.startDate,
        denNgay: p.endDate,
        hanNop: p.dueDate || p.endDate,
        trangThai: p.status === 'CLOSED' ? 'DA_CHOT' : 'DANG_MO',
        chotLuc: p.closedAt || null,
      }));

      const mappedBuildings = (bldRes?.data?.items || []).map((b) => ({
        id: String(b.id),
        code: b.code,
        name: b.name,
      }));

      const mappedApartments = (aptRes?.data?.items || []).map((a) => ({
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
      setCalcPeriodId((prev) =>
        prev && mappedPeriods.some((p) => p.id === prev) ? prev : mappedPeriods[0]?.id || ''
      );

      setBuildings(mappedBuildings);
      setApartments(mappedApartments);

      if (mappedPeriods[0]) {
        const obRes = await feeApi.getPeriodObligations(mappedPeriods[0].id);
        setObligations(
          (obRes?.data?.items || []).map((o) => ({
            id: String(o.payableId),
            kyThuId: mappedPeriods[0].id,
            maKy: mappedPeriods[0].maKy,
            tenKy: mappedPeriods[0].tenKy,
            canHoId: String(o.apartmentId),
            maCanHo: o.apartmentCode,
            chuHo: o.ownerName || '—',
            loaiKhoanThuId: '',
            tenKhoanThu: o.feeName,
            nhomKhoanThu: String(o.feeCode || '').startsWith('Q-') ? 'TU_NGUYEN' : 'BAT_BUOC',
            soLuong: Number(o.quantity || 0),
            donGiaChot: Number(o.unitPrice || 0),
            thanhTien: Number(o.amount || 0),
            daNop: Number(o.paidAmount || 0),
            hanNop: mappedPeriods[0].hanNop,
            trangThai: o.status || 'CHUA_NOP',
            canCuTinhChat: o.calculationBasis || '',
          }))
        );
      }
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
    feeApi
      .getConfigurations(selectedFeeTypeId)
      .then((res) => {
        const raw = res?.data?.items || [];
        setFeeConfigs(
          raw.map((c, idx) => ({
            id: String(c.id),
            loaiKhoanThuId: String(c.categoryId),
            phienBan: `v${(raw.length - idx).toFixed(1)}`,
            donGia: Number(c.unitPrice || 0),
            cachTinh: c.calculationMethod,
            chuKy: c.cycle,
            quyTacLamTron: c.roundingRule,
            tuNgay: c.validFrom,
            denNgay: c.validTo,
            phamViApDung: 'TOAN_BO',
            soCanHoApDung: apartments.length,
            trangThai: c.status === 'ACTIVE' ? 'DANG_HIEU_LUC' : 'HET_HIEU_LUC',
          }))
        );
      })
      .catch(() => setFeeConfigs([]));
  }, [selectedFeeTypeId, apartments.length]);

  const [calcBuildingFilter, setCalcBuildingFilter] = useState('ALL');
  const [previewRows, setPreviewRows] = useState([]);

  // Tab 3 states (Lập kỳ thu & Khoản phải nộp / Đóng góp)
  const [selectedPeriodFilter, setSelectedPeriodFilter] = useState('ALL');
  const [obligationStatusFilter, setObligationStatusFilter] = useState('ALL');
  const [obligationKeyword, setObligationKeyword] = useState('');
  const [isCreatePeriodOpen, setIsCreatePeriodOpen] = useState(false);
  const [isAddContributionOpen, setIsAddContributionOpen] = useState(false);
  const [periodForm] = Form.useForm();
  const [contributionForm] = Form.useForm();

    useEffect(() => {
    if (!selectedPeriodFilter || selectedPeriodFilter === 'ALL') return;
    const period = billingPeriods.find((p) => p.id === selectedPeriodFilter);
    if (!period) return;
    feeApi
      .getPeriodObligations(selectedPeriodFilter)
      .then((obRes) => {
        setObligations(
          (obRes?.data?.items || []).map((o) => ({
            id: String(o.payableId),
            kyThuId: period.id,
            maKy: period.maKy,
            tenKy: period.tenKy,
            canHoId: String(o.apartmentId),
            maCanHo: o.apartmentCode,
            chuHo: o.ownerName || '—',
            loaiKhoanThuId: '',
            tenKhoanThu: o.feeName,
            nhomKhoanThu: String(o.feeCode || '').startsWith('Q-')
              ? 'TU_NGUYEN'
              : String(o.feeCode || '').includes('QL')
              ? 'BAT_BUOC_QUAN_LY'
              : 'BAT_BUOC_DICH_VU',
            soLuong: Number(o.quantity || 0),
            donGiaChot: Number(o.unitPrice || 0),
            thanhTien: Number(o.amount || 0),
            daNop: Number(o.paidAmount || 0),
            hanNop: period.hanNop,
            trangThai: o.status || 'CHUA_NOP',
            canCuTinhChat: o.calculationBasis || '',
          }))
        );
      })
      .catch(() => {});
  }, [selectedPeriodFilter, billingPeriods]);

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

  // Lấy đơn giá đang hiệu lực của Phí dịch vụ & Phí quản lý
  const activeServiceConfig = useMemo(
    () =>
      feeConfigs.find(
        (c) => c.loaiKhoanThuId === '101' && c.trangThai === 'DANG_HIEU_LUC'
      ) || { donGia: 10500, quyTacLamTron: 'ROUND_1000' },
    [feeConfigs]
  );

  const activeManagementConfig = useMemo(
    () =>
      feeConfigs.find(
        (c) => c.loaiKhoanThuId === '102' && c.trangThai === 'DANG_HIEU_LUC'
      ) || { donGia: 7000, quyTacLamTron: 'ROUND_1000' },
    [feeConfigs]
  );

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
        cycle: isVoluntary ? 'THEO_DOT' : 'HANG_THANG',
        roundingRule: values.quyTacLamTron,
        validFrom: values.tuNgay.format('YYYY-MM-DD'),
        validTo: values.denNgay ? values.denNgay.format('YYYY-MM-DD') : null,
      });

      const createdConfigId = cfgRes?.data?.id;
      const targetIds =
        values.phamViApDung === 'TOAN_BO'
          ? apartments.map((a) => a.id)
          : values.canHoIds || [];

      if (createdConfigId && targetIds.length > 0) {
        await feeApi.applyConfiguration(createdConfigId, { apartmentIds: targetIds });
      }

      setIsAddConfigOpen(false);
      configForm.resetFields();
      message.success(`Đã kích hoạt cấu hình mới cho ${selectedFeeType.tenLoai}`);

      const reloadCfg = await feeApi.getConfigurations(selectedFeeType.id);
      const raw = reloadCfg?.data?.items || [];
      setFeeConfigs(
        raw.map((c, idx) => ({
          id: String(c.id),
          loaiKhoanThuId: String(c.categoryId),
          phienBan: `v${(raw.length - idx).toFixed(1)}`,
          donGia: Number(c.unitPrice || 0),
          cachTinh: c.calculationMethod,
          chuKy: c.cycle,
          quyTacLamTron: c.roundingRule,
          tuNgay: c.validFrom,
          denNgay: c.validTo,
          phamViApDung: values.phamViApDung,
          soCanHoApDung: targetIds.length,
          trangThai: c.status === 'ACTIVE' ? 'DANG_HIEU_LUC' : 'HET_HIEU_LUC',
        }))
      );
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
      const items = res?.data?.items || [];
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
            trangThai: 'CHO_CHOT',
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
      setActiveTab('billing');
    } catch (err) {
      message.error(err?.message || 'Chốt số liệu thất bại');
    }
  };

  // Tab 3: Lập kỳ thu / đợt vận động mới
  const handleCreatePeriod = async (values) => {
    try {
      await feeApi.createPeriod({
        code: values.maKy.trim().toUpperCase(),
        name: values.tenKy.trim(),
        startDate: values.khoangThoiGian[0].format('YYYY-MM-DD'),
        endDate: values.khoangThoiGian[1].format('YYYY-MM-DD'),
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

  // Tab 3: Ghi nhận khoản đóng góp tự nguyện theo hộ gia đình
  const handleAddVoluntaryContribution = async (values) => {
    try {
      const cfgRes = await feeApi.getConfigurations(values.loaiKhoanThuId);
      const cfgs = cfgRes?.data?.items || [];
      const activeCfg = cfgs.find((c) => c.status === 'ACTIVE') || cfgs[0];
      if (!activeCfg?.id) {
        message.warning('Quỹ này chưa có cấu hình đơn giá hiệu lực ở Tab 1');
        return;
      }
      await feeApi.registerVoluntaryFee(values.loaiKhoanThuId, {
        configurationId: String(activeCfg.id),
        periodId: String(values.kyThuId),
        apartmentId: String(values.canHoId),
        amount: Number(values.soTien),
      });
      setIsAddContributionOpen(false);
      contributionForm.resetFields();
      message.success('Đã ghi nhận khoản đóng góp tự nguyện');
      setSelectedPeriodFilter(String(values.kyThuId));
    } catch (err) {
      message.error(err?.message || 'Ghi nhận đóng góp thất bại');
    }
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
                shortLabel: item.nhomKhoanThu,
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
                    <Tag color={groupMeta.color}>{groupMeta.shortLabel}</Tag>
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
              </Space>
            }
            extra={
              canEdit && (
                <Button
                  type="primary"
                  size="small"
                  icon={<PlusOutlined />}
                  style={{ backgroundColor: PRIMARY_COLOR }}
                                    onClick={() => {
                    configForm.setFieldsValue({
                      cachTinh:
                        selectedFeeType.nhomKhoanThu === 'TU_NGUYEN'
                          ? 'SO_TIEN_TU_NGUYEN'
                          : 'DIEN_TICH',
                      quyTacLamTron: 'LAM_TRON_NGHIN',
                      phamViApDung: 'TOAN_BO',
                      tuNgay: dayjs(),
                    });
                    setIsAddConfigOpen(true);
                  }}
                >
                  Thêm phiên bản cấu hình
                </Button>
              )
            }
          >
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
                    rec.cachTinh === 'TU_NGUYEN' ? (
                      <Tag color="blue">Tự nguyện theo hộ</Tag>
                    ) : (
                      <Text strong>{formatVND(val)} / m²</Text>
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
                  title: 'Đối tượng áp dụng',
                  key: 'target',
                  render: (_, rec) =>
                    rec.phamViApDung === 'TOAN_BO'
                      ? `Toàn bộ chung cư (${rec.soCanHoApDung} căn)`
                      : `Tùy chọn (${rec.soCanHoApDung} căn)`,
                },
                {
                  title: 'Trạng thái',
                  dataIndex: 'trangThai',
                  key: 'trangThai',
                  render: (st) =>
                    st === 'DANG_HIEU_LUC' ? (
                      <Tag color="green">Đang hiệu lực</Tag>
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
              onChange={setCalcPeriodId}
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
           onChange={setCalcBuildingFilter}
           options={[
             { label: 'Tất cả tòa nhà (BlueMoon)', value: 'ALL' },
             ...buildings.map((b) => ({ label: `${b.code} - ${b.name}`, value: b.id })),
           ]}
         />
          </Col>
          <Col xs={24} md={8}>
            <Text strong>Đơn giá đang hiệu lực:</Text>
            <div style={{ marginTop: 6 }}>
              <Tag color="green">Phí dịch vụ: {formatVND(activeServiceConfig.donGia)}/m²</Tag>
              <Tag color="cyan">Phí quản lý: {formatVND(activeManagementConfig.donGia)}/m²</Tag>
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
                icon={<PlusOutlined />}
                onClick={() => {
                  contributionForm.setFieldsValue({
                    kyThuId: billingPeriods.find((p) => p.loaiKy === 'DONG_GOP_THEO_DOT')?.id,
                    loaiKhoanThuId: feeTypes.find((f) => !f.batBuoc)?.id,
                  });
                  setIsAddContributionOpen(true);
                }}
              >
                Ghi nhận đóng góp tự nguyện
              </Button>
              <Button
                icon={<SendOutlined />}
                onClick={() =>
                  message.success('Đã gửi thông báo thu tiền tới các hộ có khoản chưa nộp')
                }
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
                    {FEE_GROUP_META[rec.nhomKhoanThu]?.shortLabel}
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
        {!canEdit && <Badge status="warning" text="Chế độ chỉ xem (Ban Quản Lý)" />}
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
          initialValues={{ nhomKhoanThu: 'BAT_BUOC_DICH_VU' }}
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
                name="phienBan"
                label="Tên phiên bản"
                rules={[{ required: true, message: 'Nhập phiên bản (VD: v2.1)' }]}
              >
                <Input placeholder="VD: v2.1" />
              </Form.Item>
            </Col>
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
                    : method === 'SO_TIEN_CO_DINH'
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
                            : method === 'SO_TIEN_CO_DINH'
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
                rules={[
                  {
                    required: selectedFeeType?.nhomKhoanThu !== 'TU_NGUYEN',
                    message: 'Nhập đơn giá',
                  },
                  {
                    validator: (_, value) => {
                      if (selectedFeeType?.nhomKhoanThu === 'TU_NGUYEN' || value == null) {
                        return Promise.resolve();
                      }
                      if (
                        selectedFeeType?.nhomKhoanThu === 'BAT_BUOC_DICH_VU' &&
                        (value < 2500 || value > 16500)
                      ) {
                        return Promise.reject(
                          new Error('Phí dịch vụ phải nằm trong khoảng 2.500 – 16.500 đ/m²/tháng')
                        );
                      }
                      if (
                        selectedFeeType?.nhomKhoanThu === 'BAT_BUOC_QUAN_LY' &&
                        value < 7000
                      ) {
                        return Promise.reject(
                          new Error('Phí quản lý chung cư BlueMoon phải từ 7.000 đ/m²/tháng trở lên')
                        );
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  step={500}
                  disabled={selectedFeeType?.nhomKhoanThu === 'TU_NGUYEN'}
                  placeholder={
                    selectedFeeType?.nhomKhoanThu === 'TU_NGUYEN'
                      ? 'Không cố định (Đóng góp tùy tâm)'
                      : selectedFeeType?.nhomKhoanThu === 'BAT_BUOC_QUAN_LY'
                      ? 'Từ 7.000 đ/m² trở lên'
                      : '2.500 – 16.500 đ/m²'
                  }
                />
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
                          { label: 'Cố định theo căn hộ', value: 'SO_TIEN_CO_DINH' },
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
  { label: 'Làm tròn 2 chữ số thập phân', value: 'LAM_TRON_2_SO' },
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

          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button                   onClick={() => {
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
                  }}>Hủy</Button>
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
            name="khoangThoiGian"
            label="Thời gian từ ngày - đến ngày"
            rules={[{ required: true, message: 'Chọn khoảng thời gian' }]}
          >
            <RangePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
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

      {/* MODAL GHI NHẬN ĐÓNG GÓP TỰ NGUYỆN */}
      <Modal
        title="Ghi nhận khoản đóng góp tự nguyện của hộ gia đình"
        open={isAddContributionOpen}
        onCancel={() => setIsAddContributionOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form form={contributionForm} layout="vertical" onFinish={handleAddVoluntaryContribution}>
          <Form.Item
            name="kyThuId"
            label="Đợt vận động đóng góp"
            rules={[{ required: true, message: 'Chọn đợt vận động' }]}
          >
            <Select
              placeholder="Chọn đợt đóng góp"
              options={billingPeriods
                .filter((p) => p.loaiKy === 'DONG_GOP_THEO_DOT')
                .map((p) => ({
                  label: `${p.tenKy} (${p.maKy})`,
                  value: p.id,
                }))}
            />
          </Form.Item>
          <Form.Item
            name="loaiKhoanThuId"
            label="Quỹ / Khoản đóng góp"
            rules={[{ required: true, message: 'Chọn quỹ đóng góp' }]}
          >
            <Select
              placeholder="Chọn quỹ đóng góp"
              options={feeTypes
                .filter((f) => !f.batBuoc)
                .map((f) => ({ label: f.tenLoai, value: f.id }))}
            />
          </Form.Item>
          <Form.Item
            name="canHoId"
            label="Hộ gia đình / Căn hộ đóng góp"
            rules={[{ required: true, message: 'Chọn căn hộ' }]}
          >
            <Select
              placeholder="Chọn căn hộ"
              options={apartments.map((a) => ({
                label: `${a.maCanHo} — Chủ hộ: ${a.chuHo}`,
                value: a.id,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="soTien"
            label="Số tiền tự nguyện đóng góp (VNĐ)"
            rules={[{ required: true, message: 'Nhập số tiền đóng góp' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={10000}
              step={50000}
              placeholder="VD: 500000"
            />
          </Form.Item>
          <Form.Item name="ghiChu" label="Ghi chú biên nhận">
            <Input placeholder="VD: Nộp tiền mặt tại văn phòng BQL" />
          </Form.Item>
          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsAddContributionOpen(false)}>Hủy</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: PRIMARY_COLOR }}>
              Lưu khoản đóng góp
            </Button>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
