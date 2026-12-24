import React, { useState, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Table,
  Tag,
  Button,
  Input,
  Select,
  Space,
  Typography,
  Statistic,
  Modal,
  Descriptions,
  Image,
  Divider,
  Form,
  InputNumber,
  Alert,
  Badge,
  message,
  DatePicker,
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  SearchOutlined,
  EyeOutlined,
  DollarOutlined,
  AuditOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { TextArea } = Input;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const RECONCILE_STATUS_META = {
  CHO_DOI_SOAT: { label: 'Chờ đối soát', color: 'processing', icon: <ClockCircleOutlined /> },
  DA_CHAP_NHAN: { label: 'Đã chấp nhận', color: 'success', icon: <CheckCircleOutlined /> },
  BI_TU_CHOI: { label: 'Bị từ chối', color: 'error', icon: <CloseCircleOutlined /> },
};

const PAYMENT_SOURCE_META = {
  CHUYEN_KHOAN: 'Chuyển khoản',
  VI_DIEN_TU: 'Ví điện tử',
  TIEN_MAT: 'Tiền mặt',
};

const SAMPLE_RECEIPT_PREVIEW =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="250" viewBox="0 0 440 250">
      <rect width="440" height="250" rx="12" fill="#f0fdf4" stroke="#16332e" stroke-width="2"/>
      <rect x="0" y="0" width="440" height="44" rx="10" fill="#16332e"/>
      <text x="20" y="28" fill="#d1fae5" font-family="Arial" font-size="15" font-weight="bold">CHỨNG TỪ GIAO DỊCH NGÂN HÀNG</text>
      <text x="20" y="78" fill="#16332e" font-family="Arial" font-size="13" font-weight="bold">Tài khoản nhận: 0011001998888 - VCB</text>
      <text x="20" y="105" fill="#374151" font-family="Arial" font-size="13">Đơn vị thụ hưởng: BAN QUAN LY CHUNG CU BLUEMOON</text>
      <text x="20" y="135" fill="#15803d" font-family="Arial" font-size="14" font-weight="bold">Kết quả: Chuyển khoản thành công</text>
      <text x="20" y="168" fill="#374151" font-family="Arial" font-size="12">Hồ sơ đối soát Kế toán BlueMoon (US11)</text>
    </svg>`
  );

// Dữ liệu giao dịch đối soát đồng bộ ID căn hộ, kỳ thu, khoản phải nộp từ S04-S07 & US09-US10
const INITIAL_RECONCILE_QUEUE = [
  {
    id: '9003',
    maGiaoDich: 'GD-20261215-018',
    khoanPhaiNopId: '4002',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    tenKhoanThu: 'Phí quản lý chung cư',
    soTienPhaiNop: 599000,
    soTienDaNopTruocDo: 299000,
    soTienConNo: 300000,
    soTienKhaiBao: 300000,
    soTienThucNhan: 300000,
    nganHangChuyen: 'MBBank',
    maThamChieuNganHang: 'FT2634988120',
    ngayThanhToan: '2026-12-15 20:15:00',
    noiDungChuyenKhoan: 'MBBank - A-101 nop not phan con lai phi quan ly T12',
    tenFileMinhChung: 'bien_lai_mbbank_A101_T12.png',
    anhMinhChungUrl: SAMPLE_RECEIPT_PREVIEW,
    trangThaiDoiSoat: 'CHO_DOI_SOAT',
    nguoiDuyet: null,
    thoiGianDuyet: null,
    lyDoTuChoi: null,
  },
  {
    id: '9006',
    maGiaoDich: 'GD-20261220-025',
    khoanPhaiNopId: '4007',
    canHoId: '1003',
    maCanHo: 'B-205',
    tenToaNha: 'Tòa B',
    chuHo: 'Lê Hoàng Nam',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    soTienPhaiNop: 1155000,
    soTienDaNopTruocDo: 0,
    soTienConNo: 1155000,
    soTienKhaiBao: 1155000,
    soTienThucNhan: 1155000,
    nganHangChuyen: 'Vietcombank',
    maThamChieuNganHang: 'FT2635499801',
    ngayThanhToan: '2026-12-20 08:10:00',
    noiDungChuyenKhoan: 'VCB - B-205 thanh toan phi dich vu KT-2026-12',
    tenFileMinhChung: 'vcb_B205_KT202612.png',
    anhMinhChungUrl: SAMPLE_RECEIPT_PREVIEW,
    trangThaiDoiSoat: 'CHO_DOI_SOAT',
    nguoiDuyet: null,
    thoiGianDuyet: null,
    lyDoTuChoi: null,
  },
  {
    id: '9001',
    maGiaoDich: 'GD-20261125-001',
    khoanPhaiNopId: '4006',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    soTienPhaiNop: 898000,
    soTienDaNopTruocDo: 0,
    soTienConNo: 0,
    soTienKhaiBao: 898000,
    soTienThucNhan: 898000,
    nganHangChuyen: 'Vietcombank',
    maThamChieuNganHang: 'FT2632911450',
    ngayThanhToan: '2026-11-25 14:20:00',
    noiDungChuyenKhoan: 'VCB - Can ho A-101 thanh toan phi dich vu KT-2026-11',
    tenFileMinhChung: 'vcb_A101_T11.png',
    anhMinhChungUrl: SAMPLE_RECEIPT_PREVIEW,
    trangThaiDoiSoat: 'DA_CHAP_NHAN',
    nguoiDuyet: 'Trần Thị Kế Toán',
    thoiGianDuyet: '2026-11-25 16:05:00',
    lyDoTuChoi: null,
  },
  {
    id: '9004',
    maGiaoDich: 'GD-20261212-007',
    khoanPhaiNopId: '4001',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    soTienPhaiNop: 898000,
    soTienDaNopTruocDo: 0,
    soTienConNo: 898000,
    soTienKhaiBao: 500000,
    soTienThucNhan: 0,
    nganHangChuyen: 'Techcombank',
    maThamChieuNganHang: 'FT2634611029',
    ngayThanhToan: '2026-12-12 18:30:00',
    noiDungChuyenKhoan: 'Techcombank - A-101 chuyen phi dich vu T12',
    tenFileMinhChung: 'unc_tcb_A101_mo.jpg',
    anhMinhChungUrl: SAMPLE_RECEIPT_PREVIEW,
    trangThaiDoiSoat: 'BI_TU_CHOI',
    nguoiDuyet: 'Trần Thị Kế Toán',
    thoiGianDuyet: '2026-12-13 08:50:00',
    lyDoTuChoi:
      'Ảnh biên lai mờ số tham chiếu giao dịch và số tiền (500.000 đ) chưa khớp khoản phải nộp (898.000 đ). Vui lòng gửi lại minh chứng rõ nét.',
  },
];

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

export default function PaymentReconcilePage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { fullName: 'Trần Thị Kế Toán', role: 'ACCOUNTANT' };
    } catch {
      return { fullName: 'Trần Thị Kế Toán', role: 'ACCOUNTANT' };
    }
  }, [currentUser]);

  // RBAC: Chỉ ADMIN và ACCOUNTANT được thực hiện đối soát (MANAGER không thấy menu này)
  const canReconcile = user?.role === 'ADMIN' || user?.role === 'ACCOUNTANT';

  const [records, setRecords] = useState(INITIAL_RECONCILE_QUEUE);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [keyword, setKeyword] = useState('');

  const [reviewRecord, setReviewRecord] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [approveForm] = Form.useForm();
  const [rejectForm] = Form.useForm();
  const [allocationsMap, setAllocationsMap] = useState({});
  const watchedReceivedAmount = Number(Form.useWatch('soTienThucNhan', approveForm) || 0);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      const matchStatus = statusFilter === 'ALL' || item.trangThaiDoiSoat === statusFilter;
      const matchPeriod = periodFilter === 'ALL' || item.kyThuId === periodFilter;
      const q = keyword.trim().toLowerCase();
      const matchKw =
        !q ||
        item.maGiaoDich.toLowerCase().includes(q) ||
        item.maCanHo.toLowerCase().includes(q) ||
        item.chuHo.toLowerCase().includes(q) ||
        item.maThamChieuNganHang.toLowerCase().includes(q);
      return matchStatus && matchPeriod && matchKw;
    });
  }, [records, statusFilter, periodFilter, keyword]);

  const stats = useMemo(() => {
    const pendingCount = records.filter((r) => r.trangThaiDoiSoat === 'CHO_DOI_SOAT').length;
    const confirmedList = records.filter((r) => r.trangThaiDoiSoat === 'DA_CHAP_NHAN');
    const confirmedAmount = confirmedList.reduce((sum, r) => sum + (r.soTienThucNhan || 0), 0);
    const rejectedCount = records.filter((r) => r.trangThaiDoiSoat === 'BI_TU_CHOI').length;
    return {
      pendingCount,
      confirmedCount: confirmedList.length,
      confirmedAmount,
      rejectedCount,
    };
  }, [records]);

  const openReviewModal = (record) => {
    setReviewRecord(record);
    const initialReceived = Number(record.soTienKhaiBao || 0);
    approveForm.setFieldsValue({
      soTienThucNhan: initialReceived,
      receivedAt: dayjs(),
    });

    // Khởi tạo phân bổ gợi ý theo thứ tự khoản nợ
    let left = initialReceived;
    const initAlloc = {};
    (record.apartmentDebts || []).forEach((debtItem) => {
      const take = Math.min(left, Number(debtItem.remainingAmount || 0));
      initAlloc[debtItem.payableId] = take;
      left -= take;
    });
    setAllocationsMap(initAlloc);
  };

  const handleAutoAllocate = () => {
    if (!reviewRecord) return;
    let left = Number(approveForm.getFieldValue('soTienThucNhan') || 0);
    const nextAlloc = {};
    (reviewRecord.apartmentDebts || []).forEach((debtItem) => {
      const take = Math.min(left, Number(debtItem.remainingAmount || 0));
      nextAlloc[debtItem.payableId] = take;
      left -= take;
    });
    setAllocationsMap(nextAlloc);
  };

    const handleApproveTransaction = (values) => {
    if (!reviewRecord) return;
    const actualAmount = Number(values.soTienThucNhan);
    const debts = reviewRecord.apartmentDebts || [];
    const totalDebt = debts.reduce((s, d) => s + Number(d.remainingAmount || 0), 0);
    const totalAllocated = debts.reduce((s, d) => s + Number(allocationsMap[d.payableId] || 0), 0);

    if (actualAmount > totalDebt) {
      message.error(`Số tiền thực nhận (${formatVND(actualAmount)}) vượt quá tổng nợ của căn hộ (${formatVND(totalDebt)}).`);
      return;
    }
    if (totalAllocated !== actualAmount) {
      message.error(`Tổng tiền phân bổ (${formatVND(totalAllocated)}) phải bằng đúng số tiền thực nhận (${formatVND(actualAmount)}).`);
      return;
    }

    const nowStr = values.receivedAt
      ? values.receivedAt.format('YYYY-MM-DD HH:mm:ss')
      : dayjs().format('YYYY-MM-DD HH:mm:ss');
    const newReceiptNo = `BN-${dayjs().format('YYYYMMDD')}-${String(Math.floor(100 + Math.random() * 900))}`;

    setRecords((prev) =>
      prev.map((item) => {
        if (item.id !== reviewRecord.id) return item;
        const updatedDebts = (item.apartmentDebts || []).map((d) => {
          const alloc = Number(allocationsMap[d.payableId] || 0);
          return {
            ...d,
            paidAmount: Number(d.paidAmount || 0) + alloc,
            remainingAmount: Math.max(0, Number(d.remainingAmount || 0) - alloc),
          };
        });
        const newRemaining = updatedDebts.reduce((s, d) => s + d.remainingAmount, 0);

        return {
          ...item,
          trangThaiDoiSoat: 'DA_CHAP_NHAN',
          soTienThucNhan: actualAmount,
          soTienConNo: newRemaining,
          apartmentDebts: updatedDebts,
          receiptNumber: newReceiptNo,
          nguoiDuyet: user.fullName || 'Kế toán BlueMoon',
          thoiGianDuyet: nowStr,
          lyDoTuChoi: null,
        };
      })
    );
    message.success(
      `Đã xác nhận giao dịch ${reviewRecord.maGiaoDich} (${formatVND(actualAmount)}) và phát hành biên nhận ${newReceiptNo}.`
    );
    setReviewRecord(null);
  };

  const handleRejectTransaction = (values) => {
    if (!reviewRecord) return;
    const nowStr = dayjs().format('YYYY-MM-DD HH:mm:ss');

    setRecords((prev) =>
      prev.map((item) =>
        item.id === reviewRecord.id
          ? {
              ...item,
              trangThaiDoiSoat: 'BI_TU_CHOI',
              soTienThucNhan: 0,
              nguoiDuyet: user.fullName || 'Kế toán BlueMoon',
              thoiGianDuyet: nowStr,
              lyDoTuChoi: values.lyDoTuChoi.trim(),
            }
          : item
      )
    );
    message.warning(
      `Đã từ chối giao dịch ${reviewRecord.maGiaoDich} và gửi lý do phản hồi tới cư dân căn hộ ${reviewRecord.maCanHo}.`
    );
    setRejectModalOpen(false);
    rejectForm.resetFields();
    setReviewRecord(null);
  };

  const columns = [
    {
      title: 'Mã giao dịch',
      dataIndex: 'maGiaoDich',
      key: 'maGiaoDich',
      width: 165,
      render: (code) => <Text code>{code}</Text>,
    },
    {
      title: 'Căn hộ & Chủ hộ',
      key: 'apt',
      width: 170,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong>
            {rec.maCanHo} ({rec.tenToaNha})
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {rec.chuHo}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Khoản thu & Kỳ thu',
      key: 'fee',
      width: 215,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong style={{ color: PRIMARY_COLOR }}>
            {rec.tenKhoanThu}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {rec.tenKy} ({rec.maKy})
          </Text>
        </Space>
      ),
    },
    {
      title: 'Số tiền khai báo',
      dataIndex: 'soTienKhaiBao',
      key: 'soTienKhaiBao',
      align: 'right',
      width: 150,
      render: (val, rec) => (
        <Space direction="vertical" size={0} style={{ textAlign: 'right' }}>
          <Text strong>{formatVND(val)}</Text>
          {rec.soTienConNo > 0 && rec.trangThaiDoiSoat === 'CHO_DOI_SOAT' && (
            <Text type="secondary" style={{ fontSize: 11 }}>
              Nợ kỳ: {formatVND(rec.soTienConNo)}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Ngân hàng / Bút toán',
      key: 'bank',
      width: 175,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text>{rec.nganHangChuyen}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {rec.maThamChieuNganHang}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Thời gian gửi',
      dataIndex: 'ngayThanhToan',
      key: 'ngayThanhToan',
      width: 160,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThaiDoiSoat',
      key: 'trangThaiDoiSoat',
      width: 150,
      render: (st) => {
        const cfg = RECONCILE_STATUS_META[st] || { label: st, color: 'default' };
        return (
          <Tag icon={cfg.icon} color={cfg.color}>
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 130,
      fixed: 'right',
      render: (_, rec) =>
        rec.trangThaiDoiSoat === 'CHO_DOI_SOAT' && canReconcile ? (
          <Button
            type="primary"
            size="small"
            icon={<AuditOutlined />}
            style={{ backgroundColor: PRIMARY_COLOR }}
            onClick={() => openReviewModal(rec)}
          >
            Đối soát
          </Button>
        ) : (
          <Button size="small" icon={<EyeOutlined />} onClick={() => openReviewModal(rec)}>
            Chi tiết
          </Button>
        ),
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
          gap: 12,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, color: PRIMARY_COLOR }}>
            Đối soát thanh toán & Chứng từ ngân hàng (US11)
          </Title>
          <Text type="secondary">
            Kiểm tra ủy nhiệm chi cư dân tải lên, xác nhận tiền thực nhận vào sổ quỹ hoặc từ chối kèm lý do
          </Text>
        </div>
        <Badge count={stats.pendingCount} showZero color="#1677ff">
          <Tag color="blue" style={{ padding: '4px 10px', fontSize: 13 }}>
            Hồ sơ chờ đối soát
          </Tag>
        </Badge>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: '4px solid #1677ff' }}>
            <Statistic
              title="Giao dịch chờ Kế toán duyệt"
              value={stats.pendingCount}
              suffix="giao dịch"
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: '4px solid #2e7d32', backgroundColor: ACCENT_BG }}>
            <Statistic
              title={`Tổng tiền đã xác nhận (${stats.confirmedCount} giao dịch)`}
              value={stats.confirmedAmount}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#2e7d32' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: '4px solid #cf1322' }}>
            <Statistic
              title="Giao dịch từ chối đối soát"
              value={stats.rejectedCount}
              suffix="giao dịch"
              prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={9}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm mã giao dịch, căn hộ, chủ hộ, mã bút toán..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </Col>
          <Col xs={24} md={8}>
            <Select
              style={{ width: '100%' }}
              value={periodFilter}
              onChange={setPeriodFilter}
              options={[
                { value: 'ALL', label: 'Tất cả kỳ thu & đợt vận động' },
                { value: '301', label: 'Kỳ thu phí tháng 12/2026 (KT-2026-12)' },
                { value: '300', label: 'Kỳ thu phí tháng 11/2026 (KT-2026-11)' },
                { value: '302', label: 'Đợt vận động Quỹ Vì người nghèo 2026' },
              ]}
            />
          </Col>
          <Col xs={24} md={7}>
            <Select
              style={{ width: '100%' }}
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái đối soát' },
                { value: 'CHO_DOI_SOAT', label: 'Chờ đối soát' },
                { value: 'DA_CHAP_NHAN', label: 'Đã xác nhận' },
                { value: 'BI_TU_CHOI', label: 'Đã từ chối' },
              ]}
            />
          </Col>
        </Row>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredRecords}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} giao dịch` }}
          scroll={{ x: 1180 }}
        />
      </Card>

      {/* MODAL ĐỐI SOÁT CHI TIẾT GIAO DỊCH */}
      <Modal
        title={`Hồ sơ đối soát giao dịch — ${reviewRecord?.maGiaoDich || ''}`}
        open={Boolean(reviewRecord)}
        onCancel={() => setReviewRecord(null)}
        footer={null}
        width={760}
        destroyOnHidden
      >
        {reviewRecord && (
          <>
            <Row gutter={[16, 16]}>
              <Col xs={24} md={13}>
                <Descriptions bordered column={1} size="small">
                  <Descriptions.Item label="Căn hộ / Chủ hộ">
                    <Text strong>
                      {reviewRecord.maCanHo} ({reviewRecord.tenToaNha})
                    </Text>{' '}
                    — {reviewRecord.chuHo}
                  </Descriptions.Item>
                  <Descriptions.Item label="Khoản phí">
                    {reviewRecord.tenKhoanThu} ({reviewRecord.maKy})
                  </Descriptions.Item>
                  <Descriptions.Item label="Nghĩa vụ phải nộp kỳ">
                    {formatVND(reviewRecord.soTienPhaiNop)} (Còn nợ:{' '}
                    <Text type="danger" strong>
                      {formatVND(reviewRecord.soTienConNo)}
                    </Text>
                    )
                  </Descriptions.Item>
                  <Descriptions.Item label="Số tiền cư dân khai báo">
                    <Text strong style={{ fontSize: 15, color: PRIMARY_COLOR }}>
                      {formatVND(reviewRecord.soTienKhaiBao)}
                    </Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Nguồn & Mã bút toán">
                    {PAYMENT_SOURCE_META[reviewRecord.nguonGiaoDich] || reviewRecord.nguonGiaoDich || reviewRecord.nganHangChuyen} —{' '}
                    <Text code>{reviewRecord.maThamChieuNganHang || '—'}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Thời gian chuyển">
                    {reviewRecord.ngayThanhToan}
                  </Descriptions.Item>
                  <Descriptions.Item label="Nội dung CK">
                    {reviewRecord.noiDungChuyenKhoan}
                  </Descriptions.Item>
                  <Descriptions.Item label="Trạng thái hiện tại">
                    {(() => {
                      const cfg = RECONCILE_STATUS_META[reviewRecord.trangThaiDoiSoat] || {};
                      return (
                        <Tag icon={cfg.icon} color={cfg.color}>
                          {cfg.label}
                        </Tag>
                      );
                    })()}
                  </Descriptions.Item>
                  {reviewRecord.nguoiDuyet && (
                    <Descriptions.Item label="Người xử lý">
                      {reviewRecord.nguoiDuyet} ({reviewRecord.thoiGianDuyet})
                    </Descriptions.Item>
                  )}
                  {reviewRecord.lyDoTuChoi && (
                    <Descriptions.Item label="Lý do từ chối">
                      <Text type="danger" strong>
                        {reviewRecord.lyDoTuChoi}
                      </Text>
                    </Descriptions.Item>
                  )}
                </Descriptions>
              </Col>

              <Col xs={24} md={11}>
                <Card
                  size="small"
                  title={`Ảnh biên lai (${reviewRecord.tenFileMinhChung})`}
                  style={{ textAlign: 'center' }}
                >
                  <Image
                    src={reviewRecord.anhMinhChungUrl || SAMPLE_RECEIPT_PREVIEW}
                    alt="Chứng từ thanh toán"
                    style={{ maxHeight: 240, borderRadius: 6 }}
                  />
                  <div style={{ marginTop: 8 }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Bấm vào ảnh để phóng to kiểm tra số bút toán
                    </Text>
                  </div>
                </Card>
              </Col>
            </Row>

            {reviewRecord.trangThaiDoiSoat === 'CHO_DOI_SOAT' && canReconcile ? (

           <>
             <Divider orientation="left">Xác nhận thực nhận & Phân bổ công nợ căn hộ</Divider>
             <Form form={approveForm} layout="vertical" onFinish={handleApproveTransaction}>
               <Row gutter={16}>
                 <Col xs={24} sm={12}>
                   <Form.Item
                     name="soTienThucNhan"
                     label="Số tiền thực nhận vào tài khoản BQL (VNĐ)"
                     rules={[
                       { required: true, message: 'Vui lòng nhập số tiền thực nhận' },
                       { type: 'number', min: 1, message: 'Số tiền phải lớn hơn 0 đ' },
                     ]}
                   >
                     <InputNumber
                       style={{ width: '100%' }}
                       min={1}
                       step={10000}
                       formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                     />
                   </Form.Item>
                 </Col>
                 <Col xs={24} sm={12}>
                   <Form.Item
                     name="receivedAt"
                     label="Thời điểm thực nhận tiền"
                     rules={[{ required: true, message: 'Chọn thời điểm thực nhận' }]}
                   >
                     <DatePicker showTime format="YYYY-MM-DD HH:mm:ss" style={{ width: '100%' }} />
                   </Form.Item>
                 </Col>
               </Row>

               <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                 <Text strong>Phân bổ tiền cho các khoản phải nộp của căn hộ {reviewRecord.maCanHo}:</Text>
                 <Button size="small" onClick={handleAutoAllocate}>
                   Tự động phân bổ theo thứ tự
                 </Button>
               </div>

               <Table
                 size="small"
                 pagination={false}
                 rowKey="payableId"
                 dataSource={reviewRecord.apartmentDebts || []}
                 style={{ marginBottom: 12 }}
                 columns={[
                   {
                     title: 'Khoản phải nộp',
                     key: 'name',
                     render: (_, d) => (
                       <span>
                         {d.tenKhoanThu} <Text type="secondary">({d.maKy})</Text>
                       </span>
                     ),
                   },
                   {
                     title: 'Còn nợ',
                     dataIndex: 'remainingAmount',
                     align: 'right',
                     render: (v) => <Text type="danger">{formatVND(v)}</Text>,
                   },
                   {
                     title: 'Số tiền phân bổ (VNĐ)',
                     key: 'alloc',
                     width: 180,
                     align: 'right',
                     render: (_, d) => (
                       <InputNumber
                         size="small"
                         style={{ width: '100%' }}
                         min={0}
                         max={Number(d.remainingAmount || 0)}
                         step={10000}
                         value={allocationsMap[d.payableId] ?? 0}
                         formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                         onChange={(val) =>
                           setAllocationsMap((prev) => ({
                             ...prev,
                             [d.payableId]: Number(val || 0),
                           }))
                         }
                       />
                     ),
                   },
                 ]}
               />

               {(() => {
                 const totalAlloc = (reviewRecord.apartmentDebts || []).reduce(
                   (s, d) => s + Number(allocationsMap[d.payableId] || 0),
                   0
                 );
                 const diff = watchedReceivedAmount - totalAlloc;
                 return (
                   <div style={{ marginBottom: 16 }}>
                     <Text>
                       Tổng đã phân bổ: <Text strong>{formatVND(totalAlloc)}</Text> / Thực nhận:{' '}
                       <Text strong>{formatVND(watchedReceivedAmount)}</Text>
                     </Text>
                     {diff !== 0 && (
                       <Text type="danger" style={{ marginLeft: 12 }}>
                         (Chênh lệch: {formatVND(diff)} — Tổng phân bổ phải bằng tiền thực nhận)
                       </Text>
                     )}
                   </div>
                 );
               })()}

               <div style={{ textAlign: 'right' }}>
                 <Space>
                   <Button
                     danger
                     icon={<CloseCircleOutlined />}
                     onClick={() => setRejectModalOpen(true)}
                   >
                     Từ chối chứng từ
                   </Button>
                   <Button
                     type="primary"
                     htmlType="submit"
                     icon={<CheckCircleOutlined />}
                     style={{ backgroundColor: PRIMARY_COLOR }}
                   >
                     Xác nhận đã nhận tiền
                   </Button>
                 </Space>
               </div>
             </Form>
           </>
         ) : (
           <div style={{ textAlign: 'right', marginTop: 16 }}>
             <Space>
               {reviewRecord.trangThaiDoiSoat === 'DA_CHAP_NHAN' && reviewRecord.receiptNumber && (
                    <Button
                      type="primary"
                      style={{ backgroundColor: PRIMARY_COLOR }}
                      onClick={() =>
                        window.open(`http://localhost:8080/api/v1/receipts/${reviewRecord.receiptNumber}`, '_blank')
                      }
                    >
                      Xem / In biên nhận ({reviewRecord.receiptNumber})
                    </Button>
                  )}
                  <Button onClick={() => setReviewRecord(null)}>Đóng</Button>
                </Space>
              </div>
            )}
        </>
        )}
      </Modal>

      {/* MODAL NHẬP LÝ DO TỪ CHỐI */}
      <Modal
        title={`Từ chối minh chứng — ${reviewRecord?.maGiaoDich || ''}`}
        open={rejectModalOpen}
        onCancel={() => setRejectModalOpen(false)}
        footer={null}
        width={520}
        destroyOnHidden
      >
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="Lý do từ chối sẽ hiển thị trực tiếp trên cổng cư dân để cư dân cập nhật lại chứng từ."
        />
        <Form form={rejectForm} layout="vertical" onFinish={handleRejectTransaction}>
          <Form.Item
            name="lyDoTuChoi"
            label="Lý do từ chối đối soát"
            rules={[
              { required: true, message: 'Vui lòng nhập rõ lý do từ chối' },
              { min: 10, message: 'Lý do cần mô tả chi tiết tối thiểu 10 ký tự' },
            ]}
          >
            <TextArea
              rows={3}
              placeholder="VD: Ảnh biên lai bị mờ số bút toán / Số tiền thực nhận chưa khớp khoản phải nộp..."
            />
          </Form.Item>
          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setRejectModalOpen(false)}>Quay lại</Button>
            <Button danger type="primary" htmlType="submit">
              Xác nhận từ chối
            </Button>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
