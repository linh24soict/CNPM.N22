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
  Progress,
  Tabs,
  Tooltip,
  message,
} from 'antd';
import {
  BarChartOutlined,
  DownloadOutlined,
  SearchOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  PieChartOutlined,
  BankOutlined,
  FileExcelOutlined,
  FilterOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const DEBT_STATUS_META = {
  HOAN_THANH: { label: 'Đã hoàn thành', color: 'success' },
  CON_NO_TRONG_HAN: { label: 'Còn nợ trong hạn', color: 'warning' },
  QUA_HAN_THANH_TOAN: { label: 'Quá hạn thanh toán', color: 'error' },
};

// Dữ liệu tổng hợp báo cáo thu phí & công nợ đồng bộ ID căn hộ (1001-1004) và kỳ thu (300, 301, 302) với S04-S12
const REPORT_RECORDS = [
  {
    id: '8001',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    dienTich: 85.5,
    phiDichVuPhaiThu: 898000,
    phiQuanLyPhaiThu: 599000,
    tongPhaiThuBatBuoc: 1497000,
    daThuBatBuoc: 299000,
    conNoBatBuoc: 1198000,
    dongGopTuNguyen: 0,
    hanNop: '2026-12-31',
    trangThaiCongNo: 'CON_NO_TRONG_HAN',
  },
  {
    id: '8002',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    canHoId: '1002',
    maCanHo: 'A-102',
    tenToaNha: 'Tòa A',
    chuHo: 'Trần Thị Tuyết',
    dienTich: 72.0,
    phiDichVuPhaiThu: 756000,
    phiQuanLyPhaiThu: 504000,
    tongPhaiThuBatBuoc: 1260000,
    daThuBatBuoc: 1260000,
    conNoBatBuoc: 0,
    dongGopTuNguyen: 200000,
    hanNop: '2026-12-31',
    trangThaiCongNo: 'HOAN_THANH',
  },
  {
    id: '8003',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    canHoId: '1003',
    maCanHo: 'B-205',
    tenToaNha: 'Tòa B',
    chuHo: 'Lê Hoàng Nam',
    dienTich: 110.0,
    phiDichVuPhaiThu: 1155000,
    phiQuanLyPhaiThu: 770000,
    tongPhaiThuBatBuoc: 1925000,
    daThuBatBuoc: 0,
    conNoBatBuoc: 1925000,
    dongGopTuNguyen: 500000,
    hanNop: '2026-12-31',
    trangThaiCongNo: 'QUA_HAN_THANH_TOAN',
  },
  {
    id: '8004',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    canHoId: '1004',
    maCanHo: 'B-206',
    tenToaNha: 'Tòa B',
    chuHo: 'Phạm Minh Đức',
    dienTich: 64.5,
    phiDichVuPhaiThu: 677000,
    phiQuanLyPhaiThu: 452000,
    tongPhaiThuBatBuoc: 1129000,
    daThuBatBuoc: 1129000,
    conNoBatBuoc: 0,
    dongGopTuNguyen: 0,
    hanNop: '2026-12-31',
    trangThaiCongNo: 'HOAN_THANH',
  },
  {
    id: '8005',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    dienTich: 85.5,
    phiDichVuPhaiThu: 898000,
    phiQuanLyPhaiThu: 599000,
    tongPhaiThuBatBuoc: 1497000,
    daThuBatBuoc: 1497000,
    conNoBatBuoc: 0,
    dongGopTuNguyen: 0,
    hanNop: '2026-11-30',
    trangThaiCongNo: 'HOAN_THANH',
  },
  {
    id: '8006',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    canHoId: '1002',
    maCanHo: 'A-102',
    tenToaNha: 'Tòa A',
    chuHo: 'Trần Thị Tuyết',
    dienTich: 72.0,
    phiDichVuPhaiThu: 756000,
    phiQuanLyPhaiThu: 504000,
    tongPhaiThuBatBuoc: 1260000,
    daThuBatBuoc: 1260000,
    conNoBatBuoc: 0,
    dongGopTuNguyen: 0,
    hanNop: '2026-11-30',
    trangThaiCongNo: 'HOAN_THANH',
  },
  {
    id: '8007',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    canHoId: '1003',
    maCanHo: 'B-205',
    tenToaNha: 'Tòa B',
    chuHo: 'Lê Hoàng Nam',
    dienTich: 110.0,
    phiDichVuPhaiThu: 1155000,
    phiQuanLyPhaiThu: 770000,
    tongPhaiThuBatBuoc: 1925000,
    daThuBatBuoc: 1500000,
    conNoBatBuoc: 425000,
    dongGopTuNguyen: 0,
    hanNop: '2026-11-30',
    trangThaiCongNo: 'QUA_HAN_THANH_TOAN',
  },
  {
    id: '8008',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    canHoId: '1004',
    maCanHo: 'B-206',
    tenToaNha: 'Tòa B',
    chuHo: 'Phạm Minh Đức',
    dienTich: 64.5,
    phiDichVuPhaiThu: 677000,
    phiQuanLyPhaiThu: 452000,
    tongPhaiThuBatBuoc: 1129000,
    daThuBatBuoc: 1129000,
    conNoBatBuoc: 0,
    dongGopTuNguyen: 300000,
    hanNop: '2026-11-30',
    trangThaiCongNo: 'HOAN_THANH',
  },
];

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

export default function FeeReportsPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'MANAGER', fullName: 'Ban Quản Lý' };
    } catch {
      return { role: 'MANAGER', fullName: 'Ban Quản Lý' };
    }
  }, [currentUser]);

  const [periodFilter, setPeriodFilter] = useState('301');
  const [buildingFilter, setBuildingFilter] = useState('ALL');
  const [debtStatusFilter, setDebtStatusFilter] = useState('ALL');
  const [keyword, setKeyword] = useState('');

  const filteredRecords = useMemo(() => {
    return REPORT_RECORDS.filter((rec) => {
      const matchPeriod = periodFilter === 'ALL' || rec.kyThuId === periodFilter;
      const matchBuilding = buildingFilter === 'ALL' || rec.tenToaNha === buildingFilter;
      const matchStatus = debtStatusFilter === 'ALL' || rec.trangThaiCongNo === debtStatusFilter;
      const q = keyword.trim().toLowerCase();
      const matchKw =
        !q ||
        rec.maCanHo.toLowerCase().includes(q) ||
        rec.chuHo.toLowerCase().includes(q) ||
        rec.maKy.toLowerCase().includes(q);
      return matchPeriod && matchBuilding && matchStatus && matchKw;
    });
  }, [periodFilter, buildingFilter, debtStatusFilter, keyword]);

  // Tổng hợp KPI báo cáo
  const summary = useMemo(() => {
    let tongPhaiThu = 0;
    let tongDaThu = 0;
    let tongConNo = 0;
    let tongTuNguyen = 0;
    let soHoHoanThanh = 0;
    let soHoConNo = 0;

    filteredRecords.forEach((r) => {
      tongPhaiThu += r.tongPhaiThuBatBuoc;
      tongDaThu += r.daThuBatBuoc;
      tongConNo += r.conNoBatBuoc;
      tongTuNguyen += r.dongGopTuNguyen;
      if (r.conNoBatBuoc === 0) {
        soHoHoanThanh += 1;
      } else {
        soHoConNo += 1;
      }
    });

    const tyLeThu = tongPhaiThu > 0 ? Math.round((tongDaThu / tongPhaiThu) * 1000) / 10 : 0;

    return {
      tongPhaiThu,
      tongDaThu,
      tongConNo,
      tongTuNguyen,
      tyLeThu,
      soHoHoanThanh,
      soHoConNo,
      tongBanGhi: filteredRecords.length,
    };
  }, [filteredRecords]);

  // Tổng hợp theo từng tòa nhà (Tab 2)
  const buildingSummary = useMemo(() => {
    const map = {};
    filteredRecords.forEach((r) => {
      if (!map[r.tenToaNha]) {
        map[r.tenToaNha] = {
          key: r.tenToaNha,
          tenToaNha: r.tenToaNha,
          soCanHo: 0,
          tongPhaiThu: 0,
          tongDaThu: 0,
          tongConNo: 0,
          tongTuNguyen: 0,
        };
      }
      map[r.tenToaNha].soCanHo += 1;
      map[r.tenToaNha].tongPhaiThu += r.tongPhaiThuBatBuoc;
      map[r.tenToaNha].tongDaThu += r.daThuBatBuoc;
      map[r.tenToaNha].tongConNo += r.conNoBatBuoc;
      map[r.tenToaNha].tongTuNguyen += r.dongGopTuNguyen;
    });
    return Object.values(map).map((item) => ({
      ...item,
      tyLeHoanThanh:
        item.tongPhaiThu > 0 ? Math.round((item.tongDaThu / item.tongPhaiThu) * 1000) / 10 : 0,
    }));
  }, [filteredRecords]);

  // Xuất báo cáo CSV chuẩn UTF-8 BOM để mở mượt bằng Microsoft Excel trên Windows
  const handleExportCSV = () => {
    if (filteredRecords.length === 0) {
      message.warning('Không có dữ liệu phù hợp bộ lọc để xuất báo cáo');
      return;
    }

    const headers = [
      'Mã kỳ thu',
      'Tên kỳ thu',
      'Tòa nhà',
      'Mã căn hộ',
      'Chủ hộ',
      'Diện tích (m2)',
      'Phí dịch vụ (VNĐ)',
      'Phí quản lý (VNĐ)',
      'Tổng phải thu bắt buộc (VNĐ)',
      'Đã thu bắt buộc (VNĐ)',
      'Còn nợ bắt buộc (VNĐ)',
      'Đóng góp tự nguyện (VNĐ)',
      'Hạn nộp',
      'Trạng thái công nợ',
    ];

    const rows = filteredRecords.map((r) => [
      r.maKy,
      `"${r.tenKy}"`,
      `"${r.tenToaNha}"`,
      r.maCanHo,
      `"${r.chuHo}"`,
      r.dienTich,
      r.phiDichVuPhaiThu,
      r.phiQuanLyPhaiThu,
      r.tongPhaiThuBatBuoc,
      r.daThuBatBuoc,
      r.conNoBatBuoc,
      r.dongGopTuNguyen,
      r.hanNop,
      `"${DEBT_STATUS_META[r.trangThaiCongNo]?.label || r.trangThaiCongNo}"`,
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `BaoCao_ThuPhi_CongNo_BlueMoon_${periodFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    message.success(`Đã xuất tệp báo cáo CSV (${filteredRecords.length} dòng dữ liệu)!`);
  };

  const detailColumns = [
    {
      title: 'Kỳ thu',
      key: 'period',
      width: 155,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong>{rec.maKy}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Hạn: {rec.hanNop}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Căn hộ & Chủ hộ',
      key: 'apt',
      width: 185,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong style={{ color: PRIMARY_COLOR }}>
            {rec.maCanHo} ({rec.tenToaNha})
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {rec.chuHo} · {rec.dienTich} m²
          </Text>
        </Space>
      ),
    },
    {
      title: 'Phí dịch vụ',
      dataIndex: 'phiDichVuPhaiThu',
      key: 'phiDichVuPhaiThu',
      align: 'right',
      width: 130,
      render: (v) => formatVND(v),
    },
    {
      title: 'Phí quản lý',
      dataIndex: 'phiQuanLyPhaiThu',
      key: 'phiQuanLyPhaiThu',
      align: 'right',
      width: 130,
      render: (v) => formatVND(v),
    },
    {
      title: 'Tổng phải thu',
      dataIndex: 'tongPhaiThuBatBuoc',
      key: 'tongPhaiThuBatBuoc',
      align: 'right',
      width: 145,
      render: (v) => <Text strong>{formatVND(v)}</Text>,
    },
    {
      title: 'Đã thu (Đã duyệt)',
      dataIndex: 'daThuBatBuoc',
      key: 'daThuBatBuoc',
      align: 'right',
      width: 150,
      render: (v) => <Text style={{ color: '#2e7d32', fontWeight: 600 }}>{formatVND(v)}</Text>,
    },
    {
      title: 'Còn nợ',
      dataIndex: 'conNoBatBuoc',
      key: 'conNoBatBuoc',
      align: 'right',
      width: 145,
      render: (v) => (
        <Text strong style={{ color: v > 0 ? '#cf1322' : '#595959' }}>
          {formatVND(v)}
        </Text>
      ),
    },
    {
      title: 'Tự nguyện',
      dataIndex: 'dongGopTuNguyen',
      key: 'dongGopTuNguyen',
      align: 'right',
      width: 130,
      render: (v) => (v > 0 ? <Text style={{ color: '#0958d9' }}>{formatVND(v)}</Text> : '-'),
    },
    {
      title: 'Trạng thái công nợ',
      dataIndex: 'trangThaiCongNo',
      key: 'trangThaiCongNo',
      width: 165,
      fixed: 'right',
      render: (st) => {
        const cfg = DEBT_STATUS_META[st] || { label: st, color: 'default' };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
  ];

  const buildingColumns = [
    {
      title: 'Tòa nhà',
      dataIndex: 'tenToaNha',
      key: 'tenToaNha',
      render: (val) => (
        <Space>
          <BankOutlined style={{ color: PRIMARY_COLOR }} />
          <Text strong>{val}</Text>
        </Space>
      ),
    },
    {
      title: 'Số lượt căn hộ',
      dataIndex: 'soCanHo',
      key: 'soCanHo',
      align: 'center',
    },
    {
      title: 'Tổng phải thu bắt buộc',
      dataIndex: 'tongPhaiThu',
      key: 'tongPhaiThu',
      align: 'right',
      render: (v) => <Text strong>{formatVND(v)}</Text>,
    },
    {
      title: 'Đã thu thực tế',
      dataIndex: 'tongDaThu',
      key: 'tongDaThu',
      align: 'right',
      render: (v) => <Text style={{ color: '#2e7d32', fontWeight: 600 }}>{formatVND(v)}</Text>,
    },
    {
      title: 'Dư nợ còn lại',
      dataIndex: 'tongConNo',
      key: 'tongConNo',
      align: 'right',
      render: (v) => (
        <Text strong style={{ color: v > 0 ? '#cf1322' : '#595959' }}>
          {formatVND(v)}
        </Text>
      ),
    },
    {
      title: 'Quỹ tự nguyện',
      dataIndex: 'tongTuNguyen',
      key: 'tongTuNguyen',
      align: 'right',
      render: (v) => formatVND(v),
    },
    {
      title: 'Tỷ lệ hoàn thành thu',
      dataIndex: 'tyLeHoanThanh',
      key: 'tyLeHoanThanh',
      width: 210,
      render: (percent) => (
        <Progress
          percent={percent}
          size="small"
          strokeColor={percent >= 80 ? '#2e7d32' : PRIMARY_COLOR}
        />
      ),
    },
  ];

  const tabItems = [
    {
      key: 'detail-table',
      label: (
        <span>
          <BarChartOutlined /> Bảng kê chi tiết thu phí & công nợ theo căn hộ
        </span>
      ),
      children: (
        <Table
          rowKey="id"
          columns={detailColumns}
          dataSource={filteredRecords}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} bản ghi` }}
          scroll={{ x: 1340 }}
          summary={() => (
            <Table.Summary fixed>
              <Table.Summary.Row style={{ backgroundColor: '#fafafa', fontWeight: 700 }}>
                <Table.Summary.Cell index={0} colSpan={4}>
                  TỔNG CỘNG THEO BỘ LỌC ({summary.tongBanGhi} bản ghi)
                </Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="right">
                  {formatVND(summary.tongPhaiThu)}
                </Table.Summary.Cell>
                <Table.Summary.Cell index={5} align="right">
                  <Text style={{ color: '#2e7d32' }}>{formatVND(summary.tongDaThu)}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={6} align="right">
                  <Text style={{ color: '#cf1322' }}>{formatVND(summary.tongConNo)}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={7} align="right">
                  <Text style={{ color: '#0958d9' }}>{formatVND(summary.tongTuNguyen)}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={8} />
              </Table.Summary.Row>
            </Table.Summary>
          )}
        />
      ),
    },
    {
      key: 'building-summary',
      label: (
        <span>
          <PieChartOutlined /> Tổng hợp tỷ lệ thu theo Tòa nhà
        </span>
      ),
      children: (
        <Table
          rowKey="key"
          columns={buildingColumns}
          dataSource={buildingSummary}
          pagination={false}
          scroll={{ x: 960 }}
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
            Báo cáo thu phí & Công nợ tổng hợp (US13)
          </Title>
          <Text type="secondary">
            Theo dõi số liệu phải thu, thực thu đã đối soát, dư nợ theo tòa nhà/kỳ thu và xuất dữ liệu Excel (CSV)
          </Text>
        </div>

        <Tooltip title="Xuất bảng kê hiện tại ra file CSV chuẩn UTF-8 mở bằng Excel">
          <Button
            type="primary"
            icon={<FileExcelOutlined />}
            style={{ backgroundColor: PRIMARY_COLOR }}
            onClick={handleExportCSV}
          >
            Xuất báo cáo Excel (.CSV)
          </Button>
        </Tooltip>
      </div>

      {/* 4 CARD KPI TỔNG HỢP */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}` }}>
            <Statistic
              title="Tổng phải thu bắt buộc"
              value={summary.tongPhaiThu}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: PRIMARY_COLOR, fontSize: 20 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #2e7d32', backgroundColor: ACCENT_BG }}>
            <Statistic
              title={`Đã thu thực tế (${summary.tyLeThu}%)`}
              value={summary.tongDaThu}
              suffix="đ"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#2e7d32', fontSize: 20 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #cf1322' }}>
            <Statistic
              title={`Tổng công nợ còn lại (${summary.soHoConNo} lượt hộ)`}
              value={summary.tongConNo}
              suffix="đ"
              prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: '#cf1322', fontSize: 20 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #0958d9' }}>
            <Statistic
              title="Quỹ đóng góp tự nguyện"
              value={summary.tongTuNguyen}
              suffix="đ"
              prefix={<DownloadOutlined />}
              valueStyle={{ color: '#0958d9', fontSize: 20 }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        {/* BỘ LỌC ĐA ĐIỀU KIỆN */}
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={7}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm mã căn hộ, chủ hộ, mã kỳ..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </Col>
          <Col xs={24} md={6}>
            <Select
              style={{ width: '100%' }}
              value={periodFilter}
              onChange={setPeriodFilter}
              options={[
                { value: 'ALL', label: 'Tất cả kỳ thu' },
                { value: '301', label: 'Kỳ thu tháng 12/2026 (KT-2026-12)' },
                { value: '300', label: 'Kỳ thu tháng 11/2026 (KT-2026-11)' },
              ]}
            />
          </Col>
          <Col xs={24} md={5}>
            <Select
              style={{ width: '100%' }}
              value={buildingFilter}
              onChange={setBuildingFilter}
              options={[
                { value: 'ALL', label: 'Tất cả tòa nhà' },
                { value: 'Tòa A', label: 'Tòa A' },
                { value: 'Tòa B', label: 'Tòa B' },
              ]}
            />
          </Col>
          <Col xs={24} md={6}>
            <Select
              style={{ width: '100%' }}
              suffixIcon={<FilterOutlined />}
              value={debtStatusFilter}
              onChange={setDebtStatusFilter}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái công nợ' },
                { value: 'HOAN_THANH', label: 'Đã hoàn thành' },
                { value: 'CON_NO_TRONG_HAN', label: 'Còn nợ trong hạn' },
                { value: 'QUA_HAN_THANH_TOAN', label: 'Quá hạn thanh toán' },
              ]}
            />
          </Col>
        </Row>

        <Tabs defaultActiveKey="detail-table" items={tabItems} />
      </Card>
    </div>
  );
}
