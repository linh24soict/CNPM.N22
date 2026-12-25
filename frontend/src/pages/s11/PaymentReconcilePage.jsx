import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Button, Card, DatePicker, Descriptions, Divider, Form, Image, Input, InputNumber,
  Modal, Space, Statistic, Table, Tag, Typography, message,
} from 'antd';
import { AuditOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  allocateInOrder, confirmReconciliation, getEvidenceImage, getPendingReconciliations,
  getReceiptHtml, getReconciliationDetail, mapEvidenceToRow, rejectReconciliation,
} from '../../api/paymentReconciliationApi';

const { Title, Text } = Typography;
const { TextArea } = Input;
const SOURCE_LABELS = {
  CHUYEN_KHOAN: 'Chuyển khoản ngân hàng',
  VI_DIEN_TU: 'Ví điện tử',
  TIEN_MAT: 'Tiền mặt',
};
const formatVND = (value) => `${Number(value || 0).toLocaleString('vi-VN')} đ`;
const formatTime = (value) => (value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : '—');
const toCents = (value) => Math.round(Number(value || 0) * 100);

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

export default function PaymentReconcilePage({ currentUser }) {
  const role = currentUser?.role;
  const canReconcile = ['ADMIN', 'ACCOUNTANT'].includes(role);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [detail, setDetail] = useState(null);
  const [allocations, setAllocations] = useState({});
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState('');
  const [approveForm] = Form.useForm();
  const [rejectForm] = Form.useForm();
  const receivedAmount = Number(Form.useWatch('receivedAmount', approveForm) || 0);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const evidence = await getPendingReconciliations();
      setRecords((evidence || []).map(mapEvidenceToRow));
    } catch (error) {
      setLoadError(error.message || 'Không tải được danh sách chờ đối soát.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filteredRecords = useMemo(() => {
    const query = keyword.trim().toLocaleLowerCase('vi');
    if (!query) return records;
    return records.filter((item) => [
      item.evidenceId, item.apartmentCode, item.externalTransactionId, item.transactionInfo,
    ].some((value) => String(value || '').toLocaleLowerCase('vi').includes(query)));
  }, [keyword, records]);

  const openDetail = async (row) => {
    setBusy(true);
    try {
      const result = await getReconciliationDetail(row.evidenceId);
      const chosenId = String(result.evidence.payableId || '');
      // Khoản cư dân chọn được phân bổ trước
      const openPayables = [...(result.openPayables || [])].sort(
        (a, b) => Number(String(b.payableId) === chosenId) - Number(String(a.payableId) === chosenId)
      );
      const mapped = { ...mapEvidenceToRow(result.evidence), openPayables };
      setDetail(mapped);
      approveForm.setFieldsValue({
        receivedAmount: Number(mapped.declaredAmount || 0),
        receivedAt: dayjs(),
      });
      setAllocations(allocateInOrder(mapped.declaredAmount, mapped.openPayables || []));
    } catch (error) {
      message.error(error.message || 'Không tải được chi tiết minh chứng.');
    } finally {
      setBusy(false);
    }
  };

  const closeDetail = () => {
    setDetail(null);
    setRejecting(false);
    approveForm.resetFields();
    rejectForm.resetFields();
  };

  const autoAllocate = (amount = receivedAmount) => {
    if (detail) setAllocations(allocateInOrder(amount, detail.openPayables || []));
  };

  const confirm = async (values) => {
    if (!detail) return;
    const items = (detail.openPayables || [])
      .map((payable) => ({ payableId: String(payable.payableId), amount: Number(allocations[payable.payableId] || 0) }))
      .filter((allocation) => allocation.amount > 0);
    const allocatedCents = items.reduce((sum, allocation) => sum + toCents(allocation.amount), 0);
    if (allocatedCents !== toCents(values.receivedAmount)) {
      message.error('Tổng phân bổ phải bằng số tiền thực nhận.');
      return;
    }
    setBusy(true);
    try {
      const result = await confirmReconciliation(detail.evidenceId, {
        receivedAmount: values.receivedAmount,
        receivedAt: values.receivedAt.format('YYYY-MM-DDTHH:mm:ss'),
        allocations: items,
      });
      setReceiptNumber(result.receiptNumber);
      message.success(`Đã ghi nhận tiền và phát hành biên nhận ${result.receiptNumber}.`);
      closeDetail();
      await load();
    } catch (error) {
      message.error(error.message || 'Không xác nhận được giao dịch.');
    } finally {
      setBusy(false);
    }
  };

  const reject = async ({ reason }) => {
    if (!detail) return;
    setBusy(true);
    try {
      await rejectReconciliation(detail.evidenceId, reason.trim());
      message.success('Đã từ chối minh chứng.');
      closeDetail();
      await load();
    } catch (error) {
      message.error(error.message || 'Không từ chối được minh chứng.');
    } finally {
      setBusy(false);
    }
  };

  const openReceipt = async () => {
    const tab = window.open('', '_blank');
    try {
      const html = await getReceiptHtml(receiptNumber);
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (error) {
      tab?.close();
      message.error(error.message || 'Không mở được biên nhận.');
    }
  };

  const columns = [
    {
      title: 'Mã minh chứng', dataIndex: 'evidenceId', key: 'evidenceId', width: 140,
      render: (value) => <Text code>MC-{value}</Text>,
    },
    { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode', width: 110 },
    {
      title: 'Nguồn / Mã giao dịch', key: 'source',
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Text>{SOURCE_LABELS[row.transactionSource] || row.transactionSource}</Text>
          <Text type="secondary">{row.externalTransactionId || '—'}</Text>
        </Space>
      ),
    },
    { title: 'Số tiền khai báo', dataIndex: 'declaredAmount', key: 'declaredAmount', align: 'right', render: formatVND },
    { title: 'Thời gian gửi', dataIndex: 'submittedAt', key: 'submittedAt', render: formatTime },
    {
      title: 'Thao tác', key: 'action', width: 140,
      render: (_, row) => (
        <Button type="primary" size="small" icon={<AuditOutlined />} onClick={() => openDetail(row)} disabled={!canReconcile}>
          Đối soát
        </Button>
      ),
    },
  ];

  if (!canReconcile) {
    return <Alert type="error" showIcon message="Bạn không có quyền truy cập chức năng đối soát." />;
  }

  return (
    <div style={{ padding: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Đối soát thanh toán (S11)</Title>
          <Text type="secondary">Kiểm tra minh chứng, xác nhận tiền thực nhận và phân bổ vào các khoản phải nộp.</Text>
        </div>
        <Button onClick={load} loading={loading}>Tải lại</Button>
      </div>
      {loadError && <Alert type="error" showIcon message={loadError} style={{ marginBottom: 16 }} />}
      {receiptNumber && (
        <Alert
          type="success"
          showIcon
          closable
          onClose={() => setReceiptNumber('')}
          message={`Đã phát hành biên nhận ${receiptNumber}`}
          action={<Button size="small" onClick={openReceipt}>Xem biên nhận</Button>}
          style={{ marginBottom: 16 }}
        />
      )}
      <Card style={{ marginBottom: 16 }}>
        <Statistic title="Minh chứng đang chờ" value={records.length} suffix="giao dịch" />
      </Card>
      <Card>
        <Input.Search
          allowClear
          placeholder="Tìm mã minh chứng, căn hộ, mã giao dịch hoặc nội dung"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          style={{ maxWidth: 480, marginBottom: 16 }}
        />
        <Table
          rowKey="evidenceId"
          loading={loading}
          columns={columns}
          dataSource={filteredRecords}
          pagination={{ pageSize: 8, showTotal: (total) => `Tổng ${total} minh chứng` }}
          locale={{ emptyText: 'Không có minh chứng chờ đối soát' }}
          scroll={{ x: 760 }}
        />
      </Card>

      <Modal
        title={detail ? `Đối soát minh chứng MC-${detail.evidenceId}` : 'Đối soát'}
        open={Boolean(detail)}
        onCancel={closeDetail}
        footer={null}
        width={760}
        destroyOnHidden
      >
        {detail && (
          <>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Căn hộ">{detail.apartmentCode}</Descriptions.Item>
              <Descriptions.Item label="Số tiền cư dân khai báo">{formatVND(detail.declaredAmount)}</Descriptions.Item>
              <Descriptions.Item label="Nguồn giao dịch">{SOURCE_LABELS[detail.transactionSource] || detail.transactionSource}</Descriptions.Item>
              <Descriptions.Item label="Mã giao dịch ngoài">{detail.externalTransactionId || '—'}</Descriptions.Item>
              <Descriptions.Item label="Nội dung">{detail.transactionInfo || '—'}</Descriptions.Item>
              <Descriptions.Item label="Ảnh biên lai">
                {detail.filePath ? <EvidenceImage filePath={detail.filePath} /> : 'Không có tệp đính kèm'}
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian gửi">{formatTime(detail.submittedAt)}</Descriptions.Item>
            </Descriptions>

            <Divider orientation="left">Xác nhận thực nhận và phân bổ</Divider>
            <Form
              form={approveForm}
              layout="vertical"
              preserve={false}
              onFinish={confirm}
            >
              <Form.Item name="receivedAmount" label="Số tiền thực nhận (VNĐ)" rules={[{ required: true }, { type: 'number', min: 0.01 }]}>
                <InputNumber style={{ width: '100%' }} min={0.01} precision={2} onChange={(value) => autoAllocate(Number(value || 0))} />
              </Form.Item>
              <Form.Item name="receivedAt" label="Thời điểm nhận tiền" rules={[{ required: true, message: 'Chọn thời điểm thực nhận' }]}>
                <DatePicker showTime format="YYYY-MM-DD HH:mm:ss" style={{ width: '100%' }} />
              </Form.Item>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text strong>Khoản phải nộp của căn hộ {detail.apartmentCode}</Text>
                <Button size="small" onClick={() => autoAllocate()}>Tự động phân bổ</Button>
              </div>
              <Table
                size="small"
                rowKey="payableId"
                pagination={false}
                dataSource={detail.openPayables}
                locale={{ emptyText: 'Căn hộ không có khoản nợ để phân bổ' }}
                columns={[
                  {
                    title: 'Khoản phải nộp', dataIndex: 'feeName', key: 'feeName',
                    render: (name, payable) => (
                      <Space>
                        {name}
                        {String(payable.payableId) === String(detail.payableId) && <Tag color="blue">Cư dân chọn</Tag>}
                      </Space>
                    ),
                  },
                  { title: 'Hạn nộp', dataIndex: 'dueDate', key: 'dueDate' },
                  { title: 'Còn nợ', dataIndex: 'remainingAmount', key: 'remainingAmount', align: 'right', render: formatVND },
                  {
                    title: 'Phân bổ', key: 'allocation', align: 'right', width: 160,
                    render: (_, payable) => (
                      <InputNumber
                        min={0}
                        max={Number(payable.remainingAmount)}
                        precision={2}
                        value={allocations[payable.payableId] ?? 0}
                        onChange={(value) => setAllocations((current) => ({ ...current, [payable.payableId]: Number(value || 0) }))}
                        style={{ width: '100%' }}
                      />
                    ),
                  },
                ]}
              />
              <Text style={{ display: 'block', margin: '12px 0' }}>
                Đã phân bổ {formatVND(Object.values(allocations).reduce((sum, value) => sum + Number(value || 0), 0))}
                {' / '}{formatVND(receivedAmount)}
              </Text>
              <Space>
                <Button type="primary" htmlType="submit" icon={<CheckCircleOutlined />} loading={busy}>Xác nhận đã nhận tiền</Button>
                <Button danger icon={<CloseCircleOutlined />} disabled={busy} onClick={() => setRejecting(true)}>Từ chối</Button>
              </Space>
            </Form>
          </>
        )}
      </Modal>

      <Modal title="Từ chối minh chứng" open={rejecting} onCancel={() => setRejecting(false)} footer={null} destroyOnHidden>
        <Form form={rejectForm} layout="vertical" onFinish={reject}>
          <Form.Item name="reason" label="Lý do từ chối" rules={[{ required: true, whitespace: true, min: 10, max: 500, message: 'Nhập lý do từ 10 đến 500 ký tự' }]}>
            <TextArea rows={4} maxLength={500} />
          </Form.Item>
          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setRejecting(false)}>Quay lại</Button>
            <Button danger type="primary" htmlType="submit" loading={busy}>Xác nhận từ chối</Button>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
