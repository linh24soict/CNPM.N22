import React, { useState, useEffect } from 'react';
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
import { api } from '../../api';

const { Title, Text } = Typography;


const ROLE_COLORS = {
  ADMIN: 'red',
  MANAGER: 'green',
  ACCOUNTANT: 'blue',
  RESIDENT: 'default',
};


export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [persons, setPersons] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [version, setVersion] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form] = Form.useForm();
  const selectedRole = Form.useWatch('role', form);

  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    Promise.all([
      api('GET', `/users?page=${page}&size=8`),
      api('GET', '/persons').catch(() => []),
      api('GET', '/apartments').catch(() => []),
    ])
      .then(([userRes, personRes, aptRes]) => {
        if (!mounted) return;

        const userItems = Array.isArray(userRes?.items) ? userRes.items : Array.isArray(userRes) ? userRes : [];
        setUsers(
          userItems.map((u) => ({
            ...u,
            id: String(u.id),
            personId: u.personId != null ? String(u.personId) : null,
            apartmentIds: Array.isArray(u.apartmentIds) ? u.apartmentIds.map(String) : [],
          }))
        );
        setTotal(typeof userRes?.total === 'number' ? userRes.total : userItems.length);

        const personItems = Array.isArray(personRes?.items) ? personRes.items : Array.isArray(personRes) ? personRes : [];
             setPersons(
          personItems.map((p) => ({
            id: String(p.id),
            label: p.idNumber ? `${p.fullName} - ${p.idNumber}` : p.fullName || `ID: ${p.id}`,
            hasAccount: Boolean(p.hasAccount),
            defaultAptIds: Array.isArray(p.apartmentIds) ? p.apartmentIds.map(String) : [],
          }))
        );

        const aptItems = Array.isArray(aptRes?.items) ? aptRes.items : Array.isArray(aptRes) ? aptRes : [];
        setApartments(
          aptItems.map((a) => ({
            id: String(a.id),
            label: a.code ? `Căn hộ ${a.code}` : a.name || `ID: ${a.id}`,
          }))
        );
      })
      .catch((e) => {
        if (mounted) message.error(e.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [page, version]);

  const openCreateModal = () => {
    setEditingUser(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingUser(record);
    form.setFieldsValue({
      personId: record.personId || undefined,
      role: record.role,
      apartmentIds: record.apartmentIds || [],
    });
    setModalOpen(true);
  };

  const handlePersonChange = (personId) => {
    const person = persons.find((p) => p.id === personId);
    if (person && person.defaultAptIds.length > 0 && form.getFieldValue('role') === 'RESIDENT') {
      form.setFieldsValue({ apartmentIds: person.defaultAptIds });
    }
  };

  const handleSave = async (values) => {
    const personId = values.personId ? String(values.personId) : null;
    const apartmentIds = values.role === 'RESIDENT' ? (values.apartmentIds || []).map(String) : [];

    try {
      if (editingUser) {
        await api('PUT', `/users/${editingUser.id}`, {
          personId,
          role: values.role,
          apartmentIds,
        });
        message.success(`Đã cập nhật phân quyền & căn hộ cho ${editingUser.username}`);
      } else {
        const username = values.username.trim();
        const created = await api('POST', '/users', {
          username,
          personId,
          role: values.role,
          apartmentIds,
        });
        Modal.success({
          title: `Đã tạo tài khoản ${username} — Mật khẩu tạm thời`,
          content: (
            <div>
              <p>Vui lòng sao chép và gửi cho người dùng (chỉ hiển thị 1 lần):</p>
              <Text copyable strong>{created?.temporaryPassword}</Text>
            </div>
          ),
        });
      }
      setModalOpen(false);
      reload();
    } catch (e) {
      message.error(e.message);
    }
  };

  const toggleStatus = async (record) => {
    try {
      await api('PATCH', `/users/${record.id}/status`, { active: !record.active });
      message.info(`Đã ${record.active ? 'khóa' : 'mở khóa'} tài khoản ${record.username}`);
      reload();
    } catch (e) {
      message.error(e.message);
    }
  };

  const handleResetPassword = async (record) => {
    try {
      const data = await api('POST', `/users/${record.id}/reset-password`);
      if (data?.temporaryPassword) {
        Modal.success({
          title: `Mật khẩu tạm của ${record.username}`,
          content: <Text copyable>{data.temporaryPassword}</Text>,
        });
      } else {
        message.success(`Đã đặt lại mật khẩu cho tài khoản ${record.username}`);
      }
    } catch (e) {
      message.error(e.message);
    }
  };

  // Danh sách cá nhân chưa có tài khoản (chống trùng khóa UQ id_ca_nhan)
  const availablePersons = persons.map((p) => {
    const isTaken = (p.hasAccount && (!editingUser || editingUser.personId !== p.id)) ||
      users.some((u) => u.personId === p.id && (!editingUser || u.id !== editingUser.id));
    return { value: p.id, label: isTaken ? `${p.label} [Đã có TK]` : p.label, disabled: isTaken };
  });
  const columns = [
    { title: 'Tên đăng nhập', dataIndex: 'username', key: 'username', render: (text) => <b>{text}</b> },
    {
      title: 'Cá nhân liên kết',
      dataIndex: 'personName',
      key: 'personName',
      render: (name, record) => {
        if (name) return name;
        const matched = persons.find((p) => p.id === record.personId);
        return matched ? matched.label.split(' - ')[0] : <Text type="secondary">Tài khoản hệ thống</Text>;
      },
    },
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
          const apt = apartments.find((a) => a.id === String(id));
          return (
            <Tag key={id} color="cyan">
              {apt ? apt.label : `ID:${id}`}
            </Tag>
          );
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
            title="Cấp lại mật khẩu tạm thời cho tài khoản này?"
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
            Quản lý Tài khoản & Phân quyền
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

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={users}
        pagination={{
          current: page,
          pageSize: 8,
          total,
          onChange: (p) => setPage(p),
        }}
        bordered
      />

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
              rules={[
                { required: true, message: 'Vui lòng nhập tên đăng nhập' },
                { pattern: /^[A-Za-z0-9_]{3,50}$/, message: 'Từ 3–50 ký tự, chỉ gồm chữ cái, số và dấu gạch dưới (_)' },
              ]}
            >
              <Input placeholder="VD: cudan_a102" />
            </Form.Item>
          )}

          <Form.Item
            name="role"
            label="Vai trò hệ thống"
            rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
          >
            <Select
              placeholder="Chọn vai trò phân quyền"
              options={[
                { value: 'ADMIN', label: 'ADMIN' },
                { value: 'MANAGER', label: 'MANAGER' },
                { value: 'ACCOUNTANT', label: 'ACCOUNTANT' },
                { value: 'RESIDENT', label: 'RESIDENT' },
              ]}
            />
          </Form.Item>

          <Form.Item
            name="personId"
            label="Cá nhân liên kết"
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
              placeholder="Chọn cá nhân liên kết"
              options={availablePersons}
            />
          </Form.Item>

          {selectedRole === 'RESIDENT' && (
            <Form.Item
              name="apartmentIds"
              label="Căn hộ cấp quyền (QUYEN_CAN_HO — bỏ chọn để thu hồi khi chuyển đi)"
              rules={!editingUser ? [{ required: true, message: 'Vui lòng chọn ít nhất 1 căn hộ cho cư dân' }] : []}
              label="Căn hộ cấp quyền"
            >
              <Select
                mode="multiple"
                allowClear
                placeholder="Chọn căn hộ được phép theo dõi & nộp phí"
                options={apartments.map((a) => ({ value: a.id, label: a.label }))}
              />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
}
