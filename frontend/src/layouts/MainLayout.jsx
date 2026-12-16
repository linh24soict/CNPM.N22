import React from 'react';
import { Layout, Menu, Button, Typography, Space, ConfigProvider, Badge } from 'antd';
import {
  HomeOutlined,
  BankOutlined,
  TeamOutlined,
  CarOutlined,
  DollarCircleOutlined,
  CreditCardOutlined,
  BellOutlined,
  BarChartOutlined,
  UsergroupAddOutlined,
  UserOutlined,
  LogoutOutlined,
  FileTextOutlined,
  UploadOutlined,
  HistoryOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

const menuItems = [
  {
    key: 'group-admin',
    label: 'BAN QUẢN LÝ & KẾ TOÁN',
    type: 'group',
    children: [
      { key: 'dashboard', icon: <HomeOutlined />, label: 'Tổng quan' },
      { key: 'uc01-buildings', icon: <BankOutlined />, label: 'Tòa nhà & Căn hộ' },
      { key: 'uc02-03-residents', icon: <TeamOutlined />, label: 'Hồ sơ hộ & Cư trú' },
      { key: 'uc14-vehicles', icon: <CarOutlined />, label: 'Phương tiện & Phí gửi xe' },
      { key: 'uc04-06-fees', icon: <DollarCircleOutlined />, label: 'Khoản thu & Kỳ thu' },
      { key: 'uc15-utilities', icon: <ThunderboltOutlined />, label: 'Ghi nhận điện nước' },
      { key: 'uc11-reconcile', icon: <CreditCardOutlined />, label: 'Đối soát thanh toán' },
      { key: 'uc08-notifications', icon: <BellOutlined />, label: 'Thông báo & Nhắc hạn' },
      { key: 'uc13-reports', icon: <BarChartOutlined />, label: 'Báo cáo thu phí & Công nợ' },
      { key: 'uc18-accounts', icon: <UsergroupAddOutlined />, label: 'Tài khoản & Phân quyền' },
    ],
  },
  {
    key: 'group-resident',
    label: 'CƯ DÂN',
    type: 'group',
    children: [
      { key: 'uc07-09-my-fees', icon: <FileTextOutlined />, label: 'Khoản phải nộp & Công nợ' },
      { key: 'uc10-proof', icon: <UploadOutlined />, label: 'Gửi minh chứng thanh toán' },
      { key: 'uc12-history', icon: <HistoryOutlined />, label: 'Biên nhận & Lịch sử' },
      { key: 'uc08-resident-noti', icon: <BellOutlined />, label: 'Thông báo từ BQL' },
      { key: 'uc17-profile', icon: <UserOutlined />, label: 'Thông tin cá nhân' },
    ],
  },
];

export default function MainLayout({ children }) {
  const handleLogout = () => {
    console.log('Đăng xuất khỏi hệ thống');
  };

  return (
    <ConfigProvider
      theme={{
        components: {
          Menu: {
            darkItemBg: '#16332e',
            darkSubMenuItemBg: '#16332e',
            darkItemSelectedBg: '#244b44',
            darkItemHoverBg: '#1d3f39',
            darkItemColor: '#d1fae5',
            darkItemSelectedColor: '#ffffff',
            darkGroupTitleColor: '#86efac',
          },
        },
      }}
    >
      <Layout style={{ minHeight: '100vh', textAlign: 'left' }}>
        <Sider width={270} style={{ background: '#16332e', textAlign: 'left' }}>
          <div
            style={{
              padding: '20px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: '12px',
              borderBottom: '1px solid #224740',
              textAlign: 'left',
            }}
          >
            <BankOutlined style={{ fontSize: 28, color: '#a7f3d0' }} />
            <div>
              <Title level={4} style={{ color: '#fff', margin: 0, lineHeight: 1.2 }}>
                BlueMoon
              </Title>
              <Text style={{ color: '#a7f3d0', fontSize: 12 }}>Hệ thống Quản trị Chung cư</Text>
            </div>
          </div>

          <Menu
            theme="dark"
            mode="inline"
            inlineIndent={16}
            defaultSelectedKeys={['dashboard']}
            items={menuItems}
            style={{ background: '#16332e', borderRight: 0, padding: '8px', textAlign: 'left' }}
          />
        </Sider>

        <Layout>
          <Header
            style={{
              background: '#fff',
              padding: '0 24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid #e5e7eb',
            }}
          >
            <Text strong style={{ fontSize: 16 }}>
              Hệ thống Quản trị Chung cư BlueMoon
            </Text>
            <Space size="middle">
              <Badge count={2} size="small">
                <Button type="text" icon={<BellOutlined style={{ fontSize: 18 }} />} />
              </Badge>
              <Text type="secondary">Xin chào, Quản trị viên</Text>
              <Button type="primary" danger icon={<LogoutOutlined />} onClick={handleLogout}>
                Đăng xuất
              </Button>
            </Space>
          </Header>

          <Content style={{ margin: '24px', padding: '24px', background: '#fff', borderRadius: 8 }}>
            {children || <div>Chào mừng đến với Hệ thống Quản trị Chung cư BlueMoon.</div>}
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
