import api from '../../api/axiosClient';
import feeApi from '../../api/feeApi';
import propertyApi from '../../api/propertyApi';
import { loadPropertyOptions, toBatch } from '../../api/s08Notifications';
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
  const canSend = ['ADMIN', 'ACCOUNTANT', 'MANAGER'].includes(user?.role);
const canViewHistory = ['ADMIN', 'ACCOUNTANT'].includes(user?.role);
  const [notifications, setNotifications] = useState([]);
    const [selectedNoti, setSelectedNoti] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(false);
  const [stats, setStats] = useState({});
  const [periods, setPeriods] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedNoti, setSelectedNoti] = useState(null);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [revision, setRevision] = useState(0);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const scopeValue = Form.useWatch('phamViGui', form);
  const targetStatus = Form.useWatch('targetStatus', form);

    useEffect(() => {
    if (!canViewHistory || !selectedNoti?.id) {
      setDeliveries([]);
      return;
    }
    let active = true;
    setDeliveriesLoading(true);
    api
      .get(`/v1/notifications/${selectedNoti.id}/deliveries`, {
        params: { page: 1, size: 100 },
      })
      .then((res) => {
        if (!active) return;
        const rawItems = res?.data?.items || res?.data || [];
        setDeliveries(Array.isArray(rawItems) ? rawItems : []);
      })
      .catch((error) => {
        if (active) message.error(error?.message || 'Không tải được trạng thái gửi theo từng căn');
      })
      .finally(() => {
        if (active) setDeliveriesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canViewHistory, selectedNoti]);

  useEffect(() => {
    if (!canSend) return;
    let active = true;
    Promise.all([feeApi.getPeriods(), loadPropertyOptions(propertyApi.getBuildings), loadPropertyOptions(propertyApi.getApartments)])
      .then(([periodsResponse, buildingsResponse, apartmentsResponse]) => {
        if (!active) return;
        setPeriods(periodsResponse.data);
        setBuildings(buildingsResponse);
        setApartments(apartmentsResponse);
      }).catch((error) => { if (active) message.error(error.message); });
    return () => { active = false; };
  }, [canSend]);

  useEffect(() => {
    if (!canViewHistory) return;
    let active = true;
    setLoading(true);
    Promise.all([
      api.get('/v1/notifications', { params: { type: typeFilter === 'ALL' ? undefined : typeFilter, page, size: 8 } }),
      api.get('/v1/notifications/summary'),
    ]).then(([list, summaryResponse]) => {
      if (!active) return;
      setNotifications(list.data.items.map(toBatch));
      setTotal(list.data.pagination.totalItems);
      setStats(summaryResponse.data);
    }).catch((error) => { if (active) message.error(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [canViewHistory, typeFilter, page, revision]);

  useEffect(() => {
    if (!canSend) return;
    const rawDraft = localStorage.getItem('bm_noti_draft');
    if (!rawDraft) return;
    localStorage.removeItem('bm_noti_draft');
    try {
      const draft = JSON.parse(rawDraft);
      form.setFieldsValue({
        loaiThongBao: draft.loaiThongBao || 'THONG_BAO_KY_THU',
        targetStatus: draft.loaiThongBao === 'NHAC_NO_QUA_HAN' ? 'OVERDUE_ONLY' : 'UNPAID_ONLY',
        phamViGui: 'TOAN_CHUNG_CU',
        billingCycleId: draft.kyThuId ? String(draft.kyThuId) : undefined,
        tieuDe: draft.tieuDe,
        noiDung: draft.noiDung,
      });
      setIsModalOpen(true);
    } catch {
      // Ignore malformed drafts.
    }
  }, [canSend, form]);

  const summary = {
    totalSent: stats.batchCount || 0,
    overdueCount: stats.overdueBatchCount || 0,
    readPercent: stats.targetApartmentCount ? Math.round(100 * stats.readApartmentCount / stats.targetApartmentCount) : 0,
  };

  const handleCreateNotification = async (values) => {
    setSending(true);
    try {
      await api.post('/v1/notifications/billing', {
        billingCycleId: values.billingCycleId,
        channels: ['IN_APP'],
        type: values.loaiThongBao,
        targetStatus: values.targetStatus,
        buildingId: values.phamViGui === 'THEO_TOA_NHA' ? values.buildingId : undefined,
        apartmentId: values.phamViGui === 'CAN_HO_CU_THE' ? values.apartmentId : undefined,
        title: values.tieuDe?.trim() || undefined,
        message: values.noiDung?.trim() || undefined,
      });
      setIsModalOpen(false);
      form.resetFields();
      if (canViewHistory) {
        setPage(1);
        setTypeFilter('ALL');
        setRevision((value) => value + 1);
      }
      message.success('Đã gửi thông báo trong ứng dụng');
    } catch (error) {
      message.error(error.message);
    } finally {
      setSending(false);
    }
  };

  const openDetail = async (record) => {
    try {
      const { data } = await api.get('/v1/notifications/' + record.id);
      setSelectedNoti(toBatch(data));
    } catch (error) {
      message.error(error.message);
    }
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
        <Button size="small" icon={<EyeOutlined />} onClick={() => openDetail(record)}>
          Chi tiết
        </Button>
      ),
    },
  ];

  if (!canSend) return <Alert type="info" message="Mục thông báo dành cho quản trị viên và kế toán." />;
  const deliveryStatusMeta = {
    DA_GUI: { label: 'Đã gửi', color: 'green' },
    SENT: { label: 'Đã gửi', color: 'green' },
    DA_DOC: { label: 'Đã đọc', color: 'blue' },
    READ: { label: 'Đã đọc', color: 'blue' },
    CHO_GUI: { label: 'Chờ gửi', color: 'orange' },
    PENDING: { label: 'Chờ gửi', color: 'orange' },
    THAT_BAI: { label: 'Thất bại', color: 'red' },
    FAILED: { label: 'Thất bại', color: 'red' },
  };

  const deliveryColumns = [
    {
      title: 'Căn hộ',
      key: 'apartment',
      width: 110,
      render: (_, rec) => (
        <Text strong>{rec.apartmentCode || rec.maCanHo || rec.apartmentId || '—'}</Text>
      ),
    },
    {
      title: 'Người nhận',
      key: 'recipient',
      width: 170,
      render: (_, rec) =>
        rec.recipientName || rec.fullName || rec.destination || rec.diaChiNhan || 'Cư dân căn hộ',
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 120,
      render: (_, rec) => {
        const raw = rec.deliveryStatus || rec.status || rec.trangThaiGui || 'DA_GUI';
        const cfg = deliveryStatusMeta[raw] || { label: raw, color: 'default' };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    {
      title: 'Thời gian gửi',
      key: 'sentAt',
      width: 165,
      render: (_, rec) => rec.sentAt || rec.guiLuc || '—',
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
                   {canViewHistory && (
            <Select
              value={typeFilter}
              onChange={(value) => { setTypeFilter(value); setPage(1); }}
              style={{ width: 200 }}
              options={[
                { value: 'ALL', label: 'Tất cả loại thông báo' },
                { value: 'THONG_BAO_KY_THU', label: 'Thông báo kỳ thu' },
                { value: 'NHAC_NO_QUA_HAN', label: 'Nhắc nợ quá hạn' },
              ]}
            />
          )}
          {canSend && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              style={{ backgroundColor: PRIMARY_COLOR }}
              onClick={() => {
                form.setFieldsValue({
                  loaiThongBao: 'THONG_BAO_KY_THU',
                  targetStatus: 'UNPAID_ONLY',
                  phamViGui: 'TOAN_CHUNG_CU',
                  billingCycleId: undefined,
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
      {canViewHistory ? (
        <>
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
              dataSource={notifications}
              loading={loading}
              pagination={{ current: page, pageSize: 8, total, showSizeChanger: false, onChange: setPage }}
              scroll={{ x: 960 }}
            />
          </Card>
        </>
      ) : (
        canSend && (
          <Card
            title="Phát hành thông báo & Nhắc hạn thanh toán"
            style={{ borderTop: `3px solid ${PRIMARY_COLOR}` }}
          >
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
              message="Vai trò Quản lý (MANAGER) được quyền lập và phát hành thông báo tới cư dân. Lịch sử đối soát đã gửi chỉ hiển thị với Quản trị viên và Kế toán."
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              style={{ backgroundColor: PRIMARY_COLOR }}
              onClick={() => {
                form.setFieldsValue({
                  loaiThongBao: 'THONG_BAO_KY_THU',
                  targetStatus: 'UNPAID_ONLY',
                  phamViGui: 'TOAN_CHUNG_CU',
                  billingCycleId: undefined,
                  tieuDe: '',
                  noiDung: '',
                });
                setIsModalOpen(true);
              }}
            >
              Soạn & Gửi thông báo ngay
            </Button>
          </Card>
        )
      )}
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
                <Select options={[
                  { value: 'THONG_BAO_KY_THU', label: 'Thông báo kỳ thu' },
                  { value: 'NHAC_NO_QUA_HAN', label: 'Nhắc nợ quá hạn' },
                ]} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="billingCycleId"
                label="Kỳ thu / Đợt liên quan"
                rules={[{ required: true, message: 'Vui lòng chọn kỳ thu' }]}
              >
                <Select
                  options={periods.map((p) => ({
                    value: String(p.id),
                    label: `${p.name} (${p.code})`,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="targetStatus"
            label="Điều kiện công nợ"
            rules={[{ required: true, message: 'Vui lòng chọn điều kiện công nợ' }]}
          >
            <Select options={[
              { value: 'UNPAID_ONLY', label: 'Chỉ căn hộ còn dư nợ' },
              { value: 'OVERDUE_ONLY', label: 'Chỉ căn hộ đã quá hạn nộp' },
              { value: 'ALL', label: 'Tất cả căn hộ trong phạm vi' },
            ]} />
          </Form.Item>
          {targetStatus === 'OVERDUE_ONLY' && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 12 }}
              message="Chỉ gửi đến các căn hộ còn dư nợ sau hạn nộp của kỳ thu."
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
      options={buildings.map((b) => ({
        value: String(b.id || b.buildingId),
        label: `${b.name} (Mã ${b.code || b.buildingCode})`,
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
                options={apartments.map((a) => ({
                  value: String(a.id || a.apartmentId),
                  label: a.code || a.apartmentCode,
                }))}
              />
            </Form.Item>
          )}

          <Form.Item
            name="tieuDe"
            label="Tiêu đề thông báo"
            rules={[{ max: 180, message: 'Tiêu đề tối đa 180 ký tự' }]}
          >
            <Input placeholder="VD: Thông báo thu phí dịch vụ kỳ KT-2026-12..." />
          </Form.Item>

          <Form.Item
            name="noiDung"
            label="Nội dung chi tiết"
            rules={[{ max: 4000, message: 'Nội dung tối đa 4.000 ký tự' }]}
          >
            <TextArea rows={4} placeholder="Nhập nội dung chi tiết thông báo hoặc nhắc hạn..." />
          </Form.Item>

          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsModalOpen(false)}>Hủy</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={sending}
              icon={<SendOutlined />}
              style={{ backgroundColor: PRIMARY_COLOR }}
            >
              Phát hành thông báo
            </Button>
          </Space>
        </Form>
      </Modal>
      {canViewHistory && (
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
          <>
            <Descriptions bordered column={1} size="small" style={{ marginBottom: 16 }}>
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

            <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 8, color: PRIMARY_COLOR }}>
              Trạng thái gửi theo từng căn hộ
            </Typography.Title>
            <Table
              rowKey={(rec, idx) => String(rec.deliveryId || rec.id || `${rec.apartmentId}-${idx}`)}
              columns={deliveryColumns}
              dataSource={deliveries}
              loading={deliveriesLoading}
              size="small"
              pagination={{ pageSize: 5, showTotal: (t) => `Tổng ${t} lượt gửi` }}
              scroll={{ x: 660 }}
            />
          </>
        )}
      </Modal>
      )}
    </div>
  );
}
