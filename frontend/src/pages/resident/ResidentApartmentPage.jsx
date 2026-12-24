import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  Descriptions,
  Table,
  Tag,
  Typography,
  Space,
  Row,
  Col,
  Select,
  Alert,
  Empty,
  Spin,
  message,
} from 'antd';
import {
  UserOutlined,
  TeamOutlined,
  HomeOutlined,
  BankOutlined,
  InfoCircleOutlined,
  CarOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import propertyApi from '../../api/propertyApi';
import residencyApi from '../../api/residencyApi';
import parkingApi from '../../api/parkingApi';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';

const RESIDENCY_STATUS_META = {
  THUONG_TRU: { label: 'Thường trú', color: 'green' },
  TAM_TRU: { label: 'Tạm trú', color: 'blue' },
  TAM_VANG: { label: 'Tạm vắng', color: 'orange' },
  DA_CHUYEN_DI: { label: 'Đã chuyển đi', color: 'default' },
};

const APT_STATUS_META = {
  OCCUPIED: { label: 'Đang ở', color: 'green' },
  DANG_O: { label: 'Đang ở', color: 'green' },
  VACANT: { label: 'Trống', color: 'default' },
  MAINTENANCE: { label: 'Đang sửa chữa', color: 'orange' },
};

const BUILDING_STATUS_META = {
  DANG_HOAT_DONG: { label: 'Đang hoạt động', color: 'green' },
  HOAT_DONG: { label: 'Đang hoạt động', color: 'green' },
  CHUA_HOAT_DONG: { label: 'Chưa hoạt động', color: 'default' },
  TAM_NGUNG: { label: 'Tạm ngưng', color: 'orange' },
  NGUNG_HOAT_DONG: { label: 'Ngưng hoạt động', color: 'red' },
};

const formatDate = (raw) => {
  if (!raw) return '—';
  const d = dayjs(raw);
  return d.isValid() ? d.format('DD/MM/YYYY') : String(raw);
};

const formatVND = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;

export default function ResidentApartmentPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'RESIDENT' };
    } catch {
      return { role: 'RESIDENT' };
    }
  }, [currentUser]);

  const [apartments, setApartments] = useState([]);
  const [selectedApartmentId, setSelectedApartmentId] = useState(null);
  const [apartmentDetail, setApartmentDetail] = useState(null);
  const [profile, setProfile] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [vehicleLoading, setVehicleLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      setLoading(true);
      try {
        const aptPromise = propertyApi.getApartments({ page: 1, size: 100 });
        const profilePromise = user?.personId
          ? residencyApi.getResidentById(user.personId).catch(() => null)
          : Promise.resolve(null);

        const [aptRes, profileRes] = await Promise.all([aptPromise, profilePromise]);
        if (!isMounted) return;

        const items = (aptRes?.data?.items || []).map((a) => ({
          ...a,
          id: String(a.id || a.apartmentId),
          code: a.code || a.apartmentCode,
        }));
        setApartments(items);
        setSelectedApartmentId((prev) =>
          prev && items.some((a) => a.id === prev) ? prev : items[0]?.id || null
        );
        if (profileRes?.data) {
          setProfile(profileRes.data);
        }
      } catch (err) {
        if (isMounted) {
          message.error(err?.message || 'Không tải được thông tin căn hộ của bạn');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchInitial();
    return () => {
      isMounted = false;
    };
  }, [user?.personId]);

  useEffect(() => {
    if (!selectedApartmentId) {
      setApartmentDetail(null);
      return;
    }
    let isMounted = true;
    const fetchDetail = async () => {
      setDetailLoading(true);
      try {
        const res = await propertyApi.getApartmentById(selectedApartmentId);
        if (isMounted) {
          setApartmentDetail(res?.data || null);
        }
      } catch {
        if (isMounted) setApartmentDetail(null);
      } finally {
        if (isMounted) setDetailLoading(false);
      }
    };
    fetchDetail();
    return () => {
      isMounted = false;
    };
  }, [selectedApartmentId]);

  useEffect(() => {
    if (!selectedApartmentId || !parkingApi.getMyParkingRegistrations) {
      setVehicles([]);
      return;
    }
    let isMounted = true;
    const fetchVehicles = async () => {
      setVehicleLoading(true);
      try {
        const res = await parkingApi.getMyParkingRegistrations({
          apartmentId: selectedApartmentId,
        });
        if (!isMounted) return;
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.items)
          ? res.data.items
          : [];
        setVehicles(
          list.map((v) => ({
            id: String(v.id ?? v.idDangKy),
            plate: v.plate ?? v.bienSo ?? '—',
            vehicleTypeCode: v.vehicleTypeCode ?? v.maLoaiXe ?? '',
            vehicleTypeName: v.vehicleTypeName ?? v.tenLoaiXe ?? '—',
            description: v.description ?? v.moTa ?? '—',
            unitPrice: Number(
              v.unitPrice ?? v.donGia ?? (v.vehicleTypeCode === 'O_TO' ? 1200000 : 70000)
            ),
            startDate: v.startDate ?? v.tuNgay ?? null,
            endDate: v.endDate ?? v.denNgay ?? null,
          }))
        );
      } catch {
        if (isMounted) setVehicles([]);
      } finally {
        if (isMounted) setVehicleLoading(false);
      }
    };
    fetchVehicles();
    return () => {
      isMounted = false;
    };
  }, [selectedApartmentId]);

  const currentApt = useMemo(
    () =>
      apartments.find((item) => item.id === selectedApartmentId) ||
      apartments[0] ||
      null,
    [apartments, selectedApartmentId]
  );

  const residentsInApartment = useMemo(() => {
    const list = apartmentDetail?.residents || [];
    return list.map((r) => ({
      id: String(r.residentId ?? r.id),
      fullName: r.fullName || '—',
      relationship: r.relationship || 'Thành viên',
      phone: r.phone || '—',
      isHead:
        (r.relationship || '').toLowerCase() === 'chủ hộ' ||
        (r.relationship || '').toUpperCase() === 'SELF',
    }));
  }, [apartmentDetail]);

  const memberColumns = [
    {
      title: 'Họ và tên',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (text, record) => (
        <Space>
          <Text strong>{text}</Text>
          {record.isHead && <Tag color="gold">Chủ hộ</Tag>}
        </Space>
      ),
    },
    {
      title: 'Quan hệ với chủ hộ',
      dataIndex: 'relationship',
      key: 'relationship',
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phone',
      key: 'phone',
      render: (val) => val || '—',
    },
  ];

  const vehicleColumns = [
    {
      title: 'Biển số xe',
      dataIndex: 'plate',
      key: 'plate',
      width: 150,
      render: (plate) => (
        <Tag color="geekblue" style={{ fontWeight: 700, fontSize: 13 }}>
          {plate}
        </Tag>
      ),
    },
    {
      title: 'Loại phương tiện',
      dataIndex: 'vehicleTypeName',
      key: 'vehicleTypeName',
      render: (val) => <Text strong>{val}</Text>,
    },
    {
      title: 'Mô tả xe',
      dataIndex: 'description',
      key: 'description',
      render: (val) => val || '—',
    },
    {
      title: 'Đơn giá tháng',
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      align: 'right',
      render: (val) => (
        <Text strong style={{ color: '#2e7d32' }}>
          {formatVND(val)}
        </Text>
      ),
    },
    {
      title: 'Hiệu lực gửi xe',
      key: 'dates',
      render: (_, rec) =>
        `${formatDate(rec.startDate)} → ${rec.endDate ? formatDate(rec.endDate) : 'Đang hiệu lực'}`,
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 130,
      render: (_, rec) => {
        const isActive = !rec.endDate || dayjs(rec.endDate).isAfter(dayjs(), 'day');
        return isActive ? (
          <Tag icon={<CheckCircleOutlined />} color="success">
            Đang gửi
          </Tag>
        ) : (
          <Tag color="default">Đã kết thúc</Tag>
        );
      },
    },
  ];

  if (loading) {
    return (
      <Card style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size="large" />
      </Card>
    );
  }

  if (!currentApt) {
    return (
      <Card>
        <Empty description="Tài khoản của bạn hiện chưa được cấp quyền gắn với căn hộ nào. Vui lòng liên hệ Ban quản lý." />
      </Card>
    );
  }

  const aptCode = currentApt.code || currentApt.apartmentCode || '—';
  const buildingInfo = currentApt.building || {};
  const aptMeta = APT_STATUS_META[currentApt.status] || {
    label: currentApt.status || '—',
    color: 'default',
  };
  const bldMeta = BUILDING_STATUS_META[buildingInfo.status] || {
    label: buildingInfo.status || 'Đang hoạt động',
    color: 'green',
  };
  const profileStatusMeta = profile?.residencyStatus
    ? RESIDENCY_STATUS_META[profile.residencyStatus] || {
        label: profile.residencyStatus,
        color: 'default',
      }
    : null;

  const activeVehicleCount = vehicles.filter(
    (v) => !v.endDate || dayjs(v.endDate).isAfter(dayjs(), 'day')
  ).length;

  return (
    <div>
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
          <Title level={3} style={{ margin: 0, color: '#111827' }}>
            Thông tin Căn hộ của tôi & Hồ sơ cá nhân
          </Title>
          <Text type="secondary">
            Tra cứu hồ sơ cá nhân, nhân khẩu trong hộ gia đình, phương tiện gửi xe và thông tin kỹ thuật căn hộ
          </Text>
        </div>

        {apartments.length > 1 && (
          <Select
            style={{ width: 240 }}
            value={currentApt.id}
            onChange={setSelectedApartmentId}
            options={apartments.map((item) => ({
              value: item.id,
              label: `Căn hộ ${item.code}${item.building?.code ? ` (${item.building.code})` : ''}`,
            }))}
          />
        )}
      </div>

      <Alert
        type="info"
        showIcon
        icon={<InfoCircleOutlined />}
        style={{ marginBottom: 16 }}
        message={`Căn hộ ${aptCode} được cấp quyền truy cập từ ngày ${formatDate(
          currentApt.grantedAt
        )} (Chế độ chỉ xem — Liên hệ Ban Quản Lý khi cần cập nhật biến động cư trú hoặc thẻ xe)`}
      />

      <Card
        style={{ marginBottom: 16 }}
        title={
          <Space>
            <UserOutlined style={{ color: PRIMARY_COLOR }} />
            <span>Hồ sơ cá nhân của tôi</span>
          </Space>
        }
      >
        <Descriptions bordered size="small" column={{ xs: 1, sm: 2, md: 3 }}>
          <Descriptions.Item label="Họ và tên">
            <Text strong>{profile?.fullName || user?.fullName || '—'}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Số CCCD / Định danh">
            {profile?.nationalId || '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Ngày sinh">
            {formatDate(profile?.dateOfBirth)}
          </Descriptions.Item>
          <Descriptions.Item label="Số điện thoại">
            {profile?.phone || user?.phone || '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Email">
            {profile?.email || user?.email || '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Trạng thái cư trú">
            {profileStatusMeta ? (
              <Tag color={profileStatusMeta.color}>{profileStatusMeta.label}</Tag>
            ) : (
              '—'
            )}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card
        style={{ marginBottom: 16 }}
        title={
          <Space>
            <TeamOutlined style={{ color: PRIMARY_COLOR }} />
            <span>Danh sách nhân khẩu trong hộ ({aptCode})</span>
          </Space>
        }
        extra={<Tag color="green">Tổng nhân khẩu: {residentsInApartment.length} người</Tag>}
      >
        <Spin spinning={detailLoading}>
          <Table
            rowKey="id"
            size="small"
            columns={memberColumns}
            dataSource={residentsInApartment}
            pagination={false}
            locale={{ emptyText: 'Chưa có dữ liệu nhân khẩu đang cư trú tại căn hộ này' }}
            scroll={{ x: 520 }}
          />
        </Spin>
      </Card>

      <Card
        style={{ marginBottom: 16 }}
        title={
          <Space>
            <CarOutlined style={{ color: PRIMARY_COLOR }} />
            <span>Phương tiện gửi xe đã đăng ký ({aptCode})</span>
          </Space>
        }
        extra={<Tag color="blue">Đang gửi: {activeVehicleCount} xe</Tag>}
      >
        <Spin spinning={vehicleLoading}>
          <Table
            rowKey="id"
            size="small"
            columns={vehicleColumns}
            dataSource={vehicles}
            pagination={false}
            locale={{ emptyText: 'Căn hộ hiện chưa đăng ký phương tiện gửi xe nào' }}
            scroll={{ x: 760 }}
          />
        </Spin>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <HomeOutlined style={{ color: PRIMARY_COLOR }} />
                <span>Hồ sơ Căn hộ: {aptCode}</span>
              </Space>
            }
          >
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Mã căn hộ">
                <Text strong>{aptCode}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Vị trí tầng">
                {currentApt.floor != null ? `Tầng ${currentApt.floor}` : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Diện tích thông thủy">
                {currentApt.area != null ? `${Number(currentApt.area).toFixed(1)} m²` : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái sử dụng">
                <Tag color={aptMeta.color}>{aptMeta.label}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Ngày cấp quyền" span={2}>
                {formatDate(currentApt.grantedAt)}
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <BankOutlined style={{ color: PRIMARY_COLOR }} />
                <span>Tòa nhà trực thuộc</span>
              </Space>
            }
          >
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Mã tòa nhà">
                <Text strong>{buildingInfo.code || currentApt.buildingCode || '—'}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Tên tòa nhà">
                {buildingInfo.name || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Địa chỉ" span={2}>
                {buildingInfo.address || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái tòa nhà" span={2}>
                <Tag color={bldMeta.color}>{bldMeta.label}</Tag>
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
