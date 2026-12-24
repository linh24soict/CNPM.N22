
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
  SearchOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  PieChartOutlined,
  BankOutlined,
  FileExcelOutlined,
  FilterOutlined,
} from '@ant-design/icons';
import { api } from '../../api.js';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const DEBT_STATUS_META = {
  DA_THANH_TOAN: { label: 'Đã hoàn thành', color: 'success' },
  CON_NO_TRONG_HAN: { label: 'Còn nợ trong hạn', color: 'warning' },
  QUA_HAN: { label: 'Quá hạn thanh toán', color: 'error' },
};

function formatVND(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} đ`;
}

function buildQuery(filters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== '' &&
      value !== 'ALL'
    ) {
      params.set(key, String(value));
    }
  });

  const query = params.toString();
  return query ? `?${query}` : '';
}

async function fetchCollectionReport(filters = {}) {
  return api(
    'GET',
    `/accounting/collection-reports${buildQuery({
      periodId: filters.periodId,
      buildingId: filters.buildingId,
    })}`
  );
}

async function fetchCollectionReportItems(filters = {}) {
  return api(
    'GET',
    `/accounting/collection-reports/items${buildQuery({
      periodId: filters.periodId,
      buildingId: filters.buildingId,
      feeTypeId: filters.feeTypeId,
      apartmentId: filters.apartmentId,
      keyword: filters.keyword?.trim(),
      status: filters.status,
    })}`
  );
}

// Convert backend DTO into the field names used by the existing UI.
function mapReportItem(item) {
  return {
    id: item.payableId,
    kyThuId: item.periodId,
    maKy: item.periodCode,
    tenKy: item.periodName,
    toaNhaId: item.buildingId,
    tenToaNha: item.buildingName,
    canHoId: item.apartmentId,
    maCanHo: item.apartmentCode,
    loaiThuId: item.feeTypeId,
    tenLoaiThu: item.feeTypeName,
    soTienPhaiThu: Number(item.receivableAmount || 0),
    soTienDaThu: Number(item.collectedAmount || 0),
    soTienConNo: Number(item.outstandingAmount || 0),
    hanNop: item.dueDate,
    trangThaiCongNo: item.status,
  };
}

function uniqueOptions(items, valueKey, labelKey) {
  const map = new Map();

  items.forEach((item) => {
    const value = item[valueKey];

    if (value !== undefined && value !== null) {
      map.set(String(value), {
        value: String(value),
        label: String(item[labelKey] ?? value),
      });
    }
  });

  return Array.from(map.values());
}

export default function FeeReportsPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;

    try {
      const saved = localStorage.getItem('bm_user');
      return saved
        ? JSON.parse(saved)
        : { role: 'MANAGER', fullName: 'Ban Quản Lý' };
    } catch {
      return { role: 'MANAGER', fullName: 'Ban Quản Lý' };
    }
  }, [currentUser]);

  // Filters
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [buildingFilter, setBuildingFilter] = useState('ALL');
  const [feeTypeFilter, setFeeTypeFilter] = useState('ALL');
  const [apartmentFilter, setApartmentFilter] = useState('ALL');
  const [debtStatusFilter, setDebtStatusFilter] = useState('ALL');
  const [keyword, setKeyword] = useState('');

  // Data
  const [records, setRecords] = useState([]);
  const [report, setReport] = useState(null);

  const [filterOptions, setFilterOptions] = useState({
    periods: [],
    buildings: [],
    feeTypes: [],
    apartments: [],
  });

  // Loading and errors
  const [loading, setLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [error, setError] = useState('');

  // Load filter options from real backend data.
  useEffect(() => {
    let cancelled = false;

    async function loadFilterOptions() {
      setOptionsLoading(true);

      try {
        const [summaryData, itemData] = await Promise.all([
          fetchCollectionReport(),
          fetchCollectionReportItems(),
        ]);

        if (cancelled) return;

        const breakdown = summaryData?.breakdown || [];
        const items = itemData || [];

        setFilterOptions({
          periods: uniqueOptions(
            breakdown,
            'periodId',
            'periodName'
          ),
          buildings: uniqueOptions(
            breakdown,
            'buildingId',
            'buildingName'
          ),
          feeTypes: uniqueOptions(
            items,
            'feeTypeId',
            'feeTypeName'
          ),
          apartments: uniqueOptions(
            items,
            'apartmentId',
            'apartmentCode'
          ),
        });
      } catch (err) {
        if (!cancelled) {
          message.error(
            err.message || 'Không thể tải dữ liệu bộ lọc'
          );
        }
      } finally {
        if (!cancelled) setOptionsLoading(false);
      }
    }

    loadFilterOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch report whenever filters change.
  useEffect(() => {
    let cancelled = false;

    async function loadReport() {
      setLoading(true);
      setError('');

      const filters = {
        periodId: periodFilter,
        buildingId: buildingFilter,
        feeTypeId: feeTypeFilter,
        apartmentId: apartmentFilter,
        keyword,
        status: debtStatusFilter,
      };

      try {
        const [summaryData, itemData] = await Promise.all([
          fetchCollectionReport(filters),
          fetchCollectionReportItems(filters),
        ]);

        if (cancelled) return;

        setReport(summaryData);
        setRecords((itemData || []).map(mapReportItem));
      } catch (err) {
        if (cancelled) return;

        setRecords([]);
        setReport(null);
        setError(err.message || 'Không thể tải báo cáo thu phí');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadReport();

    return () => {
      cancelled = true;
    };
  }, [
    periodFilter,
    buildingFilter,
    feeTypeFilter,
    apartmentFilter,
    debtStatusFilter,
    keyword,
  ]);

  const filteredRecords = records;

  // Calculate KPIs.
  // The summary endpoint only supports periodId and buildingId.
  // For more specific filters, calculate totals from filtered detail records.
  const summary = useMemo(() => {
    const hasDetailFilters =
      feeTypeFilter !== 'ALL' ||
      apartmentFilter !== 'ALL' ||
      debtStatusFilter !== 'ALL' ||
      Boolean(keyword.trim());

    const tongPhaiThu = hasDetailFilters
      ? filteredRecords.reduce(
          (sum, item) => sum + item.soTienPhaiThu,
          0
        )
      : Number(report?.receivableAmount || 0);

    const tongDaThu = hasDetailFilters
      ? filteredRecords.reduce(
          (sum, item) => sum + item.soTienDaThu,
          0
        )
      : Number(report?.collectedAmount || 0);

    const tongConNo = hasDetailFilters
      ? filteredRecords.reduce(
          (sum, item) => sum + item.soTienConNo,
          0
        )
      : Number(report?.outstandingAmount || 0);

    const soKhoanConNo = filteredRecords.filter(
      (item) => item.soTienConNo > 0
    ).length;

    const soHoConNo = new Set(
      filteredRecords
        .filter((item) => item.soTienConNo > 0)
        .map((item) => item.canHoId)
    ).size;

    const tyLeThu =
      tongPhaiThu > 0
        ? Math.round((tongDaThu / tongPhaiThu) * 1000) / 10
        : 0;

    return {
      tongPhaiThu,
      tongDaThu,
      tongConNo,
      tyLeThu,
      soKhoanConNo,
      soHoConNo,
      tongBanGhi: filteredRecords.length,
    };
  }, [
    filteredRecords,
    report,
    feeTypeFilter,
    apartmentFilter,
    debtStatusFilter,
    keyword,
  ]);

  // Building summary.
  const buildingSummary = useMemo(() => {
    const map = {};

    filteredRecords.forEach((item) => {
      if (!map[item.toaNhaId]) {
        map[item.toaNhaId] = {
          key: item.toaNhaId,
          tenToaNha: item.tenToaNha,
          apartmentSet: new Set(),
          tongPhaiThu: 0,
          tongDaThu: 0,
          tongConNo: 0,
        };
      }

      const building = map[item.toaNhaId];

      building.apartmentSet.add(item.canHoId);
      building.tongPhaiThu += item.soTienPhaiThu;
      building.tongDaThu += item.soTienDaThu;
      building.tongConNo += item.soTienConNo;
    });

    return Object.values(map).map((item) => ({
      key: item.key,
      tenToaNha: item.tenToaNha,
      soCanHo: item.apartmentSet.size,
      tongPhaiThu: item.tongPhaiThu,
      tongDaThu: item.tongDaThu,
      tongConNo: item.tongConNo,
      tyLeHoanThanh:
        item.tongPhaiThu > 0
          ? Math.round(
              (item.tongDaThu / item.tongPhaiThu) * 1000
            ) / 10
          : 0,
    }));
  }, [filteredRecords]);

  // CSV export.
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

    const escapeCSV = (value) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const rows = filteredRecords.map((item) => [
      escapeCSV(item.maKy),
      escapeCSV(item.tenKy),
      escapeCSV(item.tenToaNha),
      escapeCSV(item.maCanHo),
      escapeCSV('—'),
      escapeCSV(item.tenLoaiThu),
      escapeCSV('—'),
      item.soTienPhaiThu,
      item.soTienDaThu,
      item.soTienConNo,
      escapeCSV(item.hanNop),
      escapeCSV(
        DEBT_STATUS_META[item.trangThaiCongNo]?.label ||
          item.trangThaiCongNo
      ),
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCSV).join(','), ...rows.map((row) => row.join(','))]
        .join('\n');

    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.setAttribute(
      'download',
      `BaoCao_ThuPhi_CongNo_BlueMoon_${periodFilter}.csv`
    );

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    message.success(
      `Đã xuất tệp báo cáo CSV (${filteredRecords.length} dòng dữ liệu)!`
    );
  };

  // Detail table columns.
  const detailColumns = [
    {
      title: 'Kỳ thu',
      key: 'period',
      width: 150,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.maKy}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Hạn: {record.hanNop || '—'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Căn hộ & Chủ hộ',
      key: 'apt',
      width: 185,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong style={{ color: PRIMARY_COLOR }}>
            {record.maCanHo} ({record.tenToaNha})
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            —
          </Text>
        </Space>
      ),
    },
    {
      title: 'Loại khoản thu',
      key: 'feeType',
      width: 225,
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Text strong>{record.tenLoaiThu}</Text>
          <Tag color="default" style={{ width: 'fit-content' }}>
            Chưa phân loại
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
      render: (value) => <Text strong>{formatVND(value)}</Text>,
    },
    {
      title: 'Đã thu (Đã duyệt)',
      dataIndex: 'soTienDaThu',
      key: 'soTienDaThu',
      align: 'right',
      width: 150,
      render: (value) => (
        <Text style={{ color: '#2e7d32', fontWeight: 600 }}>
          {formatVND(value)}
        </Text>
      ),
    },
    {
      title: 'Còn nợ',
      dataIndex: 'soTienConNo',
      key: 'soTienConNo',
      align: 'right',
      width: 145,
      render: (value) => (
        <Text
          strong
          style={{
            color: value > 0 ? '#cf1322' : '#595959',
          }}
        >
          {formatVND(value)}
        </Text>
      ),
    },
    {
      title: 'Trạng thái công nợ',
      dataIndex: 'trangThaiCongNo',
      key: 'trangThaiCongNo',
      width: 165,
      fixed: 'right',
      render: (status) => {
        const config = DEBT_STATUS_META[status] || {
          label: status || 'Không xác định',
          color: 'default',
        };

        return <Tag color={config.color}>{config.label}</Tag>;
      },
    },
  ];

  // Building table columns.
  const buildingColumns = [
    {
      title: 'Tòa nhà',
      dataIndex: 'tenToaNha',
      key: 'tenToaNha',
      render: (value) => (
        <Space>
          <BankOutlined style={{ color: PRIMARY_COLOR }} />
          <Text strong>{value}</Text>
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
      render: (value) => <Text strong>{formatVND(value)}</Text>,
    },
    {
      title: 'Đã thu thực tế',
      dataIndex: 'tongDaThu',
      key: 'tongDaThu',
      align: 'right',
      render: (value) => (
        <Text style={{ color: '#2e7d32', fontWeight: 600 }}>
          {formatVND(value)}
        </Text>
      ),
    },
    {
      title: 'Dư nợ còn lại',
      dataIndex: 'tongConNo',
      key: 'tongConNo',
      align: 'right',
      render: (value) => (
        <Text
          strong
          style={{
            color: value > 0 ? '#cf1322' : '#595959',
          }}
        >
          {formatVND(value)}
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
          loading={loading}
          locale={{ emptyText: 'Không có dữ liệu báo cáo' }}
          pagination={{
            pageSize: 8,
            showTotal: (total) => `Tổng ${total} bản ghi`,
          }}
          scroll={{ x: 1340 }}
          summary={() => (
            <Table.Summary fixed>
              <Table.Summary.Row
                style={{
                  backgroundColor: '#fafafa',
                  fontWeight: 700,
                }}
              >
                <Table.Summary.Cell index={0} colSpan={3}>
                  TỔNG CỘNG THEO BỘ LỌC ({summary.tongBanGhi} khoản thu)
                </Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right">
                  {formatVND(summary.tongPhaiThu)}
                </Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="right">
                  <Text style={{ color: '#2e7d32' }}>
                    {formatVND(summary.tongDaThu)}
                  </Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={5} align="right">
                  <Text style={{ color: '#cf1322' }}>
                    {formatVND(summary.tongConNo)}
                  </Text>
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
          loading={loading}
          pagination={false}
          locale={{ emptyText: 'Không có dữ liệu tổng hợp' }}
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
            Theo dõi số liệu phải thu, thực thu đã đối soát, dư nợ theo tòa
            nhà/kỳ thu và xuất dữ liệu Excel (CSV)
          </Text>
        </div>

        <Tooltip title="Xuất bảng kê hiện tại ra file CSV chuẩn UTF-8 mở bằng Excel">
          <Button
            type="primary"
            icon={<FileExcelOutlined />}
            style={{ backgroundColor: PRIMARY_COLOR }}
            onClick={handleExportCSV}
            disabled={loading || filteredRecords.length === 0}
          >
            Xuất báo cáo Excel (.CSV)
          </Button>
        </Tooltip>
      </div>

      {/* KPI cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}` }}>
            <Statistic
              title="Tổng phải thu"
              value={summary.tongPhaiThu}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: PRIMARY_COLOR, fontSize: 20 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card
            style={{
              borderLeft: '4px solid #2e7d32',
              backgroundColor: ACCENT_BG,
            }}
          >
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
              title={`Tổng công nợ còn lại (${summary.soHoConNo} căn hộ)`}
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
        {error && (
          <Alert
            type="error"
            showIcon
            message="Không thể tải báo cáo"
            description={error}
            style={{ marginBottom: 16 }}
          />
        )}

        {/* Filters */}
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={4}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm mã căn hộ..."
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </Col>

          <Col xs={24} md={4}>
            <Select
              style={{ width: '100%' }}
              value={periodFilter}
              loading={optionsLoading}
              onChange={setPeriodFilter}
              options={[
                { value: 'ALL', label: 'Tất cả kỳ thu' },
                ...filterOptions.periods,
              ]}
            />
          </Col>

          <Col xs={24} md={4}>
            <Select
              style={{ width: '100%' }}
              value={buildingFilter}
              loading={optionsLoading}
              onChange={setBuildingFilter}
              options={[
                { value: 'ALL', label: 'Tất cả tòa nhà' },
                ...filterOptions.buildings,
              ]}
            />
          </Col>

          <Col xs={24} md={4}>
            <Select
              style={{ width: '100%' }}
              value={feeTypeFilter}
              loading={optionsLoading}
              onChange={setFeeTypeFilter}
              options={[
                { value: 'ALL', label: 'Tất cả loại phí' },
                ...filterOptions.feeTypes,
              ]}
            />
          </Col>

          <Col xs={24} md={4}>
            <Select
              style={{ width: '100%' }}
              value={apartmentFilter}
              loading={optionsLoading}
              onChange={setApartmentFilter}
              options={[
                { value: 'ALL', label: 'Tất cả căn hộ' },
                ...filterOptions.apartments,
              ]}
            />
          </Col>

          <Col xs={24} md={4}>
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
