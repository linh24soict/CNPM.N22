import axiosClient from '../../api/axiosClient';
import feeApi from '../../api/feeApi';
import propertyApi from '../../api/propertyApi';
import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Table,
  Tag,
  Button,
  Select,
  Input,
  Space,
  Typography,
  Statistic,
  Modal,
  Descriptions,
  Divider,
  Empty,
  message,
} from 'antd';
import {
  CheckCircleOutlined,
  PrinterOutlined,
  DownloadOutlined,
  EyeOutlined,
  HomeOutlined,
  SafetyCertificateOutlined,
  FileDoneOutlined,
  DollarOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

// Danh sách căn hộ cư dân được cấp quyền qua QUYEN_CAN_HO (đồng bộ S04-S13)
function toReceipt(item) {
  return {
    id: item.receiptId,
    soBienNhan: item.receiptNumber,
    maCanHo: item.apartmentCode,
    chuHo: item.householdHeadName,
    tenToaNha: item.buildingName,
    soTienThucNhan: item.receivedAmount,
    nguonGiaoDich: item.source,
    maGiaoDichNgoai: item.externalReference,
    nhanLuc: item.receivedAt,
    xacNhanLuc: item.confirmedAt,
    phatHanhLuc: item.issuedAt,
    nguoiXacNhan: item.confirmedBy,
    allocations: (item.allocations || []).map((allocation) => ({
      khoanNopId: allocation.paymentItemId,
      tenKy: allocation.periodName,
      maKy: allocation.periodCode,
      tenKhoanThu: allocation.feeName,
      soTienPhanBo: allocation.amount,
    })),
  };
}

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}
const PAYMENT_SOURCE_LABELS = {
  CHUYEN_KHOAN: 'Chuyển khoản ngân hàng',
  TIEN_MAT: 'Tiền mặt tại quầy BQL',
  VI_DIEN_TU: 'Ví điện tử',
};
export default function PaymentHistoryPage() {
  const [apartments, setApartments] = useState([]);
  const [selectedApartmentId, setSelectedApartmentId] = useState(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState('ALL');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const selectedApartment = apartments.find((a) => String(a.apartmentId) === selectedApartmentId);

  useEffect(() => {
    let active = true;
    Promise.all([propertyApi.getApartments({ page: 1, size: 100 }), feeApi.getMyPayables()])
      .then(([properties, payables]) => {
        if (!active) return;
        const periodsByApartment = new Map(
          (payables.data?.apartments || []).map((item) => [String(item.apartmentId), item.periods])
        );
        const items = (properties.data?.items || []).map((apartment) => ({
          apartmentId: String(apartment.id),
          apartmentCode: apartment.code,
          periods: periodsByApartment.get(String(apartment.id)) || [],
        }));
        setApartments(items);
        setSelectedApartmentId(items[0]?.apartmentId || null);
      })
      .catch((error) => {
        if (active) message.error(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedApartmentId) return;
    let active = true;
    setLoading(true);
    setResult(null);
    axiosClient.get('/v1/receipts', {
      params: {
        apartmentId: selectedApartmentId,
        periodId: selectedPeriodId === 'ALL' ? undefined : selectedPeriodId,
        keyword,
        page,
        size: 8,
      },
    }).then(({ data }) => {
      if (active) setResult(data);
    }).catch((error) => {
      if (active) message.error(error.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [selectedApartmentId, selectedPeriodId, keyword, page]);

  const filteredReceipts = (result?.items || []).map(toReceipt);
  const summary = {
    count: result?.pagination?.totalItems || 0,
    totalAmount: result?.totalReceivedAmount || 0,
  };

  const openReceipt = async (receipt) => {
    try {
      const { data } = await axiosClient.get('/v1/receipts/' + encodeURIComponent(receipt.soBienNhan) + '/details');
      setActiveReceipt(toReceipt({ ...data.receipt, allocations: data.allocations }));
    } catch (error) {
      message.error(error.message);
    }
  };

  const handleDownloadReceiptFile = async (receipt) => {
    try {
      const blob = await axiosClient.get('/v1/receipts/' + encodeURIComponent(receipt.soBienNhan) + '/download', {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'receipt-' + receipt.soBienNhan + '.pdf';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      message.error(error.message || 'Không thể tải tệp PDF biên nhận');
    }
  };

  const handlePrintReceipt = async (receipt) => {
    const preview = window.open('', '_blank');
    if (!preview) {
      message.error('Hãy cho phép cửa sổ bật lên để mở bản in');
      return;
    }
    try {
      preview.opener = null;
      const blob = await axiosClient.get('/v1/receipts/' + encodeURIComponent(receipt.soBienNhan) + '/download', {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(blob);
      preview.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      preview.close();
      message.error(error.message || 'Không thể mở bản in');
    }
  };

  const columns = [
    {
      title: 'Số biên nhận',
      dataIndex: 'soBienNhan',
      key: 'soBienNhan',
      width: 185,
      render: (code) => (
        <Space>
          <SafetyCertificateOutlined style={{ color: '#2e7d32' }} />
          <Text strong code>
            {code}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Nguồn & Mã tham chiếu',
      key: 'paymentRef',
      width: 230,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong>
            {PAYMENT_SOURCE_LABELS[rec.nguonGiaoDich] || rec.nguonGiaoDich || 'Chuyển khoản'}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Mã GD: {rec.maGiaoDichNgoai ? <Text code>{rec.maGiaoDichNgoai}</Text> : '—'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Phân bổ khoản thu',
      key: 'allocationsCount',
      width: 155,
      align: 'center',
      render: (_, rec) => {
        const count = rec.allocations?.length || 0;
        return (
          <Tag color="blue" style={{ margin: 0 }}>
            {count} khoản thu
          </Tag>
        );
      },
    },
    {
      title: 'Số tiền thực nhận',
      dataIndex: 'soTienThucNhan',
      key: 'soTienThucNhan',
      align: 'right',
      width: 165,
      render: (val) => (
        <Text strong style={{ color: '#2e7d32', fontSize: 14 }}>
          {formatVND(val)}
        </Text>
      ),
    },
    {
      title: 'Ngày phát hành',
      dataIndex: 'phatHanhLuc',
      key: 'phatHanhLuc',
      width: 170,
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 140,
      render: () => (
        <Tag icon={<CheckCircleOutlined />} color="success">
          Đã xác nhận
        </Tag>
      ),
    },
    {
      title: 'Chứng từ',
      key: 'action',
      width: 195,
      fixed: 'right',
      render: (_, rec) => (
        <Space size={4}>
          <Button size="small" icon={<EyeOutlined />} onClick={() => openReceipt(rec)}>
            Xem
          </Button>
          <Button
            size="small"
            type="primary"
            icon={<DownloadOutlined />}
            style={{ backgroundColor: PRIMARY_COLOR }}
            onClick={() => handleDownloadReceiptFile(rec)}
          >
            Tải PDF
          </Button>
        </Space>
      ),
    },
  ];

   const allocationColumns = [
    {
      title: 'Kỳ thu',
      key: 'period',
      render: (_, item) => (
        <Space direction="vertical" size={0}>
          <Text strong>{item.tenKy}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {item.maKy}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Tên khoản thu',
      dataIndex: 'tenKhoanThu',
      key: 'tenKhoanThu',
      render: (val) => (
        <Text strong style={{ color: PRIMARY_COLOR }}>
          {val}
        </Text>
      ),
    },
    {
      title: 'Số tiền phân bổ',
      dataIndex: 'soTienPhanBo',
      key: 'soTienPhanBo',
      align: 'right',
      render: (val) => (
        <Text strong style={{ color: '#2e7d32' }}>
          {formatVND(val)}
        </Text>
      ),
    },
  ];

  if (!selectedApartment && !loading) {
    return (
      <Card style={{ marginTop: 16 }}>
        <Empty description="Tài khoản chưa được cấp quyền truy cập căn hộ nào (QUYEN_CAN_HO)." />
      </Card>
    );
  }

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
            Biên nhận điện tử & Lịch sử chứng từ (US12)
          </Title>
          <Text type="secondary">
            Tra cứu các biên nhận thanh toán đã được Kế toán xác nhận (DA_XAC_NHAN) và tải phiếu thu PDF
          </Text>
        </div>

        <Space wrap>

          <Input.Search maxLength={100} placeholder="Tìm biên nhận" allowClear
            onSearch={(value) => { setKeyword(value.trim()); setPage(1); }} />
          <HomeOutlined style={{ color: PRIMARY_COLOR }} />
          <Text strong>Căn hộ:</Text>
          <Select
            style={{ width: 220 }}
            value={selectedApartmentId}
            onChange={(id) => { setSelectedApartmentId(id); setSelectedPeriodId('ALL'); setPage(1); }}
            options={apartments.map((a) => ({
              label: `${a.apartmentCode}`,
              value: String(a.apartmentId),
            }))}
          />
          <Select
            style={{ width: 220 }}
            value={selectedPeriodId}
            onChange={(id) => { setSelectedPeriodId(id); setPage(1); }}
            options={[
              { value: 'ALL', label: 'Tất cả kỳ thu & đợt vận động' },
              ...(selectedApartment?.periods || []).map((period) => ({
                value: String(period.periodId),
                label: period.periodName || period.periodCode,
              })),
            ]}
          />
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}`, backgroundColor: ACCENT_BG }}>
            <Statistic
              title={`Số lượng biên nhận hợp lệ (${selectedApartment?.apartmentCode})`}
              value={summary.count}
              suffix="biên nhận"
              prefix={<FileDoneOutlined />}
              valueStyle={{ color: PRIMARY_COLOR }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12}>
          <Card style={{ borderLeft: '4px solid #2e7d32' }}>
            <Statistic
              title="Tổng số tiền đã cấp biên nhận xác nhận"
              value={summary.totalAmount}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#2e7d32' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title={`Danh sách biên nhận đã xác nhận — Căn hộ ${selectedApartment?.apartmentCode}`}>
<Table
  rowKey="id"
  columns={columns}
  dataSource={filteredReceipts}
  loading={loading}
  pagination={{ current: page, pageSize: 8, total: summary.count, onChange: setPage, showSizeChanger: false }}
  scroll={{ x: 1240 }}
/>
      </Card>

           {/* MODAL CHI TIẾT BIÊN NHẬN & PHÂN BỔ KHOẢN THU (GET /api/v1/receipts/{number}/details) */}
      <Modal
        title={
          <Space>
            <SafetyCertificateOutlined style={{ color: '#2e7d32' }} />
            <span>Biên nhận thanh toán điện tử — {activeReceipt?.soBienNhan}</span>
          </Space>
        }
        open={Boolean(activeReceipt)}
        onCancel={() => setActiveReceipt(null)}
        footer={
          activeReceipt && (
            <Space>
              <Button
                type="primary"
                icon={<DownloadOutlined />}
                style={{ backgroundColor: PRIMARY_COLOR }}
                onClick={() => handleDownloadReceiptFile(activeReceipt)}
              >
                Tải biên nhận PDF
              </Button>
              <Button
                icon={<PrinterOutlined />}
                onClick={() => handlePrintReceipt(activeReceipt)}
              >
                In phiếu thu
              </Button>
              <Button onClick={() => setActiveReceipt(null)}>Đóng</Button>
            </Space>
          )
        }
        width={680}
      >
        {activeReceipt && (
          <>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Số biên nhận">
                <Text strong code>
                  {activeReceipt.soBienNhan}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Căn hộ & Chủ hộ">
                {activeReceipt.maCanHo} ({activeReceipt.tenToaNha}) — {activeReceipt.chuHo || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Nguồn giao dịch">
                {PAYMENT_SOURCE_LABELS[activeReceipt.nguonGiaoDich] ||
                  activeReceipt.nguonGiaoDich ||
                  'Chuyển khoản'}
              </Descriptions.Item>
              <Descriptions.Item label="Mã tham chiếu giao dịch">
                {activeReceipt.maGiaoDichNgoai ? (
                  <Text code>{activeReceipt.maGiaoDichNgoai}</Text>
                ) : (
                  '—'
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian nhận tiền">
                {activeReceipt.nhanLuc}
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian xác nhận">
                {activeReceipt.xacNhanLuc}
              </Descriptions.Item>
              {activeReceipt.nguoiXacNhan && (
                <Descriptions.Item label="Kế toán xác nhận">
                  {activeReceipt.nguoiXacNhan}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="Tổng tiền thực nhận">
                <Text strong style={{ color: '#2e7d32', fontSize: 16 }}>
                  {formatVND(activeReceipt.soTienThucNhan)}
                </Text>
              </Descriptions.Item>
            </Descriptions>

            <Divider orientation="left" style={{ margin: '16px 0 10px', fontSize: 14, color: PRIMARY_COLOR }}>
              Chi tiết phân bổ khoản thu ({activeReceipt.allocations?.length || 0} khoản)
            </Divider>

            <Table
              rowKey="khoanNopId"
              size="small"
              columns={allocationColumns}
              dataSource={activeReceipt.allocations || []}
              pagination={false}
              bordered
              summary={(pageData) => {
                const totalAllocated = pageData.reduce(
                  (sum, item) => sum + Number(item.soTienPhanBo || 0),
                  0
                );
                return (
                  <Table.Summary.Row style={{ backgroundColor: '#fafafa' }}>
                    <Table.Summary.Cell index={0} colSpan={2}>
                      <Text strong>Tổng cộng đã phân bổ</Text>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={2} align="right">
                      <Text strong style={{ color: PRIMARY_COLOR }}>
                        {formatVND(totalAllocated)}
                      </Text>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                );
              }}
            />

            <Text type="secondary" style={{ display: 'block', marginTop: 12, fontSize: 12 }}>
              * Biên nhận điện tử được phát hành tự động sau khi Kế toán đối soát và xác nhận giao dịch trên hệ thống BlueMoon.
            </Text>
          </>
        )}
      </Modal>
    </div>
  );
}
