import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Tag,
  Space,
  Typography,
  Row,
  Col,
  Descriptions,
  Statistic,
  Alert,
  Checkbox,
  message,
} from 'antd';
import {
  PlusOutlined,
  SendOutlined,
  BellOutlined,
  EyeOutlined,
  WarningOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;
const { TextArea } = Input;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const BILLING_PERIODS = [
  { id: '301', maKy: 'KT-2026-12', tenKy: 'Kỳ thu phí tháng 12/2026', hanNop: '2026-12-31' },
  { id: '300', maKy: 'KT-2026-11', tenKy: 'Kỳ thu phí tháng 11/2026', hanNop: '2026-11-30' },
  { id: '302', maKy: 'DOT-2026-Q4', tenKy: 'Đợt vận động Quỹ Vì người nghèo & Biển đảo 2026', hanNop: '2026-12-25' },
];
const BUILDINGS_LIST = [
  { id: '1', maToa: 'A', tenToa: 'Tòa A' },
  { id: '2', maToa: 'B', tenToa: 'Tòa B' },
];
const APARTMENTS_LIST = [
  { id: '1001', maCanHo: 'A-101', tenToaNha: 'Tòa A', chuHo: 'Nguyễn Văn An', conNo: 1198000 },
  { id: '1002', maCanHo: 'A-102', tenToaNha: 'Tòa A', chuHo: 'Trần Thị Tuyết', conNo: 756000 },
  { id: '1003', maCanHo: 'B-205', tenToaNha: 'Tòa B', chuHo: 'Lê Hoàng Nam', conNo: 1155000 },
  { id: '1004', maCanHo: 'B-206', tenToaNha: 'Tòa B', chuHo: 'Phạm Minh Đức', conNo: 0 },
];

const INITIAL_NOTIFICATIONS = [
  {
    id: '7001',
    tieuDe: 'Thông báo thu phí dịch vụ & quản lý Kỳ tháng 12/2026 (KT-2026-12)',
    loaiThongBao: 'THONG_BAO_KY_THU',
    phamViGui: 'TOAN_CHUNG_CU',
    doiTuongNhan: 'Toàn bộ chung cư BlueMoon (4 căn hộ)',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    noiDung:
      'Ban Quản lý chung cư BlueMoon trân trọng thông báo bảng kê phí dịch vụ (10.500đ/m²) và phí quản lý (7.000đ/m²) kỳ tháng 12/2026. Hạn chót thanh toán: 31/12/2026.',
    nguoiGui: 'Nguyễn Văn Quản Lý',
    thoiGianGui: '2026-12-01 08:30:00',
    soLuongDaDoc: 3,
    tongNguoiNhan: 4,
  },
  {
    id: '7002',
    tieuDe: 'Nhắc nợ quá hạn Kỳ thu phí tháng 12/2026 — Căn hộ B-205',
    loaiThongBao: 'NHAC_NO_QUA_HAN',
    phamViGui: 'CAN_HO_CU_THE',
    doiTuongNhan: 'Căn hộ B-205 — Chủ hộ: Lê Hoàng Nam (Dư nợ: 1.155.000 đ)',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    noiDung:
      'Kính gửi Quý cư dân căn hộ B-205, khoản Phí dịch vụ chung cư kỳ KT-2026-12 (1.155.000 đ) hiện đang ở trạng thái Quá hạn. Quý cư dân vui lòng thanh toán và tải minh chứng lên hệ thống.',
    nguoiGui: 'Trần Thị Kế Toán',
    thoiGianGui: '2026-12-20 09:15:00',
    soLuongDaDoc: 0,
    tongNguoiNhan: 1,
  },
];

export default function NotificationsPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { fullName: 'Ban Quản Lý BlueMoon', role: 'MANAGER' };
    } catch {
      return { fullName: 'Ban Quản Lý BlueMoon', role: 'MANAGER' };
    }
  }, [currentUser]);
  const canSend = ['ADMIN', 'ACCOUNTANT'].includes(user.role);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedNoti, setSelectedNoti] = useState(null);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [form] = Form.useForm();
  const scopeValue = Form.useWatch('phamViGui', form);
  const notiTypeValue = Form.useWatch('loaiThongBao', form);

  // Tự động nhận ngữ cảnh nếu Kế toán/BQL vừa bấm "Gửi thông báo thu tiền" từ FeeBillingPage (S04-S07)
  useEffect(() => {
    try {
      const rawDraft = localStorage.getItem('bm_noti_draft');
      if (rawDraft) {
        const draft = JSON.parse(rawDraft);
        localStorage.removeItem('bm_noti_draft');
        form.setFieldsValue({
          loaiThongBao: draft.loaiThongBao || 'THONG_BAO_KY_THU',
          phamViGui: 'TOAN_CHUNG_CU',
          kyThuId: draft.kyThuId || '301',
          tieuDe: draft.tieuDe || '',
          noiDung: draft.noiDung || '',
        });
        setIsModalOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [form]);

  const filteredData = useMemo(
    () =>
      notifications.filter(
        (item) => typeFilter === 'ALL' || item.loaiThongBao === typeFilter
      ),
    [notifications, typeFilter]
  );

  const summary = useMemo(() => {
    const totalSent = notifications.length;
    const overdueCount = notifications.filter((n) => n.loaiThongBao === 'NHAC_NO_QUA_HAN').length;
    const totalRecipients = notifications.reduce((s, n) => s + n.tongNguoiNhan, 0);
    const totalRead = notifications.reduce((s, n) => s + n.soLuongDaDoc, 0);
    const readPercent = totalRecipients > 0 ? Math.round((totalRead / totalRecipients) * 100) : 0;
    return { totalSent, overdueCount, readPercent };
  }, [notifications]);

  const handleCreateNotification = (values) => {
  const period =
    BILLING_PERIODS.find((p) => p.id === values.billingCycleId) || BILLING_PERIODS[0];

  const isOverdue = values.targetStatus === 'OVERDUE_ONLY';
  const isUnpaid = values.targetStatus === 'UNPAID_ONLY';

  const filterByTargetStatus = (list) => {
    if (isOverdue || isUnpaid) return list.filter((a) => a.conNo > 0);
    return list;
  };

  let targetLabel = '';
  let totalRecipients = 0;

  if (values.phamViGui === 'THEO_TOA_NHA') {
    const bld = BUILDINGS_LIST.find((b) => b.id === values.buildingId);
    const bldName = bld ? bld.tenToa : 'Tòa nhà đã chọn';
    const aptsInBuilding = APARTMENTS_LIST.filter((a) => a.tenToaNha === bldName);
    const targetApts = filterByTargetStatus(aptsInBuilding);
    targetLabel = `${bldName} (${targetApts.length} căn hộ)`;
    totalRecipients = targetApts.length;
  } else if (values.phamViGui === 'CAN_HO_CU_THE') {
    const apt = APARTMENTS_LIST.find((a) => a.id === values.apartmentId);
    targetLabel = apt
      ? `Căn hộ ${apt.maCanHo} — Chủ hộ: ${apt.chuHo}`
      : 'Căn hộ được chọn';
    totalRecipients = 1;
  } else {
    const targetApts = filterByTargetStatus(APARTMENTS_LIST);
    targetLabel =
      values.targetStatus === 'ALL'
        ? `Toàn bộ chung cư BlueMoon (${targetApts.length} căn hộ)`
        : `Các căn hộ chưa hoàn tất phí toàn chung cư (${targetApts.length} căn hộ)`;
    totalRecipients = targetApts.length;
  }

  if (totalRecipients === 0) {
    message.warning('Không có căn hộ nào phù hợp điều kiện lọc để gửi thông báo (Lỗi 409)');
    return;
  }

  const defaultTitle =
    values.loaiThongBao === 'NHAC_NO_QUA_HAN'
      ? `Nhắc hạn thanh toán phí ${period.tenKy} (${period.maKy})`
      : `Thông báo thu phí ${period.tenKy} (${period.maKy})`;

  const defaultMessage = `Kính gửi Quý cư dân, Ban Quản lý chung cư BlueMoon thông báo về khoản phí thuộc ${period.tenKy} (Hạn nộp: ${period.hanNop}). Quý cư dân vui lòng kiểm tra và hoàn tất đúng hạn.`;

  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const newItem = {
    id: String(Date.now()),
    tieuDe: (values.tieuDe || '').trim() || defaultTitle,
    loaiThongBao: values.loaiThongBao,
    targetStatus: values.targetStatus,
    channels: values.channels,
    phamViGui: values.phamViGui,
    doiTuongNhan: targetLabel,
    kyThuId: period.id,
    maKy: period.maKy,
    tenKy: period.tenKy,
    noiDung: (values.noiDung || '').trim() || defaultMessage,
    nguoiGui: user.fullName || 'Ban Quản Lý BlueMoon',
    thoiGianGui: nowStr,
    soLuongDaDoc: 0,
    tongNguoiNhan: totalRecipients,
  };

  setNotifications((prev) => [newItem, ...prev]);
  setIsModalOpen(false);
  form.resetFields();
  message.success(
    `Đã đưa vào hàng đợi gửi tới ${totalRecipients} căn hộ qua kênh: ${values.channels.join(', ')}`
  );
};

  const columns = [
    {
      title: 'Tiêu đề thông báo',
      dataIndex: 'tieuDe',
      key: 'tieuDe',
      render: (text, record) => (
        <Space direction="vertical" size={2}>
          <Text strong style={{ color: PRIMARY_COLOR }}>
            {text}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Kỳ thu: {record.tenKy} ({record.maKy})
          </Text>
        </Space>
      ),
    },
    {
      title: 'Phân loại',
      dataIndex: 'loaiThongBao',
      key: 'loaiThongBao',
      width: 175,
      render: (type) =>
        type === 'NHAC_NO_QUA_HAN' ? (
          <Tag icon={<WarningOutlined />} color="red">
            Nhắc nợ quá hạn
          </Tag>
        ) : (
          <Tag icon={<BellOutlined />} color="green">
            Thông báo kỳ thu
          </Tag>
        ),
    },
    {
      title: 'Đối tượng nhận',
      dataIndex: 'doiTuongNhan',
      key: 'doiTuongNhan',
      width: 240,
    },
    {
      title: 'Tỷ lệ đã xem',
      key: 'readRate',
      width: 130,
      align: 'center',
      render: (_, r) => (
        <Tag color="cyan">
          {r.soLuongDaDoc}/{r.tongNguoiNhan} căn
        </Tag>
      ),
    },
    {
      title: 'Người gửi & Thời gian',
      key: 'sentInfo',
      width: 185,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 13 }}>{r.nguoiGui}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.thoiGianGui}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 105,
      align: 'center',
      render: (_, record) => (
        <Button size="small" icon={<EyeOutlined />} onClick={() => setSelectedNoti(record)}>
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
            Quản lý Thông báo & Nhắc hạn thu phí (US08)
          </Title>
          <Text type="secondary">
            Phát hành thông báo kỳ thu định kỳ và đôn đốc nhắc nợ quá hạn tới từng tòa nhà hoặc căn hộ
          </Text>
        </div>
        <Space wrap>
          <Select
            value={typeFilter}
            onChange={setTypeFilter}
            style={{ width: 200 }}
            options={[
              { value: 'ALL', label: 'Tất cả loại thông báo' },
              { value: 'THONG_BAO_KY_THU', label: 'Thông báo kỳ thu' },
              { value: 'NHAC_NO_QUA_HAN', label: 'Nhắc nợ quá hạn' },
            ]}
          />
          {canSend && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              style={{ backgroundColor: PRIMARY_COLOR }}
              onClick={() => {
                form.setFieldsValue({
                  loaiThongBao: 'THONG_BAO_KY_THU',
                  targetStatus: 'UNPAID_ONLY',
                  channels: ['IN_APP'],
                  phamViGui: 'TOAN_CHUNG_CU',
                  billingCycleId: '301',
                  tieuDe: '',
                  noiDung: '',
                });
                setIsModalOpen(true);
              }}
            >
              Lập thông báo mới
            </Button>
          )}
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}` }}>
            <Statistic
              title="Tổng thông báo đã phát hành"
              value={summary.totalSent}
              suffix="bản tin"
              prefix={<BellOutlined />}
              valueStyle={{ color: PRIMARY_COLOR }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: '4px solid #cf1322' }}>
            <Statistic
              title="Đợt nhắc nợ quá hạn đã gửi"
              value={summary.overdueCount}
              suffix="đợt"
              prefix={<WarningOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: '4px solid #2e7d32', backgroundColor: ACCENT_BG }}>
            <Statistic
              title="Tỷ lệ căn hộ đã đọc thông báo"
              value={summary.readPercent}
              suffix="%"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#2e7d32' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Lịch sử thông báo & nhắc hạn đã gửi">
        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredData}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} thông báo` }}
          scroll={{ x: 960 }}
        />
      </Card>

      <Modal
        title="Soạn & Phát hành thông báo tới cư dân"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        width={640}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={handleCreateNotification}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="loaiThongBao"
                label="Loại thông báo"
                rules={[{ required: true, message: 'Vui lòng chọn loại thông báo' }]}
              >
                <Form.Item
  name="targetStatus"
  label="Điều kiện công nợ"
  rules={[{ required: true, message: 'Vui lòng chọn điều kiện công nợ' }]}
>
  <Select
    options={[
      { value: 'UNPAID_ONLY', label: 'Chỉ căn hộ còn dư nợ (Mặc định)' },
      { value: 'OVERDUE_ONLY', label: 'Chỉ căn hộ đã quá hạn nộp' },
      { value: 'ALL', label: 'Tất cả căn hộ trong phạm vi' },
    ]}
  />
</Form.Item>

                <Select
                  options={[
                    { value: 'THONG_BAO_KY_THU', label: 'Thông báo kỳ thu' },
                    { value: 'NHAC_NO_QUA_HAN', label: 'Nhắc nợ quá hạn' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="billingCycleId"
                label="Kỳ thu / Đợt liên quan"
                rules={[{ required: true, message: 'Vui lòng chọn kỳ thu' }]}
              >
                <Select
                  options={BILLING_PERIODS.map((p) => ({
                    value: p.id,
                    label: `${p.tenKy} (${p.maKy})`,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          {notiTypeValue === 'NHAC_NO_QUA_HAN' && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 12 }}
              message="Chế độ nhắc nợ quá hạn tự động lọc các căn hộ còn dư nợ > 0 trong phạm vi được chọn."
            />
          )}

          <Form.Item
            name="phamViGui"
            label="Phạm vi đối tượng nhận"
            rules={[{ required: true, message: 'Vui lòng chọn phạm vi gửi' }]}
          >
            <Select
              options={[
                { value: 'TOAN_CHUNG_CU', label: 'Toàn chung cư BlueMoon' },
                { value: 'THEO_TOA_NHA', label: 'Theo tòa nhà cụ thể' },
                { value: 'CAN_HO_CU_THE', label: 'Căn hộ cụ thể' },
              ]}
            />
          </Form.Item>

{scopeValue === 'THEO_TOA_NHA' && (
  <Form.Item
    name="buildingId"
    label="Chọn tòa nhà"
    rules={[{ required: true, message: 'Vui lòng chọn tòa nhà' }]}
  >
    <Select
      placeholder="Chọn tòa nhà"
      options={BUILDINGS_LIST.map((b) => ({
        value: b.id,
        label: `${b.tenToa} (Mã ${b.maToa})`,
      }))}
    />
  </Form.Item>
)}

          {scopeValue === 'CAN_HO_CU_THE' && (
            <Form.Item
              name="apartmentId"
              label="Chọn căn hộ nhận thông báo"
              rules={[{ required: true, message: 'Vui lòng chọn căn hộ' }]}
            >
              <Select
                placeholder="Chọn căn hộ"
                options={APARTMENTS_LIST.map((a) => ({
                  value: a.id,
                  label: `${a.maCanHo} (${a.tenToaNha}) — Chủ hộ: ${a.chuHo}${
                    a.conNo > 0 ? ` · Nợ ${a.conNo.toLocaleString('vi-VN')}đ` : ''
                  }`,
                }))}
              />
            </Form.Item>
          )}

          <Form.Item
            name="tieuDe"
            label="Tiêu đề thông báo"
            rules={[{message: 'Vui lòng nhập tiêu đề' }]}
          >
            <Input placeholder="VD: Thông báo thu phí dịch vụ kỳ KT-2026-12..." />
          </Form.Item>

          <Form.Item
            name="noiDung"
            label="Nội dung chi tiết"
            rules={[{message: 'Vui lòng nhập nội dung thông báo' }]}
          >
            <TextArea rows={4} placeholder="Nhập nội dung chi tiết thông báo hoặc nhắc hạn..." />
          </Form.Item>

          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsModalOpen(false)}>Hủy</Button>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SendOutlined />}
              style={{ backgroundColor: PRIMARY_COLOR }}
            >
              Phát hành thông báo
            </Button>
          </Space>
        </Form>
      </Modal>

      <Modal
        title="Chi tiết thông báo đã phát hành"
        open={Boolean(selectedNoti)}
        onCancel={() => setSelectedNoti(null)}
        footer={[
          <Button
            key="close"
            type="primary"
            style={{ backgroundColor: PRIMARY_COLOR }}
            onClick={() => setSelectedNoti(null)}
          >
            Đóng
          </Button>,
        ]}
        width={600}
      >
        {selectedNoti && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="Tiêu đề">{selectedNoti.tieuDe}</Descriptions.Item>
            <Descriptions.Item label="Phân loại">
              {selectedNoti.loaiThongBao === 'NHAC_NO_QUA_HAN' ? (
                <Tag color="red">Nhắc nợ quá hạn</Tag>
              ) : (
                <Tag color="green">Thông báo kỳ thu</Tag>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Kỳ thu">
              {selectedNoti.tenKy} ({selectedNoti.maKy})
            </Descriptions.Item>
            <Descriptions.Item label="Đối tượng nhận">{selectedNoti.doiTuongNhan}</Descriptions.Item>
            <Descriptions.Item label="Người gửi">{selectedNoti.nguoiGui}</Descriptions.Item>
            <Descriptions.Item label="Thời gian gửi">{selectedNoti.thoiGianGui}</Descriptions.Item>
            <Descriptions.Item label="Tình trạng đọc">
              {selectedNoti.soLuongDaDoc}/{selectedNoti.tongNguoiNhan} căn hộ đã xem
            </Descriptions.Item>
            <Descriptions.Item label="Nội dung">{selectedNoti.noiDung}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
