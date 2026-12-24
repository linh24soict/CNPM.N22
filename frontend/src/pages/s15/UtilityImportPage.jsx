import React, { useState, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Table,
  Tag,
  Button,
  Input,
  InputNumber,
  Select,
  Space,
  Typography,
  Statistic,
  Modal,
  Form,
  Upload,
  Tabs,
  Alert,
  message,
} from 'antd';
import {
  ThunderboltOutlined,
  UploadOutlined,
  PlusOutlined,
  SearchOutlined,
  DownloadOutlined,
  CheckCircleOutlined,
  FileExcelOutlined,
  WifiOutlined,
  ExperimentOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const UTILITY_META = {
  DIEN: {
    label: 'Điện sinh hoạt (EVN)',
    unit: 'kWh',
    color: 'gold',
    hasMeter: true,
  },
  NUOC: {
    label: 'Nước sạch (Sawaco/Viwaco)',
    unit: 'm³',
    color: 'cyan',
    hasMeter: true,
  },
  INTERNET: {
    label: 'Internet cáp quang (VNPT/Viettel/FPT)',
    unit: 'Gói/tháng',
    color: 'geekblue',
    hasMeter: false,
  },
};

const APARTMENTS = [
  { id: '1001', maCanHo: 'A-101', tenToaNha: 'Tòa A', chuHo: 'Nguyễn Văn An' },
  { id: '1002', maCanHo: 'A-102', tenToaNha: 'Tòa A', chuHo: 'Trần Thị Tuyết' },
  { id: '1003', maCanHo: 'B-205', tenToaNha: 'Tòa B', chuHo: 'Lê Hoàng Nam' },
  { id: '1004', maCanHo: 'B-206', tenToaNha: 'Tòa B', chuHo: 'Phạm Minh Đức' },
];

// Dữ liệu thu hộ kỳ 301 (Tháng 12/2026) — ánh xạ KHOAN_PHAI_NOP + can_cu_tinh_chot JSON
const INITIAL_UTILITY_RECORDS = [
  {
    id: '9501',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    loaiDichVu: 'DIEN',
    nhaCungCap: 'EVN Hà Nội',
    maKhachHangNCC: 'PD010012345',
    chiSoCu: 1420,
    chiSoMoi: 1685,
    sanLuong: 265,
    soTienThuHo: 685000,
    trangThai: 'DA_CHOT_CONG_NO',
  },
  {
    id: '9502',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    loaiDichVu: 'NUOC',
    nhaCungCap: 'Nước sạch Hà Nội',
    maKhachHangNCC: 'NS01009988',
    chiSoCu: 312,
    chiSoMoi: 328,
    sanLuong: 16,
    soTienThuHo: 148000,
    trangThai: 'DA_CHOT_CONG_NO',
  },
  {
    id: '9503',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    loaiDichVu: 'INTERNET',
    nhaCungCap: 'VNPT FiberVNN 200Mbps',
    maKhachHangNCC: 'hni_a101_net',
    chiSoCu: null,
    chiSoMoi: null,
    sanLuong: 1,
    soTienThuHo: 220000,
    trangThai: 'DA_CHOT_CONG_NO',
  },
  {
    id: '9504',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    canHoId: '1003',
    maCanHo: 'B-205',
    tenToaNha: 'Tòa B',
    chuHo: 'Lê Hoàng Nam',
    loaiDichVu: 'DIEN',
    nhaCungCap: 'EVN Hà Nội',
    maKhachHangNCC: 'PD010067890',
    chiSoCu: 2110,
    chiSoMoi: 2450,
    sanLuong: 340,
    soTienThuHo: 924000,
    trangThai: 'NHAP_TAM',
  },
  {
    id: '9505',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    canHoId: '1003',
    maCanHo: 'B-205',
    tenToaNha: 'Tòa B',
    chuHo: 'Lê Hoàng Nam',
    loaiDichVu: 'INTERNET',
    nhaCungCap: 'Viettel FTTH',
    maKhachHangNCC: 't008_b205_vt',
    chiSoCu: null,
    chiSoMoi: null,
    sanLuong: 1,
    soTienThuHo: 250000,
    trangThai: 'NHAP_TAM',
  },
];

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

export default function UtilityImportPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'ACCOUNTANT', fullName: 'Kế Toán' };
    } catch {
      return { role: 'ACCOUNTANT', fullName: 'Kế Toán' };
    }
  }, [currentUser]);

  const canEdit = ['ADMIN', 'ACCOUNTANT'].includes(user?.role);

  const [records, setRecords] = useState(INITIAL_UTILITY_RECORDS);
  const [periodFilter, setPeriodFilter] = useState('301');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [keyword, setKeyword] = useState('');

  const [manualOpen, setManualOpen] = useState(false);
  const [selectedServiceInForm, setSelectedServiceInForm] = useState('DIEN');
  const [form] = Form.useForm();

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchPeriod = periodFilter === 'ALL' || r.kyThuId === periodFilter;
      const matchService = serviceFilter === 'ALL' || r.loaiDichVu === serviceFilter;
      const q = keyword.trim().toLowerCase();
      const matchKw =
        !q ||
        r.maCanHo.toLowerCase().includes(q) ||
        r.chuHo.toLowerCase().includes(q) ||
        r.maKhachHangNCC.toLowerCase().includes(q);
      return matchPeriod && matchService && matchKw;
    });
  }, [records, periodFilter, serviceFilter, keyword]);

  const kpi = useMemo(() => {
    let dien = 0;
    let nuoc = 0;
    let internet = 0;
    filteredRecords.forEach((r) => {
      if (r.loaiDichVu === 'DIEN') dien += r.soTienThuHo;
      if (r.loaiDichVu === 'NUOC') nuoc += r.soTienThuHo;
      if (r.loaiDichVu === 'INTERNET') internet += r.soTienThuHo;
    });
    return {
      dien,
      nuoc,
      internet,
      tongThuHo: dien + nuoc + internet,
    };
  }, [filteredRecords]);

  // Tổng hợp hóa đơn thu hộ theo từng căn hộ (Tab 2)
  const apartmentUtilitySummary = useMemo(() => {
    const map = {};
    filteredRecords.forEach((r) => {
      if (!map[r.canHoId]) {
        map[r.canHoId] = {
          canHoId: r.canHoId,
          maCanHo: r.maCanHo,
          tenToaNha: r.tenToaNha,
          chuHo: r.chuHo,
          tienDien: 0,
          tienNuoc: 0,
          tienInternet: 0,
          tongCong: 0,
        };
      }
      if (r.loaiDichVu === 'DIEN') map[r.canHoId].tienDien += r.soTienThuHo;
      if (r.loaiDichVu === 'NUOC') map[r.canHoId].tienNuoc += r.soTienThuHo;
      if (r.loaiDichVu === 'INTERNET') map[r.canHoId].tienInternet += r.soTienThuHo;
      map[r.canHoId].tongCong += r.soTienThuHo;
    });
    return Object.values(map);
  }, [filteredRecords]);

  // Tải file CSV mẫu để Kế toán nhập liệu từ nhà cung cấp
  const handleDownloadSampleCSV = () => {
    const headers = [
      'ma_can_ho',
      'loai_dich_vu (DIEN|NUOC|INTERNET)',
      'nha_cung_cap',
      'ma_khach_hang_ncc',
      'chi_so_cu',
      'chi_so_moi',
      'so_tien_thu_ho',
    ];
    const sampleRows = [
      ['A-102', 'DIEN', 'EVN Hà Nội', 'PD010055112', '980', '1190', '542000'],
      ['A-102', 'NUOC', 'Nước sạch Hà Nội', 'NS01007744', '210', '224', '128000'],
      ['B-206', 'INTERNET', 'FPT Telecom', 'hni_b206_fpt', '', '', '235000'],
    ];
    const csv =
      '\uFEFF' + [headers.join(','), ...sampleRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Mau_Import_ThuHo_DienNuocInternet_BlueMoon.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    message.success('Đã tải tệp mẫu Import CSV!');
  };

  // Đọc & parse tệp CSV từ nhà cung cấp
  const handleImportCSVFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = String(e.target?.result || '').replace(/^\uFEFF/, '');
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);

        if (lines.length < 2) {
          message.error('Tệp CSV trống hoặc không có dòng dữ liệu.');
          return;
        }

        const imported = [];
        for (let i = 1; i < lines.length; i += 1) {
          const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          const [maCanHo, rawType, nhaCungCap, maKhachHangNCC, rawCu, rawMoi, rawTien] = cols;
          const apt = APARTMENTS.find(
            (a) => a.maCanHo.toUpperCase() === String(maCanHo || '').toUpperCase()
          );
          const typeKey = String(rawType || '').toUpperCase();
          if (!apt || !UTILITY_META[typeKey]) continue;

          const chiSoCu = rawCu !== '' && rawCu !== undefined ? Number(rawCu) : null;
          const chiSoMoi = rawMoi !== '' && rawMoi !== undefined ? Number(rawMoi) : null;
          if (chiSoCu !== null && chiSoMoi !== null && chiSoMoi < chiSoCu) {
            message.error(`Dòng ${i + 1} (${maCanHo}): Chỉ số mới (${chiSoMoi}) nhỏ hơn chỉ số cũ (${chiSoCu})`);
            return;
          }

          imported.push({
            id: `${Date.now()}_${i}`,
            kyThuId: periodFilter === 'ALL' ? '301' : periodFilter,
            maKy: periodFilter === '300' ? 'KT-2026-11' : 'KT-2026-12',
            canHoId: apt.id,
            maCanHo: apt.maCanHo,
            tenToaNha: apt.tenToaNha,
            chuHo: apt.chuHo,
            loaiDichVu: typeKey,
            nhaCungCap: nhaCungCap || UTILITY_META[typeKey].label,
            maKhachHangNCC: maKhachHangNCC || '—',
            chiSoCu,
            chiSoMoi,
            sanLuong:
              chiSoCu !== null && chiSoMoi !== null ? chiSoMoi - chiSoCu : 1,
            soTienThuHo: Number(rawTien || 0),
            trangThai: 'NHAP_TAM',
          });
        }

        if (imported.length === 0) {
          message.warning('Không tìm thấy dòng hợp lệ khớp mã căn hộ trong hệ thống.');
          return;
        }

        setRecords((prev) => [...imported, ...prev]);
        message.success(`Đã Import thành công ${imported.length} bản ghi thu hộ từ tệp CSV!`);
      } catch {
        message.error('Lỗi định dạng tệp CSV. Vui lòng kiểm tra lại bằng tệp mẫu.');
      }
    };
    reader.readAsText(file, 'UTF-8');
    return false;
  };

  const handleSaveManual = async () => {
    try {
      const values = await form.validateFields();
      const apt = APARTMENTS.find((a) => a.id === values.canHoId);
      const hasMeter = UTILITY_META[values.loaiDichVu]?.hasMeter;

      if (hasMeter && values.chiSoMoi < values.chiSoCu) {
        message.error('Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ');
        return;
      }

      const newRec = {
        id: String(Date.now()),
        kyThuId: periodFilter === 'ALL' ? '301' : periodFilter,
        maKy: periodFilter === '300' ? 'KT-2026-11' : 'KT-2026-12',
        canHoId: apt.id,
        maCanHo: apt.maCanHo,
        tenToaNha: apt.tenToaNha,
        chuHo: apt.chuHo,
        loaiDichVu: values.loaiDichVu,
        nhaCungCap: values.nhaCungCap,
        maKhachHangNCC: values.maKhachHangNCC || '—',
        chiSoCu: hasMeter ? values.chiSoCu : null,
        chiSoMoi: hasMeter ? values.chiSoMoi : null,
        sanLuong: hasMeter ? values.chiSoMoi - values.chiSoCu : 1,
        soTienThuHo: values.soTienThuHo,
        trangThai: 'NHAP_TAM',
      };

      setRecords((prev) => [newRec, ...prev]);
      message.success(`Đã ghi nhận khoản thu hộ ${UTILITY_META[values.loaiDichVu].label} cho căn hộ ${apt.maCanHo}`);
      setManualOpen(false);
      form.resetFields();
    } catch {
      // Lỗi validate
    }
  };

  // Chốt dữ liệu nhập tạm thành khoản phải nộp của kỳ thu
  const handleConfirmBatchToBilling = () => {
    const draftCount = filteredRecords.filter((r) => r.trangThai === 'NHAP_TAM').length;
    if (draftCount === 0) {
      message.info('Tất cả bản ghi trong phạm vi lọc đã được chốt vào công nợ kỳ thu.');
      return;
    }
    setRecords((prev) =>
      prev.map((r) =>
        r.trangThai === 'NHAP_TAM' ? { ...r, trangThai: 'DA_CHOT_CONG_NO' } : r
      )
    );
    message.success(`Đã chốt ${draftCount} khoản thu hộ vào bảng công nợ KHOAN_PHAI_NOP!`);
  };

  const columns = [
    {
      title: 'Căn hộ',
      key: 'apt',
      width: 175,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong style={{ color: PRIMARY_COLOR }}>
            {r.maCanHo} ({r.tenToaNha})
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.chuHo}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Dịch vụ thu hộ',
      key: 'service',
      width: 220,
      render: (_, r) => {
        const meta = UTILITY_META[r.loaiDichVu] || { label: r.loaiDichVu, color: 'default' };
        return (
          <Space direction="vertical" size={2}>
            <Tag color={meta.color} style={{ width: 'fit-content' }}>
              {meta.label}
            </Tag>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {r.nhaCungCap} · Mã KH: <Text code>{r.maKhachHangNCC}</Text>
            </Text>
          </Space>
        );
      },
    },
    {
      title: 'Chỉ số cũ → Mới',
      key: 'meter',
      width: 170,
      align: 'center',
      render: (_, r) =>
        r.chiSoCu !== null && r.chiSoMoi !== null ? (
          <Text>
            {r.chiSoCu} → <Text strong>{r.chiSoMoi}</Text>
          </Text>
        ) : (
          <Text type="secondary">Thu trọn gói tháng</Text>
        ),
    },
    {
      title: 'Sản lượng / SL',
      key: 'usage',
      width: 125,
      align: 'right',
      render: (_, r) => {
        const unit = UTILITY_META[r.loaiDichVu]?.unit || '';
        return (
          <Text>
            {r.sanLuong} {unit}
          </Text>
        );
      },
    },
    {
      title: 'Số tiền thu hộ',
      dataIndex: 'soTienThuHo',
      key: 'soTienThuHo',
      width: 155,
      align: 'right',
      render: (val) => (
        <Text strong style={{ color: '#2e7d32', fontSize: 14 }}>
          {formatVND(val)}
        </Text>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 155,
      fixed: 'right',
      render: (st) =>
        st === 'DA_CHOT_CONG_NO' ? (
          <Tag icon={<CheckCircleOutlined />} color="success">
            Đã chốt công nợ
          </Tag>
        ) : (
          <Tag color="warning">Nhập tạm</Tag>
        ),
    },
  ];

  const summaryColumns = [
    {
      title: 'Căn hộ & Chủ hộ',
      key: 'apt',
      render: (_, r) => (
        <Text strong style={{ color: PRIMARY_COLOR }}>
          {r.maCanHo} ({r.tenToaNha}) — {r.chuHo}
        </Text>
      ),
    },
    {
      title: 'Tiền Điện',
      dataIndex: 'tienDien',
      key: 'tienDien',
      align: 'right',
      render: (v) => formatVND(v),
    },
    {
      title: 'Tiền Nước',
      dataIndex: 'tienNuoc',
      key: 'tienNuoc',
      align: 'right',
      render: (v) => formatVND(v),
    },
    {
      title: 'Tiền Internet',
      dataIndex: 'tienInternet',
      key: 'tienInternet',
      align: 'right',
      render: (v) => formatVND(v),
    },
    {
      title: 'Tổng thu hộ kỳ này',
      dataIndex: 'tongCong',
      key: 'tongCong',
      align: 'right',
      render: (v) => (
        <Text strong style={{ color: '#2e7d32', fontSize: 14 }}>
          {formatVND(v)}
        </Text>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'detail-list',
      label: (
        <span>
          <ThunderboltOutlined /> Bảng kê chỉ số & Hóa đơn thu hộ chi tiết
        </span>
      ),
      children: (
        <>
          <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
            <Col xs={24} md={7}>
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="Tìm mã căn hộ, chủ hộ, mã KH NCC..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </Col>
            <Col xs={24} md={5}>
              <Select
                style={{ width: '100%' }}
                value={serviceFilter}
                onChange={setServiceFilter}
                options={[
                  { value: 'ALL', label: 'Tất cả dịch vụ thu hộ' },
                  { value: 'DIEN', label: 'Điện sinh hoạt' },
                  { value: 'NUOC', label: 'Nước sạch' },
                  { value: 'INTERNET', label: 'Internet cáp quang' },
                ]}
              />
            </Col>
            {canEdit && (
              <Col xs={24} md={12} style={{ textAlign: 'right' }}>
                <Space wrap>
                  <Button icon={<DownloadOutlined />} onClick={handleDownloadSampleCSV}>
                    Tải mẫu CSV
                  </Button>
                  <Upload
                    accept=".csv"
                    showUploadList={false}
                    beforeUpload={handleImportCSVFile}
                  >
                    <Button icon={<UploadOutlined />}>Import file NCC (.CSV)</Button>
                  </Upload>
                  <Button
                    icon={<PlusOutlined />}
                    onClick={() => {
                      form.resetFields();
                      setSelectedServiceInForm('DIEN');
                      form.setFieldsValue({ loaiDichVu: 'DIEN' });
                      setManualOpen(true);
                    }}
                  >
                    Nhập lẻ
                  </Button>
                  <Button
                    type="primary"
                    icon={<CheckCircleOutlined />}
                    style={{ backgroundColor: PRIMARY_COLOR }}
                    onClick={handleConfirmBatchToBilling}
                  >
                    Chốt vào công nợ kỳ
                  </Button>
                </Space>
              </Col>
            )}
          </Row>

          <Table
            rowKey="id"
            columns={columns}
            dataSource={filteredRecords}
            pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} bản ghi` }}
            scroll={{ x: 1000 }}
          />
        </>
      ),
    },
    {
      key: 'apartment-summary',
      label: (
        <span>
          <FileExcelOutlined /> Tổng hợp thu hộ theo từng căn hộ
        </span>
      ),
      children: (
        <Table
          rowKey="canHoId"
          columns={summaryColumns}
          dataSource={apartmentUtilitySummary}
          pagination={false}
        />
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
            Thu hộ Dịch vụ Điện, Nước & Internet (S15 — v2.0)
          </Title>
          <Text type="secondary">
            Nhập hoặc Import bảng kê thông báo từ nhà cung cấp điện, nước, viễn thông vào kỳ thu tháng
          </Text>
        </div>

        <Select
          style={{ width: 250 }}
          value={periodFilter}
          onChange={setPeriodFilter}
          options={[
            { value: '301', label: 'Kỳ thu phí tháng 12/2026 (KT-2026-12)' },
            { value: '300', label: 'Kỳ thu phí tháng 11/2026 (KT-2026-11)' },
            { value: 'ALL', label: 'Tất cả kỳ thu' },
          ]}
        />
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #d48806' }}>
            <Statistic
              title="Thu hộ Tiền Điện"
              value={kpi.dien}
              suffix="đ"
              prefix={<ThunderboltOutlined />}
              valueStyle={{ color: '#d48806', fontSize: 20 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #08979c' }}>
            <Statistic
              title="Thu hộ Tiền Nước"
              value={kpi.nuoc}
              suffix="đ"
              prefix={<ExperimentOutlined />}
              valueStyle={{ color: '#08979c', fontSize: 20 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #1d39c4' }}>
            <Statistic
              title="Thu hộ Internet"
              value={kpi.internet}
              suffix="đ"
              prefix={<WifiOutlined />}
              valueStyle={{ color: '#1d39c4', fontSize: 20 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}`, backgroundColor: ACCENT_BG }}>
            <Statistic
              title="Tổng cộng Thu hộ kỳ lọc"
              value={kpi.tongThuHo}
              suffix="đ"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: PRIMARY_COLOR, fontSize: 20 }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="Lưu ý nghiệp vụ thu hộ"
          description="Các khoản Điện, Nước, Internet là khoản thu hộ theo thông báo từ nhà cung cấp (nhóm THU_HO), chỉ được nhập/sửa khi kỳ thu chưa chốt (chot_luc IS NULL)."
        />
        <Tabs defaultActiveKey="detail-list" items={tabItems} />
      </Card>

      {/* MODAL NHẬP LẺ CHỈ SỐ / HÓA ĐƠN THU HỘ */}
      <Modal
        title="Nhập khoản thu hộ Điện / Nước / Internet"
        open={manualOpen}
        onCancel={() => setManualOpen(false)}
        onOk={handleSaveManual}
        okText="Lưu bản ghi"
        cancelText="Hủy"
        okButtonProps={{ style: { backgroundColor: PRIMARY_COLOR } }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="canHoId"
            label="Căn hộ"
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
            name="loaiDichVu"
            label="Dịch vụ thu hộ"
            rules={[{ required: true, message: 'Chọn dịch vụ' }]}
          >
            <Select
              onChange={(val) => setSelectedServiceInForm(val)}
              options={[
                { value: 'DIEN', label: 'Điện sinh hoạt (EVN)' },
                { value: 'NUOC', label: 'Nước sạch' },
                { value: 'INTERNET', label: 'Internet cáp quang' },
              ]}
            />
          </Form.Item>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="nhaCungCap"
                label="Nhà cung cấp"
                rules={[{ required: true, message: 'Nhập tên đơn vị cung cấp' }]}
              >
                <Input placeholder="VD: EVN Hà Nội, VNPT..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="maKhachHangNCC" label="Mã khách hàng / Hợp đồng">
                <Input placeholder="VD: PD010012345" />
              </Form.Item>
            </Col>
          </Row>

          {UTILITY_META[selectedServiceInForm]?.hasMeter && (
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item
                  name="chiSoCu"
                  label="Chỉ số cũ"
                  rules={[{ required: true, message: 'Nhập chỉ số cũ' }]}
                >
                  <InputNumber min={0} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="chiSoMoi"
                  label="Chỉ số mới"
                  rules={[{ required: true, message: 'Nhập chỉ số mới' }]}
                >
                  <InputNumber min={0} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
          )}

          <Form.Item
            name="soTienThuHo"
            label="Tổng tiền theo thông báo nhà cung cấp (VNĐ)"
            rules={[{ required: true, message: 'Vui lòng nhập số tiền' }]}
          >
            <InputNumber
              min={1000}
              step={1000}
              style={{ width: '100%' }}
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
