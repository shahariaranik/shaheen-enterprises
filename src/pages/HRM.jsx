import React, { useState } from 'react';
import {
  Users,
  Clock,
  Calendar,
  Banknote,
  Search,
  CheckCircle2,
  Plus,
  X,
  ArrowLeft,
  Landmark,
  Wallet,
  MapPin,
  Download,
  Trash2,
  Pencil,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '../store';
import { getAutoTaxRate, getEmployeeDayRecord, computeMonthlyAttendanceMetrics } from '../data/seedData';

const TODAY_KEY = '2026-11-26';

const PAYROLL_MONTHS = [
  { key: '2026-11', label: 'November 2026' },
  { key: '2026-12', label: 'December 2026' },
  { key: '2026-10', label: 'October 2026' },
  { key: '2026-09', label: 'September 2026' },
];

export default function HRM() {
  const {
    employees,
    attendance,
    leaveRequests,
    payrollRuns,
    bankAccounts,
    cashInHand,
    bonuses,
    addEmployee,
    updateEmployee,
    applySalaryIncrement,
    switchPayrollItemMethod,
    payIndividualEmployee,
    createBonus,
    deleteBonus,
    approveLeaveRequest,
    generateMonthlyPayroll,
    submitPayrollForApproval,
    removeEmployeeFromPayroll,
    requestConfirm,
  } = useStore();

  const [activeTab, setActiveTab] = useState('directory');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [fromDate, setFromDate] = useState(TODAY_KEY);
  const [toDate, setToDate] = useState(TODAY_KEY);
  const [attStatusFilter, setAttStatusFilter] = useState('All');

  // Employee Detail View
  const [selectedEmpId, setSelectedEmpId] = useState(null);
  const [calMonth, setCalMonth] = useState('2026-11');
  const [selectedCalDate, setSelectedCalDate] = useState(TODAY_KEY);

  // Add Employee Modal
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [empName, setEmpName] = useState('');
  const [empDept, setEmpDept] = useState('Operations');
  const [empDesig, setEmpDesig] = useState('Field Technician');
  const [empRole, setEmpRole] = useState('EMP');
  const [empPhone, setEmpPhone] = useState('+880 17');
  const [empEmail, setEmpEmail] = useState('');
  const [empJoinDate, setEmpJoinDate] = useState(TODAY_KEY);
  const [empPayType, setEmpPayType] = useState('monthly');
  const [empSalary, setEmpSalary] = useState('35000');
  const [empTaxRate, setEmpTaxRate] = useState('5');
  const [taxManuallyEdited, setTaxManuallyEdited] = useState(false);
  const [empPayMethod, setEmpPayMethod] = useState('Bank');
  const [empBankAcc, setEmpBankAcc] = useState('');

  // Monthly Payroll
  const [payrollMonthKey, setPayrollMonthKey] = useState('2026-11');
  const [payrollBankId, setPayrollBankId] = useState(bankAccounts[0]?.id || 'BNK-001');
  const [pendingPayrollConfirm, setPendingPayrollConfirm] = useState(null);
  const [deductionDetailItem, setDeductionDetailItem] = useState(null);

  // Edit Employee / Salary Increment / Direct Pay Modals
  const [editingEmpModal, setEditingEmpModal] = useState(null);
  const [editEmpForm, setEditEmpForm] = useState({});
  const [incrementEmpModal, setIncrementEmpModal] = useState(null);
  const [incForm, setIncForm] = useState({
    mode: 'amount',
    value: '3000',
    effectiveDate: TODAY_KEY,
    newDesignation: '',
    reason: '',
  });
  const [payEmpModal, setPayEmpModal] = useState(null);
  const [payEmpForm, setPayEmpForm] = useState({
    monthKey: '2026-11',
    method: 'Cash',
    bankId: bankAccounts[0]?.id || 'BNK-001',
    amount: '',
    note: '',
  });
  const [showBonusModal, setShowBonusModal] = useState(false);
  const [bonusForm, setBonusForm] = useState({
    title: 'Festival / Performance Bonus',
    scope: 'all',
    empId: employees[0]?.id || '',
    department: 'Operations',
    mode: 'percent',
    value: '10',
    monthKey: '2026-11',
    note: '',
  });

  const openEditEmployee = (emp) => {
    setEditEmpForm({
      name: emp.name || '',
      department: emp.department || 'Operations',
      designation: emp.designation || 'Staff',
      role: emp.role || 'EMP',
      phone: emp.phone || '',
      email: emp.email || '',
      joinDate: emp.joinDate ? new Date(emp.joinDate).toISOString().slice(0, 10) : TODAY_KEY,
      payType: emp.payType || 'monthly',
      baseSalary: String(emp.baseSalary ?? 0),
      taxRate: String(emp.taxRate ?? 0),
      paymentMethod: emp.paymentMethod || 'Bank',
      bankAccount: emp.bankAccount === 'Cash' ? '' : emp.bankAccount || '',
    });
    setEditingEmpModal(emp);
  };

  const openIncrementModal = (emp) => {
    setIncForm({
      mode: 'amount',
      value: '3000',
      effectiveDate: TODAY_KEY,
      newDesignation: emp.designation || '',
      reason: 'Annual Performance Increment',
    });
    setIncrementEmpModal(emp);
  };

  const openPayEmpModal = (emp) => {
    const gross =
      emp.payType === 'daily'
        ? emp.baseSalary * 24
        : emp.payType === 'hourly'
        ? emp.baseSalary * 192
        : emp.baseSalary;
    const tr = emp.taxRate ?? getAutoTaxRate(gross);
    const estNet = gross - Math.round((gross * tr) / 100);
    setPayEmpForm({
      monthKey: payrollMonthKey || '2026-11',
      method: emp.paymentMethod === 'Cash' ? 'Cash' : 'Cash',
      bankId: bankAccounts[0]?.id || 'BNK-001',
      amount: String(estNet),
      note: '',
    });
    setPayEmpModal(emp);
  };

  const selectedEmp = selectedEmpId ? employees.find((e) => e.id === selectedEmpId) : null;

  const isSingleDay = fromDate === toDate;
  const rangeLabel = isSingleDay
    ? fromDate === TODAY_KEY
      ? 'Today'
      : fromDate
    : `${fromDate} → ${toDate}`;

  // Attendance records across [fromDate .. toDate]
  const dateRecords = employees.map((emp) => {
    if (isSingleDay) {
      const rec = getEmployeeDayRecord(emp, fromDate, attendance);
      return {
        emp,
        rec,
        hasPresent: rec.status === 'present',
        hasLate: rec.status === 'late',
        hasAbsent: rec.status === 'absent',
        rangeSummary: null,
      };
    }
    const start = new Date(fromDate);
    const end = new Date(toDate);
    let p = 0;
    let l = 0;
    let a = 0;
    let total = 0;
    for (let dt = new Date(start); dt <= end && total < 62; dt.setDate(dt.getDate() + 1)) {
      const ds = dt.toISOString().slice(0, 10);
      const r = getEmployeeDayRecord(emp, ds, attendance);
      if (r.status === 'weekend') continue;
      total += 1;
      if (r.status === 'present') p += 1;
      else if (r.status === 'late') l += 1;
      else if (r.status === 'absent') a += 1;
    }
    const latestRec = getEmployeeDayRecord(emp, toDate, attendance);
    const aggStatus = a > 0 ? 'absent' : l > 0 ? 'late' : 'present';
    return {
      emp,
      rec: { ...latestRec, status: aggStatus },
      hasPresent: p > 0,
      hasLate: l > 0,
      hasAbsent: a > 0,
      rangeSummary: { p, l, a, total },
    };
  });
  const presentCount = dateRecords.filter((r) => r.hasPresent).length;
  const lateCount = dateRecords.filter((r) => r.hasLate).length;
  const absentCount = dateRecords.filter((r) => r.hasAbsent).length;

  const departments = ['All', ...new Set(employees.map((e) => e.department))];

  const filteredRecords = dateRecords.filter(({ emp, hasPresent, hasLate, hasAbsent }) => {
    const mSearch =
      emp.name.toLowerCase().includes(search.toLowerCase()) ||
      emp.id.toLowerCase().includes(search.toLowerCase()) ||
      emp.designation.toLowerCase().includes(search.toLowerCase());
    const mDept = deptFilter === 'All' || emp.department === deptFilter;
    const mStatus =
      attStatusFilter === 'All' ||
      (attStatusFilter === 'present' && hasPresent) ||
      (attStatusFilter === 'late' && hasLate) ||
      (attStatusFilter === 'absent' && hasAbsent);
    return mSearch && mDept && mStatus;
  });

  const handleSalaryOrTypeChange = (nextSalary, nextType) => {
    setEmpSalary(nextSalary);
    setEmpPayType(nextType);
    if (!taxManuallyEdited) {
      const num = Number(nextSalary || 0);
      const gross = nextType === 'daily' ? num * 24 : nextType === 'hourly' ? num * 192 : num;
      setEmpTaxRate(String(getAutoTaxRate(gross)));
    }
  };

  const handleAddEmployee = (e) => {
    e.preventDefault();
    if (!empName.trim()) return;
    addEmployee({
      name: empName.trim(),
      department: empDept,
      designation: empDesig.trim() || 'Staff',
      role: empRole,
      phone: empPhone.trim(),
      email: empEmail.trim(),
      joinDate: empJoinDate,
      payType: empPayType,
      baseSalary: Number(empSalary || 0),
      taxRate: Number(empTaxRate || 0),
      paymentMethod: empPayMethod,
      bankAccount: empBankAcc.trim(),
    });
    setEmpName('');
    setEmpEmail('');
    setEmpBankAcc('');
    setTaxManuallyEdited(false);
    setShowAddEmp(false);
  };

  const activeMonthMeta = PAYROLL_MONTHS.find((m) => m.key === payrollMonthKey) || { key: payrollMonthKey, label: payrollMonthKey };
  const currentPayrollRun = (payrollRuns || []).find((r) => r.monthKey === payrollMonthKey);
  const bankPayrollItems = currentPayrollRun ? currentPayrollRun.items.filter((i) => !i.removed && i.paymentMethod === 'Bank') : [];
  const cashPayrollItems = currentPayrollRun ? currentPayrollRun.items.filter((i) => !i.removed && i.paymentMethod === 'Cash') : [];
  const bankPayrollTotal = bankPayrollItems.reduce((s, i) => s + i.net, 0);
  const cashPayrollTotal = cashPayrollItems.reduce((s, i) => s + i.net, 0);

  const exportPayrollCsv = (run, listMode = 'All') => {
    if (!run) return;
    const rows = run.items.filter((i) => !i.removed && (listMode === 'All' || i.paymentMethod === listMode));
    const header = [
      'Employee ID',
      'Name',
      'Designation',
      'Department',
      'Earning Type',
      'Days Worked',
      'Hours Worked',
      'Payment Method',
      'Bank Account',
      'Gross (BDT)',
      'Tax %',
      'Tax (BDT)',
      'Net (BDT)',
      'Status',
      'Cash Receipt Confirmed',
    ];
    const csvLines = [
      header.join(','),
      ...rows.map((i) => {
        const isPaid = i.paymentMethod === 'Bank' ? run.bankPaid : run.cashPaid;
        const st = isPaid ? (i.paymentMethod === 'Bank' ? `Paid (${run.bankId || 'Bank'})` : 'Paid (Cash)') : 'Unpaid';
        const acc = i.paymentMethod === 'Cash' ? (i.cashAccepted ? 'Accepted' : 'Pending Employee Accept') : 'N/A';
        return [
          i.empId,
          `"${(i.name || '').replace(/"/g, '""')}"`,
          `"${(i.designation || '').replace(/"/g, '""')}"`,
          `"${(i.department || '').replace(/"/g, '""')}"`,
          i.payType,
          i.daysWorked ?? '',
          i.totalHours ?? '',
          i.paymentMethod,
          `"${i.bankAccount || ''}"`,
          i.gross,
          i.taxRate,
          i.tax,
          i.net,
          `"${st}"`,
          `"${acc}"`,
        ].join(',');
      }),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payroll-${run.monthKey}-${listMode.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { key: 'directory', label: `Staff & Attendance (${employees.length})` },
    { key: 'leave', label: `Leave Approvals (${leaveRequests.length})` },
    { key: 'payroll', label: 'Monthly Payroll (Bank & Cash)' },
  ];

  // Calendar builder for Employee Detail View
  const renderEmployeeCalendar = (emp) => {
    const [yr, mo] = calMonth.split('-').map(Number);
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const firstDayDow = new Date(yr, mo - 1, 1).getDay();
    const cells = [];
    for (let i = 0; i < firstDayDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${yr}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateStr, rec: getEmployeeDayRecord(emp, dateStr, attendance) });
    }
    const activeRec = getEmployeeDayRecord(emp, selectedCalDate, attendance);
    const monthMetrics = computeMonthlyAttendanceMetrics(emp, calMonth, attendance);

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-ink flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-accent" /> Attendance Calendar
              </span>
              <span className="pill-blue text-[10px]">
                {monthMetrics.daysWorked}d · {monthMetrics.totalHours}h logged
              </span>
            </div>
            <select
              value={calMonth}
              onChange={(e) => {
                setCalMonth(e.target.value);
                setSelectedCalDate(`${e.target.value}-01`);
              }}
              className="input-field text-xs py-1 w-40"
            >
              {PAYROLL_MONTHS.map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold text-ink-muted">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((c, idx) => {
              if (!c) return <div key={idx} className="h-11" />;
              const isSelected = selectedCalDate === c.dateStr;
              const st = c.rec.status;
              const bg =
                st === 'present'
                  ? 'bg-emerald-50 border-emerald-200 text-status-green'
                  : st === 'late'
                  ? 'bg-amber-50 border-amber-200 text-status-amber'
                  : st === 'absent'
                  ? 'bg-red-50 border-red-200 text-status-red'
                  : 'bg-gray-50 border-gray-200 text-ink-muted';
              return (
                <button
                  key={c.dateStr}
                  type="button"
                  onClick={() => setSelectedCalDate(c.dateStr)}
                  className={`h-11 rounded-xl border text-xs font-bold flex flex-col items-center justify-center transition-all ${bg} ${
                    isSelected ? 'ring-2 ring-accent scale-[1.03]' : 'hover:opacity-85'
                  }`}
                >
                  <span>{c.day}</span>
                  <span className="text-[9px] font-medium capitalize">{st === 'weekend' ? 'Off' : st}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="p-4 rounded-2xl bg-canvas-light border border-border space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-ink">Day Details — {selectedCalDate}</div>
              <span
                className={
                  activeRec.status === 'present'
                    ? 'pill-green'
                    : activeRec.status === 'late'
                    ? 'pill-amber'
                    : activeRec.status === 'absent'
                    ? 'pill-red'
                    : 'pill-gray'
                }
              >
                {activeRec.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-white border border-border">
                <div className="text-[10px] text-ink-muted">Check-In</div>
                <div className="font-bold text-ink mt-0.5 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-status-green" />
                  {activeRec.biometricIn || '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-border">
                <div className="text-[10px] text-ink-muted">Check-Out</div>
                <div className="font-bold text-ink mt-0.5 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-accent" />
                  {activeRec.biometricOut || '—'}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white border border-border text-xs">
              <div className="text-[10px] text-ink-muted">Field / Mobile Check-In</div>
              {activeRec.mobileCheckIn ? (
                <div className="font-medium text-ink mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-accent" />
                  {activeRec.mobileCheckIn.site} ({activeRec.mobileCheckIn.time})
                </div>
              ) : (
                <div className="text-ink-muted mt-0.5">Office / No field check-in</div>
              )}
            </div>
          </div>

          {/* Recent Check-In/Out Log */}
          <div className="p-4 rounded-2xl bg-canvas-light border border-border space-y-2">
            <div className="text-xs font-bold text-ink">Recent Check-In / Check-Out History</div>
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {[26, 25, 24, 23, 22, 21, 19].map((d) => {
                const ds = `2026-11-${String(d).padStart(2, '0')}`;
                const r = getEmployeeDayRecord(emp, ds, attendance);
                return (
                  <div key={ds} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white border border-border">
                    <span className="font-medium text-ink">{ds}</span>
                    <span className="text-ink-muted">
                      In: {r.biometricIn || '—'} · Out: {r.biometricOut || '—'}
                    </span>
                    <span className={r.status === 'present' ? 'pill-green text-[10px]' : r.status === 'late' ? 'pill-amber text-[10px]' : 'pill-red text-[10px]'}>
                      {r.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Date Filter + Add Employee */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFromDate(TODAY_KEY);
              setToDate(TODAY_KEY);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              fromDate === TODAY_KEY && toDate === TODAY_KEY
                ? 'bg-ink text-white border-ink'
                : 'bg-white text-ink-secondary border-border'
            }`}
          >
            Today ({TODAY_KEY})
          </button>
          <div className="flex flex-wrap items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-border">
            <span className="text-[11px] text-ink-muted font-medium">From:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                const v = e.target.value;
                setFromDate(v);
                if (v > toDate) setToDate(v);
              }}
              className="text-xs font-semibold text-ink outline-none bg-transparent"
            />
            <span className="text-[11px] text-ink-muted font-medium pl-1">To:</span>
            <input
              type="date"
              min={fromDate}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="text-xs font-semibold text-ink outline-none bg-transparent"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddEmp(true)}
          className="btn-primary text-xs inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> Add Employee
        </button>
      </div>

      {/* Clickable Attendance & Workforce KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setSelectedEmpId(null);
            setActiveTab('directory');
            setAttStatusFilter('All');
          }}
          className={`card-compact p-4 text-left transition-all ${
            attStatusFilter === 'All' && activeTab === 'directory' ? 'ring-2 ring-accent/20 border-accent/40' : 'hover:border-gray-300'
          }`}
        >
          <div className="section-label">Total Workforce</div>
          <div className="metric-value mt-1">{employees.length}</div>
          <div className="metric-label">Click to show all staff</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedEmpId(null);
            setActiveTab('directory');
            setAttStatusFilter(attStatusFilter === 'present' ? 'All' : 'present');
          }}
          className={`card-compact p-4 text-left transition-all ${
            attStatusFilter === 'present' ? 'ring-2 ring-emerald-400 border-emerald-300 bg-emerald-50/30' : 'hover:border-emerald-200'
          }`}
        >
          <div className="section-label">Present ({rangeLabel})</div>
          <div className="metric-value mt-1 text-status-green">{presentCount}</div>
          <div className="metric-label">Click to filter present list</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedEmpId(null);
            setActiveTab('directory');
            setAttStatusFilter(attStatusFilter === 'late' ? 'All' : 'late');
          }}
          className={`card-compact p-4 text-left transition-all ${
            attStatusFilter === 'late' ? 'ring-2 ring-amber-400 border-amber-300 bg-amber-50/40' : 'hover:border-amber-200'
          }`}
        >
          <div className="section-label">Late Check-In</div>
          <div className="metric-value mt-1 text-status-amber">{lateCount}</div>
          <div className="metric-label">Click to view all late staff</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedEmpId(null);
            setActiveTab('directory');
            setAttStatusFilter(attStatusFilter === 'absent' ? 'All' : 'absent');
          }}
          className={`card-compact p-4 text-left transition-all ${
            attStatusFilter === 'absent' ? 'ring-2 ring-red-400 border-red-300 bg-red-50/40' : 'hover:border-red-200'
          }`}
        >
          <div className="section-label">Absent</div>
          <div className="metric-value mt-1 text-status-red">{absentCount}</div>
          <div className="metric-label">Click to view all absent staff</div>
        </button>
      </div>

      {/* Tabs */}
      {!selectedEmp && (
        <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-border w-fit">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === t.key ? 'bg-ink text-white' : 'text-ink-secondary hover:bg-canvas-light'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* ═════ EMPLOYEE DETAIL VIEW (Full Screen) ═════ */}
      {selectedEmp ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedEmpId(null)}
              className="btn-secondary text-xs inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Staff Directory
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openEditEmployee(selectedEmp)}
                className="btn-secondary text-xs inline-flex items-center gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit Details
              </button>
              <button
                type="button"
                onClick={() => openIncrementModal(selectedEmp)}
                className="btn-secondary text-xs inline-flex items-center gap-1.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              >
                <TrendingUp className="w-3.5 h-3.5" /> Salary Increment
              </button>
              <button
                type="button"
                onClick={() => openPayEmpModal(selectedEmp)}
                className="btn-primary text-xs inline-flex items-center gap-1.5"
              >
                <Wallet className="w-3.5 h-3.5" /> Pay Salary (Cash / Bank)
              </button>
              <select
                value={selectedEmp.id}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="input-field w-56 text-xs"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.id} — {e.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="card space-y-5">
            {/* Profile Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-border">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-ink text-white font-bold text-base flex items-center justify-center">
                  {selectedEmp.avatar}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-ink">{selectedEmp.name}</h2>
                    <span className="pill-blue text-xs">{selectedEmp.id}</span>
                    <span className={selectedEmp.paymentMethod === 'Cash' ? 'pill-amber text-xs' : 'pill-green text-xs'}>
                      {selectedEmp.paymentMethod || 'Bank'} Pay
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {selectedEmp.designation} · {selectedEmp.department} · Joined {new Date(selectedEmp.joinDate).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    {selectedEmp.phone} · {selectedEmp.email} · Account: <strong>{selectedEmp.bankAccount}</strong>
                  </p>
                </div>
              </div>

              {(() => {
                const gross =
                  selectedEmp.payType === 'daily'
                    ? selectedEmp.baseSalary * 24
                    : selectedEmp.payType === 'hourly'
                    ? selectedEmp.baseSalary * 192
                    : selectedEmp.baseSalary;
                const tr = selectedEmp.taxRate ?? getAutoTaxRate(gross);
                const tax = Math.round((gross * tr) / 100);
                const net = gross - tax;
                return (
                  <div className="grid grid-cols-3 gap-3 text-right">
                    <div className="px-3 py-2 rounded-xl bg-canvas-light border border-border">
                      <div className="text-[10px] text-ink-muted">Monthly Gross</div>
                      <div className="text-sm font-bold text-ink">৳{gross.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-canvas-light border border-border">
                      <div className="text-[10px] text-ink-muted">Tax ({tr}%)</div>
                      <div className="text-sm font-bold text-status-red">-৳{tax.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-canvas-light border border-border">
                      <div className="text-[10px] text-ink-muted">Net Pay</div>
                      <div className="text-sm font-bold text-status-green">৳{net.toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Attendance Calendar & Check-In/Out */}
            {renderEmployeeCalendar(selectedEmp)}

            {/* Monthly Salary Payment History */}
            <div className="pt-4 border-t border-border space-y-2.5">
              <div className="text-xs font-bold text-ink">Salary Payment History (By Month)</div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <th className="table-header">Month</th>
                      <th className="table-header">Method</th>
                      <th className="table-header text-right">Gross (৳)</th>
                      <th className="table-header text-right">Tax (৳)</th>
                      <th className="table-header text-right">Net Paid (৳)</th>
                      <th className="table-header">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(payrollRuns || []).map((run) => {
                      const item = run.items.find((i) => i.empId === selectedEmp.id);
                      if (!item) return null;
                      const isPaid = item.paymentMethod === 'Bank' ? run.bankPaid : run.cashPaid;
                      return (
                        <tr key={run.id}>
                          <td className="table-cell font-semibold text-ink">{run.monthLabel}</td>
                          <td className="table-cell">
                            <span className={item.paymentMethod === 'Cash' ? 'pill-amber' : 'pill-blue'}>
                              {item.paymentMethod}
                            </span>
                          </td>
                          <td className="table-cell text-right">৳{item.gross.toLocaleString('en-IN')}</td>
                          <td className="table-cell text-right text-status-red">-৳{item.tax.toLocaleString('en-IN')}</td>
                          <td className="table-cell text-right font-bold text-ink">৳{item.net.toLocaleString('en-IN')}</td>
                          <td className="table-cell">
                            {item.removed ? (
                              <span className="pill-red">Due (Removed from Run)</span>
                            ) : isPaid ? (
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="pill-green">
                                  Paid {item.paymentMethod === 'Bank' ? `via ${run.bankId || 'Bank'}` : 'via Cash'}
                                </span>
                                {item.paymentMethod === 'Cash' && (
                                  <span className={item.cashAccepted ? 'pill-blue text-[10px]' : 'pill-amber text-[10px]'}>
                                    {item.cashAccepted ? 'Employee Accepted' : 'Awaiting Accept'}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="pill-amber">Pending Payment</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Salary Increment & Appraisal Log (Logged in Employee Profile) */}
            <div className="pt-4 border-t border-border space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-ink flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-status-green" /> Salary Increment &amp; Appraisal Log
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    Current Base ({selectedEmp.payType}): <strong className="text-ink">৳{Number(selectedEmp.baseSalary || 0).toLocaleString('en-IN')}</strong> ·{' '}
                    {(selectedEmp.incrementHistory || []).length} increment{(selectedEmp.incrementHistory || []).length === 1 ? '' : 's'} recorded
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openIncrementModal(selectedEmp)}
                  className="btn-secondary py-1 px-2.5 text-[11px] inline-flex items-center gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                >
                  <Plus className="w-3 h-3" /> Give Increment
                </button>
              </div>

              {(selectedEmp.incrementHistory || []).length === 0 ? (
                <div className="p-3 rounded-xl bg-canvas-light border border-border text-xs text-ink-muted">
                  No salary increments logged yet for {selectedEmp.name}. Click &quot;Give Increment&quot; to record an appraisal or raise.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr>
                        <th className="table-header">Effective Date</th>
                        <th className="table-header text-right">Previous (৳)</th>
                        <th className="table-header text-right">Increment</th>
                        <th className="table-header text-right">New Salary (৳)</th>
                        <th className="table-header">Designation</th>
                        <th className="table-header">Reason &amp; Approved By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedEmp.incrementHistory.map((inc) => (
                        <tr key={inc.id}>
                          <td className="table-cell font-medium text-ink">
                            {new Date(inc.effectiveDate || inc.date).toLocaleDateString()}
                            <div className="text-[10px] text-ink-muted">{inc.id}</div>
                          </td>
                          <td className="table-cell text-right text-ink-muted">৳{inc.oldSalary.toLocaleString('en-IN')}</td>
                          <td className="table-cell text-right font-semibold text-status-green">
                            +৳{inc.incrementAmount.toLocaleString('en-IN')} (+{inc.incrementPercent}%)
                          </td>
                          <td className="table-cell text-right font-bold text-ink">৳{inc.newSalary.toLocaleString('en-IN')}</td>
                          <td className="table-cell text-xs">
                            {inc.oldDesignation !== inc.newDesignation
                              ? `${inc.oldDesignation} → ${inc.newDesignation}`
                              : inc.newDesignation}
                          </td>
                          <td className="table-cell text-xs text-ink-secondary">
                            <div>{inc.reason}</div>
                            <div className="text-[10px] text-ink-muted">By {inc.approvedBy}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Direct Cash / Bank Salary Disbursements */}
            {(selectedEmp.directPayments || []).length > 0 && (
              <div className="pt-4 border-t border-border space-y-2">
                <div className="text-xs font-bold text-ink">Direct Salary Disbursements (Cash / Bank)</div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr>
                        <th className="table-header">Ref &amp; Date</th>
                        <th className="table-header">Month</th>
                        <th className="table-header">Method</th>
                        <th className="table-header text-right">Amount (৳)</th>
                        <th className="table-header">Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedEmp.directPayments.map((dp) => (
                        <tr key={dp.id}>
                          <td className="table-cell font-mono text-[11px]">{dp.id} · {new Date(dp.date).toLocaleDateString()}</td>
                          <td className="table-cell">{dp.monthKey}</td>
                          <td className="table-cell">
                            <span className={dp.method === 'Cash' ? 'pill-amber' : 'pill-blue'}>{dp.method}</span>
                          </td>
                          <td className="table-cell text-right font-bold text-status-green">৳{dp.amount.toLocaleString('en-IN')}</td>
                          <td className="table-cell text-ink-secondary">{dp.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* ═════ DIRECTORY & ATTENDANCE ═════ */}
          {activeTab === 'directory' && (
            <div className="space-y-4">
              <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search staff by name, ID, role..."
                    className="input-field pl-9 text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {attStatusFilter !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setAttStatusFilter('All')}
                      className="pill-red text-xs cursor-pointer"
                    >
                      Filter: {attStatusFilter} ×
                    </button>
                  )}
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="input-field w-48 text-xs"
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="card p-0 overflow-hidden">
                <div className="overflow-x-auto max-h-[560px]">
                  <table className="w-full">
                    <thead className="sticky top-0 z-10">
                      <tr>
                        <th className="table-header">Employee (Click for Details &amp; Calendar)</th>
                        <th className="table-header">Department</th>
                        <th className="table-header">Pay Method</th>
                        <th className="table-header">Check-In</th>
                        <th className="table-header">Check-Out</th>
                        <th className="table-header">Status ({rangeLabel})</th>
                        <th className="table-header text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRecords.map(({ emp, rec, rangeSummary }) => (
                        <tr
                          key={emp.id}
                          onClick={() => {
                            setSelectedEmpId(emp.id);
                            setSelectedCalDate(toDate);
                          }}
                          className="hover:bg-canvas-light/80 cursor-pointer transition-colors"
                        >
                          <td className="table-cell">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-ink text-white text-xs font-bold flex items-center justify-center shrink-0">
                                {emp.avatar}
                              </div>
                              <div>
                                <div className="font-semibold text-ink hover:text-accent">{emp.name}</div>
                                <div className="text-[11px] text-ink-muted">{emp.id} · {emp.designation}</div>
                              </div>
                            </div>
                          </td>
                          <td className="table-cell text-xs text-ink-secondary">{emp.department}</td>
                          <td className="table-cell">
                            <span className={emp.paymentMethod === 'Cash' ? 'pill-amber' : 'pill-blue'}>
                              {emp.paymentMethod || 'Bank'}
                            </span>
                          </td>
                          <td className="table-cell text-xs font-medium text-ink">
                            {rangeSummary ? `${rangeSummary.p}d P · ${rangeSummary.l}d L` : rec.biometricIn || '—'}
                          </td>
                          <td className="table-cell text-xs font-medium text-ink">
                            {rangeSummary ? `${rangeSummary.a}d Absent` : rec.biometricOut || '—'}
                          </td>
                          <td className="table-cell">
                            <span
                              className={
                                rec.status === 'present'
                                  ? 'pill-green'
                                  : rec.status === 'late'
                                  ? 'pill-amber'
                                  : rec.status === 'absent'
                                  ? 'pill-red'
                                  : 'pill-gray'
                              }
                            >
                              {rangeSummary ? `${rangeSummary.p}/${rangeSummary.total} Present` : rec.status}
                            </span>
                          </td>
                          <td className="table-cell text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditEmployee(emp)}
                                className="p-1.5 rounded-lg hover:bg-canvas-light text-ink-secondary hover:text-ink"
                                title="Edit Employee Details"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openIncrementModal(emp)}
                                className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700"
                                title="Give Salary Increment"
                              >
                                <TrendingUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openPayEmpModal(emp)}
                                className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700"
                                title="Pay Salary (Cash / Bank)"
                              >
                                <Wallet className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ═════ LEAVE MANAGEMENT ═════ */}
          {activeTab === 'leave' && (
            <div className="card p-0 overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-ink">Leave Approval Queue</div>
                  <div className="text-[11px] text-ink-muted">Leave requests are submitted by staff through the Employee Mobile App.</div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-header">ID</th>
                      <th className="table-header">Employee</th>
                      <th className="table-header">Type &amp; Days</th>
                      <th className="table-header">Reason</th>
                      <th className="table-header">Status</th>
                      <th className="table-header text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaveRequests.map((lr) => {
                      const emp = employees.find((e) => e.id === lr.empId);
                      return (
                        <tr key={lr.id}>
                          <td className="table-cell text-xs font-semibold">{lr.id}</td>
                          <td className="table-cell font-medium text-ink">{emp?.name || lr.empId}</td>
                          <td className="table-cell text-xs capitalize">{lr.type} · {lr.days}d</td>
                          <td className="table-cell text-xs text-ink-secondary">{lr.reason}</td>
                          <td className="table-cell">
                            <span className={lr.status === 'Approved' ? 'pill-green' : lr.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                              {lr.status}
                            </span>
                          </td>
                          <td className="table-cell text-right">
                            {lr.status === 'Pending' ? (
                              <div className="inline-flex gap-1.5">
                                <button onClick={() => approveLeaveRequest(lr.id, 'Approved')} className="btn-primary py-1 px-2 text-xs">Approve</button>
                                <button onClick={() => approveLeaveRequest(lr.id, 'Rejected')} className="btn-secondary py-1 px-2 text-xs">Reject</button>
                              </div>
                            ) : (
                              <span className="text-xs text-ink-muted">Processed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═════ MONTHLY PAYROLL (SPLIT BANK & CASH) ═════ */}
          {activeTab === 'payroll' && (
            <div className="space-y-5">
              {/* Month Selector & Generate Controls */}
              <div className="card flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <div className="section-label">Payroll Month</div>
                    <select
                      value={payrollMonthKey}
                      onChange={(e) => setPayrollMonthKey(e.target.value)}
                      className="input-field text-xs mt-1 w-48 font-semibold"
                    >
                      {PAYROLL_MONTHS.map((m) => (
                        <option key={m.key} value={m.key}>{m.label}</option>
                      ))}
                    </select>
                  </div>

                  {currentPayrollRun && (
                    <div className="flex flex-wrap gap-4 pl-2 border-l border-border text-xs">
                      <div>
                        <div className="text-[10px] text-ink-muted">Bank Payroll ({bankPayrollItems.length} staff)</div>
                        <div className="font-bold text-ink">৳{bankPayrollTotal.toLocaleString('en-IN')}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-ink-muted">Cash Payroll ({cashPayrollItems.length} staff)</div>
                        <div className="font-bold text-ink">৳{cashPayrollTotal.toLocaleString('en-IN')}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-ink-muted">Total Net</div>
                        <div className="font-bold text-accent">৳{(bankPayrollTotal + cashPayrollTotal).toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBonusForm((prev) => ({ ...prev, monthKey: activeMonthMeta.key }));
                      setShowBonusModal(true);
                    }}
                    className="btn-secondary text-xs inline-flex items-center gap-1.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> Create Bonus
                  </button>
                  {currentPayrollRun && (
                    <button
                      type="button"
                      onClick={() => exportPayrollCsv(currentPayrollRun, 'All')}
                      className="btn-secondary text-xs inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Export All CSV
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => generateMonthlyPayroll(activeMonthMeta.key, activeMonthMeta.label)}
                    className="btn-primary text-xs inline-flex items-center gap-1.5"
                  >
                    <Banknote className="w-4 h-4" />
                    {currentPayrollRun ? `Regenerate ${activeMonthMeta.label}` : `Generate ${activeMonthMeta.label} Payroll`}
                  </button>
                </div>
              </div>

              {/* Active Bonuses for Selected Month */}
              {(() => {
                const monthBonuses = (bonuses || []).filter((b) => b.monthKey === activeMonthMeta.key);
                if (monthBonuses.length === 0) return null;
                return (
                  <div className="card p-3.5 bg-emerald-50/40 border-emerald-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink">
                        Bonuses Scheduled for {activeMonthMeta.label} ({monthBonuses.length})
                      </span>
                      <span className="text-[11px] text-ink-muted">
                        Click &quot;{currentPayrollRun ? `Regenerate ${activeMonthMeta.label}` : `Generate ${activeMonthMeta.label} Payroll`}&quot; to include in salary sheet.
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {monthBonuses.map((b) => {
                        const targetLabel =
                          b.scope === 'all'
                            ? 'All Staff'
                            : b.scope === 'department'
                            ? `${b.department} Dept`
                            : employees.find((e) => e.id === b.empId)?.name || b.empId;
                        return (
                          <div
                            key={b.id}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-xs"
                          >
                            <span className="font-semibold text-ink">{b.title}</span>
                            <span className="pill-green text-[10px]">
                              {b.mode === 'percent' ? `+${b.value}%` : `+৳${Number(b.value).toLocaleString('en-IN')}`}
                            </span>
                            <span className="text-ink-muted">({targetLabel})</span>
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: 'Delete Bonus?',
                                  message: `Remove "${b.title}" from ${activeMonthMeta.label}?`,
                                  confirmLabel: 'Yes, Delete',
                                  onConfirm: () => deleteBonus(b.id),
                                })
                              }
                              className="text-status-red hover:text-red-700"
                              title="Delete Bonus"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {!currentPayrollRun ? (
                <div className="card text-center py-12 space-y-2">
                  <Banknote className="w-10 h-10 text-ink-muted mx-auto" />
                  <div className="text-sm font-bold text-ink">No Payroll Generated for {activeMonthMeta.label}</div>
                  <p className="text-xs text-ink-muted">
                    Click &quot;Generate {activeMonthMeta.label} Payroll&quot; above to calculate salaries &amp; taxes and split into Bank vs. Cash lists.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {/* LIST 1: BANK PAYROLL */}
                  <div className="card p-0 overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-border bg-blue-50/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Landmark className="w-4 h-4 text-accent" />
                          <div>
                            <h3 className="text-sm font-bold text-ink">Bank Payroll List ({bankPayrollItems.length})</h3>
                            <p className="text-[11px] text-ink-muted">Disbursed directly from selected corporate bank account</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => exportPayrollCsv(currentPayrollRun, 'Bank')}
                            className="btn-secondary py-1 px-2 text-[11px] inline-flex items-center gap-1"
                            title="Export Bank Payroll CSV"
                          >
                            <Download className="w-3 h-3" /> CSV
                          </button>
                          <span className={
                            (currentPayrollRun.bankStatus || (currentPayrollRun.bankPaid ? 'Paid' : 'Unpaid')) === 'Paid'
                              ? 'pill-green'
                              : currentPayrollRun.bankStatus === 'Rejected'
                              ? 'pill-red'
                              : 'pill-amber'
                          }>
                            {currentPayrollRun.bankPaid
                              ? `Paid via ${currentPayrollRun.bankId}`
                              : currentPayrollRun.bankStatus || 'Unpaid'}
                          </span>
                        </div>
                      </div>

                      {!currentPayrollRun.bankPaid && currentPayrollRun.bankStatus !== 'Pending MD Approval' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={payrollBankId}
                            onChange={(e) => setPayrollBankId(e.target.value)}
                            className="input-field text-xs flex-1 min-w-[200px]"
                          >
                            {bankAccounts.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.id} — {b.name.split('—')[0]} (৳{b.balance.toLocaleString('en-IN')})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingPayrollConfirm({
                                monthKey: activeMonthMeta.key,
                                monthLabel: activeMonthMeta.label,
                                payType: 'Bank',
                                bankId: payrollBankId,
                                count: bankPayrollItems.length,
                                gross: bankPayrollItems.reduce((s, i) => s + i.gross, 0),
                                tax: bankPayrollItems.reduce((s, i) => s + i.tax, 0),
                                net: bankPayrollTotal,
                              })
                            }
                            className="btn-primary text-xs inline-flex items-center gap-1"
                          >
                            <Landmark className="w-3.5 h-3.5" /> Pay Bank (৳{bankPayrollTotal.toLocaleString('en-IN')})
                          </button>
                        </div>
                      )}
                      {currentPayrollRun.bankStatus === 'Pending MD Approval' && (
                        <div className="text-[11px] font-medium text-status-amber">
                          Submitted to MD for approval in Approval Center ({currentPayrollRun.bankId}).
                        </div>
                      )}
                    </div>

                    <div className="overflow-x-auto max-h-[460px]">
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 z-10">
                          <tr>
                            <th className="table-header">Employee</th>
                            <th className="table-header text-right">Gross</th>
                            <th className="table-header text-right">Deductions (Click)</th>
                            <th className="table-header text-right">Net (৳)</th>
                            {!currentPayrollRun.bankPaid && <th className="table-header text-right">Remove</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {bankPayrollItems.map((item) => (
                            <tr
                              key={item.empId}
                              onClick={() => setSelectedEmpId(item.empId)}
                              className="hover:bg-canvas-light/60 cursor-pointer"
                            >
                              <td className="table-cell">
                                <div className="font-semibold text-ink">{item.name}</div>
                                <div className="text-[10px] text-ink-muted">
                                  {item.empId} · <span className="capitalize font-medium">{item.payType}</span> · {item.basis || item.bankAccount}
                                </div>
                              </td>
                              <td className="table-cell text-right">
                                ৳{item.gross.toLocaleString('en-IN')}
                                {item.bonusAmount > 0 && (
                                  <div className="text-[10px] font-semibold text-status-green">
                                    +৳{item.bonusAmount.toLocaleString('en-IN')} Bonus
                                  </div>
                                )}
                              </td>
                              <td
                                className="table-cell text-right"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeductionDetailItem(item);
                                }}
                              >
                                <button
                                  type="button"
                                  className="text-status-red font-semibold underline decoration-dotted hover:text-red-700"
                                  title="Click to see Tax, Leave, Attendance & Low-Hour deductions"
                                >
                                  -৳{(item.deductions?.totalDeduction ?? item.tax).toLocaleString('en-IN')}
                                </button>
                              </td>
                              <td className="table-cell text-right font-bold text-ink">৳{item.net.toLocaleString('en-IN')}</td>
                              {!currentPayrollRun.bankPaid && (
                                <td className="table-cell text-right" onClick={(e) => e.stopPropagation()}>
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => switchPayrollItemMethod(activeMonthMeta.key, item.empId, 'Cash')}
                                      className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold hover:bg-amber-100"
                                      title="Move to Cash Payroll"
                                    >
                                      → Cash
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        requestConfirm({
                                          title: 'Remove from Payroll Run?',
                                          message: `Are you sure you want to remove ${item.name} from ${activeMonthMeta.label} payroll? Their salary will be marked as Due in their profile.`,
                                          confirmLabel: 'Yes, Remove',
                                          onConfirm: () => removeEmployeeFromPayroll(activeMonthMeta.key, item.empId),
                                        })
                                      }
                                      className="p-1 rounded-lg text-status-red hover:bg-status-red-bg"
                                      title="Remove from this run (marks Due in employee profile)"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* LIST 2: CASH PAYROLL (STRICTLY FROM ACCOUNTING CASH) */}
                  <div className="card p-0 overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-border bg-amber-50/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Wallet className="w-4 h-4 text-status-amber" />
                          <div>
                            <h3 className="text-sm font-bold text-ink">Cash Payroll List ({cashPayrollItems.length})</h3>
                            <p className="text-[11px] text-ink-muted">Strictly paid from Accounting Cash in Hand (cannot use Bank)</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => exportPayrollCsv(currentPayrollRun, 'Cash')}
                            className="btn-secondary py-1 px-2 text-[11px] inline-flex items-center gap-1"
                            title="Export Cash Payroll CSV"
                          >
                            <Download className="w-3 h-3" /> CSV
                          </button>
                          <span className={
                            (currentPayrollRun.cashStatus || (currentPayrollRun.cashPaid ? 'Paid' : 'Unpaid')) === 'Paid'
                              ? 'pill-green'
                              : currentPayrollRun.cashStatus === 'Rejected'
                              ? 'pill-red'
                              : 'pill-amber'
                          }>
                            {currentPayrollRun.cashPaid
                              ? 'Paid from Cash'
                              : currentPayrollRun.cashStatus || 'Unpaid'}
                          </span>
                        </div>
                      </div>

                      {!currentPayrollRun.cashPaid && currentPayrollRun.cashStatus !== 'Pending MD Approval' && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="px-3 py-1.5 rounded-xl bg-white border border-border text-xs">
                            <span className="text-ink-muted">Accounting Cash in Hand: </span>
                            <strong className={cashInHand < cashPayrollTotal ? 'text-status-red' : 'text-status-green'}>
                              ৳{cashInHand.toLocaleString('en-IN')}
                            </strong>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingPayrollConfirm({
                                monthKey: activeMonthMeta.key,
                                monthLabel: activeMonthMeta.label,
                                payType: 'Cash',
                                bankId: null,
                                count: cashPayrollItems.length,
                                gross: cashPayrollItems.reduce((s, i) => s + i.gross, 0),
                                tax: cashPayrollItems.reduce((s, i) => s + i.tax, 0),
                                net: cashPayrollTotal,
                              })
                            }
                            className="btn-primary text-xs inline-flex items-center gap-1"
                          >
                            <Wallet className="w-3.5 h-3.5" /> Pay Cash (৳{cashPayrollTotal.toLocaleString('en-IN')})
                          </button>
                        </div>
                      )}
                      {currentPayrollRun.cashStatus === 'Pending MD Approval' && (
                        <div className="text-[11px] font-medium text-status-amber">
                          Submitted to MD for approval in Approval Center (Cash in Hand).
                        </div>
                      )}
                    </div>

                    <div className="overflow-x-auto max-h-[460px]">
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 z-10">
                          <tr>
                            <th className="table-header">Employee</th>
                            <th className="table-header text-right">Gross</th>
                            <th className="table-header text-right">Deductions (Click)</th>
                            <th className="table-header text-right">Net (৳)</th>
                            <th className="table-header text-right">{currentPayrollRun.cashPaid ? 'App Receipt' : 'Remove'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cashPayrollItems.map((item) => (
                            <tr
                              key={item.empId}
                              onClick={() => setSelectedEmpId(item.empId)}
                              className="hover:bg-canvas-light/60 cursor-pointer"
                            >
                              <td className="table-cell">
                                <div className="font-semibold text-ink">{item.name}</div>
                                <div className="text-[10px] text-ink-muted">
                                  {item.empId} · <span className="capitalize font-medium">{item.payType}</span> · {item.basis || item.designation}
                                </div>
                              </td>
                              <td className="table-cell text-right">
                                ৳{item.gross.toLocaleString('en-IN')}
                                {item.bonusAmount > 0 && (
                                  <div className="text-[10px] font-semibold text-status-green">
                                    +৳{item.bonusAmount.toLocaleString('en-IN')} Bonus
                                  </div>
                                )}
                              </td>
                              <td
                                className="table-cell text-right"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeductionDetailItem(item);
                                }}
                              >
                                <button
                                  type="button"
                                  className="text-status-red font-semibold underline decoration-dotted hover:text-red-700"
                                  title="Click to see Tax, Leave, Attendance & Low-Hour deductions"
                                >
                                  -৳{(item.deductions?.totalDeduction ?? item.tax).toLocaleString('en-IN')}
                                </button>
                              </td>
                              <td className="table-cell text-right font-bold text-ink">৳{item.net.toLocaleString('en-IN')}</td>
                              <td className="table-cell text-right" onClick={(e) => e.stopPropagation()}>
                                {currentPayrollRun.cashPaid ? (
                                  <span className={item.cashAccepted ? 'pill-green text-[10px]' : 'pill-amber text-[10px]'}>
                                    {item.cashAccepted ? 'Accepted' : 'Awaiting'}
                                  </span>
                                ) : (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => switchPayrollItemMethod(activeMonthMeta.key, item.empId, 'Bank')}
                                      className="px-2 py-0.5 rounded-md bg-blue-50 text-accent border border-blue-200 text-[10px] font-semibold hover:bg-blue-100"
                                      title="Move to Bank Payroll"
                                    >
                                      → Bank
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        requestConfirm({
                                          title: 'Remove from Payroll Run?',
                                          message: `Are you sure you want to remove ${item.name} from ${activeMonthMeta.label} payroll? Their salary will be marked as Due in their profile.`,
                                          confirmLabel: 'Yes, Remove',
                                          onConfirm: () => removeEmployeeFromPayroll(activeMonthMeta.key, item.empId),
                                        })
                                      }
                                      className="p-1 rounded-lg text-status-red hover:bg-status-red-bg"
                                      title="Remove from this run (marks Due in employee profile)"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ═════ MODAL: DEDUCTION BREAKDOWN (LEAVE / ATTENDANCE / HOURS / TAX) ═════ */}
      {deductionDetailItem && (() => {
        const d = deductionDetailItem.deductions || {
          tax: deductionDetailItem.tax,
          leaveDeduction: 0,
          absenceDeduction: 0,
          lowHoursDeduction: 0,
          totalDeduction: deductionDetailItem.tax,
          leaveDays: 0,
          absentDays: 0,
          lateDays: 0,
          shortfallHours: 0,
          expectedHours: (deductionDetailItem.daysWorked || 0) * 8,
        };
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
            <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-ink">Salary Deduction Breakdown</h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {deductionDetailItem.name} ({deductionDetailItem.empId}) · {activeMonthMeta.label}
                  </p>
                </div>
                <button onClick={() => setDeductionDetailItem(null)} className="p-1.5 rounded-xl hover:bg-canvas-light">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-canvas-light border border-border space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Gross Earnings ({deductionDetailItem.payType})</span>
                  <span className="font-bold text-ink">৳{deductionDetailItem.gross.toLocaleString('en-IN')}</span>
                </div>
                <div className="border-t border-border pt-2 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Income Tax ({deductionDetailItem.taxRate}%)</span>
                    <span className="font-semibold text-status-red">-৳{d.tax.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Leave Deduction ({d.leaveDays} approved leave day{d.leaveDays !== 1 ? 's' : ''})</span>
                    <span className="font-semibold text-status-red">-৳{d.leaveDeduction.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Absence / Attendance ({d.absentDays} absent day{d.absentDays !== 1 ? 's' : ''})</span>
                    <span className="font-semibold text-status-red">-৳{d.absenceDeduction.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">
                      Low Hours / Late ({d.shortfallHours}h short · {d.lateDays} late day{d.lateDays !== 1 ? 's' : ''})
                    </span>
                    <span className="font-semibold text-status-red">-৳{d.lowHoursDeduction.toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <div className="border-t border-border pt-2 flex justify-between font-bold">
                  <span className="text-ink">Total Deductions</span>
                  <span className="text-status-red">-৳{d.totalDeduction.toLocaleString('en-IN')}</span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between text-sm font-bold">
                  <span className="text-ink">Net Payable</span>
                  <span className="text-status-green">৳{deductionDetailItem.net.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="flex justify-end">
                <button type="button" onClick={() => setDeductionDetailItem(null)} className="btn-secondary text-xs">
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ═════ MODAL: CONFIRM PAYROLL SUBMISSION TO MD ═════ */}
      {pendingPayrollConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-ink">Confirm Payroll Submission</h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Are you good with all payroll details? This will send the batch to the MD for final approval.
                </p>
              </div>
              <button onClick={() => setPendingPayrollConfirm(null)} className="p-1.5 rounded-xl hover:bg-canvas-light">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-canvas-light border border-border space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Payroll Month</span>
                <span className="font-bold text-ink">{pendingPayrollConfirm.monthLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Payment List</span>
                <span className="font-semibold text-ink">
                  {pendingPayrollConfirm.payType} ({pendingPayrollConfirm.count} employees)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Source</span>
                <span className="font-semibold text-ink">
                  {pendingPayrollConfirm.payType === 'Bank' ? pendingPayrollConfirm.bankId : 'Accounting Cash in Hand'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Total Gross</span>
                <span className="font-medium text-ink">৳{pendingPayrollConfirm.gross.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Total Tax Deducted</span>
                <span className="font-medium text-status-red">-৳{pendingPayrollConfirm.tax.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-border">
                <span className="font-bold text-ink">Total Net Payout</span>
                <span className="text-base font-bold text-status-green">৳{pendingPayrollConfirm.net.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPendingPayrollConfirm(null)} className="btn-secondary text-xs">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  submitPayrollForApproval(
                    pendingPayrollConfirm.monthKey,
                    pendingPayrollConfirm.payType,
                    pendingPayrollConfirm.bankId
                  );
                  setPendingPayrollConfirm(null);
                }}
                className="btn-primary text-xs inline-flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Confirm &amp; Send to MD
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═════ MODAL: ADD EMPLOYEE ═════ */}
      {showAddEmp && (() => {
        const numSal = Number(empSalary || 0);
        const estGross = empPayType === 'daily' ? numSal * 24 : empPayType === 'hourly' ? numSal * 192 : numSal;
        const estTax = Math.round((estGross * Number(empTaxRate || 0)) / 100);
        const estNet = Math.max(0, estGross - estTax);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-3xl border border-border w-full max-w-xl p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-ink">Add New Employee</h3>
                  <p className="text-xs text-ink-muted">Tax is auto-assigned from salary slab (editable) and synced with Payroll.</p>
                </div>
                <button onClick={() => setShowAddEmp(false)} className="p-1.5 rounded-xl hover:bg-canvas-light">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddEmployee} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Full Name *</label>
                    <input type="text" value={empName} onChange={(e) => setEmpName(e.target.value)} className="input-field text-xs" required />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Department</label>
                    <select value={empDept} onChange={(e) => setEmpDept(e.target.value)} className="input-field text-xs">
                      {['Operations', 'Projects', 'Finance', 'Procurement', 'Warehouse', 'Sales & Support', 'HR', 'Technical'].map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Designation</label>
                    <input type="text" value={empDesig} onChange={(e) => setEmpDesig(e.target.value)} className="input-field text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">System Role</label>
                    <select value={empRole} onChange={(e) => setEmpRole(e.target.value)} className="input-field text-xs">
                      <option value="EMP">General Employee (EMP)</option>
                      <option value="PM">Project Manager (PM)</option>
                      <option value="FIN">Finance / Accountant (FIN)</option>
                      <option value="PROC">Procurement Officer (PROC)</option>
                      <option value="WH">Warehouse Manager (WH)</option>
                      <option value="SALES">Sales / HR (SALES)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Phone</label>
                    <input type="text" value={empPhone} onChange={(e) => setEmpPhone(e.target.value)} className="input-field text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Joining Date</label>
                    <input type="date" value={empJoinDate} onChange={(e) => setEmpJoinDate(e.target.value)} className="input-field text-xs" />
                  </div>
                </div>

                {/* Salary, Auto Tax & Payment Method */}
                <div className="p-3.5 rounded-2xl bg-canvas-light border border-border space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-ink-secondary mb-1">Pay Structure</label>
                      <select
                        value={empPayType}
                        onChange={(e) => handleSalaryOrTypeChange(empSalary, e.target.value)}
                        className="input-field text-xs"
                      >
                        <option value="monthly">Monthly</option>
                        <option value="daily">Daily Rate</option>
                        <option value="hourly">Hourly Rate</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-ink-secondary mb-1">Base Salary (৳) *</label>
                      <input
                        type="number"
                        min={0}
                        value={empSalary}
                        onChange={(e) => handleSalaryOrTypeChange(e.target.value, empPayType)}
                        className="input-field text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-ink-secondary mb-1">Tax % (Auto / Editable)</label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step="0.5"
                        value={empTaxRate}
                        onChange={(e) => {
                          setTaxManuallyEdited(true);
                          setEmpTaxRate(e.target.value);
                        }}
                        className="input-field text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-ink-secondary mb-1">Payment Method *</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['Bank', 'Cash'].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setEmpPayMethod(m)}
                            className={`py-2 rounded-xl text-xs font-semibold border ${
                              empPayMethod === m
                                ? 'bg-ink text-white border-ink'
                                : 'bg-white text-ink-secondary border-border'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                    {empPayMethod === 'Bank' && (
                      <div>
                        <label className="block text-xs text-ink-secondary mb-1">Employee Bank Account No.</label>
                        <input
                          type="text"
                          value={empBankAcc}
                          onChange={(e) => setEmpBankAcc(e.target.value)}
                          placeholder="e.g., DBBL-002099"
                          className="input-field text-xs"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-border text-xs">
                    <span className="text-ink-muted">Est. Monthly Gross: <strong>৳{estGross.toLocaleString('en-IN')}</strong></span>
                    <span className="text-status-red">Tax ({empTaxRate || 0}%): <strong>-৳{estTax.toLocaleString('en-IN')}</strong></span>
                    <span className="text-status-green">Net Monthly Pay: <strong>৳{estNet.toLocaleString('en-IN')}</strong></span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowAddEmp(false)} className="btn-secondary text-xs">Cancel</button>
                  <button type="submit" className="btn-primary text-xs">Save Employee</button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ═════ MODAL: EDIT EMPLOYEE DETAILS ═════ */}
      {editingEmpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-xl p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">Edit Employee Details — {editingEmpModal.id}</h3>
                <p className="text-xs text-ink-muted">Update personal info, role, salary, tax, or payment method (Bank / Cash).</p>
              </div>
              <button onClick={() => setEditingEmpModal(null)} className="p-1 rounded-xl hover:bg-canvas-light">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateEmployee(editingEmpModal.id, editEmpForm);
                setEditingEmpModal(null);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={editEmpForm.name}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, name: e.target.value })}
                    className="input-field text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">System Role</label>
                  <select
                    value={editEmpForm.role}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, role: e.target.value })}
                    className="input-field text-xs"
                  >
                    <option value="EMP">General Employee</option>
                    <option value="PM">Project Manager</option>
                    <option value="PROC">Procurement Officer</option>
                    <option value="WH">Warehouse Manager</option>
                    <option value="FIN">Finance Manager</option>
                    <option value="CASH">Cashier</option>
                    <option value="SALES">Sales / Support Lead</option>
                    <option value="MD">Managing Director</option>
                    <option value="ADMIN">System Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Department</label>
                  <input
                    type="text"
                    value={editEmpForm.department}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, department: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Designation</label>
                  <input
                    type="text"
                    value={editEmpForm.designation}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, designation: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Phone</label>
                  <input
                    type="text"
                    value={editEmpForm.phone}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, phone: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Email</label>
                  <input
                    type="email"
                    value={editEmpForm.email}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, email: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Join Date</label>
                  <input
                    type="date"
                    value={editEmpForm.joinDate}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, joinDate: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Pay Type</label>
                  <select
                    value={editEmpForm.payType}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, payType: e.target.value })}
                    className="input-field text-xs"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="daily">Daily Rate</option>
                    <option value="hourly">Hourly Rate</option>
                  </select>
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Base Salary / Rate (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={editEmpForm.baseSalary}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, baseSalary: e.target.value })}
                    className="input-field text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Tax %</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step="0.5"
                    value={editEmpForm.taxRate}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, taxRate: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-canvas-light border border-border grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary mb-1">Payment Method *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Bank', 'Cash'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setEditEmpForm({ ...editEmpForm, paymentMethod: m })}
                        className={`py-2 rounded-xl text-xs font-semibold border ${
                          editEmpForm.paymentMethod === m
                            ? 'bg-ink text-white border-ink'
                            : 'bg-white text-ink-secondary border-border'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                {editEmpForm.paymentMethod === 'Bank' && (
                  <div>
                    <label className="block text-ink-secondary mb-1">Employee Bank Account No.</label>
                    <input
                      type="text"
                      value={editEmpForm.bankAccount}
                      onChange={(e) => setEditEmpForm({ ...editEmpForm, bankAccount: e.target.value })}
                      placeholder="e.g., DBBL-002099"
                      className="input-field text-xs"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setEditingEmpModal(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════ MODAL: SALARY INCREMENT (LOGGED TO PROFILE) ═════ */}
      {incrementEmpModal && (() => {
        const oldSal = Number(incrementEmpModal.baseSalary || 0);
        const valNum = Number(incForm.value || 0);
        const incAmt = incForm.mode === 'percent' ? Math.round((oldSal * valNum) / 100) : Math.round(valNum);
        const newSal = oldSal + Math.max(0, incAmt);
        const incPct = oldSal > 0 ? ((Math.max(0, incAmt) / oldSal) * 100).toFixed(1) : '0.0';
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-ink">Salary Increment — {incrementEmpModal.name}</h3>
                  <p className="text-xs text-ink-muted">Logged permanently in {incrementEmpModal.id}&apos;s employee profile.</p>
                </div>
                <button onClick={() => setIncrementEmpModal(null)} className="p-1 rounded-xl hover:bg-canvas-light">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applySalaryIncrement(incrementEmpModal.id, incForm);
                  setIncrementEmpModal(null);
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'amount', label: 'Fixed Amount (+৳)' },
                    { key: 'percent', label: 'Percentage (+%)' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setIncForm({ ...incForm, mode: opt.key })}
                      className={`py-2 rounded-xl font-semibold border ${
                        incForm.mode === opt.key ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-ink-secondary mb-1">
                      {incForm.mode === 'percent' ? 'Increment % *' : 'Increment Amount (৳) *'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={incForm.mode === 'percent' ? '0.5' : '1'}
                      value={incForm.value}
                      onChange={(e) => setIncForm({ ...incForm, value: e.target.value })}
                      className="input-field text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-ink-secondary mb-1">Effective Date</label>
                    <input
                      type="date"
                      value={incForm.effectiveDate}
                      onChange={(e) => setIncForm({ ...incForm, effectiveDate: e.target.value })}
                      className="input-field text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-ink-secondary mb-1">New Designation (Optional)</label>
                  <input
                    type="text"
                    value={incForm.newDesignation}
                    onChange={(e) => setIncForm({ ...incForm, newDesignation: e.target.value })}
                    placeholder={incrementEmpModal.designation}
                    className="input-field text-xs"
                  />
                </div>

                <div>
                  <label className="block text-ink-secondary mb-1">Reason / Appraisal Note</label>
                  <input
                    type="text"
                    value={incForm.reason}
                    onChange={(e) => setIncForm({ ...incForm, reason: e.target.value })}
                    placeholder="e.g., Annual Performance Review 2026"
                    className="input-field text-xs"
                  />
                </div>

                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                  <div className="flex justify-between text-ink-secondary">
                    <span>Current Base ({incrementEmpModal.payType})</span>
                    <span>৳{oldSal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-status-green font-semibold">
                    <span>Increment</span>
                    <span>+৳{Math.max(0, incAmt).toLocaleString('en-IN')} (+{incPct}%)</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-ink pt-1 border-t border-emerald-200">
                    <span>New Base Salary</span>
                    <span>৳{newSal.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setIncrementEmpModal(null)} className="btn-secondary text-xs">Cancel</button>
                  <button type="submit" className="btn-primary text-xs">Apply &amp; Log Increment</button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ═════ MODAL: PAY EMPLOYEE SALARY (CASH / BANK) ═════ */}
      {payEmpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">Pay Salary — {payEmpModal.name}</h3>
                <p className="text-xs text-ink-muted">Disburse directly via Cash in Hand or Corporate Bank Account.</p>
              </div>
              <button onClick={() => setPayEmpModal(null)} className="p-1 rounded-xl hover:bg-canvas-light">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                payIndividualEmployee(payEmpModal.id, payEmpForm);
                setPayEmpModal(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-ink-secondary mb-1">Payout Method</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Cash', 'Bank'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayEmpForm({ ...payEmpForm, method: m })}
                      className={`py-2 rounded-xl font-semibold border ${
                        payEmpForm.method === m ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                      }`}
                    >
                      {m === 'Cash' ? 'Cash in Hand' : 'Bank Transfer'}
                    </button>
                  ))}
                </div>
              </div>

              {payEmpForm.method === 'Cash' ? (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex justify-between">
                  <span className="text-ink-secondary">Available Accounting Cash</span>
                  <strong className="text-ink">৳{cashInHand.toLocaleString('en-IN')}</strong>
                </div>
              ) : (
                <div>
                  <label className="block text-ink-secondary mb-1">Source Bank Account</label>
                  <select
                    value={payEmpForm.bankId}
                    onChange={(e) => setPayEmpForm({ ...payEmpForm, bankId: e.target.value })}
                    className="input-field text-xs"
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} — {b.name.split('—')[0]} (৳{b.balance.toLocaleString('en-IN')})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary mb-1">Salary Month</label>
                  <select
                    value={payEmpForm.monthKey}
                    onChange={(e) => setPayEmpForm({ ...payEmpForm, monthKey: e.target.value })}
                    className="input-field text-xs"
                  >
                    {PAYROLL_MONTHS.map((m) => (
                      <option key={m.key} value={m.key}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Net Amount (৳) *</label>
                  <input
                    type="number"
                    min={1}
                    value={payEmpForm.amount}
                    onChange={(e) => setPayEmpForm({ ...payEmpForm, amount: e.target.value })}
                    className="input-field text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-ink-secondary mb-1">Payment Note</label>
                <input
                  type="text"
                  value={payEmpForm.note}
                  onChange={(e) => setPayEmpForm({ ...payEmpForm, note: e.target.value })}
                  placeholder="e.g., Paid in cash at head office"
                  className="input-field text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setPayEmpModal(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">
                  Confirm {payEmpForm.method} Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════ MODAL: CREATE BONUS ═════ */}
      {showBonusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">Create Employee Bonus</h3>
                <p className="text-xs text-ink-muted">Automatically added to salary when generating payroll for the selected month.</p>
              </div>
              <button onClick={() => setShowBonusModal(false)} className="p-1 rounded-xl hover:bg-canvas-light">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createBonus(bonusForm);
                setShowBonusModal(false);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-ink-secondary mb-1">Bonus Title *</label>
                <input
                  type="text"
                  value={bonusForm.title}
                  onChange={(e) => setBonusForm({ ...bonusForm, title: e.target.value })}
                  placeholder="e.g., Eid Bonus, Q4 Performance Bonus"
                  className="input-field text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary mb-1">Target Month *</label>
                  <select
                    value={bonusForm.monthKey}
                    onChange={(e) => setBonusForm({ ...bonusForm, monthKey: e.target.value })}
                    className="input-field text-xs"
                  >
                    {PAYROLL_MONTHS.map((m) => (
                      <option key={m.key} value={m.key}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Applies To</label>
                  <select
                    value={bonusForm.scope}
                    onChange={(e) => setBonusForm({ ...bonusForm, scope: e.target.value })}
                    className="input-field text-xs"
                  >
                    <option value="all">All Employees</option>
                    <option value="department">Specific Department</option>
                    <option value="employee">Specific Employee</option>
                  </select>
                </div>
              </div>

              {bonusForm.scope === 'department' && (
                <div>
                  <label className="block text-ink-secondary mb-1">Department</label>
                  <select
                    value={bonusForm.department}
                    onChange={(e) => setBonusForm({ ...bonusForm, department: e.target.value })}
                    className="input-field text-xs"
                  >
                    {departments.filter((d) => d !== 'All').map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              )}

              {bonusForm.scope === 'employee' && (
                <div>
                  <label className="block text-ink-secondary mb-1">Employee</label>
                  <select
                    value={bonusForm.empId}
                    onChange={(e) => setBonusForm({ ...bonusForm, empId: e.target.value })}
                    className="input-field text-xs"
                  >
                    {employees.map((e) => (
                      <option key={e.id} value={e.id}>{e.id} — {e.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'percent', label: 'Percentage (%)' },
                  { key: 'amount', label: 'Fixed Amount (৳)' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setBonusForm({ ...bonusForm, mode: opt.key })}
                    className={`py-2 rounded-xl font-semibold border ${
                      bonusForm.mode === opt.key ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-ink-secondary mb-1">
                  {bonusForm.mode === 'percent' ? 'Bonus Percentage (%) *' : 'Bonus Amount (৳) *'}
                </label>
                <input
                  type="number"
                  min={1}
                  step={bonusForm.mode === 'percent' ? '0.5' : '1'}
                  value={bonusForm.value}
                  onChange={(e) => setBonusForm({ ...bonusForm, value: e.target.value })}
                  className="input-field text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-ink-secondary mb-1">Note</label>
                <input
                  type="text"
                  value={bonusForm.note}
                  onChange={(e) => setBonusForm({ ...bonusForm, note: e.target.value })}
                  placeholder="Optional bonus note"
                  className="input-field text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setShowBonusModal(false)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Save Bonus</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
