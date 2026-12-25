import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Button, Card, DatePicker, Descriptions, Form, Image, Input, InputNumber, Modal, Select,
  Space, Table, Tag, Typography, Upload, message,
} from 'antd';
import { BankOutlined, EyeOutlined, HomeOutlined, SendOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getEvidenceImage, getMyPaymentEvidences, getMyPayables, mapEvidenceToRow, submitPaymentEvidence,
  uploadEvidenceImage,
} from '../../api/paymentReconciliationApi';

const { Title, Text } = Typography;
const SOURCE_LABELS = {
  CHUYEN_KHOAN: 'Chuyển khoản ngân hàng',
  VI_DIEN_TU: 'Ví điện tử',
  TIEN_MAT: 'Tiền mặt tại quầy BQL',
};
const STATUS_META = {
  CHO_DOI_SOAT: { label: 'Chờ kế toán đối soát', color: 'processing' },
  DA_CHAP_NHAN: { label: 'Đã xác nhận', color: 'success' },
  BI_TU_CHOI: { label: 'Bị từ chối', color: 'error' },
};
const formatVND = (value) => `${Number(value || 0).toLocaleString('vi-VN')} đ`;
const formatTime = (value) => (value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : '—');

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function EvidenceImage({ filePath }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setUrl('');
    setFailed(false);
    getEvidenceImage(filePath)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [filePath]);
  if (failed) return <Text type="danger">Không tải được ảnh</Text>;
  return url ? <Image src={url} width={240} alt="Ảnh minh chứng" /> : <Text type="secondary">Đang tải ảnh…</Text>;
}

export default function PaymentProofPage() {
  const [apartments, setApartments] = useState([]);
  const [selectedApartmentId, setSelectedApartmentId] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [detail, setDetail] = useState(null);
  const [form] = Form.useForm();
  const [imageFile, setImageFile] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [payables, evidence] = await Promise.all([
        getMyPayables(),
        getMyPaymentEvidences(),
      ]);
      const nextApartments = payables?.apartments || [];
      setApartments(nextApartments);
      setSubmissions((evidence || []).map(mapEvidenceToRow));
      setSelectedApartmentId((current) =>
        nextApartments.some((item) => String(item.apartmentId) === String(current))
          ? current
          : nextApartments[0]?.apartmentId || null
      );
    } catch (error) {
      setLoadError(error.message || 'Không tải được khoản phải nộp và minh chứng thanh toán.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const apartment = useMemo(
    () => apartments.find((item) => String(item.apartmentId) === String(selectedApartmentId)),
    [apartments, selectedApartmentId]
  );
  const openPayables = useMemo(
    () => (apartment?.periods || []).flatMap((period) =>
      (period.fees || [])
        // /me/payables trả amount và paidAmount, số còn nợ tính ở đây nếu chưa có sẵn
        .map((fee) => ({
          ...fee,
          remainingAmount:
            fee.remainingAmount ?? Math.max(Number(fee.amount || 0) - Number(fee.paidAmount || 0), 0),
        }))
        .filter((fee) => Number(fee.remainingAmount) > 0)
        .map((fee) => ({
          ...fee,
          periodId: period.periodId,
          periodCode: period.periodCode,
          dueDate: period.dueDate,
        }))
    ),
    [apartment]
  );
  const apartmentSubmissions = useMemo(
    () => submissions.filter((item) => String(item.apartmentId) === String(selectedApartmentId)),
    [submissions, selectedApartmentId]
  );

  const selectPayable = (payableId) => {
    const selected = openPayables.find((item) => String(item.payableId) === String(payableId));
    const amount = selected
      ? Number(selected.remainingAmount)
      : openPayables.reduce((sum, item) => sum + Number(item.remainingAmount), 0);
    const description = selected
      ? `${apartment?.apartmentCode} nop ${selected.feeName} ${selected.periodCode}`
      : `${apartment?.apartmentCode} nop gop phi`;
    form.setFieldsValue({ declaredAmount: amount || undefined, transactionInfo: description });
  };

  const submit = async (values) => {
    if (!apartment) return;
    setSending(true);
    try {
      const transactionTime = values.transactionTime?.format('YYYY-MM-DD HH:mm:ss');
      const transactionInfo = [
        values.transactionInfo.trim(),
        transactionTime ? `Thời gian giao dịch: ${transactionTime}` : '',
      ].filter(Boolean).join(' | ').slice(0, 255);
      const filePath = imageFile ? (await uploadEvidenceImage(imageFile)).fileUrl : null;
      const evidence = await submitPaymentEvidence({
        apartmentId: String(apartment.apartmentId),
        payableId: values.payableId ? String(values.payableId) : null,
        transactionSource: values.transactionSource,
        externalTransactionId: values.externalTransactionId?.trim() || null,
        declaredAmount: values.declaredAmount,
        transactionInfo,
        filePath,
      });
      const row = mapEvidenceToRow(evidence);
      setSubmissions((current) => [row, ...current.filter((item) => item.id !== row.id)]);
      form.resetFields();
      setImageFile(null);
      message.success('Đã gửi minh chứng. Giao dịch đang chờ Kế toán đối soát.');
    } catch (error) {
      message.error(error.message || 'Không gửi được minh chứng thanh toán.');
    } finally {
      setSending(false);
    }
  };

  const columns = [
    { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode', width: 100 },
    {
      title: 'Số tiền khai báo', dataIndex: 'declaredAmount', key: 'declaredAmount',
      align: 'right', render: formatVND,
    },
    {
      title: 'Nguồn / Mã giao dịch', key: 'source',
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Text>{SOURCE_LABELS[row.transactionSource] || row.transactionSource}</Text>
          <Text type="secondary">{row.externalTransactionId || '—'}</Text>
        </Space>
      ),
    },
    { title: 'Thời gian gửi', dataIndex: 'submittedAt', key: 'submittedAt', render: formatTime },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (status) => {
        const meta = STATUS_META[status] || { label: status || '—', color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Chi tiết', key: 'action',
      render: (_, row) => (
        <Button size="small" icon={<EyeOutlined />} onClick={() => setDetail(row)}>Xem</Button>
      ),
    },
  ];

  return (
    <div style={{ padding: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Gửi minh chứng thanh toán (S10)</Title>
          <Text type="secondary">Khai báo giao dịch để Kế toán kiểm tra và xác nhận tiền thực nhận.</Text>
        </div>
        <Space>
          <HomeOutlined />
          <Text strong>Căn hộ:</Text>
          <Select
            aria-label="Căn hộ"
            loading={loading}
            value={selectedApartmentId}
            style={{ width: 200 }}
            placeholder="Chọn căn hộ"
            options={apartments.map((item) => ({
              value: item.apartmentId,
              label: item.apartmentCode,
            }))}
            onChange={(value) => {
              setSelectedApartmentId(value);
              setImageFile(null);
              form.resetFields(['payableId', 'declaredAmount', 'transactionInfo']);
            }}
          />
        </Space>
      </div>

      {loadError && <Alert type="error" showIcon message={loadError} action={<Button onClick={loadData}>Thử lại</Button>} style={{ marginBottom: 16 }} />}

      <Card title={<Space><BankOutlined />Thông tin giao dịch — căn hộ {apartment?.apartmentCode || '—'}</Space>}>
        <Form
          form={form}
          layout="vertical"
          initialValues={{ transactionSource: 'CHUYEN_KHOAN', transactionTime: dayjs() }}
          onFinish={submit}
        >
          <Form.Item name="payableId" label="Khoản nợ tham khảo (Kế toán sẽ phân bổ sau)">
            <Select
              allowClear
              placeholder="Chọn khoản nợ hoặc để trống để nộp gộp"
              onChange={selectPayable}
              options={openPayables.map((item) => ({
                value: item.payableId,
                label: `${item.feeName} (${item.periodCode}) — còn nợ ${formatVND(item.remainingAmount)}`,
              }))}
            />
          </Form.Item>
          <Form.Item name="declaredAmount" label="Số tiền đã chuyển (VNĐ)" rules={[{ required: true, message: 'Nhập số tiền giao dịch' }, { type: 'number', min: 0.01, message: 'Số tiền phải lớn hơn 0' }]}>
            <InputNumber style={{ width: '100%' }} min={0.01} precision={2} />
          </Form.Item>
          <Form.Item name="transactionSource" label="Nguồn giao dịch" rules={[{ required: true }]}>
            <Select options={Object.entries(SOURCE_LABELS).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
          <Form.Item
            noStyle
            shouldUpdate={(previous, current) => previous.transactionSource !== current.transactionSource}
          >
            {({ getFieldValue }) => {
              const source = getFieldValue('transactionSource');
              return (
                <Form.Item
                  name="externalTransactionId"
                  label="Mã giao dịch ngoài / số bút toán"
                  rules={source === 'TIEN_MAT' ? [] : [{ required: true, message: 'Nhập mã giao dịch ngân hàng hoặc ví' }]}
                >
                  <Input maxLength={120} />
                </Form.Item>
              );
            }}
          </Form.Item>
          <Form.Item name="transactionTime" label="Thời gian giao dịch" rules={[{ required: true, message: 'Chọn thời gian giao dịch' }]}>
            <DatePicker showTime format="YYYY-MM-DD HH:mm:ss" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="transactionInfo" label="Nội dung giao dịch" rules={[{ required: true, whitespace: true, message: 'Nhập nội dung giao dịch' }]}>
            <Input.TextArea rows={3} maxLength={210} placeholder="Ví dụ: A-101 nộp phí tháng 12" />
          </Form.Item>
          <Form.Item label="Ảnh biên lai (JPEG, PNG, WEBP, tối đa 5MB)">
            <Upload
              accept={IMAGE_TYPES.join(',')}
              maxCount={1}
              fileList={imageFile ? [{ uid: imageFile.uid, name: imageFile.name }] : []}
              beforeUpload={(file) => {
                if (!IMAGE_TYPES.includes(file.type) || file.size > 5 * 1024 * 1024) {
                  message.error('Chỉ nhận ảnh JPEG, PNG, WEBP tối đa 5MB');
                } else {
                  setImageFile(file);
                }
                return false;
              }}
              onRemove={() => setImageFile(null)}
            >
              <Button icon={<UploadOutlined />}>Chọn ảnh</Button>
            </Upload>
          </Form.Item>
          <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={sending} disabled={!apartment}>
            Gửi minh chứng
          </Button>
        </Form>
      </Card>

      <Card title={`Minh chứng đã gửi — căn hộ ${apartment?.apartmentCode || '—'}`} style={{ marginTop: 16 }}>
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={apartmentSubmissions}
          pagination={{ pageSize: 5 }}
          locale={{ emptyText: 'Chưa có minh chứng thanh toán' }}
          scroll={{ x: 760 }}
        />
      </Card>

      <Modal title="Chi tiết minh chứng" open={Boolean(detail)} onCancel={() => setDetail(null)} footer={null}>
        {detail && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="Căn hộ">{detail.apartmentCode}</Descriptions.Item>
            <Descriptions.Item label="Số tiền">{formatVND(detail.declaredAmount)}</Descriptions.Item>
            <Descriptions.Item label="Nguồn giao dịch">{SOURCE_LABELS[detail.transactionSource] || detail.transactionSource}</Descriptions.Item>
            <Descriptions.Item label="Mã giao dịch ngoài">{detail.externalTransactionId || '—'}</Descriptions.Item>
            <Descriptions.Item label="Thời gian gửi">{formatTime(detail.submittedAt)}</Descriptions.Item>
            <Descriptions.Item label="Nội dung">{detail.transactionInfo || '—'}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={STATUS_META[detail.status]?.color || 'default'}>{STATUS_META[detail.status]?.label || detail.status}</Tag>
            </Descriptions.Item>
            {detail.filePath && (
              <Descriptions.Item label="Ảnh biên lai"><EvidenceImage filePath={detail.filePath} /></Descriptions.Item>
            )}
            {detail.rejectionReason && <Descriptions.Item label="Lý do từ chối"><Text type="danger">{detail.rejectionReason}</Text></Descriptions.Item>}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
