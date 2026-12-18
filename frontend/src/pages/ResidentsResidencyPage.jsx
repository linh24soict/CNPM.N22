import React, { useState, useMemo } from 'react';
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
  message,
} from 'antd';
import {
  PlusOutlined,
  EyeOutlined,
  EditOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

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
  CHUYEN_DEN: { label: 'Chuyển đến', color: 'green' },
  CHUYEN_DI: { label: 'Chuyển đi', color: 'gold' },
  CAP_NHAT_TRANG_THAI: { label: 'Cập nhật trạng thái cư trú', color: 'blue' },
  DOI_CHU_HO: { label: 'Đổi chủ hộ', color: 'purple' },
};

const INITIAL_HOUSEHOLDS = [
  {
    id: '1042',
    householdCode: 'Hộ GĐ-042',
    apartmentId: '903',
    apartmentCode: 'A-0903',
    buildingName: 'Tòa A',
    headPersonId: '2001',
    headFullName: 'Nguyễn Văn An',
    registrationDate: '2023-03-01',
    status: 'DANG_CU_TRU',
    note: 'Hộ gia đình sinh sống ổn định',
    members: [
      {
        id: '3001',
        personId: '2001',
        fullName: 'Nguyễn Văn An',
        cccd: '001085012345',
        dateOfBirth: '1985-05-12',
        gender: 'NAM',
        phone: '0901234567',
        email: 'an.nv@gmail.com',
        relationshipToHead: 'Chủ hộ',
        isHead: true,
        residencyStatus: 'THUONG_TRU',
        validFrom: '2023-03-01',
        validTo: null,
      },
      {
        id: '3002',
        personId: '2002',
        fullName: 'Trần Thị Bình',
        cccd: '001188054321',
        dateOfBirth: '1988-08-20',
        gender: 'NU',
        phone: '0987654321',
        email: 'binh.tt@gmail.com',
        relationshipToHead: 'Vợ',
        isHead: false,
        residencyStatus: 'THUONG_TRU',
        validFrom: '2023-03-01',
        validTo: null,
      },
      {
        id: '3003',
        personId: '2003',
        fullName: 'Nguyễn Minh Khôi',
        cccd: '001215009876',
        dateOfBirth: '2015-03-10',
        gender: 'NAM',
        phone: '',
        email: '',
        relationshipToHead: 'Con',
        isHead: false,
        residencyStatus: 'THUONG_TRU',
        validFrom: '2023-03-01',
        validTo: null,
      },
    ],
  },
  {
    id: '1118',
    householdCode: 'Hộ GĐ-118',
    apartmentId: '1204',
    apartmentCode: 'B-1204',
    buildingName: 'Tòa B',
    headPersonId: '2004',
    headFullName: 'Lê Hoàng Nam',
    registrationDate: '2024-05-15',
    status: 'DANG_CU_TRU',
    note: 'Hộ thuê dài hạn có đăng ký tạm trú',
    members: [
      {
        id: '3004',
        personId: '2004',
        fullName: 'Lê Hoàng Nam',
        cccd: '001089098765',
        dateOfBirth: '1989-11-04',
        gender: 'NAM',
        phone: '0912345678',
        email: 'nam.lh@gmail.com',
        relationshipToHead: 'Chủ hộ',
        isHead: true,
        residencyStatus: 'TAM_TRU',
        validFrom: '2024-05-15',
        validTo: '2026-12-31',
      },
      {
        id: '3005',
        personId: '2005',
        fullName: 'Phạm Thu Hà',
        cccd: '001192008765',
        dateOfBirth: '1992-07-18',
        gender: 'NU',
        phone: '0988776655',
        email: 'ha.pt@gmail.com',
        relationshipToHead: 'Vợ',
        isHead: false,
        residencyStatus: 'TAM_VANG',
        validFrom: '2026-10-01',
        validTo: '2027-01-15',
      },
    ],
  },
  {
    id: '1015',
    householdCode: 'Hộ GĐ-015',
    apartmentId: '502',
    apartmentCode: 'A-0502',
    buildingName: 'Tòa A',
    headPersonId: '2006',
    headFullName: 'Đỗ Quốc Bảo',
    registrationDate: '2023-08-10',
    status: 'DANG_CU_TRU',
    note: '',
    members: [
      {
        id: '3006',
        personId: '2006',
        fullName: 'Đỗ Quốc Bảo',
        cccd: '001080011223',
        dateOfBirth: '1980-02-14',
        gender: 'NAM',
        phone: '0909112233',
        email: 'bao.dq@gmail.com',
        relationshipToHead: 'Chủ hộ',
        isHead: true,
        residencyStatus: 'THUONG_TRU',
        validFrom: '2023-08-10',
        validTo: null,
      },
    ],
  },
];

const AVAILABLE_APARTMENTS = [
  { id: '102', apartmentCode: 'A-0102', buildingName: 'Tòa A' },
  { id: '608', apartmentCode: 'A-0608', buildingName: 'Tòa A' },
  { id: '1501', apartmentCode: 'B-1501', buildingName: 'Tòa B' },
];

const INITIAL_HISTORY = [
  {
    id: '5001',
    eventDate: '2026-12-10',
    apartmentCode: 'A-0903',
    householdId: '1042',
    householdCode: 'Hộ GĐ-042',
    eventType: 'CHUYEN_DEN',
    personId: '2009',
    personName: 'Nguyễn Phương Thảo',
    cccd: '001318005566',
    newStatus: 'THUONG_TRU',
    validTo: null,
    reason: 'Con mới sinh nhập hộ',
    createdBy: 'admin.demo',
  },
  {
    id: '5002',
    eventDate: '2026-11-15',
    apartmentCode: 'B-1204',
    householdId: '1118',
    householdCode: 'Hộ GĐ-118',
    eventType: 'CHUYEN_DI',
    personId: '2004',
    personName: 'Lê Hoàng Nam',
    cccd: '001089098765',
    newStatus: 'DA_CHUYEN_DI',
    validTo: null,
    reason: 'Chuyển công tác sang quận khác',
    createdBy: 'manager.demo',
  },
  {
    id: '5003',
    eventDate: '2026-10-02',
    apartmentCode: 'A-0502',
    householdId: '1015',
    householdCode: 'Hộ GĐ-015',
    eventType: 'CAP_NHAT_TRANG_THAI',
    personId: '2006',
    personName: 'Đỗ Quốc Bảo',
    cccd: '001080011223',
    newStatus: 'TAM_TRU',
    validTo: '2027-04-02',
    reason: 'Gia hạn đăng ký tạm trú & cập nhật thông tin chủ hộ',
    createdBy: 'manager.demo',
  },
  {
    id: '5004',
    eventDate: '2023-03-01',
    apartmentCode: 'A-0903',
    householdId: '1042',
    householdCode: 'Hộ GĐ-042',
    eventType: 'CHUYEN_DEN',
    personId: '2001',
    personName: 'Nguyễn Văn An',
    cccd: '001085012345',
    newStatus: 'THUONG_TRU',
    validTo: null,
    reason: 'Nhận bàn giao căn hộ vào ở',
    createdBy: 'admin.demo',
  },
];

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
  const [households, setHouseholds] = useState(INITIAL_HOUSEHOLDS);
  const [historyList, setHistoryList] = useState(INITIAL_HISTORY);

  // Tab 1: Hồ sơ Hộ & Cư dân
  const [householdSearch, setHouseholdSearch] = useState('');
  const [selectedHouseholdId, setSelectedHouseholdId] = useState(INITIAL_HOUSEHOLDS[0]?.id || null);
  const [createHouseholdOpen, setCreateHouseholdOpen] = useState(false);
  const [editPersonModal, setEditPersonModal] = useState({ open: false, member: null });

  const [createHouseholdForm] = Form.useForm();
  const [editPersonForm] = Form.useForm();

  // Tab 2: Cập nhật biến động
  const [changeSearch, setChangeSearch] = useState('');
  const [selectedChangeHouseholdId, setSelectedChangeHouseholdId] = useState(
    INITIAL_HOUSEHOLDS[0]?.id || null
  );
  const [changeForm] = Form.useForm();
  const watchedChangeType = Form.useWatch('changeType', changeForm) || 'CHUYEN_DEN';
  const watchedLeaveScope = Form.useWatch('leaveScope', changeForm) || 'SINGLE_MEMBER';
  const watchedResidencyStatus = Form.useWatch('residencyStatus', changeForm) || 'THUONG_TRU';
  const watchedTargetMemberId = Form.useWatch('targetMemberId', changeForm);

  // Tab 3: Lịch sử cư trú
  const [historyKeyword, setHistoryKeyword] = useState('');
  const [historyTypeFilter, setHistoryTypeFilter] = useState('ALL');
  const [historyDateRange, setHistoryDateRange] = useState(null);

  const filteredHouseholds = useMemo(() => {
    const kw = householdSearch.trim().toLowerCase();
    if (!kw) return households;
    return households.filter(
      (h) =>
        h.householdCode.toLowerCase().includes(kw) ||
        h.apartmentCode.toLowerCase().includes(kw) ||
        h.headFullName.toLowerCase().includes(kw) ||
        h.members.some(
          (m) =>
            m.fullName.toLowerCase().includes(kw) ||
            (m.cccd && m.cccd.toLowerCase().includes(kw))
        )
    );
  }, [households, householdSearch]);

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

  const selectedChangeHousehold = useMemo(
    () => households.find((h) => h.id === selectedChangeHouseholdId) || null,
    [households, selectedChangeHouseholdId]
  );

  const activeMembersInChangeHousehold = useMemo(() => {
    if (!selectedChangeHousehold) return [];
    return selectedChangeHousehold.members.filter((m) => m.residencyStatus !== 'DA_CHUYEN_DI');
  }, [selectedChangeHousehold]);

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
        item.apartmentCode.toLowerCase().includes(kw) ||
        item.householdCode.toLowerCase().includes(kw) ||
        item.personName.toLowerCase().includes(kw) ||
        (item.cccd && item.cccd.toLowerCase().includes(kw)) ||
        (item.reason && item.reason.toLowerCase().includes(kw))
      );
    });
  }, [historyList, historyTypeFilter, historyDateRange, historyKeyword]);

  // Tab 1: Tạo hồ sơ hộ mới
  const handleCreateHousehold = (values) => {
    const apt = AVAILABLE_APARTMENTS.find((a) => a.id === values.apartmentId);
    if (!apt) return;

    const newPersonId = String(Date.now());
    const newHouseholdId = String(Date.now() + 1);
    const newMemberId = String(Date.now() + 2);
    const fromDateStr = values.registrationDate.format('YYYY-MM-DD');

    const newHead = {
      id: newMemberId,
      personId: newPersonId,
      fullName: values.fullName.trim(),
      cccd: values.cccd.trim(),
      dateOfBirth: values.dateOfBirth ? values.dateOfBirth.format('YYYY-MM-DD') : '',
      gender: values.gender || 'NAM',
      phone: values.phone ? values.phone.trim() : '',
      email: values.email ? values.email.trim() : '',
      relationshipToHead: 'Chủ hộ',
      isHead: true,
      residencyStatus: values.residencyStatus || 'THUONG_TRU',
      validFrom: fromDateStr,
      validTo:
        values.residencyStatus !== 'THUONG_TRU' && values.validTo
          ? values.validTo.format('YYYY-MM-DD')
          : null,
    };

    const newHousehold = {
      id: newHouseholdId,
      householdCode: values.householdCode.trim(),
      apartmentId: apt.id,
      apartmentCode: apt.apartmentCode,
      buildingName: apt.buildingName,
      headPersonId: newPersonId,
      headFullName: newHead.fullName,
      registrationDate: fromDateStr,
      status: 'DANG_CU_TRU',
      note: '',
      members: [newHead],
    };

    setHouseholds((prev) => [newHousehold, ...prev]);
    setSelectedHouseholdId(newHouseholdId);
    setSelectedChangeHouseholdId(newHouseholdId);

    setHistoryList((prev) => [
      {
        id: String(Date.now() + 3),
        eventDate: fromDateStr,
        apartmentCode: apt.apartmentCode,
        householdId: newHouseholdId,
        householdCode: newHousehold.householdCode,
        eventType: 'CHUYEN_DEN',
        personId: newPersonId,
        personName: newHead.fullName,
        cccd: newHead.cccd,
        newStatus: newHead.residencyStatus,
        validTo: newHead.validTo,
        reason: 'Thêm hồ sơ hộ gia đình mới',
        createdBy: user?.username || 'admin.demo',
      },
      ...prev,
    ]);

    message.success(`Đã tạo hồ sơ ${newHousehold.householdCode} (${apt.apartmentCode})`);
    createHouseholdForm.resetFields();
    setCreateHouseholdOpen(false);
  };

  // Tab 1: Mở modal sửa thông tin cá nhân (không ghi biến động cư trú)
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

  const handleSavePersonInfo = (values) => {
    const target = editPersonModal.member;
    if (!target || !selectedHousehold) return;

    setHouseholds((prev) =>
      prev.map((h) => {
        if (h.id !== selectedHousehold.id) return h;
        const updatedMembers = h.members.map((m) =>
          m.id === target.id
            ? {
                ...m,
                fullName: values.fullName.trim(),
                cccd: values.cccd.trim(),
                dateOfBirth: values.dateOfBirth ? values.dateOfBirth.format('YYYY-MM-DD') : '',
                relationshipToHead: m.isHead ? 'Chủ hộ' : values.relationshipToHead.trim(),
                phone: values.phone ? values.phone.trim() : '',
                email: values.email ? values.email.trim() : '',
              }
            : m
        );
        return {
          ...h,
          headFullName: target.isHead ? values.fullName.trim() : h.headFullName,
          members: updatedMembers,
        };
      })
    );

    message.success('Đã lưu thay đổi thông tin hành chính cá nhân');
    setEditPersonModal({ open: false, member: null });
    editPersonForm.resetFields();
  };

  // Tab 2: Ghi nhận biến động mới
  const handleSaveMovement = (values) => {
    if (!selectedChangeHousehold) {
      message.warning('Vui lòng chọn Hộ / Căn hộ cần cập nhật');
      return;
    }

    const eventDateStr = values.eventDate.format('YYYY-MM-DD');
    const actor = user?.username || 'admin.demo';

    // 1. Chuyển đến
    if (values.changeType === 'CHUYEN_DEN') {
      const newPersonId = String(Date.now());
      const newMemberId = String(Date.now() + 1);
      const validToStr =
        values.residencyStatus !== 'THUONG_TRU' && values.validTo
          ? values.validTo.format('YYYY-MM-DD')
          : null;

      const newMember = {
        id: newMemberId,
        personId: newPersonId,
        fullName: values.fullName.trim(),
        cccd: values.cccd.trim(),
        dateOfBirth: values.dateOfBirth ? values.dateOfBirth.format('YYYY-MM-DD') : '',
        gender: 'NAM',
        phone: values.phone ? values.phone.trim() : '',
        email: values.email ? values.email.trim() : '',
        relationshipToHead: values.relationshipToHead.trim(),
        isHead: false,
        residencyStatus: values.residencyStatus || 'THUONG_TRU',
        validFrom: eventDateStr,
        validTo: validToStr,
      };

      setHouseholds((prev) =>
        prev.map((h) =>
          h.id === selectedChangeHousehold.id
            ? { ...h, status: 'DANG_CU_TRU', members: [...h.members, newMember] }
            : h
        )
      );

      setHistoryList((prev) => [
        {
          id: String(Date.now() + 2),
          eventDate: eventDateStr,
          apartmentCode: selectedChangeHousehold.apartmentCode,
          householdId: selectedChangeHousehold.id,
          householdCode: selectedChangeHousehold.householdCode,
          eventType: 'CHUYEN_DEN',
          personId: newPersonId,
          personName: newMember.fullName,
          cccd: newMember.cccd,
          newStatus: newMember.residencyStatus,
          validTo: validToStr,
          reason: values.reason.trim(),
          createdBy: actor,
        },
        ...prev,
      ]);

      message.success(`Đã ghi nhận ${newMember.fullName} chuyển đến hộ`);
      changeForm.resetFields();
      return;
    }

    // 2. Chuyển đi
    if (values.changeType === 'CHUYEN_DI') {
      if (values.leaveScope === 'WHOLE_HOUSEHOLD') {
        const activeMembers = selectedChangeHousehold.members.filter(
          (m) => m.residencyStatus !== 'DA_CHUYEN_DI'
        );
        if (activeMembers.length === 0) {
          message.warning('Hộ này không còn nhân khẩu đang cư trú');
          return;
        }

        setHouseholds((prev) =>
          prev.map((h) =>
            h.id === selectedChangeHousehold.id
              ? {
                  ...h,
                  status: 'DA_CHUYEN_DI',
                  members: h.members.map((m) => ({
                    ...m,
                    residencyStatus: 'DA_CHUYEN_DI',
                    validTo: eventDateStr,
                  })),
                }
              : h
          )
        );

        const logs = activeMembers.map((m, i) => ({
          id: String(Date.now() + i + 1),
          eventDate: eventDateStr,
          apartmentCode: selectedChangeHousehold.apartmentCode,
          householdId: selectedChangeHousehold.id,
          householdCode: selectedChangeHousehold.householdCode,
          eventType: 'CHUYEN_DI',
          personId: m.personId,
          personName: m.fullName,
          cccd: m.cccd,
          newStatus: 'DA_CHUYEN_DI',
          validTo: null,
          reason: `[Chuyển đi cả hộ gia đình] ${values.reason.trim()}`,
          createdBy: actor,
        }));

        setHistoryList((prev) => [...logs, ...prev]);
        message.success(`Đã ghi nhận chuyển đi cả hộ ${selectedChangeHousehold.householdCode}`);
        changeForm.resetFields();
        return;
      }

      const target = selectedChangeHousehold.members.find((m) => m.id === values.targetMemberId);
      if (!target) return;

      const remaining = selectedChangeHousehold.members.filter(
        (m) => m.id !== target.id && m.residencyStatus !== 'DA_CHUYEN_DI'
      );
      if (target.isHead && remaining.length > 0 && !values.replacementHeadId) {
        message.error('Thành viên rời hộ đang là Chủ hộ, vui lòng chọn Chủ hộ thay thế');
        return;
      }

      setHouseholds((prev) =>
        prev.map((h) => {
          if (h.id !== selectedChangeHousehold.id) return h;
          let nextHeadId = h.headPersonId;
          let nextHeadName = h.headFullName;
          const updatedMembers = h.members.map((m) => {
            if (m.id === target.id) {
              return { ...m, isHead: false, residencyStatus: 'DA_CHUYEN_DI', validTo: eventDateStr };
            }
            if (target.isHead && m.id === values.replacementHeadId) {
              nextHeadId = m.personId;
              nextHeadName = m.fullName;
              return { ...m, isHead: true, relationshipToHead: 'Chủ hộ' };
            }
            return m;
          });
          return {
            ...h,
            status: remaining.length === 0 ? 'DA_CHUYEN_DI' : h.status,
            headPersonId: nextHeadId,
            headFullName: nextHeadName,
            members: updatedMembers,
          };
        })
      );

      setHistoryList((prev) => [
        {
          id: String(Date.now() + 1),
          eventDate: eventDateStr,
          apartmentCode: selectedChangeHousehold.apartmentCode,
          householdId: selectedChangeHousehold.id,
          householdCode: selectedChangeHousehold.householdCode,
          eventType: 'CHUYEN_DI',
          personId: target.personId,
          personName: target.fullName,
          cccd: target.cccd,
          newStatus: 'DA_CHUYEN_DI',
          validTo: null,
          reason: values.reason.trim(),
          createdBy: actor,
        },
        ...prev,
      ]);

      message.success(`Đã ghi nhận ${target.fullName} chuyển đi khỏi hộ`);
      changeForm.resetFields();
      return;
    }

    // 3. Cập nhật trạng thái cư trú (Thường trú / Tạm trú / Tạm vắng + tùy chọn đặt làm Chủ hộ mới)
    // 3. Cập nhật trạng thái cư trú (Chỉ cập nhật Thường trú / Tạm trú / Tạm vắng)
    if (values.changeType === 'CAP_NHAT_TRANG_THAI') {
      const target = selectedChangeHousehold.members.find((m) => m.id === values.targetMemberId);
      if (!target) return;

      const validToStr =
        values.residencyStatus !== 'THUONG_TRU' && values.validTo
          ? values.validTo.format('YYYY-MM-DD')
          : null;

      setHouseholds((prev) =>
        prev.map((h) =>
          h.id === selectedChangeHousehold.id
            ? {
                ...h,
                members: h.members.map((m) =>
                  m.id === target.id
                    ? { ...m, residencyStatus: values.residencyStatus, validFrom: eventDateStr, validTo: validToStr }
                    : m
                ),
              }
            : h
        )
      );

      setHistoryList((prev) => [
        {
          id: String(Date.now() + 1),
          eventDate: eventDateStr,
          apartmentCode: selectedChangeHousehold.apartmentCode,
          householdId: selectedChangeHousehold.id,
          householdCode: selectedChangeHousehold.householdCode,
          eventType: 'CAP_NHAT_TRANG_THAI',
          personId: target.personId,
          personName: target.fullName,
          cccd: target.cccd,
          newStatus: values.residencyStatus,
          validTo: validToStr,
          reason: values.reason.trim(),
          createdBy: actor,
        },
        ...prev,
      ]);

      message.success(`Đã cập nhật trạng thái cư trú cho ${target.fullName}`);
      changeForm.resetFields();
      return;
    }

    // 4. Đổi chủ hộ (Khớp API CHANGE_HEAD của Backend)
    if (values.changeType === 'DOI_CHU_HO') {
      const target = selectedChangeHousehold.members.find((m) => m.id === values.targetMemberId);
      if (!target) return;
      const prevHeadRel = values.previousHeadRelationship?.trim() || 'Thành viên';

      setHouseholds((prev) =>
        prev.map((h) => {
          if (h.id !== selectedChangeHousehold.id) return h;
          return {
            ...h,
            headPersonId: target.personId,
            headFullName: target.fullName,
            members: h.members.map((m) => {
              if (m.id === target.id) return { ...m, isHead: true, relationshipToHead: 'Chủ hộ' };
              if (m.isHead) return { ...m, isHead: false, relationshipToHead: prevHeadRel };
              return m;
            }),
          };
        })
      );

      setHistoryList((prev) => [
        {
          id: String(Date.now() + 1),
          eventDate: eventDateStr,
          apartmentCode: selectedChangeHousehold.apartmentCode,
          householdId: selectedChangeHousehold.id,
          householdCode: selectedChangeHousehold.householdCode,
          eventType: 'DOI_CHU_HO',
          personId: target.personId,
          personName: target.fullName,
          cccd: target.cccd,
          newStatus: target.residencyStatus,
          validTo: null,
          reason: `${values.reason.trim()} (Chủ hộ mới; chủ hộ cũ thành: ${prevHeadRel})`,
          createdBy: actor,
        },
        ...prev,
      ]);

      message.success(`Đã chuyển quyền Chủ hộ sang ${target.fullName}`);
      changeForm.resetFields();
    }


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
      render: (_, record) => {
        const count = record.members.filter((m) => m.residencyStatus !== 'DA_CHUYEN_DI').length;
        return `${count} người`;
      },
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
      render: (text) => <Text strong>{text}</Text>,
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
                  onConfirm={() => {
                    setHouseholds((prev) =>
                      prev.map((h) =>
                        h.id === selectedHousehold.id
                          ? { ...h, members: h.members.filter((m) => m.id !== record.id) }
                          : h
                      )
                    );
                    message.success(`Đã xóa hồ sơ ${record.fullName}`);
                  }}
                >
                  <Button size="small" danger>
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
      render: (val) => dayjs(val).format('DD/MM/YYYY'),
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
              <Table
                rowKey="id"
                size="small"
                columns={memberColumns}
                dataSource={selectedHousehold.members}
                pagination={false}
                scroll={{ x: 560 }}
              />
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
                changeType: 'CHUYEN_DEN',
                leaveScope: 'SINGLE_MEMBER',
                residencyStatus: 'THUONG_TRU',
                headRoleOption: 'KEEP_CURRENT',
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
                      options={[
                        { value: 'CHUYEN_DEN', label: 'Chuyển đến' },
                        { value: 'CHUYEN_DI', label: 'Chuyển đi' },
                        {
                          value: 'CAP_NHAT_TRANG_THAI',
                          label: 'Cập nhật trạng thái cư trú',
                        },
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
              {watchedChangeType === 'CHUYEN_DEN' && (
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
                        <Input placeholder="12 chữ số CCCD" maxLength={12} />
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
              {watchedChangeType === 'CHUYEN_DI' && (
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
                              label: `${m.fullName} (${m.cccd} - ${m.relationshipToHead})`,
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

              {/* 3. CẬP NHẬT TRẠNG THÁI CƯ TRÚ (Thường trú / Tạm trú / Tạm vắng + đặt làm Chủ hộ mới) */}
              {watchedChangeType === 'CAP_NHAT_TRANG_THAI' && (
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
                        label: `${m.fullName} (${m.cccd})`,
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
                    <Col xs={24} md={12}>
                      <Form.Item label="Vai trò Chủ hộ" name="headRoleOption">
                        <Select
                          options={[
                            { value: 'KEEP_CURRENT', label: 'Giữ nguyên vai trò hiện tại' },
                            { value: 'SET_NEW_HEAD', label: 'Đặt làm Chủ hộ mới' },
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
                  style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR }}
                >
                  Lưu biến động
                </Button>
                <Button onClick={() => changeForm.resetFields()}>Hủy</Button>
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
      <Card style={{ marginBottom: 16 }} bodyStyle={{ padding: '14px 16px' }}>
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
                { value: 'CHUYEN_DEN', label: 'Chuyển đến' },
                { value: 'CHUYEN_DI', label: 'Chuyển đi' },
                { value: 'CAP_NHAT_TRANG_THAI', label: 'Cập nhật trạng thái cư trú' },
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
              options={AVAILABLE_APARTMENTS.map((a) => ({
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
            <Input placeholder="VD: Hộ GĐ-120" />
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
            <Input placeholder="VD: 001090012345" maxLength={12} />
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
                <Input maxLength={12} />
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
