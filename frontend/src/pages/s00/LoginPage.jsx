import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Modal, Alert, Space } from 'antd';
import { UserOutlined, LockOutlined, BankOutlined } from '@ant-design/icons';

import { login, clearSession } from '../../api';

const { Title, Text, Link } = Typography;

export default function LoginPage({ onLoginSuccess }) {
  const [errorMsg, setErrorMsg] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleLogin = async (values) => {
    setErrorMsg('');
    try {
      onLoginSuccess(await login(values.username.trim(), values.password));
    } catch (e) {
      clearSession();
      setErrorMsg(e.message);
    }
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
              placeholder="Tên đăng nhập"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Mật khẩu" size="large" />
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
