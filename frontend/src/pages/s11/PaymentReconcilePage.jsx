import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, DatePicker, Descriptions, Form, Input, InputNumber, Modal, Space, Table, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { api, apiText } from '../../api';
import { PAYMENT_SOURCES, formatVND, formatTime, toCents, allocateInOrder } from './paymentShared';

const { Title, Text } = Typography;
const BASE_PATH = '/accounting/payment-reconciliations';

export default function PaymentReconcilePage({ currentUser }) {
  const allowed = ['ADMIN', 'ACCOUNTANT'].includes(currentUser?.role);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(allowed);
  const [keyword, setKeyword] = useState('');
  const [detail, setDetail] = useState(null);
  const [allocations, setAllocations] = useState({});
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [approveForm] = Form.useForm();
  const [rejectForm] = Form.useForm();
  const received = Form.useWatch('receivedAmount', approveForm);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRecords((await api('GET', BASE_PATH)) || []);
    } catch (e) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (allowed) load();
  }, [allowed, load]);

  const open = async (record) => {
    try {
      const data = await api('GET', `${BASE_PATH}/${record.evidenceId}`);
      setDetail(data);
      setAllocations(allocateInOrder(data.evidence.declaredAmount, data.openPayables));
    } catch (e) {
      message.error(e.message);
      load();
    }
  };

  const close = () => {
    setDetail(null);
    setRejecting(false);
    rejectForm.resetFields();
  };

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
      close();
      await load();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = ({ receivedAmount, receivedAt }) => {
    const items = detail.openPayables
      .map((p) => ({ payableId: p.payableId, amount: allocations[p.payableId] || 0 }))
      .filter((a) => a.amount > 0);
    const total = items.reduce((sum, a) => sum + toCents(a.amount), 0);
    if (total !== toCents(receivedAmount)) {
      message.error('Tổng phân bổ phải bằng số tiền thực nhận');
      return;
    }
    run(async () => {
      const data = await api('POST', `${BASE_PATH}/${detail.evidence.evidenceId}/confirm`, {
        receivedAmount,
        receivedAt: receivedAt.format('YYYY-MM-DDTHH:mm:ss'),
        allocations: items,
      });
      setReceipt(data.receiptNumber);
    });
  };

  const reject = ({ reason }) =>
    run(async () => {
      await api('POST', `${BASE_PATH}/${detail.evidence.evidenceId}/reject`, { reason: reason.trim() });
      message.success('Đã từ chối minh chứng');
    });

  // Mở cửa sổ ngay khi bấm để không bị chặn popup, rồi nạp HTML đã xác thực
  const openReceipt = async () => {
    const tab = window.open('', '_blank');
    try {
      const html = await apiText(`/receipts/${encodeURIComponent(receipt)}`);
      tab.location.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    } catch (e) {
      tab?.close();
      message.error(e.message);
    }
  };

  if (!allowed) return <Alert type="error" showIcon title="Bạn không có quyền đối soát thanh toán" />;

  const q = keyword.trim().toLowerCase();
  const rows = records.filter((r) =>
    !q || `${r.apartmentCode} ${r.externalTransactionId || ''}`.toLowerCase().includes(q)
  );
  const evidence = detail?.evidence;

  return (
    <div>
      <Title level={4}>Đối soát thanh toán</Title>
      {receipt && (
        <Alert
          type="success"
          showIcon
          style={{ marginBottom: 16 }}
          title={`Đã xác nhận và phát hành biên nhận ${receipt}`}
          action={<Button onClick={openReceipt}>Xem biên nhận</Button>}
        />
      )}
      <Card>
        <Space style={{ marginBottom: 16 }} wrap>
          <Input.Search allowClear placeholder="Tìm căn hộ, mã giao dịch" onChange={(e) => setKeyword(e.target.value)} />
          <Button onClick={load}>Tải lại</Button>
          <Text type="secondary">{records.length} giao dịch chờ đối soát</Text>
        </Space>
        <Table
          rowKey="evidenceId"
          loading={loading}
          dataSource={rows}
          scroll={{ x: 750 }}
          columns={[
            { title: 'Căn hộ', dataIndex: 'apartmentCode' },
            { title: 'Số tiền khai báo', dataIndex: 'declaredAmount', render: formatVND },
            { title: 'Nguồn', dataIndex: 'transactionSource', render: (v) => PAYMENT_SOURCES[v] || v },
            { title: 'Mã giao dịch', dataIndex: 'externalTransactionId', render: (v) => v || '—' },
            { title: 'Thời gian gửi', dataIndex: 'submittedAt', render: formatTime },
            { title: 'Thao tác', render: (_, r) => <Button type="primary" onClick={() => open(r)}>Đối soát</Button> },
          ]}
        />
      </Card>

      <Modal title="Hồ sơ đối soát" open={Boolean(detail)} onCancel={close} footer={null} width={720} destroyOnHidden>
        {evidence && (
          <>
            <Descriptions bordered column={1} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Căn hộ">{evidence.apartmentCode}</Descriptions.Item>
              <Descriptions.Item label="Cư dân khai báo">{formatVND(evidence.declaredAmount)}</Descriptions.Item>
              <Descriptions.Item label="Mã giao dịch">{evidence.externalTransactionId || '—'}</Descriptions.Item>
              <Descriptions.Item label="Nội dung">{evidence.transactionInfo || '—'}</Descriptions.Item>
            </Descriptions>
            <Form
              form={approveForm}
              layout="vertical"
              preserve={false}
              initialValues={{ receivedAmount: Number(evidence.declaredAmount), receivedAt: dayjs() }}
              onFinish={confirm}
            >
              <Form.Item name="receivedAmount" label="Số tiền thực nhận (VNĐ)" rules={[{ required: true, message: 'Nhập số tiền' }]}>
                <InputNumber
                  style={{ width: '100%' }}
                  min={0.01}
                  onChange={(v) => setAllocations(allocateInOrder(v, detail.openPayables))}
                />
              </Form.Item>
              <Form.Item name="receivedAt" label="Thời điểm nhận tiền" rules={[{ required: true, message: 'Chọn thời điểm' }]}>
                <DatePicker showTime style={{ width: '100%' }} />
              </Form.Item>
              <Table
                rowKey="payableId"
                size="small"
                pagination={false}
                dataSource={detail.openPayables}
                columns={[
                  { title: 'Khoản phải nộp', dataIndex: 'feeName' },
                  { title: 'Hạn nộp', dataIndex: 'dueDate' },
                  { title: 'Còn nợ', dataIndex: 'remainingAmount', render: formatVND },
                  {
                    title: 'Phân bổ',
                    render: (_, p) => (
                      <InputNumber
                        aria-label={`Phân bổ ${p.feeName}`}
                        min={0}
                        max={Number(p.remainingAmount)}
                        value={allocations[p.payableId] ?? 0}
                        onChange={(v) => setAllocations((a) => ({ ...a, [p.payableId]: v || 0 }))}
                      />
                    ),
                  },
                ]}
              />
              <Text style={{ display: 'block', margin: '12px 0' }}>
                Đã phân bổ {formatVND(Object.values(allocations).reduce((s, v) => s + v, 0))} / {formatVND(received)}
              </Text>
              <Space>
                <Button type="primary" htmlType="submit" loading={busy}>Xác nhận đã nhận tiền</Button>
                <Button danger disabled={busy} onClick={() => setRejecting(true)}>Từ chối chứng từ</Button>
              </Space>
            </Form>
          </>
        )}
      </Modal>

      <Modal title="Lý do từ chối" open={rejecting} onCancel={() => setRejecting(false)} footer={null} destroyOnHidden>
        <Form form={rejectForm} layout="vertical" onFinish={reject}>
          <Form.Item name="reason" label="Lý do" rules={[{ required: true, whitespace: true, message: 'Nhập lý do từ chối' }]}>
            <Input.TextArea rows={3} maxLength={500} />
          </Form.Item>
          <Button danger type="primary" htmlType="submit" loading={busy}>Xác nhận từ chối</Button>
        </Form>
      </Modal>
    </div>
  );
}
