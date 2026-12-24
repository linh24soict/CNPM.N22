import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Card,
  Row,
  Col,
  Table,
  Tag,
  Button,
  Select,
  Space,
  Typography,
  Statistic,
  Modal,
  Descriptions,
  Divider,
  Alert,
  InputNumber,
  Empty,
  Spin,
  message,
} from 'antd';
import {
  DollarOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  ClockCircleOutlined,
  HomeOutlined,
  FileTextOutlined,
  HeartOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import feeApi from '../../api/feeApi';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#16332e';
const ACCENT_BG = '#e6f4ea';

const FEE_GROUP_META = {
  BAT_BUOC: { label: 'Khoản thu bắt buộc', color: 'green' },
  THU_HO: { label: 'Thu hộ tiện ích', color: 'cyan' },
  TU_NGUYEN: { label: 'Đóng góp tự nguyện', color: 'blue' },
};
const STATUS_META = {
  CHUA_NOP: { label: 'Chưa nộp', color: 'orange', icon: <ClockCircleOutlined /> },
  NOP_MOT_PHAN: { label: 'Nộp một phần', color: 'gold', icon: <ExclamationCircleOutlined /> },
  DA_NOP_DU: { label: 'Đã nộp đủ', color: 'green', icon: <CheckCircleOutlined /> },
  QUA_HAN: { label: 'Quá hạn', color: 'red', icon: <ExclamationCircleOutlined /> },
  DA_DONG_GOP: { label: 'Đã đóng góp', color: 'blue', icon: <HeartOutlined /> },
};

function formatVND(val) {
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
}

function resolveFeeGroup(feeCode, feeName, rawGroup) {
  if (rawGroup === 'TU_NGUYEN' || rawGroup === 'THU_HO' || rawGroup === 'BAT_BUOC') {
    return rawGroup;
  }
  const code = String(feeCode || '').toUpperCase();
  const name = String(feeName || '').toLowerCase();
  if (code.startsWith('Q-') || name.includes('tự nguyện')) {
    return 'TU_NGUYEN';
  }
  if (code.startsWith('TH_') || code.startsWith('TH-') || name.includes('thu hộ')) {
    return 'THU_HO';
  }
  return 'BAT_BUOC';
}
export default function ResidentFeesPage({ currentUser }) {
  useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'RESIDENT', username: 'resident.demo' };
    } catch {
      return { role: 'RESIDENT', username: 'resident.demo' };
    }
  }, [currentUser]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [apartments, setApartments] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [feeList, setFeeList] = useState([]);
  const [voluntaryCategories, setVoluntaryCategories] = useState([]);

  const [selectedApartmentId, setSelectedApartmentId] = useState('');
  const [selectedPeriodId, setSelectedPeriodId] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [detailRecord, setDetailRecord] = useState(null);
  const [voluntaryAmount, setVoluntaryAmount] = useState(200000);

  const [voluntaryModalOpen, setVoluntaryModalOpen] = useState(false);
  const [selectedVolCategoryId, setSelectedVolCategoryId] = useState(null);
  const [selectedVolPeriodId, setSelectedVolPeriodId] = useState(null);

  const fetchPayablesData = useCallback(async () => {
    setLoading(true);
    try {
      const [payRes, catRes, periodRes] = await Promise.all([
        feeApi.getMyPayables(),
        feeApi.getCategories().catch(() => null),
        feeApi.getPeriods().catch(() => null),
      ]);

      const aptPayables = payRes?.data?.apartments || [];
      const periodItems = periodRes?.data?.items || [];
      const periodDueMap = new Map(
        periodItems.map((p) => [String(p.id), p.dueDate || p.endDate || '—'])
      );

      const aptOptions = [];
      const periodMap = new Map();
      const normalizedFees = [];

      aptPayables.forEach((apt) => {
        const aptId = String(apt.apartmentId);
        const aptCode = apt.apartmentCode || '—';
        aptOptions.push({
          id: aptId,
          maCanHo: aptCode,
        });

        (apt.periods || []).forEach((per) => {
          const perId = String(per.periodId);
          const perCode = per.periodCode || '';
          const perName = per.periodName || perCode;
          if (!periodMap.has(perId)) {
            periodMap.set(perId, {
              id: perId,
              label: `${perName} (${perCode})`,
              code: perCode,
              name: perName,
            });
          }

          (per.fees || []).forEach((fee) => {
            const nhomKhoanThu = resolveFeeGroup(fee.feeCode, fee.feeName, fee.group);
            const batBuoc = nhomKhoanThu !== 'TU_NGUYEN_DONG_GOP';
            const thanhTien = Number(fee.amount || 0);
            const daNop = Number(
              fee.paidAmount ??
                (fee.status === 'DA_NOP_DU' || fee.status === 'DA_DONG_GOP' ? thanhTien : 0)
            );
            const rawStatus =
              fee.status ||
              (!batBuoc && daNop > 0
                ? 'DA_DONG_GOP'
                : daNop >= thanhTien && thanhTien > 0
                ? 'DA_NOP_DU'
                : daNop > 0
                ? 'NOP_MOT_PHAN'
                : 'CHUA_NOP');

            normalizedFees.push({
              const basisObj =
  typeof fee.calculationBasis === 'object' && fee.calculationBasis !== null
    ? fee.calculationBasis
    : null;
const codeUpper = String(fee.feeCode || '').toUpperCase();
const isParking = codeUpper.includes('XE') || codeUpper.includes('OTO');
              id: String(fee.payableId),
              kyThuId: perId,
              maKy: perCode,
              tenKy: perName,
              canHoId: aptId,
              maCanHo: aptCode,
              loaiKhoanThuId: fee.categoryId ? String(fee.categoryId) : '',
              configurationId: fee.configurationId ? String(fee.configurationId) : '',
              tenKhoanThu: fee.feeName || fee.feeCode || 'Khoản phí',
              nhomKhoanThu,
              batBuoc,
              soLuong: Number(fee.quantity || 0),
              donViTinh: nhomKhoanThu === 'THU_HO' ? 'kỳ' : isParking ? 'xe' : batBuoc ? 'm²' : 'đợt',
donGiaChot: Number(fee.unitPrice || 0),
thanhTien,
daNop,
hanNop: fee.dueDate || periodDueMap.get(perId) || '-',
trangThai: rawStatus,
canCuTinhChat:
  typeof fee.calculationBasis === 'string' && fee.calculationBasis
    ? fee.calculationBasis
    : nhomKhoanThu === 'THU_HO'
    ? `Thu hộ tiện ích${basisObj?.nha_cung_cap ? ` (${basisObj.nha_cung_cap})` : ''}`
    : isParking
    ? `${Number(fee.quantity || 1)} xe × ${formatVND(fee.unitPrice)}/tháng`
    : batBuoc
    ? `Diện tích ${Number(fee.quantity || 0)} m² × Đơn giá ${formatVND(fee.unitPrice)}`
    : 'Khoản đóng góp tự nguyện theo đợt vận động (không bắt buộc mức cố định)',
              moTaChiTiet:
                fee.description ||
                'Khoản thu được phát hành chính thức từ Ban Quản Lý chung cư BlueMoon.',
            });
          });
        });
      });

      periodItems.forEach((p) => {
        const pid = String(p.id);
        if (!periodMap.has(pid)) {
          periodMap.set(pid, {
            id: pid,
            label: `${p.name} (${p.code})`,
            code: p.code,
            name: p.name,
            status: p.status,
          });
        }
      });

      const cats = (catRes?.data?.items || []).filter(
        (c) => c.group === 'TU_NGUYEN' || String(c.code || '').startsWith('Q-')
      );
      setVoluntaryCategories(cats);
      if (cats[0]?.id) setSelectedVolCategoryId(String(cats[0].id));

      const openPeriods = periodItems.filter((p) => p.status !== 'CLOSED' && p.status !== 'DA_CHOT');
      if (openPeriods[0]?.id) setSelectedVolPeriodId(String(openPeriods[0].id));

      setApartments(aptOptions);
      setPeriods(Array.from(periodMap.values()));
      setFeeList(normalizedFees);
      setSelectedApartmentId((prev) =>
        prev && aptOptions.some((a) => a.id === prev) ? prev : aptOptions[0]?.id || ''
      );
    } catch (err) {
      message.error(err?.message || 'Không tải được dữ liệu khoản phải nộp của căn hộ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayablesData();
  }, [fetchPayablesData]);

  const selectedApartment = useMemo(
    () =>
      apartments.find((a) => a.id === selectedApartmentId) ||
      apartments[0] ||
      null,
    [apartments, selectedApartmentId]
  );

  const apartmentFees = useMemo(() => {
    return feeList.filter((item) => {
      const matchApt = item.canHoId === selectedApartmentId;
      const matchPeriod = selectedPeriodId === 'ALL' || item.kyThuId === selectedPeriodId;
      const matchStatus = statusFilter === 'ALL' || item.trangThai === statusFilter;
      return matchApt && matchPeriod && matchStatus;
    });
  }, [feeList, selectedApartmentId, selectedPeriodId, statusFilter]);

  const summary = useMemo(() => {
    const allForApt = feeList.filter((item) => item.canHoId === selectedApartmentId);
    let tongPhaiThanhToan = 0;
    let daThanhToan = 0;
    let conPhaiNop = 0;
    let soKhoanChuaHoanTat = 0;

    allForApt.forEach((item) => {
      if (item.batBuoc) {
        tongPhaiThanhToan += item.thanhTien;
        daThanhToan += item.daNop;
        const remaining = Math.max(0, item.thanhTien - item.daNop);
        conPhaiNop += remaining;
        if (remaining > 0) soKhoanChuaHoanTat += 1;
      } else {
        daThanhToan += item.daNop;
      }
    });

    return {
      tongPhaiThanhToan,
      daThanhToan,
      conPhaiNop,
      soKhoanChuaHoanTat,
    };
  }, [feeList, selectedApartmentId]);

  const submitVoluntaryRegistration = async ({ categoryId, configurationId, periodId, amount }) => {
    if (!selectedApartmentId || !amount || amount <= 0) {
      message.warning('Vui lòng nhập số tiền đóng góp hợp lệ');
      return;
    }
    setSubmitting(true);
    try {
      let configId = configurationId;
      if (!configId && categoryId) {
        const cfgRes = await feeApi.getConfigurations(categoryId);
        const cfgs = cfgRes?.data?.items || [];
        const activeCfg =
          cfgs.find((c) => c.status === 'ACTIVE' || c.status === 'DANG_HIEU_LUC') || cfgs[0];
        configId = activeCfg?.id ? String(activeCfg.id) : null;
      }

      if (!categoryId || !configId || !periodId) {
        message.warning('Chưa có cấu hình đợt đóng góp khả dụng cho quỹ này');
        return;
      }

      await feeApi.registerVoluntaryFee(categoryId, {
        configurationId: configId,
        periodId: String(periodId),
        apartmentId: String(selectedApartmentId),
        amount: Number(amount),
      });

      message.success(`Đã đăng ký đóng góp ${formatVND(amount)}`);
      setDetailRecord(null);
      setVoluntaryModalOpen(false);
      await fetchPayablesData();
    } catch (err) {
      message.error(err?.message || 'Đăng ký đóng góp tự nguyện thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmVoluntary = () => {
    if (!detailRecord) return;
    submitVoluntaryRegistration({
      categoryId: detailRecord.loaiKhoanThuId,
      configurationId: detailRecord.configurationId,
      periodId: detailRecord.kyThuId,
      amount: voluntaryAmount,
    });
  };

  const columns = [
    {
      title: 'Kỳ thu / Đợt vận động',
      key: 'period',
      width: 220,
      render: (_, rec) => (
        <Space direction="vertical" size={0}>
          <Text strong>{rec.tenKy}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Mã kỳ: {rec.maKy}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Khoản phí',
      key: 'feeName',
      width: 220,
      render: (_, rec) => (
        <Space direction="vertical" size={2}>
          <Text strong style={{ color: PRIMARY_COLOR }}>
            {rec.tenKhoanThu}
          </Text>
          <Tag color={FEE_GROUP_META[rec.nhomKhoanThu]?.color || 'default'}>
            {FEE_GROUP_META[rec.nhomKhoanThu]?.label}
          </Tag>
        </Space>
      ),
    },
    {
      title: 'Căn cứ tính phí',
      key: 'basis',
      width: 230,
render: (_, rec) =>
  rec.nhomKhoanThu === 'THU_HO' ? (
    <Space direction="vertical" size={0}>
      <Text>{rec.canCuTinhChat}</Text>
      <Text type="secondary" style={{ fontSize: 12 }}>
        Theo thông báo nhà cung cấp
      </Text>
    </Space>
  ) : rec.batBuoc ? (
    <Space direction="vertical" size={0}>
      <Text>
        {rec.soLuong} {rec.donViTinh} × {formatVND(rec.donGiaChot)}
      </Text>
      <Text type="secondary" style={{ fontSize: 12 }}>
        {rec.donViTinh === 'xe' ? 'Phí gửi xe hàng tháng' : 'Theo diện tích căn hộ'}
      </Text>
    </Space>
  ) : (
    <Text type="secondary">Tự nguyện theo đợt (không định mức)</Text>
  ),
    },
    {
      title: 'Phải nộp (VNĐ)',
      key: 'thanhTien',
      align: 'right',
      width: 140,
      render: (_, rec) =>
        rec.batBuoc ? (
          <Text strong>{formatVND(rec.thanhTien)}</Text>
        ) : rec.daNop > 0 ? (
          <Text strong style={{ color: '#0958d9' }}>
            {formatVND(rec.daNop)}
          </Text>
        ) : (
          <Text type="secondary">Tùy tâm</Text>
        ),
    },
    {
      title: 'Còn phải thanh toán',
      key: 'remaining',
      align: 'right',
      width: 155,
      render: (_, rec) => {
        if (!rec.batBuoc) {
          return rec.daNop > 0 ? (
            <Tag color="blue">Đã ủng hộ</Tag>
          ) : (
            <Text type="secondary">Không bắt buộc</Text>
          );
        }
        const conLai = Math.max(0, rec.thanhTien - rec.daNop);
        return (
          <Text strong style={{ color: conLai > 0 ? '#cf1322' : '#2e7d32' }}>
            {formatVND(conLai)}
          </Text>
        );
      },
    },
    {
      title: 'Hạn nộp',
      dataIndex: 'hanNop',
      key: 'hanNop',
      width: 115,
      render: (val) => <Text strong>{val}</Text>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 145,
      render: (st) => {
        const cfg = STATUS_META[st] || { label: st, color: 'default' };
        return (
          <Tag icon={cfg.icon} color={cfg.color}>
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title: 'Chi tiết',
      key: 'action',
      width: 105,
      fixed: 'right',
      render: (_, rec) => (
        <Button
          size="small"
          icon={<EyeOutlined />}
          onClick={() => {
            setDetailRecord(rec);
            setVoluntaryAmount(rec.daNop > 0 ? rec.daNop : 200000);
          }}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  if (loading) {
    return (
      <Card style={{ textAlign: 'center', padding: '48px 0' }}>
        <Spin size="large" />
      </Card>
    );
  }

  if (!selectedApartment) {
    return (
      <Card style={{ marginTop: 16 }}>
        <Empty description="Tài khoản của bạn chưa được cấp quyền truy cập căn hộ nào (QUYEN_CAN_HO). Vui lòng liên hệ Ban Quản Lý." />
      </Card>
    );
  }

  return (
    <div style={{ padding: 4 }}>
           <div
        style={{
          marginBottom: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, color: PRIMARY_COLOR }}>
            Khoản phí & Nghĩa vụ thanh toán của tôi
          </Title>
          <Text type="secondary">
            Theo dõi chi tiết các khoản phí dịch vụ, phí quản lý, căn cứ tính, hạn nộp và tổng phải thanh toán
          </Text>
        </div>

        <Space wrap>
          {voluntaryCategories.length > 0 && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              style={{ backgroundColor: PRIMARY_COLOR }}
              onClick={() => {
                setVoluntaryAmount(200000);
                setVoluntaryModalOpen(true);
              }}
            >
              Đăng ký đóng góp tự nguyện
            </Button>
          )}
          <HomeOutlined style={{ color: PRIMARY_COLOR }} />
          <Text strong>Căn hộ:</Text>
          <Select
            style={{ width: 200 }}
            value={selectedApartmentId}
            onChange={setSelectedApartmentId}
            options={apartments.map((a) => ({
              label: a.maCanHo,
              value: a.id,
            }))}
          />
        </Space>
      </div>

      {/* 3 CARD TỔNG HỢP US07 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: `4px solid ${PRIMARY_COLOR}` }}>
            <Statistic
              title={`Tổng phải thanh toán (${selectedApartment.maCanHo})`}
              value={summary.tongPhaiThanhToan}
              suffix="đ"
              prefix={<DollarOutlined />}
              valueStyle={{ color: PRIMARY_COLOR }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card style={{ borderLeft: '4px solid #2e7d32' }}>
            <Statistic
              title="Tổng đã thanh toán & đóng góp"
              value={summary.daThanhToan}
              suffix="đ"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#2e7d32' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card
            style={{
              borderLeft: '4px solid #cf1322',
              backgroundColor: summary.conPhaiNop > 0 ? '#fff2f0' : ACCENT_BG,
            }}
          >
            <Statistic
              title={`Tổng còn phải thanh toán (${summary.soKhoanChuaHoanTat} khoản)`}
              value={summary.conPhaiNop}
              suffix="đ"
              prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: summary.conPhaiNop > 0 ? '#cf1322' : '#2e7d32' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title={
          <Space>
            <FileTextOutlined style={{ color: PRIMARY_COLOR }} />
            <span>Bảng kê chi tiết khoản phí — Căn hộ {selectedApartment.maCanHo}</span>
          </Space>
        }
      >
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={12}>
            <Select
              style={{ width: '100%' }}
              value={selectedPeriodId}
              onChange={setSelectedPeriodId}
              options={[
                { id: 'ALL', label: 'Tất cả kỳ thu & đợt vận động' },
                ...periods,
              ].map((p) => ({ label: p.label, value: p.id }))}
            />
          </Col>
          <Col xs={24} md={12}>
            <Select
              style={{ width: '100%' }}
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { label: 'Tất cả trạng thái', value: 'ALL' },
                { label: 'Chưa nộp', value: 'CHUA_NOP' },
                { label: 'Nộp một phần', value: 'NOP_MOT_PHAN' },
                { label: 'Quá hạn', value: 'QUA_HAN' },
                { label: 'Đã nộp đủ', value: 'DA_NOP_DU' },
                { label: 'Đã đóng góp (Tự nguyện)', value: 'DA_DONG_GOP' },
              ]}
            />
          </Col>
        </Row>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={apartmentFees}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} khoản phí` }}
          scroll={{ x: 1120 }}
        />
      </Card>

      {/* MODAL CHI TIẾT CĂN CỨ TÍNH PHÍ (US07) */}
      <Modal
        title={`Chi tiết khoản phí — ${detailRecord?.tenKhoanThu || ''}`}
        open={Boolean(detailRecord)}
        onCancel={() => setDetailRecord(null)}
        footer={
          detailRecord && !detailRecord.batBuoc && detailRecord.daNop === 0 ? (
            <Space>
              <Button onClick={() => setDetailRecord(null)}>Đóng</Button>
              <Button
                type="primary"
                loading={submitting}
                style={{ backgroundColor: PRIMARY_COLOR }}
                onClick={handleConfirmVoluntary}
              >
                Xác nhận mức đóng góp tự nguyện
              </Button>
            </Space>
          ) : (
            <Button
              type="primary"
              style={{ backgroundColor: PRIMARY_COLOR }}
              onClick={() => setDetailRecord(null)}
            >
              Đóng
            </Button>
          )
        }
        width={640}
      >
        {detailRecord && (
          <>
            <Descriptions bordered size="small" column={1}>
              <Descriptions.Item label="Căn hộ">{detailRecord.maCanHo}</Descriptions.Item>
              <Descriptions.Item label="Kỳ thu / Đợt">
                {detailRecord.tenKy} ({detailRecord.maKy})
              </Descriptions.Item>
              <Descriptions.Item label="Loại khoản thu">
                <Tag color={FEE_GROUP_META[detailRecord.nhomKhoanThu]?.color}>
                  {FEE_GROUP_META[detailRecord.nhomKhoanThu]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Căn cứ tính phí">
                <Text strong>{detailRecord.canCuTinhChat}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Mô tả khoản thu">{detailRecord.moTaChiTiet}</Descriptions.Item>
              <Descriptions.Item label="Hạn nộp quy định">
                <Text strong>{detailRecord.hanNop}</Text>
              </Descriptions.Item>
              {detailRecord.batBuoc && (
                <>
                  <Descriptions.Item label="Tổng tiền phải nộp">
                    <Text strong>{formatVND(detailRecord.thanhTien)}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Đã thanh toán">
                    {formatVND(detailRecord.daNop)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Số tiền còn phải thanh toán">
                    <Text strong style={{ color: '#cf1322', fontSize: 15 }}>
                      {formatVND(Math.max(0, detailRecord.thanhTien - detailRecord.daNop))}
                    </Text>
                  </Descriptions.Item>
                </>
              )}
            </Descriptions>

            {!detailRecord.batBuoc && detailRecord.daNop === 0 && (
              <>
                <Divider />
                <Alert
                  type="info"
                  showIcon
                  style={{ marginBottom: 12 }}
                  message="Đây là khoản đóng góp tự nguyện theo đợt, hộ gia đình có thể nhập mức ủng hộ tùy tâm."
                />
                <Space>
                  <Text strong>Số tiền ủng hộ (VNĐ):</Text>
                  <InputNumber
                    min={10000}
                    step={50000}
                    value={voluntaryAmount}
                    onChange={(v) => setVoluntaryAmount(v)}
                    style={{ width: 200 }}
                  />
                </Space>
              </>
            )}
          </>
        )}
      </Modal>

      {/* MODAL ĐĂNG KÝ ĐÓNG GÓP TỰ NGUYỆN MỚI */}
      <Modal
        title="Đăng ký đóng góp quỹ tự nguyện"
        open={voluntaryModalOpen}
        onCancel={() => setVoluntaryModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setVoluntaryModalOpen(false)}>
            Hủy
          </Button>,
          <Button
            key="ok"
            type="primary"
            loading={submitting}
            style={{ backgroundColor: PRIMARY_COLOR }}
            onClick={() =>
              submitVoluntaryRegistration({
                categoryId: selectedVolCategoryId,
                periodId: selectedVolPeriodId,
                amount: voluntaryAmount,
              })
            }
          >
            Xác nhận đăng ký đóng góp
          </Button>,
        ]}
      >
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <div>
            <Text strong>Chọn quỹ đóng góp tự nguyện:</Text>
            <Select
              style={{ width: '100%', marginTop: 4 }}
              value={selectedVolCategoryId}
              onChange={setSelectedVolCategoryId}
              options={voluntaryCategories.map((c) => ({
                label: `${c.name} (${c.code})`,
                value: String(c.id),
              }))}
            />
          </div>
          <div>
            <Text strong>Kỳ / Đợt vận động:</Text>
            <Select
              style={{ width: '100%', marginTop: 4 }}
              value={selectedVolPeriodId}
              onChange={setSelectedVolPeriodId}
              options={periods.map((p) => ({
                label: p.label,
                value: p.id,
              }))}
            />
          </div>
          <div>
            <Text strong>Số tiền tự nguyện ủng hộ (VNĐ):</Text>
            <InputNumber
              style={{ width: '100%', marginTop: 4 }}
              min={10000}
              step={50000}
              value={voluntaryAmount}
              onChange={(v) => setVoluntaryAmount(v)}
            />
          </div>
        </Space>
      </Modal>
    </div>
  );
}
