import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Card,
  Row,
  Col,
  Table,
  Tag,
  Button,
  Input,
  Select,
  Space,
  Typography,
  Statistic,
  Modal,
  Form,
  DatePicker,
  Tabs,
  Alert,
  message,
} from 'antd';
import {
  CarOutlined,
  PlusOutlined,
  SearchOutlined,
  StopOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  IdcardOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import parkingApi from '../../api/parkingApi';
import feeApi from '../../api/feeApi';
import propertyApi from '../../api/propertyApi';
import { loadPropertyOptions } from '../../api/s08Notifications';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

function normalizePlate(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[\s\-.]/g, '');
}

function unwrapList(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.items)) return res.items;
  return [];
}

export default function ParkingManagementPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'MANAGER', fullName: 'Ban Quản Lý' };
    } catch {
      return { role: 'MANAGER', fullName: 'Ban Quản Lý' };
    }
  }, [currentUser]);

  const canEdit = ['ADMIN', 'MANAGER'].includes(user?.role);

  const canGenerateFees = ['ADMIN', 'ACCOUNTANT'].includes(user?.role);
  const [feePeriods, setFeePeriods] = useState([]);
  const [feePeriodId, setFeePeriodId] = useState();
  const [generatingFees, setGeneratingFees] = useState(false);
  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [feeSummaryRows, setFeeSummaryRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');

  const [createOpen, setCreateOpen] = useState(false);
  const [endModalRec, setEndModalRec] = useState(null);
  const [form] = Form.useForm();
  const [endForm] = Form.useForm();

  useEffect(() => {
    if (!canGenerateFees) return;
    let active = true;
    feeApi.getPeriods().then((response) => {
      if (!active) return;
      setFeePeriods(unwrapList(response).filter((period) => {
        const start = dayjs(period.startDate);
        return period.startDate && period.endDate && !period.closedAt &&
          !['CLOSED', 'DA_CHOT'].includes(period.status) && start.date() === 1 &&
          start.add(1, 'month').format('YYYY-MM-DD') === period.endDate;
      }));
    }).catch((error) => {
      if (active) message.error(error.message || 'Không tải được kỳ thu');
    });
    return () => { active = false; };
  }, [canGenerateFees]);

  const handleGenerateFees = async () => {
    if (!feePeriodId || generatingFees) return;
    setGeneratingFees(true);
    try {
      const { data } = await parkingApi.generateFees(feePeriodId);
      message.success('Đã lập ' + data.createdCount + ' khoản phí, ' + data.skippedCount + ' khoản đã có');
    } catch (error) {
      message.error(error.message || 'Không lập được phí gửi xe');
    } finally {
      setGeneratingFees(false);
    }
  };

  const priceByTypeId = useMemo(() => {
    const map = {};
    vehicleTypes.forEach((t) => {
      map[String(t.id)] = Number(t.unitPrice || 0);
    });
    return map;
  }, [vehicleTypes]);

  const loadMetadata = useCallback(async () => {
    try {
      const [typesRes, aptsRes] = await Promise.all([
        parkingApi.getVehicleTypes(),
        loadPropertyOptions(propertyApi.getApartments),
      ]);
      const types = unwrapList(typesRes).map((t) => ({
        id: String(t.id ?? t.idLoaiXe),
        code: t.code ?? t.maLoaiXe,
        name: t.name ?? t.tenLoaiXe,
        unitPrice: Number(t.unitPrice ?? t.donGia ?? 0),
      }));
      setVehicleTypes(types);

      const apts = aptsRes.map((a) => ({
        id: String(a.id ?? a.apartmentId ?? a.idCanHo),
        maCanHo: a.apartmentCode ?? a.code ?? a.maCanHo ?? '—',
        tenToaNha: a.buildingName ?? a.tenToaNha ?? a.tenToa ?? '',
        chuHo: a.householdHead ?? a.householdHeadName ?? a.chuHo ?? '',
      }));
      setApartments(apts);
    } catch (err) {
      message.error(err?.message || 'Không tải được danh mục loại xe và căn hộ');
    }
  }, []);

  const loadParkingData = useCallback(async () => {
    setLoading(true);
    try {
      const [regRes, summaryRes] = await Promise.all([
        parkingApi.getRegistrations({
          status: statusFilter,
          vehicleTypeId: typeFilter,
          keyword,
        }),
        parkingApi.getFeeSummary(),
      ]);

      const mappedRegs = unwrapList(regRes).map((r) => {
        const typeIdStr = String(r.vehicleTypeId ?? r.idLoaiXe ?? '');
        const donGia =
          r.unitPrice != null
            ? Number(r.unitPrice)
            : priceByTypeId[typeIdStr] ??
              (r.vehicleTypeCode === 'O_TO' ? 1200000 : 70000);
        return {
          idDangKy: String(r.id ?? r.idDangKy),
          idCanHo: String(r.apartmentId ?? r.idCanHo),
          maCanHo: r.apartmentCode ?? r.maCanHo ?? '—',
          tenToaNha: r.buildingName ?? r.tenToaNha ?? '',
          chuHo: r.householdHead ?? r.chuHo ?? 'Chưa cập nhật chủ hộ',
          idPhuongTien: String(r.vehicleId ?? r.idPhuongTien ?? ''),
          idLoaiXe: typeIdStr,
          maLoaiXe: r.vehicleTypeCode ?? r.maLoaiXe,
          tenLoaiXe: r.vehicleTypeName ?? r.tenLoaiXe,
          bienSo: r.plate ?? r.bienSo,
          moTa: r.description ?? r.moTa ?? '',
          donGia,
          tuNgay: r.startDate ?? r.tuNgay,
          denNgay: r.endDate ?? r.denNgay ?? null,
        };
      });

      setRegistrations(mappedRegs);
      setFeeSummaryRows(unwrapList(summaryRes));
    } catch (err) {
      message.error(err?.message || 'Không tải được dữ liệu gửi xe');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, keyword, priceByTypeId]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadParkingData();
  }, [loadParkingData]);

  const isRegistrationActive = (rec) => {
    if (!rec.denNgay) return true;
    return dayjs(rec.denNgay).isAfter(dayjs(), 'day');
  };

  const kpi = useMemo(() => {
    const active = registrations.filter(isRegistrationActive);
    const motorbikes = active.filter((r) => r.maLoaiXe === 'XE_MAY').length;
    const cars = active.filter((r) => r.maLoaiXe === 'O_TO').length;
    const monthlyRevenue = active.reduce((sum, r) => sum + Number(r.donGia || 0), 0);
    return { total: active.length, motorbikes, cars, monthlyRevenue };
  }, [registrations]);

  const apartmentFeeSummary = useMemo(() => {
    const map = {};
    apartments.forEach((apt) => {
      map[apt.id] = {
        ...apt,
        soXeMay: 0,
        soOTo: 0,
        tongPhiThang: 0,
      };
    });

    feeSummaryRows.forEach((row) => {
      const aptId = String(row.apartmentId);
      if (!map[aptId]) {
        map[aptId] = {
          id: aptId,
          maCanHo: row.apartmentCode || '—',
          tenToaNha: '',
          chuHo: '',
          soXeMay: 0,
          soOTo: 0,
          tongPhiThang: 0,
        };
      }
      const count = Number(row.vehicleCount || 0);
      const fee = Number(row.monthlyFee || 0);
      if (row.vehicleTypeCode === 'XE_MAY') map[aptId].soXeMay += count;
      if (row.vehicleTypeCode === 'O_TO') map[aptId].soOTo += count;
      map[aptId].tongPhiThang += fee;
    });

    return Object.values(map).filter(
      (item) => item.soXeMay > 0 || item.soOTo > 0 || apartments.length <= 20
    );
  }, [apartments, feeSummaryRows]);

  const handleCreateVehicle = async () => {
    try {
      const values = await form.validateFields();
      const cleanPlate = normalizePlate(values.bienSo);
      setSubmitting(true);

      await parkingApi.registerVehicle({
        apartmentId: values.idCanHo,
        vehicleTypeId: values.idLoaiXe,
        plate: cleanPlate,
        description: values.moTa?.trim() || '',
        startDate: values.tuNgay.format('YYYY-MM-DD'),
      });

      message.success(`Đã đăng ký gửi xe ${cleanPlate} thành công!`);
      setCreateOpen(false);
      form.resetFields();
      await loadParkingData();
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err?.message || 'Đăng ký phương tiện thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEndRegistration = async () => {
    try {
      const values = await endForm.validateFields();
      const endDateStr = values.denNgay.format('YYYY-MM-DD');
      if (endDateStr <= endModalRec.tuNgay) {
        message.error('Ngày kết thúc (den_ngay) phải lớn hơn ngày bắt đầu (tu_ngay)');
        return;
      }

      setSubmitting(true);
      await parkingApi.endRegistration(endModalRec.idDangKy, endDateStr);
      message.success(`Đã kết thúc đăng ký xe ${endModalRec.bienSo} từ ngày ${endDateStr}`);
      setEndModalRec(null);
      endForm.resetFields();
      await loadParkingData();
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err?.message || 'Kết thúc đăng ký gửi xe thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: 'Biển số xe',
      dataIndex: 'bienSo',
      key: 'bienSo',
      width: 145,
      render: (plate) => (
        <Tag color="geekblue" style={{ fontWeight: 700, fontSize: 13, letterSpacing: 0.5 }}>
          {plate}
        </Tag>
      ),
    },
    {
      title: 'Loại phương tiện',
      key: 'vehicleType',
      width: 210,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong>{rec.tenLoaiXe}</Text>
          {rec.moTa && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {rec.moTa}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Căn hộ & Chủ hộ',
      key: 'apt',
      width: 190,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong style={{ color: PRIMARY_COLOR }}>
            {rec.maCanHo} {rec.tenToaNha ? `(${rec.tenToaNha})` : ''}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {rec.chuHo}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Đơn giá tháng',
      dataIndex: 'donGia',
      key: 'donGia',
      align: 'right',
      width: 145,
      render: (val) => (
        <Text strong style={{ color: '#2e7d32' }}>
          {formatVND(val)}
        </Text>
      ),
    },
    {
      title: 'Hiệu lực đăng ký',
      key: 'dates',
      width: 190,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 12 }}>Từ ngày: {rec.tuNgay}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Đến ngày: {rec.denNgay || 'Đang hiệu lực'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 135,
      render: (_, rec) =>
        isRegistrationActive(rec) ? (
          <Tag icon={<CheckCircleOutlined />} color="success">
            Đang gửi
          </Tag>
        ) : (
          <Tag color="default">Đã kết thúc</Tag>
        ),
    },
    ...(canEdit
      ? [
          {
            title: 'Thao tác',
            key: 'action',
            width: 140,
            fixed: 'right',
            render: (_, rec) =>
              !rec.denNgay ? (
                <Button
                  size="small"
                  danger
                  icon={<StopOutlined />}
                  onClick={() => {
                    setEndModalRec(rec);
                    endForm.setFieldsValue({ denNgay: dayjs() });
                  }}
                >
                  Kết thúc gửi
                </Button>
              ) : (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Đã chốt lịch sử
                </Text>
              ),
          },
        ]
      : []),
  ];

  const summaryColumns = [
    {
      title: 'Căn hộ',
      key: 'apt',
      render: (_, r) => (
        <Text strong style={{ color: PRIMARY_COLOR }}>
          {r.maCanHo} {r.tenToaNha ? `(${r.tenToaNha})` : ''} {r.chuHo ? `— ${r.chuHo}` : ''}
        </Text>
      ),
    },
    {
      title: 'Số lượng Xe máy',
      dataIndex: 'soXeMay',
      key: 'soXeMay',
      align: 'center',
      render: (n) => <Tag color={n > 0 ? 'blue' : 'default'}>{n} xe</Tag>,
    },
    {
      title: 'Số lượng Ô tô',
      dataIndex: 'soOTo',
      key: 'soOTo',
      align: 'center',
      render: (n) => <Tag color={n > 0 ? 'purple' : 'default'}>{n} xe</Tag>,
    },
    {
      title: 'Tổng phí gửi xe / tháng',
      dataIndex: 'tongPhiThang',
      key: 'tongPhiThang',
      align: 'right',
      render: (val) => (
        <Text strong style={{ color: '#2e7d32', fontSize: 14 }}>
          {formatVND(val)}
        </Text>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'registrations',
      label: (
        <span>
          <IdcardOutlined /> Danh sách phương tiện & Đăng ký gửi xe
        </span>
      ),
      children: (
        <>
          <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
            <Col xs={24} md={9}>
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="Tìm biển số hoặc mã căn hộ..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </Col>
            <Col xs={24} md={5}>
              <Select
                style={{ width: '100%' }}
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: 'ALL', label: 'Tất cả loại xe' },
                  ...vehicleTypes.map((t) => ({
                    value: t.id,
                    label: `${t.name} (${formatVND(t.unitPrice)}/tháng)`,
                  })),
                ]}
              />
            </Col>
            <Col xs={24} md={5}>
              <Select
                style={{ width: '100%' }}
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'ACTIVE', label: 'Đang hiệu lực gửi' },
                  { value: 'ENDED', label: 'Đã kết thúc gửi' },
                  { value: 'ALL', label: 'Tất cả lịch sử' },
                ]}
              />
            </Col>
            {canEdit && (
              <Col xs={24} md={5} style={{ textAlign: 'right' }}>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  style={{ backgroundColor: PRIMARY_COLOR }}
                  onClick={() => {
                    form.resetFields();
                    form.setFieldsValue({
                      idLoaiXe: vehicleTypes[0]?.id,
                      tuNgay: dayjs(),
                    });
                    setCreateOpen(true);
                  }}
                >
                  Đăng ký phương tiện
                </Button>
              </Col>
            )}
          </Row>

          <Table
            rowKey="idDangKy"
            loading={loading}
            columns={columns}
            dataSource={registrations}
            pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} lượt đăng ký` }}
            scroll={{ x: 1120 }}
          />
        </>
      ),
    },
    {
      key: 'tariffs',
      label: (
        <span>
          <DollarOutlined /> Biểu phí chuẩn & Tạm tính kỳ tháng theo căn hộ
        </span>
      ),
      children: (
        <>
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="Quy tắc tính phí gửi xe hàng tháng (sp_lap_phi_gui_xe)"
            description="Phí gửi xe tháng tính theo số lượng phương tiện đang hiệu lực tại từng căn hộ dựa trên biểu phí hiện hành trong hệ thống."
          />
          {canGenerateFees && (
            <Space wrap style={{ marginBottom: 16 }}>
              <Select aria-label="Kỳ thu phí gửi xe" placeholder="Chọn kỳ thu tháng" value={feePeriodId}
                onChange={setFeePeriodId} style={{ minWidth: 220 }}
                options={feePeriods.map((period) => ({ value: String(period.id), label: period.name + ' (' + period.code + ')' }))} />
              <Button type="primary" onClick={handleGenerateFees} disabled={!feePeriodId} loading={generatingFees}>
                Lập phí gửi xe vào kỳ
              </Button>
            </Space>
          )}
          <Table
            rowKey="id"
            loading={loading}
            columns={summaryColumns}
            dataSource={apartmentFeeSummary}
            pagination={{ pageSize: 10 }}
          />
        </>
      ),
    },
  ];

  const motorbikeUnit =
    vehicleTypes.find((t) => t.code === 'XE_MAY')?.unitPrice ?? null;
  const carUnit =
    vehicleTypes.find((t) => t.code === 'O_TO')?.unitPrice ?? null;

  return (
    <div style={{ padding: 4 }}>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0, color: PRIMARY_COLOR }}>
          Quản lý Phương tiện & Phí gửi xe chung cư (S14)
        </Title>
        <Text type="secondary">
          Quản lý thẻ xe cư dân theo căn hộ, áp dụng biểu phí xe máy  {motorbikeUnit == null ? 'chưa có biểu phí' : formatVND(motorbikeUnit) + '/tháng'} và ô tô  {carUnit == null ? 'chưa có biểu phí' : formatVND(carUnit) + '/tháng'}
        </Text>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}`, backgroundColor: ACCENT_BG }}>
            <Statistic
              title="Tổng phương tiện trong danh sách"
              value={kpi.total}
              suffix="xe"
              prefix={<CarOutlined />}
              valueStyle={{ color: PRIMARY_COLOR }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #0958d9' }}>
            <Statistic
              title={`Xe máy ($ {motorbikeUnit == null ? 'chưa có biểu phí' : formatVND(motorbikeUnit) + '/tháng'})`}
              value={kpi.motorbikes}
              suffix="xe"
              valueStyle={{ color: '#0958d9' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #722ed1' }}>
            <Statistic
              title={`Ô tô ($ {carUnit == null ? 'chưa có biểu phí' : formatVND(carUnit) + '/tháng'})`}
              value={kpi.cars}
              suffix="xe"
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={{ borderLeft: '4px solid #2e7d32' }}>
            <Statistic
              title="Dự thu phí gửi xe / tháng"
              value={kpi.monthlyRevenue}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#2e7d32', fontSize: 20 }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Tabs defaultActiveKey="registrations" items={tabItems} />
      </Card>

      <Modal
        title="Đăng ký phương tiện gửi xe mới"
        open={createOpen}
        confirmLoading={submitting}
        onCancel={() => setCreateOpen(false)}
        onOk={handleCreateVehicle}
        okText="Lưu đăng ký"
        cancelText="Hủy"
        okButtonProps={{ style: { backgroundColor: PRIMARY_COLOR } }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="idCanHo"
            label="Căn hộ đăng ký"
            rules={[{ required: true, message: 'Vui lòng chọn căn hộ' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Chọn căn hộ..."
              options={apartments.map((a) => ({
                value: a.id,
                label: `${a.maCanHo} ${a.tenToaNha ? `(${a.tenToaNha})` : ''} ${a.chuHo ? `— ${a.chuHo}` : ''}`,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="idLoaiXe"
            label="Loại phương tiện & Biểu phí"
            rules={[{ required: true, message: 'Vui lòng chọn loại xe' }]}
          >
            <Select
              options={vehicleTypes.map((t) => ({
                value: t.id,
                label: `${t.name} — ${formatVND(t.unitPrice)}/tháng`,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="bienSo"
            label="Biển kiểm soát"
            rules={[
              { required: true, message: 'Vui lòng nhập biển số xe' },
              { min: 4, max: 30, message: 'Biển số từ 4 đến 30 ký tự' },
            ]}
          >
            <Input placeholder="VD: 29E2-567.89 hoặc 30H-12345" />
          </Form.Item>

          <Form.Item name="moTa" label="Mô tả nhận diện (Hãng xe, màu sắc)">
            <Input placeholder="VD: Honda Vision Đen" />
          </Form.Item>

          <Form.Item
            name="tuNgay"
            label="Ngày bắt đầu hiệu lực (tu_ngay)"
            rules={[{ required: true, message: 'Chọn ngày bắt đầu gửi xe' }]}
          >
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`Kết thúc gửi xe — Biển số ${endModalRec?.bienSo || ''}`}
        open={Boolean(endModalRec)}
        confirmLoading={submitting}
        onCancel={() => setEndModalRec(null)}
        onOk={handleEndRegistration}
        okText="Xác nhận kết thúc"
        cancelText="Đóng"
        okButtonProps={{ danger: true }}
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          Theo quy tắc toàn vẹn dữ liệu, lịch sử gửi xe không bị xóa mà được chốt ngày kết thúc hiệu lực (den_ngay).
        </Text>
        <Form form={endForm} layout="vertical">
          <Form.Item
            name="denNgay"
            label="Ngày kết thúc hiệu lực (den_ngay)"
            rules={[{ required: true, message: 'Vui lòng chọn ngày kết thúc' }]}
          >
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
