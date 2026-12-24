import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, Select, Table, Tag, Typography, message } from 'antd';
import { SendOutlined } from '@ant-design/icons';
import { api } from '../../api';
import { PAYMENT_SOURCES, sourceOptions, formatVND, formatTime } from '../s11/paymentShared';

const { Title, Text } = Typography;

export default function PaymentProofPage() {
  const [apartments, setApartments] = useState([]);
  const [payables, setPayables] = useState([]);
  const [apartmentId, setApartmentId] = useState(null);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [form] = Form.useForm();
  const source = Form.useWatch('transactionSource', form) || 'CHUYEN_KHOAN';

  useEffect(() => {
    Promise.all([api('GET', '/apartments?page=1&size=100'), api('GET', '/me/payables')])
      .then(([apts, dues]) => {
        const items = apts?.items || [];
        setApartments(items);
        setPayables(dues?.apartments || []);
        setApartmentId(items[0]?.id ?? null);
      })
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const apartment = apartments.find((a) => a.id === apartmentId);
  const current = payables.find((a) => a.apartmentId === apartmentId);
  const fees = (current?.periods || []).flatMap((p) =>
    p.fees.filter((f) => Number(f.remainingAmount) > 0).map((f) => ({ ...f, periodCode: p.periodCode }))
  );

  // Backend chưa lưu khoản cư dân chọn: ô này chỉ để điền nhanh số tiền và nội dung
  const fillFrom = (payableId) => {
    const fee = fees.find((f) => f.payableId === payableId);
    form.setFieldsValue({
      declaredAmount: Number(fee ? fee.remainingAmount : current?.remainingAmount) || undefined,
      transactionInfo: fee
        ? `${apartment.code} nop ${fee.feeName} ${fee.periodCode}`
        : `${apartment.code} nop gop phi`,
    });
  };

  const submit = async (values) => {
    setSending(true);
    try {
      const data = await api('POST', '/me/payment-evidences', {
        apartmentId,
        transactionSource: values.transactionSource,
        externalTransactionId: values.externalTransactionId?.trim() || null,
        declaredAmount: values.declaredAmount,
        transactionInfo: values.transactionInfo.trim(),
      });
      setSent((list) => [data, ...list]);
      form.resetFields();
      message.success('Đã gửi minh chứng. Giao dịch đang chờ kế toán đối soát.');
    } catch (e) {
      message.error(e.message);
    } finally {
      setSending(false);
    }
  };

  if (loadError) return <Alert type="error" showIcon title={loadError} />;

  return (
    <div>
      <Title level={4}>Gửi minh chứng thanh toán</Title>
      <Card title="Tài khoản nhận phí BQL" style={{ marginBottom: 16 }}>
        <Text>Vietcombank, Chi nhánh Hà Nội</Text>
        <br />
        <Text>Số tài khoản: </Text>
        <Text copyable strong>0011001998888</Text>
        <br />
        <Text>Đơn vị thụ hưởng: BAN QUAN LY CHUNG CU BLUEMOON</Text>
      </Card>

      <Card loading={loading} style={{ marginBottom: 16 }}>
        <Text>
          Căn hộ:{' '}
          <Select
            aria-label="Căn hộ"
            style={{ width: 200, marginRight: 16 }}
            value={apartmentId}
            options={apartments.map((a) => ({ value: a.id, label: a.code }))}
            onChange={(id) => {
              setApartmentId(id);
              form.resetFields();
            }}
          />
          Còn nợ: <Text strong>{formatVND(current?.remainingAmount)}</Text>
        </Text>

        <Form
          form={form}
          layout="vertical"
          style={{ marginTop: 16, maxWidth: 640 }}
          initialValues={{ transactionSource: 'CHUYEN_KHOAN' }}
          onFinish={submit}
        >
          <Form.Item label="Điền nhanh theo khoản còn nợ">
            <Select
              allowClear
              placeholder="Chọn khoản phải nộp"
              onChange={fillFrom}
              options={fees.map((f) => ({
                value: f.payableId,
                label: `${f.feeName} (${f.periodCode}): ${formatVND(f.remainingAmount)}`,
              }))}
            />
          </Form.Item>
          <Form.Item name="declaredAmount" label="Số tiền đã nộp (VNĐ)" rules={[{ required: true, message: 'Nhập số tiền' }]}>
            <InputNumber style={{ width: '100%' }} min={1} />
          </Form.Item>
          <Form.Item name="transactionSource" label="Nguồn giao dịch" rules={[{ required: true }]}>
            <Select options={sourceOptions} />
          </Form.Item>
          <Form.Item
            name="externalTransactionId"
            label="Mã giao dịch / số bút toán"
            rules={[{ required: source !== 'TIEN_MAT', whitespace: true, message: 'Bắt buộc với chuyển khoản và ví điện tử' }]}
          >
            <Input maxLength={120} />
          </Form.Item>
          <Form.Item
            name="transactionInfo"
            label="Nội dung giao dịch"
            rules={[{ required: true, whitespace: true, message: 'Nhập nội dung giao dịch' }]}
          >
            <Input.TextArea rows={2} maxLength={255} />
          </Form.Item>
          <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={sending} disabled={!apartmentId}>
            Gửi minh chứng
          </Button>
        </Form>
      </Card>

      <Card title="Minh chứng vừa gửi trong phiên này">
        <Table
          rowKey="evidenceId"
          dataSource={sent}
          pagination={false}
          scroll={{ x: 600 }}
          columns={[
            { title: 'Căn hộ', dataIndex: 'apartmentCode' },
            { title: 'Số tiền', dataIndex: 'declaredAmount', render: formatVND },
            { title: 'Nguồn', dataIndex: 'transactionSource', render: (v) => PAYMENT_SOURCES[v] || v },
            { title: 'Thời gian gửi', dataIndex: 'submittedAt', render: formatTime },
            { title: 'Trạng thái', render: () => <Tag color="processing">Chờ đối soát</Tag> },
          ]}
        />
      </Card>
    </div>
  );
}
