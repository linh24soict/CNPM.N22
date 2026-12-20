import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
import propertyApi from '../services/propertyApi';

const { Title, Text } = Typography;

const BUILDING_STATUS_META = {
  DANG_HOAT_DONG: { label: 'Đang hoạt động', color: 'green' },
  CHUA_HOAT_DONG: { label: 'Chưa hoạt động', color: 'default' },
  TAM_NGUNG: { label: 'Tạm ngưng', color: 'orange' },
  NGUNG_HOAT_DONG: { label: 'Ngưng hoạt động', color: 'red' },
};

const STATUS_META = {
  OCCUPIED: { label: 'Đang ở', color: 'green' },
  MAINTENANCE: { label: 'Đang sửa chữa', color: 'orange' },
  VACANT: { label: 'Trống', color: 'default' },
};

export default function BuildingApartmentPage({ currentUser }) {
  const role = currentUser?.role || JSON.parse(localStorage.getItem('bm_user') || '{}')?.role || 'ADMIN';
  const canEdit = role === 'ADMIN' || role === 'MANAGER';
  const canDelete = role === 'ADMIN';

  const [buildings, setBuildings] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [filterBuilding, setFilterBuilding] = useState('ALL');
  const [filterFloor, setFilterFloor] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [panelMode, setPanelMode] = useState('EDIT');
  const [selectedAptId, setSelectedAptId] = useState(null);
  const [aptForm] = Form.useForm();

  const [buildingModalOpen, setBuildingModalOpen] = useState(false);
  const [buildingMode, setBuildingMode] = useState('EDIT');
  const [selectedBldId, setSelectedBldId] = useState(null);
  const [bldForm] = Form.useForm();

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [bldRes, aptRes] = await Promise.all([
        propertyApi.getBuildings({ page: 1, size: 100 }),
        propertyApi.getApartments({ page: 1, size: 100 }),
      ]);
      const bldItems = (bldRes?.data?.items || []).map((b) => ({
        ...b,
        id: b.id || b.buildingId,
        code: b.code || b.buildingCode,
      }));
      const aptItems = (aptRes?.data?.items || []).map((a) => ({
        ...a,
        id: a.id || a.apartmentId,
        code: a.code || a.apartmentCode,
        buildingId: a.buildingId || a.building?.id || a.building?.buildingId,
      }));
      setBuildings(bldItems);
      setApartments(aptItems);
      setSelectedBldId((prev) => (prev && bldItems.some((b) => b.id === prev) ? prev : bldItems[0]?.id || null));
      setSelectedAptId((prev) => (prev && aptItems.some((a) => a.id === prev) ? prev : aptItems[0]?.id || null));
    } catch (err) {
      message.error(err?.message || 'Không tải được dữ liệu tòa nhà và căn hộ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const selectedApt = useMemo(
    () => apartments.find((a) => a.id === selectedAptId) || null,
    [apartments, selectedAptId]
  );

  const selectedBld = useMemo(
    () => buildings.find((b) => b.id === selectedBldId) || null,
    [buildings, selectedBldId]
  );

  React.useEffect(() => {
    if (panelMode === 'EDIT' && selectedApt) {
      aptForm.setFieldsValue(selectedApt);
    } else if (panelMode === 'CREATE') {
      aptForm.resetFields();
      aptForm.setFieldsValue({ status: 'VACANT' });
    }
  }, [panelMode, selectedApt, aptForm]);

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
      const matchSearch = (apt.code || '').toLowerCase().includes(searchText.trim().toLowerCase());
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

  const handleSaveApartment = async (values) => {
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
    const payload = {
      buildingId: values.buildingId,
      apartmentCode: normalizedCode,
      floor: Number(values.floor),
      area: Number(values.area),
      status: values.status,
    };

    setSubmitting(true);
    try {
      if (panelMode === 'CREATE') {
        const res = await propertyApi.createApartment(payload);
        const createdId = res?.data?.id || res?.data?.apartmentId;
        message.success(`Đã tạo căn hộ ${normalizedCode}`);
        await fetchAllData();
        if (createdId) setSelectedAptId(createdId);
        setPanelMode('EDIT');
      } else if (selectedApt) {
        await propertyApi.updateApartment(selectedApt.id, payload);
        message.success(`Đã cập nhật hồ sơ căn hộ ${normalizedCode}`);
        await fetchAllData();
      }
    } catch (err) {
      message.error(err?.message || 'Thao tác lưu căn hộ thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteApartment = async () => {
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

    setSubmitting(true);
    try {
      await propertyApi.deleteApartment(selectedApt.id);
      message.success(`Đã xóa căn hộ ${selectedApt.code}`);
      setSelectedAptId(null);
      await fetchAllData();
    } catch (err) {
      message.error(err?.message || 'Không thể xóa căn hộ này');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveBuilding = async (values) => {
    const normalizedCode = values.code.trim();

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

    const payload = {
      buildingCode: normalizedCode,
      name: values.name.trim(),
      address: values.address?.trim() || '',
      status: values.status || 'CHUA_HOAT_DONG',
    };

    setSubmitting(true);
    try {
      if (buildingMode === 'CREATE') {
        const res = await propertyApi.createBuilding(payload);
        const createdId = res?.data?.id || res?.data?.buildingId;
        message.success(`Đã thêm ${normalizedCode}`);
        await fetchAllData();
        if (createdId) setSelectedBldId(createdId);
        setBuildingMode('EDIT');
      } else if (selectedBld) {
        await propertyApi.updateBuilding(selectedBld.id, payload);
        message.success(`Đã cập nhật thông tin ${normalizedCode}`);
        await fetchAllData();
      }
    } catch (err) {
      message.error(err?.message || 'Thao tác lưu tòa nhà thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBuilding = async () => {
    if (!selectedBld) return;
    const count = apartments.filter((a) => a.buildingId === selectedBld.id).length;
    if (count > 0) {
      message.error(`Không thể xóa ${selectedBld.code} vì đang có ${count} căn hộ trực thuộc!`);
      return;
    }

    setSubmitting(true);
    try {
      await propertyApi.deleteBuilding(selectedBld.id);
      message.success(`Đã xóa ${selectedBld.code}`);
      setSelectedBldId(null);
      await fetchAllData();
    } catch (err) {
      message.error(err?.message || 'Không thể xóa tòa nhà này');
    } finally {
      setSubmitting(false);
    }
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
      render: (bId, record) => record.building?.code || buildings.find((b) => b.id === bId)?.code || '—',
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
      render: (area) => `${Number(area || 0).toFixed(1)} m²`,
    },
    {
      title: 'Trạng thái sử dụng',
      dataIndex: 'status',
      key: 'status',
      render: (st) => <Tag color={STATUS_META[st]?.color}>{STATUS_META[st]?.label || st}</Tag>,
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
            <Table
              rowKey="id"
              loading={loading}
              columns={aptColumns}
              dataSource={filteredApartments}
              pagination={{ pageSize: 6 }}
              size="middle"
              onRow={(r) => ({
                onClick: () => {
                  setSelectedAptId(r.id);
                  setPanelMode('EDIT');
                },
                style: {
                  cursor: 'pointer',
                  background: r.id === selectedAptId && panelMode === 'EDIT' ? '#e6f4ea' : undefined,
                },
              })}
            />
          </Card>
        </Col>

        <Col xs={24} lg={9}>
          <Card
            size="small"
            title={panelMode === 'CREATE' ? 'Thêm căn hộ mới' : `Hồ sơ căn hộ: ${selectedApt?.code || ''}`}
          >
            {!canEdit && <Alert type="info" showIcon message="Chế độ chỉ xem (Read-only)" style={{ marginBottom: 12 }} />}
            <Form form={aptForm} layout="vertical" onFinish={handleSaveApartment} disabled={!canEdit || submitting}>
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
                  {canDelete && panelMode === 'EDIT' && selectedApt ? (
                    <Popconfirm title="Xóa căn hộ trống này?" onConfirm={handleDeleteApartment} okText="Xóa" cancelText="Hủy">
                      <Button danger loading={submitting} icon={<DeleteOutlined />}>Xóa căn hộ</Button>
                    </Popconfirm>
                  ) : panelMode === 'CREATE' ? (
                    <Button onClick={() => setPanelMode('EDIT')}>Hủy tạo</Button>
                  ) : <span />}
                  <Button type="primary" htmlType="submit" loading={submitting} icon={<EditOutlined />} style={{ background: '#16332e', borderColor: '#16332e' }}>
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
            <Table rowKey="id" loading={loading} columns={bldColumns} dataSource={buildings} pagination={false} size="small" />
          </Col>
          <Col xs={24} md={10}>
            <Card size="small" title={buildingMode === 'CREATE' ? 'Thêm tòa nhà mới' : `Chi tiết: ${selectedBld?.code || ''}`}>
              <Form form={bldForm} layout="vertical" onFinish={handleSaveBuilding} disabled={!canEdit || submitting}>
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
                    {canDelete && buildingMode === 'EDIT' && selectedBld ? (
                      <Popconfirm title="Xóa tòa nhà này?" onConfirm={handleDeleteBuilding} okText="Xóa" cancelText="Hủy">
                        <Button danger size="small" loading={submitting} icon={<DeleteOutlined />}>Xóa tòa</Button>
                      </Popconfirm>
                    ) : buildingMode === 'CREATE' ? (
                      <Button size="small" onClick={() => setBuildingMode('EDIT')}>Hủy</Button>
                    ) : <span />}
                    <Button type="primary" size="small" htmlType="submit" loading={submitting} style={{ background: '#16332e', borderColor: '#16332e' }}>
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
