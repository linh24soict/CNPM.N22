import React from 'react';
import { Modal, Form, Input, message } from 'antd';

import { api } from '../../api';

export default function ChangePasswordModal({ open, onClose, onSuccess }) {
  const [form] = Form.useForm();

  const handleFinish = async (values) => {
    try {
      await api('PUT', '/users/change-password', values);
      message.success('Đổi mật khẩu thành công! Vui lòng đăng nhập lại.');
      form.resetFields();
      onClose();
      if (onSuccess) onSuccess();
    } catch (e) {
      message.error(e.message);
    }
  };

  return (
    <Modal
      title="Đổi mật khẩu tài khoản"
      open={open}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={() => form.submit()}
      okText="Xác nhận đổi"
      cancelText="Hủy"
      okButtonProps={{ style: { background: '#16332e', borderColor: '#16332e' } }}
    >
      <Form form={form} layout="vertical" onFinish={handleFinish}>
        <Form.Item
          name="oldPassword"
          label="Mật khẩu hiện tại"
          rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
        >
          <Input.Password placeholder="Nhập mật khẩu cũ" />
        </Form.Item>

        <Form.Item
          name="newPassword"
          label="Mật khẩu mới"
          rules={[
            { required: true, message: 'Vui lòng nhập mật khẩu mới' },
            { min: 6, message: 'Mật khẩu mới phải có ít nhất 6 ký tự' },
          ]}
        >
          <Input.Password placeholder="Tối thiểu 6 ký tự" />
        </Form.Item>

        <Form.Item
          name="confirmPassword"
          label="Xác nhận mật khẩu mới"
          dependencies={['newPassword']}
          rules={[
            { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('newPassword') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
              },
            }),
          ]}
        >
          <Input.Password placeholder="Nhập lại mật khẩu mới" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
