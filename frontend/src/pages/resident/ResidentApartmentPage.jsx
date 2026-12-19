import React, { useState, useMemo } from 'react';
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
} from 'antd';
import {
  HomeOutlined,
  BankOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';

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

// Dữ liệu mẫu khớp QUYEN_CAN_HO + CAN_HO + TOA_NHA
const MOCK_RESIDENT_APARTMENTS = [
  {
    idCanHo: '102',
    maCanHo: 'A-1205',
    soTang: 12,
    dienTich: 85.5,
    trangThaiCanHo: 'OCCUPIED',
    capLuc: '16/04/2023',
    toaNha: {
      maToa: 'Tòa A',
      tenToa: 'BlueMoon Tower 1',
      diaChi: 'Khu đô thị BlueMoon, Hà Nội',
      trangThai: 'DANG_HOAT_DONG',
    },
  },
];

export default function ResidentApartmentPage() {
  const [apartments] = useState(MOCK_RESIDENT_APARTMENTS);
  const [selectedId, setSelectedId] = useState(
    MOCK_RESIDENT_APARTMENTS[0]?.idCanHo || null
  );

  const currentApt = useMemo(
    () => apartments.find((item) => item.idCanHo === selectedId) || null,
    [apartments, selectedId]
  );

  return (
    <div>
      {/* Header + Bộ chọn căn hộ nếu cư dân có nhiều căn được cấp quyền */}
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
              value={selectedId}
              onChange={setSelectedId}
              style={{ width: 250 }}
              options={apartments.map((a) => ({
                value: a.idCanHo,
                label: `${a.maCanHo} — ${a.toaNha.maToa} (${a.dienTich} m²)`,
              }))}
            />
          </Space>
        )}
      </div>

      {!currentApt ? (
        <Card>
          <Empty description="Tài khoản của bạn hiện chưa được cấp quyền gắn với căn hộ nào. Vui lòng liên hệ Ban quản lý." />
        </Card>
      ) : (
        <>
          <Alert
            type="info"
            showIcon
            icon={<SafetyCertificateOutlined />}
            message={`Căn hộ ${currentApt.maCanHo} được cấp quyền truy cập từ ngày ${currentApt.capLuc} (Chế độ chỉ xem)`}
            style={{ marginBottom: 16 }}
          />

          <Row gutter={[16, 16]}>
            {/* Card 1: Thông số Căn hộ (Bảng CAN_HO) */}
            <Col xs={24} lg={14}>
              <Card
                size="small"
                title={
                  <Space>
                    <HomeOutlined style={{ color: PRIMARY_GREEN }} />
                    <span>Hồ sơ Căn hộ: {currentApt.maCanHo}</span>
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
                    <b>{currentApt.maCanHo}</b>
                  </Descriptions.Item>
                  <Descriptions.Item label="Vị trí tầng">
                    Tầng {currentApt.soTang}
                  </Descriptions.Item>
                  <Descriptions.Item label="Diện tích thông thủy">
                    {Number(currentApt.dienTich).toFixed(1)} m²
                  </Descriptions.Item>
                  <Descriptions.Item label="Trạng thái sử dụng">
                    <Tag color={APT_STATUS_META[currentApt.trangThaiCanHo]?.color}>
                      {APT_STATUS_META[currentApt.trangThaiCanHo]?.label}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Ngày cấp quyền" span={2}>
                    {currentApt.capLuc}
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            </Col>

            {/* Card 2: Thông tin Tòa nhà trực thuộc (Bảng TOA_NHA) */}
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
                    <b>{currentApt.toaNha.maToa}</b>
                  </Descriptions.Item>
                  <Descriptions.Item label="Tên tòa nhà">
                    {currentApt.toaNha.tenToa}
                  </Descriptions.Item>
                  <Descriptions.Item label="Địa chỉ">
                    {currentApt.toaNha.diaChi || '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Trạng thái tòa nhà">
                    <Tag color={BUILDING_STATUS_META[currentApt.toaNha.trangThai]?.color}>
                      {BUILDING_STATUS_META[currentApt.toaNha.trangThai]?.label}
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
