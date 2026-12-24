import React, { useState, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Form,
  Select,
  Input,
  InputNumber,
  DatePicker,
  Upload,
  Button,
  Table,
  Tag,
  Space,
  Typography,
  Alert,
  Modal,
  Descriptions,
  Image,
  Divider,
  message,
} from 'antd';
import {
  UploadOutlined,
  SendOutlined,
  BankOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  EyeOutlined,
  FileImageOutlined,
  HomeOutlined,
  QrcodeOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { TextArea } = Input;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const RECONCILE_STATUS_META = {
  DA_CHAP_NHAN: { label: 'Đã xác nhận', color: 'success', icon: <CheckCircleOutlined /> },
  CHO_DOI_SOAT: { label: 'Chờ kế toán duyệt', color: 'processing', icon: <ClockCircleOutlined /> },
  BI_TU_CHOI: { label: 'Từ chối đối soát', color: 'error', icon: <ExclamationCircleOutlined /> },
};
const PAYMENT_SOURCE_OPTIONS = [
  { value: 'CHUYEN_KHOAN', label: 'Chuyển khoản ngân hàng' },
  { value: 'VI_DIEN_TU', label: 'Ví điện tử (MoMo, ZaloPay, VNPay...)' },
  { value: 'TIEN_MAT', label: 'Tiền mặt tại quầy BQL' },
];
// Danh sách căn hộ cư dân được cấp quyền qua QUYEN_CAN_HO (ID chuỗi ánh xạ BIGINT)
const RESIDENT_APARTMENTS = [
  { id: '1001', maCanHo: 'A-101', tenToaNha: 'Tòa A', chuHo: 'Nguyễn Văn An', dienTich: 85.5 },
  { id: '1003', maCanHo: 'B-205', tenToaNha: 'Tòa B', chuHo: 'Lê Hoàng Nam', dienTich: 110.0 },
];

// Danh sách khoản phải nộp còn nợ / tự nguyện đồng bộ ID với US07 (ResidentFeesPage.jsx)
const PAYABLE_OBLIGATIONS = [
  {
    id: '4001',
    canHoId: '1001',
    maCanHo: 'A-101',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    batBuoc: true,
    thanhTien: 898000,
    daNop: 0,
    conNo: 898000,
    hanNop: '2026-12-31',
  },
  {
    id: '4002',
    canHoId: '1001',
    maCanHo: 'A-101',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    tenKhoanThu: 'Phí quản lý chung cư',
    batBuoc: true,
    thanhTien: 599000,
    daNop: 299000,
    conNo: 300000,
    hanNop: '2026-12-31',
  },
  {
    id: '4005',
    canHoId: '1001',
    maCanHo: 'A-101',
    kyThuId: '302',
    maKy: 'DOT-2026-Q4',
    tenKy: 'Đợt vận động Quỹ Vì người nghèo & Biển đảo 2026',
    tenKhoanThu: 'Quỹ vì người nghèo & Biển đảo (Tự nguyện)',
    batBuoc: false,
    thanhTien: 0,
    daNop: 0,
    conNo: 0,
    hanNop: '2026-12-25',
  },
  {
    id: '4007',
    canHoId: '1003',
    maCanHo: 'B-205',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    batBuoc: true,
    thanhTien: 1155000,
    daNop: 0,
    conNo: 1155000,
    hanNop: '2026-12-31',
  },
];

// Dữ liệu SVG minh họa biên lai chuyển khoản mẫu để xem trước offline
const SAMPLE_RECEIPT_PREVIEW =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="240" viewBox="0 0 420 240">
      <rect width="420" height="240" rx="12" fill="#f0fdf4" stroke="#16332e" stroke-width="2"/>
      <rect x="0" y="0" width="420" height="44" rx="10" fill="#16332e"/>
      <text x="20" y="28" fill="#d1fae5" font-family="Arial" font-size="15" font-weight="bold">BIÊN LAI CHUYỂN KHOẢN ĐIỆN TỬ</text>
      <text x="20" y="75" fill="#16332e" font-family="Arial" font-size="13" font-weight="bold">Ngân hàng nhận: Vietcombank - CN Hà Nội</text>
      <text x="20" y="100" fill="#374151" font-family="Arial" font-size="13">Chủ TK: BAN QUAN LY CHUNG CU BLUEMOON</text>
      <text x="20" y="125" fill="#374151" font-family="Arial" font-size="13">STK: 0011001998888</text>
      <text x="20" y="155" fill="#15803d" font-family="Arial" font-size="14" font-weight="bold">Trạng thái: Giao dịch thành công</text>
      <text x="20" y="185" fill="#6b7280" font-family="Arial" font-size="12">Chứng từ đính kèm hệ thống BlueMoon (US10)</text>
    </svg>`
  );

const INITIAL_SUBMISSIONS = [
  {
    id: '9003',
    maGiaoDich: 'GD-20261215-018',
    khoanPhaiNopId: '4002',
    canHoId: '1001',
    maCanHo: 'A-101',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    tenKhoanThu: 'Phí quản lý chung cư',
    soTienChuyen: 300000,
    nganHangChuyen: 'MBBank',
    maThamChieuNganHang: 'FT2634988120',
    ngayThanhToan: '2026-12-15 20:15:00',
    noiDungChuyenKhoan: 'MBBank - A-101 nop not phan con lai phi quan ly T12',
    tenFileMinhChung: 'bien_lai_mbbank_A101_T12.png',
    anhMinhChungUrl: SAMPLE_RECEIPT_PREVIEW,
    trangThaiDoiSoat: 'CHO_DOI_SOAT',
    lyDoTuChoi: null,
  },
  {
    id: '9004',
    maGiaoDich: 'GD-20261212-007',
    khoanPhaiNopId: '4001',
    canHoId: '1001',
    maCanHo: 'A-101',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    tenKhoanThu: 'Phí dịch vụ chung cư',
    soTienChuyen: 500000,
    nganHangChuyen: 'Techcombank',
    maThamChieuNganHang: 'FT2634611029',
    ngayThanhToan: '2026-12-12 18:30:00',
    noiDungChuyenKhoan: 'Techcombank - A-101 chuyen phi dich vu T12',
    tenFileMinhChung: 'unc_tcb_A101_mo.jpg',
    anhMinhChungUrl: SAMPLE_RECEIPT_PREVIEW,
    trangThaiDoiSoat: 'BI_TU_CHOI',
    lyDoTuChoi:
      'Ảnh biên lai mờ số tham chiếu giao dịch và số tiền (500.000 đ) chưa khớp khoản phải nộp (898.000 đ). Vui lòng gửi lại minh chứng rõ nét.',
  },
];

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

export default function PaymentProofPage() {
  const [selectedApartmentId, setSelectedApartmentId] = useState(
    RESIDENT_APARTMENTS[0]?.id || '1001'
  );
  const [submissions, setSubmissions] = useState(INITIAL_SUBMISSIONS);
  const [fileList, setFileList] = useState([]);
  const [previewImageUrl, setPreviewImageUrl] = useState('');
  const [detailRecord, setDetailRecord] = useState(null);
  const [form] = Form.useForm();

  const selectedObligationId = Form.useWatch('khoanPhaiNopId', form);

  const selectedApartment = useMemo(
    () => RESIDENT_APARTMENTS.find((a) => a.id === selectedApartmentId) || RESIDENT_APARTMENTS[0],
    [selectedApartmentId]
  );

  const apartmentObligations = useMemo(
    () => PAYABLE_OBLIGATIONS.filter((o) => o.canHoId === selectedApartmentId),
    [selectedApartmentId]
  );

  const selectedObligation = useMemo(
    () => apartmentObligations.find((o) => o.id === selectedObligationId) || null,
    [apartmentObligations, selectedObligationId]
  );

  const apartmentSubmissions = useMemo(
    () => submissions.filter((s) => s.canHoId === selectedApartmentId),
    [submissions, selectedApartmentId]
  );

  const handleApartmentChange = (aptId) => {
    setSelectedApartmentId(aptId);
    form.resetFields(['khoanPhaiNopId', 'soTienChuyen', 'noiDungChuyenKhoan']);
  };
 const selectedSource = Form.useWatch('nguonGiaoDich', form) || 'CHUYEN_KHOAN';
  const isRefCodeRequired = selectedSource === 'CHUYEN_KHOAN' || selectedSource === 'VI_DIEN_TU';
const handleObligationChange = (obId) => {
  if (!obId) {
    // Nộp gộp: gợi ý bằng tổng nợ các khoản bắt buộc của căn hộ
    const totalDebt = apartmentObligations
      .filter((o) => o.batBuoc)
      .reduce((sum, o) => sum + Number(o.conNo || 0), 0);
    form.setFieldsValue({
      declaredAmount: totalDebt > 0 ? totalDebt : undefined,
      noiDungChuyenKhoan: `${selectedApartment?.maCanHo} nop gop phi`,
    });
    return;
  }
  const ob = apartmentObligations.find((item) => item.id === obId);
  if (ob && selectedApartment) {
    form.setFieldsValue({
      declaredAmount: ob.batBuoc ? ob.conNo : 200000,
      noiDungChuyenKhoan: `${selectedApartment.maCanHo} nop ${ob.tenKhoanThu} ${ob.maKy}`,
    });
  }
};

  const handleBeforeUpload = (file) => {
    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error('Chỉ chấp nhận tệp hình ảnh biên lai (JPG, PNG, WEBP)');
      return Upload.LIST_IGNORE;
    }
    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('Dung lượng ảnh minh chứng phải nhỏ hơn 5MB');
      return Upload.LIST_IGNORE;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setPreviewImageUrl(reader.result);
    };
    reader.readAsDataURL(file);

    setFileList([
      {
        uid: file.uid,
        name: file.name,
        status: 'done',
        originFileObj: file,
      },
    ]);
    return false;
  };

  const handleSubmitProof = (values) => {
    if (fileList.length === 0 && !values.noiDungChuyenKhoan?.trim()) {
      message.warning('Vui lòng tải lên ảnh biên lai hoặc nhập nội dung giao dịch');
      return;
    }
    if (!selectedApartment) return;

    const ob = values.khoanPhaiNopId
      ? apartmentObligations.find((item) => item.id === values.khoanPhaiNopId)
      : null;

    const nowStr = dayjs().format('YYYYMMDD');
    const randSuffix = String(Math.floor(100 + Math.random() * 900));
    const refCode = values.maThamChieuNganHang ? values.maThamChieuNganHang.trim().toUpperCase() : null;
    const rawInfo = `[${PAYMENT_SOURCE_META[values.nguonGiaoDich] || values.nguonGiaoDich}${refCode ? ` | ${refCode}` : ''}] ${values.noiDungChuyenKhoan.trim()}`;

    const newProof = {
      id: String(Date.now()),
      maGiaoDich: `GD-${nowStr}-${randSuffix}`,
      khoanPhaiNopId: ob ? ob.id : null,
      canHoId: selectedApartment.id,
      maCanHo: selectedApartment.maCanHo,
      maKy: ob ? ob.maKy : 'NOP-GOP',
      tenKy: ob ? ob.tenKy : 'Nộp gộp công nợ căn hộ',
      tenKhoanThu: ob ? ob.tenKhoanThu : 'Nộp gộp nhiều khoản phí',
      nguonGiaoDich: values.nguonGiaoDich,
      soTienChuyen: Number(values.soTienChuyen),
      nganHangChuyen: PAYMENT_SOURCE_META[values.nguonGiaoDich] || values.nguonGiaoDich,
      maThamChieuNganHang: refCode || '—',
      ngayThanhToan: values.ngayThanhToan.format('YYYY-MM-DD HH:mm:ss'),
      noiDungChuyenKhoan: rawInfo.slice(0, 255),
      tenFileMinhChung: fileList[0]?.name || 'khong_dinh_kem_tep',
      anhMinhChungUrl: previewImageUrl || SAMPLE_RECEIPT_PREVIEW,
      trangThaiDoiSoat: 'CHO_DOI_SOAT',
      lyDoTuChoi: null,
    };

    setSubmissions((prev) => [newProof, ...prev]);
    form.resetFields();
    setFileList([]);
    setPreviewImageUrl('');
    message.success(
      `Đã gửi minh chứng ${newProof.maGiaoDich} thành công! Giao dịch đang chờ Kế toán đối soát.`
    );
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
      title: 'Khoản phí & Kỳ thu',
      key: 'fee',
      width: 220,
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
      dataIndex: 'soTienChuyen',
      key: 'soTienChuyen',
      align: 'right',
      width: 145,
      render: (val) => <Text strong>{formatVND(val)}</Text>,
    },
    {
      title: 'Ngân hàng / Mã GD',
      key: 'bank',
      width: 175,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text>{rec.nganHangChuyen}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Ref: {rec.maThamChieuNganHang}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Thời gian chuyển',
      dataIndex: 'ngayThanhToan',
      key: 'ngayThanhToan',
      width: 160,
    },
    {
      title: 'Trạng thái đối soát',
      dataIndex: 'trangThaiDoiSoat',
      key: 'trangThaiDoiSoat',
      width: 170,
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
      title: 'Chi tiết',
      key: 'action',
      width: 95,
      fixed: 'right',
      render: (_, rec) => (
        <Button size="small" icon={<EyeOutlined />} onClick={() => setDetailRecord(rec)}>
          Xem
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
            Gửi minh chứng thanh toán (US10)
          </Title>
          <Text type="secondary">
            Khai báo thông tin chuyển khoản ngân hàng và tải lên ảnh chụp biên lai để Kế toán đối soát
          </Text>
        </div>

        <Space>
          <HomeOutlined style={{ color: PRIMARY_COLOR }} />
          <Text strong>Căn hộ:</Text>
          <Select
            style={{ width: 220 }}
            value={selectedApartmentId}
            onChange={handleApartmentChange}
            options={RESIDENT_APARTMENTS.map((a) => ({
              label: `${a.maCanHo} (${a.tenToaNha} · ${a.dienTich} m²)`,
              value: a.id,
            }))}
          />
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        {/* CỘT TRÁI: THÔNG TIN TÀI KHOẢN THỤ HƯỞNG BQL */}
        <Col xs={24} lg={9}>
          <Card
            title={
              <Space>
                <BankOutlined style={{ color: PRIMARY_COLOR }} />
                <span>Thông tin tài khoản nhận phí BQL</span>
              </Space>
            }
            style={{ borderTop: `4px solid ${PRIMARY_COLOR}`, height: '100%' }}
          >
            <Alert
              type="success"
              showIcon
              style={{ marginBottom: 16, backgroundColor: ACCENT_BG, borderColor: '#b7eb8f' }}
              message="Vui lòng ghi đúng cú pháp nội dung chuyển khoản để Kế toán duyệt nhanh trong 24h."
            />

            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Ngân hàng">
                <Text strong>Vietcombank — Chi nhánh Hà Nội</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Số tài khoản">
                <Text copyable strong style={{ fontSize: 15, color: PRIMARY_COLOR }}>
                  0011001998888
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Đơn vị thụ hưởng">
                <Text strong>BAN QUAN LY CHUNG CU BLUEMOON</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Cú pháp gợi ý">
                <Text code>
                  {selectedApartment?.maCanHo} nop phi {selectedObligation?.maKy || 'KT-2026-12'}
                </Text>
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <div
              style={{
                padding: 16,
                borderRadius: 8,
                backgroundColor: '#fafafa',
                border: '1px dashed #d9d9d9',
                textAlign: 'center',
              }}
            >
              <QrcodeOutlined style={{ fontSize: 42, color: PRIMARY_COLOR, marginBottom: 8 }} />
              <div>
                <Text strong>Mã QR Chuyển khoản nhanh VietQR</Text>
              </div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Quét mã trên ứng dụng Ngân hàng, sau đó chụp màn hình giao dịch thành công và tải lên biểu mẫu bên cạnh.
              </Text>
            </div>
          </Card>
        </Col>

        {/* CỘT PHẢI: BIỂU MẪU KHAI BÁO & UPLOAD BIÊN LAI */}
        <Col xs={24} lg={15}>
          <Card
            title={
              <Space>
                <FileImageOutlined style={{ color: PRIMARY_COLOR }} />
                <span>Khai báo giao dịch & Tải ảnh biên lai — Căn hộ {selectedApartment?.maCanHo}</span>
              </Space>
            }
          >
            <Form
              form={form}
              layout="vertical"
              initialValues={{
                nguonGiaoDich: 'CHUYEN_KHOAN',
                ngayThanhToan: dayjs(),
              }}
              onFinish={handleSubmitProof}
            >
              <Form.Item
                name="khoanPhaiNopId"
                label="Chọn khoản phải nộp / đợt đóng góp (Có thể để trống nếu nộp gộp cả căn hộ)"
              >
                <Select
                  allowClear
                  placeholder="Chọn khoản phải nộp hoặc chọn Nộp gộp cả căn hộ..."
                  onChange={handleObligationChange}
                  options={[
                    { value: '', label: 'Nộp gộp nhiều khoản phí còn nợ của căn hộ' },
                    ...apartmentObligations.map((ob) => ({
                      value: ob.id,
                      label: ob.batBuoc
                        ? `${ob.tenKhoanThu} (${ob.maKy}) — Còn nợ: ${formatVND(ob.conNo)}`
                        : `${ob.tenKhoanThu} (${ob.maKy}) — Đóng góp tùy tâm`,
                    })),
                  ]}
                />
              </Form.Item>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="soTienChuyen"
                    label="Số tiền đã chuyển khoản (VNĐ)"
                    rules={[
                      { required: true, message: 'Vui lòng nhập số tiền chuyển khoản' },
                      {
                        type: 'number',
                        min: 10000,
                        message: 'Số tiền tối thiểu là 10.000 đ',
                      },
                    ]}
                  >
                    <InputNumber
                      style={{ width: '100%' }}
                      min={10000}
                      step={10000}
                      placeholder="Nhập số tiền thực chuyển"
                      formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="ngayThanhToan"
                    label="Thời gian chuyển khoản"
                    rules={[{ required: true, message: 'Vui lòng chọn ngày giờ chuyển' }]}
                  >
                    <DatePicker
                      showTime
                      format="YYYY-MM-DD HH:mm:ss"
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="nguonGiaoDich"
                    label="Nguồn giao dịch"
                    rules={[{ required: true, message: 'Vui lòng chọn nguồn giao dịch' }]}
                  >
                    <Select
                      options={[
                        { value: 'CHUYEN_KHOAN', label: 'Chuyển khoản ngân hàng' },
                        { value: 'VI_DIEN_TU', label: 'Ví điện tử (MoMo, ZaloPay, VNPay)' },
                        { value: 'TIEN_MAT', label: 'Tiền mặt tại quầy BQL' },
                      ]}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="maThamChieuNganHang"
                    label="Mã giao dịch ngoài / Số bút toán"
                    rules={
                      isRefCodeRequired
                        ? [{ required: true, message: 'Bắt buộc nhập mã bút toán với chuyển khoản / ví điện tử' }]
                        : []
                    }
                  >
                    <Input
                      placeholder={
                        isRefCodeRequired
                          ? 'VD: FT2635491820 (Bắt buộc)'
                          : 'Có thể để trống nếu nộp tiền mặt'
                      }
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="noiDungChuyenKhoan"
                label="Nội dung chuyển khoản trên biên lai"
                rules={[{ required: true, message: 'Vui lòng nhập nội dung chuyển khoản' }]}
              >
                <TextArea rows={2} placeholder="VD: A-101 nop phi dich vu KT-2026-12" />
              </Form.Item>

              <Form.Item
                label="Ảnh chụp biên lai / Ủy nhiệm chi (JPG, PNG, tối đa 5MB)"
                required
              >
                <Space align="start" wrap>
                  <Upload
                    accept="image/*"
                    maxCount={1}
                    fileList={fileList}
                    beforeUpload={handleBeforeUpload}
                    onRemove={() => {
                      setFileList([]);
                      setPreviewImageUrl('');
                    }}
                  >
                    <Button icon={<UploadOutlined />}>Chọn ảnh biên lai từ máy</Button>
                  </Upload>

                  {previewImageUrl && (
                    <Image
                      src={previewImageUrl}
                      alt="Xem trước biên lai"
                      width={120}
                      height={80}
                      style={{ objectFit: 'cover', borderRadius: 6, border: '1px solid #d9d9d9' }}
                    />
                  )}
                </Space>
              </Form.Item>

              <div style={{ textAlign: 'right' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  icon={<SendOutlined />}
                  style={{ backgroundColor: PRIMARY_COLOR }}
                >
                  Gửi minh chứng thanh toán
                </Button>
              </div>
            </Form>
          </Card>
        </Col>
      </Row>

      {/* BẢNG THEO DÕI MINH CHỨNG ĐÃ GỬI */}
      <Card
        title={`Danh sách minh chứng đã gửi — Căn hộ ${selectedApartment?.maCanHo}`}
        style={{ marginTop: 16 }}
      >
        <Table
          rowKey="id"
          columns={columns}
          dataSource={apartmentSubmissions}
          pagination={{ pageSize: 5 }}
          scroll={{ x: 1050 }}
        />
      </Card>

      {/* MODAL XEM CHI TIẾT MINH CHỨNG */}
      <Modal
        title={`Chi tiết minh chứng — ${detailRecord?.maGiaoDich || ''}`}
        open={Boolean(detailRecord)}
        onCancel={() => setDetailRecord(null)}
        footer={[
          <Button
            key="close"
            type="primary"
            style={{ backgroundColor: PRIMARY_COLOR }}
            onClick={() => setDetailRecord(null)}
          >
            Đóng
          </Button>,
        ]}
        width={640}
      >
        {detailRecord && (
          <>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Mã giao dịch">{detailRecord.maGiaoDich}</Descriptions.Item>
              <Descriptions.Item label="Căn hộ">{detailRecord.maCanHo}</Descriptions.Item>
              <Descriptions.Item label="Khoản thu">
                {detailRecord.tenKhoanThu} ({detailRecord.maKy})
              </Descriptions.Item>
              <Descriptions.Item label="Số tiền chuyển">
                <Text strong>{formatVND(detailRecord.soTienChuyen)}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Ngân hàng & Mã bút toán">
                {detailRecord.nganHangChuyen} — <Text code>{detailRecord.maThamChieuNganHang}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian chuyển">{detailRecord.ngayThanhToan}</Descriptions.Item>
              <Descriptions.Item label="Nội dung">{detailRecord.noiDungChuyenKhoan}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                {(() => {
                  const cfg = RECONCILE_STATUS_META[detailRecord.trangThaiDoiSoat] || {};
                  return (
                    <Tag icon={cfg.icon} color={cfg.color}>
                      {cfg.label}
                    </Tag>
                  );
                })()}
              </Descriptions.Item>
              {detailRecord.lyDoTuChoi && (
                <Descriptions.Item label="Lý do từ chối">
                  <Text type="danger" strong>
                    {detailRecord.lyDoTuChoi}
                  </Text>
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider orientation="left">Ảnh biên lai đính kèm ({detailRecord.tenFileMinhChung})</Divider>
            <div style={{ textAlign: 'center' }}>
              <Image
                src={detailRecord.anhMinhChungUrl || SAMPLE_RECEIPT_PREVIEW}
                alt="Biên lai chuyển khoản"
                style={{ maxHeight: 260, borderRadius: 8, border: '1px solid #e5e7eb' }}
              />
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
