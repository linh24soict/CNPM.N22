import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Tabs,
  Row,
  Col,
  Card,
  Table,
  Tag,
  Button,
  Input,
  Select,
  DatePicker,
  Space,
  Modal,
  Form,
  Radio,
  Typography,
  Divider,
  Empty,
  Alert,
  Popconfirm,
  Spin,
  message,
} from 'antd';
import {
  PlusOutlined,
  EyeOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import residencyApi from '../../api/residencyApi';
import propertyApi from '../../api/propertyApi';
const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const PRIMARY_COLOR = '#16332e';

const RESIDENCY_STATUS_META = {
  THUONG_TRU: { label: 'Thường trú', color: 'green' },
  TAM_TRU: { label: 'Tạm trú', color: 'blue' },
  TAM_VANG: { label: 'Tạm vắng', color: 'orange' },
  DA_CHUYEN_DI: { label: 'Đã chuyển đi', color: 'default' },
};

const EVENT_TYPE_META = {
  MOVE_IN: { label: 'Chuyển đến', color: 'green' },
  CHUYEN_DEN: { label: 'Chuyển đến', color: 'green' },
  MOVE_OUT: { label: 'Chuyển đi', color: 'gold' },
  CHUYEN_DI: { label: 'Chuyển đi', color: 'gold' },
  UPDATE_STATUS: { label: 'Cập nhật trạng thái cư trú', color: 'blue' },
  CAP_NHAT_TRANG_THAI: { label: 'Cập nhật trạng thái cư trú', color: 'blue' },
  CHANGE_HEAD: { label: 'Đổi chủ hộ', color: 'purple' },
  DOI_CHU_HO: { label: 'Đổi chủ hộ', color: 'purple' },
  UPDATE_MEMBER: { label: 'Cập nhật quan hệ hộ', color: 'cyan' },
  TEMPORARY_RESIDENCE: { label: 'Đăng ký tạm trú', color: 'blue' },
  TEMPORARY_ABSENCE: { label: 'Khai báo tạm vắng', color: 'orange' },
};

const normalizeHousehold = (h) => ({
  id: String(h.id),
  householdCode: h.householdCode || `Hộ #${h.id}`,
  apartmentId: h.apartmentId != null ? String(h.apartmentId) : '',
  apartmentCode: h.apartmentCode || '—',
  buildingName: h.buildingName || '—',
  headPersonId: h.headPersonId != null ? String(h.headPersonId) : null,
  headFullName: h.headFullName || 'Chưa có chủ hộ',
  registrationDate: h.registrationDate || null,
  endDate: h.endDate || null,
  memberCount: Number(h.memberCount ?? 0),
  status:
    h.endDate && !dayjs(h.endDate).isAfter(dayjs(), 'day')
      ? 'DA_CHUYEN_DI'
      : 'DANG_CU_TRU',
});

const normalizeMember = (m) => ({
  id: String(m.residentId ?? m.id),
  personId: String(m.residentId ?? m.personId ?? m.id),
  fullName: m.fullName || '—',
  cccd: m.nationalId || m.cccd || '',
  dateOfBirth: m.dateOfBirth || null,
  gender: m.gender || null,
  phone: m.phone || '',
  email: m.email || '',
  relationshipToHead: m.relationship || m.relationshipToHead || (m.isHead ? 'Chủ hộ' : 'Thành viên'),
  isHead: Boolean(m.isHead),
  residencyStatus: m.residencyStatus || 'THUONG_TRU',
  status: m.status || 'ACTIVE',
  validFrom: m.moveInDate || m.validFrom || null,
  validTo: m.moveOutDate || m.validTo || null,
});

const normalizeHistoryEvent = (e) => ({
  id: String(e.changeId ?? e.id),
  eventDate: e.effectiveDate || e.eventDate,
  apartmentCode: e.apartmentCode || '—',
  householdId: e.householdId != null ? String(e.householdId) : null,
  householdCode: e.householdCode || '—',
  eventType: e.changeType || e.eventType,
  personId: e.residentId != null ? String(e.residentId) : null,
  personName: e.fullName || e.personName || '—',
  cccd: e.nationalId || e.cccd || '',
  newStatus:
    e.residencyStatus ||
    e.newStatus ||
    (e.changeType === 'MOVE_OUT' ? 'DA_CHUYEN_DI' : null),
  validTo: e.endDate || e.validTo || null,
  reason:
    e.reason ||
    (e.changeType === 'CHANGE_HEAD' && e.relationship
      ? `Chủ hộ mới (${e.relationship})`
      : e.changeType === 'UPDATE_MEMBER' && e.relationship
      ? `Đổi quan hệ thành: ${e.relationship}`
      : '—'),
  createdBy: e.recordedBy || e.createdBy || '',
});

export default function ResidentsResidencyPage({ currentUser }) {
  const user = useMemo(() => {
    if (currentUser) return currentUser;
    try {
      const saved = localStorage.getItem('bm_user');
      return saved ? JSON.parse(saved) : { role: 'ADMIN', username: 'admin.demo' };
    } catch {
      return { role: 'ADMIN', username: 'admin.demo' };
    }
  }, [currentUser]);

  const canEdit = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const [activeTab, setActiveTab] = useState('households');
  const [households, setHouseholds] = useState([]);
  const [householdMembersMap, setHouseholdMembersMap] = useState({});
  const [apartments, setApartments] = useState([]);
  const [historyList, setHistoryList] = useState([]);

  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Tab 1: Hồ sơ Hộ & Cư dân
  const [householdSearch, setHouseholdSearch] = useState('');
  const [selectedHouseholdId, setSelectedHouseholdId] = useState(null);
  const [createHouseholdOpen, setCreateHouseholdOpen] = useState(false);
  const [editPersonModal, setEditPersonModal] = useState({ open: false, member: null });

  const [createHouseholdForm] = Form.useForm();
  const [editPersonForm] = Form.useForm();
  const watchedCreateStatus = Form.useWatch('residencyStatus', createHouseholdForm) || 'THUONG_TRU';

  // Tab 2: Cập nhật biến động
  const [changeSearch, setChangeSearch] = useState('');
  const [selectedChangeHouseholdId, setSelectedChangeHouseholdId] = useState(null);
  const [changeForm] = Form.useForm();
  const watchedChangeType = Form.useWatch('changeType', changeForm) || 'MOVE_IN';
  const watchedLeaveScope = Form.useWatch('leaveScope', changeForm) || 'SINGLE_MEMBER';
  const watchedResidencyStatus = Form.useWatch('residencyStatus', changeForm) || 'THUONG_TRU';
  const watchedTargetMemberId = Form.useWatch('targetMemberId', changeForm);

  // Tab 3: Lịch sử cư trú
  const [historyKeyword, setHistoryKeyword] = useState('');
  const [historyTypeFilter, setHistoryTypeFilter] = useState('ALL');
  const [historyDateRange, setHistoryDateRange] = useState(null);

  const fetchHouseholdDetail = useCallback(async (householdId) => {
    if (!householdId) return;
    setDetailLoading(true);
    try {
      const res = await residencyApi.getHouseholdById(householdId);
      const data = res?.data;
      if (data) {
        const members = (data.members || []).map(normalizeMember);
        setHouseholdMembersMap((prev) => ({ ...prev, [String(householdId)]: members }));
        if (data.household) {
          const updated = normalizeHousehold(data.household);
          setHouseholds((prev) =>
            prev.map((h) => (h.id === updated.id ? { ...h, ...updated } : h))
          );
        }
      }
    } catch (err) {
      message.error(err?.message || 'Không tải được danh sách thành viên hộ gia đình');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const fetchAllData = useCallback(async (preferredHouseholdId = null) => {
    setLoading(true);
    try {
      const [hhRes, aptRes, histRes] = await Promise.all([
        residencyApi.getHouseholds({ page: 1, size: 100 }),
        propertyApi.getApartments({ page: 1, size: 100 }),
        residencyApi.getResidencyChanges({ page: 1, size: 100 }),
      ]);

      const hhItems = (hhRes?.data?.items || []).map(normalizeHousehold);
      const aptItems = (aptRes?.data?.items || []).map((a) => ({
        id: String(a.id || a.apartmentId),
        apartmentCode: a.code || a.apartmentCode,
        buildingName: a.building?.code || a.building?.name || a.buildingCode || '—',
        status: a.status,
        buildingStatus: a.building?.status,
      }));
      const histItems = (histRes?.data?.items || []).map(normalizeHistoryEvent);

      setHouseholds(hhItems);
      setApartments(aptItems);
      setHistoryList(histItems);

      setSelectedHouseholdId((prev) => {
        const target = preferredHouseholdId ? String(preferredHouseholdId) : prev;
        if (target && hhItems.some((h) => h.id === target)) return target;
        return hhItems[0]?.id || null;
      });
      setSelectedChangeHouseholdId((prev) => {
        const target = preferredHouseholdId ? String(preferredHouseholdId) : prev;
        if (target && hhItems.some((h) => h.id === target)) return target;
        return hhItems[0]?.id || null;
      });
    } catch (err) {
      message.error(err?.message || 'Không tải được dữ liệu cư dân và cư trú');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  useEffect(() => {
    if (selectedHouseholdId) {
      fetchHouseholdDetail(selectedHouseholdId);
    }
  }, [selectedHouseholdId, fetchHouseholdDetail]);

  useEffect(() => {
    if (selectedChangeHouseholdId && selectedChangeHouseholdId !== selectedHouseholdId) {
      fetchHouseholdDetail(selectedChangeHouseholdId);
    }
  }, [selectedChangeHouseholdId, selectedHouseholdId, fetchHouseholdDetail]);

  const filteredHouseholds = useMemo(() => {
    const kw = householdSearch.trim().toLowerCase();
    if (!kw) return households;
    return households.filter((h) => {
      const members = householdMembersMap[h.id] || [];
      return (
        h.householdCode.toLowerCase().includes(kw) ||
        h.apartmentCode.toLowerCase().includes(kw) ||
        h.headFullName.toLowerCase().includes(kw) ||
        members.some(
          (m) =>
            m.fullName.toLowerCase().includes(kw) ||
            (m.cccd && m.cccd.toLowerCase().includes(kw))
        )
      );
    });
  }, [households, householdMembersMap, householdSearch]);

  const filteredChangeHouseholds = useMemo(() => {
    const kw = changeSearch.trim().toLowerCase();
    if (!kw) return households;
    return households.filter(
      (h) =>
        h.householdCode.toLowerCase().includes(kw) ||
        h.apartmentCode.toLowerCase().includes(kw) ||
        h.headFullName.toLowerCase().includes(kw)
    );
  }, [households, changeSearch]);

  const selectedHousehold = useMemo(
    () => households.find((h) => h.id === selectedHouseholdId) || null,
    [households, selectedHouseholdId]
  );

  const selectedHouseholdMembers = useMemo(
    () => (selectedHousehold ? householdMembersMap[selectedHousehold.id] || [] : []),
    [selectedHousehold, householdMembersMap]
  );

  const selectedChangeHousehold = useMemo(
    () => households.find((h) => h.id === selectedChangeHouseholdId) || null,
    [households, selectedChangeHouseholdId]
  );

  const activeMembersInChangeHousehold = useMemo(() => {
    if (!selectedChangeHousehold) return [];
    const members = householdMembersMap[selectedChangeHousehold.id] || [];
    return members.filter((m) => m.residencyStatus !== 'DA_CHUYEN_DI' && m.status !== 'INACTIVE');
  }, [selectedChangeHousehold, householdMembersMap]);

  const nonHeadActiveMembers = useMemo(
    () => activeMembersInChangeHousehold.filter((m) => !m.isHead),
    [activeMembersInChangeHousehold]
  );

  const selectedLeaveMember = useMemo(
    () => activeMembersInChangeHousehold.find((m) => m.id === watchedTargetMemberId) || null,
    [activeMembersInChangeHousehold, watchedTargetMemberId]
  );

  const filteredHistory = useMemo(() => {
    return historyList.filter((item) => {
      if (historyTypeFilter !== 'ALL' && item.eventType !== historyTypeFilter) {
        return false;
      }
      if (historyDateRange && historyDateRange[0] && historyDateRange[1]) {
        const d = dayjs(item.eventDate);
        if (
          d.isBefore(historyDateRange[0].startOf('day')) ||
          d.isAfter(historyDateRange[1].endOf('day'))
        ) {
          return false;
        }
      }
      const kw = historyKeyword.trim().toLowerCase();
      if (!kw) return true;
      return (
        (item.apartmentCode || '').toLowerCase().includes(kw) ||
        (item.householdCode || '').toLowerCase().includes(kw) ||
        (item.personName || '').toLowerCase().includes(kw) ||
        (item.cccd || '').toLowerCase().includes(kw) ||
        (item.reason || '').toLowerCase().includes(kw)
      );
    });
  }, [historyList, historyTypeFilter, historyDateRange, historyKeyword]);

  // Tab 1: Tạo hồ sơ hộ mới (POST /api/v1/residents)
  const handleCreateHousehold = async (values) => {
    const payload = {
      apartmentId: Number(values.apartmentId),
      householdCode: values.householdCode.trim(),
      fullName: values.fullName.trim(),
      nationalId: values.cccd.trim(),
      dateOfBirth: values.dateOfBirth ? values.dateOfBirth.format('YYYY-MM-DD') : undefined,
      gender: values.gender || undefined,
      phone: values.phone?.trim() || undefined,
      email: values.email?.trim() || undefined,
      relationship: 'Chủ hộ',
      moveInDate: values.registrationDate.format('YYYY-MM-DD'),
      residencyStatus: values.residencyStatus || 'THUONG_TRU',
      validTo:
        values.residencyStatus !== 'THUONG_TRU' && values.validTo
          ? values.validTo.format('YYYY-MM-DD')
          : undefined,
    };

    setSubmitting(true);
    try {
      const res = await residencyApi.createResident(payload);
      const createdHouseholdId = res?.data?.householdId;
      message.success(`Đã tạo hồ sơ ${payload.householdCode}`);
      createHouseholdForm.resetFields();
      setCreateHouseholdOpen(false);
      await fetchAllData(createdHouseholdId);
      if (createdHouseholdId) {
        await fetchHouseholdDetail(createdHouseholdId);
      }
    } catch (err) {
      message.error(err?.message || 'Không thể tạo hồ sơ hộ gia đình mới');
    } finally {
      setSubmitting(false);
    }
  };

  // Tab 1: Mở modal sửa thông tin cá nhân
  const openEditPersonModal = (member) => {
    setEditPersonModal({ open: true, member });
    editPersonForm.setFieldsValue({
      fullName: member.fullName,
      cccd: member.cccd,
      dateOfBirth: member.dateOfBirth ? dayjs(member.dateOfBirth) : null,
      relationshipToHead: member.relationshipToHead,
      phone: member.phone,
      email: member.email,
    });
  };

  // Tab 1: Lưu sửa thông tin cá nhân (PATCH /api/v1/residents/{id})
  const handleSavePersonInfo = async (values) => {
    const target = editPersonModal.member;
    if (!target || !selectedHousehold) return;

    const payload = {
      fullName: values.fullName.trim(),
      nationalId: values.cccd.trim(),
      dateOfBirth: values.dateOfBirth ? values.dateOfBirth.format('YYYY-MM-DD') : undefined,
      phone: values.phone?.trim() || '',
      email: values.email?.trim() || null,
    };

    const nextRel = values.relationshipToHead?.trim();
    if (!target.isHead && target.status === 'ACTIVE' && nextRel && nextRel !== target.relationshipToHead) {
      payload.relationship = nextRel;
    }

    setSubmitting(true);
    try {
      await residencyApi.updateResident(target.personId, payload);
      message.success('Đã lưu thay đổi thông tin hành chính cá nhân');
      setEditPersonModal({ open: false, member: null });
      editPersonForm.resetFields();
      await fetchHouseholdDetail(selectedHousehold.id);
      await fetchAllData(selectedHousehold.id);
    } catch (err) {
      message.error(err?.message || 'Không thể cập nhật thông tin cá nhân');
    } finally {
      setSubmitting(false);
    }
  };

  // Tab 1: Xóa hồ sơ cá nhân (DELETE /api/v1/residents/{id})
  const handleDeletePerson = async (record) => {
    if (!selectedHousehold) return;
    setSubmitting(true);
    try {
      await residencyApi.deleteResident(record.personId);
      message.success(`Đã xóa hồ sơ ${record.fullName}`);
      await fetchHouseholdDetail(selectedHousehold.id);
      await fetchAllData(selectedHousehold.id);
    } catch (err) {
      message.error(err?.message || 'Không thể xóa hồ sơ cá nhân này');
    } finally {
      setSubmitting(false);
    }
  };

  // Tab 2: Ghi nhận biến động mới
  const handleSaveMovement = async (values) => {
    if (!selectedChangeHousehold) {
      message.warning('Vui lòng chọn Hộ / Căn hộ cần cập nhật');
      return;
    }

    const eventDateStr = values.eventDate.format('YYYY-MM-DD');

    setSubmitting(true);
    try {
      // 1. Chuyển đến (đăng ký thành viên mới vào hộ)
      if (values.changeType === 'MOVE_IN') {
        const validToStr =
          values.residencyStatus !== 'THUONG_TRU' && values.validTo
            ? values.validTo.format('YYYY-MM-DD')
            : undefined;

        await residencyApi.createResident({
          apartmentId: Number(selectedChangeHousehold.apartmentId),
          householdId: Number(selectedChangeHousehold.id),
          fullName: values.fullName.trim(),
          nationalId: values.cccd.trim(),
          dateOfBirth: values.dateOfBirth ? values.dateOfBirth.format('YYYY-MM-DD') : undefined,
          phone: values.phone?.trim() || undefined,
          email: values.email?.trim() || undefined,
          relationship: values.relationshipToHead.trim(),
          moveInDate: eventDateStr,
          residencyStatus: values.residencyStatus || 'THUONG_TRU',
          validTo: validToStr,
        });
        message.success(`Đã ghi nhận ${values.fullName.trim()} chuyển đến hộ`);
      }

      // 2. Chuyển đi
      if (values.changeType === 'MOVE_OUT') {
        if (values.leaveScope === 'WHOLE_HOUSEHOLD') {
          if (activeMembersInChangeHousehold.length === 0) {
            message.warning('Hộ này không còn nhân khẩu đang cư trú');
            return;
          }
          await residencyApi.moveOutHousehold(selectedChangeHousehold.id, {
            effectiveDate: eventDateStr,
            reason: values.reason.trim(),
          });
          message.success(`Đã ghi nhận chuyển đi cả hộ ${selectedChangeHousehold.householdCode}`);
        } else {
          const target = activeMembersInChangeHousehold.find((m) => m.id === values.targetMemberId);
          if (!target) return;

          const remaining = activeMembersInChangeHousehold.filter((m) => m.id !== target.id);
          if (target.isHead && remaining.length > 0 && !values.replacementHeadId) {
            message.error('Thành viên rời hộ đang là Chủ hộ, vui lòng chọn Chủ hộ thay thế');
            return;
          }

          await residencyApi.recordChange({
            residentId: Number(target.personId),
            apartmentId: Number(selectedChangeHousehold.apartmentId),
            householdId: Number(selectedChangeHousehold.id),
            changeType: 'MOVE_OUT',
            effectiveDate: eventDateStr,
            reason: values.reason.trim(),
            replacementHeadId:
              target.isHead && values.replacementHeadId
                ? Number(values.replacementHeadId)
                : undefined,
          });
          message.success(`Đã ghi nhận ${target.fullName} chuyển đi khỏi hộ`);
        }
      }

      // 3. Cập nhật trạng thái cư trú (Thường trú / Tạm trú / Tạm vắng)
      if (values.changeType === 'UPDATE_STATUS') {
        const target = activeMembersInChangeHousehold.find((m) => m.id === values.targetMemberId);
        if (!target) return;

        const validToStr =
          values.residencyStatus !== 'THUONG_TRU' && values.validTo
            ? values.validTo.format('YYYY-MM-DD')
            : undefined;

        await residencyApi.recordChange({
          residentId: Number(target.personId),
          apartmentId: Number(selectedChangeHousehold.apartmentId),
          householdId: Number(selectedChangeHousehold.id),
          changeType: 'UPDATE_STATUS',
          effectiveDate: eventDateStr,
          residencyStatus: values.residencyStatus,
          endDate: validToStr,
          reason: values.reason.trim(),
        });
        message.success(`Đã cập nhật trạng thái cư trú cho ${target.fullName}`);
      }

      // 4. Đổi chủ hộ (CHANGE_HEAD)
      if (values.changeType === 'CHANGE_HEAD') {
        const target = activeMembersInChangeHousehold.find((m) => m.id === values.targetMemberId);
        if (!target) return;

        const prevHeadRel = values.previousHeadRelationship?.trim() || 'Thành viên';

        await residencyApi.recordChange({
          residentId: Number(target.personId),
          apartmentId: Number(selectedChangeHousehold.apartmentId),
          householdId: Number(selectedChangeHousehold.id),
          changeType: 'CHANGE_HEAD',
          effectiveDate: eventDateStr,
          relationship: 'Chủ hộ',
          previousHeadRelationship: prevHeadRel,
          reason: values.reason.trim(),
        });
        message.success(`Đã chuyển quyền Chủ hộ sang ${target.fullName}`);
      }

      changeForm.resetFields();
      await fetchAllData(selectedChangeHousehold.id);
      await fetchHouseholdDetail(selectedChangeHousehold.id);
    } catch (err) {
      message.error(err?.message || 'Ghi nhận biến động cư trú thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  // Bảng trái Tab 1: Danh sách Hộ gia đình
  const householdColumns = [
    {
      title: 'Mã hộ',
      dataIndex: 'householdCode',
      key: 'householdCode',
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: 'Mã căn hộ',
      dataIndex: 'apartmentCode',
      key: 'apartmentCode',
    },
    {
      title: 'Số thành viên',
      key: 'memberCount',
      render: (_, record) => `${record.memberCount} người`,
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'center',
      render: (_, record) => (
        <Button
          size="small"
          icon={<EyeOutlined />}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedHouseholdId(record.id);
          }}
        >
          Xem
        </Button>
      ),
    },
  ];

  // Bảng phải Tab 1: Danh sách thành viên trong hộ
  const memberColumns = [
    {
      title: 'Họ và tên',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (text, record) => (
        <Space size={4}>
          <Text strong>{text}</Text>
          {record.isHead && <Tag color="gold">Chủ hộ</Tag>}
        </Space>
      ),
    },
    {
      title: 'Quan hệ',
      dataIndex: 'relationshipToHead',
      key: 'relationshipToHead',
    },
    {
      title: 'Trạng thái cư trú',
      dataIndex: 'residencyStatus',
      key: 'residencyStatus',
      render: (status, record) => {
        const meta = RESIDENCY_STATUS_META[status] || { label: status, color: 'default' };
        return (
          <Space direction="vertical" size={0}>
            <Tag color={meta.color}>{meta.label}</Tag>
            {record.validTo && status !== 'THUONG_TRU' && (
              <Text type="secondary" style={{ fontSize: 11 }}>
                Hạn: {dayjs(record.validTo).format('DD/MM/YYYY')}
              </Text>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Từ ngày',
      dataIndex: 'validFrom',
      key: 'validFrom',
      render: (val) => (val ? dayjs(val).format('DD/MM/YYYY') : '—'),
    },
    ...(canEdit
      ? [
          {
            title: 'Thao tác',
            key: 'action',
            align: 'center',
            render: (_, record) => (
              <Space size="small">
                <Button size="small" onClick={() => openEditPersonModal(record)}>
                  Sửa
                </Button>
                <Popconfirm
                  title="Xóa hồ sơ cá nhân này?"
                  description="Dùng khi nhập sai thông tin (chỉ xóa được khi không còn cư trú hiệu lực, tài khoản hoặc sở hữu)."
                  okText="Xóa"
                  cancelText="Hủy"
                  onConfirm={() => handleDeletePerson(record)}
                >
                  <Button size="small" danger loading={submitting}>
                    Xóa
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]
      : []),
  ];

  // Bảng trái Tab 2: Chọn Hộ / Căn hộ cần cập nhật
  const changeHouseholdColumns = [
    {
      title: 'Mã căn hộ',
      dataIndex: 'apartmentCode',
      key: 'apartmentCode',
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: 'Mã hộ',
      dataIndex: 'householdCode',
      key: 'householdCode',
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'center',
      render: (_, record) => (
        <Button
          size="small"
          type={record.id === selectedChangeHouseholdId ? 'primary' : 'default'}
          style={
            record.id === selectedChangeHouseholdId
              ? { backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR }
              : undefined
          }
          onClick={() => {
            setSelectedChangeHouseholdId(record.id);
            changeForm.resetFields(['targetMemberId', 'replacementHeadId']);
          }}
        >
          Chọn
        </Button>
      ),
    },
  ];

  // Bảng Tab 3: Lịch sử Biến động Cư trú
  const historyColumns = [
    {
      title: 'Thời điểm hiệu lực',
      dataIndex: 'eventDate',
      key: 'eventDate',
      width: 145,
      render: (val) => (val ? dayjs(val).format('DD/MM/YYYY') : '—'),
    },
    {
      title: 'Mã căn hộ',
      dataIndex: 'apartmentCode',
      key: 'apartmentCode',
      width: 115,
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: 'Mã hộ gia đình',
      dataIndex: 'householdCode',
      key: 'householdCode',
      width: 135,
    },
    {
      title: 'Loại biến động',
      dataIndex: 'eventType',
      key: 'eventType',
      width: 195,
      render: (type) => {
        const meta = EVENT_TYPE_META[type] || { label: type, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Trạng thái cư trú',
      dataIndex: 'newStatus',
      key: 'newStatus',
      width: 155,
      render: (st, record) => {
        if (!st) return '—';
        const meta = RESIDENCY_STATUS_META[st] || { label: st, color: 'default' };
        return (
          <Space direction="vertical" size={0}>
            <Tag color={meta.color}>{meta.label}</Tag>
            {record.validTo && st !== 'THUONG_TRU' && (
              <Text type="secondary" style={{ fontSize: 11 }}>
                Đến: {dayjs(record.validTo).format('DD/MM/YYYY')}
              </Text>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Người liên quan (Họ tên & CCCD)',
      key: 'person',
      width: 240,
      render: (_, record) => (
        <span>
          <Text strong>{record.personName}</Text> • {record.cccd || '—'}
        </span>
      ),
    },
    {
      title: 'Ghi chú / Lý do',
      dataIndex: 'reason',
      key: 'reason',
    },
  ];

  // Tab 1 Content
  const renderTabHouseholds = () => (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <Input
          placeholder="Tìm theo mã căn hộ, mã hộ hoặc tên thành viên..."
          prefix={<SearchOutlined />}
          allowClear
          value={householdSearch}
          onChange={(e) => setHouseholdSearch(e.target.value)}
          style={{ maxWidth: 380 }}
        />
        {canEdit && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR }}
            onClick={() => setCreateHouseholdOpen(true)}
          >
            Thêm hồ sơ hộ mới
          </Button>
        )}
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={11}>
          <Card>
            <Title level={5} style={{ marginTop: 0, marginBottom: 4 }}>
              Danh sách Hộ gia đình
            </Title>
            <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
              Chọn hộ gia đình để xem thông tin chi tiết và danh sách thành viên
            </Text>
            <Table
              rowKey="id"
              size="middle"
              loading={loading}
              columns={householdColumns}
              dataSource={filteredHouseholds}
              pagination={{
                pageSize: 5,
                showTotal: (total, range) =>
                  `Hiển thị ${range[0]}–${range[1]} trong ${total} hộ`,
              }}
              onRow={(record) => ({
                onClick: () => setSelectedHouseholdId(record.id),
                style: {
                  cursor: 'pointer',
                  backgroundColor: record.id === selectedHouseholdId ? '#e6f4ea' : undefined,
                },
              })}
            />
          </Card>
        </Col>

        <Col xs={24} lg={13}>
          {selectedHousehold ? (
            <Card>
              <Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>
                Chi tiết Hồ sơ: {selectedHousehold.householdCode}
              </Title>

              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                1. Thông tin Hộ gia đình
              </Text>
              <div
                style={{
                  background: '#f8fafc',
                  padding: '12px 16px',
                  borderRadius: 8,
                  marginBottom: 20,
                  lineHeight: 1.8,
                }}
              >
                <div>
                  <Text type="secondary">Mã hộ: </Text>
                  <Text strong>{selectedHousehold.householdCode}</Text>
                </div>
                <div>
                  <Text type="secondary">Mã căn hộ: </Text>
                  <Text strong>{selectedHousehold.apartmentCode}</Text>
                </div>
                <div>
                  <Text type="secondary">Chủ hộ: </Text>
                  <Text strong>{selectedHousehold.headFullName}</Text>
                </div>
              </div>

              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                2. Danh sách thành viên trong hộ
              </Text>
              <Spin spinning={detailLoading}>
                <Table
                  rowKey="id"
                  size="small"
                  columns={memberColumns}
                  dataSource={selectedHouseholdMembers}
                  pagination={false}
                  scroll={{ x: 560 }}
                />
              </Spin>
            </Card>
          ) : (
            <Card>
              <Empty description="Chọn một hộ gia đình bên trái để xem chi tiết" />
            </Card>
          )}
        </Col>
      </Row>
    </div>
  );

  // Tab 2 Content
  const renderTabChanges = () => (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={9}>
        <Card>
          <Title level={5} style={{ marginTop: 0, marginBottom: 12 }}>
            Chọn Hộ / Căn hộ cần cập nhật
          </Title>
          <Input
            placeholder="Tìm nhanh mã căn hộ, mã hộ..."
            prefix={<SearchOutlined />}
            allowClear
            value={changeSearch}
            onChange={(e) => setChangeSearch(e.target.value)}
            style={{ marginBottom: 12 }}
          />
          <Table
            rowKey="id"
            size="small"
            loading={loading}
            columns={changeHouseholdColumns}
            dataSource={filteredChangeHouseholds}
            pagination={{ pageSize: 6 }}
            onRow={(record) => ({
              style: {
                backgroundColor:
                  record.id === selectedChangeHouseholdId ? '#e6f4ea' : undefined,
              },
            })}
          />
        </Card>
      </Col>

      <Col xs={24} lg={15}>
        <Card>
          <Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>
            Form Ghi nhận Biến động Mới
            {selectedChangeHousehold
              ? ` — ${selectedChangeHousehold.householdCode} (Căn hộ ${selectedChangeHousehold.apartmentCode})`
              : ''}
          </Title>

          {!canEdit ? (
            <Alert
              type="info"
              showIcon
              message="Tài khoản Kế toán chỉ có quyền xem dữ liệu, không được phép ghi nhận biến động cư trú."
            />
          ) : !selectedChangeHousehold ? (
            <Empty description="Chọn Hộ / Căn hộ ở cột bên trái để bắt đầu" />
          ) : (
            <Form
              form={changeForm}
              layout="vertical"
              initialValues={{
                changeType: 'MOVE_IN',
                leaveScope: 'SINGLE_MEMBER',
                residencyStatus: 'THUONG_TRU',
                previousHeadRelationship: 'Thành viên',
                eventDate: dayjs(),
              }}
              onFinish={handleSaveMovement}
            >
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Loại biến động"
                    name="changeType"
                    rules={[{ required: true }]}
                  >
                    <Select
                      onChange={() =>
                        changeForm.resetFields(['targetMemberId', 'replacementHeadId', 'validTo'])
                      }
                      options={[
                        { value: 'MOVE_IN', label: 'Chuyển đến' },
                        { value: 'MOVE_OUT', label: 'Chuyển đi' },
                        { value: 'UPDATE_STATUS', label: 'Cập nhật trạng thái cư trú' },
                        { value: 'CHANGE_HEAD', label: 'Đổi chủ hộ' },
                      ]}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Thời điểm hiệu lực"
                    name="eventDate"
                    rules={[{ required: true, message: 'Chọn thời điểm hiệu lực' }]}
                  >
                    <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>

              {/* 1. CHUYỂN ĐẾN */}
              {watchedChangeType === 'MOVE_IN' && (
                <>
                  <Text strong style={{ display: 'block', marginBottom: 12 }}>
                    Thông tin cư dân chuyển đến *
                  </Text>
                  <Row gutter={16}>
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Họ và tên"
                        name="fullName"
                        rules={[{ required: true, message: 'Nhập họ và tên' }]}
                      >
                        <Input placeholder="VD: Nguyễn Phương Thảo" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Số CCCD / Định danh"
                        name="cccd"
                        rules={[{ required: true, message: 'Nhập số CCCD' }]}
                      >
                        <Input placeholder="12 chữ số CCCD" maxLength={25} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Ngày sinh"
                        name="dateOfBirth"
                        rules={[{ required: true, message: 'Chọn ngày sinh' }]}
                      >
                        <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Quan hệ với chủ hộ"
                        name="relationshipToHead"
                        rules={[{ required: true, message: 'Nhập quan hệ với chủ hộ' }]}
                      >
                        <Input placeholder="Vợ, Chồng, Con..." />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item label="Số điện thoại" name="phone">
                        <Input placeholder="0912 345 678" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item label="Email" name="email">
                        <Input placeholder="email@gmail.com" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Trạng thái cư trú"
                        name="residencyStatus"
                        rules={[{ required: true }]}
                      >
                        <Select
                          options={[
                            { value: 'THUONG_TRU', label: 'Thường trú' },
                            { value: 'TAM_TRU', label: 'Tạm trú' },
                            { value: 'TAM_VANG', label: 'Tạm vắng' },
                          ]}
                        />
                      </Form.Item>
                    </Col>
                    {watchedResidencyStatus !== 'THUONG_TRU' && (
                      <Col xs={24} md={12}>
                        <Form.Item
                          label="Thời hạn cư trú đến ngày"
                          name="validTo"
                          rules={[
                            {
                              required: true,
                              message: 'Chọn thời hạn cho tạm trú / tạm vắng',
                            },
                          ]}
                        >
                          <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                    )}
                  </Row>
                </>
              )}

              {/* 2. CHUYỂN ĐI */}
              {watchedChangeType === 'MOVE_OUT' && (
                <>
                  <Form.Item
                    label="Phạm vi chuyển đi"
                    name="leaveScope"
                    rules={[{ required: true }]}
                  >
                    <Radio.Group>
                      <Radio value="SINGLE_MEMBER">Thành viên rời hộ</Radio>
                      <Radio value="WHOLE_HOUSEHOLD">Chuyển đi cả hộ gia đình</Radio>
                    </Radio.Group>
                  </Form.Item>

                  {watchedLeaveScope === 'SINGLE_MEMBER' && (
                    <Row gutter={16}>
                      <Col xs={24} md={12}>
                        <Form.Item
                          label="Chọn thành viên chuyển đi"
                          name="targetMemberId"
                          rules={[{ required: true, message: 'Chọn thành viên chuyển đi' }]}
                        >
                          <Select
                            placeholder="Chọn thành viên trong hộ"
                            options={activeMembersInChangeHousehold.map((m) => ({
                              value: m.id,
                              label: `${m.fullName} (${m.cccd || '—'} - ${m.relationshipToHead})`,
                            }))}
                          />
                        </Form.Item>
                      </Col>
                      {selectedLeaveMember?.isHead &&
                        activeMembersInChangeHousehold.length > 1 && (
                          <Col xs={24} md={12}>
                            <Form.Item
                              label="Chọn Chủ hộ mới thay thế"
                              name="replacementHeadId"
                              rules={[
                                { required: true, message: 'Chọn Chủ hộ thay thế' },
                              ]}
                            >
                              <Select
                                placeholder="Chọn thành viên ở lại"
                                options={activeMembersInChangeHousehold
                                  .filter((m) => m.id !== selectedLeaveMember.id)
                                  .map((m) => ({
                                    value: m.id,
                                    label: `${m.fullName} (${m.relationshipToHead})`,
                                  }))}
                              />
                            </Form.Item>
                          </Col>
                        )}
                    </Row>
                  )}
                </>
              )}

              {/* 3. CẬP NHẬT TRẠNG THÁI CƯ TRÚ */}
              {watchedChangeType === 'UPDATE_STATUS' && (
                <>
                  <Form.Item
                    label="Chọn thành viên cần cập nhật"
                    name="targetMemberId"
                    rules={[{ required: true, message: 'Chọn thành viên cần cập nhật' }]}
                  >
                    <Select
                      placeholder="Chọn thành viên trong hộ"
                      options={activeMembersInChangeHousehold.map((m) => ({
                        value: m.id,
                        label: `${m.fullName} (${m.cccd || '—'})`,
                      }))}
                    />
                  </Form.Item>

                  <Row gutter={16}>
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Trạng thái cư trú mới"
                        name="residencyStatus"
                        rules={[{ required: true, message: 'Chọn trạng thái cư trú' }]}
                      >
                        <Select
                          options={[
                            { value: 'THUONG_TRU', label: 'Thường trú' },
                            { value: 'TAM_TRU', label: 'Tạm trú' },
                            { value: 'TAM_VANG', label: 'Tạm vắng' },
                          ]}
                        />
                      </Form.Item>
                    </Col>
                    {watchedResidencyStatus !== 'THUONG_TRU' && (
                      <Col xs={24} md={12}>
                        <Form.Item
                          label="Thời hạn cư trú đến ngày"
                          name="validTo"
                          rules={[
                            {
                              required: true,
                              message: 'Chọn ngày hết hạn tạm trú / tạm vắng',
                            },
                          ]}
                        >
                          <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                    )}
                  </Row>
                </>
              )}

              {/* 4. ĐỔI CHỦ HỘ (CHANGE_HEAD) */}
              {watchedChangeType === 'CHANGE_HEAD' && (
                <Row gutter={16}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Chọn thành viên làm Chủ hộ mới"
                      name="targetMemberId"
                      rules={[{ required: true, message: 'Chọn Chủ hộ mới' }]}
                    >
                      <Select
                        placeholder="Chọn thành viên trong hộ"
                        options={nonHeadActiveMembers.map((m) => ({
                          value: m.id,
                          label: `${m.fullName} (${m.cccd || '—'} - ${m.relationshipToHead})`,
                        }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Quan hệ mới của Chủ hộ cũ"
                      name="previousHeadRelationship"
                      rules={[{ required: true, message: 'Nhập quan hệ mới của chủ hộ cũ' }]}
                    >
                      <Input placeholder="VD: Bố, Mẹ, Vợ, Chồng, Thành viên..." />
                    </Form.Item>
                  </Col>
                </Row>
              )}

              <Form.Item
                label="Ghi chú / Lý do"
                name="reason"
                rules={[{ required: true, message: 'Nhập ghi chú / lý do biến động' }]}
              >
                <Input placeholder="Nhập lý do biến động cư trú..." />
              </Form.Item>

              <Space>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={submitting}
                  style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR }}
                >
                  Lưu biến động
                </Button>
                <Button onClick={() => changeForm.resetFields()} disabled={submitting}>
                  Hủy
                </Button>
              </Space>
            </Form>
          )}
        </Card>
      </Col>
    </Row>
  );

  // Tab 3 Content
  const renderTabHistory = () => (
    <div>
      <Card style={{ marginBottom: 16 }} styles={{ body: { padding: '14px 16px' } }}>
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} md={9}>
            <Input
              placeholder="Tìm theo mã căn hộ, mã hộ, họ tên hoặc số CCCD..."
              prefix={<SearchOutlined />}
              allowClear
              value={historyKeyword}
              onChange={(e) => setHistoryKeyword(e.target.value)}
            />
          </Col>
          <Col xs={24} md={6}>
            <Select
              style={{ width: '100%' }}
              value={historyTypeFilter}
              onChange={setHistoryTypeFilter}
              options={[
                { value: 'ALL', label: 'Loại biến động: Tất cả' },
                { value: 'MOVE_IN', label: 'Chuyển đến' },
                { value: 'MOVE_OUT', label: 'Chuyển đi' },
                { value: 'UPDATE_STATUS', label: 'Cập nhật trạng thái cư trú' },
                { value: 'CHANGE_HEAD', label: 'Đổi chủ hộ' },
                { value: 'UPDATE_MEMBER', label: 'Cập nhật quan hệ hộ' },
              ]}
            />
          </Col>
          <Col xs={24} md={6}>
            <RangePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              placeholder={['Từ ngày', 'Đến ngày']}
              value={historyDateRange}
              onChange={(dates) => setHistoryDateRange(dates)}
            />
          </Col>
          <Col xs={24} md={3} style={{ textAlign: 'right' }}>
            <Text strong>Tổng: {filteredHistory.length} bản ghi</Text>
          </Col>
        </Row>
      </Card>

      <Card>
        <Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>
          Lịch sử Biến động Cư trú
        </Title>
        <Table
          rowKey="id"
          size="middle"
          loading={loading}
          columns={historyColumns}
          dataSource={filteredHistory}
          pagination={{
            pageSize: 6,
            showTotal: (total, range) =>
              `Hiển thị ${range[0]}–${range[1]} trong ${total} bản ghi`,
          }}
          scroll={{ x: 1020 }}
        />
      </Card>
    </div>
  );

  const tabItems = [
    {
      key: 'households',
      label: 'Hồ sơ Hộ & Cư dân',
      children: renderTabHouseholds(),
    },
    {
      key: 'changes',
      label: 'Cập nhật biến động',
      children: renderTabChanges(),
    },
    {
      key: 'history',
      label: 'Lịch sử cư trú',
      children: renderTabHistory(),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <Title level={3} style={{ margin: 0, color: '#111827' }}>
          Cư dân & Cư trú
        </Title>
        <Text type="secondary">
          Quản lý hồ sơ hộ gia đình, danh sách thành viên và lịch sử biến động cư trú
        </Text>
      </div>

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />

      {/* Modal 1: Thêm hồ sơ hộ gia đình mới */}
      <Modal
        title="Thêm hồ sơ hộ gia đình mới"
        open={createHouseholdOpen}
        onCancel={() => {
          setCreateHouseholdOpen(false);
          createHouseholdForm.resetFields();
        }}
        footer={null}
        width={620}
      >
        <Form
          form={createHouseholdForm}
          layout="vertical"
          initialValues={{
            registrationDate: dayjs(),
            residencyStatus: 'THUONG_TRU',
          }}
          onFinish={handleCreateHousehold}
        >
          <Text strong style={{ display: 'block', marginBottom: 12 }}>
            1. Thông tin Hộ gia đình
          </Text>
          <Form.Item
            label="Căn hộ áp dụng"
            name="apartmentId"
            rules={[{ required: true, message: 'Chọn căn hộ áp dụng' }]}
          >
            <Select
              placeholder="Chọn căn hộ..."
              showSearch
              optionFilterProp="label"
              options={apartments.map((a) => ({
                value: a.id,
                label: `${a.apartmentCode} (${a.buildingName})`,
              }))}
            />
          </Form.Item>
          <Form.Item
            label="Mã hộ gia đình"
            name="householdCode"
            rules={[{ required: true, message: 'Nhập mã hộ gia đình (VD: Hộ GĐ-120)' }]}
          >
            <Input placeholder="VD: Hộ GĐ-120" maxLength={30} />
          </Form.Item>
          <Form.Item
            label="Từ ngày"
            name="registrationDate"
            rules={[{ required: true, message: 'Chọn ngày bắt đầu' }]}
          >
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>

          <Divider style={{ margin: '12px 0' }} />

          <Text strong style={{ display: 'block', marginBottom: 12 }}>
            2. Thông tin Chủ hộ
          </Text>
          <Form.Item
            label="Họ và tên chủ hộ"
            name="fullName"
            rules={[{ required: true, message: 'Nhập họ và tên chủ hộ' }]}
          >
            <Input placeholder="Nhập họ và tên đầy đủ" />
          </Form.Item>
          <Form.Item
            label="Số CCCD / Định danh"
            name="cccd"
            rules={[{ required: true, message: 'Nhập số CCCD' }]}
          >
            <Input placeholder="VD: 001090012345" maxLength={25} />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Ngày sinh"
                name="dateOfBirth"
                rules={[{ required: true, message: 'Chọn ngày sinh' }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Trạng thái cư trú" name="residencyStatus">
                <Select
                  options={[
                    { value: 'THUONG_TRU', label: 'Thường trú' },
                    { value: 'TAM_TRU', label: 'Tạm trú' },
                  ]}
                />
              </Form.Item>
            </Col>
            {watchedCreateStatus !== 'THUONG_TRU' && (
              <Col xs={24} md={12}>
                <Form.Item
                  label="Thời hạn cư trú đến ngày"
                  name="validTo"
                  rules={[{ required: true, message: 'Chọn ngày hết hạn tạm trú' }]}
                >
                  <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            )}
            <Col xs={24} md={12}>
              <Form.Item label="Số điện thoại" name="phone">
                <Input placeholder="VD: 0988 123 456" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Email" name="email">
                <Input placeholder="VD: tuan.hm@gmail.com" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12} style={{ marginTop: 8 }}>
            <Col span={12}>
              <Button
                block
                type="primary"
                htmlType="submit"
                loading={submitting}
                style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR }}
              >
                Tạo hồ sơ hộ
              </Button>
            </Col>
            <Col span={12}>
              <Button
                block
                onClick={() => {
                  setCreateHouseholdOpen(false);
                  createHouseholdForm.resetFields();
                }}
              >
                Hủy
              </Button>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Modal 2: Sửa thông tin cá nhân (Không ghi biến động cư trú) */}
      <Modal
        title="Sửa thông tin cá nhân"
        open={editPersonModal.open}
        onCancel={() => {
          setEditPersonModal({ open: false, member: null });
          editPersonForm.resetFields();
        }}
        footer={null}
        width={520}
      >
        {selectedHousehold && (
          <div style={{ marginBottom: 8 }}>
            <Tag color="green">
              {selectedHousehold.householdCode} • {selectedHousehold.apartmentCode}
            </Tag>
            <Text type="secondary" style={{ display: 'block', marginTop: 4 }}>
              Chỉnh sửa thông tin hành chính (Không ghi biến động cư trú)
            </Text>
          </div>
        )}

        <Form form={editPersonForm} layout="vertical" onFinish={handleSavePersonInfo}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Họ và tên"
                name="fullName"
                rules={[{ required: true, message: 'Nhập họ và tên' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Số CCCD / Định danh"
                name="cccd"
                rules={[{ required: true, message: 'Nhập số CCCD' }]}
              >
                <Input maxLength={25} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Ngày sinh"
                name="dateOfBirth"
                rules={[{ required: true, message: 'Chọn ngày sinh' }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Quan hệ với chủ hộ"
                name="relationshipToHead"
                rules={[{ required: true, message: 'Nhập quan hệ với chủ hộ' }]}
              >
                <Input disabled={editPersonModal.member?.isHead} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Số điện thoại" name="phone">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Email" name="email">
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12} style={{ marginTop: 8 }}>
            <Col span={12}>
              <Button
                block
                type="primary"
                htmlType="submit"
                loading={submitting}
                style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR }}
              >
                Lưu thay đổi
              </Button>
            </Col>
            <Col span={12}>
              <Button
                block
                onClick={() => {
                  setEditPersonModal({ open: false, member: null });
                  editPersonForm.resetFields();
                }}
              >
                Hủy
              </Button>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}
