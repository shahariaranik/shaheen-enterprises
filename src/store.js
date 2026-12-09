import { create } from 'zustand';
import {
  DEMO_USERS, ROLES, SUPPLIERS, PRODUCTS, WAREHOUSES, PROJECTS,
  BANK_ACCOUNTS, CRM_CLIENTS, RFQS, PURCHASE_ORDERS, JOURNAL_ENTRIES,
  CASH_VOUCHERS, STOCK_MOVEMENTS, SUPPORT_TICKETS, LC_RECORDS,
  BANK_TRANSACTIONS, MANAGEMENT_FUNDS, PAYROLL_SUMMARY, CASH_IN_HAND,
  generateEmployees, generateAttendance, getAutoTaxRate, computeMonthlyAttendanceMetrics,
} from './data/seedData';

const initialEmployees = generateEmployees();

function buildPayrollRunItems(employees, monthKey = '2026-11', attendance = [], leaveRequests = [], bonuses = []) {
  return employees.map((emp) => {
    const { daysWorked, absentDays, lateDays, workingDays, totalHours } = computeMonthlyAttendanceMetrics(
      emp,
      monthKey,
      attendance
    );
    const rate = emp.baseSalary || 0;
    const baseGross =
      emp.payType === 'daily'
        ? Math.round(daysWorked * rate)
        : emp.payType === 'hourly'
        ? Math.round(totalHours * rate)
        : rate;

    const matchingBonuses = (bonuses || []).filter((b) => {
      if (b.monthKey !== monthKey) return false;
      if (b.scope === 'all') return true;
      if (b.scope === 'department') return b.department === emp.department;
      return b.empId === emp.id;
    });
    const bonusDetails = matchingBonuses.map((b) => {
      const amt =
        b.mode === 'percent'
          ? Math.round((baseGross * Number(b.value || 0)) / 100)
          : Math.round(Number(b.value || 0));
      return { id: b.id, title: b.title, mode: b.mode, value: Number(b.value || 0), amount: amt };
    });
    const bonusAmount = bonusDetails.reduce((sum, bd) => sum + bd.amount, 0);
    const gross = baseGross + bonusAmount;
    const basis =
      emp.payType === 'daily'
        ? `${daysWorked}d (${totalHours}h) × ৳${rate.toLocaleString('en-IN')}/d`
        : emp.payType === 'hourly'
        ? `${totalHours}h (${daysWorked}d) × ৳${rate.toLocaleString('en-IN')}/hr`
        : `Monthly (${totalHours}h / ${daysWorked}d)`;

    // Approved leave days in this month
    const leaveDays = (leaveRequests || [])
      .filter((lr) => lr.empId === emp.id && lr.status === 'Approved' && (lr.startDate || '').startsWith(monthKey))
      .reduce((sum, lr) => sum + Number(lr.days || 0), 0);

    const dailyEq =
      emp.payType === 'monthly'
        ? Math.round(rate / Math.max(1, workingDays || 26))
        : emp.payType === 'daily'
        ? rate
        : rate * 8;
    const hourlyEq = Math.round(dailyEq / 8);

    // Leave & Attendance deductions (for monthly staff, deduct absent & leave days; for daily/hourly, only leave/shortfall)
    const leaveDeduction = leaveDays * dailyEq;
    const unexcusedAbsent = Math.max(0, absentDays - leaveDays);
    const absenceDeduction = emp.payType === 'monthly' ? unexcusedAbsent * dailyEq : 0;

    // Low hours shortfall vs expected 8h per worked day
    const expectedHours = daysWorked * 8;
    const shortfallHours = Math.max(0, Math.round((expectedHours - totalHours) * 10) / 10);
    const lowHoursDeduction = emp.payType === 'hourly' ? 0 : Math.round(shortfallHours * hourlyEq);

    const taxRate = emp.taxRate !== undefined ? Number(emp.taxRate) : getAutoTaxRate(gross);
    const tax = Math.round((gross * taxRate) / 100);
    const totalDeduction = tax + leaveDeduction + absenceDeduction + lowHoursDeduction;
    const net = Math.max(0, gross - totalDeduction);

    return {
      empId: emp.id,
      name: emp.name,
      designation: emp.designation,
      department: emp.department,
      payType: emp.payType,
      daysWorked,
      totalHours,
      basis,
      paymentMethod: emp.paymentMethod || (emp.payType === 'monthly' ? 'Bank' : 'Cash'),
      bankAccount: emp.bankAccount || 'N/A',
      baseGross,
      bonusAmount,
      bonusDetails,
      gross,
      taxRate,
      tax,
      deductions: {
        tax,
        leaveDeduction,
        absenceDeduction,
        lowHoursDeduction,
        totalDeduction,
        leaveDays,
        absentDays: unexcusedAbsent,
        lateDays,
        shortfallHours,
        expectedHours,
      },
      net,
      removed: false,
      cashAccepted: false,
    };
  });
}

function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }

const INITIAL_LEAVE_REQUESTS = [
  { id: 'LR-001', empId: 'EMP-007', leaveType: 'annual', days: 2, startDate: '2026-11-28', endDate: '2026-11-29', reason: 'Family function in Cumilla', status: 'Pending', date: '2026-11-25T09:00:00.000Z' },
  { id: 'LR-002', empId: 'EMP-015', leaveType: 'sick', days: 1, startDate: '2026-11-23', endDate: '2026-11-23', reason: 'Viral fever', status: 'Approved', date: '2026-11-23T08:30:00.000Z' },
  { id: 'LR-003', empId: 'EMP-020', leaveType: 'casual', days: 1, startDate: '2026-11-27', endDate: '2026-11-27', reason: 'Personal bank work', status: 'Pending', date: '2026-11-24T11:15:00.000Z' },
];

const INITIAL_AUDIT_LOG = [
  { id: 'AUD-001', time: '2026-11-26T09:05:00.000Z', user: 'Kamal Hossain (CASH)', action: 'Recorded Cash Out voucher VCH-001 (৳15,000)' },
  { id: 'AUD-002', time: '2026-11-25T16:40:00.000Z', user: 'Nasreen Akhter (FIN)', action: 'Transferred ৳500,000 from DBBL to BRAC Bank LC Account' },
  { id: 'AUD-003', time: '2026-11-25T14:20:00.000Z', user: 'Farzana Haque (SALES)', action: 'Logged Critical IVR Ticket TKT-001 for ACI Pharma' },
];

const INITIAL_SUPPLIER_SEGMENTS = [
  {
    id: 'SEG-001',
    name: 'Central AC & VRF Systems',
    description: 'Outdoor VRF units, AHUs, chillers, and ceiling cassettes',
    productIds: ['ITM-001', 'ITM-002', 'ITM-003', 'ITM-004', 'ITM-005'],
    supplierIds: ['SUP-001', 'SUP-002', 'SUP-006'],
  },
  {
    id: 'SEG-002',
    name: 'Industrial Machinery & Boilers',
    description: 'Compressors, boilers, centrifugal blowers, and cooling towers',
    productIds: ['ITM-008', 'ITM-009', 'ITM-010', 'ITM-011', 'ITM-012'],
    supplierIds: ['SUP-004', 'SUP-005', 'SUP-008'],
  },
  {
    id: 'SEG-003',
    name: 'Copper, Ducting & Spare Parts',
    description: 'Copper piping, GI duct sheets, insulation, valves, and control panels',
    productIds: ['ITM-015', 'ITM-016', 'ITM-017', 'ITM-018', 'ITM-020'],
    supplierIds: ['SUP-003', 'SUP-007', 'SUP-009', 'SUP-010'],
  },
];

function getInitialState() {
  const employees = deepClone(initialEmployees);
  return {
    // Auth
    isLoggedIn: false,
    otpSent: false,
    otpValue: '',
    loginInput: 'rafiqul@shaheen.com.bd',
    selectedLoginUserId: 'EMP-001',
    currentUser: null,

    // Nav
    activePage: 'dashboard',
    selectedProjectId: null,
    sidebarCollapsed: false,
    showEmployeeApp: false,
    employeeAppTab: 'home',

    // Modal / drawer
    modal: null,
    confirmDialog: null,
    toast: null,
    drawer: null,

    // Data
    employees,
    suppliers: deepClone(SUPPLIERS),
    products: deepClone(PRODUCTS),
    warehouses: deepClone(WAREHOUSES),
    projects: deepClone(PROJECTS),
    bankAccounts: deepClone(BANK_ACCOUNTS),
    crmClients: deepClone(CRM_CLIENTS),
    rfqs: deepClone(RFQS),
    purchaseOrders: deepClone(PURCHASE_ORDERS),
    journalEntries: deepClone(JOURNAL_ENTRIES),
    cashVouchers: deepClone(CASH_VOUCHERS),
    stockMovements: deepClone(STOCK_MOVEMENTS),
    supportTickets: deepClone(SUPPORT_TICKETS),
    lcRecords: deepClone(LC_RECORDS),
    bankTransactions: deepClone(BANK_TRANSACTIONS),
    bankTransferRequests: [],
    managementFunds: deepClone(MANAGEMENT_FUNDS),
    bonuses: [],
    payrollSummary: deepClone(PAYROLL_SUMMARY),
    payrollRuns: [
      {
        id: 'PR-2026-10',
        monthKey: '2026-10',
        monthLabel: 'October 2026',
        generatedAt: '2026-10-31T10:00:00.000Z',
        bankPaid: true,
        cashPaid: true,
        bankStatus: 'Paid',
        cashStatus: 'Paid',
        bankId: 'BNK-003',
        bankPaidAt: '2026-11-01T10:00:00.000Z',
        cashPaidAt: '2026-11-01T11:00:00.000Z',
        items: buildPayrollRunItems(employees, '2026-10', [], INITIAL_LEAVE_REQUESTS),
      },
    ],
    cashInHand: CASH_IN_HAND,
    attendance: generateAttendance(employees),
    leaveRequests: deepClone(INITIAL_LEAVE_REQUESTS),
    auditLog: deepClone(INITIAL_AUDIT_LOG),
    roles: deepClone(ROLES),
    demoUsers: deepClone(DEMO_USERS),
    rolePermissions: {
      ADMIN: ['admin', 'approvals', 'team', 'hrm', 'crm'],
      MD: ['dashboard', 'procurement', 'inventory', 'accounting', 'approvals', 'projects', 'team', 'crm', 'hrm', 'admin', 'employee-app'],
      FIN: ['dashboard', 'accounting', 'approvals', 'procurement', 'projects', 'employee-app'],
      CASH: ['dashboard', 'accounting', 'employee-app'],
      PROC: ['dashboard', 'procurement', 'inventory', 'employee-app'],
      WH: ['dashboard', 'inventory', 'procurement', 'projects', 'employee-app'],
      PM: ['dashboard', 'projects', 'team', 'inventory', 'approvals', 'employee-app'],
      EMP: ['employee-app', 'projects'],
      SALES: ['dashboard', 'crm', 'team', 'hrm', 'projects', 'employee-app'],
    },
    materialRequests: [
      {
        id: 'MR-001',
        projectId: 'PRJ-001',
        itemId: 'ITM-015',
        qty: 50,
        issuedQty: 50,
        requestedBy: 'EMP-006',
        purpose: 'Additional copper piping for Bogura Chiller Plant Zone B',
        status: 'Issued',
        date: '2026-11-20T10:00:00.000Z',
        approvedBy: 'EMP-001',
        issuedBy: 'EMP-005',
      },
      {
        id: 'MR-002',
        projectId: 'PRJ-002',
        itemId: 'ITM-029',
        qty: 8,
        issuedQty: 0,
        requestedBy: 'EMP-013',
        purpose: 'Spare HEPA filters for Cleanroom validation testing',
        status: 'Pending Approval',
        date: '2026-11-26T09:30:00.000Z',
        approvedBy: null,
        issuedBy: null,
      },
      {
        id: 'MR-003',
        projectId: 'PRJ-003',
        itemId: 'ITM-002',
        qty: 2,
        issuedQty: 0,
        requestedBy: 'EMP-006',
        purpose: 'VRF 10HP Outdoor Units for Uttara Tower 6th-10th floor',
        status: 'Approved',
        date: '2026-11-25T14:00:00.000Z',
        approvedBy: 'EMP-001',
        issuedBy: null,
      },
    ],
    standaloneTasks: [
      {
        id: 'TSK-101',
        projectId: null,
        title: 'Quarterly Safety & PPE Audit — Tejgaon HQ',
        description: 'Inspect technician harnesses, pressure gauges, and refrigerant recovery cylinders.',
        status: 'In Progress',
        priority: 'Medium',
        assignee: 'EMP-007',
        dueDate: '2026-12-02T00:00:00.000Z',
      },
      {
        id: 'TSK-102',
        projectId: null,
        title: 'Prepare Q4 HVAC Maintenance Proposal',
        description: 'Compile annual maintenance contract pricing for existing corporate clients.',
        status: 'Pending',
        priority: 'High',
        assignee: 'EMP-008',
        dueDate: '2026-12-08T00:00:00.000Z',
      },
    ],
    fieldVisits: [
      {
        id: 'FV-001',
        empId: 'EMP-007',
        projectId: 'PRJ-001',
        site: 'Grameen Danone Bogura Plant',
        date: '2026-11-25T10:30:00.000Z',
        summary: 'Completed pressure testing on 50RT Chiller loop and verified valve seals.',
        outcome: 'Passed 280 PSI leak check',
      },
      {
        id: 'FV-002',
        empId: 'EMP-006',
        projectId: 'PRJ-003',
        site: 'Uttara Commercial Tower Site',
        date: '2026-11-26T09:15:00.000Z',
        summary: 'Inspected roof mounting pads for 20HP VRF outdoor units with structural engineer.',
        outcome: 'Approved for crane lift',
      },
      {
        id: 'FV-003',
        empId: 'EMP-015',
        projectId: 'PRJ-001',
        site: 'Grameen Danone Bogura Plant',
        date: '2026-11-24T14:00:00.000Z',
        summary: 'Dismantled legacy cooling pump base and cleared drainage line.',
        outcome: 'Ready for new pump',
      },
    ],
    projectActivities: [
      { id: 'ACT-001', projectId: 'PRJ-001', actorId: 'EMP-007', time: '2026-11-25T10:30:00.000Z', type: 'visit', text: 'Completed chiller loop pressure test at Bogura Plant' },
      { id: 'ACT-002', projectId: 'PRJ-001', actorId: 'EMP-006', time: '2026-11-20T10:00:00.000Z', type: 'material', text: 'Received 50m Copper Piping 3/8" (MR-001) from WH-001' },
      { id: 'ACT-003', projectId: 'PRJ-002', actorId: 'EMP-013', time: '2026-11-26T09:30:00.000Z', type: 'material', text: 'Requested 8× Air Filter HEPA 24x24 (MR-002) for validation' },
      { id: 'ACT-004', projectId: 'PRJ-002', actorId: 'EMP-013', time: '2026-11-20T11:00:00.000Z', type: 'fund', text: 'Submitted fund request FR-004 (৳350,000) for BMS sensor modules' },
      { id: 'ACT-005', projectId: 'PRJ-003', actorId: 'EMP-006', time: '2026-11-26T09:15:00.000Z', type: 'visit', text: 'Site inspection for VRF roof mounting pads at Uttara Tower' },
    ],
    messageTemplates: [
      {
        id: 'TPL-001',
        name: 'Standard Quotation Request',
        body: 'Assalamu Alaikum,\n\nWe are interested in buying the listed product(s) for our ongoing engineering project. Please review what we need and submit your best unit price, lead time, and credit terms via your unique secure link below.',
      },
      {
        id: 'TPL-002',
        name: 'Urgent Project Fast-Track',
        body: 'Urgent Request — Shaheen Enterprises,\n\nWe require immediate stock availability and fastest delivery for the listed equipment. Kindly submit your ready-stock price and dispatch timeline using the link below today.',
      },
      {
        id: 'TPL-003',
        name: 'LC / Bulk Import Inquiry',
        body: 'Dear Partner,\n\nWe are inviting your quotation for a bulk/LC order. Please include your unit price, country of origin, warranty period, and LC/credit terms in the quotation form link below.',
      },
    ],
    supplierSegments: deepClone(INITIAL_SUPPLIER_SEGMENTS),
    supplierTypes: ['AC', 'PVC Pipe', 'Industrial Machinery', 'Compressors', 'Copper Piping', 'Ducting', 'Control Panels', 'Boilers', 'Spare Parts'],
    approvalWorkflows: [
      {
        id: 'WF-001',
        module: 'project_funds',
        name: 'Project Fund Requests',
        description: 'Site cash & expense drawdowns requested by Project Managers',
        autoApproveLimit: 25000,
        dualApprovalAbove: 500000,
        requireNote: true,
        active: true,
        steps: [
          { order: 1, role: 'FIN', label: 'Finance Review' },
          { order: 2, role: 'MD', label: 'Managing Director Sign-Off' },
        ],
      },
      {
        id: 'WF-002',
        module: 'procurement_buy',
        name: 'Procurement & Quote-to-Buy',
        description: 'Accepting supplier quotations and releasing bank payments',
        autoApproveLimit: 100000,
        dualApprovalAbove: 1000000,
        requireNote: true,
        active: true,
        steps: [
          { order: 1, role: 'PROC', label: 'Procurement Verification' },
          { order: 2, role: 'FIN', label: 'Bank Payment Clearance' },
        ],
      },
      {
        id: 'WF-003',
        module: 'leave_requests',
        name: 'Employee Leave Requests',
        description: 'Annual, sick, and casual leave approvals for 60 staff',
        autoApproveLimit: 0,
        dualApprovalAbove: 5,
        requireNote: true,
        active: true,
        steps: [
          { order: 1, role: 'PM', label: 'Line / Project Manager' },
          { order: 2, role: 'SALES', label: 'HR / Admin Final' },
        ],
      },
      {
        id: 'WF-004',
        module: 'payroll_run',
        name: 'Monthly Payroll Disbursement',
        description: 'Salary, daily wage, and hourly payout batch approval',
        autoApproveLimit: 0,
        dualApprovalAbove: 1000000,
        requireNote: false,
        active: true,
        steps: [
          { order: 1, role: 'FIN', label: 'Chief Accountant Audit' },
          { order: 2, role: 'MD', label: 'MD Bank Release' },
        ],
      },
    ],
  };
}

function logAudit(s, action) {
  const userLabel = s.currentUser ? `${s.currentUser.name} (${s.currentUser.role})` : 'System';
  const entry = {
    id: `AUD-${String(s.auditLog.length + 1).padStart(3, '0')}`,
    time: new Date().toISOString(),
    user: userLabel,
    action,
  };
  return [entry, ...s.auditLog].slice(0, 40);
}

export const useStore = create((set, get) => ({
  ...getInitialState(),

  // ═══ AUTH ═══
  setLoginInput: (v) => {
    const q = v.trim().toLowerCase();
    const matched = DEMO_USERS.find(
      (u) =>
        u.id.toLowerCase() === q ||
        u.email.toLowerCase() === q ||
        u.phone.replace(/\s+/g, '').toLowerCase() === q.replace(/\s+/g, '')
    );
    set((s) => ({
      loginInput: v,
      selectedLoginUserId: matched ? matched.id : s.selectedLoginUserId,
    }));
  },
  setSelectedLoginUser: (userId) => {
    const u = DEMO_USERS.find((x) => x.id === userId);
    if (u) set({ selectedLoginUserId: userId, loginInput: u.email });
  },
  sendOtp: () => set({ otpSent: true, otpValue: '482910' }),
  verifyOtp: (code) => {
    if (code === '482910') {
      const s = get();
      const q = (s.loginInput || '').trim().toLowerCase();
      const allUsers = [...s.demoUsers, ...s.employees];
      const matched =
        allUsers.find(
          (u) =>
            u.id.toLowerCase() === q ||
            u.email.toLowerCase() === q ||
            u.phone.replace(/\s+/g, '').toLowerCase() === q.replace(/\s+/g, '')
        ) ||
        allUsers.find((u) => u.id === s.selectedLoginUserId) ||
        s.currentUser ||
        s.demoUsers[0];
      const allowed = s.rolePermissions[matched.role] || ['dashboard'];
      const defaultPage = matched.role === 'ADMIN' ? 'admin' : matched.role === 'EMP' ? 'employee-app' : allowed[0] || 'dashboard';
      set({
        isLoggedIn: true,
        otpSent: false,
        otpValue: '',
        currentUser: matched,
        activePage: defaultPage,
        showEmployeeApp: defaultPage === 'employee-app',
        employeeAppTab: 'home',
      });
      get().showToast(`Signed in as ${matched.name} (${matched.designation})`);
      return true;
    }
    return false;
  },
  switchUser: (userId) => {
    const s = get();
    const user = s.demoUsers.find((u) => u.id === userId) || s.employees.find((e) => e.id === userId);
    if (user) {
      const allowed = s.rolePermissions[user.role] || ['dashboard'];
      const currentOk = allowed.includes(s.activePage);
      const nextPage =
        user.role === 'ADMIN'
          ? 'admin'
          : user.role === 'EMP'
          ? 'employee-app'
          : currentOk
          ? s.activePage
          : allowed[0] || 'dashboard';
      set({
        currentUser: user,
        activePage: nextPage,
        showEmployeeApp: nextPage === 'employee-app',
        employeeAppTab: 'home',
        auditLog: logAudit({ ...s, currentUser: user }, `Switched active profile to ${user.name} (${user.role})`),
      });
      get().showToast(`Switched profile to ${user.name} — ${user.designation}`, 'info');
    }
  },
  logout: () => set({ isLoggedIn: false, otpSent: false, currentUser: null, activePage: 'dashboard', showEmployeeApp: false }),

  // ═══ NAV ═══
  setActivePage: (p) => set({ activePage: p, showEmployeeApp: p === 'employee-app', drawer: null }),
  setSelectedProjectId: (id) => set({ selectedProjectId: id }),
  openProject: (projectId) =>
    set({ selectedProjectId: projectId, activePage: 'projects', showEmployeeApp: false, drawer: null }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setEmployeeAppTab: (t) => set({ employeeAppTab: t }),

  // ═══ MODAL / TOAST / DRAWER ═══
  openModal: (modal) => set({ modal }),
  closeModal: () => set({ modal: null }),
  requestConfirm: ({ title, message, confirmLabel = 'Yes, Delete', onConfirm }) =>
    set({ confirmDialog: { title, message, confirmLabel, onConfirm } }),
  closeConfirm: () => set({ confirmDialog: null }),
  showToast: (message, type = 'success') => {
    const id = Date.now() + Math.random();
    set({ toast: { message, type, id } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 3500);
  },
  openDrawer: (drawer) => set({ drawer }),
  closeDrawer: () => set({ drawer: null }),

  // ═══ PROCUREMENT ═══
  addMessageTemplate: ({ name, body }) => {
    const s = get();
    if (!name?.trim() || !body?.trim()) return;
    const id = `TPL-${String(s.messageTemplates.length + 1).padStart(3, '0')}`;
    set({
      messageTemplates: [...s.messageTemplates, { id, name: name.trim(), body: body.trim() }],
      auditLog: logAudit(s, `Saved quotation message template "${name.trim()}" (${id})`),
    });
    get().showToast(`Template "${name.trim()}" saved`);
  },
  addSupplierType: (typeName) => {
    const s = get();
    const clean = typeName.trim();
    if (!clean || s.supplierTypes.includes(clean)) return;
    set({
      supplierTypes: [...s.supplierTypes, clean],
      auditLog: logAudit(s, `Added supplier type "${clean}"`),
    });
    get().showToast(`Supplier type "${clean}" added`);
  },
  addSupplier: (data) => {
    const s = get();
    const id = `SUP-${String(s.suppliers.length + 1).padStart(3, '0')}`;
    const newSup = {
      id,
      name: data.name,
      contact: data.contact || '',
      phone: data.phone || '',
      email: data.email || '',
      category: data.category || (data.types?.[0] || 'General Equipment'),
      types: data.types && data.types.length > 0 ? data.types : ['AC'],
      brandColor: data.brandColor || '#2563EB',
      logo: data.logo || null,
      creditDays: Number(data.creditDays || 30),
      creditLimit: Number(data.creditLimit || 2000000),
      whatsappStatus: data.whatsappStatus || 'Quote Pending',
      rating: Number(data.rating || 4.5),
      address: data.address || 'Dhaka, Bangladesh',
      outstanding: Number(data.outstanding || 0),
      bankDetails: data.bankDetails || {
        bankName: '',
        accountName: data.name || '',
        accountNo: '',
        branch: '',
        routingNo: '',
      },
    };
    set({
      suppliers: [newSup, ...s.suppliers],
      auditLog: logAudit(s, `Added supplier ${id}: ${newSup.name}`),
    });
    get().showToast(`Supplier ${newSup.name} (${id}) added`);
  },
  updateSupplier: (supplierId, updates) => {
    const s = get();
    set({
      suppliers: s.suppliers.map((sp) => (sp.id === supplierId ? { ...sp, ...updates } : sp)),
      auditLog: logAudit(s, `Updated supplier profile ${supplierId}`),
    });
    get().showToast(`Supplier ${supplierId} updated`);
  },
  deleteSupplier: (supplierId) => {
    const s = get();
    const target = s.suppliers.find((sp) => sp.id === supplierId);
    set({
      suppliers: s.suppliers.filter((sp) => sp.id !== supplierId),
      supplierSegments: s.supplierSegments.map((seg) => ({
        ...seg,
        supplierIds: seg.supplierIds.filter((id) => id !== supplierId),
      })),
      auditLog: logAudit(s, `Removed supplier ${supplierId} (${target?.name || ''})`),
    });
    get().showToast(`Supplier ${target?.name || supplierId} removed`, 'info');
  },
  createSegment: (seg) => {
    const s = get();
    const id = `SEG-${String(s.supplierSegments.length + 1).padStart(3, '0')}`;
    set({
      supplierSegments: [{ id, ...seg }, ...s.supplierSegments],
      auditLog: logAudit(s, `Created supplier segment ${id}: ${seg.name}`),
    });
    get().showToast(`Segment "${seg.name}" created`);
  },
  updateSegment: (segId, updates) => {
    const s = get();
    set({
      supplierSegments: s.supplierSegments.map((seg) => (seg.id === segId ? { ...seg, ...updates } : seg)),
      auditLog: logAudit(s, `Updated supplier segment ${segId}`),
    });
    get().showToast(`Segment updated`);
  },
  deleteSegment: (segId) => {
    const s = get();
    set({
      supplierSegments: s.supplierSegments.filter((seg) => seg.id !== segId),
      auditLog: logAudit(s, `Deleted supplier segment ${segId}`),
    });
    get().showToast(`Segment removed`, 'info');
  },
  createRfq: (rfq) => {
    const s = get();
    const id = `RFQ-${String(s.rfqs.length + 1).padStart(3, '0')}`;
    const supplierLinks = {};
    (rfq.suppliers || []).forEach((supId) => {
      const token = Math.random().toString(36).substring(2, 7).toUpperCase();
      supplierLinks[supId] = {
        token,
        url: `https://erp.shaheen.com.bd/quote/${id}/${supId}-${token}`,
        channel: rfq.deliveryChannel || 'Both',
        sentAt: new Date().toISOString(),
      };
    });
    const newRfq = {
      id,
      ...rfq,
      date: new Date().toISOString(),
      status: 'Awaiting Quotes',
      quotes: rfq.quotes || [],
      supplierLinks,
      formFields: rfq.formFields || ['Unit Price (৳)', 'Lead Time (Days)', 'Credit Days', 'Warranty'],
    };
    set({
      rfqs: [newRfq, ...s.rfqs],
      auditLog: logAudit(s, `Sent ${id} (${rfq.deliveryChannel || 'Email + WhatsApp'}) to ${rfq.suppliers?.length || 0} suppliers`),
    });
    get().showToast(`RFQ ${id} dispatched via ${rfq.deliveryChannel || 'Email + WhatsApp'} with unique links`);
  },
  acceptQuoteAndImport: ({ rfqId, supplierId, bankId, paidAmount, warehouseId = 'WH-001', customPrices = null }) => {
    const s = get();
    const rfq = s.rfqs.find((r) => r.id === rfqId);
    if (!rfq) return;
    const quote = rfq.quotes.find((q) => q.supplierId === supplierId);
    if (!quote) return;
    const bank = s.bankAccounts.find((b) => b.id === bankId);
    if (!bank) return;

    const poId = `PO-${String(s.purchaseOrders.length + 1).padStart(3, '0')}`;
    const items = rfq.items.map((item, i) => ({
      itemId: item.itemId,
      description: item.description,
      qty: Number(item.qty),
      unitPrice: Number(customPrices ? customPrices[i] : quote.unitPrices[i] || 0),
      receivedQty: Number(item.qty),
    }));
    const subtotal = items.reduce((sum, it) => sum + it.qty * it.unitPrice, 0);
    const vatRate = 0.075;
    const vatAmount = Math.round(subtotal * vatRate);
    const quotedTotal = subtotal + vatAmount;
    const actualPaid = Math.max(0, Number(paidAmount ?? quotedTotal));
    const dueAmount = Math.max(0, quotedTotal - actualPaid);

    const newPo = {
      id: poId,
      rfqId,
      supplierId,
      date: new Date().toISOString(),
      status: 'Fully Received',
      items: items.map(({ itemId, qty, unitPrice, receivedQty }) => ({ itemId, qty, unitPrice, receivedQty })),
      subtotal,
      vatRate,
      vatAmount,
      total: quotedTotal,
      lcNumber: null,
      lcBank: null,
      lcMargin: 0,
      freightCost: 0,
      dutyCost: 0,
      clearingCost: 0,
      paymentStatus: dueAmount === 0 ? 'Paid' : actualPaid > 0 ? 'Partial' : 'Unpaid',
      paidAmount: actualPaid,
      dueAmount,
    };

    // Update or add products into warehouse stock with exact buying price
    let nextProducts = [...s.products];
    const newMovements = [];
    items.forEach((it, idx) => {
      const existingIdx = nextProducts.findIndex((p) => p.id === it.itemId);
      const movId = `SM-${String(s.stockMovements.length + idx + 1).padStart(3, '0')}`;
      if (existingIdx >= 0) {
        const existing = nextProducts[existingIdx];
        nextProducts[existingIdx] = {
          ...existing,
          stock: existing.stock + it.qty,
          unitCost: it.unitPrice,
          supplierId,
        };
      } else {
        const newItemId = it.itemId || `ITM-${String(nextProducts.length + 1).padStart(3, '0')}`;
        nextProducts.push({
          id: newItemId,
          name: it.description || 'Imported Item',
          category: 'Industrial Machinery',
          unit: 'Unit',
          unitCost: it.unitPrice,
          stock: it.qty,
          minStock: 1,
          warehouse: warehouseId,
          supplierId,
        });
      }
      newMovements.push({
        id: movId,
        date: new Date().toISOString(),
        type: 'Stock In',
        itemId: it.itemId,
        qty: it.qty,
        warehouse: existingIdx >= 0 ? nextProducts[existingIdx].warehouse : warehouseId,
        ref: poId,
        note: `Imported from ${supplierId} via ${rfqId} @ ৳${it.unitPrice.toLocaleString('en-IN')}/unit`,
      });
    });

    const sup = s.suppliers.find((sp) => sp.id === supplierId);
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const jeIdx = s.journalEntries.length + 1;
    const newJournalEntries = [
      {
        id: `JE-${String(jeIdx).padStart(3, '0')}`,
        date: new Date().toISOString(),
        ref: poId,
        description: `Imported stock from ${sup?.name || supplierId} (${rfqId})`,
        debit: { account: 'Inventory Asset', amount: subtotal },
        credit: { account: actualPaid > 0 ? bank.name : `Accounts Payable — ${supplierId}`, amount: subtotal },
      },
    ];
    if (actualPaid > 0) {
      newJournalEntries.push({
        id: `JE-${String(jeIdx + 1).padStart(3, '0')}`,
        date: new Date().toISOString(),
        ref: poId,
        description: `Bank payment on import — ${poId} (${sup?.name || supplierId})`,
        debit: { account: `Accounts Payable — ${supplierId}`, amount: actualPaid },
        credit: { account: bank.name, amount: actualPaid },
      });
    }

    set({
      rfqs: s.rfqs.map((r) =>
        r.id === rfqId
          ? {
              ...r,
              status: 'Converted to PO',
              acceptedBankId: bankId,
              acceptedAmount: actualPaid,
              quotes: r.quotes.map((q) => ({ ...q, selected: q.supplierId === supplierId })),
            }
          : r
      ),
      purchaseOrders: [newPo, ...s.purchaseOrders],
      products: nextProducts,
      stockMovements: [...s.stockMovements, ...newMovements],
      bankAccounts:
        actualPaid > 0
          ? s.bankAccounts.map((b) => (b.id === bankId ? { ...b, balance: b.balance - actualPaid } : b))
          : s.bankAccounts,
      bankTransactions:
        actualPaid > 0
          ? [
              ...s.bankTransactions,
              {
                id: btId,
                date: new Date().toISOString(),
                bankId,
                type: 'Debit',
                amount: actualPaid,
                description: `Import payment to ${sup?.name || supplierId} — ${poId} (${rfqId})`,
                balance: bank.balance - actualPaid,
              },
            ]
          : s.bankTransactions,
      suppliers: s.suppliers.map((sp) =>
        sp.id === supplierId ? { ...sp, outstanding: sp.outstanding + dueAmount, whatsappStatus: 'Dispatched' } : sp
      ),
      journalEntries: [...s.journalEntries, ...newJournalEntries],
      auditLog: logAudit(
        s,
        `Accepted ${supplierId} quote on ${rfqId} → ${poId}, paid ৳${actualPaid.toLocaleString()} from ${bank.id}, added stock`
      ),
    });
    get().showToast(`Imported ${items.length} product(s) into stock & paid ৳${actualPaid.toLocaleString('en-IN')} from ${bank.id}`);
  },
  addQuote: (rfqId, quote) => {
    const s = get();
    set({
      rfqs: s.rfqs.map((r) =>
        r.id === rfqId
          ? {
              ...r,
              quotes: [...r.quotes.filter((q) => q.supplierId !== quote.supplierId), quote],
              status: r.status === 'Converted to PO' ? r.status : 'Awaiting Quotes',
            }
          : r
      ),
      auditLog: logAudit(s, `Added supplier quote (${quote.supplierId}) for ${rfqId}`),
    });
    get().showToast(`Quote recorded for ${rfqId}`);
  },
  selectQuote: (rfqId, supplierId) => {
    const s = get();
    set({
      rfqs: s.rfqs.map((r) =>
        r.id === rfqId
          ? {
              ...r,
              status: 'Quote Selected',
              quotes: r.quotes.map((q) => ({ ...q, selected: q.supplierId === supplierId })),
            }
          : r
      ),
      auditLog: logAudit(s, `Selected winning quote (${supplierId}) on ${rfqId}`),
    });
    get().showToast(`Selected winning quote on ${rfqId}`);
  },
  convertToPo: (rfqId) => {
    const s = get();
    const rfq = s.rfqs.find((r) => r.id === rfqId);
    if (!rfq) return;
    const selectedQuote = rfq.quotes.find((q) => q.selected);
    if (!selectedQuote) return;
    const poId = `PO-${String(s.purchaseOrders.length + 1).padStart(3, '0')}`;
    const items = rfq.items.map((item, i) => ({
      itemId: item.itemId,
      qty: item.qty,
      unitPrice: selectedQuote.unitPrices[i] || 0,
      receivedQty: 0,
    }));
    const subtotal = items.reduce((sum, it) => sum + it.qty * it.unitPrice, 0);
    const vatRate = 0.075;
    const vatAmount = Math.round(subtotal * vatRate);
    const total = subtotal + vatAmount;
    const po = {
      id: poId,
      rfqId,
      supplierId: selectedQuote.supplierId,
      date: new Date().toISOString(),
      status: 'Ordered',
      items,
      subtotal,
      vatRate,
      vatAmount,
      total,
      creditDays: selectedQuote.creditDays || 30,
      lcNumber: null,
      lcBank: null,
      lcMargin: 0,
      lcDocs: [],
      freightCost: 0,
      dutyCost: 0,
      clearingCost: 0,
      paymentStatus: 'Unpaid',
      paidAmount: 0,
      dueAmount: total,
    };
    set({
      purchaseOrders: [po, ...s.purchaseOrders],
      rfqs: s.rfqs.map((r) => (r.id === rfqId ? { ...r, status: 'Converted to PO' } : r)),
      auditLog: logAudit(s, `Converted ${rfqId} into ${poId} (৳${total.toLocaleString()})`),
    });
    get().showToast(`PO ${poId} created from ${rfqId} (Stock not added yet — confirm buy in PO)`);
    return poId;
  },

  moveQuoteToPo: (rfqId, supplierId) => {
    const s = get();
    const rfq = s.rfqs.find((r) => r.id === rfqId);
    if (!rfq) return null;
    const quote = rfq.quotes.find((q) => q.supplierId === supplierId);
    if (!quote) return null;
    get().selectQuote(rfqId, supplierId);
    return get().convertToPo(rfqId);
  },

  requestQuoteRevision: (rfqId, supplierId, note = '', channel = 'Email') => {
    const s = get();
    const rfq = s.rfqs.find((r) => r.id === rfqId);
    const sup = s.suppliers.find((sp) => sp.id === supplierId);
    if (!rfq || !sup) return;
    const now = new Date().toISOString();
    set({
      rfqs: s.rfqs.map((r) =>
        r.id === rfqId
          ? {
              ...r,
              status: r.status === 'Converted to PO' ? r.status : 'Revision Requested',
              revisionRequests: [
                {
                  id: `REV-${String((r.revisionRequests?.length || 0) + 1).padStart(3, '0')}`,
                  supplierId,
                  channel,
                  note: note.trim() || 'Please submit a revised quotation with updated pricing/terms.',
                  sentAt: now,
                  sentBy: s.currentUser?.name || 'Procurement',
                },
                ...(r.revisionRequests || []),
              ],
            }
          : r
      ),
      auditLog: logAudit(s, `Sent revise quotation request to ${sup.name} (${supplierId}) on ${rfqId} via ${channel}`),
    });
    get().showToast(`Revise quotation request sent to ${sup.name} via ${channel}`);
  },

  attachLcDocToPo: (poId, doc) => {
    const s = get();
    const po = s.purchaseOrders.find((p) => p.id === poId);
    if (!po || !doc) return;
    const docEntry = {
      id: `LCDOC-${Date.now().toString(36).toUpperCase()}`,
      name: doc.name,
      size: doc.size || 0,
      type: doc.type || 'application/octet-stream',
      dataUrl: doc.dataUrl || '',
      lcRef: doc.lcRef || '',
      uploadedAt: new Date().toISOString(),
    };
    set({
      purchaseOrders: s.purchaseOrders.map((p) =>
        p.id === poId
          ? {
              ...p,
              lcNumber: doc.lcRef || p.lcNumber || doc.name,
              lcDocs: [...(p.lcDocs || []), docEntry],
            }
          : p
      ),
      auditLog: logAudit(s, `Attached LC document "${doc.name}" to ${poId}`),
    });
    get().showToast(`LC document "${doc.name}" attached to ${poId}`);
  },

  removeLcDocFromPo: (poId, docId) => {
    const s = get();
    set({
      purchaseOrders: s.purchaseOrders.map((p) =>
        p.id === poId ? { ...p, lcDocs: (p.lcDocs || []).filter((d) => d.id !== docId) } : p
      ),
      auditLog: logAudit(s, `Removed LC document ${docId} from ${poId}`),
    });
    get().showToast(`Removed LC document from ${poId}`, 'info');
  },

  confirmPoBuyAndAddStock: (poId, { paySource = 'bank', bankId, paidAmount }) => {
    const s = get();
    const po = s.purchaseOrders.find((p) => p.id === poId);
    if (!po) return;
    const supplier = s.suppliers.find((sp) => sp.id === po.supplierId);
    const amt = Math.max(0, Math.min(po.dueAmount, Number(paidAmount ?? po.dueAmount)));
    const now = new Date().toISOString();

    let bank = null;
    if (amt > 0) {
      if (paySource === 'cash') {
        if (s.cashInHand < amt) {
          get().showToast(`Insufficient Cash in Hand (Avail: ৳${s.cashInHand.toLocaleString('en-IN')})`, 'error');
          return;
        }
      } else {
        bank = s.bankAccounts.find((b) => b.id === bankId);
        if (!bank || bank.balance < amt) {
          get().showToast(`Insufficient balance in ${bank?.name || bankId}`, 'error');
          return;
        }
      }
    }

    // Add remaining unreceived quantities to stock
    const addedItems = po.items
      .map((it) => ({ ...it, addQty: Math.max(0, it.qty - (it.receivedQty || 0)) }))
      .filter((it) => it.addQty > 0);

    const newMovements = addedItems.map((it, idx) => ({
      id: `SM-${String(s.stockMovements.length + idx + 1).padStart(3, '0')}`,
      date: now,
      type: 'Stock In',
      itemId: it.itemId,
      qty: it.addQty,
      warehouse: 'WH-001',
      ref: poId,
      note: `Confirmed Buy & GRN from ${supplier?.name || po.supplierId} (${poId})`,
    }));

    const newPaid = (po.paidAmount || 0) + amt;
    const newDue = Math.max(0, po.total - newPaid);
    const nextPayStatus = newDue === 0 ? 'Paid' : newPaid > 0 ? 'Partial' : 'Unpaid';

    const newJournalEntries = [...s.journalEntries];
    const stockValue = addedItems.reduce((sum, it) => sum + it.addQty * it.unitPrice, 0);
    if (stockValue > 0) {
      newJournalEntries.push({
        id: `JE-${String(newJournalEntries.length + 1).padStart(3, '0')}`,
        date: now,
        ref: poId,
        description: `Confirmed Buy & Stock In — ${poId} (${supplier?.name || po.supplierId})`,
        debit: { account: 'Inventory Asset', amount: stockValue },
        credit: { account: `Accounts Payable — ${po.supplierId}`, amount: stockValue },
      });
    }

    let nextBankTransactions = s.bankTransactions;
    let nextCashVouchers = s.cashVouchers;
    let nextBankAccounts = s.bankAccounts;
    let nextCashInHand = s.cashInHand;

    if (amt > 0) {
      if (paySource === 'cash') {
        const vchId = `VCH-${String(s.cashVouchers.length + 1).padStart(3, '0')}`;
        nextCashInHand = s.cashInHand - amt;
        nextCashVouchers = [
          {
            id: vchId,
            type: 'Cash Out',
            date: now,
            amount: amt,
            note: `Confirmed Buy Payment — ${poId} (${supplier?.name || po.supplierId})`,
            enteredBy: s.currentUser?.id || 'EMP-003',
            category: 'Supplier Payment',
          },
          ...s.cashVouchers,
        ];
        newJournalEntries.push({
          id: `JE-${String(newJournalEntries.length + 1).padStart(3, '0')}`,
          date: now,
          ref: vchId,
          description: `Cash payment for ${poId} — ${supplier?.name || po.supplierId}`,
          debit: { account: `Accounts Payable — ${po.supplierId}`, amount: amt },
          credit: { account: 'Cash in Hand', amount: amt },
        });
      } else if (bank) {
        const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
        nextBankAccounts = s.bankAccounts.map((b) => (b.id === bank.id ? { ...b, balance: b.balance - amt } : b));
        nextBankTransactions = [
          ...s.bankTransactions,
          {
            id: btId,
            date: now,
            bankId: bank.id,
            type: 'Debit',
            amount: amt,
            description: `Confirmed Buy Payment — ${poId} (${supplier?.name || po.supplierId})`,
            balance: bank.balance - amt,
          },
        ];
        newJournalEntries.push({
          id: `JE-${String(newJournalEntries.length + 1).padStart(3, '0')}`,
          date: now,
          ref: btId,
          description: `Bank payment for ${poId} via ${bank.id}`,
          debit: { account: `Accounts Payable — ${po.supplierId}`, amount: amt },
          credit: { account: bank.name, amount: amt },
        });
      }
    }

    set({
      purchaseOrders: s.purchaseOrders.map((p) =>
        p.id === poId
          ? {
              ...p,
              status: 'Fully Received',
              confirmedBuy: true,
              confirmedAt: now,
              paidAmount: newPaid,
              dueAmount: newDue,
              paymentStatus: nextPayStatus,
              items: p.items.map((it) => ({ ...it, receivedQty: it.qty })),
            }
          : p
      ),
      products: s.products.map((prod) => {
        const added = addedItems.find((a) => a.itemId === prod.id);
        return added ? { ...prod, stock: prod.stock + added.addQty } : prod;
      }),
      stockMovements: [...newMovements, ...s.stockMovements],
      bankAccounts: nextBankAccounts,
      bankTransactions: nextBankTransactions,
      cashInHand: nextCashInHand,
      cashVouchers: nextCashVouchers,
      journalEntries: newJournalEntries,
      suppliers: s.suppliers.map((sp) =>
        sp.id === po.supplierId ? { ...sp, outstanding: Math.max(0, sp.outstanding - amt) } : sp
      ),
      auditLog: logAudit(
        s,
        `Confirmed Buy & Added Stock for ${poId} — Paid ৳${amt.toLocaleString()} via ${paySource === 'cash' ? 'Cash in Hand' : bank?.id}`
      ),
    });
    get().showToast(`Confirmed Buy for ${poId}: Stock added & ৳${amt.toLocaleString('en-IN')} deducted`);
  },
  createDirectPo: ({
    supplierId,
    projectId = null,
    date,
    status = 'Ordered',
    items = [],
    vatRate = 0.075,
    freightCost = 0,
    bankId,
    firstPaidAmount = 0,
  }) => {
    const s = get();
    const supplier = s.suppliers.find((sp) => sp.id === supplierId);
    if (!supplier || items.length === 0) return;

    const cleanItems = items.map((it) => ({
      itemId: it.itemId,
      qty: Number(it.qty || 1),
      unitPrice: Number(it.unitPrice || 0),
      receivedQty: status === 'Fully Received' ? Number(it.qty || 1) : 0,
    }));
    const subtotal = cleanItems.reduce((sum, it) => sum + it.qty * it.unitPrice, 0);
    const vatAmount = Math.round(subtotal * Number(vatRate || 0));
    const freight = Number(freightCost || 0);
    const total = subtotal + vatAmount + freight;
    const paidAmount = Math.max(0, Math.min(total, Number(firstPaidAmount || 0)));
    const dueAmount = Math.max(0, total - paidAmount);

    const bank = bankId ? s.bankAccounts.find((b) => b.id === bankId) : null;
    if (paidAmount > 0 && (!bank || bank.balance < paidAmount)) {
      get().showToast(`Insufficient balance in ${bank?.name || 'selected bank'}`, 'error');
      return;
    }

    const poId = `PO-${String(s.purchaseOrders.length + 1).padStart(3, '0')}`;
    const newPo = {
      id: poId,
      rfqId: null,
      projectId,
      supplierId,
      date: date ? new Date(date).toISOString() : new Date().toISOString(),
      status,
      items: cleanItems,
      subtotal,
      vatRate: Number(vatRate || 0),
      vatAmount,
      total,
      lcNumber: null,
      lcBank: null,
      lcMargin: 0,
      freightCost: freight,
      dutyCost: 0,
      clearingCost: 0,
      paymentStatus: dueAmount === 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Unpaid',
      paidAmount,
      dueAmount,
    };

    let nextProducts = [...s.products];
    const newMovements = [];
    if (status === 'Fully Received') {
      cleanItems.forEach((it, idx) => {
        const existingIdx = nextProducts.findIndex((p) => p.id === it.itemId);
        if (existingIdx >= 0) {
          const existing = nextProducts[existingIdx];
          nextProducts[existingIdx] = {
            ...existing,
            stock: existing.stock + it.qty,
            unitCost: it.unitPrice,
            supplierId,
          };
          newMovements.push({
            id: `SM-${String(s.stockMovements.length + idx + 1).padStart(3, '0')}`,
            date: newPo.date,
            type: 'Stock In',
            itemId: it.itemId,
            qty: it.qty,
            warehouse: existing.warehouse || 'WH-001',
            ref: poId,
            note: `Direct PO ${poId} received from ${supplier.name}`,
          });
        }
      });
    }

    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const jeIdx = s.journalEntries.length + 1;
    const newJournalEntries = [
      {
        id: `JE-${String(jeIdx).padStart(3, '0')}`,
        date: newPo.date,
        ref: poId,
        description: `Purchase Order ${poId} — ${supplier.name}`,
        debit: { account: 'Inventory / Purchases', amount: total },
        credit: { account: `Accounts Payable — ${supplierId}`, amount: total },
      },
    ];
    if (paidAmount > 0 && bank) {
      newJournalEntries.push({
        id: `JE-${String(jeIdx + 1).padStart(3, '0')}`,
        date: newPo.date,
        ref: poId,
        description: `Initial payment on ${poId} — ${supplier.name}`,
        debit: { account: `Accounts Payable — ${supplierId}`, amount: paidAmount },
        credit: { account: bank.name, amount: paidAmount },
      });
    }

    set({
      purchaseOrders: [newPo, ...s.purchaseOrders],
      products: nextProducts,
      stockMovements: [...s.stockMovements, ...newMovements],
      suppliers: s.suppliers.map((sp) =>
        sp.id === supplierId ? { ...sp, outstanding: sp.outstanding + dueAmount } : sp
      ),
      bankAccounts:
        paidAmount > 0 && bank
          ? s.bankAccounts.map((b) => (b.id === bank.id ? { ...b, balance: b.balance - paidAmount } : b))
          : s.bankAccounts,
      bankTransactions:
        paidAmount > 0 && bank
          ? [
              ...s.bankTransactions,
              {
                id: btId,
                date: newPo.date,
                bankId: bank.id,
                type: 'Debit',
                amount: paidAmount,
                description: `First payment on ${poId} to ${supplier.name}`,
                balance: bank.balance - paidAmount,
              },
            ]
          : s.bankTransactions,
      journalEntries: [...s.journalEntries, ...newJournalEntries],
      auditLog: logAudit(
        s,
        `Created direct PO ${poId} for ${supplier.name} (Total: ৳${total.toLocaleString()}, Paid: ৳${paidAmount.toLocaleString()})`
      ),
    });
    get().showToast(`Created ${poId} for ${supplier.name} (Total: ৳${total.toLocaleString('en-IN')})`);
  },
  updateSupplierWhatsapp: (supplierId, whatsappStatus) => {
    const s = get();
    set({
      suppliers: s.suppliers.map((sp) => (sp.id === supplierId ? { ...sp, whatsappStatus } : sp)),
      auditLog: logAudit(s, `Updated WhatsApp status for ${supplierId} to ${whatsappStatus}`),
    });
    get().showToast(`WhatsApp status updated: ${whatsappStatus}`, 'info');
  },
  attachLcToPo: (poId, lcData) => {
    const s = get();
    const po = s.purchaseOrders.find((p) => p.id === poId);
    if (!po) return;
    const lcId = `LC-${String(s.lcRecords.length + 1).padStart(3, '0')}`;
    const totalImportCosts =
      Number(lcData.margin || 0) +
      Number(lcData.bankCharges || 0) +
      Number(lcData.freightCost || 0) +
      Number(lcData.insuranceCost || 0) +
      Number(lcData.dutyCost || 0) +
      Number(lcData.clearingCost || 0);
    const bank = s.bankAccounts.find((b) => b.id === lcData.bankId);
    const bankOut = Number(lcData.margin || 0) + Number(lcData.bankCharges || 0);
    const newLc = {
      id: lcId,
      lcNumber: lcData.lcNumber,
      tradeType: lcData.tradeType || 'Import',
      lcType: lcData.lcType || 'Sight LC',
      poId,
      bankId: lcData.bankId,
      beneficiaryBank: lcData.beneficiaryBank || 'Advising Bank (SWIFT)',
      supplierId: po.supplierId,
      currency: lcData.currency || 'USD',
      fxRate: Number(lcData.fxRate || 120),
      foreignAmount: Number(lcData.foreignAmount || Math.round(po.total / Number(lcData.fxRate || 120))),
      openDate: new Date().toISOString(),
      latestShipDate: lcData.latestShipDate ? new Date(lcData.latestShipDate).toISOString() : new Date(Date.now() + 45 * 86400000).toISOString(),
      expiryDate: lcData.expiryDate ? new Date(lcData.expiryDate).toISOString() : new Date(Date.now() + 90 * 86400000).toISOString(),
      amount: po.total,
      margin: Number(lcData.margin || 0),
      bankCharges: Number(lcData.bankCharges || 0),
      freightCost: Number(lcData.freightCost || 0),
      insuranceCost: Number(lcData.insuranceCost || 0),
      dutyCost: Number(lcData.dutyCost || 0),
      clearingCost: Number(lcData.clearingCost || 0),
      incoterm: lcData.incoterm || 'CIF Chattogram',
      portOfLoading: lcData.portOfLoading || 'Origin Port',
      portOfDischarge: lcData.portOfDischarge || 'Chattogram Sea Port, BD',
      vesselOrFlight: lcData.vesselOrFlight || 'Pending Vessel',
      blOrAwbNumber: lcData.blOrAwbNumber || 'Pending B/L',
      hsCode: lcData.hsCode || '8415.10.90',
      billOfEntry: lcData.billOfEntry || 'Pending',
      cnfAgent: lcData.cnfAgent || 'Assigned C&F Agent',
      stage: 'LC Opened',
      docsChecklist: {
        commercialInvoice: false,
        packingList: false,
        blOrAwb: false,
        originCert: false,
        insuranceNote: false,
        billOfEntry: false,
        bankAcceptance: false,
      },
      status: 'Active',
      settledAmount: 0,
      description: lcData.description || `Import LC for ${poId}`,
    };
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    set({
      lcRecords: [newLc, ...s.lcRecords],
      purchaseOrders: s.purchaseOrders.map((p) =>
        p.id === poId
          ? {
              ...p,
              lcNumber: lcData.lcNumber,
              lcBank: lcData.bankId,
              lcMargin: Number(lcData.margin || 0),
              freightCost: Number(lcData.freightCost || 0),
              dutyCost: Number(lcData.dutyCost || 0),
              clearingCost: Number(lcData.clearingCost || 0),
            }
          : p
      ),
      bankAccounts:
        bankOut > 0 && bank
          ? s.bankAccounts.map((b) => (b.id === lcData.bankId ? { ...b, balance: b.balance - bankOut } : b))
          : s.bankAccounts,
      bankTransactions:
        bankOut > 0 && bank
          ? [
              ...s.bankTransactions,
              {
                id: btId,
                date: new Date().toISOString(),
                bankId: lcData.bankId,
                type: 'Debit',
                amount: bankOut,
                description: `LC Margin & Charges — ${lcData.lcNumber} (${poId})`,
                balance: bank.balance - bankOut,
              },
            ]
          : s.bankTransactions,
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: lcData.lcNumber,
          description: `LC import costs & margin — ${poId} (Landed add-on ৳${totalImportCosts.toLocaleString()})`,
          debit: { account: 'LC Import Landed Cost Asset', amount: bankOut || totalImportCosts },
          credit: { account: bank ? bank.name : 'Import Clearing Payable', amount: bankOut || totalImportCosts },
        },
      ],
      auditLog: logAudit(s, `Opened ${lcData.lcNumber} for ${poId} via ${lcData.bankId}`),
    });
    get().showToast(`LC ${lcData.lcNumber} attached to ${poId}`);
  },

  createLc: (lcData) => {
    const s = get();
    const lcId = `LC-${String(s.lcRecords.length + 1).padStart(3, '0')}`;
    const linkedPo = lcData.poId ? s.purchaseOrders.find((p) => p.id === lcData.poId) : null;
    const fxRate = Number(lcData.fxRate || 120);
    const foreignAmount = Number(
      lcData.foreignAmount || (linkedPo ? Math.round((linkedPo.total || 0) / fxRate) : 0)
    );
    const amount = Number(lcData.amount || linkedPo?.total || Math.round(foreignAmount * fxRate));
    const margin = Number(lcData.margin || 0);
    const bankCharges = Number(lcData.bankCharges || 0);
    const freightCost = Number(lcData.freightCost ?? linkedPo?.freightCost ?? 0);
    const dutyCost = Number(lcData.dutyCost ?? linkedPo?.dutyCost ?? 0);
    const clearingCost = Number(lcData.clearingCost ?? linkedPo?.clearingCost ?? 0);
    const bankOut = margin + bankCharges;
    const bank = s.bankAccounts.find((b) => b.id === lcData.bankId);
    if (bankOut > 0 && bank && bank.balance < bankOut) {
      get().showToast(`Insufficient balance in ${bank.name} for LC margin & charges`, 'error');
      return;
    }
    const newLc = {
      id: lcId,
      lcNumber: lcData.lcNumber,
      tradeType: lcData.tradeType || 'Import',
      lcType: lcData.lcType || 'Sight LC',
      poId: lcData.poId || null,
      bankId: lcData.bankId,
      beneficiaryBank: lcData.beneficiaryBank || 'Advising Bank (SWIFT)',
      supplierId: lcData.supplierId || linkedPo?.supplierId,
      currency: lcData.currency || 'USD',
      fxRate,
      foreignAmount,
      openDate: lcData.openDate ? new Date(lcData.openDate).toISOString() : new Date().toISOString(),
      latestShipDate: lcData.latestShipDate ? new Date(lcData.latestShipDate).toISOString() : new Date(Date.now() + 45 * 86400000).toISOString(),
      expiryDate: lcData.expiryDate ? new Date(lcData.expiryDate).toISOString() : new Date(Date.now() + 90 * 86400000).toISOString(),
      amount,
      margin,
      bankCharges,
      freightCost,
      insuranceCost: Number(lcData.insuranceCost || 0),
      dutyCost,
      clearingCost,
      incoterm: lcData.incoterm || 'CIF Chattogram',
      portOfLoading: lcData.portOfLoading || 'Origin Port',
      portOfDischarge: lcData.portOfDischarge || 'Chattogram Sea Port, BD',
      vesselOrFlight: lcData.vesselOrFlight || 'Pending Vessel',
      blOrAwbNumber: lcData.blOrAwbNumber || 'Pending B/L',
      hsCode: lcData.hsCode || '8415.10.90',
      billOfEntry: lcData.billOfEntry || 'Pending',
      cnfAgent: lcData.cnfAgent || 'Assigned C&F Agent',
      stage: 'LC Opened',
      docsChecklist: {
        commercialInvoice: false,
        packingList: false,
        blOrAwb: false,
        originCert: false,
        insuranceNote: false,
        billOfEntry: false,
        bankAcceptance: false,
      },
      status: 'Active',
      settledAmount: 0,
      description: lcData.description || (linkedPo ? `${lcData.tradeType || 'Import'} LC for ${linkedPo.id}` : `${lcData.tradeType || 'Import'} LC ${lcData.lcNumber}`),
    };

    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    set({
      lcRecords: [newLc, ...s.lcRecords],
      purchaseOrders: lcData.poId
        ? s.purchaseOrders.map((p) =>
            p.id === lcData.poId
              ? {
                  ...p,
                  lcNumber: lcData.lcNumber,
                  lcBank: lcData.bankId,
                  lcMargin: margin,
                  freightCost,
                  dutyCost,
                  clearingCost,
                }
              : p
          )
        : s.purchaseOrders,
      bankAccounts:
        bankOut > 0 && bank
          ? s.bankAccounts.map((b) => (b.id === lcData.bankId ? { ...b, balance: b.balance - bankOut } : b))
          : s.bankAccounts,
      bankTransactions:
        bankOut > 0 && bank
          ? [
              ...s.bankTransactions,
              {
                id: btId,
                date: new Date().toISOString(),
                bankId: lcData.bankId,
                type: 'Debit',
                amount: bankOut,
                description: `LC Margin & Bank Charges — ${lcData.lcNumber}`,
                balance: bank.balance - bankOut,
              },
            ]
          : s.bankTransactions,
      journalEntries:
        bankOut > 0 && bank
          ? [
              ...s.journalEntries,
              {
                id: jeId,
                date: new Date().toISOString(),
                ref: lcData.lcNumber,
                description: `LC Margin & Charges — ${lcData.lcNumber}`,
                debit: { account: `LC Margin & Charges — ${lcData.lcNumber}`, amount: bankOut },
                credit: { account: bank.name, amount: bankOut },
              },
            ]
          : s.journalEntries,
      auditLog: logAudit(s, `Opened ${newLc.tradeType} LC ${lcData.lcNumber} (${newLc.currency} ${foreignAmount.toLocaleString()}) via ${lcData.bankId}`),
    });
    get().showToast(`${newLc.tradeType} LC ${lcData.lcNumber} opened`);
    return lcId;
  },

  updateLcStage: (lcId, stage) => {
    const s = get();
    set({
      lcRecords: s.lcRecords.map((lc) =>
        lc.id === lcId
          ? { ...lc, stage, status: stage === 'Settled & Closed' ? 'Settled' : lc.status }
          : lc
      ),
      auditLog: logAudit(s, `Updated ${lcId} shipment/banking stage to "${stage}"`),
    });
    get().showToast(`LC stage updated: ${stage}`, 'info');
  },

  updateLcDetails: (lcId, updates) => {
    const s = get();
    set({
      lcRecords: s.lcRecords.map((lc) => (lc.id === lcId ? { ...lc, ...updates } : lc)),
      auditLog: logAudit(s, `Updated tracking & customs details on ${lcId}`),
    });
    get().showToast(`LC ${lcId} tracking details saved`);
  },

  toggleLcDoc: (lcId, docKey) => {
    const s = get();
    set({
      lcRecords: s.lcRecords.map((lc) =>
        lc.id === lcId
          ? {
              ...lc,
              docsChecklist: {
                ...(lc.docsChecklist || {}),
                [docKey]: !(lc.docsChecklist || {})[docKey],
              },
            }
          : lc
      ),
    });
  },

  settleLc: (lcId, bankId, amount) => {
    const s = get();
    const lc = s.lcRecords.find((l) => l.id === lcId);
    const bank = s.bankAccounts.find((b) => b.id === bankId);
    const amt = Number(amount || 0);
    if (!lc || !bank || amt <= 0) return;
    if (bank.balance < amt) {
      get().showToast(`Insufficient balance in ${bank.name}`, 'error');
      return;
    }
    const nextSettled = (lc.settledAmount || 0) + amt;
    const fullySettled = nextSettled >= lc.amount;
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    set({
      lcRecords: s.lcRecords.map((l) =>
        l.id === lcId
          ? {
              ...l,
              settledAmount: nextSettled,
              status: fullySettled ? 'Settled' : l.status,
              stage: fullySettled ? 'Settled & Closed' : l.stage,
            }
          : l
      ),
      bankAccounts: s.bankAccounts.map((b) => (b.id === bankId ? { ...b, balance: b.balance - amt } : b)),
      bankTransactions: [
        ...s.bankTransactions,
        {
          id: btId,
          date: new Date().toISOString(),
          bankId,
          type: 'Debit',
          amount: amt,
          description: `LC Settlement — ${lc.lcNumber}`,
          balance: bank.balance - amt,
        },
      ],
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: lc.lcNumber,
          description: `LC Retirement / Settlement — ${lc.lcNumber}`,
          debit: { account: `LC Liability — ${lc.lcNumber}`, amount: amt },
          credit: { account: bank.name, amount: amt },
        },
      ],
      auditLog: logAudit(s, `Settled ৳${amt.toLocaleString()} on ${lc.lcNumber} via ${bankId}`),
    });
    get().showToast(`Settled ৳${amt.toLocaleString('en-IN')} on ${lc.lcNumber}`);
  },

  // ═══ INVENTORY / STOCK ═══
  addProduct: ({ name, category = 'Spare Parts', unit = 'Unit', unitCost = 0, stock = 0, minStock = 2, warehouse = 'WH-001', supplierId = 'SUP-001' }) => {
    const s = get();
    const id = `ITM-${String(s.products.length + 1).padStart(3, '0')}`;
    const newProd = {
      id,
      name: name.trim(),
      category,
      unit,
      unitCost: Number(unitCost || 0),
      stock: Number(stock || 0),
      minStock: Number(minStock || 2),
      warehouse,
      supplierId,
    };
    set({
      products: [newProd, ...s.products],
      auditLog: logAudit(s, `Added product SKU ${id}: ${newProd.name}`),
    });
    get().showToast(`Product ${newProd.name} (${id}) added`);
    return id;
  },
  addWarehouse: ({ name, address, manager = 'EMP-005', capacity = '4000 sqft', type = 'General Storage' }) => {
    const s = get();
    const id = `WH-${String(s.warehouses.length + 1).padStart(3, '0')}`;
    const newWh = { id, name: name.trim(), address: address.trim() || 'Dhaka, Bangladesh', manager, capacity, type };
    set({
      warehouses: [...s.warehouses, newWh],
      auditLog: logAudit(s, `Added warehouse ${id}: ${newWh.name}`),
    });
    get().showToast(`Warehouse ${newWh.name} (${id}) added`);
    return id;
  },
  receiveStock: (poId, itemId, qty) => {
    const s = get();
    const po = s.purchaseOrders.find((p) => p.id === poId);
    if (!po) return;
    const poItem = po.items.find((i) => i.itemId === itemId);
    if (!poItem || qty <= 0 || poItem.receivedQty + qty > poItem.qty) return;

    const product = s.products.find((p) => p.id === itemId);
    const movementId = `SM-${String(s.stockMovements.length + 1).padStart(3, '0')}`;
    const jeIdx = s.journalEntries.length + 1;
    const jeId1 = `JE-${String(jeIdx).padStart(3, '0')}`;
    const jeId2 = `JE-${String(jeIdx + 1).padStart(3, '0')}`;

    // Fold proportional import/freight landed costs into unit valuation if applicable
    const totalPoSubtotal = po.items.reduce((sum, it) => sum + it.qty * it.unitPrice, 0) || 1;
    const extraLanded = (po.freightCost || 0) + (po.dutyCost || 0) + (po.clearingCost || 0);
    const landedMultiplier = 1 + extraLanded / totalPoSubtotal;
    const landedUnitCost = Math.round(poItem.unitPrice * landedMultiplier);

    const amount = qty * poItem.unitPrice;
    const vatAmount = Math.round(amount * (po.vatRate || 0.075));

    set({
      products: s.products.map((p) =>
        p.id === itemId ? { ...p, stock: p.stock + qty, unitCost: landedUnitCost } : p
      ),
      suppliers: s.suppliers.map((sp) =>
        sp.id === po.supplierId ? { ...sp, outstanding: sp.outstanding + amount + vatAmount } : sp
      ),
      purchaseOrders: s.purchaseOrders.map((p) =>
        p.id === poId
          ? {
              ...p,
              items: p.items.map((i) => (i.itemId === itemId ? { ...i, receivedQty: i.receivedQty + qty } : i)),
              status: p.items.every((i) => (i.itemId === itemId ? i.receivedQty + qty : i.receivedQty) >= i.qty)
                ? 'Fully Received'
                : 'Partially Received',
            }
          : p
      ),
      stockMovements: [
        ...s.stockMovements,
        {
          id: movementId,
          date: new Date().toISOString(),
          type: 'Stock In',
          itemId,
          qty,
          warehouse: product?.warehouse || 'WH-001',
          ref: poId,
          note: `GRN — ${product?.name} received @ ৳${landedUnitCost.toLocaleString()}/unit`,
        },
      ],
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId1,
          date: new Date().toISOString(),
          ref: poId,
          description: `Stock receipt — ${product?.name} (${qty} units)`,
          debit: { account: 'Inventory Asset', amount },
          credit: { account: `Accounts Payable — ${po.supplierId}`, amount },
        },
        {
          id: jeId2,
          date: new Date().toISOString(),
          ref: poId,
          description: `VAT Recoverable on GRN — ${poId} (${product?.name})`,
          debit: { account: 'VAT Recoverable', amount: vatAmount },
          credit: { account: `Accounts Payable — ${po.supplierId}`, amount: vatAmount },
        },
      ],
      auditLog: logAudit(s, `Received ${qty}× ${product?.name || itemId} on ${poId} (GRN ${movementId})`),
    });
    get().showToast(`${qty}× ${product?.name || itemId} received into stock & GL posted`);
  },

  allocateToProject: (itemId, qty, projectId) => {
    const s = get();
    const product = s.products.find((p) => p.id === itemId);
    if (!product || qty <= 0 || product.stock < qty) return;
    const project = s.projects.find((p) => p.id === projectId);
    if (!project) return;
    const cost = qty * product.unitCost;
    const movId = `SM-${String(s.stockMovements.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;

    const existingAlloc = project.allocatedItems.find((a) => a.itemId === itemId);
    const updatedAllocItems = existingAlloc
      ? project.allocatedItems.map((a) => (a.itemId === itemId ? { ...a, qty: a.qty + qty } : a))
      : [...project.allocatedItems, { itemId, qty, unitCost: product.unitCost }];

    set({
      products: s.products.map((p) => (p.id === itemId ? { ...p, stock: p.stock - qty } : p)),
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              allocatedItems: updatedAllocItems,
              materialCost: p.materialCost + cost,
            }
          : p
      ),
      stockMovements: [
        ...s.stockMovements,
        {
          id: movId,
          date: new Date().toISOString(),
          type: 'Allocation',
          itemId,
          qty,
          warehouse: product.warehouse,
          ref: projectId,
          note: `Allocated to ${project.name}`,
        },
      ],
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: projectId,
          description: `Material allocation — ${qty}× ${product.name} to ${projectId}`,
          debit: { account: `Project Material WIP — ${projectId}`, amount: cost },
          credit: { account: 'Inventory Asset', amount: cost },
        },
      ],
      auditLog: logAudit(s, `Allocated ${qty}× ${product.name} to ${projectId} (৳${cost.toLocaleString()})`),
    });
    get().showToast(`${qty}× ${product.name} allocated to ${project.name}`);
  },

  returnFromProject: (itemId, qty, projectId) => {
    const s = get();
    const product = s.products.find((p) => p.id === itemId);
    const project = s.projects.find((p) => p.id === projectId);
    if (!product || !project || qty <= 0) return;
    const alloc = project.allocatedItems.find((a) => a.itemId === itemId);
    if (!alloc || alloc.qty < qty) return;
    const cost = qty * alloc.unitCost;
    const movId = `SM-${String(s.stockMovements.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;

    set({
      products: s.products.map((p) => (p.id === itemId ? { ...p, stock: p.stock + qty } : p)),
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              allocatedItems: p.allocatedItems
                .map((a) => (a.itemId === itemId ? { ...a, qty: a.qty - qty } : a))
                .filter((a) => a.qty > 0),
              materialCost: Math.max(0, p.materialCost - cost),
            }
          : p
      ),
      stockMovements: [
        ...s.stockMovements,
        {
          id: movId,
          date: new Date().toISOString(),
          type: 'Return',
          itemId,
          qty,
          warehouse: product.warehouse,
          ref: projectId,
          note: `Return from ${project.name}`,
        },
      ],
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: projectId,
          description: `Material return — ${qty}× ${product.name} from ${projectId}`,
          debit: { account: 'Inventory Asset', amount: cost },
          credit: { account: `Project Material WIP — ${projectId}`, amount: cost },
        },
      ],
      auditLog: logAudit(s, `Returned ${qty}× ${product.name} from ${projectId} to ${product.warehouse}`),
    });
    get().showToast(`${qty}× ${product.name} returned from ${project.name}`);
  },

  // ═══ ACCOUNTING & FINANCE ═══
  addBankAccount: ({ name, accountNo, branch, type = 'Current', initialBalance = 0 }) => {
    const s = get();
    const id = `BNK-${String(s.bankAccounts.length + 1).padStart(3, '0')}`;
    const bal = Math.max(0, Number(initialBalance || 0));
    const newBank = { id, name, accountNo, branch, type, balance: bal };
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;

    set({
      bankAccounts: [...s.bankAccounts, newBank],
      bankTransactions:
        bal > 0
          ? [
              ...s.bankTransactions,
              {
                id: btId,
                date: new Date().toISOString(),
                bankId: id,
                type: 'Credit',
                amount: bal,
                description: `Opening initial balance — ${name}`,
                balance: bal,
              },
            ]
          : s.bankTransactions,
      journalEntries:
        bal > 0
          ? [
              ...s.journalEntries,
              {
                id: jeId,
                date: new Date().toISOString(),
                ref: id,
                description: `Bank opening balance — ${name} (${branch})`,
                debit: { account: name, amount: bal },
                credit: { account: 'Opening Balance Equity', amount: bal },
              },
            ]
          : s.journalEntries,
      auditLog: logAudit(s, `Added bank account ${id}: ${name} (Initial ৳${bal.toLocaleString()})`),
    });
    get().showToast(`Bank ${name} (${id}) added with ৳${bal.toLocaleString('en-IN')} initial balance`);
  },
  addCashVoucher: (voucher) => {
    const s = get();
    if (!voucher.note || !voucher.note.trim()) return;
    const id = `VCH-${String(s.cashVouchers.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    const newVoucher = { id, ...voucher, date: new Date().toISOString(), enteredBy: s.currentUser?.id || 'EMP-003' };
    const cashChange = voucher.type === 'Cash In' ? voucher.amount : -voucher.amount;

    set({
      cashVouchers: [newVoucher, ...s.cashVouchers],
      cashInHand: s.cashInHand + cashChange,
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: id,
          description: `${voucher.type} — ${voucher.note}`,
          debit: { account: voucher.type === 'Cash In' ? 'Cash in Hand' : voucher.category || 'Misc Expense', amount: voucher.amount },
          credit: { account: voucher.type === 'Cash In' ? voucher.category || 'Revenue' : 'Cash in Hand', amount: voucher.amount },
        },
      ],
      auditLog: logAudit(s, `Posted ${voucher.type} ${id}: ৳${voucher.amount.toLocaleString()}`),
    });
    get().showToast(`${voucher.type} ${id} recorded — ৳${voucher.amount.toLocaleString()}`);
  },

  addManagementFund: (fund) => {
    const s = get();
    const bank = s.bankAccounts.find((b) => b.id === fund.bankId);
    if (!bank || fund.amount <= 0) return;
    const mfId = `MF-${String(s.managementFunds.length + 1).padStart(3, '0')}`;
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    const newFund = { id: mfId, date: new Date().toISOString(), ...fund };
    set({
      managementFunds: [newFund, ...s.managementFunds],
      bankAccounts: s.bankAccounts.map((b) => (b.id === fund.bankId ? { ...b, balance: b.balance + fund.amount } : b)),
      bankTransactions: [
        ...s.bankTransactions,
        {
          id: btId,
          date: new Date().toISOString(),
          bankId: fund.bankId,
          type: 'Credit',
          amount: fund.amount,
          description: `${fund.type}: ${fund.description}`,
          balance: bank.balance + fund.amount,
        },
      ],
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: mfId,
          description: `${fund.type} — ${fund.description}`,
          debit: { account: bank.name, amount: fund.amount },
          credit: { account: fund.type === 'Capital In' ? 'Owner Capital Equity' : 'Director Loan Payable', amount: fund.amount },
        },
      ],
      auditLog: logAudit(s, `Added management fund ${mfId} (৳${fund.amount.toLocaleString()}) into ${bank.name}`),
    });
    get().showToast(`Management fund ৳${fund.amount.toLocaleString()} credited to ${bank.name}`);
  },

  bankTransfer: (fromBankId, toBankId, amount, description) => {
    const s = get();
    if (fromBankId === toBankId || amount <= 0) return;
    const btId1 = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const btId2 = `BT-${String(s.bankTransactions.length + 2).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    const fromBank = s.bankAccounts.find((b) => b.id === fromBankId);
    const toBank = s.bankAccounts.find((b) => b.id === toBankId);
    if (!fromBank || !toBank || fromBank.balance < amount) return;

    set({
      bankAccounts: s.bankAccounts.map((b) => {
        if (b.id === fromBankId) return { ...b, balance: b.balance - amount };
        if (b.id === toBankId) return { ...b, balance: b.balance + amount };
        return b;
      }),
      bankTransactions: [
        ...s.bankTransactions,
        {
          id: btId1,
          date: new Date().toISOString(),
          bankId: fromBankId,
          type: 'Debit',
          amount,
          description: description || `Transfer to ${toBank.name}`,
          balance: fromBank.balance - amount,
        },
        {
          id: btId2,
          date: new Date().toISOString(),
          bankId: toBankId,
          type: 'Credit',
          amount,
          description: description || `Transfer from ${fromBank.name}`,
          balance: toBank.balance + amount,
        },
      ],
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: `${btId1}/${btId2}`,
          description: description || `Bank transfer: ${fromBank.name} → ${toBank.name}`,
          debit: { account: toBank.name, amount },
          credit: { account: fromBank.name, amount },
        },
      ],
      auditLog: logAudit(s, `Transferred ৳${amount.toLocaleString()} from ${fromBankId} to ${toBankId}`),
    });
    get().showToast(`৳${amount.toLocaleString()} transferred`);
  },

  submitBankTransferRequest: (fromBankId, toBankId, amount, description) => {
    const s = get();
    if (fromBankId === toBankId || amount <= 0) return;
    const fromBank = s.bankAccounts.find((b) => b.id === fromBankId);
    const toBank = s.bankAccounts.find((b) => b.id === toBankId);
    if (!fromBank || !toBank) return;
    if (fromBank.balance < amount) {
      get().showToast(`Insufficient balance in ${fromBank.name}`, 'error');
      return;
    }
    const trfId = `TRF-${String((s.bankTransferRequests?.length || 0) + 1).padStart(3, '0')}`;
    const newReq = {
      id: trfId,
      fromBankId,
      toBankId,
      amount: Number(amount),
      description: description || `Inter-bank transfer: ${fromBankId} → ${toBankId}`,
      requestedBy: s.currentUser?.id || 'EMP-002',
      date: new Date().toISOString(),
      status: 'Pending Approval',
      approvedBy: null,
    };
    set({
      bankTransferRequests: [newReq, ...(s.bankTransferRequests || [])],
      auditLog: logAudit(s, `Submitted inter-bank transfer ${trfId} (৳${Number(amount).toLocaleString()}: ${fromBankId} → ${toBankId}) for approval`),
    });
    get().showToast(`Transfer request ${trfId} sent to Approval Center`);
  },

  approveBankTransferRequest: (trfId) => {
    const s = get();
    const trf = (s.bankTransferRequests || []).find((r) => r.id === trfId);
    if (!trf || trf.status !== 'Pending Approval') return;
    const fromBank = s.bankAccounts.find((b) => b.id === trf.fromBankId);
    if (!fromBank || fromBank.balance < trf.amount) {
      get().showToast(`Insufficient balance in ${fromBank?.name || trf.fromBankId}`, 'error');
      return;
    }
    get().bankTransfer(trf.fromBankId, trf.toBankId, trf.amount, trf.description);
    set((curr) => ({
      bankTransferRequests: (curr.bankTransferRequests || []).map((r) =>
        r.id === trfId
          ? { ...r, status: 'Approved', approvedBy: curr.currentUser?.id || 'EMP-001', approvedAt: new Date().toISOString() }
          : r
      ),
    }));
  },

  rejectBankTransferRequest: (trfId) => {
    const s = get();
    set({
      bankTransferRequests: (s.bankTransferRequests || []).map((r) =>
        r.id === trfId ? { ...r, status: 'Rejected', approvedBy: s.currentUser?.id || 'EMP-001' } : r
      ),
      auditLog: logAudit(s, `Rejected inter-bank transfer request ${trfId}`),
    });
    get().showToast(`Transfer request ${trfId} rejected`, 'info');
  },

  transferCashBank: (direction, bankId, amount, description = '') => {
    const s = get();
    const amt = Number(amount || 0);
    const bank = s.bankAccounts.find((b) => b.id === bankId);
    if (!bank || amt <= 0) return;
    const now = new Date().toISOString();
    const vchId = `VCH-${String(s.cashVouchers.length + 1).padStart(3, '0')}`;
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;

    if (direction === 'cash_to_bank') {
      if (s.cashInHand < amt) {
        get().showToast(`Insufficient Cash in Hand (Avail: ৳${s.cashInHand.toLocaleString('en-IN')})`, 'error');
        return;
      }
      const note = description.trim() || `Cash deposited into ${bank.name.split('—')[0].trim()} (${bank.id})`;
      set({
        cashInHand: s.cashInHand - amt,
        bankAccounts: s.bankAccounts.map((b) => (b.id === bankId ? { ...b, balance: b.balance + amt } : b)),
        cashVouchers: [
          {
            id: vchId,
            type: 'Cash Out',
            date: now,
            amount: amt,
            note,
            enteredBy: s.currentUser?.id || 'EMP-003',
            category: 'Bank Deposit',
          },
          ...s.cashVouchers,
        ],
        bankTransactions: [
          ...s.bankTransactions,
          {
            id: btId,
            date: now,
            bankId,
            type: 'Credit',
            amount: amt,
            description: note,
            balance: bank.balance + amt,
          },
        ],
        journalEntries: [
          ...s.journalEntries,
          {
            id: jeId,
            date: now,
            ref: `${vchId}/${btId}`,
            description: note,
            debit: { account: bank.name, amount: amt },
            credit: { account: 'Cash in Hand', amount: amt },
          },
        ],
        auditLog: logAudit(s, `Transferred ৳${amt.toLocaleString()} from Cash in Hand to ${bankId}`),
      });
      get().showToast(`Deposited ৳${amt.toLocaleString('en-IN')} from Cash in Hand to ${bank.id}`);
    } else {
      if (bank.balance < amt) {
        get().showToast(`Insufficient balance in ${bank.name}`, 'error');
        return;
      }
      const note = description.trim() || `Cash withdrawn from ${bank.name.split('—')[0].trim()} (${bank.id})`;
      set({
        cashInHand: s.cashInHand + amt,
        bankAccounts: s.bankAccounts.map((b) => (b.id === bankId ? { ...b, balance: b.balance - amt } : b)),
        cashVouchers: [
          {
            id: vchId,
            type: 'Cash In',
            date: now,
            amount: amt,
            note,
            enteredBy: s.currentUser?.id || 'EMP-003',
            category: 'Bank Withdrawal',
          },
          ...s.cashVouchers,
        ],
        bankTransactions: [
          ...s.bankTransactions,
          {
            id: btId,
            date: now,
            bankId,
            type: 'Debit',
            amount: amt,
            description: note,
            balance: bank.balance - amt,
          },
        ],
        journalEntries: [
          ...s.journalEntries,
          {
            id: jeId,
            date: now,
            ref: `${btId}/${vchId}`,
            description: note,
            debit: { account: 'Cash in Hand', amount: amt },
            credit: { account: bank.name, amount: amt },
          },
        ],
        auditLog: logAudit(s, `Withdrew ৳${amt.toLocaleString()} from ${bankId} to Cash in Hand`),
      });
      get().showToast(`Withdrew ৳${amt.toLocaleString('en-IN')} from ${bank.id} to Cash in Hand`);
    }
  },

  paySupplier: (supplierId, amount, bankId, poId = null) => {
    const s = get();
    const supplier = s.suppliers.find((sp) => sp.id === supplierId);
    const bank = s.bankAccounts.find((b) => b.id === bankId);
    if (!supplier || !bank || amount <= 0) return;
    if (bank.balance < amount) {
      get().showToast(`Insufficient balance in ${bank.name}`, 'error');
      return;
    }
    if (poId) {
      const targetPo = s.purchaseOrders.find((p) => p.id === poId);
      if (targetPo && amount > targetPo.dueAmount) {
        get().showToast(`Amount exceeds ${poId} due (৳${targetPo.dueAmount.toLocaleString()})`, 'error');
        return;
      }
    }
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;

    set({
      suppliers: s.suppliers.map((sp) =>
        sp.id === supplierId
          ? {
              ...sp,
              outstanding: Math.max(0, sp.outstanding - amount),
              whatsappStatus: sp.outstanding - amount <= 0 ? 'Dispatched' : sp.whatsappStatus,
            }
          : sp
      ),
      purchaseOrders: poId
        ? s.purchaseOrders.map((p) => {
            if (p.id !== poId) return p;
            const newPaid = p.paidAmount + amount;
            const newDue = Math.max(0, p.total - newPaid);
            return {
              ...p,
              paidAmount: newPaid,
              dueAmount: newDue,
              paymentStatus: newDue === 0 ? 'Paid' : 'Partial',
            };
          })
        : s.purchaseOrders,
      bankAccounts: s.bankAccounts.map((b) => (b.id === bankId ? { ...b, balance: b.balance - amount } : b)),
      bankTransactions: [
        ...s.bankTransactions,
        {
          id: btId,
          date: new Date().toISOString(),
          bankId,
          type: 'Debit',
          amount,
          description: `Payment to ${supplier.name}${poId ? ` (${poId})` : ''}`,
          balance: bank.balance - amount,
        },
      ],
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: poId || btId,
          description: `Supplier payment — ${supplier.name}`,
          debit: { account: `Accounts Payable — ${supplierId}`, amount },
          credit: { account: bank.name, amount },
        },
      ],
      auditLog: logAudit(s, `Paid ৳${amount.toLocaleString()} to ${supplier.name} from ${bankId}`),
    });
    get().showToast(`৳${amount.toLocaleString()} paid to ${supplier.name}`);
  },

  // ═══ CRM ═══
  addCrmClient: ({ name, industry = 'Manufacturing', contact = '', phone = '', email = '', address = 'Dhaka, Bangladesh', status = 'Active', equipmentInstalled = [] }) => {
    const s = get();
    const id = `CRM-${String(s.crmClients.length + 1).padStart(3, '0')}`;
    const newClient = {
      id,
      name: name.trim(),
      industry,
      contact: contact.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      activeProjects: [],
      totalContractValue: 0,
      equipmentInstalled,
      status,
    };
    set({
      crmClients: [newClient, ...s.crmClients],
      auditLog: logAudit(s, `Added corporate customer ${id}: ${newClient.name}`),
    });
    get().showToast(`Customer ${newClient.name} (${id}) added`);
    return id;
  },

  // ═══ PROJECTS ═══
  createProject: (proj) => {
    const s = get();
    const id = `PRJ-${String(s.projects.length + 1).padStart(3, '0')}`;
    const newProj = {
      id,
      name: proj.name,
      client: proj.client,
      location: proj.location,
      status: 'Planning',
      priority: proj.priority || 'Medium',
      startDate: new Date().toISOString(),
      endDate: proj.endDate || new Date(Date.now() + 120 * 86400000).toISOString(),
      progress: 0,
      contractValue: Number(proj.contractValue || 0),
      budgetValue: Number(proj.budgetValue || 0),
      materialCost: 0,
      laborCost: 0,
      directExpenses: 0,
      managerId: proj.managerId || 'EMP-006',
      teamMembers: Array.from(new Set([proj.managerId || 'EMP-006', 'EMP-007'])),
      tasks: [
        {
          id: `TSK-${String(s.projects.reduce((sum, p) => sum + p.tasks.length, 0) + 1).padStart(3, '0')}`,
          title: 'Initial Site Survey & Engineering Spec',
          status: 'Pending',
          assignee: proj.managerId || 'EMP-006',
          dueDate: new Date(Date.now() + 14 * 86400000).toISOString(),
        },
      ],
      allocatedItems: [],
      fundRequests: [],
    };
    set({
      projects: [newProj, ...s.projects],
      auditLog: logAudit(s, `Created project ${id}: ${proj.name}`),
    });
    get().showToast(`Project ${id} created`);
  },

  addProjectTask: (projectId, { title, assignee, dueDate }) => {
    const s = get();
    const project = s.projects.find((p) => p.id === projectId);
    if (!project || !title?.trim()) return;
    const totalTasks = s.projects.reduce((sum, p) => sum + p.tasks.length, 0);
    const taskId = `TSK-${String(totalTasks + 1).padStart(3, '0')}`;
    const newTask = {
      id: taskId,
      title: title.trim(),
      status: 'Pending',
      assignee: assignee || null,
      dueDate: dueDate ? new Date(dueDate).toISOString() : new Date(Date.now() + 14 * 86400000).toISOString(),
    };
    const updatedProjects = s.projects.map((p) => {
      if (p.id !== projectId) return p;
      const tasks = [...p.tasks, newTask];
      const completed = tasks.filter((t) => t.status === 'Completed').length;
      const progress = Math.round((completed / tasks.length) * 100);
      return { ...p, tasks, progress };
    });
    set({
      projects: updatedProjects,
      auditLog: logAudit(s, `Added task ${taskId} ("${newTask.title}") to ${projectId}`),
    });
    get().showToast(`Task ${taskId} added to ${projectId}`);
  },

  addTeamMember: (projectId, empId) => {
    const s = get();
    const project = s.projects.find((p) => p.id === projectId);
    if (!project || !empId || project.teamMembers.includes(empId)) return;
    const emp = s.employees.find((e) => e.id === empId);
    set({
      projects: s.projects.map((p) =>
        p.id === projectId ? { ...p, teamMembers: [...p.teamMembers, empId] } : p
      ),
      auditLog: logAudit(s, `Added ${emp?.name || empId} to ${projectId} team`),
    });
    get().showToast(`${emp?.name || empId} added to project team`);
  },

  removeTeamMember: (projectId, empId) => {
    const s = get();
    const emp = s.employees.find((e) => e.id === empId);
    set({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? { ...p, teamMembers: p.teamMembers.filter((id) => id !== empId) }
          : p
      ),
      auditLog: logAudit(s, `Removed ${emp?.name || empId} from ${projectId} team`),
    });
    get().showToast(`${emp?.name || empId} removed from team`, 'info');
  },

  updateTaskStatus: (projectId, taskId, status) =>
    set((s) => {
      if (!projectId) {
        return {
          standaloneTasks: s.standaloneTasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
          auditLog: logAudit(s, `Updated standalone task ${taskId} → ${status}`),
        };
      }
      const updatedProjects = s.projects.map((p) => {
        if (p.id !== projectId) return p;
        const tasks = p.tasks.map((t) => (t.id === taskId ? { ...t, status } : t));
        const completed = tasks.filter((t) => t.status === 'Completed').length;
        const progress = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : p.progress;
        return { ...p, tasks, progress };
      });
      const act = {
        id: `ACT-${String(s.projectActivities.length + 1).padStart(3, '0')}`,
        projectId,
        actorId: s.currentUser?.id || 'EMP-001',
        time: new Date().toISOString(),
        type: 'task',
        text: `Marked task ${taskId} as ${status}`,
      };
      return {
        projects: updatedProjects,
        projectActivities: [act, ...s.projectActivities],
        auditLog: logAudit(s, `Updated task ${taskId} (${projectId}) → ${status}`),
      };
    }),

  addTask: ({ title, description = '', deadline, priority = 'Medium', projectId = null, assignee = null }) => {
    const s = get();
    if (!title?.trim()) return;
    if (projectId) {
      const totalTasks = s.projects.reduce((sum, p) => sum + p.tasks.length, 0) + s.standaloneTasks.length;
      const taskId = `TSK-${String(totalTasks + 1).padStart(3, '0')}`;
      const newTask = {
        id: taskId,
        title: title.trim(),
        description: description.trim(),
        priority,
        status: 'Pending',
        assignee: assignee || null,
        dueDate: deadline ? new Date(deadline).toISOString() : new Date(Date.now() + 14 * 86400000).toISOString(),
      };
      const act = {
        id: `ACT-${String(s.projectActivities.length + 1).padStart(3, '0')}`,
        projectId,
        actorId: s.currentUser?.id || 'EMP-001',
        time: new Date().toISOString(),
        type: 'task',
        text: `Created & assigned task ${taskId}: "${newTask.title}"`,
      };
      set({
        projects: s.projects.map((p) => {
          if (p.id !== projectId) return p;
          const tasks = [...p.tasks, newTask];
          const completed = tasks.filter((t) => t.status === 'Completed').length;
          return { ...p, tasks, progress: Math.round((completed / tasks.length) * 100) };
        }),
        projectActivities: [act, ...s.projectActivities],
        auditLog: logAudit(s, `Assigned task ${taskId} on ${projectId} to ${assignee || 'Unassigned'}`),
      });
      get().showToast(`Task ${taskId} added to ${projectId}`);
    } else {
      const totalTasks = s.projects.reduce((sum, p) => sum + p.tasks.length, 0) + s.standaloneTasks.length;
      const taskId = `TSK-${String(totalTasks + 1).padStart(3, '0')}`;
      const newTask = {
        id: taskId,
        projectId: null,
        title: title.trim(),
        description: description.trim(),
        priority,
        status: 'Pending',
        assignee: assignee || null,
        dueDate: deadline ? new Date(deadline).toISOString() : new Date(Date.now() + 7 * 86400000).toISOString(),
      };
      set({
        standaloneTasks: [newTask, ...s.standaloneTasks],
        auditLog: logAudit(s, `Assigned standalone task ${taskId} ("${newTask.title}") to ${assignee || 'Unassigned'}`),
      });
      get().showToast(`Standalone task ${taskId} assigned`);
    }
  },

  submitFundRequest: (projectId, amount, reason, asDraft = false) => {
    const s = get();
    const project = s.projects.find((p) => p.id === projectId);
    if (!project || amount <= 0 || !reason?.trim()) return;
    const frId = `FR-${String(s.projects.reduce((sum, p) => sum + p.fundRequests.length, 0) + 1).padStart(3, '0')}`;
    const status = asDraft ? 'Draft' : 'Pending Approval';
    const act = {
      id: `ACT-${String(s.projectActivities.length + 1).padStart(3, '0')}`,
      projectId,
      actorId: s.currentUser?.id || 'EMP-006',
      time: new Date().toISOString(),
      type: 'fund',
      text: `${asDraft ? 'Saved draft' : 'Submitted'} fund request ${frId} (৳${Number(amount).toLocaleString()})`,
    };
    set({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              fundRequests: [
                ...p.fundRequests,
                {
                  id: frId,
                  amount: Number(amount),
                  reason: reason.trim(),
                  status,
                  date: new Date().toISOString(),
                  requestedBy: s.currentUser?.id || 'EMP-006',
                  approvedBy: null,
                  paidBankId: null,
                },
              ],
            }
          : p
      ),
      projectActivities: [act, ...s.projectActivities],
      auditLog: logAudit(s, `${status} fund request ${frId} for ${projectId} (৳${Number(amount).toLocaleString()})`),
    });
    get().showToast(`Fund request ${frId} — ${status}`);
  },

  submitDraftFundRequest: (projectId, frId) => {
    const s = get();
    set({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              fundRequests: p.fundRequests.map((f) =>
                f.id === frId && f.status === 'Draft' ? { ...f, status: 'Pending Approval' } : f
              ),
            }
          : p
      ),
      auditLog: logAudit(s, `Submitted draft fund request ${frId} for approval`),
    });
    get().showToast(`Fund request ${frId} sent for approval`);
  },

  approveFundRequest: (projectId, frId) => {
    const s = get();
    const project = s.projects.find((p) => p.id === projectId);
    if (!project) return;
    const fr = project.fundRequests.find((f) => f.id === frId);
    if (!fr || !['Pending', 'Pending Approval'].includes(fr.status)) return;
    const act = {
      id: `ACT-${String(s.projectActivities.length + 1).padStart(3, '0')}`,
      projectId,
      actorId: s.currentUser?.id || 'EMP-001',
      time: new Date().toISOString(),
      type: 'fund',
      text: `Approved fund request ${frId} (৳${fr.amount.toLocaleString()}) → Sent to Accounting`,
    };
    set({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              fundRequests: p.fundRequests.map((f) =>
                f.id === frId
                  ? { ...f, status: 'Sent to Accounting', approvedBy: s.currentUser?.id || 'EMP-001', approvedAt: new Date().toISOString() }
                  : f
              ),
            }
          : p
      ),
      projectActivities: [act, ...s.projectActivities],
      auditLog: logAudit(s, `Approved fund request ${frId} (${projectId}) → Sent to Accounting`),
    });
    get().showToast(`Fund request ${frId} approved & forwarded to Accounting`);
  },

  rejectFundRequest: (projectId, frId) => {
    const s = get();
    set({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              fundRequests: p.fundRequests.map((f) =>
                f.id === frId ? { ...f, status: 'Rejected', approvedBy: s.currentUser?.id || 'EMP-001' } : f
              ),
            }
          : p
      ),
      auditLog: logAudit(s, `Rejected fund request ${frId} (${projectId})`),
    });
    get().showToast(`Fund request ${frId} rejected`, 'info');
  },

  processFundPayment: (projectId, frId, bankId = 'BNK-001', targetStatus = 'Paid') => {
    const s = get();
    const project = s.projects.find((p) => p.id === projectId);
    if (!project) return;
    const fr = project.fundRequests.find((f) => f.id === frId);
    if (!fr) return;

    if (targetStatus === 'Processing Payment') {
      set({
        projects: s.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                fundRequests: p.fundRequests.map((f) =>
                  f.id === frId ? { ...f, status: 'Processing Payment', paidBankId: bankId } : f
                ),
              }
            : p
        ),
        auditLog: logAudit(s, `Accounting started payment processing for ${frId}`),
      });
      get().showToast(`${frId} marked as Processing Payment`, 'info');
      return;
    }

    const bank = s.bankAccounts.find((b) => b.id === bankId) || s.bankAccounts[0];
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const act = {
      id: `ACT-${String(s.projectActivities.length + 1).padStart(3, '0')}`,
      projectId,
      actorId: s.currentUser?.id || 'EMP-002',
      time: new Date().toISOString(),
      type: 'fund',
      text: `Paid fund request ${frId} (৳${fr.amount.toLocaleString()}) via ${bank.id}`,
    };

    set({
      projects: s.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              directExpenses: p.directExpenses + fr.amount,
              fundRequests: p.fundRequests.map((f) =>
                f.id === frId
                  ? { ...f, status: 'Paid', paidBankId: bank.id, paidAt: new Date().toISOString() }
                  : f
              ),
            }
          : p
      ),
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: frId,
          description: `Project fund paid — ${project.name}: ${fr.reason}`,
          debit: { account: `Project Expenses — ${projectId}`, amount: fr.amount },
          credit: { account: bank.name, amount: fr.amount },
        },
      ],
      bankAccounts: s.bankAccounts.map((b) => (b.id === bank.id ? { ...b, balance: b.balance - fr.amount } : b)),
      bankTransactions: [
        ...s.bankTransactions,
        {
          id: btId,
          date: new Date().toISOString(),
          bankId: bank.id,
          type: 'Debit',
          amount: fr.amount,
          description: `Project fund disbursement — ${frId} (${projectId})`,
          balance: bank.balance - fr.amount,
        },
      ],
      projectActivities: [act, ...s.projectActivities],
      auditLog: logAudit(s, `Accounting paid ${frId} (৳${fr.amount.toLocaleString()}) from ${bank.id}`),
    });
    get().showToast(`Fund ${frId} paid from ${bank.id} & posted to GL`);
  },

  submitMaterialRequest: ({ projectId, itemId, qty, purpose }) => {
    const s = get();
    const prod = s.products.find((p) => p.id === itemId);
    if (!projectId || !prod || qty <= 0) return;
    const mrId = `MR-${String(s.materialRequests.length + 1).padStart(3, '0')}`;
    const newMr = {
      id: mrId,
      projectId,
      itemId,
      qty: Number(qty),
      issuedQty: 0,
      requestedBy: s.currentUser?.id || 'EMP-006',
      purpose: purpose?.trim() || 'Project site requirement',
      status: 'Pending Approval',
      date: new Date().toISOString(),
      approvedBy: null,
      issuedBy: null,
    };
    const act = {
      id: `ACT-${String(s.projectActivities.length + 1).padStart(3, '0')}`,
      projectId,
      actorId: s.currentUser?.id || 'EMP-006',
      time: new Date().toISOString(),
      type: 'material',
      text: `Requested ${qty}× ${prod.name} (${mrId})`,
    };
    set({
      materialRequests: [newMr, ...s.materialRequests],
      projectActivities: [act, ...s.projectActivities],
      auditLog: logAudit(s, `Submitted material request ${mrId}: ${qty}× ${prod.name} for ${projectId}`),
    });
    get().showToast(`Material request ${mrId} submitted for approval`);
  },

  approveMaterialRequest: (mrId) => {
    const s = get();
    const mr = s.materialRequests.find((m) => m.id === mrId);
    if (!mr || mr.status !== 'Pending Approval') return;
    const act = {
      id: `ACT-${String(s.projectActivities.length + 1).padStart(3, '0')}`,
      projectId: mr.projectId,
      actorId: s.currentUser?.id || 'EMP-001',
      time: new Date().toISOString(),
      type: 'material',
      text: `Approved material request ${mrId} → Ready for Warehouse issue`,
    };
    set({
      materialRequests: s.materialRequests.map((m) =>
        m.id === mrId ? { ...m, status: 'Approved', approvedBy: s.currentUser?.id || 'EMP-001' } : m
      ),
      projectActivities: [act, ...s.projectActivities],
      auditLog: logAudit(s, `Approved material request ${mrId}`),
    });
    get().showToast(`Material request ${mrId} approved — sent to Warehouse`);
  },

  rejectMaterialRequest: (mrId) => {
    const s = get();
    set({
      materialRequests: s.materialRequests.map((m) =>
        m.id === mrId ? { ...m, status: 'Rejected', approvedBy: s.currentUser?.id || 'EMP-001' } : m
      ),
      auditLog: logAudit(s, `Rejected material request ${mrId}`),
    });
    get().showToast(`Material request ${mrId} rejected`, 'info');
  },

  issueMaterialRequest: (mrId) => {
    const s = get();
    const mr = s.materialRequests.find((m) => m.id === mrId);
    if (!mr || mr.status !== 'Approved') return;
    const prod = s.products.find((p) => p.id === mr.itemId);
    if (!prod || prod.stock < mr.qty) {
      get().showToast(`Insufficient stock for ${prod?.name || mr.itemId} (Avail: ${prod?.stock || 0})`, 'error');
      return;
    }
    get().allocateToProject(mr.itemId, mr.qty, mr.projectId);
    set((curr) => ({
      materialRequests: curr.materialRequests.map((m) =>
        m.id === mrId
          ? { ...m, status: 'Issued', issuedQty: m.qty, issuedBy: curr.currentUser?.id || 'EMP-005' }
          : m
      ),
      projectActivities: [
        {
          id: `ACT-${String(curr.projectActivities.length + 1).padStart(3, '0')}`,
          projectId: mr.projectId,
          actorId: curr.currentUser?.id || 'EMP-005',
          time: new Date().toISOString(),
          type: 'material',
          text: `Issued ${mr.qty}× ${prod.name} (${mrId}) from ${prod.warehouse}`,
        },
        ...curr.projectActivities,
      ],
    }));
  },

  logFieldVisit: ({ empId, projectId, site, summary, outcome }) => {
    const s = get();
    const fvId = `FV-${String(s.fieldVisits.length + 1).padStart(3, '0')}`;
    const visit = {
      id: fvId,
      empId: empId || s.currentUser?.id || 'EMP-007',
      projectId,
      site: site || 'Client Site',
      date: new Date().toISOString(),
      summary,
      outcome: outcome || 'Completed',
    };
    set({
      fieldVisits: [visit, ...s.fieldVisits],
      projectActivities: projectId
        ? [
            {
              id: `ACT-${String(s.projectActivities.length + 1).padStart(3, '0')}`,
              projectId,
              actorId: visit.empId,
              time: visit.date,
              type: 'visit',
              text: `Field visit (${site}): ${summary}`,
            },
            ...s.projectActivities,
          ]
        : s.projectActivities,
      auditLog: logAudit(s, `Logged field visit ${fvId} at ${site}`),
    });
    get().showToast(`Field visit ${fvId} recorded`);
  },

  // ═══ SUPPORT ═══
  createTicket: (ticket) => {
    const s = get();
    const id = `TKT-${String(s.supportTickets.length + 1).padStart(3, '0')}`;
    set({
      supportTickets: [{ id, ...ticket, date: new Date().toISOString(), status: 'Open' }, ...s.supportTickets],
      auditLog: logAudit(s, `Created ${ticket.channel} ticket ${id}: ${ticket.subject}`),
    });
    get().showToast(`Ticket ${id} created`);
  },
  updateTicketStatus: (ticketId, status) =>
    set((s) => ({
      supportTickets: s.supportTickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
      auditLog: logAudit(s, `Updated ticket ${ticketId} → ${status}`),
    })),

  // ═══ HRM ═══
  submitLeave: (empId, leaveType, days, reason, startDate = '2026-11-27', endDate = '2026-11-27') => {
    const s = get();
    const lrId = `LR-${String(s.leaveRequests.length + 1).padStart(3, '0')}`;
    const newReq = {
      id: lrId,
      empId,
      leaveType,
      days: Number(days),
      startDate,
      endDate,
      reason,
      status: 'Pending',
      date: new Date().toISOString(),
    };
    set({
      leaveRequests: [newReq, ...s.leaveRequests],
      auditLog: logAudit(s, `Submitted leave request ${lrId} (${startDate} to ${endDate}, ${days}d ${leaveType}) for ${empId}`),
    });
    get().showToast(`Leave request ${lrId} submitted (${startDate} → ${endDate})`);
  },
  approveLeaveRequest: (lrId, decision = 'Approved') => {
    const s = get();
    const req = s.leaveRequests.find((r) => r.id === lrId);
    if (!req || req.status !== 'Pending') return;
    set({
      leaveRequests: s.leaveRequests.map((r) => (r.id === lrId ? { ...r, status: decision } : r)),
      employees:
        decision === 'Approved'
          ? s.employees.map((e) =>
              e.id === req.empId
                ? { ...e, leaveBalance: { ...e.leaveBalance, [req.leaveType]: Math.max(0, e.leaveBalance[req.leaveType] - req.days) } }
                : e
            )
          : s.employees,
      auditLog: logAudit(s, `${decision} leave request ${lrId} for ${req.empId}`),
    });
    get().showToast(`Leave ${lrId} ${decision.toLowerCase()}`);
  },
  approvePayroll: () => {
    const s = get();
    if (s.payrollSummary.status === 'Paid') return;
    const bank = s.bankAccounts.find((b) => b.id === s.payrollSummary.paidVia);
    const amount = s.payrollSummary.totalNet;
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    set({
      payrollSummary: { ...s.payrollSummary, status: 'Paid' },
      bankAccounts: bank
        ? s.bankAccounts.map((b) => (b.id === bank.id ? { ...b, balance: b.balance - amount } : b))
        : s.bankAccounts,
      bankTransactions: bank
        ? [
            ...s.bankTransactions,
            {
              id: btId,
              date: new Date().toISOString(),
              bankId: bank.id,
              type: 'Debit',
              amount,
              description: `${s.payrollSummary.month} Payroll Disbursement (60 Staff)`,
              balance: bank.balance - amount,
            },
          ]
        : s.bankTransactions,
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: new Date().toISOString(),
          ref: 'PAYROLL-NOV',
          description: `${s.payrollSummary.month} net payroll disbursement`,
          debit: { account: 'Salary & Wages Payable', amount },
          credit: { account: bank ? bank.name : 'Eastern Bank (BNK-003)', amount },
        },
      ],
      auditLog: logAudit(s, `Approved & disbursed ${s.payrollSummary.month} payroll (৳${amount.toLocaleString()})`),
    });
    get().showToast(`Payroll disbursed — ৳${amount.toLocaleString()} via ${bank?.name || 'BNK-003'}`);
  },

  addEmployee: (data) => {
    const s = get();
    const id = `EMP-${String(s.employees.length + 1).padStart(3, '0')}`;
    const avatar = data.name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const baseSalary = Number(data.baseSalary || 0);
    const payType = data.payType || 'monthly';
    const monthlyGross =
      payType === 'daily' ? baseSalary * 24 : payType === 'hourly' ? baseSalary * 192 : baseSalary;
    const taxRate =
      data.taxRate !== undefined && data.taxRate !== ''
        ? Number(data.taxRate)
        : getAutoTaxRate(monthlyGross);

    const newEmp = {
      id,
      name: data.name.trim(),
      gender: data.gender || 'M',
      role: data.role || 'EMP',
      phone: data.phone || '+880 1700-000000',
      email: data.email || `${data.name.trim().split(' ')[0].toLowerCase()}@shaheen.com.bd`,
      department: data.department || 'Operations',
      designation: data.designation || 'Staff',
      avatar: avatar || 'EM',
      payType,
      baseSalary,
      taxRate,
      paymentMethod: data.paymentMethod || 'Bank',
      joinDate: data.joinDate ? new Date(data.joinDate).toISOString() : new Date().toISOString(),
      leaveBalance: { annual: 12, sick: 10, casual: 5 },
      bankAccount: data.paymentMethod === 'Cash' ? 'Cash' : data.bankAccount || `DBBL-${String(2000 + s.employees.length + 1).padStart(6, '0')}`,
      attendanceToday: 'present',
      biometricId: `BIO-${String(s.employees.length + 1).padStart(3, '0')}`,
    };

    const newAtt = {
      empId: id,
      date: '2026-11-26',
      biometricIn: '08:55',
      biometricOut: '17:05',
      mobileCheckIn: null,
      status: 'present',
    };

    set({
      employees: [newEmp, ...s.employees],
      attendance: [newAtt, ...s.attendance],
      auditLog: logAudit(s, `Added employee ${newEmp.name} (${id}) — ${newEmp.paymentMethod}, Salary: ৳${baseSalary.toLocaleString()}, Tax: ${taxRate}%`),
    });
    get().showToast(`Employee ${newEmp.name} (${id}) added`);
    return id;
  },

  updateEmployee: (empId, data) => {
    const s = get();
    const existing = s.employees.find((e) => e.id === empId);
    if (!existing) return;
    const nextName = (data.name ?? existing.name).trim();
    const avatar =
      nextName
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || existing.avatar;
    const payType = data.payType ?? existing.payType;
    const baseSalary = data.baseSalary !== undefined ? Number(data.baseSalary) : existing.baseSalary;
    const monthlyGross =
      payType === 'daily' ? baseSalary * 24 : payType === 'hourly' ? baseSalary * 192 : baseSalary;
    const taxRate =
      data.taxRate !== undefined && data.taxRate !== ''
        ? Number(data.taxRate)
        : existing.taxRate ?? getAutoTaxRate(monthlyGross);
    const paymentMethod = data.paymentMethod ?? existing.paymentMethod ?? 'Bank';
    const bankAccount =
      paymentMethod === 'Cash'
        ? 'Cash'
        : data.bankAccount && data.bankAccount !== 'Cash'
        ? data.bankAccount
        : existing.bankAccount && existing.bankAccount !== 'Cash'
        ? existing.bankAccount
        : `DBBL-${String(2000 + s.employees.length + 1).padStart(6, '0')}`;

    const updatedEmp = {
      ...existing,
      name: nextName,
      avatar,
      gender: data.gender ?? existing.gender,
      role: data.role ?? existing.role,
      phone: data.phone ?? existing.phone,
      email: data.email ?? existing.email,
      department: data.department ?? existing.department,
      designation: data.designation ?? existing.designation,
      payType,
      baseSalary,
      taxRate,
      paymentMethod,
      bankAccount,
      joinDate: data.joinDate ? new Date(data.joinDate).toISOString() : existing.joinDate,
    };

    set({
      employees: s.employees.map((e) => (e.id === empId ? updatedEmp : e)),
      currentUser: s.currentUser?.id === empId ? { ...s.currentUser, name: nextName, role: updatedEmp.role, designation: updatedEmp.designation, department: updatedEmp.department } : s.currentUser,
      auditLog: logAudit(s, `Updated employee profile ${updatedEmp.name} (${empId}) — ${paymentMethod}, Salary: ৳${baseSalary.toLocaleString()}`),
    });
    get().showToast(`Updated ${updatedEmp.name}'s details`);
  },

  applySalaryIncrement: (empId, { mode = 'amount', value, effectiveDate, reason, newDesignation }) => {
    const s = get();
    const emp = s.employees.find((e) => e.id === empId);
    if (!emp) return;
    const oldSalary = Number(emp.baseSalary || 0);
    const numVal = Number(value || 0);
    if (numVal <= 0) {
      get().showToast('Increment value must be greater than 0', 'error');
      return;
    }
    const incrementAmount =
      mode === 'percent' ? Math.round((oldSalary * numVal) / 100) : Math.round(numVal);
    const newSalary = oldSalary + incrementAmount;
    const incrementPercent = oldSalary > 0 ? Number(((incrementAmount / oldSalary) * 100).toFixed(2)) : 0;

    const nextMonthlyGross =
      emp.payType === 'daily' ? newSalary * 24 : emp.payType === 'hourly' ? newSalary * 192 : newSalary;
    const nextTaxRate = getAutoTaxRate(nextMonthlyGross);
    const nextDesignation = newDesignation && newDesignation.trim() ? newDesignation.trim() : emp.designation;

    const entry = {
      id: `INC-${String((emp.incrementHistory?.length || 0) + 1).padStart(3, '0')}`,
      date: new Date().toISOString(),
      effectiveDate: effectiveDate || new Date().toISOString().slice(0, 10),
      oldSalary,
      newSalary,
      incrementAmount,
      incrementPercent,
      payType: emp.payType,
      oldDesignation: emp.designation,
      newDesignation: nextDesignation,
      reason: reason?.trim() || 'Performance & Annual Increment',
      approvedBy: s.currentUser?.name || 'System Admin',
    };

    set({
      employees: s.employees.map((e) =>
        e.id === empId
          ? {
              ...e,
              baseSalary: newSalary,
              taxRate: nextTaxRate,
              designation: nextDesignation,
              incrementHistory: [entry, ...(e.incrementHistory || [])],
            }
          : e
      ),
      auditLog: logAudit(
        s,
        `Salary increment for ${emp.name} (${empId}): ৳${oldSalary.toLocaleString()} → ৳${newSalary.toLocaleString()} (+${incrementPercent}%)`
      ),
    });
    get().showToast(
      `Increment applied: ${emp.name} (৳${oldSalary.toLocaleString('en-IN')} → ৳${newSalary.toLocaleString('en-IN')})`
    );
  },

  switchPayrollItemMethod: (monthKey, empId, nextMethod) => {
    const s = get();
    const run = (s.payrollRuns || []).find((r) => r.monthKey === monthKey);
    if (!run) return;
    set({
      payrollRuns: s.payrollRuns.map((r) =>
        r.monthKey === monthKey
          ? {
              ...r,
              items: r.items.map((it) =>
                it.empId === empId ? { ...it, paymentMethod: nextMethod } : it
              ),
            }
          : r
      ),
      employees: s.employees.map((e) =>
        e.id === empId
          ? {
              ...e,
              paymentMethod: nextMethod,
              bankAccount:
                nextMethod === 'Cash'
                  ? 'Cash'
                  : e.bankAccount === 'Cash'
                  ? `DBBL-${String(2000 + s.employees.length).padStart(6, '0')}`
                  : e.bankAccount,
            }
          : e
      ),
      auditLog: logAudit(s, `Switched ${empId} payout method to ${nextMethod} for ${run.monthLabel}`),
    });
    get().showToast(`Switched ${empId} to ${nextMethod} payroll`, 'info');
  },

  payIndividualEmployee: (empId, { monthKey, amount, method = 'Cash', bankId, note }) => {
    const s = get();
    const emp = s.employees.find((e) => e.id === empId);
    const amt = Number(amount || 0);
    if (!emp || amt <= 0) return;

    const now = new Date().toISOString();
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;

    if (method === 'Cash') {
      if (s.cashInHand < amt) {
        get().showToast(`Insufficient Cash in Hand (Avail: ৳${s.cashInHand.toLocaleString('en-IN')})`, 'error');
        return;
      }
      const vchId = `VCH-${String(s.cashVouchers.length + 1).padStart(3, '0')}`;
      set({
        cashInHand: s.cashInHand - amt,
        cashVouchers: [
          {
            id: vchId,
            type: 'Cash Out',
            date: now,
            amount: amt,
            note: note || `Salary payment to ${emp.name} (${empId}) — ${monthKey || 'Direct'}`,
            enteredBy: s.currentUser?.id || 'EMP-003',
            category: 'Payroll (Cash)',
          },
          ...s.cashVouchers,
        ],
        journalEntries: [
          ...s.journalEntries,
          {
            id: jeId,
            date: now,
            ref: vchId,
            description: `Cash salary paid to ${emp.name} (${empId})`,
            debit: { account: 'Salary & Wages Expense', amount: amt },
            credit: { account: 'Cash in Hand', amount: amt },
          },
        ],
        payrollRuns: monthKey
          ? s.payrollRuns.map((r) =>
              r.monthKey === monthKey
                ? {
                    ...r,
                    items: r.items.map((it) =>
                      it.empId === empId
                        ? { ...it, paymentMethod: 'Cash', removed: false, individuallyPaid: true, paidVia: 'Cash', paidAt: now }
                        : it
                    ),
                  }
                : r
            )
          : s.payrollRuns,
        employees: s.employees.map((e) =>
          e.id === empId
            ? {
                ...e,
                directPayments: [
                  { id: vchId, date: now, monthKey: monthKey || 'Direct', amount: amt, method: 'Cash', note: note || 'Cash salary disbursement' },
                  ...(e.directPayments || []),
                ],
              }
            : e
        ),
        auditLog: logAudit(s, `Paid ৳${amt.toLocaleString()} salary via Cash to ${emp.name} (${empId})`),
      });
      get().showToast(`Paid ৳${amt.toLocaleString('en-IN')} via Cash to ${emp.name}`);
    } else {
      const bank = s.bankAccounts.find((b) => b.id === bankId);
      if (!bank || bank.balance < amt) {
        get().showToast(`Insufficient balance in ${bank?.name || bankId}`, 'error');
        return;
      }
      const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
      set({
        bankAccounts: s.bankAccounts.map((b) => (b.id === bankId ? { ...b, balance: b.balance - amt } : b)),
        bankTransactions: [
          ...s.bankTransactions,
          {
            id: btId,
            date: now,
            bankId,
            type: 'Debit',
            amount: amt,
            description: note || `Salary payment to ${emp.name} (${empId}) — ${monthKey || 'Direct'}`,
            balance: bank.balance - amt,
          },
        ],
        journalEntries: [
          ...s.journalEntries,
          {
            id: jeId,
            date: now,
            ref: btId,
            description: `Bank salary paid to ${emp.name} (${empId}) via ${bank.id}`,
            debit: { account: 'Salary & Wages Expense', amount: amt },
            credit: { account: bank.name, amount: amt },
          },
        ],
        payrollRuns: monthKey
          ? s.payrollRuns.map((r) =>
              r.monthKey === monthKey
                ? {
                    ...r,
                    items: r.items.map((it) =>
                      it.empId === empId
                        ? { ...it, paymentMethod: 'Bank', removed: false, individuallyPaid: true, paidVia: bankId, paidAt: now }
                        : it
                    ),
                  }
                : r
            )
          : s.payrollRuns,
        employees: s.employees.map((e) =>
          e.id === empId
            ? {
                ...e,
                directPayments: [
                  { id: btId, date: now, monthKey: monthKey || 'Direct', amount: amt, method: `Bank (${bankId})`, note: note || 'Bank salary disbursement' },
                  ...(e.directPayments || []),
                ],
              }
            : e
        ),
        auditLog: logAudit(s, `Paid ৳${amt.toLocaleString()} salary via ${bankId} to ${emp.name} (${empId})`),
      });
      get().showToast(`Paid ৳${amt.toLocaleString('en-IN')} via ${bank.id} to ${emp.name}`);
    }
  },

  createBonus: ({ title, scope = 'all', empId = '', department = '', mode = 'percent', value, monthKey, note = '' }) => {
    const s = get();
    const numVal = Number(value || 0);
    if (!title?.trim() || numVal <= 0 || !monthKey) return;
    const id = `BNS-${String((s.bonuses || []).length + 1).padStart(3, '0')}`;
    const newBonus = {
      id,
      title: title.trim(),
      scope,
      empId: scope === 'employee' ? empId : '',
      department: scope === 'department' ? department : '',
      mode,
      value: numVal,
      monthKey,
      note: note.trim(),
      createdAt: new Date().toISOString(),
      createdBy: s.currentUser?.name || 'Admin',
    };
    set({
      bonuses: [newBonus, ...(s.bonuses || [])],
      auditLog: logAudit(
        s,
        `Created bonus ${newBonus.title} (${mode === 'percent' ? `${numVal}%` : `৳${numVal.toLocaleString()}`}) for ${monthKey}`
      ),
    });
    get().showToast(`Bonus "${newBonus.title}" created for ${monthKey}`);
    return id;
  },

  deleteBonus: (bonusId) => {
    const s = get();
    const target = (s.bonuses || []).find((b) => b.id === bonusId);
    set({
      bonuses: (s.bonuses || []).filter((b) => b.id !== bonusId),
      auditLog: logAudit(s, `Deleted bonus ${target?.title || bonusId}`),
    });
    get().showToast(`Bonus removed`, 'info');
  },

  generateMonthlyPayroll: (monthKey, monthLabel) => {
    const s = get();
    const items = buildPayrollRunItems(s.employees, monthKey, s.attendance, s.leaveRequests, s.bonuses || []);
    const existing = (s.payrollRuns || []).find((r) => r.monthKey === monthKey);
    const totalGross = items.reduce((sum, it) => sum + it.gross, 0);
    const totalTax = items.reduce((sum, it) => sum + it.tax, 0);
    const totalNet = items.reduce((sum, it) => sum + it.net, 0);
    const totalMonthly = items.filter((i) => i.payType === 'monthly').reduce((sum, it) => sum + it.gross, 0);
    const totalDaily = items.filter((i) => i.payType === 'daily').reduce((sum, it) => sum + it.gross, 0);
    const totalHourly = items.filter((i) => i.payType === 'hourly').reduce((sum, it) => sum + it.gross, 0);

    const runObj = {
      id: `PR-${monthKey}`,
      monthKey,
      monthLabel,
      generatedAt: new Date().toISOString(),
      bankPaid: existing?.bankPaid || false,
      cashPaid: existing?.cashPaid || false,
      bankStatus: existing?.bankStatus || (existing?.bankPaid ? 'Paid' : 'Unpaid'),
      cashStatus: existing?.cashStatus || (existing?.cashPaid ? 'Paid' : 'Unpaid'),
      bankId: existing?.bankId || null,
      bankPaidAt: existing?.bankPaidAt || null,
      cashPaidAt: existing?.cashPaidAt || null,
      items,
    };

    const nextRuns = existing
      ? s.payrollRuns.map((r) => (r.monthKey === monthKey ? runObj : r))
      : [runObj, ...(s.payrollRuns || [])];

    set({
      payrollRuns: nextRuns,
      payrollSummary: {
        ...s.payrollSummary,
        month: monthLabel,
        totalMonthly,
        totalDaily,
        totalHourly,
        totalGross,
        totalDeductions: totalTax,
        totalNet,
        status: runObj.bankPaid && runObj.cashPaid ? 'Paid' : 'Pending Approval',
      },
      auditLog: logAudit(s, `Generated ${monthLabel} payroll for ${items.length} employees (Net: ৳${totalNet.toLocaleString()})`),
    });
    get().showToast(`Generated ${monthLabel} payroll (${items.length} staff)`);
  },

  payBankPayroll: (monthKey, bankId) => {
    const s = get();
    const run = (s.payrollRuns || []).find((r) => r.monthKey === monthKey);
    if (!run || run.bankPaid) return;
    const bankItems = run.items.filter((i) => !i.removed && i.paymentMethod === 'Bank');
    const amount = bankItems.reduce((sum, i) => sum + i.net, 0);
    if (amount <= 0) return;
    const bank = s.bankAccounts.find((b) => b.id === bankId);
    if (!bank || bank.balance < amount) {
      get().showToast(`Insufficient balance in ${bank?.name || bankId}`, 'error');
      return;
    }
    const btId = `BT-${String(s.bankTransactions.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    const now = new Date().toISOString();

    set({
      payrollRuns: s.payrollRuns.map((r) =>
        r.monthKey === monthKey ? { ...r, bankPaid: true, bankStatus: 'Paid', bankId, bankPaidAt: now } : r
      ),
      bankAccounts: s.bankAccounts.map((b) => (b.id === bankId ? { ...b, balance: b.balance - amount } : b)),
      bankTransactions: [
        ...s.bankTransactions,
        {
          id: btId,
          date: now,
          bankId,
          type: 'Debit',
          amount,
          description: `${run.monthLabel} Bank Payroll (${bankItems.length} staff)`,
          balance: bank.balance - amount,
        },
      ],
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: now,
          ref: run.id,
          description: `${run.monthLabel} Bank Payroll Disbursement (${bankItems.length} staff)`,
          debit: { account: 'Salary & Wages Expense', amount },
          credit: { account: bank.name, amount },
        },
      ],
      auditLog: logAudit(s, `Paid ${run.monthLabel} Bank Payroll (৳${amount.toLocaleString()}) from ${bankId}`),
    });
    get().showToast(`Bank Payroll paid — ৳${amount.toLocaleString('en-IN')} from ${bank.id}`);
  },

  payCashPayroll: (monthKey) => {
    const s = get();
    const run = (s.payrollRuns || []).find((r) => r.monthKey === monthKey);
    if (!run || run.cashPaid) return;
    const cashItems = run.items.filter((i) => !i.removed && i.paymentMethod === 'Cash');
    const amount = cashItems.reduce((sum, i) => sum + i.net, 0);
    if (amount <= 0) return;
    if (s.cashInHand < amount) {
      get().showToast(`Insufficient Accounting Cash in Hand (Avail: ৳${s.cashInHand.toLocaleString('en-IN')}, Need: ৳${amount.toLocaleString('en-IN')})`, 'error');
      return;
    }
    const vchId = `VCH-${String(s.cashVouchers.length + 1).padStart(3, '0')}`;
    const jeId = `JE-${String(s.journalEntries.length + 1).padStart(3, '0')}`;
    const now = new Date().toISOString();

    set({
      payrollRuns: s.payrollRuns.map((r) =>
        r.monthKey === monthKey ? { ...r, cashPaid: true, cashStatus: 'Paid', cashPaidAt: now } : r
      ),
      cashInHand: s.cashInHand - amount,
      cashVouchers: [
        {
          id: vchId,
          type: 'Cash Out',
          date: now,
          amount,
          note: `${run.monthLabel} Cash Payroll (${cashItems.length} staff)`,
          enteredBy: s.currentUser?.id || 'EMP-003',
          category: 'Payroll (Cash)',
        },
        ...s.cashVouchers,
      ],
      journalEntries: [
        ...s.journalEntries,
        {
          id: jeId,
          date: now,
          ref: vchId,
          description: `${run.monthLabel} Cash Payroll Disbursement (${cashItems.length} staff)`,
          debit: { account: 'Salary & Wages Expense', amount },
          credit: { account: 'Cash in Hand', amount },
        },
      ],
      auditLog: logAudit(s, `Paid ${run.monthLabel} Cash Payroll (৳${amount.toLocaleString()}) from Cash in Hand`),
    });
    get().showToast(`Cash Payroll paid — ৳${amount.toLocaleString('en-IN')} from Accounting Cash`);
  },

  removeEmployeeFromPayroll: (monthKey, empId) => {
    const s = get();
    const run = (s.payrollRuns || []).find((r) => r.monthKey === monthKey);
    if (!run) return;
    const target = run.items.find((i) => i.empId === empId);
    if (!target) return;
    set({
      payrollRuns: s.payrollRuns.map((r) =>
        r.monthKey === monthKey
          ? {
              ...r,
              items: r.items.map((i) => (i.empId === empId ? { ...i, removed: true } : i)),
            }
          : r
      ),
      auditLog: logAudit(s, `Removed ${target.name} (${empId}) from ${run.monthLabel} payroll (marked Due in profile)`),
    });
    get().showToast(`Removed ${target.name} from ${run.monthLabel} payroll — marked Due in profile`, 'info');
  },

  acceptCashSalary: (monthKey, empId) => {
    const s = get();
    const run = (s.payrollRuns || []).find((r) => r.monthKey === monthKey);
    if (!run || !run.cashPaid) return;
    const target = run.items.find((i) => i.empId === empId && !i.removed);
    if (!target) return;
    const now = new Date().toISOString();
    set({
      payrollRuns: s.payrollRuns.map((r) =>
        r.monthKey === monthKey
          ? {
              ...r,
              items: r.items.map((i) =>
                i.empId === empId ? { ...i, cashAccepted: true, cashAcceptedAt: now } : i
              ),
            }
          : r
      ),
      auditLog: logAudit(s, `${target.name} confirmed receipt of ৳${target.net.toLocaleString()} cash salary (${run.monthLabel})`),
    });
    get().showToast(`Confirmed receipt of ৳${target.net.toLocaleString('en-IN')} cash salary for ${run.monthLabel}`);
  },

  submitPayrollForApproval: (monthKey, payType, bankId = null) => {
    const s = get();
    const run = (s.payrollRuns || []).find((r) => r.monthKey === monthKey);
    if (!run) return;
    const activeItems = run.items.filter((i) => !i.removed && i.paymentMethod === payType);
    const amount = activeItems.reduce((sum, i) => sum + i.net, 0);
    if (amount <= 0) {
      get().showToast(`No active ${payType} employees in ${run.monthLabel}`, 'error');
      return;
    }
    if (payType === 'Bank') {
      const bank = s.bankAccounts.find((b) => b.id === bankId);
      if (!bank || bank.balance < amount) {
        get().showToast(`Insufficient balance in ${bank?.name || bankId}`, 'error');
        return;
      }
    } else if (s.cashInHand < amount) {
      get().showToast(`Insufficient Accounting Cash in Hand (Avail: ৳${s.cashInHand.toLocaleString('en-IN')})`, 'error');
      return;
    }

    const now = new Date().toISOString();
    set({
      payrollRuns: s.payrollRuns.map((r) =>
        r.monthKey === monthKey
          ? payType === 'Bank'
            ? {
                ...r,
                bankStatus: 'Pending MD Approval',
                bankId,
                bankRequestedBy: s.currentUser?.id || 'EMP-002',
                bankRequestedAt: now,
              }
            : {
                ...r,
                cashStatus: 'Pending MD Approval',
                cashRequestedBy: s.currentUser?.id || 'EMP-002',
                cashRequestedAt: now,
              }
          : r
      ),
      auditLog: logAudit(
        s,
        `Submitted ${run.monthLabel} ${payType} Payroll (৳${amount.toLocaleString()}, ${activeItems.length} staff) for MD approval`
      ),
    });
    get().showToast(`${run.monthLabel} ${payType} Payroll sent to MD for approval`);
  },

  rejectPayrollApproval: (monthKey, payType) => {
    const s = get();
    const run = (s.payrollRuns || []).find((r) => r.monthKey === monthKey);
    if (!run) return;
    set({
      payrollRuns: s.payrollRuns.map((r) =>
        r.monthKey === monthKey
          ? payType === 'Bank'
            ? { ...r, bankStatus: 'Rejected' }
            : { ...r, cashStatus: 'Rejected' }
          : r
      ),
      auditLog: logAudit(s, `MD rejected ${run.monthLabel} ${payType} Payroll`),
    });
    get().showToast(`${run.monthLabel} ${payType} Payroll rejected`, 'info');
  },

  // ═══ EMPLOYEE APP ═══
  checkIn: (empId, location) => {
    const s = get();
    const timeStr = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    set({
      attendance: s.attendance.map((a) =>
        a.empId === empId
          ? {
              ...a,
              mobileCheckIn: { time: timeStr, ...location },
              status: 'present',
            }
          : a
      ),
      employees: s.employees.map((e) => (e.id === empId ? { ...e, attendanceToday: 'present' } : e)),
      auditLog: logAudit(s, `Mobile GPS Check-In at ${location.site} (${timeStr})`),
    });
    get().showToast(`Checked in at ${location.site}`);
  },
  checkOut: (empId) => {
    const s = get();
    const timeStr = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    set({
      attendance: s.attendance.map((a) =>
        a.empId === empId
          ? {
              ...a,
              mobileCheckIn: a.mobileCheckIn ? { ...a.mobileCheckIn, checkOut: timeStr } : { time: timeStr, checkOut: timeStr, site: 'HQ Office', lat: 23.7461, lng: 90.3742 },
            }
          : a
      ),
      auditLog: logAudit(s, `Mobile GPS Check-Out (${timeStr})`),
    });
    get().showToast('Checked out successfully');
  },

  // ═══ ADMIN ROLES & PERMISSIONS ═══
  addRole: ({ id, label, color = '#2563EB', permissions = ['dashboard'] }) => {
    const s = get();
    const cleanId = id.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
    if (!cleanId || s.roles.some((r) => r.id === cleanId)) return;
    const newRole = { id: cleanId, label: label.trim() || cleanId, color };
    const newDemoUser = {
      id: `EMP-${String(900 + s.demoUsers.length)}`,
      name: `${newRole.label} User`,
      role: cleanId,
      phone: `+880 1799-${String(100000 + s.demoUsers.length).slice(0, 6)}`,
      email: `${cleanId.toLowerCase()}@shaheen.com.bd`,
      designation: newRole.label,
      avatar: cleanId.slice(0, 2),
      department: 'Custom Role',
    };
    set({
      roles: [...s.roles, newRole],
      demoUsers: [...s.demoUsers, newDemoUser],
      rolePermissions: { ...s.rolePermissions, [cleanId]: permissions },
      auditLog: logAudit(s, `Created new role ${cleanId} (${newRole.label}) with ${permissions.length} module(s)`),
    });
    get().showToast(`Role ${newRole.label} (${cleanId}) created`);
  },
  toggleRolePermission: (roleId, moduleKey) => {
    const s = get();
    const current = s.rolePermissions[roleId] || [];
    const exists = current.includes(moduleKey);
    const next = exists ? current.filter((m) => m !== moduleKey) : [...current, moduleKey];
    set({
      rolePermissions: { ...s.rolePermissions, [roleId]: next },
      auditLog: logAudit(s, `${exists ? 'Revoked' : 'Granted'} "${moduleKey}" access for role ${roleId}`),
    });
  },
  // ═══ RESET ═══
  updateApprovalWorkflow: (wfId, updates) => {
    const s = get();
    set({
      approvalWorkflows: s.approvalWorkflows.map((w) => (w.id === wfId ? { ...w, ...updates } : w)),
      auditLog: logAudit(s, `Updated approval workflow ${wfId}`),
    });
  },
  resetDemo: () => {
    set(getInitialState());
    set({ isLoggedIn: true, currentUser: DEMO_USERS[0], activePage: 'dashboard' });
    get().showToast('Demo data restored to initial state', 'info');
  },

  // ═══ COMPUTED HELPERS ═══
  getProjectFinancials: (projectId) => {
    const s = get();
    const p = s.projects.find((pr) => pr.id === projectId);
    if (!p) return null;

    // 1. Material Cost: allocated/issued items + approved material requests awaiting warehouse issue
    const allocatedCost = (p.allocatedItems || []).reduce((sum, a) => sum + a.qty * a.unitCost, 0);
    const approvedPendingIssueCost = (s.materialRequests || [])
      .filter((mr) => mr.projectId === projectId && mr.status === 'Approved')
      .reduce((sum, mr) => {
        const prod = s.products.find((pr) => pr.id === mr.itemId);
        const remainingQty = Math.max(0, (mr.qty || 0) - (mr.issuedQty || 0));
        return sum + remainingQty * (prod?.unitCost || 0);
      }, 0);
    const materialCost = allocatedCost + approvedPendingIssueCost;

    // 2. Manpower / Labor (Estimated): each assigned employee's monthly salary divided by # of projects they are assigned to
    const getMonthlySalary = (emp) => {
      if (!emp) return 0;
      if (emp.payType === 'daily') return (emp.baseSalary || 0) * 24;
      if (emp.payType === 'hourly') return (emp.baseSalary || 0) * 192;
      return emp.baseSalary || 0;
    };
    const isEmpOnProject = (proj, empId) =>
      proj.managerId === empId || (proj.teamMembers || []).includes(empId);

    const assignedEmpIds = Array.from(
      new Set([...(p.managerId ? [p.managerId] : []), ...(p.teamMembers || [])])
    );
    const manpowerBreakdown = assignedEmpIds
      .map((empId) => {
        const emp = s.employees.find((e) => e.id === empId);
        if (!emp) return null;
        const monthlySalary = getMonthlySalary(emp);
        const assignedProjects = s.projects
          .filter((proj) => isEmpOnProject(proj, empId))
          .map((proj) => ({ id: proj.id, name: proj.name }));
        const projectCount = Math.max(1, assignedProjects.length);
        const allocatedShare = Math.round(monthlySalary / projectCount);
        return {
          empId: emp.id,
          name: emp.name,
          designation: emp.designation,
          payType: emp.payType,
          baseSalary: emp.baseSalary,
          monthlySalary,
          projectCount,
          assignedProjects,
          allocatedShare,
          isLead: p.managerId === emp.id,
        };
      })
      .filter(Boolean);

    const laborCost = manpowerBreakdown.reduce((sum, m) => sum + m.allocatedShare, 0);

    // 3. Direct Expenses: sum of approved (and forwarded/processing/paid) fund requests
    const APPROVED_FUND_STATUSES = ['Approved', 'Sent to Accounting', 'Processing Payment', 'Paid'];
    const directExpenses = (p.fundRequests || [])
      .filter((fr) => APPROVED_FUND_STATUSES.includes(fr.status))
      .reduce((sum, fr) => sum + (Number(fr.amount) || 0), 0);

    const totalCost = materialCost + laborCost + directExpenses;
    const grossMargin = p.contractValue - totalCost;
    const marginPct = p.contractValue > 0 ? (grossMargin / p.contractValue) * 100 : 0;
    return {
      materialCost,
      totalCost,
      grossMargin,
      marginPct,
      contractValue: p.contractValue,
      budgetValue: p.budgetValue,
      laborCost,
      manpowerBreakdown,
      manpowerCount: manpowerBreakdown.length,
      directExpenses,
      progress: p.progress,
      budgetVariance: p.budgetValue - totalCost,
    };
  },

  getVisibleProjects: () => {
    const s = get();
    const user = s.currentUser;
    if (!user) return s.projects;
    if (['MD', 'ADMIN', 'FIN', 'PROC', 'WH', 'SALES'].includes(user.role)) return s.projects;
    return s.projects.filter(
      (p) =>
        p.managerId === user.id ||
        p.teamMembers.includes(user.id) ||
        p.tasks.some((t) => t.assignee === user.id)
    );
  },
  getAllTasks: () => {
    const s = get();
    const projectTasks = s.projects.flatMap((p) =>
      p.tasks.map((t) => ({
        ...t,
        projectId: p.id,
        projectName: p.name,
        location: p.location,
      }))
    );
    const standalone = s.standaloneTasks.map((t) => ({
      ...t,
      projectId: null,
      projectName: 'Standalone Team Task',
      location: 'HQ / General',
    }));
    return [...projectTasks, ...standalone];
  },
  getTotalBankBalance: () => get().bankAccounts.reduce((sum, b) => sum + b.balance, 0),
  getTotalPayable: () => get().suppliers.reduce((sum, s) => sum + s.outstanding, 0),
  getTotalProjectRevenue: () => get().projects.reduce((sum, p) => sum + p.contractValue, 0),
  getActiveProjectCount: () => get().projects.filter((p) => ['In Progress', 'Planning'].includes(p.status)).length,
  getPendingTickets: () => get().supportTickets.filter((t) => ['Open', 'In Progress'].includes(t.status)).length,
  getPendingFundRequests: () =>
    get().projects.reduce(
      (sum, p) => sum + p.fundRequests.filter((f) => ['Pending', 'Pending Approval'].includes(f.status)).length,
      0
    ),
  getLowStockItems: () => get().products.filter((p) => p.stock <= p.minStock),
}));
