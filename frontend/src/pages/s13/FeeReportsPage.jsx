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
  DA_THANH_TOAN: { label: 'Đã hoàn thành', color: 'success' },
  CON_NO_TRONG_HAN: { label: 'Còn nợ trong hạn', color: 'warning' },
  QUA_HAN: { label: 'Quá hạn thanh toán', color: 'error' },
};

// Dữ liệu chi tiết theo từng khoản phải nộp (KHOAN_PHAI_NOP) khớp WBS US13
const REPORT_RECORDS = [
  {
    id: '8001',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    toaNhaId: '1',
    tenToaNha: 'Tòa A',
    canHoId: '1001',
    maCanHo: 'A-101',
    chuHo: 'Nguyễn Văn An',
    loaiThuId: '10',
    tenLoaiThu: 'Phí dịch vụ chung cư',
    nhomKhoanThu: 'BAT_BUOC',
    soTienPhaiThu: 898000,
    soTienDaThu: 299000,
    soTienConNo: 599000,
    hanNop: '2026-12-31',
    trangThaiCongNo: 'CON_NO_TRONG_HAN',
  },
  {
    id: '8002',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    toaNhaId: '1',
    tenToaNha: 'Tòa A',
    canHoId: '1001',
    maCanHo: 'A-101',
    chuHo: 'Nguyễn Văn An',
    loaiThuId: '11',
    tenLoaiThu: 'Phí quản lý chung cư',
    nhomKhoanThu: 'BAT_BUOC',
    soTienPhaiThu: 599000,
    soTienDaThu: 0,
    soTienConNo: 599000,
    hanNop: '2026-12-31',
    trangThaiCongNo: 'CON_NO_TRONG_HAN',
  },
  {
    id: '8003',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    toaNhaId: '1',
    tenToaNha: 'Tòa A',
    canHoId: '1002',
    maCanHo: 'A-102',
    chuHo: 'Trần Thị Tuyết',
    loaiThuId: '10',
    tenLoaiThu: 'Phí dịch vụ chung cư',
    nhomKhoanThu: 'BAT_BUOC',
    soTienPhaiThu: 756000,
    soTienDaThu: 756000,
    soTienConNo: 0,
    hanNop: '2026-12-31',
    trangThaiCongNo: 'DA_THANH_TOAN',
  },
  {
    id: '8004',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    toaNhaId: '2',
    tenToaNha: 'Tòa B',
    canHoId: '1003',
    maCanHo: 'B-205',
    chuHo: 'Lê Hoàng Nam',
    loaiThuId: '11',
    tenLoaiThu: 'Phí quản lý chung cư',
    nhomKhoanThu: 'BAT_BUOC',
    soTienPhaiThu: 770000,
    soTienDaThu: 0,
    soTienConNo: 770000,
    hanNop: '2026-12-31',
    trangThaiCongNo: 'QUA_HAN',
  },
  {
    id: '8005',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    toaNhaId: '2',
    tenToaNha: 'Tòa B',
    canHoId: '1003',
    maCanHo: 'B-205',
    chuHo: 'Lê Hoàng Nam',
    loaiThuId: '20',
    tenLoaiThu: 'Quỹ vì người nghèo & Biển đảo',
    nhomKhoanThu: 'TU_NGUYEN',
    soTienPhaiThu: 500000,
    soTienDaThu: 500000,
    soTienConNo: 0,
    hanNop: '2026-12-31',
    trangThaiCongNo: 'DA_THANH_TOAN',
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
  const [feeTypeFilter, setFeeTypeFilter] = useState('ALL');
  const [debtStatusFilter, setDebtStatusFilter] = useState('ALL');
  const [keyword, setKeyword] = useState('');

  const filteredRecords = useMemo(() => {
    return REPORT_RECORDS.filter((rec) => {
      const matchPeriod = periodFilter === 'ALL' || rec.kyThuId === periodFilter;
      const matchBuilding = buildingFilter === 'ALL' || rec.toaNhaId === buildingFilter;
      const matchFeeType = feeTypeFilter === 'ALL' || rec.loaiThuId === feeTypeFilter;
      const matchStatus = debtStatusFilter === 'ALL' || rec.trangThaiCongNo === debtStatusFilter;
      const q = keyword.trim().toLowerCase();
      const matchKw =
        !q ||
        rec.maCanHo.toLowerCase().includes(q) ||
        rec.chuHo.toLowerCase().includes(q) ||
        rec.tenLoaiThu.toLowerCase().includes(q);
      return matchPeriod && matchBuilding && matchFeeType && matchStatus && matchKw;
    });
  }, [periodFilter, buildingFilter, feeTypeFilter, debtStatusFilter, keyword]);

  // Tổng hợp KPI báo cáo khớp công thức API S13
  const summary = useMemo(() => {
    let tongPhaiThu = 0;
    let tongDaThu = 0;
    let tongConNo = 0;
    let soKhoanConNo = 0;

    filteredRecords.forEach((r) => {
      tongPhaiThu += r.soTienPhaiThu;
      tongDaThu += r.soTienDaThu;
      tongConNo += r.soTienConNo;
      if (r.soTienConNo > 0) soKhoanConNo += 1;
    });

    const tyLeThu = tongPhaiThu > 0 ? Math.round((tongDaThu / tongPhaiThu) * 1000) / 10 : 0;

    return {
      tongPhaiThu,
      tongDaThu,
      tongConNo,
      tyLeThu,
      soKhoanConNo,
      tongBanGhi: filteredRecords.length,
    };
  }, [filteredRecords]);

  // Tổng hợp theo từng tòa nhà (Tab 2)
  const buildingSummary = useMemo(() => {
    const map = {};
    filteredRecords.forEach((r) => {
      if (!map[r.toaNhaId]) {
        map[r.toaNhaId] = {
          key: r.toaNhaId,
          tenToaNha: r.tenToaNha,
          apartmentSet: new Set(),
          tongPhaiThu: 0,
          tongDaThu: 0,
          tongConNo: 0,
        };
      }
      map[r.toaNhaId].apartmentSet.add(r.canHoId);
      map[r.toaNhaId].tongPhaiThu += r.soTienPhaiThu;
      map[r.toaNhaId].tongDaThu += r.soTienDaThu;
      map[r.toaNhaId].tongConNo += r.soTienConNo;
    });
    return Object.values(map).map((item) => ({
      key: item.key,
      tenToaNha: item.tenToaNha,
      soCanHo: item.apartmentSet.size,
      tongPhaiThu: item.tongPhaiThu,
      tongDaThu: item.tongDaThu,
      tongConNo: item.tongConNo,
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
      'Loại khoản thu',
      'Nhóm phí',
      'Số tiền phải thu (VNĐ)',
      'Đã thu (VNĐ)',
      'Còn nợ (VNĐ)',
      'Hạn nộp',
      'Trạng thái công nợ',
    ];

    const rows = filteredRecords.map((r) => [
      r.maKy,
      `"${r.tenKy}"`,
      `"${r.tenToaNha}"`,
      r.maCanHo,
      `"${r.chuHo}"`,
      `"${r.tenLoaiThu}"`,
      r.nhomKhoanThu === 'TU_NGUYEN' ? 'Tự nguyện' : 'Bắt buộc',
      r.soTienPhaiThu,
      r.soTienDaThu,
      r.soTienConNo,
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
      width: 150,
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
            {rec.chuHo}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Loại khoản thu',
      key: 'feeType',
      width: 225,
      render: (_, rec) => (
        <Space direction="vertical" size={2}>
          <Text strong>{rec.tenLoaiThu}</Text>
          <Tag color={rec.nhomKhoanThu === 'TU_NGUYEN' ? 'blue' : 'default'} style={{ width: 'fit-content' }}>
            {rec.nhomKhoanThu === 'TU_NGUYEN' ? 'Tự nguyện' : 'Bắt buộc'}
          </Tag>
        </Space>
      ),
    },
    {
      title: 'Phải thu',
      dataIndex: 'soTienPhaiThu',
      key: 'soTienPhaiThu',
      align: 'right',
      width: 145,
      render: (v) => <Text strong>{formatVND(v)}</Text>,
    },
    {
      title: 'Đã thu (Đã duyệt)',
      dataIndex: 'soTienDaThu',
      key: 'soTienDaThu',
      align: 'right',
      width: 150,
      render: (v) => <Text style={{ color: '#2e7d32', fontWeight: 600 }}>{formatVND(v)}</Text>,
    },
    {
      title: 'Còn nợ',
      dataIndex: 'soTienConNo',
      key: 'soTienConNo',
      align: 'right',
      width: 145,
      render: (v) => (
        <Text strong style={{ color: v > 0 ? '#cf1322' : '#595959' }}>
          {formatVND(v)}
        </Text>
      ),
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
      title: 'Số căn hộ phát sinh phí',
      dataIndex: 'soCanHo',
      key: 'soCanHo',
      align: 'center',
    },
    {
      title: 'Tổng phải thu',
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
      title: 'Tỷ lệ hoàn thành thu',
      dataIndex: 'tyLeHoanThanh',
      key: 'tyLeHoanThanh',
      width: 220,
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
                <Table.Summary.Cell index={0} colSpan={3}>
                  TỔNG CỘNG THEO BỘ LỌC ({summary.tongBanGhi} khoản thu)
                </Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right">
                  {formatVND(summary.tongPhaiThu)}
                </Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="right">
                  <Text style={{ color: '#2e7d32' }}>{formatVND(summary.tongDaThu)}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={5} align="right">
                  <Text style={{ color: '#cf1322' }}>{formatVND(summary.tongConNo)}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={6} />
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
              title="Khoản thu còn nợ / Tổng khoản"
              value={`${summary.soKhoanConNo} / ${summary.tongBanGhi}`}
              suffix="khoản"
              prefix={<BarChartOutlined />}
              valueStyle={{ color: '#0958d9', fontSize: 20 }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        {/* BỘ LỌC 5 TIÊU CHÍ THEO WBS: CĂN HỘ, KỲ, TÒA NHÀ, LOẠI PHÍ, TRẠNG THÁI */}
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={6}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm mã căn hộ, chủ hộ..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </Col>
          <Col xs={24} md={5}>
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
          <Col xs={24} md={4}>
            <Select
              style={{ width: '100%' }}
              value={buildingFilter}
              onChange={setBuildingFilter}
              options={[
                { value: 'ALL', label: 'Tất cả tòa nhà' },
                { value: '1', label: 'Tòa A' },
                { value: '2', label: 'Tòa B' },
              ]}
            />
          </Col>
          <Col xs={24} md={4}>
            <Select
              style={{ width: '100%' }}
              value={feeTypeFilter}
              onChange={setFeeTypeFilter}
              options={[
                { value: 'ALL', label: 'Tất cả loại phí' },
                { value: '10', label: 'Phí dịch vụ chung cư' },
                { value: '11', label: 'Phí quản lý chung cư' },
                { value: '20', label: 'Quỹ tự nguyện' },
              ]}
            />
          </Col>
          <Col xs={24} md={5}>
            <Select
              style={{ width: '100%' }}
              suffixIcon={<FilterOutlined />}
              value={debtStatusFilter}
              onChange={setDebtStatusFilter}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái' },
                { value: 'DA_THANH_TOAN', label: 'Đã hoàn thành' },
                { value: 'CON_NO_TRONG_HAN', label: 'Còn nợ trong hạn' },
                { value: 'QUA_HAN', label: 'Quá hạn thanh toán' },
              ]}
            />
          </Col>
        </Row>
        <Tabs defaultActiveKey="detail-table" items={tabItems} />
      </Card>
    </div>
  );
}
