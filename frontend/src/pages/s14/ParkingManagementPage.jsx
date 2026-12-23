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
  Form,
  DatePicker,
  Tabs,
  Alert,
  message,
} from 'antd';
import {
  CarOutlined,
  PlusOutlined,
  SearchOutlined,
  StopOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  IdcardOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

// Đồng bộ bảng LOAI_XE & CAU_HINH_PHI trong ERD
const VEHICLE_TYPES = [
  {
    idLoaiXe: '1',
    maLoaiXe: 'XE_MAY',
    tenLoaiXe: 'Xe máy / Xe gắn máy',
    idLoaiThu: '12',
    donGia: 70000,
    chuKy: 'THANG',
    quyTacLamTron: 'LAM_TRON_DONG',
  },
  {
    idLoaiXe: '2',
    maLoaiXe: 'O_TO',
    tenLoaiXe: 'Ô tô con / Ô tô dưới 9 chỗ',
    idLoaiThu: '13',
    donGia: 1200000,
    chuKy: 'THANG',
    quyTacLamTron: 'LAM_TRON_DONG',
  },
];

const APARTMENTS = [
  { id: '1001', maCanHo: 'A-101', tenToaNha: 'Tòa A', chuHo: 'Nguyễn Văn An' },
  { id: '1002', maCanHo: 'A-102', tenToaNha: 'Tòa A', chuHo: 'Trần Thị Tuyết' },
  { id: '1003', maCanHo: 'B-205', tenToaNha: 'Tòa B', chuHo: 'Lê Hoàng Nam' },
  { id: '1004', maCanHo: 'B-206', tenToaNha: 'Tòa B', chuHo: 'Phạm Minh Đức' },
];

// Đồng bộ DANG_KY_GUI_XE + PHUONG_TIEN
const INITIAL_REGISTRATIONS = [
  {
    idDangKy: '9001',
    idCanHo: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    idPhuongTien: '7001',
    idLoaiXe: '2',
    maLoaiXe: 'O_TO',
    tenLoaiXe: 'Ô tô con / Ô tô dưới 9 chỗ',
    bienSo: '30H12345',
    moTa: 'Mazda CX-5 Trắng',
    donGia: 1200000,
    tuNgay: '2026-01-01',
    denNgay: null,
  },
  {
    idDangKy: '9002',
    idCanHo: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    idPhuongTien: '7002',
    idLoaiXe: '1',
    maLoaiXe: 'XE_MAY',
    tenLoaiXe: 'Xe máy / Xe gắn máy',
    bienSo: '29E256789',
    moTa: 'Honda Vision Đen',
    donGia: 70000,
    tuNgay: '2026-01-01',
    denNgay: null,
  },
  {
    idDangKy: '9003',
    idCanHo: '1003',
    maCanHo: 'B-205',
    tenToaNha: 'Tòa B',
    chuHo: 'Lê Hoàng Nam',
    idPhuongTien: '7003',
    idLoaiXe: '1',
    maLoaiXe: 'XE_MAY',
    tenLoaiXe: 'Xe máy / Xe gắn máy',
    bienSo: '29D188999',
    moTa: 'Honda SH 150i',
    donGia: 70000,
    tuNgay: '2026-03-01',
    denNgay: null,
  },
  {
    idDangKy: '9004',
    idCanHo: '1002',
    maCanHo: 'A-102',
    tenToaNha: 'Tòa A',
    chuHo: 'Trần Thị Tuyết',
    idPhuongTien: '7004',
    idLoaiXe: '1',
    maLoaiXe: 'XE_MAY',
    tenLoaiXe: 'Xe máy / Xe gắn máy',
    bienSo: '29B144221',
    moTa: 'Yamaha Grande',
    donGia: 70000,
    tuNgay: '2026-02-01',
    denNgay: '2026-10-01',
  },
];

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

function normalizePlate(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[\s\-.]/g, '');
}

export default function ParkingManagementPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'MANAGER', fullName: 'Ban Quản Lý' };
    } catch {
      return { role: 'MANAGER', fullName: 'Ban Quản Lý' };
    }
  }, [currentUser]);

  const canEdit = ['ADMIN', 'MANAGER'].includes(user?.role);

  const [registrations, setRegistrations] = useState(INITIAL_REGISTRATIONS);
  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');

  const [createOpen, setCreateOpen] = useState(false);
  const [endModalRec, setEndModalRec] = useState(null);
  const [form] = Form.useForm();
  const [endForm] = Form.useForm();

  const filteredList = useMemo(() => {
    return registrations.filter((item) => {
      const isActive = !item.denNgay;
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && isActive) ||
        (statusFilter === 'ENDED' && !isActive);
      const matchType = typeFilter === 'ALL' || item.idLoaiXe === typeFilter;
      const q = keyword.trim().toLowerCase();
      const matchKw =
        !q ||
        item.bienSo.toLowerCase().includes(q) ||
        item.maCanHo.toLowerCase().includes(q) ||
        item.chuHo.toLowerCase().includes(q);
      return matchStatus && matchType && matchKw;
    });
  }, [registrations, statusFilter, typeFilter, keyword]);

  // Thống kê xe đang hiệu lực
  const kpi = useMemo(() => {
    const active = registrations.filter((r) => !r.denNgay);
    const motorbikes = active.filter((r) => r.maLoaiXe === 'XE_MAY').length;
    const cars = active.filter((r) => r.maLoaiXe === 'O_TO').length;
    const monthlyRevenue = active.reduce((sum, r) => sum + r.donGia, 0);
    return { total: active.length, motorbikes, cars, monthlyRevenue };
  }, [registrations]);

  // Tạm tính phí gửi xe theo căn hộ (mô phỏng sp_lap_phi_gui_xe)
  const apartmentFeeSummary = useMemo(() => {
    return APARTMENTS.map((apt) => {
      const activeVehicles = registrations.filter(
        (r) => r.idCanHo === apt.id && !r.denNgay
      );
      const soXeMay = activeVehicles.filter((v) => v.maLoaiXe === 'XE_MAY').length;
      const soOTo = activeVehicles.filter((v) => v.maLoaiXe === 'O_TO').length;
      const tongPhiThang = soXeMay * 70000 + soOTo * 1200000;
      return {
        ...apt,
        soXeMay,
        soOTo,
        danhSachBienSo: activeVehicles.map((v) => v.bienSo),
        tongPhiThang,
      };
    });
  }, [registrations]);

  const handleCreateVehicle = async () => {
    try {
      const values = await form.validateFields();
      const cleanPlate = normalizePlate(values.bienSo);

      // Chặn trùng biển số đang hiệu lực (khớp sp_kt_dang_ky_gui_xe)
      const duplicate = registrations.find(
        (r) => r.bienSo === cleanPlate && !r.denNgay
      );
      if (duplicate) {
        message.error(`Biển số ${cleanPlate} đang được đăng ký hiệu lực tại căn hộ ${duplicate.maCanHo}`);
        return;
      }

      const apt = APARTMENTS.find((a) => a.id === values.idCanHo);
      const vType = VEHICLE_TYPES.find((t) => t.idLoaiXe === values.idLoaiXe);

      const newRecord = {
        idDangKy: String(Date.now()),
        idCanHo: apt.id,
        maCanHo: apt.maCanHo,
        tenToaNha: apt.tenToaNha,
        chuHo: apt.chuHo,
        idPhuongTien: String(Date.now() + 1),
        idLoaiXe: vType.idLoaiXe,
        maLoaiXe: vType.maLoaiXe,
        tenLoaiXe: vType.tenLoaiXe,
        bienSo: cleanPlate,
        moTa: values.moTa || '',
        donGia: vType.donGia,
        tuNgay: values.tuNgay.format('YYYY-MM-DD'),
        denNgay: null,
      };

      setRegistrations((prev) => [newRecord, ...prev]);
      message.success(`Đã đăng ký gửi xe ${cleanPlate} cho căn hộ ${apt.maCanHo}`);
      setCreateOpen(false);
      form.resetFields();
    } catch {
      // Lỗi validate form
    }
  };

  // Kết thúc gửi xe bằng den_ngay (theo ERD: không xóa bản ghi lịch sử)
  const handleEndRegistration = async () => {
    try {
      const values = await endForm.validateFields();
      const endDateStr = values.denNgay.format('YYYY-MM-DD');
      if (endDateStr <= endModalRec.tuNgay) {
        message.error('Ngày kết thúc (den_ngay) phải lớn hơn ngày bắt đầu (tu_ngay)');
        return;
      }

      setRegistrations((prev) =>
        prev.map((item) =>
          item.idDangKy === endModalRec.idDangKy ? { ...item, denNgay: endDateStr } : item
        )
      );
      message.success(`Đã kết thúc đăng ký xe ${endModalRec.bienSo} từ ngày ${endDateStr}`);
      setEndModalRec(null);
      endForm.resetFields();
    } catch {
      // Lỗi validate
    }
  };

  const columns = [
    {
      title: 'Biển số xe',
      dataIndex: 'bienSo',
      key: 'bienSo',
      width: 145,
      render: (plate) => (
        <Tag color="geekblue" style={{ fontWeight: 700, fontSize: 13, letterSpacing: 0.5 }}>
          {plate}
        </Tag>
      ),
    },
    {
      title: 'Loại phương tiện',
      key: 'vehicleType',
      width: 210,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong>{rec.tenLoaiXe}</Text>
          {rec.moTa && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {rec.moTa}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Căn hộ & Chủ hộ',
      key: 'apt',
      width: 190,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong style={{ color: PRIMARY_COLOR }}>
            {rec.maCanHo} ({rec.tenToaNha})
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {rec.chuHo}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Đơn giá tháng',
      dataIndex: 'donGia',
      key: 'donGia',
      align: 'right',
      width: 145,
      render: (val) => (
        <Text strong style={{ color: '#2e7d32' }}>
          {formatVND(val)}
        </Text>
      ),
    },
    {
      title: 'Hiệu lực đăng ký',
      key: 'dates',
      width: 190,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 12 }}>Từ ngày: {rec.tuNgay}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Đến ngày: {rec.denNgay || 'Đang hiệu lực'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 135,
      render: (_, rec) =>
        !rec.denNgay ? (
          <Tag icon={<CheckCircleOutlined />} color="success">
            Đang gửi
          </Tag>
        ) : (
          <Tag color="default">Đã kết thúc</Tag>
        ),
    },
    ...(canEdit
      ? [
          {
            title: 'Thao tác',
            key: 'action',
            width: 140,
            fixed: 'right',
            render: (_, rec) =>
              !rec.denNgay ? (
                <Button
                  size="small"
                  danger
                  icon={<StopOutlined />}
                  onClick={() => {
                    setEndModalRec(rec);
                    endForm.setFieldsValue({ denNgay: dayjs() });
                  }}
                >
                  Kết thúc gửi
                </Button>
              ) : (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Đã chốt lịch sử
                </Text>
              ),
          },
        ]
      : []),
  ];

  const summaryColumns = [
    {
      title: 'Căn hộ',
      key: 'apt',
      render: (_, r) => (
        <Text strong style={{ color: PRIMARY_COLOR }}>
          {r.maCanHo} ({r.tenToaNha}) — {r.chuHo}
        </Text>
      ),
    },
    {
      title: 'Xe máy (70.000đ/xe)',
      dataIndex: 'soXeMay',
      key: 'soXeMay',
      align: 'center',
      render: (n) => <Tag color={n > 0 ? 'blue' : 'default'}>{n} xe</Tag>,
    },
    {
      title: 'Ô tô (1.200.000đ/xe)',
      dataIndex: 'soOTo',
      key: 'soOTo',
      align: 'center',
      render: (n) => <Tag color={n > 0 ? 'purple' : 'default'}>{n} xe</Tag>,
    },
    {
      title: 'Biển số tính phí đầu kỳ',
      dataIndex: 'danhSachBienSo',
      key: 'danhSachBienSo',
      render: (plates) =>
        plates.length > 0 ? (
          <Space wrap size={4}>
            {plates.map((p) => (
              <Tag key={p}>{p}</Tag>
            ))}
          </Space>
        ) : (
          <Text type="secondary">Không có xe đăng ký</Text>
        ),
    },
    {
      title: 'Tổng phí gửi xe / tháng',
      dataIndex: 'tongPhiThang',
      key: 'tongPhiThang',
      align: 'right',
      render: (val) => (
        <Text strong style={{ color: '#2e7d32', fontSize: 14 }}>
          {formatVND(val)}
        </Text>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'registrations',
      label: (
        <span>
          <IdcardOutlined /> Danh sách phương tiện & Đăng ký gửi xe
        </span>
      ),
      children: (
        <>
          <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
            <Col xs={24} md={9}>
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="Tìm biển số, mã căn hộ, chủ hộ..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </Col>
            <Col xs={24} md={5}>
              <Select
                style={{ width: '100%' }}
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: 'ALL', label: 'Tất cả loại xe' },
                  { value: '1', label: 'Xe máy (70.000 đ/tháng)' },
                  { value: '2', label: 'Ô tô (1.200.000 đ/tháng)' },
                ]}
              />
            </Col>
            <Col xs={24} md={5}>
              <Select
                style={{ width: '100%' }}
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'ACTIVE', label: 'Đang hiệu lực gửi' },
                  { value: 'ENDED', label: 'Đã kết thúc gửi' },
                  { value: 'ALL', label: 'Tất cả lịch sử' },
                ]}
              />
            </Col>
            {canEdit && (
              <Col xs={24} md={5} style={{ textAlign: 'right' }}>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  style={{ backgroundColor: PRIMARY_COLOR }}
                  onClick={() => {
                    form.resetFields();
                    form.setFieldsValue({ idLoaiXe: '1', tuNgay: dayjs() });
                    setCreateOpen(true);
                  }}
                >
                  Đăng ký phương tiện
                </Button>
              </Col>
            )}
          </Row>

          <Table
            rowKey="idDangKy"
            columns={columns}
            dataSource={filteredList}
            pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} lượt đăng ký` }}
            scroll={{ x: 1120 }}
          />
        </>
      ),
    },
    {
      key: 'tariffs',
      label: (
        <span>
          <DollarOutlined /> Biểu phí chuẩn & Tạm tính kỳ tháng theo căn hộ
        </span>
      ),
      children: (
        <>
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="Quy tắc tính phí gửi xe hàng tháng (sp_lap_phi_gui_xe)"
            description="Phí gửi xe tháng lấy số lượng xe còn hiệu lực vào ngày đầu kỳ (ngày 01 hàng tháng). Đơn giá chuẩn: Xe máy 70.000 đ/xe/tháng; Ô tô 1.200.000 đ/xe/tháng."
          />
          <Table
            rowKey="id"
            columns={summaryColumns}
            dataSource={apartmentFeeSummary}
            pagination={false}
          />
        </>
      ),
    },
  ];

  return (
    <div style={{ padding: 4 }}>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0, color: PRIMARY_COLOR }}>
          Quản lý Phương tiện & Phí gửi xe chung cư (S14 — v2.0)
        </Title>
        <Text type="secondary">
          Quản lý thẻ xe cư dân theo căn hộ, áp dụng biểu phí xe máy 70.000đ/tháng và ô tô 1.200.000đ/tháng
        </Text>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}`, backgroundColor: ACCENT_BG }}>
            <Statistic
              title="Tổng phương tiện đang gửi"
              value={kpi.total}
              suffix="xe"
              prefix={<CarOutlined />}
              valueStyle={{ color: PRIMARY_COLOR }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #0958d9' }}>
            <Statistic
              title="Xe máy (70.000 đ/tháng)"
              value={kpi.motorbikes}
              suffix="xe"
              valueStyle={{ color: '#0958d9' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #722ed1' }}>
            <Statistic
              title="Ô tô (1.200.000 đ/tháng)"
              value={kpi.cars}
              suffix="xe"
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #2e7d32' }}>
            <Statistic
              title="Dự thu phí gửi xe / tháng"
              value={kpi.monthlyRevenue}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#2e7d32', fontSize: 20 }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Tabs defaultActiveKey="registrations" items={tabItems} />
      </Card>

      {/* MODAL ĐĂNG KÝ PHƯƠNG TIỆN MỚI */}
      <Modal
        title="Đăng ký phương tiện gửi xe mới"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={handleCreateVehicle}
        okText="Lưu đăng ký"
        cancelText="Hủy"
        okButtonProps={{ style: { backgroundColor: PRIMARY_COLOR } }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="idCanHo"
            label="Căn hộ đăng ký"
            rules={[{ required: true, message: 'Vui lòng chọn căn hộ' }]}
          >
            <Select
              placeholder="Chọn căn hộ..."
              options={APARTMENTS.map((a) => ({
                value: a.id,
                label: `${a.maCanHo} (${a.tenToaNha}) — ${a.chuHo}`,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="idLoaiXe"
            label="Loại phương tiện & Biểu phí"
            rules={[{ required: true, message: 'Vui lòng chọn loại xe' }]}
          >
            <Select
              options={VEHICLE_TYPES.map((t) => ({
                value: t.idLoaiXe,
                label: `${t.tenLoaiXe} — ${formatVND(t.donGia)}/tháng`,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="bienSo"
            label="Biển kiểm soát"
            rules={[
              { required: true, message: 'Vui lòng nhập biển số xe' },
              { min: 4, max: 20, message: 'Biển số từ 4 đến 20 ký tự' },
            ]}
          >
            <Input placeholder="VD: 29E2-567.89 hoặc 30H-12345" />
          </Form.Item>

          <Form.Item name="moTa" label="Mô tả nhận diện (Hãng xe, màu sắc)">
            <Input placeholder="VD: Honda Vision Đen" />
          </Form.Item>

          <Form.Item
            name="tuNgay"
            label="Ngày bắt đầu hiệu lực (tu_ngay)"
            rules={[{ required: true, message: 'Chọn ngày bắt đầu gửi xe' }]}
          >
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
          </Form.Item>
        </Form>
      </Modal>

      {/* MODAL KẾT THÚC ĐĂNG KÝ GỬI XE */}
      <Modal
        title={`Kết thúc gửi xe — Biển số ${endModalRec?.bienSo || ''}`}
        open={Boolean(endModalRec)}
        onCancel={() => setEndModalRec(null)}
        onOk={handleEndRegistration}
        okText="Xác nhận kết thúc"
        cancelText="Đóng"
        okButtonProps={{ danger: true }}
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          Theo quy tắc toàn vẹn dữ liệu, lịch sử gửi xe không bị xóa mà được chốt ngày kết thúc hiệu lực (den_ngay).
        </Text>
        <Form form={endForm} layout="vertical">
          <Form.Item
            name="denNgay"
            label="Ngày kết thúc hiệu lực (den_ngay)"
            rules={[{ required: true, message: 'Vui lòng chọn ngày kết thúc' }]}
          >
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
