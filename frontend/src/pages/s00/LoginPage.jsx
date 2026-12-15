import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Modal, Alert, Space } from 'antd';
import { UserOutlined, LockOutlined, BankOutlined } from '@ant-design/icons';

const { Title, Text, Link } = Typography;

const MOCK_USERS = {
  admin: { username: 'admin', fullName: 'Admin Hệ thống', role: 'ADMIN' },
  manager: { username: 'manager', fullName: 'Trưởng Ban Quản Lý', role: 'MANAGER' },
  accountant: { username: 'accountant', fullName: 'Kế toán Thu phí', role: 'ACCOUNTANT' },
  resident: { username: 'resident', fullName: 'Cư dân Căn hộ A-101', role: 'RESIDENT' },
};

export default function LoginPage({ onLoginSuccess }) {
  const [errorMsg, setErrorMsg] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleLogin = (values) => {
    const key = values.username.trim().toLowerCase();
    const matchedUser = MOCK_USERS[key];

    if (!matchedUser || !values.password) {
      setErrorMsg('Tên đăng nhập hoặc mật khẩu không chính xác!');
      return;
    }

    setErrorMsg('');
    localStorage.setItem('bm_token', 'mock-jwt-token-' + matchedUser.role);
    localStorage.setItem('bm_user', JSON.stringify(matchedUser));
    onLoginSuccess(matchedUser);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#16332e',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '16px',
      }}
    >
      <Card style={{ width: 420, borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.25)' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <BankOutlined style={{ fontSize: 40, color: '#16332e' }} />
          <Title level={3} style={{ margin: '8px 0 4px', color: '#16332e' }}>
            BlueMoon
          </Title>
          <Text type="secondary">Hệ thống Quản trị & Thu phí Chung cư</Text>
        </div>

        {errorMsg && (
          <Alert message={errorMsg} type="error" showIcon style={{ marginBottom: 16 }} />
        )}

        <Form layout="vertical" onFinish={handleLogin}>
          <Form.Item
            name="username"
            label="Tên đăng nhập"
            rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="Thử: admin, manager, accountant, resident"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Nhập mật khẩu bất kỳ" size="large" />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <Link onClick={() => setForgotOpen(true)} style={{ color: '#16332e' }}>
              Quên mật khẩu?
            </Link>
          </div>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            style={{ background: '#16332e', borderColor: '#16332e' }}
          >
            Đăng nhập
          </Button>
        </Form>

        <div style={{ marginTop: 16, padding: 10, background: '#f6ffed', borderRadius: 6 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Tài khoản test phân quyền: <b>admin</b> | <b>manager</b> | <b>accountant</b> | <b>resident</b>
          </Text>
        </div>
      </Card>

      <Modal
        title="Khôi phục mật khẩu"
        open={forgotOpen}
        onOk={() => setForgotOpen(false)}
        onCancel={() => setForgotOpen(false)}
        cancelButtonProps={{ style: { display: 'none' } }}
        okText="Đã hiểu"
        okButtonProps={{ style: { background: '#16332e', borderColor: '#16332e' } }}
      >
        <Space direction="vertical">
          <Text>
            Vì lý do bảo mật thông tin cư dân, hệ thống không tự động cấp lại mật khẩu trực tuyến.
          </Text>
          <Text strong>
            Vui lòng liên hệ Ban Quản Lý tòa nhà hoặc mang CCCD đến văn phòng BQL để được đặt lại mật khẩu mặc định.
          </Text>
        </Space>
      </Modal>
    </div>
  );
}
