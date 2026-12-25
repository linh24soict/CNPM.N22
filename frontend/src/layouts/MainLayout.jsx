
import React, { useState } from 'react';
import { Layout, Menu, Button, Typography, Space, ConfigProvider, Badge, Avatar, Dropdown } from 'antd';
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
  KeyOutlined,
  DownOutlined,
} from '@ant-design/icons';
import { logout } from '../api';
import ChangePasswordModal from '../pages/s00/ChangePasswordModal';
import UserManagementPage from '../pages/s00/UserManagementPage';
import BuildingApartmentPage from '../pages/s01/BuildingApartmentPage';
import ResidentApartmentPage from '../pages/resident/ResidentApartmentPage';
import PaymentHistoryPage from '../pages/resident/PaymentHistoryPage';
import FeeReportsPage from '../pages/s13/FeeReportsPage';
import PaymentProofPage from '../pages/resident/PaymentProofPage';
import PaymentReconcilePage from '../pages/s11/PaymentReconcilePage';
import ResidentsResidencyPage from '../pages/s02-s03/ResidentsResidencyPage';
import FeeBillingPage from '../pages/s04-s07/FeeBillingPage';
import ResidentFeesPage from '../pages/resident/ResidentFeesPage';
import NotificationsPage from '../pages/s08/NotificationsPage';
import ResidentNotificationsPage from '../pages/resident/ResidentNotificationsPage';
import ParkingManagementPage from '../pages/s14/ParkingManagementPage';
import UtilityImportPage from '../pages/s15/UtilityImportPage';
const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

const allMenuItems = [
  {
    key: 'group-admin',
    label: 'BAN QUẢN LÝ & KẾ TOÁN',
    type: 'group',
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
    children: [
      { key: 'dashboard', icon: <HomeOutlined />, label: 'Tổng quan' },
      { key: 'uc01-buildings', icon: <BankOutlined />, label: 'Tòa nhà & Căn hộ' },
      { key: 'uc02-03-residents', icon: <TeamOutlined />, label: 'Hồ sơ hộ & Cư trú' },
      { key: 'uc14-vehicles', icon: <CarOutlined />, label: 'Phương tiện & Phí gửi xe' },
      { key: 'uc04-06-fees', icon: <DollarCircleOutlined />, label: 'Khoản thu & Kỳ thu' },
      { key: 'uc15-utilities', icon: <ThunderboltOutlined />, label: 'Ghi nhận điện nước' },
      { key: 'uc11-reconcile', icon: <CreditCardOutlined />, label: 'Đối soát thanh toán', roles: ['ADMIN', 'ACCOUNTANT'] },
      { key: 'uc08-notifications', icon: <BellOutlined />, label: 'Thông báo & Nhắc hạn' },
      { key: 'uc13-reports', icon: <BarChartOutlined />, label: 'Báo cáo thu phí & Công nợ' },
      { key: 'uc18-accounts', icon: <UsergroupAddOutlined />, label: 'Tài khoản & Phân quyền', roles: ['ADMIN'] },
    ],
  },
  {
    key: 'group-resident',
    label: 'CƯ DÂN',
    type: 'group',
    roles: ['RESIDENT'],
    children: [
      { key: 'uc07-09-my-fees', icon: <FileTextOutlined />, label: 'Khoản phải nộp & Công nợ' },
      { key: 'uc10-proof', icon: <UploadOutlined />, label: 'Gửi minh chứng thanh toán' },
      { key: 'uc12-history', icon: <HistoryOutlined />, label: 'Biên nhận & Lịch sử' },
      { key: 'uc08-resident-noti', icon: <BellOutlined />, label: 'Thông báo từ BQL' },
        { key: 'uc17-profile', icon: <UserOutlined />, label: 'Thông tin cá nhân' },
      ],
    },
  ];


export default function MainLayout({ user, onLogout, children }) {
  const [changePwdOpen, setChangePwdOpen] = useState(false);
  const currentUser = user || { fullName: 'Admin Hệ thống', role: 'ADMIN' };
  const [selectedKey, setSelectedKey] = useState(
    currentUser.role === 'RESIDENT' ? 'uc07-09-my-fees' : 'dashboard'
  );

  const visibleMenu = allMenuItems
    .filter((group) => !group.roles || group.roles.includes(currentUser.role))
    .map((group) => ({
      ...group,
      children: group.children.filter((item) => !item.roles || item.roles.includes(currentUser.role)),
    }));

  const triggerLogout = async () => {
    await logout();
    if (onLogout) {
      onLogout();
    } else {
      window.location.reload();
    }
  };

  const userDropdownItems = [
    { key: 'change-pwd', icon: <KeyOutlined />, label: 'Đổi mật khẩu' },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', danger: true },
  ];

  const handleUserMenuClick = ({ key }) => {
    if (key === 'change-pwd') setChangePwdOpen(true);
    if (key === 'logout') triggerLogout();
  };

  const firstLetter = (currentUser.fullName || 'U').charAt(0).toUpperCase();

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
            selectedKeys={[selectedKey]}
            onClick={({ key }) => setSelectedKey(key)}
            items={visibleMenu}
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

            <Space size="large">
             <Badge dot={false} size="small">
  <Button
    type="text"
    icon={<BellOutlined style={{ fontSize: 18 }} />}
    onClick={() =>
      setSelectedKey(
        currentUser.role === 'RESIDENT' ? 'uc08-resident-noti' : 'uc08-notifications'
      )
    }
  />
</Badge>

              <Dropdown
                menu={{ items: userDropdownItems, onClick: handleUserMenuClick }}
                trigger={['click']}
                placement="bottomRight"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', lineHeight: 1.2 }}>
                  <Avatar style={{ backgroundColor: '#e6f4ea', color: '#16332e', fontWeight: 'bold' }}>
                    {firstLetter}
                  </Avatar>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>
                      {currentUser.fullName}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#15803d', letterSpacing: 0.5 }}>
                      {currentUser.role}
                    </div>
                  </div>
                  <DownOutlined style={{ fontSize: 11, color: '#6b7280' }} />
                </div>
              </Dropdown>
            </Space>
          </Header>

          <Content style={{ margin: '24px', padding: '24px', background: '#fff', borderRadius: 8 }}>
            {selectedKey === 'uc18-accounts' ? (
              <UserManagementPage />
            ) : selectedKey === 'uc01-buildings' ? (
              <BuildingApartmentPage currentUser={currentUser} />
            ) : selectedKey === 'uc02-03-residents' ? (
              <ResidentsResidencyPage currentUser={currentUser} />
            ) : selectedKey === 'uc04-06-fees' ? (
              <FeeBillingPage currentUser={currentUser} />
            ) : selectedKey === 'uc08-notifications' ? (
              <NotificationsPage currentUser={currentUser} />
            ) : selectedKey === 'uc07-09-my-fees' ? (
              <ResidentFeesPage currentUser={currentUser} />
            ) : selectedKey === 'uc08-resident-noti' ? (
              <ResidentNotificationsPage onNavigate={setSelectedKey} />
            ) : selectedKey === 'uc17-profile' ? (
              <ResidentApartmentPage currentUser={currentUser} />
            ) : selectedKey === 'uc12-history' ? (
              <PaymentHistoryPage />
            ) : selectedKey === 'uc13-reports' ? (
              <FeeReportsPage currentUser={currentUser} />
             ) : selectedKey === 'uc10-proof' ? (
              <PaymentProofPage />
            ) : selectedKey === 'uc14-vehicles' ? (
              <ParkingManagementPage currentUser={currentUser} />
            ) : selectedKey === 'uc15-utilities' ? (
              <UtilityImportPage currentUser={currentUser} />
            ) : selectedKey === 'uc11-reconcile' ? (
              <PaymentReconcilePage currentUser={currentUser} />
            ) : (
              children
            )}
          </Content>
        </Layout>

        <ChangePasswordModal
          open={changePwdOpen}
          onClose={() => setChangePwdOpen(false)}
        />
      </Layout>
    </ConfigProvider>
  );
}

