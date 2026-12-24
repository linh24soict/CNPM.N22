import api from '../../api/axiosClient';
import propertyApi from '../../api/propertyApi';
import { loadPropertyOptions, toInboxItem } from '../../api/s08Notifications';
import React, { useState, useEffect } from 'react';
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
  message,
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

export default function ResidentNotificationsPage({ onNavigate }) {
  const [items, setItems] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [apartmentFilter, setApartmentFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [readFilter, setReadFilter] = useState('ALL');
  const [activeNoti, setActiveNoti] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    loadPropertyOptions(propertyApi.getApartments).then((options) => {
      if (active) setApartments(options);
    }).catch((error) => { if (active) message.error(error.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.get('/v1/me/notifications', { params: {
        apartmentId: apartmentFilter === 'ALL' ? undefined : apartmentFilter,
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        read: readFilter === 'ALL' ? undefined : readFilter === 'READ',
        page,
        size: 8,
      } }),
      api.get('/v1/me/notifications', { params: { read: false, size: 1 } }),
    ]).then(([inbox, unread]) => {
      if (!active) return;
      if (page > 1 && inbox.data.items.length === 0) {
        setPage(page - 1);
        return;
      }
      setItems(inbox.data.items.map(toInboxItem));
      setTotal(inbox.data.pagination.totalItems);
      setUnreadCount(unread.data.pagination.totalItems);
    }).catch((error) => { if (active) message.error(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [apartmentFilter, typeFilter, readFilter, page, revision]);

  const refreshInbox = () => {
    setPage(1);
    setRevision((value) => value + 1);
  };

  const handleOpenDetail = async (record) => {
    const path = '/v1/me/notifications/' + record.batchId;
    const options = { params: { apartmentId: record.canHoId } };
    try {
      const { data } = await api.get(path, options);
      const item = toInboxItem(data);
      setActiveNoti(item);
      if (!item.daDoc) {
        await api.patch(path + '/read', null, options);
        setRevision((value) => value + 1);
      }
    } catch (error) {
      message.error(error.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/v1/me/notifications/read-all');
      refreshInbox();
    } catch (error) {
      message.error(error.message);
    }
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
            onChange={(value) => { setApartmentFilter(value); setPage(1); }}
            style={{ width: 175 }}
            options={[
              { value: 'ALL', label: 'Tất cả căn hộ' },
              ...apartments.map((a) => ({
                value: String(a.id || a.apartmentId),
                label: `Căn hộ ${a.code || a.apartmentCode}`,
              })),
            ]}
          />
          <Select
            value={typeFilter}
            onChange={(value) => { setTypeFilter(value); setPage(1); }}
            style={{ width: 175 }}
            options={[
              { value: 'ALL', label: 'Tất cả phân loại' },
              { value: 'THONG_BAO_KY_THU', label: 'Thông báo kỳ thu' },
              { value: 'NHAC_NO_QUA_HAN', label: 'Nhắc nợ quá hạn' },
            ]}
          />
          <Select
            value={readFilter}
            onChange={(value) => { setReadFilter(value); setPage(1); }}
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
        {!loading && items.length === 0 ? (
          <Empty description="Không có thông báo nào phù hợp bộ lọc" />
        ) : (
          <List
            itemLayout="vertical"
            dataSource={items}
            rowKey='id'
            loading={loading}
            pagination={{ current: page, pageSize: 8, total, onChange: setPage, showSizeChanger: false }}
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
