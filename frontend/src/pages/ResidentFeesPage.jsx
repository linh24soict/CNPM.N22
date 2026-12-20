import React, { useState, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Table,
  Tag,
  Button,
  Select,
  Space,
  Typography,
  Statistic,
  Modal,
  Descriptions,
  Divider,
  Alert,
  InputNumber,
   Empty,
  message,
} from 'antd';
import {
  DollarOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  ClockCircleOutlined,
  HomeOutlined,
  FileTextOutlined,
  HeartOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const FEE_GROUP_META = {
  BAT_BUOC_DICH_VU: { label: 'Phí dịch vụ (Bắt buộc)', color: 'green' },
  BAT_BUOC_QUAN_LY: { label: 'Phí quản lý (Bắt buộc)', color: 'cyan' },
  TU_NGUYEN_DONG_GOP: { label: 'Đóng góp tự nguyện', color: 'blue' },
};

const STATUS_META = {
  CHUA_NOP: { label: 'Chưa nộp', color: 'orange', icon: <ClockCircleOutlined /> },
  NOP_MOT_PHAN: { label: 'Nộp một phần', color: 'gold', icon: <ExclamationCircleOutlined /> },
  DA_NOP_DU: { label: 'Đã nộp đủ', color: 'green', icon: <CheckCircleOutlined /> },
  QUA_HAN: { label: 'Quá hạn', color: 'red', icon: <ExclamationCircleOutlined /> },
  DA_DONG_GOP: { label: 'Đã đóng góp', color: 'blue', icon: <HeartOutlined /> },
};

// Danh sách căn hộ cư dân được cấp quyền qua QUYEN_CAN_HO (ID chuỗi ánh xạ BIGINT)
const RESIDENT_APARTMENTS = [
  { id: '1001', maCanHo: 'A-101', tenToaNha: 'Tòa A', dienTich: 85.5 },
  { id: '1003', maCanHo: 'B-205', tenToaNha: 'Tòa B', dienTich: 110.0 },
];

const BILLING_PERIODS = [
  { id: 'ALL', label: 'Tất cả kỳ thu & đợt vận động' },
  { id: '301', label: 'Kỳ thu phí tháng 12/2026 (KT-2026-12)' },
  { id: '300', label: 'Kỳ thu phí tháng 11/2026 (KT-2026-11)' },
  { id: '302', label: 'Đợt vận động Quỹ Vì người nghèo & Biển đảo 2026 (DOT-2026-Q4)' },
];

// Dữ liệu KHOAN_PHAI_NOP gắn với từng căn hộ của cư dân
const INITIAL_RESIDENT_FEES = [
  {
    id: '4001',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    canHoId: '1001',
    maCanHo: 'A-101',
    loaiKhoanThuId: '101',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    nhomKhoanThu: 'BAT_BUOC_DICH_VU',
    batBuoc: true,
    soLuong: 85.5,
    donViTinh: 'm²',
    donGiaChot: 10500,
    thanhTienGoc: 897750,
    chietKhau: 0,
    thanhTien: 898000,
    daNop: 0,
    hanNop: '2026-12-31',
    trangThai: 'CHUA_NOP',
    canCuTinhChat: 'Diện tích căn hộ 85.5 m² × Đơn giá 10.500 đ/m²/tháng (Làm tròn 1.000đ theo cấu hình v2.0)',
    moTaChiTiet: 'Chi trả vệ sinh khu vực chung, thu gom rác thải, chăm sóc cảnh quan và an ninh 24/7.',
  },
  {
    id: '4002',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    canHoId: '1001',
    maCanHo: 'A-101',
    loaiKhoanThuId: '102',
    tenKhoanThu: 'Phí quản lý chung cư',
    nhomKhoanThu: 'BAT_BUOC_QUAN_LY',
    batBuoc: true,
    soLuong: 85.5,
    donViTinh: 'm²',
    donGiaChot: 7000,
    thanhTienGoc: 598500,
    chietKhau: 0,
    thanhTien: 599000,
    daNop: 299000,
    hanNop: '2026-12-31',
    trangThai: 'NOP_MOT_PHAN',
    canCuTinhChat: 'Diện tích căn hộ 85.5 m² × Đơn giá 7.000 đ/m²/tháng (Làm tròn 1.000đ theo cấu hình v1.0)',
    moTaChiTiet: 'Chi phí quản lý, vận hành hệ thống kỹ thuật và bộ máy Ban Quản Lý chung cư BlueMoon.',
  },
  {
    id: '4005',
    kyThuId: '302',
    maKy: 'DOT-2026-Q4',
    tenKy: 'Đợt vận động Quỹ Vì người nghèo & Biển đảo 2026',
    canHoId: '1001',
    maCanHo: 'A-101',
    loaiKhoanThuId: '103',
    tenKhoanThu: 'Quỹ vì người nghèo & Biển đảo',
    nhomKhoanThu: 'TU_NGUYEN_DONG_GOP',
    batBuoc: false,
    soLuong: 1,
    donViTinh: 'đợt',
    donGiaChot: 0,
    thanhTienGoc: 0,
    chietKhau: 0,
    thanhTien: 0,
    daNop: 0,
    hanNop: '2026-12-25',
    trangThai: 'CHUA_NOP',
    canCuTinhChat: 'Khoản đóng góp tự nguyện theo đợt vận động của Ban Quản Trị & Tổ dân phố (không bắt buộc mức cố định)',
    moTaChiTiet: 'Ủng hộ quỹ vì người nghèo và quỹ biển đảo quê hương theo tinh thần tự nguyện của hộ gia đình.',
  },
  {
    id: '4006',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    canHoId: '1001',
    maCanHo: 'A-101',
    loaiKhoanThuId: '101',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    nhomKhoanThu: 'BAT_BUOC_DICH_VU',
    batBuoc: true,
    soLuong: 85.5,
    donViTinh: 'm²',
    donGiaChot: 10500,
    thanhTienGoc: 897750,
    chietKhau: 0,
    thanhTien: 898000,
    daNop: 898000,
    hanNop: '2026-11-30',
    trangThai: 'DA_NOP_DU',
    canCuTinhChat: 'Diện tích căn hộ 85.5 m² × Đơn giá 10.500 đ/m²/tháng (Làm tròn 1.000đ)',
    moTaChiTiet: 'Đã hoàn tất thanh toán kỳ tháng 11/2026.',
  },
  {
    id: '4007',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    canHoId: '1003',
    maCanHo: 'B-205',
    loaiKhoanThuId: '101',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    nhomKhoanThu: 'BAT_BUOC_DICH_VU',
    batBuoc: true,
    soLuong: 110.0,
    donViTinh: 'm²',
    donGiaChot: 10500,
    thanhTienGoc: 1155000,
    chietKhau: 0,
    thanhTien: 1155000,
    daNop: 0,
    hanNop: '2026-12-31',
    trangThai: 'QUA_HAN',
    canCuTinhChat: 'Diện tích căn hộ 110.0 m² × Đơn giá 10.500 đ/m²/tháng',
    moTaChiTiet: 'Khoản phí dịch vụ định kỳ căn hộ B-205.',
  },
];

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

export default function ResidentFeesPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'RESIDENT', username: 'resident.demo' };
    } catch {
      return { role: 'RESIDENT', username: 'resident.demo' };
    }
  }, [currentUser]);

  const [selectedApartmentId, setSelectedApartmentId] = useState(
    RESIDENT_APARTMENTS[0]?.id || ''
  );
  const [selectedPeriodId, setSelectedPeriodId] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [feeList, setFeeList] = useState(INITIAL_RESIDENT_FEES);
  const [detailRecord, setDetailRecord] = useState(null);
  const [voluntaryAmount, setVoluntaryAmount] = useState(200000);

  const selectedApartment = useMemo(
    () =>
      RESIDENT_APARTMENTS.find((a) => a.id === selectedApartmentId) ||
      RESIDENT_APARTMENTS[0] ||
      null,
    [selectedApartmentId]
  );
  // Chỉ lọc dữ liệu thuộc căn hộ cư dân được cấp quyền (QUYEN_CAN_HO)
  const apartmentFees = useMemo(() => {
    return feeList.filter((item) => {
      const matchApt = item.canHoId === selectedApartmentId;
      const matchPeriod = selectedPeriodId === 'ALL' || item.kyThuId === selectedPeriodId;
      const matchStatus = statusFilter === 'ALL' || item.trangThai === statusFilter;
      return matchApt && matchPeriod && matchStatus;
    });
  }, [feeList, selectedApartmentId, selectedPeriodId, statusFilter]);

  // Tổng hợp số liệu US07: Tổng phải thanh toán, Đã thanh toán, Còn phải nộp
  const summary = useMemo(() => {
    const allForApt = feeList.filter((item) => item.canHoId === selectedApartmentId);
    let tongPhaiThanhToan = 0;
    let daThanhToan = 0;
    let conPhaiNop = 0;
    let soKhoanChuaHoanTat = 0;

    allForApt.forEach((item) => {
      if (item.batBuoc) {
        tongPhaiThanhToan += item.thanhTien;
        daThanhToan += item.daNop;
        const remaining = Math.max(0, item.thanhTien - item.daNop);
        conPhaiNop += remaining;
        if (remaining > 0) soKhoanChuaHoanTat += 1;
      } else {
        daThanhToan += item.daNop;
      }
    });

    return {
      tongPhaiThanhToan,
      daThanhToan,
      conPhaiNop,
      soKhoanChuaHoanTat,
    };
  }, [feeList, selectedApartmentId]);

  const handleConfirmVoluntary = () => {
    if (!detailRecord || !voluntaryAmount || voluntaryAmount <= 0) {
      message.warning('Vui lòng nhập số tiền đóng góp hợp lệ');
      return;
    }
    setFeeList((prev) =>
      prev.map((item) =>
        item.id === detailRecord.id
          ? {
              ...item,
              thanhTien: voluntaryAmount,
              daNop: voluntaryAmount,
              trangThai: 'DA_DONG_GOP',
            }
          : item
      )
    );
    message.success(`Đã đăng ký đóng góp ${formatVND(voluntaryAmount)} cho ${detailRecord.tenKhoanThu}`);
    setDetailRecord(null);
  };

  const columns = [
    {
      title: 'Kỳ thu / Đợt vận động',
      key: 'period',
      width: 220,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong>{rec.tenKy}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Mã kỳ: {rec.maKy}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Khoản phí',
      key: 'feeName',
      width: 220,
      render: (_, rec) => (
        <Space direction="vertical" size={2}>
          <Text strong style={{ color: PRIMARY_COLOR }}>
            {rec.tenKhoanThu}
          </Text>
          <Tag color={FEE_GROUP_META[rec.nhomKhoanThu]?.color || 'default'}>
            {FEE_GROUP_META[rec.nhomKhoanThu]?.label}
          </Tag>
        </Space>
      ),
    },
    {
      title: 'Căn cứ tính phí',
      key: 'basis',
      width: 230,
      render: (_, rec) =>
        rec.batBuoc ? (
          <Space direction="vertical" size={0}>
            <Text>
              {rec.soLuong} {rec.donViTinh} × {formatVND(rec.donGiaChot)}
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Theo diện tích căn hộ
            </Text>
          </Space>
        ) : (
          <Text type="secondary">Tự nguyện theo đợt (không định mức)</Text>
        ),
    },
    {
      title: 'Phải nộp (VNĐ)',
      key: 'thanhTien',
      align: 'right',
      width: 140,
      render: (_, rec) =>
        rec.batBuoc ? (
          <Text strong>{formatVND(rec.thanhTien)}</Text>
        ) : rec.daNop > 0 ? (
          <Text strong style={{ color: '#0958d9' }}>
            {formatVND(rec.daNop)}
          </Text>
        ) : (
          <Text type="secondary">Tùy tâm</Text>
        ),
    },
    {
      title: 'Còn phải thanh toán',
      key: 'remaining',
      align: 'right',
      width: 155,
      render: (_, rec) => {
        if (!rec.batBuoc) {
          return rec.daNop > 0 ? (
            <Tag color="blue">Đã ủng hộ</Tag>
          ) : (
            <Text type="secondary">Không bắt buộc</Text>
          );
        }
        const conLai = Math.max(0, rec.thanhTien - rec.daNop);
        return (
          <Text strong style={{ color: conLai > 0 ? '#cf1322' : '#2e7d32' }}>
            {formatVND(conLai)}
          </Text>
        );
      },
    },
    {
      title: 'Hạn nộp',
      dataIndex: 'hanNop',
      key: 'hanNop',
      width: 115,
      render: (val) => <Text strong>{val}</Text>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 145,
      render: (st) => {
        const cfg = STATUS_META[st] || { label: st, color: 'default' };
        return (
          <Tag icon={cfg.icon} color={cfg.color}>
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title: 'Chi tiết',
      key: 'action',
      width: 105,
      fixed: 'right',
      render: (_, rec) => (
        <Button
          size="small"
          icon={<EyeOutlined />}
          onClick={() => {
            setDetailRecord(rec);
            setVoluntaryAmount(rec.daNop > 0 ? rec.daNop : 200000);
          }}
        >
          Chi tiết
        </Button>
      ),
    },
  ];
 if (!selectedApartment) {
    return (
      <Card style={{ marginTop: 16 }}>
        <Empty description="Tài khoản của bạn chưa được cấp quyền truy cập căn hộ nào (QUYEN_CAN_HO). Vui lòng liên hệ Ban Quản Lý." />
      </Card>
    );
  }

  return (
    <div style={{ padding: 0 }}>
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
            Khoản phí & Nghĩa vụ thanh toán của tôi
          </Title>
          <Text type="secondary">
            Theo dõi chi tiết các khoản phí dịch vụ, phí quản lý, căn cứ tính, hạn nộp và tổng phải thanh toán
          </Text>
        </div>

        <Space>
          <HomeOutlined style={{ color: PRIMARY_COLOR }} />
          <Text strong>Căn hộ:</Text>
          <Select
            style={{ width: 220 }}
            value={selectedApartmentId}
            onChange={setSelectedApartmentId}
            options={RESIDENT_APARTMENTS.map((a) => ({
              label: `${a.maCanHo} (${a.tenToaNha} · ${a.dienTich} m²)`,
              value: a.id,
            }))}
          />
        </Space>
      </div>

      {/* 3 CARD TỔNG HỢP US07 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}` }}>
            <Statistic
              title={`Tổng phải thanh toán (${selectedApartment.maCanHo})`}
              value={summary.tongPhaiThanhToan}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: PRIMARY_COLOR }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: '4px solid #2e7d32' }}>
            <Statistic
              title="Tổng đã thanh toán & đóng góp"
              value={summary.daThanhToan}
              suffix="đ"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#2e7d32' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: '4px solid #cf1322', backgroundColor: summary.conPhaiNop > 0 ? '#fff2f0' : ACCENT_BG }}>
            <Statistic
              title={`Tổng còn phải thanh toán (${summary.soKhoanChuaHoanTat} khoản)`}
              value={summary.conPhaiNop}
              suffix="đ"
              prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: summary.conPhaiNop > 0 ? '#cf1322' : '#2e7d32' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title={
          <Space>
            <FileTextOutlined style={{ color: PRIMARY_COLOR }} />
            <span>Bảng kê chi tiết khoản phí — Căn hộ {selectedApartment.maCanHo}</span>
          </Space>
        }
      >
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={12}>
            <Select
              style={{ width: '100%' }}
              value={selectedPeriodId}
              onChange={setSelectedPeriodId}
              options={BILLING_PERIODS.map((p) => ({ label: p.label, value: p.id }))}
            />
          </Col>
          <Col xs={24} md={12}>
            <Select
              style={{ width: '100%' }}
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { label: 'Tất cả trạng thái', value: 'ALL' },
                { label: 'Chưa nộp', value: 'CHUA_NOP' },
                { label: 'Nộp một phần', value: 'NOP_MOT_PHAN' },
                { label: 'Quá hạn', value: 'QUA_HAN' },
                { label: 'Đã nộp đủ', value: 'DA_NOP_DU' },
                { label: 'Đã đóng góp (Tự nguyện)', value: 'DA_DONG_GOP' },
              ]}
            />
          </Col>
        </Row>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={apartmentFees}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} khoản phí` }}
          scroll={{ x: 1120 }}
        />
      </Card>

      {/* MODAL CHI TIẾT CĂN CỨ TÍNH PHÍ (US07) */}
      <Modal
        title={`Chi tiết khoản phí — ${detailRecord?.tenKhoanThu || ''}`}
        open={Boolean(detailRecord)}
        onCancel={() => setDetailRecord(null)}
        footer={
          detailRecord && !detailRecord.batBuoc && detailRecord.daNop === 0 ? (
            <Space>
              <Button onClick={() => setDetailRecord(null)}>Đóng</Button>
              <Button
                type="primary"
                style={{ backgroundColor: PRIMARY_COLOR }}
                onClick={handleConfirmVoluntary}
              >
                Xác nhận mức đóng góp tự nguyện
              </Button>
            </Space>
          ) : (
            <Button type="primary" style={{ backgroundColor: PRIMARY_COLOR }} onClick={() => setDetailRecord(null)}>
              Đóng
            </Button>
          )
        }
        width={640}
      >
        {detailRecord && (
          <>
            <Descriptions bordered size="small" column={1}>
              <Descriptions.Item label="Căn hộ">{detailRecord.maCanHo}</Descriptions.Item>
              <Descriptions.Item label="Kỳ thu / Đợt">{detailRecord.tenKy} ({detailRecord.maKy})</Descriptions.Item>
              <Descriptions.Item label="Loại khoản thu">
                <Tag color={FEE_GROUP_META[detailRecord.nhomKhoanThu]?.color}>
                  {FEE_GROUP_META[detailRecord.nhomKhoanThu]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Căn cứ tính phí">
                <Text strong>{detailRecord.canCuTinhChat}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Mô tả khoản thu">{detailRecord.moTaChiTiet}</Descriptions.Item>
              <Descriptions.Item label="Hạn nộp quy định">
                <Text strong>{detailRecord.hanNop}</Text>
              </Descriptions.Item>
              {detailRecord.batBuoc && (
                <>
                  <Descriptions.Item label="Tổng tiền phải nộp">
                    <Text strong>{formatVND(detailRecord.thanhTien)}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Đã thanh toán">
                    {formatVND(detailRecord.daNop)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Số tiền còn phải thanh toán">
                    <Text strong style={{ color: '#cf1322', fontSize: 15 }}>
                      {formatVND(Math.max(0, detailRecord.thanhTien - detailRecord.daNop))}
                    </Text>
                  </Descriptions.Item>
                </>
              )}
            </Descriptions>

            {!detailRecord.batBuoc && detailRecord.daNop === 0 && (
              <>
                <Divider />
                <Alert
                  type="info"
                  showIcon
                  style={{ marginBottom: 12 }}
                  message="Đây là khoản đóng góp tự nguyện theo đợt, hộ gia đình có thể nhập mức ủng hộ tùy tâm."
                />
                <Space>
                  <Text strong>Số tiền ủng hộ (VNĐ):</Text>
                  <InputNumber
                    min={10000}
                    step={50000}
                    value={voluntaryAmount}
                    onChange={(v) => setVoluntaryAmount(v)}
                    style={{ width: 200 }}
                  />
                </Space>
              </>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
