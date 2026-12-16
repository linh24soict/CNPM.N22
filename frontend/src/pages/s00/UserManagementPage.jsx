import React, { useEffect, useState } from 'react';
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

import { api } from '../../api';

const ROLE_COLORS = {
  ADMIN: 'red',
  MANAGER: 'green',
  ACCOUNTANT: 'blue',
  RESIDENT: 'default',
};

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form] = Form.useForm();
  const selectedRole = Form.useWatch('role', form);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    api('GET', `/users?page=${page}&size=8`)
      .then((d) => { setUsers(d.items); setTotal(d.total); })
      .catch((e) => message.error(e.message));
  }, [page, version]);

  const run = async (action, done) => {
    try {
      const data = await action();
      done(data);
      reload();
    } catch (e) {
      message.error(e.message);
    }
  };

  const openCreateModal = () => {
    setEditingUser(null);
    form.resetFields();
    setModalOpen(true);
  };
  const openEditModal = (record) => {
    setEditingUser(record);
    form.resetFields();
    form.setFieldsValue(record);
    setModalOpen(true);
  };

  const handleSave = (v) =>
    run(
      () =>
        editingUser
          ? api('PUT', `/users/${editingUser.id}`, {
              personId: v.personId || null,
              role: v.role,
              apartmentIds: v.role === 'RESIDENT' ? v.apartmentIds || [] : [],
            })
          : api('POST', '/users', v),
      () => {
        setModalOpen(false);
        message.success('Đã lưu tài khoản');
      }
    );

  const toggleStatus = (r) =>
    run(
      () => api('PATCH', `/users/${r.id}/status`, { active: !r.active }),
      () => message.success(`Đã ${r.active ? 'khóa' : 'mở khóa'} ${r.username}`)
    );

  const handleResetPassword = (r) =>
    run(
      () => api('POST', `/users/${r.id}/reset-password`),
      (d) =>
        Modal.success({
          title: `Mật khẩu tạm của ${r.username} (chỉ hiện một lần)`,
          content: <Text copyable>{d.temporaryPassword}</Text>,
        })
    );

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
        return ids.map((id) => <Tag key={id} color="cyan">Căn hộ #{id}</Tag>);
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
            title="Cấp lại mật khẩu tạm cho tài khoản này?"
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

      <Table rowKey="id" columns={columns} dataSource={users} pagination={{ current: page, pageSize: 8, total, onChange: setPage }} bordered />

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
            <>
              <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true, message: 'Bắt buộc nhập' }]}>
                <Input />
              </Form.Item>
              <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: 'Bắt buộc nhập' }]}>
                <Input.Password />
              </Form.Item>
              <Form.Item name="fullName" label="Họ tên" rules={[{ required: true, message: 'Bắt buộc nhập' }]}>
                <Input />
              </Form.Item>
              <Form.Item name="email" label="Email" rules={[{ required: true, message: 'Bắt buộc nhập' }]}>
                <Input />
              </Form.Item>
              <Form.Item name="phone" label="Số điện thoại" rules={[{ required: false, message: 'Bắt buộc nhập' }]}>
                <Input />
              </Form.Item>
            </>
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

          {!editingUser && selectedRole === 'RESIDENT' && (
            <Form.Item name="residentId" label="Mã cư dân (residentId)" rules={[{ required: true, message: 'Bắt buộc nhập' }]}>
              <Input />
            </Form.Item>
          )}
          {editingUser && (
            <Form.Item name="personId" label="Mã cá nhân (personId)" rules={[{ required: selectedRole === 'RESIDENT', message: 'Cư dân phải có mã cá nhân' }]}>
              <Input />
            </Form.Item>
          )}
          {editingUser && selectedRole === 'RESIDENT' && (
            <Form.Item name="apartmentIds" label="Mã căn hộ (gõ mã rồi Enter)">
              <Select mode="tags" />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
}
