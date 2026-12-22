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
const RESIDENT_APARTMENTS = [
  {
    id: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    dienTich: 85.5,
  },
  {
    id: '1003',
    maCanHo: 'B-205',
    tenToaNha: 'Tòa B',
    chuHo: 'Lê Hoàng Nam',
    dienTich: 110.0,
  },
];

// US12: Danh sách biên nhận / chứng từ đã được Kế toán xác nhận (DA_XAC_NHAN)
const CONFIRMED_RECEIPTS = [
  {
    id: '6001',
    soBienNhan: 'BN-20261125-001',
    maGiaoDich: 'GD-20261125-001',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    canCuTinh: '85.5 m² × 10.500 đ/m² (Làm tròn 1.000đ)',
    soTienThucNhan: 898000,
    phuongThuc: 'Chuyển khoản ngân hàng (Vietcombank)',
    maThamChieuNganHang: 'FT2632911450',
    ngayThanhToan: '2026-11-25 14:20:00',
    ngayXacNhan: '2026-11-25 16:05:00',
    keToanXacNhan: 'Trần Thị Kế Toán',
    ghiChu: 'Đã đối soát khớp sao kê ngân hàng VCB ngày 25/11/2026.',
  },
  {
    id: '6002',
    soBienNhan: 'BN-20261126-004',
    maGiaoDich: 'GD-20261126-004',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    tenKhoanThu: 'Phí quản lý chung cư',
    canCuTinh: '85.5 m² × 7.000 đ/m² (Làm tròn 1.000đ)',
    soTienThucNhan: 599000,
    phuongThuc: 'Chuyển khoản ngân hàng (Vietcombank)',
    maThamChieuNganHang: 'FT2633018892',
    ngayThanhToan: '2026-11-26 09:10:00',
    ngayXacNhan: '2026-11-26 11:30:00',
    keToanXacNhan: 'Trần Thị Kế Toán',
    ghiChu: 'Hoàn tất phí quản lý kỳ tháng 11/2026.',
  },
  {
    id: '6003',
    soBienNhan: 'BN-20261212-009',
    maGiaoDich: 'GD-20261212-009',
    canHoId: '1001',
    maCanHo: 'A-101',
    tenToaNha: 'Tòa A',
    chuHo: 'Nguyễn Văn An',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    tenKhoanThu: 'Phí quản lý chung cư (Đợt 1)',
    canCuTinh: 'Thanh toán đợt 1 / 599.000 đ',
    soTienThucNhan: 299000,
    phuongThuc: 'Chuyển khoản ngân hàng (MBBank)',
    maThamChieuNganHang: 'FT2634609912',
    ngayThanhToan: '2026-12-12 09:45:00',
    ngayXacNhan: '2026-12-12 14:15:00',
    keToanXacNhan: 'Trần Thị Kế Toán',
    ghiChu: 'Xác nhận thu đợt 1 phí quản lý tháng 12/2026.',
  },
  {
    id: '6004',
    soBienNhan: 'BN-20261128-012',
    maGiaoDich: 'GD-20261128-012',
    canHoId: '1003',
    maCanHo: 'B-205',
    tenToaNha: 'Tòa B',
    chuHo: 'Lê Hoàng Nam',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    tenKhoanThu: 'Phí dịch vụ & Quản lý chung cư (Đợt 1)',
    canCuTinh: '110.0 m² (Đợt 1 kỳ T11/2026)',
    soTienThucNhan: 1500000,
    phuongThuc: 'Chuyển khoản ngân hàng (Techcombank)',
    maThamChieuNganHang: 'FT2633277410',
    ngayThanhToan: '2026-11-28 16:40:00',
    ngayXacNhan: '2026-11-29 08:30:00',
    keToanXacNhan: 'Trần Thị Kế Toán',
    ghiChu: 'Xác nhận đợt 1 kỳ tháng 11/2026 căn hộ B-205.',
  },
  {
    id: '6005',
    soBienNhan: 'BN-20261210-016',
    maGiaoDich: 'GD-20261210-016',
    canHoId: '1003',
    maCanHo: 'B-205',
    tenToaNha: 'Tòa B',
    chuHo: 'Lê Hoàng Nam',
    kyThuId: '302',
    maKy: 'DOT-2026-Q4',
    tenKy: 'Đợt vận động Quỹ Vì người nghèo & Biển đảo 2026',
    tenKhoanThu: 'Quỹ vì người nghèo & Biển đảo (Tự nguyện)',
    canCuTinh: 'Đóng góp tự nguyện theo đợt vận động',
    soTienThucNhan: 500000,
    phuongThuc: 'Nộp tiền mặt tại quầy BQL',
    maThamChieuNganHang: 'PT-TM-20261210',
    ngayThanhToan: '2026-12-10 10:15:00',
    ngayXacNhan: '2026-12-10 10:20:00',
    keToanXacNhan: 'Trần Thị Kế Toán',
    ghiChu: 'Hộ gia đình ủng hộ quỹ tự nguyện.',
  },
];

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

export default function PaymentHistoryPage() {
  const [selectedApartmentId, setSelectedApartmentId] = useState(
    RESIDENT_APARTMENTS[0]?.id || '1001'
  );
  const [selectedPeriodId, setSelectedPeriodId] = useState('ALL');
  const [activeReceipt, setActiveReceipt] = useState(null);

  const selectedApartment = useMemo(
    () =>
      RESIDENT_APARTMENTS.find((a) => a.id === selectedApartmentId) ||
      RESIDENT_APARTMENTS[0] ||
      null,
    [selectedApartmentId]
  );

  const filteredReceipts = useMemo(() => {
    return CONFIRMED_RECEIPTS.filter((r) => {
      const matchApt = r.canHoId === selectedApartmentId;
      const matchPeriod = selectedPeriodId === 'ALL' || r.kyThuId === selectedPeriodId;
      return matchApt && matchPeriod;
    });
  }, [selectedApartmentId, selectedPeriodId]);

  const summary = useMemo(() => {
    const totalAmount = filteredReceipts.reduce((sum, r) => sum + r.soTienThucNhan, 0);
    return {
      count: filteredReceipts.length,
      totalAmount,
    };
  }, [filteredReceipts]);

  // Mở cửa sổ in mẫu phiếu thu / biên nhận điện tử chuẩn A5/A4
  const handlePrintReceipt = (receipt) => {
    const printWin = window.open('', '_blank', 'width=820,height=680');
    if (!printWin) {
      message.warning('Trình duyệt đang chặn cửa sổ bật lên (Popup). Vui lòng cho phép mở cửa sổ in.');
      return;
    }

    const htmlContent = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Biên nhận thanh toán - ${receipt.soBienNhan}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #111827; padding: 32px; }
    .box { max-width: 700px; margin: 0 auto; border: 2px solid #16332e; border-radius: 10px; padding: 28px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #16332e; padding-bottom: 16px; }
    .brand { color: #16332e; font-size: 20px; font-weight: 700; margin: 0; }
    .sub { color: #4b5563; font-size: 13px; margin-top: 4px; }
    .title { text-align: center; margin: 22px 0; }
    .title h2 { color: #16332e; margin: 0; font-size: 22px; letter-spacing: 0.5px; }
    .title p { margin: 6px 0 0; color: #374151; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    td { padding: 10px 12px; border: 1px solid #d1d5db; font-size: 14px; }
    td.label { width: 36%; background: #f9fafb; font-weight: 600; color: #374151; }
    .amount { font-size: 17px; font-weight: 700; color: #16332e; }
    .badge { display: inline-block; padding: 4px 10px; background: #e6f4ea; color: #16332e; border: 1px solid #86efac; border-radius: 4px; font-weight: 600; font-size: 12px; }
    .sign { display: flex; justify-content: space-between; margin-top: 32px; text-align: center; font-size: 13px; }
    .sign div { width: 45%; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="box">
    <div class="header">
      <div>
        <p class="brand">BAN QUẢN LÝ CHUNG CƯ BLUEMOON</p>
        <p class="sub">Hệ thống Quản lý Thu phí & Dịch vụ Cư dân</p>
      </div>
      <div style="text-align: right;">
        <span class="badge">ĐÃ XÁC NHẬN (DA_XAC_NHAN)</span>
        <p class="sub">Số biên nhận: <b>${receipt.soBienNhan}</b></p>
      </div>
    </div>

    <div class="title">
      <h2>BIÊN NHẬN THANH TOÁN ĐIỆN TỬ</h2>
      <p>Ngày xác nhận: ${receipt.ngayXacNhan}</p>
    </div>

    <table>
      <tr><td class="label">Căn hộ / Tòa nhà</td><td><b>${receipt.maCanHo}</b> (${receipt.tenToaNha})</td></tr>
      <tr><td class="label">Chủ hộ / Người nộp</td><td>${receipt.chuHo}</td></tr>
      <tr><td class="label">Kỳ thu / Đợt vận động</td><td>${receipt.tenKy} (${receipt.maKy})</td></tr>
      <tr><td class="label">Khoản thu thanh toán</td><td><b>${receipt.tenKhoanThu}</b></td></tr>
      <tr><td class="label">Căn cứ tính phí</td><td>${receipt.canCuTinh}</td></tr>
      <tr><td class="label">Số tiền thực nhận</td><td class="amount">${formatVND(receipt.soTienThucNhan)}</td></tr>
      <tr><td class="label">Hình thức thanh toán</td><td>${receipt.phuongThuc}</td></tr>
      <tr><td class="label">Mã tham chiếu / Giao dịch</td><td>${receipt.maThamChieuNganHang} (${receipt.maGiaoDich})</td></tr>
      <tr><td class="label">Ghi chú đối soát</td><td>${receipt.ghiChu}</td></tr>
    </table>

    <div class="sign">
      <div>
        <b>ĐẠI DIỆN CƯ DÂN</b>
        <p style="color:#6b7280; margin-top:40px;">(Xác nhận qua cổng cư dân BlueMoon)</p>
      </div>
      <div>
        <b>KẾ TOÁN XÁC NHẬN</b>
        <p style="color:#16332e; font-weight:600; margin-top:40px;">${receipt.keToanXacNhan}</p>
      </div>
    </div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(htmlContent);
    printWin.document.close();
  };

  // Tải tệp biên nhận HTML/văn bản lưu trữ cục bộ
  const handleDownloadReceiptFile = (receipt) => {
    const content = [
      '====================================================',
      '        BAN QUAN LY CHUNG CU BLUEMOON               ',
      '        BIEN NHAN THANH TOAN DIEN TU                ',
      '====================================================',
      `So bien nhan      : ${receipt.soBienNhan}`,
      `Ma giao dich      : ${receipt.maGiaoDich}`,
      `Can ho            : ${receipt.maCanHo} (${receipt.tenToaNha})`,
      `Chu ho            : ${receipt.chuHo}`,
      `Ky thu            : ${receipt.tenKy} (${receipt.maKy})`,
      `Khoan thu         : ${receipt.tenKhoanThu}`,
      `So tien thuc nhan : ${formatVND(receipt.soTienThucNhan)}`,
      `Hinh thuc         : ${receipt.phuongThuc}`,
      `Ma tham chieu     : ${receipt.maThamChieuNganHang}`,
      `Thoi gian nop     : ${receipt.ngayThanhToan}`,
      `Thoi gian duyet   : ${receipt.ngayXacNhan}`,
      `Ke toan xac nhan  : ${receipt.keToanXacNhan}`,
      `Trang thai        : DA_XAC_NHAN`,
      '====================================================',
    ].join('\n');

    const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `BienNhan_${receipt.soBienNhan}_${receipt.maCanHo}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    message.success(`Đã tải về biên nhận ${receipt.soBienNhan}`);
  };

  const columns = [
    {
      title: 'Số biên nhận',
      dataIndex: 'soBienNhan',
      key: 'soBienNhan',
      width: 170,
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
      title: 'Kỳ thu / Đợt',
      key: 'period',
      width: 205,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong>{rec.tenKy}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {rec.maKy}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Khoản phí đã thanh toán',
      dataIndex: 'tenKhoanThu',
      key: 'tenKhoanThu',
      width: 225,
      render: (text) => <Text strong style={{ color: PRIMARY_COLOR }}>{text}</Text>,
    },
    {
      title: 'Số tiền thực nhận',
      dataIndex: 'soTienThucNhan',
      key: 'soTienThucNhan',
      align: 'right',
      width: 155,
      render: (val) => (
        <Text strong style={{ color: '#2e7d32', fontSize: 14 }}>
          {formatVND(val)}
        </Text>
      ),
    },
    {
      title: 'Ngày xác nhận',
      dataIndex: 'ngayXacNhan',
      key: 'ngayXacNhan',
      width: 165,
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 145,
      render: () => (
        <Tag icon={<CheckCircleOutlined />} color="success">
          Đã xác nhận
        </Tag>
      ),
    },
    {
      title: 'Chứng từ',
      key: 'action',
      width: 190,
      fixed: 'right',
      render: (_, rec) => (
        <Space size={4}>
          <Button size="small" icon={<EyeOutlined />} onClick={() => setActiveReceipt(rec)}>
            Xem
          </Button>
          <Button
            size="small"
            type="primary"
            icon={<PrinterOutlined />}
            style={{ backgroundColor: PRIMARY_COLOR }}
            onClick={() => handlePrintReceipt(rec)}
          >
            In phiếu
          </Button>
        </Space>
      ),
    },
  ];

  if (!selectedApartment) {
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
            Tra cứu các biên nhận thanh toán đã được Kế toán xác nhận (DA_XAC_NHAN) và in phiếu thu điện tử
          </Text>
        </div>

        <Space wrap>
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
          <Select
            style={{ width: 220 }}
            value={selectedPeriodId}
            onChange={setSelectedPeriodId}
            options={[
              { value: 'ALL', label: 'Tất cả kỳ thu & đợt vận động' },
              { value: '301', label: 'Kỳ thu phí tháng 12/2026 (KT-2026-12)' },
              { value: '300', label: 'Kỳ thu phí tháng 11/2026 (KT-2026-11)' },
              { value: '302', label: 'Đợt vận động Quỹ Vì người nghèo 2026' },
            ]}
          />
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}`, backgroundColor: ACCENT_BG }}>
            <Statistic
              title={`Số lượng biên nhận hợp lệ (${selectedApartment.maCanHo})`}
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

      <Card title={`Danh sách biên nhận đã xác nhận — Căn hộ ${selectedApartment.maCanHo}`}>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredReceipts}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} biên nhận` }}
          scroll={{ x: 1180 }}
        />
      </Card>

      {/* MODAL CHI TIẾT BIÊN NHẬN ĐIỆN TỬ */}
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
                icon={<DownloadOutlined />}
                onClick={() => handleDownloadReceiptFile(activeReceipt)}
              >
                Tải tệp biên nhận
              </Button>
              <Button
                type="primary"
                icon={<PrinterOutlined />}
                style={{ backgroundColor: PRIMARY_COLOR }}
                onClick={() => handlePrintReceipt(activeReceipt)}
              >
                In phiếu thu
              </Button>
              <Button onClick={() => setActiveReceipt(null)}>Đóng</Button>
            </Space>
          )
        }
        width={640}
      >
        {activeReceipt && (
          <>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Số biên nhận">
                <Text strong code>
                  {activeReceipt.soBienNhan}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Mã giao dịch gốc">
                {activeReceipt.maGiaoDich}
              </Descriptions.Item>
              <Descriptions.Item label="Căn hộ & Chủ hộ">
                {activeReceipt.maCanHo} ({activeReceipt.tenToaNha}) — {activeReceipt.chuHo}
              </Descriptions.Item>
              <Descriptions.Item label="Kỳ thu / Đợt">
                {activeReceipt.tenKy} ({activeReceipt.maKy})
              </Descriptions.Item>
              <Descriptions.Item label="Khoản phí">
                <Text strong>{activeReceipt.tenKhoanThu}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Số tiền thực nhận">
                <Text strong style={{ color: '#2e7d32', fontSize: 16 }}>
                  {formatVND(activeReceipt.soTienThucNhan)}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Hình thức thanh toán">
                {activeReceipt.phuongThuc}
              </Descriptions.Item>
              <Descriptions.Item label="Mã tham chiếu ngân hàng">
                <Text code>{activeReceipt.maThamChieuNganHang}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian thanh toán">
                {activeReceipt.ngayThanhToan}
              </Descriptions.Item>
              <Descriptions.Item label="Kế toán xác nhận">
                {activeReceipt.keToanXacNhan} ({activeReceipt.ngayXacNhan})
              </Descriptions.Item>
              <Descriptions.Item label="Ghi chú đối soát">
                {activeReceipt.ghiChu}
              </Descriptions.Item>
            </Descriptions>
            <Divider style={{ margin: '12px 0' }} />
            <Text type="secondary" style={{ fontSize: 12 }}>
              * Biên nhận điện tử có giá trị xác nhận hoàn tất nghĩa vụ tài chính tương ứng trên hệ thống Quản trị Chung cư BlueMoon.
            </Text>
          </>
        )}
      </Modal>
    </div>
  );
}
