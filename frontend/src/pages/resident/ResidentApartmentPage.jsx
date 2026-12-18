import React, { useState, useMemo } from 'react';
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
} from 'antd';
import {
  UserOutlined,
  TeamOutlined,
  HomeOutlined,
  BankOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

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

const MOCK_RESIDENT_PERSON = {
  id: '2001',
  fullName: 'Nguyễn Văn An',
  cccd: '001085012345',
  dateOfBirth: '1985-05-12',
  phone: '0901234567',
  email: 'an.nv@gmail.com',
};

const MOCK_RESIDENT_APARTMENTS = [
  {
    quyenCanHoId: '9001',
    ngayCapQuyen: '2023-04-16',
    canHo: {
      id: '1205',
      maCanHo: 'A-1205',
      tang: 12,
      dienTich: 85.5,
      trangThaiSuDung: 'OCCUPIED',
    },
    toaNha: {
      id: '1',
      maToaNha: 'Tòa A',
      tenToaNha: 'BlueMoon Tower 1',
      diaChi: 'Khu đô thị BlueMoon, Hà Nội',
      trangThai: 'DANG_HOAT_DONG',
    },
    hoGiaDinh: {
      id: '1042',
      maHoGiaDinh: 'Hộ GĐ-042',
      chuHoTen: 'Nguyễn Văn An',
      ngayLapHo: '2023-04-16',
      trangThaiHo: 'DANG_CU_TRU',
      thanhVien: [
        {
          id: '3001',
          caNhanId: '2001',
          hoTen: 'Nguyễn Văn An',
          cccd: '001085012345',
          ngaySinh: '1985-05-12',
          quanHeVoiChuHo: 'Chủ hộ',
          laChuHo: true,
          trangThaiCuTru: 'THUONG_TRU',
          ngayBatDau: '2023-04-16',
          ngayKetThuc: null,
        },
        {
          id: '3002',
          caNhanId: '2002',
          hoTen: 'Trần Thị Bình',
          cccd: '001188054321',
          ngaySinh: '1988-08-20',
          quanHeVoiChuHo: 'Vợ',
          laChuHo: false,
          trangThaiCuTru: 'THUONG_TRU',
          ngayBatDau: '2023-04-16',
          ngayKetThuc: null,
        },
        {
          id: '3003',
          caNhanId: '2003',
          hoTen: 'Nguyễn Minh Khôi',
          cccd: '001215009876',
          ngaySinh: '2015-03-10',
          quanHeVoiChuHo: 'Con',
          laChuHo: false,
          trangThaiCuTru: 'THUONG_TRU',
          ngayBatDau: '2023-04-16',
          ngayKetThuc: null,
        },
      ],
    },
  },
];

export default function ResidentApartmentPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'RESIDENT', username: 'resident.demo', fullName: 'Nguyễn Văn An' };
    } catch {
      return { role: 'RESIDENT', username: 'resident.demo', fullName: 'Nguyễn Văn An' };
    }
  }, [currentUser]);

  const [selectedApartmentId, setSelectedApartmentId] = useState(
    MOCK_RESIDENT_APARTMENTS[0]?.canHo.id || null
  );

  const currentRecord = useMemo(
    () =>
      MOCK_RESIDENT_APARTMENTS.find((item) => item.canHo.id === selectedApartmentId) ||
      MOCK_RESIDENT_APARTMENTS[0] ||
      null,
    [selectedApartmentId]
  );

  const memberColumns = [
    {
      title: 'Họ và tên',
      dataIndex: 'hoTen',
      key: 'hoTen',
      render: (text, record) => (
        <Space>
          <Text strong>{text}</Text>
          {record.laChuHo && <Tag color="gold">Chủ hộ</Tag>}
        </Space>
      ),
    },
    {
      title: 'Số CCCD',
      dataIndex: 'cccd',
      key: 'cccd',
      render: (val) => val || '—',
    },
    {
      title: 'Ngày sinh',
      dataIndex: 'ngaySinh',
      key: 'ngaySinh',
      render: (val) => (val ? dayjs(val).format('DD/MM/YYYY') : '—'),
    },
    {
      title: 'Quan hệ với chủ hộ',
      dataIndex: 'quanHeVoiChuHo',
      key: 'quanHeVoiChuHo',
    },
    {
      title: 'Trạng thái cư trú',
      dataIndex: 'trangThaiCuTru',
      key: 'trangThaiCuTru',
      render: (st, record) => {
        const meta = RESIDENCY_STATUS_META[st] || { label: st, color: 'default' };
        return (
          <Space direction="vertical" size={0}>
            <Tag color={meta.color}>{meta.label}</Tag>
            {record.ngayKetThuc && st !== 'THUONG_TRU' && (
              <Text type="secondary" style={{ fontSize: 11 }}>
                Đến: {dayjs(record.ngayKetThuc).format('DD/MM/YYYY')}
              </Text>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Ngày bắt đầu',
      dataIndex: 'ngayBatDau',
      key: 'ngayBatDau',
      render: (val) => (val ? dayjs(val).format('DD/MM/YYYY') : '—'),
    },
  ];

  if (!currentRecord) {
    return (
      <Card>
        <Empty description="Tài khoản của bạn hiện chưa được cấp quyền gắn với căn hộ nào. Vui lòng liên hệ Ban quản lý." />
      </Card>
    );
  }

  const aptMeta = APT_STATUS_META[currentRecord.canHo.trangThaiSuDung] || { label: 'Đang ở', color: 'green' };
  const bldMeta = BUILDING_STATUS_META[currentRecord.toaNha.trangThai] || { label: 'Đang hoạt động', color: 'green' };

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
            Tra cứu hồ sơ cá nhân, nhân khẩu trong hộ gia đình và thông tin kỹ thuật căn hộ được cấp quyền
          </Text>
        </div>

        {MOCK_RESIDENT_APARTMENTS.length > 1 && (
          <Select
            style={{ width: 220 }}
            value={selectedApartmentId}
            onChange={setSelectedApartmentId}
            options={MOCK_RESIDENT_APARTMENTS.map((item) => ({
              value: item.canHo.id,
              label: `Căn hộ ${item.canHo.maCanHo} (${item.toaNha.maToaNha})`,
            }))}
          />
        )}
      </div>

      <Alert
        type="info"
        showIcon
        icon={<InfoCircleOutlined />}
        style={{ marginBottom: 16 }}
        message={`Căn hộ ${currentRecord.canHo.maCanHo} được cấp quyền truy cập từ ngày ${dayjs(
          currentRecord.ngayCapQuyen
        ).format('DD/MM/YYYY')} (Chế độ chỉ xem — Liên hệ Ban Quản Lý khi cần cập nhật biến động cư trú)`}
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
            <Text strong>{user?.fullName || MOCK_RESIDENT_PERSON.fullName}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Số CCCD / Định danh">
            {MOCK_RESIDENT_PERSON.cccd}
          </Descriptions.Item>
          <Descriptions.Item label="Ngày sinh">
            {dayjs(MOCK_RESIDENT_PERSON.dateOfBirth).format('DD/MM/YYYY')}
          </Descriptions.Item>
          <Descriptions.Item label="Số điện thoại">
            {MOCK_RESIDENT_PERSON.phone}
          </Descriptions.Item>
          <Descriptions.Item label="Email" span={2}>
            {MOCK_RESIDENT_PERSON.email}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card
        style={{ marginBottom: 16 }}
        title={
          <Space>
            <TeamOutlined style={{ color: PRIMARY_COLOR }} />
            <span>
              Danh sách nhân khẩu trong hộ ({currentRecord.hoGiaDinh.maHoGiaDinh})
            </span>
          </Space>
        }
        extra={
          <Tag color="green">
            Tổng nhân khẩu: {currentRecord.hoGiaDinh.thanhVien.length} người
          </Tag>
        }
      >
        <Descriptions bordered size="small" column={{ xs: 1, sm: 3 }} style={{ marginBottom: 16 }}>
          <Descriptions.Item label="Mã hộ gia đình">
            <Text strong>{currentRecord.hoGiaDinh.maHoGiaDinh}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Chủ hộ">
            <Text strong style={{ color: PRIMARY_COLOR }}>
              {currentRecord.hoGiaDinh.chuHoTen}
            </Text>
          </Descriptions.Item>
          <Descriptions.Item label="Ngày lập hộ">
            {dayjs(currentRecord.hoGiaDinh.ngayLapHo).format('DD/MM/YYYY')}
          </Descriptions.Item>
        </Descriptions>

        <Table
          rowKey="id"
          size="small"
          columns={memberColumns}
          dataSource={currentRecord.hoGiaDinh.thanhVien}
          pagination={false}
          scroll={{ x: 680 }}
        />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <HomeOutlined style={{ color: PRIMARY_COLOR }} />
                <span>Hồ sơ Căn hộ: {currentRecord.canHo.maCanHo}</span>
              </Space>
            }
          >
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Mã căn hộ">
                <Text strong>{currentRecord.canHo.maCanHo}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Vị trí tầng">
                Tầng {currentRecord.canHo.tang}
              </Descriptions.Item>
              <Descriptions.Item label="Diện tích thông thủy">
                {Number(currentRecord.canHo.dienTich).toFixed(1)} m²
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái sử dụng">
                <Tag color={aptMeta.color}>{aptMeta.label}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Ngày cấp quyền" span={2}>
                {dayjs(currentRecord.ngayCapQuyen).format('DD/MM/YYYY')}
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
                <Text strong>{currentRecord.toaNha.maToaNha}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Tên tòa nhà">
                {currentRecord.toaNha.tenToaNha}
              </Descriptions.Item>
              <Descriptions.Item label="Địa chỉ" span={2}>
                {currentRecord.toaNha.diaChi || '—'}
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
