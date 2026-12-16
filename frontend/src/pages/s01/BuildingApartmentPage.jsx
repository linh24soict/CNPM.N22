import React, { useState, useMemo } from 'react';
import {
  Row,
  Col,
  Card,
  Table,
  Button,
  Input,
  InputNumber,
  Select,
  Tag,
  Space,
  Typography,
  Form,
  Modal,
  Alert,
  Popconfirm,
  message,
} from 'antd';
import {
  SearchOutlined,
  PlusOutlined,
  BankOutlined,
  EyeOutlined,
  DeleteOutlined,
  EditOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

const BUILDING_STATUS_META = {
  DANG_HOAT_DONG: { label: 'Đang hoạt động', color: 'green' },
  CHUA_HOAT_DONG: { label: 'Chưa hoạt động', color: 'default' },
  TAM_NGUNG: { label: 'Tạm ngưng', color: 'orange' },
  NGUNG_HOAT_DONG: { label: 'Ngưng hoạt động', color: 'red' },
};

const INITIAL_BUILDINGS = [
  { id: '1', code: 'Tòa A', name: 'BlueMoon Tower 1', address: 'Khu đô thị BlueMoon, Hà Nội', status: 'DANG_HOAT_DONG' },
  { id: '2', code: 'Tòa B', name: 'BlueMoon Tower 2', address: 'Khu đô thị BlueMoon, Hà Nội', status: 'DANG_HOAT_DONG' },
  { id: '3', code: 'Tòa C', name: 'BlueMoon Tower 3', address: 'Phân khu phía Nam - BlueMoon', status: 'CHUA_HOAT_DONG' },
];

const INITIAL_APARTMENTS = [
  { id: '1', buildingId: '1', floor: 5, code: 'A-0502', area: 72.0, status: 'OCCUPIED' },
  { id: '2', buildingId: '1', floor: 9, code: 'A-0903', area: 65.0, status: 'OCCUPIED' },
  { id: '3', buildingId: '1', floor: 12, code: 'A-1201', area: 95.5, status: 'MAINTENANCE' },
  { id: '4', buildingId: '2', floor: 12, code: 'B-1204', area: 88.0, status: 'VACANT' },
  { id: '5', buildingId: '2', floor: 15, code: 'B-1501', area: 72.0, status: 'VACANT' },
  { id: '6', buildingId: '2', floor: 18, code: 'B-1802', area: 88.0, status: 'OCCUPIED' },
];

const STATUS_META = {
  OCCUPIED: { label: 'Đang ở', color: 'green' },
  MAINTENANCE: { label: 'Đang sửa chữa', color: 'orange' },
  VACANT: { label: 'Trống', color: 'default' },
};

export default function BuildingApartmentPage({ currentUser }) {
  const role = currentUser?.role || JSON.parse(localStorage.getItem('bm_user') || '{}')?.role || 'ADMIN';
  const canEdit = role === 'ADMIN' || role === 'MANAGER';

  const [buildings, setBuildings] = useState(INITIAL_BUILDINGS);
  const [apartments, setApartments] = useState(INITIAL_APARTMENTS);

  // Bộ lọc
  const [searchText, setSearchText] = useState('');
  const [filterBuilding, setFilterBuilding] = useState('ALL');
  const [filterFloor, setFilterFloor] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Panel phải: 'EDIT' (Hồ sơ căn hộ) hoặc 'CREATE' (Thêm căn hộ mới)
  const [panelMode, setPanelMode] = useState('EDIT');
  const [selectedAptId, setSelectedAptId] = useState(INITIAL_APARTMENTS[1]?.id || null);
  const [aptForm] = Form.useForm();

  // Modal Quản lý Tòa nhà
  const [buildingModalOpen, setBuildingModalOpen] = useState(false);
  const [buildingMode, setBuildingMode] = useState('EDIT'); // 'EDIT' | 'CREATE'
  const [selectedBldId, setSelectedBldId] = useState(INITIAL_BUILDINGS[0]?.id || null);
  const [bldForm] = Form.useForm();

  const selectedApt = useMemo(
    () => apartments.find((a) => a.id === selectedAptId) || null,
    [apartments, selectedAptId]
  );

  const selectedBld = useMemo(
    () => buildings.find((b) => b.id === selectedBldId) || null,
    [buildings, selectedBldId]
  );

  // Đồng bộ form căn hộ khi chọn dòng hoặc đổi chế độ
  React.useEffect(() => {
    if (panelMode === 'EDIT' && selectedApt) {
      aptForm.setFieldsValue(selectedApt);
    } else if (panelMode === 'CREATE') {
      aptForm.resetFields();
      aptForm.setFieldsValue({ status: 'VACANT' });
    }
  }, [panelMode, selectedApt, aptForm]);

  // Đồng bộ form tòa nhà trong Modal
  React.useEffect(() => {
    if (!buildingModalOpen) return;
    if (buildingMode === 'EDIT' && selectedBld) {
      bldForm.setFieldsValue({
        ...selectedBld,
        status: selectedBld.status || 'DANG_HOAT_DONG',
      });
    } else if (buildingMode === 'CREATE') {
      bldForm.resetFields();
      bldForm.setFieldsValue({ status: 'CHUA_HOAT_DONG' });
    }
  }, [buildingModalOpen, buildingMode, selectedBld, bldForm]);

  const floorOptions = useMemo(() => {
    const floors = Array.from(new Set(apartments.map((a) => a.floor))).sort((a, b) => a - b);
    return [{ value: 'ALL', label: 'Tầng: Tất cả tầng' }, ...floors.map((f) => ({ value: f, label: `Tầng ${f}` }))];
  }, [apartments]);

  const filteredApartments = useMemo(() => {
    return apartments.filter((apt) => {
      const matchSearch = apt.code.toLowerCase().includes(searchText.trim().toLowerCase());
      const matchBld = filterBuilding === 'ALL' || apt.buildingId === filterBuilding;
      const matchFloor = filterFloor === 'ALL' || apt.floor === filterFloor;
      const matchStatus = filterStatus === 'ALL' || apt.status === filterStatus;
      return matchSearch && matchBld && matchFloor && matchStatus;
    });
  }, [apartments, searchText, filterBuilding, filterFloor, filterStatus]);

  const resetFilters = () => {
    setSearchText('');
    setFilterBuilding('ALL');
    setFilterFloor('ALL');
    setFilterStatus('ALL');
  };

  // Xử lý Lưu / Tạo Căn hộ (kèm ràng buộc với trạng thái tòa nhà)
  const handleSaveApartment = (values) => {
    const targetBld = buildings.find((b) => b.id === values.buildingId);
    if (!targetBld) {
      message.error('Tòa nhà được chọn không hợp lệ!');
      return;
    }

    if (targetBld.status === 'NGUNG_HOAT_DONG') {
      message.error(`${targetBld.code} đang Ngưng hoạt động, không thể thêm mới hoặc chỉnh sửa căn hộ!`);
      return;
    }

    if (
      (targetBld.status === 'CHUA_HOAT_DONG' || targetBld.status === 'TAM_NGUNG') &&
      values.status === 'OCCUPIED'
    ) {
      message.error(
        `${targetBld.code} đang ở trạng thái "${BUILDING_STATUS_META[targetBld.status]?.label}", không thể đặt căn hộ là "Đang ở"!`
      );
      return;
    }

    const normalizedCode = values.code.trim().toUpperCase();
    const isDuplicate = apartments.some(
      (a) =>
        a.buildingId === values.buildingId &&
        a.code.toUpperCase() === normalizedCode &&
        (panelMode === 'CREATE' || a.id !== selectedAptId)
    );
    if (isDuplicate) {
      message.error(`Mã căn hộ ${normalizedCode} đã tồn tại trong tòa nhà này!`);
      return;
    }

    if (panelMode === 'CREATE') {
      const newApt = {
        id: String(Date.now()),
        ...values,
        code: normalizedCode,
      };
      setApartments((prev) => [newApt, ...prev]);
      setSelectedAptId(newApt.id);
      setPanelMode('EDIT');
      message.success(`Đã tạo căn hộ ${newApt.code}`);
    } else if (selectedApt) {
      setApartments((prev) =>
        prev.map((a) => (a.id === selectedApt.id ? { ...a, ...values, code: normalizedCode } : a))
      );
      message.success(`Đã cập nhật hồ sơ căn hộ ${normalizedCode}`);
    }
  };

  const handleDeleteApartment = () => {
    if (!selectedApt) return;
    const targetBld = buildings.find((b) => b.id === selectedApt.buildingId);
    if (targetBld?.status === 'NGUNG_HOAT_DONG') {
      message.error(`${targetBld.code} đang Ngưng hoạt động (khóa lịch sử), không thể xóa căn hộ!`);
      return;
    }
    if (selectedApt.status !== 'VACANT') {
      message.warning('Chỉ nên xóa căn hộ đang ở trạng thái Trống và chưa phát sinh hồ sơ/hóa đơn!');
      return;
    }
    const remaining = apartments.filter((a) => a.id !== selectedApt.id);
    setApartments(remaining);
    setSelectedAptId(remaining[0]?.id || null);
    message.success(`Đã xóa căn hộ ${selectedApt.code}`);
  };

  // Xử lý Lưu / Tạo Tòa nhà trong Modal (kèm ràng buộc với căn hộ bên trong)
  const handleSaveBuilding = (values) => {
    const normalizedCode = values.code.trim();
    const isDup = buildings.some(
      (b) =>
        b.code.toLowerCase() === normalizedCode.toLowerCase() &&
        (buildingMode === 'CREATE' || b.id !== selectedBldId)
    );
    if (isDup) {
      message.error(`Mã tòa nhà "${normalizedCode}" đã tồn tại!`);
      return;
    }

    if (
      buildingMode === 'EDIT' &&
      selectedBld &&
      (values.status === 'NGUNG_HOAT_DONG' || values.status === 'CHUA_HOAT_DONG')
    ) {
      const hasOccupiedApt = apartments.some(
        (a) => a.buildingId === selectedBld.id && a.status === 'OCCUPIED'
      );
      if (hasOccupiedApt) {
        message.error(
          `Không thể chuyển ${normalizedCode} sang trạng thái "${BUILDING_STATUS_META[values.status]?.label}" vì vẫn còn căn hộ đang có người ở!`
        );
        return;
      }
    }

    if (buildingMode === 'CREATE') {
      const newBld = {
        id: String(Date.now()),
        ...values,
        code: normalizedCode,
        status: values.status || 'CHUA_HOAT_DONG',
      };
      setBuildings((prev) => [...prev, newBld]);
      setSelectedBldId(newBld.id);
      setBuildingMode('EDIT');
      message.success(`Đã thêm ${newBld.code}`);
    } else if (selectedBld) {
      setBuildings((prev) =>
        prev.map((b) =>
          b.id === selectedBld.id
            ? {
                ...b,
                ...values,
                code: normalizedCode,
                status: values.status || b.status || 'DANG_HOAT_DONG',
              }
            : b
        )
      );
      message.success(`Đã cập nhật thông tin ${normalizedCode}`);
    }
  };

  const handleDeleteBuilding = () => {
    if (!selectedBld) return;
    const count = apartments.filter((a) => a.buildingId === selectedBld.id).length;
    if (count > 0) {
      message.error(`Không thể xóa ${selectedBld.code} vì đang có ${count} căn hộ trực thuộc!`);
      return;
    }
    const remaining = buildings.filter((b) => b.id !== selectedBld.id);
    setBuildings(remaining);
    setSelectedBldId(remaining[0]?.id || null);
    message.success(`Đã xóa ${selectedBld.code}`);
  };

  const aptColumns = [
    {
      title: 'Mã căn hộ',
      dataIndex: 'code',
      key: 'code',
      render: (text) => <b>{text}</b>,
    },
    {
      title: 'Tòa nhà',
      dataIndex: 'buildingId',
      key: 'buildingId',
      render: (bId) => buildings.find((b) => b.id === bId)?.code || '—',
    },
    {
      title: 'Tầng',
      dataIndex: 'floor',
      key: 'floor',
      render: (f) => `Tầng ${f}`,
    },
    {
      title: 'Diện tích',
      dataIndex: 'area',
      key: 'area',
      render: (area) => `${Number(area).toFixed(1)} m²`,
    },
    {
      title: 'Trạng thái sử dụng',
      dataIndex: 'status',
      key: 'status',
      render: (st) => <Tag color={STATUS_META[st]?.color}>{STATUS_META[st]?.label}</Tag>,
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_, record) => (
        <Button
          size="small"
          icon={<EyeOutlined />}
          onClick={() => {
            setSelectedAptId(record.id);
            setPanelMode('EDIT');
          }}
        >
          Xem
        </Button>
      ),
    },
  ];

  const bldColumns = [
    { title: 'Mã tòa', dataIndex: 'code', key: 'code', render: (t) => <b>{t}</b> },
    { title: 'Tên tòa nhà', dataIndex: 'name', key: 'name' },
    { title: 'Địa chỉ', dataIndex: 'address', key: 'address' },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (st) => {
        const info = BUILDING_STATUS_META[st] || BUILDING_STATUS_META.DANG_HOAT_DONG;
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: 'Số căn hộ',
      key: 'aptCount',
      render: (_, record) => {
        const cnt = apartments.filter((a) => a.buildingId === record.id).length;
        return `${cnt} căn`;
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_, record) => (
        <Button
          size="small"
          type={selectedBldId === record.id && buildingMode === 'EDIT' ? 'primary' : 'default'}
          style={
            selectedBldId === record.id && buildingMode === 'EDIT'
              ? { background: '#16332e', borderColor: '#16332e' }
              : {}
          }
          icon={<EyeOutlined />}
          onClick={() => {
            setSelectedBldId(record.id);
            setBuildingMode('EDIT');
          }}
        >
          Chọn
        </Button>
      ),
    },
  ];

  const selectedBldAptCount = selectedBld
    ? apartments.filter((a) => a.buildingId === selectedBld.id).length
    : 0;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Tòa nhà & Căn hộ</Title>
          <Text type="secondary">Thiết lập, cập nhật và tra cứu danh sách tòa nhà, tầng, căn hộ và trạng thái sử dụng</Text>
        </div>
        <Space>
          <Button icon={<BankOutlined />} onClick={() => { setBuildingMode('EDIT'); setBuildingModalOpen(true); }}>
            Quản lý tòa nhà
          </Button>
          {canEdit && (
            <Button type="primary" icon={<PlusOutlined />} style={{ background: '#16332e', borderColor: '#16332e' }} onClick={() => setPanelMode('CREATE')}>
              Thêm căn hộ mới
            </Button>
          )}
        </Space>
      </div>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input placeholder="Tìm theo mã căn hộ (VD: A-0903)" prefix={<SearchOutlined />} value={searchText} onChange={(e) => setSearchText(e.target.value)} style={{ width: 230 }} allowClear />
          <Select value={filterBuilding} onChange={setFilterBuilding} style={{ width: 170 }} options={[{ value: 'ALL', label: 'Tòa nhà: Tất cả' }, ...buildings.map((b) => ({ value: b.id, label: b.code }))]} />
          <Select value={filterFloor} onChange={setFilterFloor} style={{ width: 170 }} options={floorOptions} />
          <Select value={filterStatus} onChange={setFilterStatus} style={{ width: 190 }} options={[{ value: 'ALL', label: 'Trạng thái: Tất cả' }, { value: 'OCCUPIED', label: 'Đang ở' }, { value: 'VACANT', label: 'Trống' }, { value: 'MAINTENANCE', label: 'Đang sửa chữa' }]} />
          <Button onClick={resetFilters}>Đặt lại</Button>
        </Space>
      </Card>

      <Row gutter={16}>
        <Col xs={24} lg={15}>
          <Card title={`Danh sách căn hộ (${filteredApartments.length})`} size="small">
            <Table rowKey="id" columns={aptColumns} dataSource={filteredApartments} pagination={{ pageSize: 6 }} size="middle" onRow={(r) => ({ onClick: () => { setSelectedAptId(r.id); setPanelMode('EDIT'); }, style: { cursor: 'pointer', background: r.id === selectedAptId && panelMode === 'EDIT' ? '#e6f4ea' : undefined } })} />
          </Card>
        </Col>

        <Col xs={24} lg={9}>
          <Card
            size="small"
            title={panelMode === 'CREATE' ? 'Thêm căn hộ mới' : `Hồ sơ căn hộ: ${selectedApt?.code || ''}`}
          >
            {!canEdit && <Alert type="info" showIcon message="Chế độ chỉ xem (Read-only)" style={{ marginBottom: 12 }} />}
            <Form form={aptForm} layout="vertical" onFinish={handleSaveApartment} disabled={!canEdit}>
              <Form.Item name="buildingId" label="Tòa nhà trực thuộc" rules={[{ required: true, message: 'Vui lòng chọn tòa nhà' }]}>
                <Select placeholder="Chọn tòa nhà" options={buildings.map((b) => ({ value: b.id, label: `${b.code} - ${b.name}` }))} />
              </Form.Item>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item name="floor" label="Tầng" rules={[{ required: true, message: 'Nhập số tầng' }]}>
                    <InputNumber min={1} max={100} style={{ width: '100%' }} placeholder="VD: 9" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="code" label="Mã căn hộ" rules={[{ required: true, whitespace: true, message: 'Nhập mã căn hộ' }]}>
                    <Input placeholder="VD: A-0903" />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item name="area" label="Diện tích (m²)" rules={[{ required: true, message: 'Nhập diện tích' }]}>
                    <InputNumber min={10} max={1000} step={0.5} style={{ width: '100%' }} placeholder="65.0" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="status" label="Trạng thái sử dụng" rules={[{ required: true, message: 'Chọn trạng thái' }]}>
                    <Select options={[{ value: 'VACANT', label: 'Trống' }, { value: 'OCCUPIED', label: 'Đang ở' }, { value: 'MAINTENANCE', label: 'Đang sửa chữa' }]} />
                  </Form.Item>
                </Col>
              </Row>

              {canEdit && (
                <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                  {panelMode === 'EDIT' && selectedApt ? (
                    <Popconfirm title="Xóa căn hộ trống này?" onConfirm={handleDeleteApartment} okText="Xóa" cancelText="Hủy">
                      <Button danger icon={<DeleteOutlined />}>Xóa căn hộ</Button>
                    </Popconfirm>
                  ) : (
                    <Button onClick={() => setPanelMode('EDIT')}>Hủy tạo</Button>
                  )}
                  <Button type="primary" htmlType="submit" icon={<EditOutlined />} style={{ background: '#16332e', borderColor: '#16332e' }}>
                    {panelMode === 'CREATE' ? 'Tạo căn hộ' : 'Lưu cập nhật'}
                  </Button>
                </Space>
              )}
            </Form>
          </Card>
        </Col>
      </Row>

      <Modal
        title="Quản lý Danh mục Tòa nhà"
        open={buildingModalOpen}
        onCancel={() => setBuildingModalOpen(false)}
        footer={null}
        width={960}
      >
        <Row gutter={16} style={{ marginTop: 12 }}>
          <Col xs={24} md={14}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text strong>Danh sách tòa nhà ({buildings.length})</Text>
              {canEdit && (
                <Button size="small" type="primary" icon={<PlusOutlined />} style={{ background: '#16332e', borderColor: '#16332e' }} onClick={() => setBuildingMode('CREATE')}>
                  Thêm tòa mới
                </Button>
              )}
            </div>
            <Table rowKey="id" columns={bldColumns} dataSource={buildings} pagination={false} size="small" />
          </Col>
          <Col xs={24} md={10}>
            <Card size="small" title={buildingMode === 'CREATE' ? 'Thêm tòa nhà mới' : `Chi tiết: ${selectedBld?.code || ''}`}>
              <Form form={bldForm} layout="vertical" onFinish={handleSaveBuilding} disabled={!canEdit}>
                <Form.Item name="code" label="Mã tòa nhà" rules={[{ required: true, whitespace: true, message: 'Nhập mã tòa' }]}>
                  <Input placeholder="VD: Tòa D" maxLength={20} />
                </Form.Item>
                <Form.Item name="name" label="Tên tòa nhà" rules={[{ required: true, whitespace: true, message: 'Nhập tên tòa' }]}>
                  <Input placeholder="VD: BlueMoon Tower 4" maxLength={100} />
                </Form.Item>
                <Form.Item name="address" label="Địa chỉ">
                  <Input placeholder="Nhập địa chỉ tòa nhà" maxLength={255} />
                </Form.Item>
                <Form.Item
                  name="status"
                  label="Trạng thái hoạt động"
                  rules={[{ required: true, message: 'Vui lòng chọn trạng thái hoạt động' }]}
                >
                  <Select
                    options={[
                      { value: 'DANG_HOAT_DONG', label: 'Đang hoạt động' },
                      { value: 'CHUA_HOAT_DONG', label: 'Chưa hoạt động' },
                      { value: 'TAM_NGUNG', label: 'Tạm ngưng' },
                      { value: 'NGUNG_HOAT_DONG', label: 'Ngưng hoạt động' },
                    ]}
                  />
                </Form.Item>
                {buildingMode === 'EDIT' && selectedBld && (
                  <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
                    Số căn hộ trực thuộc: <b>{selectedBldAptCount} căn</b>
                  </Text>
                )}
                {canEdit && (
                  <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                    {buildingMode === 'EDIT' && selectedBld ? (
                      <Popconfirm title="Xóa tòa nhà này?" onConfirm={handleDeleteBuilding} okText="Xóa" cancelText="Hủy">
                        <Button danger size="small" icon={<DeleteOutlined />}>Xóa tòa</Button>
                      </Popconfirm>
                    ) : (
                      <Button size="small" onClick={() => setBuildingMode('EDIT')}>Hủy</Button>
                    )}
                    <Button type="primary" size="small" htmlType="submit" style={{ background: '#16332e', borderColor: '#16332e' }}>
                      {buildingMode === 'CREATE' ? 'Tạo tòa nhà' : 'Lưu thay đổi'}
                    </Button>
                  </Space>
                )}
              </Form>
            </Card>
          </Col>
        </Row>
      </Modal>
    </div>
  );
}
