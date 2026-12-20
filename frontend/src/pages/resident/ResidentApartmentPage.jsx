import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  Descriptions,
  Tag,
  Select,
  Space,
  Typography,
  Empty,
  Alert,
  Row,
  Col,
  Spin,
  message,
} from 'antd';
import {
  HomeOutlined,
  BankOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import propertyApi from '../services/propertyApi';

const { Title, Text } = Typography;

const PRIMARY_GREEN = '#16332e';

const APT_STATUS_META = {
  OCCUPIED: { label: 'Đang ở', color: 'green' },
  VACANT: { label: 'Trống', color: 'default' },
  MAINTENANCE: { label: 'Đang sửa chữa', color: 'orange' },
};

const BUILDING_STATUS_META = {
  DANG_HOAT_DONG: { label: 'Đang hoạt động', color: 'green' },
  CHUA_HOAT_DONG: { label: 'Chưa hoạt động', color: 'default' },
  TAM_NGUNG: { label: 'Tạm ngưng', color: 'orange' },
  NGUNG_HOAT_DONG: { label: 'Ngưng hoạt động', color: 'red' },
};

const formatGrantedDate = (raw) => {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString('vi-VN');
};

export default function ResidentApartmentPage() {
  const [apartments, setApartments] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchMyApartments = async () => {
      setLoading(true);
      try {
        const res = await propertyApi.getApartments({ page: 1, size: 100 });
        const items = res?.data?.items || [];
        if (!isMounted) return;
        setApartments(items);
        setSelectedId((prev) => prev || items[0]?.id || items[0]?.apartmentId || null);
      } catch (err) {
        if (isMounted) {
          message.error(err?.message || 'Không tải được thông tin căn hộ của bạn');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchMyApartments();
    return () => {
      isMounted = false;
    };
  }, []);

  const currentApt = useMemo(
    () =>
      apartments.find((item) => (item.id || item.apartmentId) === selectedId) ||
      apartments[0] ||
      null,
    [apartments, selectedId]
  );

  const aptCode = currentApt?.code || currentApt?.apartmentCode || '—';
  const buildingInfo = currentApt?.building || {};

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, color: PRIMARY_GREEN }}>
            Thông tin Căn hộ của tôi
          </Title>
          <Text type="secondary">
            Tra cứu thông số kỹ thuật căn hộ và tòa nhà thuộc phạm vi tài khoản được cấp quyền
          </Text>
        </div>

        {apartments.length > 1 && (
          <Space>
            <Text strong>Chọn căn hộ:</Text>
            <Select
              value={currentApt?.id || currentApt?.apartmentId}
              onChange={setSelectedId}
              style={{ width: 260 }}
              options={apartments.map((a) => {
                const id = a.id || a.apartmentId;
                const code = a.code || a.apartmentCode;
                const bCode = a.building?.code || '';
                return {
                  value: id,
                  label: `${code}${bCode ? ` — ${bCode}` : ''} (${Number(a.area || 0).toFixed(1)} m²)`,
                };
              })}
            />
          </Space>
        )}
      </div>

      {loading ? (
        <Card style={{ textAlign: 'center', padding: '40px 0' }}>
          <Spin tip="Đang tải thông tin căn hộ..." />
        </Card>
      ) : !currentApt ? (
        <Card>
          <Empty description="Tài khoản của bạn hiện chưa được cấp quyền gắn với căn hộ nào. Vui lòng liên hệ Ban quản lý." />
        </Card>
      ) : (
        <>
          <Alert
            type="info"
            showIcon
            icon={<SafetyCertificateOutlined />}
            message={`Căn hộ ${aptCode} được cấp quyền truy cập từ ngày ${formatGrantedDate(currentApt.grantedAt)} (Chế độ chỉ xem)`}
            style={{ marginBottom: 16 }}
          />

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={14}>
              <Card
                size="small"
                title={
                  <Space>
                    <HomeOutlined style={{ color: PRIMARY_GREEN }} />
                    <span>Hồ sơ Căn hộ: {aptCode}</span>
                  </Space>
                }
                style={{ height: '100%' }}
              >
                <Descriptions
                  column={{ xs: 1, sm: 2 }}
                  bordered
                  size="small"
                  labelStyle={{ width: 150, fontWeight: 500 }}
                >
                  <Descriptions.Item label="Mã căn hộ">
                    <b>{aptCode}</b>
                  </Descriptions.Item>
                  <Descriptions.Item label="Vị trí tầng">
                    Tầng {currentApt.floor}
                  </Descriptions.Item>
                  <Descriptions.Item label="Diện tích thông thủy">
                    {Number(currentApt.area || 0).toFixed(1)} m²
                  </Descriptions.Item>
                  <Descriptions.Item label="Trạng thái sử dụng">
                    <Tag color={APT_STATUS_META[currentApt.status]?.color}>
                      {APT_STATUS_META[currentApt.status]?.label || currentApt.status}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Ngày cấp quyền" span={2}>
                    {formatGrantedDate(currentApt.grantedAt)}
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            </Col>

            <Col xs={24} lg={10}>
              <Card
                size="small"
                title={
                  <Space>
                    <BankOutlined style={{ color: PRIMARY_GREEN }} />
                    <span>Tòa nhà trực thuộc</span>
                  </Space>
                }
                style={{ height: '100%' }}
              >
                <Descriptions
                  column={1}
                  bordered
                  size="small"
                  labelStyle={{ width: 140, fontWeight: 500 }}
                >
                  <Descriptions.Item label="Mã tòa nhà">
                    <b>{buildingInfo.code || '—'}</b>
                  </Descriptions.Item>
                  <Descriptions.Item label="Tên tòa nhà">
                    {buildingInfo.name || '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Địa chỉ">
                    {buildingInfo.address || '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Trạng thái tòa nhà">
                    <Tag color={BUILDING_STATUS_META[buildingInfo.status]?.color}>
                      {BUILDING_STATUS_META[buildingInfo.status]?.label || buildingInfo.status || '—'}
                    </Tag>
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
}
