import React, { useState, useMemo } from 'react';
import {
  Card,
  List,
  Tag,
  Typography,
  Space,
  Select,
  Button,
  Badge,
  Modal,
  Row,
  Col,
  Empty,
  Descriptions,
} from 'antd';
import {
  BellOutlined,
  WarningOutlined,
  CheckOutlined,
  CalendarOutlined,
  HomeOutlined,
} from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const RESIDENT_APARTMENTS = [
  { id: '1001', maCanHo: 'A-101', tenToaNha: 'Tòa A' },
  { id: '1003', maCanHo: 'B-205', tenToaNha: 'Tòa B' },
];

const INITIAL_RESIDENT_NOTIFICATIONS = [
  {
    id: '7001',
    canHoId: '1001',
    maCanHo: 'A-101',
    tieuDe: 'Thông báo thu phí dịch vụ & quản lý Kỳ tháng 12/2026 (KT-2026-12)',
    loaiThongBao: 'THONG_BAO_KY_THU',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    noiDung:
      'Kính gửi Quý cư dân căn hộ A-101, Ban Quản lý chung cư BlueMoon thông báo bảng kê phí dịch vụ (898.000 đ) và phí quản lý (599.000 đ) kỳ tháng 12/2026 đã được phát hành. Quý cư dân vui lòng kiểm tra tại mục "Khoản phải nộp & Công nợ" và hoàn tất thanh toán trước ngày 31/12/2026.',
    nguoiGui: 'Nguyễn Văn Quản Lý',
    thoiGianGui: '2026-12-01 08:30:00',
    daDoc: false,
  },
  {
    id: '7002',
    canHoId: '1003',
    maCanHo: 'B-205',
    tieuDe: 'Nhắc nợ quá hạn Kỳ thu phí tháng 12/2026 — Căn hộ B-205',
    loaiThongBao: 'NHAC_NO_QUA_HAN',
    kyThuId: '301',
    maKy: 'KT-2026-12',
    tenKy: 'Kỳ thu phí tháng 12/2026',
    noiDung:
      'Kính gửi Quý cư dân căn hộ B-205, khoản Phí dịch vụ chung cư kỳ KT-2026-12 với số tiền 1.155.000 đ hiện đang ở trạng thái Quá hạn. Quý cư dân vui lòng thực hiện chuyển khoản và tải biên lai tại mục "Gửi minh chứng thanh toán" trong thời gian sớm nhất.',
    nguoiGui: 'Trần Thị Kế Toán',
    thoiGianGui: '2026-12-20 09:15:00',
    daDoc: false,
  },
  {
    id: '7003',
    canHoId: '1001',
    maCanHo: 'A-101',
    tieuDe: 'Phát động Đợt vận động Quỹ Vì người nghèo & Biển đảo 2026 (DOT-2026-Q4)',
    loaiThongBao: 'THONG_BAO_KY_THU',
    kyThuId: '302',
    maKy: 'DOT-2026-Q4',
    tenKy: 'Đợt vận động Quỹ Vì người nghèo & Biển đảo 2026',
    noiDung:
      'Ban Quản Trị & Tổ dân phố phát động đợt đóng góp tự nguyện Quỹ Vì người nghèo & Biển đảo 2026 đến hết ngày 25/12/2026. Hộ gia đình có thể đăng ký mức đóng góp tùy tâm trực tiếp trên cổng cư dân.',
    nguoiGui: 'Nguyễn Văn Quản Lý',
    thoiGianGui: '2026-12-02 10:00:00',
    daDoc: true,
  },
  {
    id: '6905',
    canHoId: '1001',
    maCanHo: 'A-101',
    tieuDe: 'Xác nhận hoàn tất Kỳ thu phí tháng 11/2026 (KT-2026-11)',
    loaiThongBao: 'THONG_BAO_KY_THU',
    kyThuId: '300',
    maKy: 'KT-2026-11',
    tenKy: 'Kỳ thu phí tháng 11/2026',
    noiDung:
      'Cảm ơn Quý cư dân căn hộ A-101 đã hoàn tất thanh toán 898.000 đ cho kỳ thu phí tháng 11/2026. Biên nhận điện tử đã được lưu tại mục "Biên nhận & Lịch sử".',
    nguoiGui: 'Trần Thị Kế Toán',
    thoiGianGui: '2026-11-25 16:10:00',
    daDoc: true,
  },
];

export default function ResidentNotificationsPage({ onNavigate }) {
  const [items, setItems] = useState(INITIAL_RESIDENT_NOTIFICATIONS);
  const [apartmentFilter, setApartmentFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [readFilter, setReadFilter] = useState('ALL');
  const [activeNoti, setActiveNoti] = useState(null);

  const unreadCount = useMemo(() => items.filter((i) => !i.daDoc).length, [items]);

  const filteredList = useMemo(() => {
    return items.filter((item) => {
      const matchApt = apartmentFilter === 'ALL' || item.canHoId === apartmentFilter;
      const matchType = typeFilter === 'ALL' || item.loaiThongBao === typeFilter;
      const matchRead =
        readFilter === 'ALL' ||
        (readFilter === 'UNREAD' && !item.daDoc) ||
        (readFilter === 'READ' && item.daDoc);
      return matchApt && matchType && matchRead;
    });
  }, [items, apartmentFilter, typeFilter, readFilter]);

  const handleOpenDetail = (record) => {
    setActiveNoti(record);
    if (!record.daDoc) {
      setItems((prev) =>
        prev.map((item) => (item.id === record.id ? { ...item, daDoc: true } : item))
      );
    }
  };

  const handleMarkAllRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, daDoc: true })));
  };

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
          <Space align="center">
            <Title level={4} style={{ margin: 0, color: PRIMARY_COLOR }}>
              Thông báo từ Ban Quản Lý (US08)
            </Title>
            <Badge count={unreadCount} style={{ backgroundColor: '#cf1322' }} />
          </Space>
          <div>
            <Text type="secondary">
              Cập nhật thông báo kỳ thu phí định kỳ, đợt vận động đóng góp và nhắc hạn thanh toán cho căn hộ
            </Text>
          </div>
        </div>

        <Space wrap>
          <Select
            value={apartmentFilter}
            onChange={setApartmentFilter}
            style={{ width: 175 }}
            options={[
              { value: 'ALL', label: 'Tất cả căn hộ' },
              ...RESIDENT_APARTMENTS.map((a) => ({
                value: a.id,
                label: `Căn hộ ${a.maCanHo}`,
              })),
            ]}
          />
          <Select
            value={typeFilter}
            onChange={setTypeFilter}
            style={{ width: 175 }}
            options={[
              { value: 'ALL', label: 'Tất cả phân loại' },
              { value: 'THONG_BAO_KY_THU', label: 'Thông báo kỳ thu' },
              { value: 'NHAC_NO_QUA_HAN', label: 'Nhắc nợ quá hạn' },
            ]}
          />
          <Select
            value={readFilter}
            onChange={setReadFilter}
            style={{ width: 155 }}
            options={[
              { value: 'ALL', label: 'Tất cả trạng thái' },
              { value: 'UNREAD', label: 'Chưa đọc' },
              { value: 'READ', label: 'Đã đọc' },
            ]}
          />
          {unreadCount > 0 && (
            <Button icon={<CheckOutlined />} onClick={handleMarkAllRead}>
              Đánh dấu đã đọc hết
            </Button>
          )}
        </Space>
      </div>

      <Card>
        {filteredList.length === 0 ? (
          <Empty description="Không có thông báo nào phù hợp bộ lọc" />
        ) : (
          <List
            itemLayout="vertical"
            dataSource={filteredList}
            renderItem={(item) => (
              <List.Item
                onClick={() => handleOpenDetail(item)}
                style={{
                  cursor: 'pointer',
                  padding: '16px 20px',
                  marginBottom: 12,
                  borderRadius: 8,
                  backgroundColor: item.daDoc ? '#ffffff' : ACCENT_BG,
                  border: item.daDoc ? '1px solid #f0f0f0' : `1.5px solid ${PRIMARY_COLOR}`,
                }}
              >
                <Row justify="space-between" align="top" gutter={[12, 8]}>
                  <Col flex="auto">
                    <Space wrap style={{ marginBottom: 6 }}>
                      {!item.daDoc && <Badge status="processing" />}
                      <Tag icon={<HomeOutlined />}>Căn hộ {item.maCanHo}</Tag>
                      {item.loaiThongBao === 'NHAC_NO_QUA_HAN' ? (
                        <Tag icon={<WarningOutlined />} color="red">
                          Nhắc nợ quá hạn
                        </Tag>
                      ) : (
                        <Tag icon={<BellOutlined />} color="green">
                          Thông báo kỳ thu
                        </Tag>
                      )}
                      <Tag color="cyan">{item.maKy}</Tag>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        <CalendarOutlined /> {item.thoiGianGui}
                      </Text>
                    </Space>
                    <div>
                      <Text strong style={{ fontSize: 15, color: PRIMARY_COLOR }}>
                        {item.tieuDe}
                      </Text>
                    </div>
                    <Paragraph
                      ellipsis={{ rows: 2 }}
                      type="secondary"
                      style={{ marginTop: 4, marginBottom: 0 }}
                    >
                      {item.noiDung}
                    </Paragraph>
                  </Col>
                  <Col>
                    <Button size="small" style={{ color: PRIMARY_COLOR }}>
                      Xem chi tiết
                    </Button>
                  </Col>
                </Row>
              </List.Item>
            )}
          />
        )}
      </Card>

      <Modal
        title={
          <Space>
            <BellOutlined style={{ color: PRIMARY_COLOR }} />
            <span>Chi tiết thông báo từ Ban Quản Lý</span>
          </Space>
        }
        open={Boolean(activeNoti)}
        onCancel={() => setActiveNoti(null)}
        footer={[
  onNavigate && (
    <Button
      key="pay"
      onClick={() => {
        setActiveNoti(null);
        onNavigate('uc10-proof');
      }}
    >
      Đi tới Gửi minh chứng thanh toán
    </Button>
  ),
  <Button
    key="ok"
    type="primary"
    style={{ backgroundColor: PRIMARY_COLOR }}
    onClick={() => setActiveNoti(null)}
  >
    Đã hiểu
  </Button>,
]}
        width={620}
      >
        {activeNoti && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="Tiêu đề">
              <Text strong>{activeNoti.tieuDe}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Căn hộ áp dụng">
              <Tag icon={<HomeOutlined />}>{activeNoti.maCanHo}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Kỳ thu / Đợt">
              {activeNoti.tenKy} ({activeNoti.maKy})
            </Descriptions.Item>
            <Descriptions.Item label="Phân loại">
              {activeNoti.loaiThongBao === 'NHAC_NO_QUA_HAN' ? (
                <Tag color="red">Nhắc nợ quá hạn</Tag>
              ) : (
                <Tag color="green">Thông báo kỳ thu</Tag>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Người phát hành">{activeNoti.nguoiGui}</Descriptions.Item>
            <Descriptions.Item label="Thời gian gửi">{activeNoti.thoiGianGui}</Descriptions.Item>
            <Descriptions.Item label="Nội dung">
              <Paragraph style={{ whiteSpace: 'pre-line', marginBottom: 0 }}>
                {activeNoti.noiDung}
              </Paragraph>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
