import React, { useState } from 'react';
import {
  Table,
  Button,
  Tag,
  Space,
  Modal,
  Form,
  Input,
  Select,
  Typography,
  message,
  Popconfirm,
} from 'antd';
import { PlusOutlined, KeyOutlined, LockOutlined, UnlockOutlined, EditOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

// Dữ liệu mẫu lấy từ CA_NHAN và CAN_HO (TV4 sẽ nối API thật ở Phiên 3)
const MOCK_PERSONS = [
  { id: 101, label: 'Nguyễn Văn A (CCCD: 001090001111)', defaultAptIds: [1] },
  { id: 102, label: 'Trần Thị B (CCCD: 001092002222)', defaultAptIds: [] },
  { id: 103, label: 'Lê Hoàng C (CCCD: 001088003333)', defaultAptIds: [] },
  { id: 104, label: 'Phạm Minh D (CCCD: 001095004444)', defaultAptIds: [2] },
];

const MOCK_APARTMENTS = [
  { id: 1, label: 'Căn hộ A-101' },
  { id: 2, label: 'Căn hộ A-102' },
  { id: 3, label: 'Căn hộ B-205' },
];

const INITIAL_USERS = [
  { id: 1, username: 'admin', personId: null, personName: 'Tài khoản hệ thống', role: 'ADMIN', apartmentIds: ['A-101'], active: true },
  { id: 2, username: 'manager', personId: 103, personName: 'Lê Hoàng C', role: 'MANAGER', apartmentIds: ['A-102'], active: true },
  { id: 3, username: 'accountant', personId: 102, personName: 'Trần Thị B', role: 'ACCOUNTANT', apartmentIds: ['A-103'], active: true },
  { id: 4, username: 'resident', personId: 101, personName: 'Nguyễn Văn A', role: 'RESIDENT', apartmentIds:['1'], active: true },
];

const ROLE_COLORS = {
  ADMIN: 'red',
  MANAGER: 'green',
  ACCOUNTANT: 'blue',
  RESIDENT: 'default',
};

export default function UserManagementPage() {
  const [users, setUsers] = useState(INITIAL_USERS);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form] = Form.useForm();
  const selectedRole = Form.useWatch('role', form);

  const openCreateModal = () => {
    setEditingUser(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingUser(record);
    form.setFieldsValue(record);
    setModalOpen(true);
  };

  // Tự động gợi ý căn hộ đang cư trú khi chọn Cá nhân
  const handlePersonChange = (personId) => {
    const person = MOCK_PERSONS.find((p) => p.id === personId);
    if (person && person.defaultAptIds.length > 0 && form.getFieldValue('role') === 'RESIDENT') {
      form.setFieldsValue({ apartmentIds: person.defaultAptIds });
    }
  };

  const handleSave = (values) => {
    const matchedPerson = MOCK_PERSONS.find((p) => p.id === values.personId);
    const personName = matchedPerson ? matchedPerson.label.split(' (')[0] : 'Tài khoản hệ thống';
    const apartmentIds = values.role === 'RESIDENT' ? values.apartmentIds || [] : [];

    if (editingUser) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id
            ? { ...u, personId: values.personId || null, personName, role: values.role, apartmentIds }
            : u
        )
      );
      message.success(`Đã cập nhật phân quyền & căn hộ cho ${editingUser.username}`);
    } else {
      const newUser = {
        id: Date.now(),
        username: values.username.trim(),
        personId: values.personId || null,
        personName,
        role: values.role,
        apartmentIds,
        active: true,
      };
      setUsers((prev) => [...prev, newUser]);
      message.success(`Đã tạo tài khoản ${newUser.username}`);
    }
    setModalOpen(false);
  };

  const toggleStatus = (record) => {
    setUsers((prev) => prev.map((u) => (u.id === record.id ? { ...u, active: !u.active } : u)));
    message.info(`Đã ${record.active ? 'khóa' : 'mở khóa'} tài khoản ${record.username}`);
  };

  const handleResetPassword = (record) => {
    message.success(`Đã đặt lại mật khẩu mặc định (123456) cho tài khoản ${record.username}`);
  };

  // Danh sách cá nhân chưa có tài khoản (chống trùng khóa UQ id_ca_nhan)
  const availablePersons = MOCK_PERSONS.map((p) => {
    const isTaken = users.some((u) => u.personId === p.id && (!editingUser || u.id !== editingUser.id));
    return { value: p.id, label: isTaken ? `${p.label} [Đã có TK]` : p.label, disabled: isTaken };
  });

  const columns = [
    { title: 'Tên đăng nhập', dataIndex: 'username', key: 'username', render: (text) => <b>{text}</b> },
    { title: 'Cá nhân liên kết', dataIndex: 'personName', key: 'personName' },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      render: (role) => <Tag color={ROLE_COLORS[role]}>{role}</Tag>,
    },
    {
      title: 'Quyền căn hộ',
      dataIndex: 'apartmentIds',
      key: 'apartmentIds',
      render: (ids, record) => {
        if (record.role !== 'RESIDENT') return <Text type="secondary">Toàn khu</Text>;
        if (!ids || ids.length === 0) return <Tag color="warning">Đã thu hồi / Chưa gán</Tag>;
        return ids.map((id) => {
          const apt = MOCK_APARTMENTS.find((a) => a.id === id);
          return <Tag key={id} color="cyan">{apt ? apt.label : `ID:${id}`}</Tag>;
        });
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'active',
      key: 'active',
      render: (active) => (
        <Tag color={active ? 'success' : 'error'}>{active ? 'Hoạt động' : 'Đã khóa'}</Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
            Phân quyền
          </Button>
          <Popconfirm
            title="Cấp lại mật khẩu mặc định (123456) cho tài khoản này?"
            onConfirm={() => handleResetPassword(record)}
            okText="Đồng ý"
            cancelText="Hủy"
          >
            <Button size="small" icon={<KeyOutlined />}>
              Reset MK
            </Button>
          </Popconfirm>
          <Button
            size="small"
            danger={record.active}
            icon={record.active ? <LockOutlined /> : <UnlockOutlined />}
            onClick={() => toggleStatus(record)}
          >
            {record.active ? 'Khóa' : 'Mở khóa'}
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>
            Quản lý Tài khoản & Phân quyền (UC18)
          </Title>
          <Text type="secondary">Gắn hồ sơ cá nhân, phân vai trò và cấp/thu hồi quyền căn hộ khi biến động cư trú</Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={openCreateModal}
          style={{ background: '#16332e', borderColor: '#16332e' }}
        >
          Thêm tài khoản
        </Button>
      </div>

      <Table rowKey="id" columns={columns} dataSource={users} pagination={{ pageSize: 8 }} bordered />

      <Modal
        title={editingUser ? `Phân quyền & Căn hộ: ${editingUser.username}` : 'Tạo tài khoản mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        okText="Lưu lại"
        cancelText="Hủy"
        okButtonProps={{ style: { background: '#16332e', borderColor: '#16332e' } }}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          {!editingUser && (
            <Form.Item
              name="username"
              label="Tên đăng nhập"
              rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}
            >
              <Input placeholder="VD: cudan_a102" />
            </Form.Item>
          )}

          <Form.Item
            name="role"
            label="Vai trò hệ thống (VAI_TRO)"
            rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
          >
            <Select
              placeholder="Chọn vai trò phân quyền"
              options={[
                { value: 'ADMIN', label: 'ADMIN (Quản trị hệ thống)' },
                { value: 'MANAGER', label: 'MANAGER (Ban Quản Lý)' },
                { value: 'ACCOUNTANT', label: 'ACCOUNTANT (Kế Toán)' },
                { value: 'RESIDENT', label: 'RESIDENT (Cư Dân)' },
              ]}
            />
          </Form.Item>

          <Form.Item
            name="personId"
            label="Cá nhân liên kết (CA_NHAN — tạo trước ở Hồ sơ cư trú)"
            rules={[
              {
                required: selectedRole === 'RESIDENT',
                message: 'Tài khoản Cư dân bắt buộc phải gắn với một hồ sơ cá nhân!',
              },
            ]}
          >
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              onChange={handlePersonChange}
              placeholder="Chọn cá nhân (có thể để trống nếu là Admin kỹ thuật)"
              options={availablePersons}
            />
          </Form.Item>

          {selectedRole === 'RESIDENT' && (
            <Form.Item
              name="apartmentIds"
              label="Căn hộ cấp quyền (QUYEN_CAN_HO — bỏ chọn để thu hồi khi chuyển đi)"
              rules={!editingUser ? [{ required: true, message: 'Vui lòng chọn ít nhất 1 căn hộ cho cư dân' }] : []}
            >
              <Select
                mode="multiple"
                allowClear
                placeholder="Chọn căn hộ cư dân được phép theo dõi & nộp phí"
                options={MOCK_APARTMENTS.map((a) => ({ value: a.id, label: a.label }))}
              />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
}
