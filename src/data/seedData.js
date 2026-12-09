// ─────────────────────────────────────────────────────────
// Shaheen Enterprises — Complete Relational Seed Data
// All IDs, amounts, and relationships are cross-referenced
// ─────────────────────────────────────────────────────────

// ═══ HELPERS ═══
const d = (s) => new Date(s).toISOString();
const today = '2026-11-26';

// ═══ ROLES ═══
export const ROLES = [
  { id: 'ADMIN', label: 'System Admin', color: '#0F172A' },
  { id: 'MD', label: 'Managing Director', color: '#7C3AED' },
  { id: 'FIN', label: 'Chief Accountant / Finance Manager', color: '#2563EB' },
  { id: 'CASH', label: 'Cashier', color: '#0891B2' },
  { id: 'PROC', label: 'Procurement Officer', color: '#059669' },
  { id: 'WH', label: 'Warehouse Manager', color: '#D97706' },
  { id: 'PM', label: 'Project Manager', color: '#DC2626' },
  { id: 'EMP', label: 'General Employee', color: '#71717A' },
  { id: 'SALES', label: 'Sales / HR / Support Lead', color: '#DB2777' },
];

// ═══ DEMO USERS (for quick role switching) ═══
export const DEMO_USERS = [
  { id: 'EMP-000', name: 'System Admin', role: 'ADMIN', phone: '+880 1700-000000', email: 'admin@shaheen.com.bd', designation: 'ERP Administrator', avatar: 'AD', department: 'Administration' },
  { id: 'EMP-001', name: 'Rafiqul Islam', role: 'MD', phone: '+880 1711-001001', email: 'rafiqul@shaheen.com.bd', designation: 'Managing Director', avatar: 'RI', department: 'Management' },
  { id: 'EMP-002', name: 'Nasreen Akhter', role: 'FIN', phone: '+880 1711-002002', email: 'nasreen@shaheen.com.bd', designation: 'Chief Accountant', avatar: 'NA', department: 'Finance' },
  { id: 'EMP-003', name: 'Kamal Hossain', role: 'CASH', phone: '+880 1711-003003', email: 'kamal@shaheen.com.bd', designation: 'Cashier', avatar: 'KH', department: 'Finance' },
  { id: 'EMP-004', name: 'Farhan Ahmed', role: 'PROC', phone: '+880 1711-004004', email: 'farhan@shaheen.com.bd', designation: 'Procurement Manager', avatar: 'FA', department: 'Procurement' },
  { id: 'EMP-005', name: 'Sharmin Sultana', role: 'WH', phone: '+880 1711-005005', email: 'sharmin@shaheen.com.bd', designation: 'Warehouse Manager', avatar: 'SS', department: 'Warehouse' },
  { id: 'EMP-006', name: 'Tanvir Rahman', role: 'PM', phone: '+880 1711-006006', email: 'tanvir@shaheen.com.bd', designation: 'Senior Project Manager', avatar: 'TR', department: 'Projects' },
  { id: 'EMP-007', name: 'Abdul Karim', role: 'EMP', phone: '+880 1711-007007', email: 'abdul@shaheen.com.bd', designation: 'Field Technician', avatar: 'AK', department: 'Operations' },
  { id: 'EMP-008', name: 'Farzana Haque', role: 'SALES', phone: '+880 1711-008008', email: 'farzana@shaheen.com.bd', designation: 'Sales & Support Lead', avatar: 'FH', department: 'Sales & Support' },
];

export function getAutoTaxRate(monthlyGross) {
  if (monthlyGross <= 30000) return 0;
  if (monthlyGross <= 50000) return 5;
  if (monthlyGross <= 80000) return 10;
  return 15;
}

export function getEmployeeDayRecord(emp, dateStr, todayAttendance = []) {
  if (dateStr === today) {
    const rec = todayAttendance.find((a) => a.empId === emp.id);
    if (rec) return rec;
    return {
      empId: emp.id,
      date: dateStr,
      biometricIn: emp.attendanceToday === 'absent' ? null : emp.attendanceToday === 'late' ? '09:18' : '08:55',
      biometricOut: emp.attendanceToday === 'absent' ? null : '17:08',
      mobileCheckIn: null,
      status: emp.attendanceToday || 'present',
    };
  }
  const parts = dateStr.split('-');
  const dayNum = Number(parts[2] || 1);
  const monthNum = Number(parts[1] || 11);
  const empNum = Number((emp.id || 'EMP-001').replace(/\D/g, '')) || 1;
  const dt = new Date(dateStr);
  const dow = dt.getDay();
  if (dow === 5) {
    return { empId: emp.id, date: dateStr, biometricIn: null, biometricOut: null, mobileCheckIn: null, status: 'weekend' };
  }
  const hash = (empNum * 7 + dayNum * 13 + monthNum * 3) % 20;
  const status = hash === 0 ? 'absent' : hash <= 2 ? 'late' : 'present';
  return {
    empId: emp.id,
    date: dateStr,
    biometricIn:
      status === 'absent'
        ? null
        : status === 'late'
        ? `09:${String(10 + (hash % 19)).padStart(2, '0')}`
        : `08:${String(45 + (hash % 15)).padStart(2, '0')}`,
    biometricOut: status === 'absent' ? null : `17:${String(5 + (empNum % 25)).padStart(2, '0')}`,
    mobileCheckIn:
      status !== 'absent' && (emp.role === 'EMP' || emp.role === 'PM')
        ? { time: status === 'late' ? '09:15' : '08:58', site: empNum % 2 === 0 ? 'Bogura Factory' : 'Uttara Tower Site' }
        : null,
    status,
  };
}

export function computeMonthlyAttendanceMetrics(emp, monthKey, todayAttendance = []) {
  const [yr, mo] = (monthKey || '2026-11').split('-').map(Number);
  const daysInMonth = new Date(yr, mo, 0).getDate();
  let daysWorked = 0;
  let absentDays = 0;
  let lateDays = 0;
  let workingDays = 0;
  let totalHours = 0;

  const toMins = (hhmm) => {
    if (!hhmm || !hhmm.includes(':')) return null;
    const [h, m] = hhmm.split(':').map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
  };

  for (let dNum = 1; dNum <= daysInMonth; dNum++) {
    const dateStr = `${yr}-${String(mo).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
    const rec = getEmployeeDayRecord(emp, dateStr, todayAttendance);
    if (rec.status === 'weekend') continue;
    workingDays += 1;
    if (rec.status === 'absent') {
      absentDays += 1;
      continue;
    }
    if (rec.status === 'late') lateDays += 1;
    const inM = toMins(rec.biometricIn || rec.mobileCheckIn?.time);
    const outM = toMins(rec.biometricOut);
    if (inM !== null) {
      daysWorked += 1;
      const hrs = outM !== null && outM > inM ? (outM - inM) / 60 : 8;
      totalHours += hrs;
    }
  }
  return {
    daysWorked,
    absentDays,
    lateDays,
    workingDays,
    totalHours: Math.round(totalHours * 10) / 10,
  };
}

// ═══ FULL EMPLOYEE DIRECTORY (~60 staff) ═══
export function generateEmployees() {
  const names = [
    ['Rafiqul Islam','M'],['Nasreen Akhter','F'],['Kamal Hossain','M'],['Farhan Ahmed','M'],['Sharmin Sultana','F'],
    ['Tanvir Rahman','M'],['Abdul Karim','M'],['Farzana Haque','F'],['Mizanur Rahman','M'],['Ayesha Siddiqua','F'],
    ['Shahidul Alam','M'],['Rumana Parveen','F'],['Jahangir Kabir','M'],['Nusrat Jahan','F'],['Habibur Rahman','M'],
    ['Salma Begum','F'],['Rezaul Hasan','M'],['Tahmina Akter','F'],['Monir Hossain','M'],['Sultana Razia','F'],
    ['Ashraful Islam','M'],['Fatema Khatun','F'],['Zahidul Islam','M'],['Nasima Begum','F'],['Alamin Sheikh','M'],
    ['Rashida Akter','F'],['Sohel Rana','M'],['Shirin Akter','F'],['Kamrul Hasan','M'],['Jesmin Ara','F'],
    ['Nurul Islam','M'],['Halima Khatun','F'],['Shakil Ahmed','M'],['Rebeka Sultana','F'],['Arifur Rahman','M'],
    ['Parveen Akhter','F'],['Mahbubur Rahman','M'],['Dilara Begum','F'],['Shafiqul Islam','M'],['Roksana Parvin','F'],
    ['Jewel Mia','M'],['Morsheda Begum','F'],['Imran Hossain','M'],['Sumaiya Islam','F'],['Belal Ahmed','M'],
    ['Nazma Akter','F'],['Robin Sheikh','M'],['Laboni Das','F'],['Sajjad Hossain','M'],['Bilkis Begum','F'],
    ['Ruhul Amin','M'],['Taslima Nasrin','F'],['Firoz Ahmed','M'],['Mariam Khatun','F'],['Zahir Uddin','M'],
    ['Saleha Begum','F'],['Iqbal Hossain','M'],['Shiuli Akter','F'],['Motiur Rahman','M'],['Kulsum Begum','F'],
  ];
  const depts = ['Management','Finance','Procurement','Warehouse','Projects','Operations','Sales & Support','HR','Technical'];
  const designations = [
    'Managing Director','Chief Accountant','Cashier','Procurement Manager','Warehouse Manager',
    'Senior Project Manager','Field Technician','Sales & Support Lead','HR Manager','Junior Accountant',
    'Procurement Officer','Storekeeper','Project Lead','Site Supervisor','HVAC Technician',
    'Electrical Technician','Mechanical Fitter','Welder','AC Installer','Duct Fabricator',
    'Compressor Specialist','Control Panel Technician','Safety Officer','Quality Inspector',
    'Driver','Office Assistant','IT Support','Marketing Executive','Customer Support Agent','IVR Operator',
  ];
  const payTypes = ['monthly','monthly','monthly','monthly','monthly','monthly','daily','monthly','monthly','monthly',
    'monthly','monthly','monthly','monthly','daily','daily','daily','daily','daily','daily',
    'daily','daily','monthly','monthly','monthly','monthly','monthly','monthly','monthly','hourly'];
  const baseSalaries = [150000,85000,35000,65000,55000,80000,900,60000,70000,40000,50000,32000,70000,45000,850,800,900,750,800,750,900,850,55000,50000,25000,22000,45000,42000,30000,250];

  return names.map(([name, gender], i) => {
    const id = `EMP-${String(i+1).padStart(3,'0')}`;
    const deptIdx = i < 8 ? i : (i % depts.length);
    const desIdx = i < designations.length ? i : (i % designations.length);
    const payIdx = i < payTypes.length ? i : (i % payTypes.length);
    const roleMap = { 0:'MD', 1:'FIN', 2:'CASH', 3:'PROC', 4:'WH', 5:'PM', 6:'EMP', 7:'SALES' };
    const payType = payTypes[payIdx];
    const baseSalary = baseSalaries[payIdx];
    const monthlyGross = payType === 'daily' ? baseSalary * 24 : payType === 'hourly' ? baseSalary * 192 : baseSalary;
    return {
      id,
      name,
      gender,
      role: i < 8 ? roleMap[i] : (i < 15 ? ['PM','EMP','WH','PROC','FIN','EMP','EMP'][i-8] : 'EMP'),
      phone: `+880 17${String(11+Math.floor(i/10)).padStart(2,'0')}-${String((i+1)*1001).padStart(6,'0')}`,
      email: `${name.split(' ')[0].toLowerCase()}@shaheen.com.bd`,
      department: depts[deptIdx],
      designation: designations[desIdx],
      avatar: name.split(' ').map(w=>w[0]).join('').slice(0,2),
      payType,
      baseSalary,
      taxRate: getAutoTaxRate(monthlyGross),
      paymentMethod: payType === 'monthly' ? 'Bank' : 'Cash',
      joinDate: d(`202${1+Math.floor(i/20)}-${String(1+(i%12)).padStart(2,'0')}-${String(1+(i%28)).padStart(2,'0')}`),
      leaveBalance: { annual: 12 - Math.floor(i%5), sick: 10 - Math.floor(i%3), casual: 5 - Math.floor(i%2) },
      bankAccount: `DBBL-${String(2000+i).padStart(6,'0')}`,
      attendanceToday: i < 50 ? 'present' : (i < 55 ? 'late' : 'absent'),
      biometricId: `BIO-${String(i+1).padStart(3,'0')}`,
    };
  });
}

// ═══ SUPPLIERS ═══
export const SUPPLIERS = [
  { id: 'SUP-001', name: 'Daikin Industrial Supply', contact: 'Mr. Tanaka Yoshida', phone: '+880 1755-110011', email: 'bd@daikin-ind.com', category: 'Central AC Units', types: ['AC', 'Spare Parts'], brandColor: '#0284C7', logo: null, creditDays: 45, creditLimit: 5000000, whatsappStatus: 'Quote Pending', rating: 4.8, address: 'Gulshan-2, Dhaka', outstanding: 1250000, bankDetails: { bankName: 'Standard Chartered Bank', accountName: 'Daikin Industrial Supply BD', accountNo: '01-8842100-01', branch: 'Gulshan Avenue', routingNo: '215261726' } },
  { id: 'SUP-002', name: 'Carrier Commercial Systems', contact: 'Mr. Rashid Chowdhury', phone: '+880 1766-220022', email: 'sales@carrier-bd.com', category: 'Central AC Units', types: ['AC', 'Industrial Machinery'], brandColor: '#2563EB', logo: null, creditDays: 30, creditLimit: 8000000, whatsappStatus: 'Dispatched', rating: 4.6, address: 'Banani DOHS, Dhaka', outstanding: 3200000, bankDetails: { bankName: 'HSBC Bangladesh', accountName: 'Carrier Commercial Systems Ltd', accountNo: '002-331940-001', branch: 'Banani Branch', routingNo: '115260432' } },
  { id: 'SUP-003', name: 'Apex Steel & Ducting', contact: 'Mr. Nurul Haque', phone: '+880 1777-330033', email: 'info@apexsteel.com.bd', category: 'Ductwork & Fabrication', types: ['Ducting', 'Spare Parts'], brandColor: '#475569', logo: null, creditDays: 15, creditLimit: 2000000, whatsappStatus: 'Payment Due', rating: 4.2, address: 'Tejgaon Industrial, Dhaka', outstanding: 850000, bankDetails: { bankName: 'Dutch-Bangla Bank PLC', accountName: 'Apex Steel & Ducting Works', accountNo: '105-110-0045821', branch: 'Tejgaon Branch', routingNo: '090264451' } },
  { id: 'SUP-004', name: 'Dhaka Precision Motors', contact: 'Mr. Alauddin Khan', phone: '+880 1788-440044', email: 'orders@dpm-bd.com', category: 'Industrial Machinery', types: ['Industrial Machinery'], brandColor: '#7C3AED', logo: null, creditDays: 30, creditLimit: 3000000, whatsappStatus: 'Challan Shared', rating: 4.4, address: 'Gazipur BSCIC, Gazipur', outstanding: 1500000, bankDetails: { bankName: 'BRAC Bank PLC', accountName: 'Dhaka Precision Motors Ltd', accountNo: '150120334455001', branch: 'Gazipur Chowrasta', routingNo: '060330589' } },
  { id: 'SUP-005', name: 'Bengal Compressor Corp', contact: 'Mr. Shahin Molla', phone: '+880 1799-550055', email: 'sales@bengalcomp.com', category: 'Compressors & Pumps', types: ['Compressors', 'Industrial Machinery'], brandColor: '#059669', logo: null, creditDays: 60, creditLimit: 4000000, whatsappStatus: 'Quote Pending', rating: 4.5, address: 'Narayanganj, Dhaka', outstanding: 2100000, bankDetails: { bankName: 'City Bank PLC', accountName: 'Bengal Compressor Corporation', accountNo: '1102884419001', branch: 'Narayanganj Branch', routingNo: '225671092' } },
  { id: 'SUP-006', name: 'Mitsubishi Electric BD', contact: 'Ms. Sakura Nakamura', phone: '+880 1711-660066', email: 'bd.sales@mitsubishi.com', category: 'VRF Systems & Controls', types: ['AC', 'Control Panels'], brandColor: '#DC2626', logo: null, creditDays: 45, creditLimit: 10000000, whatsappStatus: 'Dispatched', rating: 4.9, address: 'Uttara Sector-7, Dhaka', outstanding: 1413125, bankDetails: { bankName: 'MUFG / Prime Bank PLC', accountName: 'Mitsubishi Electric Bangladesh', accountNo: '2114102008914', branch: 'Uttara Branch', routingNo: '170264638' } },
  { id: 'SUP-007', name: 'RFL Plastics & Pipes', contact: 'Mr. Kamruzzaman', phone: '+880 1722-770077', email: 'industrial@rfl.com.bd', category: 'Pipes & Fittings', types: ['PVC Pipe', 'Spare Parts'], brandColor: '#EA580C', logo: null, creditDays: 15, creditLimit: 1500000, whatsappStatus: 'Payment Due', rating: 4.0, address: 'Habiganj, Sylhet', outstanding: 320000, bankDetails: { bankName: 'Islami Bank Bangladesh PLC', accountName: 'RFL Plastics Limited', accountNo: '205021301004412', branch: 'Badda Corporate', routingNo: '125260347' } },
  { id: 'SUP-008', name: 'Shanghai Heavy Industries', contact: 'Mr. Wei Chen', phone: '+86 21-5588-9900', email: 'export@shanghai-hi.cn', category: 'Industrial Boilers', types: ['Boilers', 'Industrial Machinery'], brandColor: '#B91C1C', logo: null, creditDays: 90, creditLimit: 15000000, whatsappStatus: 'Quote Pending', rating: 4.3, address: 'Shanghai, China', outstanding: 6800000, bankDetails: { bankName: 'Bank of China (Shanghai)', accountName: 'Shanghai Heavy Industries Co.', accountNo: '4459-7782-1094', branch: 'Pudong Trade Branch', routingNo: 'BKCHCNBJ300' } },
  { id: 'SUP-009', name: 'Walton Electronics', contact: 'Mr. Shamsul Alam', phone: '+880 1733-880088', email: 'b2b@walton.com.bd', category: 'Control Panels & Electronics', types: ['Control Panels', 'AC'], brandColor: '#0891B2', logo: null, creditDays: 30, creditLimit: 2500000, whatsappStatus: 'Challan Shared', rating: 4.1, address: 'Chandra, Gazipur', outstanding: 780000, bankDetails: { bankName: 'Eastern Bank PLC', accountName: 'Walton Hi-Tech Industries PLC', accountNo: '1011060448129', branch: 'Motijheel Principal', routingNo: '095261241' } },
  { id: 'SUP-010', name: 'Gulf Copper Trading', contact: 'Mr. Abdullah Al Mamun', phone: '+880 1744-990099', email: 'sales@gulfcopper.com', category: 'Copper Piping & Fittings', types: ['Copper Piping', 'PVC Pipe'], brandColor: '#D97706', logo: null, creditDays: 20, creditLimit: 3000000, whatsappStatus: 'Dispatched', rating: 4.6, address: 'Chittagong Port Area', outstanding: 511700, bankDetails: { bankName: 'Pubali Bank PLC', accountName: 'Gulf Copper Trading BD', accountNo: '0955901028341', branch: 'Agrabad Commercial', routingNo: '175150046' } },
];

// ═══ PRODUCT CATALOG ═══
export const PRODUCTS = [
  // Central AC Units
  { id: 'ITM-001', name: 'VRF Outdoor Unit 20HP', category: 'Central AC Units', unit: 'Unit', unitCost: 850000, stock: 4, minStock: 2, warehouse: 'WH-001', supplierId: 'SUP-006' },
  { id: 'ITM-002', name: 'VRF Outdoor Unit 10HP', category: 'Central AC Units', unit: 'Unit', unitCost: 520000, stock: 6, minStock: 3, warehouse: 'WH-001', supplierId: 'SUP-006' },
  { id: 'ITM-003', name: 'Air Handling Unit 5000 CFM', category: 'Central AC Units', unit: 'Unit', unitCost: 380000, stock: 3, minStock: 2, warehouse: 'WH-001', supplierId: 'SUP-001' },
  { id: 'ITM-004', name: 'Chiller Pump 50RT', category: 'Central AC Units', unit: 'Unit', unitCost: 1200000, stock: 2, minStock: 1, warehouse: 'WH-001', supplierId: 'SUP-002' },
  { id: 'ITM-005', name: 'Ceiling Cassette 2.5 Ton', category: 'Central AC Units', unit: 'Unit', unitCost: 95000, stock: 15, minStock: 5, warehouse: 'WH-001', supplierId: 'SUP-001' },
  { id: 'ITM-006', name: 'Ducted Split AC 5 Ton', category: 'Central AC Units', unit: 'Unit', unitCost: 165000, stock: 8, minStock: 3, warehouse: 'WH-001', supplierId: 'SUP-002' },
  { id: 'ITM-007', name: 'Fan Coil Unit 1200 CFM', category: 'Central AC Units', unit: 'Unit', unitCost: 42000, stock: 20, minStock: 8, warehouse: 'WH-001', supplierId: 'SUP-001' },
  // Industrial Machinery
  { id: 'ITM-008', name: 'Screw Compressor 100HP', category: 'Industrial Machinery', unit: 'Unit', unitCost: 2800000, stock: 1, minStock: 1, warehouse: 'WH-001', supplierId: 'SUP-005' },
  { id: 'ITM-009', name: 'Industrial Boiler 5 Ton', category: 'Industrial Machinery', unit: 'Unit', unitCost: 4500000, stock: 1, minStock: 0, warehouse: 'WH-001', supplierId: 'SUP-008' },
  { id: 'ITM-010', name: 'Centrifugal Blower 25HP', category: 'Industrial Machinery', unit: 'Unit', unitCost: 450000, stock: 3, minStock: 1, warehouse: 'WH-001', supplierId: 'SUP-004' },
  { id: 'ITM-011', name: 'Reciprocating Compressor 50HP', category: 'Industrial Machinery', unit: 'Unit', unitCost: 1800000, stock: 2, minStock: 1, warehouse: 'WH-001', supplierId: 'SUP-005' },
  { id: 'ITM-012', name: 'Cooling Tower 100RT', category: 'Industrial Machinery', unit: 'Unit', unitCost: 950000, stock: 2, minStock: 1, warehouse: 'WH-001', supplierId: 'SUP-004' },
  { id: 'ITM-013', name: 'Heat Exchanger Plate Type', category: 'Industrial Machinery', unit: 'Unit', unitCost: 320000, stock: 4, minStock: 2, warehouse: 'WH-001', supplierId: 'SUP-008' },
  { id: 'ITM-014', name: 'Industrial Water Pump 20HP', category: 'Industrial Machinery', unit: 'Unit', unitCost: 185000, stock: 5, minStock: 2, warehouse: 'WH-001', supplierId: 'SUP-004' },
  // Spare Parts & Consumables
  { id: 'ITM-015', name: 'Copper Piping 3/8" (per meter)', category: 'Spare Parts', unit: 'Meter', unitCost: 850, stock: 500, minStock: 200, warehouse: 'WH-001', supplierId: 'SUP-010' },
  { id: 'ITM-016', name: 'Copper Piping 5/8" (per meter)', category: 'Spare Parts', unit: 'Meter', unitCost: 1200, stock: 400, minStock: 150, warehouse: 'WH-001', supplierId: 'SUP-010' },
  { id: 'ITM-017', name: 'GI Duct Sheet 22 Gauge', category: 'Spare Parts', unit: 'Sheet', unitCost: 3500, stock: 80, minStock: 30, warehouse: 'WH-001', supplierId: 'SUP-003' },
  { id: 'ITM-018', name: 'Insulation Sheet (per sqm)', category: 'Spare Parts', unit: 'Sqm', unitCost: 450, stock: 300, minStock: 100, warehouse: 'WH-001', supplierId: 'SUP-003' },
  { id: 'ITM-019', name: 'Refrigerant R410A (10kg)', category: 'Spare Parts', unit: 'Cylinder', unitCost: 12000, stock: 25, minStock: 10, warehouse: 'WH-001', supplierId: 'SUP-001' },
  { id: 'ITM-020', name: 'Control Panel Board', category: 'Spare Parts', unit: 'Unit', unitCost: 28000, stock: 10, minStock: 5, warehouse: 'WH-001', supplierId: 'SUP-009' },
  { id: 'ITM-021', name: 'VFD Drive 15kW', category: 'Spare Parts', unit: 'Unit', unitCost: 45000, stock: 6, minStock: 3, warehouse: 'WH-001', supplierId: 'SUP-009' },
  { id: 'ITM-022', name: 'Ball Valve 2" Brass', category: 'Spare Parts', unit: 'Pcs', unitCost: 2800, stock: 50, minStock: 20, warehouse: 'WH-001', supplierId: 'SUP-007' },
  { id: 'ITM-023', name: 'Expansion Valve (TEV)', category: 'Spare Parts', unit: 'Pcs', unitCost: 8500, stock: 15, minStock: 5, warehouse: 'WH-001', supplierId: 'SUP-001' },
  { id: 'ITM-024', name: 'Filter Drier 3/8"', category: 'Spare Parts', unit: 'Pcs', unitCost: 3200, stock: 30, minStock: 10, warehouse: 'WH-001', supplierId: 'SUP-001' },
  { id: 'ITM-025', name: 'Compressor Oil 5L', category: 'Spare Parts', unit: 'Can', unitCost: 5500, stock: 20, minStock: 8, warehouse: 'WH-001', supplierId: 'SUP-005' },
  { id: 'ITM-026', name: 'PVC Drainage Pipe 3" (per meter)', category: 'Spare Parts', unit: 'Meter', unitCost: 320, stock: 200, minStock: 80, warehouse: 'WH-001', supplierId: 'SUP-007' },
  { id: 'ITM-027', name: 'Thermostat Digital', category: 'Spare Parts', unit: 'Pcs', unitCost: 6500, stock: 18, minStock: 8, warehouse: 'WH-001', supplierId: 'SUP-009' },
  { id: 'ITM-028', name: 'Flexible Duct 10" (per meter)', category: 'Spare Parts', unit: 'Meter', unitCost: 1800, stock: 100, minStock: 40, warehouse: 'WH-001', supplierId: 'SUP-003' },
  { id: 'ITM-029', name: 'Air Filter HEPA 24x24', category: 'Spare Parts', unit: 'Pcs', unitCost: 4500, stock: 25, minStock: 10, warehouse: 'WH-001', supplierId: 'SUP-003' },
  { id: 'ITM-030', name: 'Pressure Gauge 0-400 PSI', category: 'Spare Parts', unit: 'Pcs', unitCost: 1800, stock: 12, minStock: 5, warehouse: 'WH-001', supplierId: 'SUP-005' },
];

// ═══ WAREHOUSES ═══
export const WAREHOUSES = [
  { id: 'WH-001', name: 'Tejgaon Central Warehouse', address: 'Plot 15, Tejgaon Industrial Area, Dhaka-1208', manager: 'EMP-005', capacity: '12,000 sqft', type: 'Central AC, Machinery & Spare Parts' },
];

// ═══ PROJECTS ═══
export const PROJECTS = [
  {
    id: 'PRJ-001', name: 'Grameen Danone Factory — Chiller & HVAC Upgrade', client: 'CRM-001',
    location: 'Bogura Factory Complex', status: 'In Progress', priority: 'High',
    startDate: d('2026-08-15'), endDate: d('2027-02-28'), progress: 62,
    contractValue: 18500000, budgetValue: 16200000,
    materialCost: 2795000, laborCost: 1920000, directExpenses: 780000,
    managerId: 'EMP-006', teamMembers: ['EMP-007','EMP-015','EMP-019','EMP-020','EMP-021','EMP-025'],
    tasks: [
      { id: 'TSK-001', title: 'Site Survey & Measurement', status: 'Completed', assignee: 'EMP-006', dueDate: d('2026-08-25') },
      { id: 'TSK-002', title: 'Old Chiller Removal', status: 'Completed', assignee: 'EMP-015', dueDate: d('2026-09-10') },
      { id: 'TSK-003', title: 'Foundation & Base Preparation', status: 'Completed', assignee: 'EMP-019', dueDate: d('2026-09-25') },
      { id: 'TSK-004', title: 'New Chiller Installation', status: 'Completed', assignee: 'EMP-007', dueDate: d('2026-10-15') },
      { id: 'TSK-005', title: 'AHU Ductwork Fabrication', status: 'In Progress', assignee: 'EMP-020', dueDate: d('2026-12-05') },
      { id: 'TSK-006', title: 'Piping & Insulation', status: 'In Progress', assignee: 'EMP-021', dueDate: d('2026-12-20') },
      { id: 'TSK-007', title: 'Electrical & Control Panel Wiring', status: 'Pending', assignee: 'EMP-025', dueDate: d('2027-01-10') },
      { id: 'TSK-008', title: 'Testing & Commissioning', status: 'Pending', assignee: 'EMP-006', dueDate: d('2027-02-15') },
    ],
    allocatedItems: [
      { itemId: 'ITM-004', qty: 1, unitCost: 1200000 },
      { itemId: 'ITM-003', qty: 2, unitCost: 380000 },
      { itemId: 'ITM-007', qty: 8, unitCost: 42000 },
      { itemId: 'ITM-015', qty: 200, unitCost: 850 },
      { itemId: 'ITM-016', qty: 150, unitCost: 1200 },
      { itemId: 'ITM-018', qty: 100, unitCost: 450 },
      { itemId: 'ITM-019', qty: 4, unitCost: 12000 },
      { itemId: 'ITM-020', qty: 2, unitCost: 28000 },
    ],
    fundRequests: [
      { id: 'FR-001', amount: 500000, reason: 'Site labor & local transport', status: 'Approved', date: d('2026-09-05'), approvedBy: 'EMP-001' },
      { id: 'FR-002', amount: 280000, reason: 'Emergency pipe fittings from local market', status: 'Approved', date: d('2026-10-20'), approvedBy: 'EMP-002' },
    ],
  },
  {
    id: 'PRJ-002', name: 'Square Pharma — Cleanroom Central AC Installation', client: 'CRM-002',
    location: 'Pabna Pharma Plant', status: 'In Progress', priority: 'Critical',
    startDate: d('2026-07-01'), endDate: d('2027-01-31'), progress: 78,
    contractValue: 25000000, budgetValue: 21500000,
    materialCost: 3420500, laborCost: 2800000, directExpenses: 800000,
    managerId: 'EMP-013', teamMembers: ['EMP-014','EMP-016','EMP-017','EMP-022','EMP-023','EMP-024','EMP-026'],
    tasks: [
      { id: 'TSK-009', title: 'Cleanroom Classification Assessment', status: 'Completed', assignee: 'EMP-013', dueDate: d('2026-07-15') },
      { id: 'TSK-010', title: 'HEPA Filter System Design', status: 'Completed', assignee: 'EMP-022', dueDate: d('2026-07-30') },
      { id: 'TSK-011', title: 'AHU Installation — Zone A', status: 'Completed', assignee: 'EMP-016', dueDate: d('2026-08-30') },
      { id: 'TSK-012', title: 'AHU Installation — Zone B', status: 'Completed', assignee: 'EMP-017', dueDate: d('2026-09-30') },
      { id: 'TSK-013', title: 'Ductwork & HEPA Mounting', status: 'Completed', assignee: 'EMP-014', dueDate: d('2026-10-30') },
      { id: 'TSK-014', title: 'BMS Integration & Sensors', status: 'In Progress', assignee: 'EMP-023', dueDate: d('2026-12-15') },
      { id: 'TSK-015', title: 'Validation & Particle Count Testing', status: 'Pending', assignee: 'EMP-013', dueDate: d('2027-01-15') },
    ],
    allocatedItems: [
      { itemId: 'ITM-003', qty: 4, unitCost: 380000 },
      { itemId: 'ITM-005', qty: 10, unitCost: 95000 },
      { itemId: 'ITM-029', qty: 20, unitCost: 4500 },
      { itemId: 'ITM-007', qty: 12, unitCost: 42000 },
      { itemId: 'ITM-017', qty: 40, unitCost: 3500 },
      { itemId: 'ITM-018', qty: 150, unitCost: 450 },
      { itemId: 'ITM-027', qty: 10, unitCost: 6500 },
      { itemId: 'ITM-020', qty: 3, unitCost: 28000 },
    ],
    fundRequests: [
      { id: 'FR-003', amount: 800000, reason: 'Specialized cleanroom materials & sealing', status: 'Approved', date: d('2026-08-10'), approvedBy: 'EMP-001' },
      { id: 'FR-004', amount: 350000, reason: 'BMS sensor modules (urgent import)', status: 'Pending', date: d('2026-11-20'), approvedBy: null },
    ],
  },
  {
    id: 'PRJ-003', name: 'Uttara Commercial Tower — VRF System Setup', client: 'CRM-003',
    location: 'Uttara Sector 3, Dhaka', status: 'In Progress', priority: 'Medium',
    startDate: d('2026-09-01'), endDate: d('2027-03-31'), progress: 35,
    contractValue: 12000000, budgetValue: 10200000,
    materialCost: 4020000, laborCost: 980000, directExpenses: 0,
    managerId: 'EMP-006', teamMembers: ['EMP-007','EMP-018','EMP-027','EMP-028'],
    tasks: [
      { id: 'TSK-016', title: 'Building HVAC Load Calculation', status: 'Completed', assignee: 'EMP-006', dueDate: d('2026-09-15') },
      { id: 'TSK-017', title: 'VRF System Design & Layout', status: 'Completed', assignee: 'EMP-006', dueDate: d('2026-10-01') },
      { id: 'TSK-018', title: 'Outdoor Unit Installation (Roof)', status: 'In Progress', assignee: 'EMP-007', dueDate: d('2026-12-15') },
      { id: 'TSK-019', title: 'Indoor Unit Mounting (Floors 1-5)', status: 'Pending', assignee: 'EMP-018', dueDate: d('2027-01-15') },
      { id: 'TSK-020', title: 'Indoor Unit Mounting (Floors 6-10)', status: 'Pending', assignee: 'EMP-027', dueDate: d('2027-02-15') },
      { id: 'TSK-021', title: 'Refrigerant Piping & Brazing', status: 'Pending', assignee: 'EMP-028', dueDate: d('2027-02-28') },
      { id: 'TSK-022', title: 'Commissioning & Handover', status: 'Pending', assignee: 'EMP-006', dueDate: d('2027-03-20') },
    ],
    allocatedItems: [
      { itemId: 'ITM-001', qty: 2, unitCost: 850000 },
      { itemId: 'ITM-002', qty: 3, unitCost: 520000 },
      { itemId: 'ITM-005', qty: 8, unitCost: 95000 },
    ],
    fundRequests: [],
  },
  {
    id: 'PRJ-004', name: 'Bashundhara Paper Mill — Industrial Blower System', client: 'CRM-004',
    location: 'Munshiganj Industrial Zone', status: 'In Progress', priority: 'High',
    startDate: d('2026-10-01'), endDate: d('2027-04-30'), progress: 20,
    contractValue: 8500000, budgetValue: 7200000,
    materialCost: 1350000, laborCost: 540000, directExpenses: 180000,
    managerId: 'EMP-013', teamMembers: ['EMP-029','EMP-030','EMP-031'],
    tasks: [
      { id: 'TSK-023', title: 'Exhaust System Assessment', status: 'Completed', assignee: 'EMP-013', dueDate: d('2026-10-15') },
      { id: 'TSK-024', title: 'Blower & Motor Procurement', status: 'In Progress', assignee: 'EMP-004', dueDate: d('2026-12-01') },
      { id: 'TSK-025', title: 'Foundation & Mounting', status: 'Pending', assignee: 'EMP-029', dueDate: d('2027-01-15') },
      { id: 'TSK-026', title: 'Ductwork & Damper Installation', status: 'Pending', assignee: 'EMP-030', dueDate: d('2027-02-28') },
      { id: 'TSK-027', title: 'VFD Setup & Commissioning', status: 'Pending', assignee: 'EMP-031', dueDate: d('2027-04-15') },
    ],
    allocatedItems: [
      { itemId: 'ITM-010', qty: 3, unitCost: 450000 },
    ],
    fundRequests: [
      { id: 'FR-005', amount: 180000, reason: 'Civil foundation work at site', status: 'Approved', date: d('2026-11-01'), approvedBy: 'EMP-001' },
    ],
  },
  {
    id: 'PRJ-005', name: 'BSRM Steel Plant — Compressor System Overhaul', client: 'CRM-005',
    location: 'Chittagong Steel Mill', status: 'Planning', priority: 'Medium',
    startDate: d('2027-01-01'), endDate: d('2027-06-30'), progress: 5,
    contractValue: 15000000, budgetValue: 12800000,
    materialCost: 0, laborCost: 0, directExpenses: 0,
    managerId: 'EMP-006', teamMembers: ['EMP-032','EMP-033'],
    tasks: [
      { id: 'TSK-028', title: 'Existing System Audit', status: 'In Progress', assignee: 'EMP-006', dueDate: d('2026-12-15') },
      { id: 'TSK-029', title: 'Replacement Equipment Specification', status: 'Pending', assignee: 'EMP-006', dueDate: d('2027-01-15') },
      { id: 'TSK-030', title: 'Old Compressor Decommission', status: 'Pending', assignee: 'EMP-032', dueDate: d('2027-02-28') },
      { id: 'TSK-031', title: 'New Compressor Installation', status: 'Pending', assignee: 'EMP-033', dueDate: d('2027-04-30') },
      { id: 'TSK-032', title: 'Piping & Integration', status: 'Pending', assignee: 'EMP-032', dueDate: d('2027-05-31') },
    ],
    allocatedItems: [],
    fundRequests: [],
  },
  {
    id: 'PRJ-006', name: 'ACI Pharma — Precision Temperature Control', client: 'CRM-006',
    location: 'Narayanganj Production Facility', status: 'Completed', priority: 'High',
    startDate: d('2026-02-01'), endDate: d('2026-08-31'), progress: 100,
    contractValue: 9800000, budgetValue: 8400000,
    materialCost: 2072000, laborCost: 1480000, directExpenses: 520000,
    managerId: 'EMP-013', teamMembers: ['EMP-014','EMP-016','EMP-034'],
    tasks: [
      { id: 'TSK-033', title: 'Cold Storage Design', status: 'Completed', assignee: 'EMP-013', dueDate: d('2026-02-20') },
      { id: 'TSK-034', title: 'Refrigeration Unit Install', status: 'Completed', assignee: 'EMP-014', dueDate: d('2026-04-30') },
      { id: 'TSK-035', title: 'PLC & Sensor Integration', status: 'Completed', assignee: 'EMP-016', dueDate: d('2026-06-30') },
      { id: 'TSK-036', title: 'Validation & FDA-Level Documentation', status: 'Completed', assignee: 'EMP-034', dueDate: d('2026-08-15') },
    ],
    allocatedItems: [
      { itemId: 'ITM-004', qty: 1, unitCost: 1200000 },
      { itemId: 'ITM-013', qty: 2, unitCost: 320000 },
      { itemId: 'ITM-021', qty: 4, unitCost: 45000 },
      { itemId: 'ITM-027', qty: 8, unitCost: 6500 },
    ],
    fundRequests: [
      { id: 'FR-006', amount: 520000, reason: 'Cold room insulation panels & vapor barrier', status: 'Approved', date: d('2026-03-15'), approvedBy: 'EMP-001' },
    ],
  },
  {
    id: 'PRJ-007', name: 'Meghna Cement — Factory Cooling System', client: 'CRM-007',
    location: 'Meghna Ghat, Munshiganj', status: 'On Hold', priority: 'Low',
    startDate: d('2027-03-01'), endDate: d('2027-09-30'), progress: 0,
    contractValue: 6500000, budgetValue: 5500000,
    materialCost: 0, laborCost: 0, directExpenses: 0,
    managerId: null, teamMembers: [],
    tasks: [
      { id: 'TSK-037', title: 'Initial Site Survey', status: 'Pending', assignee: null, dueDate: d('2027-03-15') },
    ],
    allocatedItems: [],
    fundRequests: [],
  },
];

// ═══ BANK ACCOUNTS ═══
export const BANK_ACCOUNTS = [
  { id: 'BNK-001', name: 'Dutch-Bangla Bank — Corporate Current', accountNo: '110-2345678-001', branch: 'Gulshan Branch', balance: 12500000, type: 'Current' },
  { id: 'BNK-002', name: 'BRAC Bank — Project & LC Account', accountNo: '150-6789012-002', branch: 'Motijheel Branch', balance: 8200000, type: 'Current' },
  { id: 'BNK-003', name: 'Eastern Bank — Payroll & Operations', accountNo: '180-3456789-003', branch: 'Uttara Branch', balance: 3800000, type: 'Current' },
];

// ═══ CRM CLIENTS ═══
export const CRM_CLIENTS = [
  { id: 'CRM-001', name: 'Grameen Danone Foods Ltd', industry: 'Food & Dairy', contact: 'Mr. Ashfaq Rahman', phone: '+880 1611-100100', email: 'ashfaq@grameen-danone.com', address: 'Bogura, Rajshahi', activeProjects: ['PRJ-001'], totalContractValue: 18500000, equipmentInstalled: ['Chiller System', 'AHU Units', 'BMS Controls'], status: 'Active' },
  { id: 'CRM-002', name: 'Square Pharmaceuticals Ltd', industry: 'Pharmaceuticals', contact: 'Dr. Nazrul Kabir', phone: '+880 1811-200200', email: 'nkabir@squarepharma.com.bd', address: 'Pabna, Rajshahi', activeProjects: ['PRJ-002'], totalContractValue: 25000000, equipmentInstalled: ['Cleanroom HVAC', 'HEPA Systems', 'Precision AC'], status: 'Active' },
  { id: 'CRM-003', name: 'Uttara Group — Property Division', industry: 'Real Estate', contact: 'Mr. Zahid Hasan', phone: '+880 1911-300300', email: 'zahid@uttara-group.com', address: 'Uttara, Dhaka', activeProjects: ['PRJ-003'], totalContractValue: 12000000, equipmentInstalled: ['VRF Systems'], status: 'Active' },
  { id: 'CRM-004', name: 'Bashundhara Paper Mills Ltd', industry: 'Paper & Pulp', contact: 'Mr. Faruk Ahmed', phone: '+880 1511-400400', email: 'faruk@bashundhara-paper.com', address: 'Munshiganj', activeProjects: ['PRJ-004'], totalContractValue: 8500000, equipmentInstalled: ['Industrial Blowers'], status: 'Active' },
  { id: 'CRM-005', name: 'BSRM Steels Ltd', industry: 'Steel Manufacturing', contact: 'Mr. Almas Shimul', phone: '+880 1611-500500', email: 'almas@bsrmsteel.com', address: 'Chittagong', activeProjects: ['PRJ-005'], totalContractValue: 15000000, equipmentInstalled: [], status: 'Negotiating' },
  { id: 'CRM-006', name: 'ACI Pharmaceuticals', industry: 'Pharmaceuticals', contact: 'Ms. Sufia Kamal', phone: '+880 1711-600600', email: 'sufia@aci-pharma.com', address: 'Narayanganj', activeProjects: ['PRJ-006'], totalContractValue: 9800000, equipmentInstalled: ['Precision Temp Control', 'Cold Storage'], status: 'Completed' },
  { id: 'CRM-007', name: 'Meghna Cement Mills', industry: 'Cement', contact: 'Mr. Jamal Uddin', phone: '+880 1811-700700', email: 'jamal@meghnacement.com', address: 'Munshiganj', activeProjects: ['PRJ-007'], totalContractValue: 6500000, equipmentInstalled: [], status: 'On Hold' },
  { id: 'CRM-008', name: 'Pran-RFL Group', industry: 'FMCG & Manufacturing', contact: 'Mr. Ahsanul Haque', phone: '+880 1911-800800', email: 'ahsan@prangroup.com', address: 'Narsingdi', activeProjects: [], totalContractValue: 0, equipmentInstalled: ['Central AC (2024)'], status: 'Prospect' },
];

// ═══ RFQs ═══
export const RFQS = [
  {
    id: 'RFQ-001', title: 'VRF Outdoor Units for Uttara Tower', date: d('2026-10-15'), status: 'Converted to PO', projectId: 'PRJ-003',
    items: [{ itemId: 'ITM-001', qty: 2, description: 'VRF Outdoor Unit 20HP' }, { itemId: 'ITM-002', qty: 3, description: 'VRF Outdoor Unit 10HP' }],
    suppliers: ['SUP-006', 'SUP-001', 'SUP-002'],
    quotes: [
      { supplierId: 'SUP-006', unitPrices: [830000, 505000], leadDays: 21, creditDays: 45, warranty: '3 Years', selected: true },
      { supplierId: 'SUP-001', unitPrices: [870000, 540000], leadDays: 30, creditDays: 45, warranty: '2 Years', selected: false },
      { supplierId: 'SUP-002', unitPrices: [855000, 525000], leadDays: 25, creditDays: 30, warranty: '2 Years', selected: false },
    ],
  },
  {
    id: 'RFQ-002', title: 'AHU Units for Grameen Danone', date: d('2026-07-20'), status: 'Converted to PO', projectId: 'PRJ-001',
    items: [{ itemId: 'ITM-003', qty: 2, description: 'Air Handling Unit 5000 CFM' }, { itemId: 'ITM-007', qty: 8, description: 'Fan Coil Unit 1200 CFM' }],
    suppliers: ['SUP-001', 'SUP-002'],
    quotes: [
      { supplierId: 'SUP-001', unitPrices: [370000, 40000], leadDays: 14, creditDays: 45, warranty: '2 Years', selected: true },
      { supplierId: 'SUP-002', unitPrices: [395000, 44000], leadDays: 20, creditDays: 30, warranty: '2 Years', selected: false },
    ],
  },
  {
    id: 'RFQ-003', title: 'Centrifugal Blowers for Bashundhara', date: d('2026-11-01'), status: 'Awaiting Quotes', projectId: 'PRJ-004',
    items: [{ itemId: 'ITM-010', qty: 3, description: 'Centrifugal Blower 25HP' }],
    suppliers: ['SUP-004', 'SUP-005', 'SUP-008'],
    quotes: [
      { supplierId: 'SUP-004', unitPrices: [440000], leadDays: 28, creditDays: 30, warranty: '1 Year', selected: false },
      { supplierId: 'SUP-005', unitPrices: [460000], leadDays: 35, creditDays: 60, warranty: '2 Years', selected: false },
    ],
  },
  {
    id: 'RFQ-004', title: 'Screw Compressor for BSRM', date: d('2026-11-20'), status: 'Draft', projectId: 'PRJ-005',
    items: [{ itemId: 'ITM-008', qty: 2, description: 'Screw Compressor 100HP' }, { itemId: 'ITM-011', qty: 1, description: 'Reciprocating Compressor 50HP' }],
    suppliers: ['SUP-005', 'SUP-008'],
    quotes: [],
  },
];

// ═══ PURCHASE ORDERS ═══
export const PURCHASE_ORDERS = [
  {
    id: 'PO-001', rfqId: 'RFQ-001', supplierId: 'SUP-006', date: d('2026-10-25'), status: 'Partially Received',
    items: [
      { itemId: 'ITM-001', qty: 2, unitPrice: 830000, receivedQty: 2 },
      { itemId: 'ITM-002', qty: 3, unitPrice: 505000, receivedQty: 1 },
    ],
    subtotal: 3175000, vatRate: 0.075, vatAmount: 238125, total: 3413125,
    lcNumber: 'LC-2026-00451', lcBank: 'BNK-002', lcMargin: 250000, freightCost: 180000, dutyCost: 320000, clearingCost: 45000,
    paymentStatus: 'Partial', paidAmount: 2000000, dueAmount: 1413125,
  },
  {
    id: 'PO-002', rfqId: 'RFQ-002', supplierId: 'SUP-001', date: d('2026-08-01'), status: 'Fully Received',
    items: [
      { itemId: 'ITM-003', qty: 2, unitPrice: 370000, receivedQty: 2 },
      { itemId: 'ITM-007', qty: 8, unitPrice: 40000, receivedQty: 8 },
    ],
    subtotal: 1060000, vatRate: 0.075, vatAmount: 79500, total: 1139500,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 25000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Paid', paidAmount: 1139500, dueAmount: 0,
  },
  {
    id: 'PO-003', rfqId: null, supplierId: 'SUP-003', date: d('2026-09-15'), status: 'Fully Received',
    items: [
      { itemId: 'ITM-017', qty: 50, unitPrice: 3400, receivedQty: 50 },
      { itemId: 'ITM-018', qty: 200, unitPrice: 420, receivedQty: 200 },
    ],
    subtotal: 254000, vatRate: 0.075, vatAmount: 19050, total: 273050,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 8000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Paid', paidAmount: 273050, dueAmount: 0,
  },
  {
    id: 'PO-004', rfqId: null, supplierId: 'SUP-010', date: d('2026-11-10'), status: 'Ordered',
    items: [
      { itemId: 'ITM-015', qty: 300, unitPrice: 820, receivedQty: 0 },
      { itemId: 'ITM-016', qty: 200, unitPrice: 1150, receivedQty: 0 },
    ],
    subtotal: 476000, vatRate: 0.075, vatAmount: 35700, total: 511700,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 12000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Unpaid', paidAmount: 0, dueAmount: 511700,
  },
  {
    id: 'PO-005', rfqId: null, supplierId: 'SUP-001', date: d('2026-11-12'), status: 'Fully Received',
    items: [
      { itemId: 'ITM-003', qty: 2, unitPrice: 380000, receivedQty: 2 },
      { itemId: 'ITM-007', qty: 10, unitPrice: 40279, receivedQty: 10 },
    ],
    subtotal: 1162790, vatRate: 0.075, vatAmount: 87210, total: 1250000,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 15000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Unpaid', paidAmount: 0, dueAmount: 1250000,
  },
  {
    id: 'PO-006', rfqId: null, supplierId: 'SUP-002', date: d('2026-10-18'), status: 'Fully Received',
    items: [
      { itemId: 'ITM-004', qty: 3, unitPrice: 1200000, receivedQty: 3 },
      { itemId: 'ITM-005', qty: 4, unitPrice: 95000, receivedQty: 4 },
    ],
    subtotal: 3980000, vatRate: 0.075, vatAmount: 298500, total: 4278500,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 40000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Partial', paidAmount: 1078500, dueAmount: 3200000,
  },
  {
    id: 'PO-007', rfqId: null, supplierId: 'SUP-003', date: d('2026-11-08'), status: 'Fully Received',
    items: [
      { itemId: 'ITM-017', qty: 150, unitPrice: 3500, receivedQty: 150 },
      { itemId: 'ITM-018', qty: 590, unitPrice: 450, receivedQty: 590 },
    ],
    subtotal: 790500, vatRate: 0.075, vatAmount: 59500, total: 850000,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 10000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Unpaid', paidAmount: 0, dueAmount: 850000,
  },
  {
    id: 'PO-008', rfqId: null, supplierId: 'SUP-004', date: d('2026-11-04'), status: 'Partially Received',
    items: [
      { itemId: 'ITM-010', qty: 3, unitPrice: 465116, receivedQty: 2 },
    ],
    subtotal: 1395348, vatRate: 0.075, vatAmount: 104652, total: 1500000,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 18000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Unpaid', paidAmount: 0, dueAmount: 1500000,
  },
  {
    id: 'PO-009', rfqId: null, supplierId: 'SUP-005', date: d('2026-10-29'), status: 'Fully Received',
    items: [
      { itemId: 'ITM-008', qty: 2, unitPrice: 976744, receivedQty: 2 },
    ],
    subtotal: 1953488, vatRate: 0.075, vatAmount: 146512, total: 2100000,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 22000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Unpaid', paidAmount: 0, dueAmount: 2100000,
  },
  {
    id: 'PO-010', rfqId: null, supplierId: 'SUP-007', date: d('2026-11-18'), status: 'Fully Received',
    items: [
      { itemId: 'ITM-015', qty: 200, unitPrice: 850, receivedQty: 200 },
      { itemId: 'ITM-016', qty: 106, unitPrice: 1204, receivedQty: 106 },
    ],
    subtotal: 297624, vatRate: 0.075, vatAmount: 22376, total: 320000,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 6000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Unpaid', paidAmount: 0, dueAmount: 320000,
  },
  {
    id: 'PO-011', rfqId: null, supplierId: 'SUP-008', date: d('2026-10-12'), status: 'Ordered',
    items: [
      { itemId: 'ITM-011', qty: 4, unitPrice: 1581395, receivedQty: 0 },
    ],
    subtotal: 6325580, vatRate: 0.075, vatAmount: 474420, total: 6800000,
    lcNumber: 'LC-2026-00518', lcBank: 'BNK-001', lcMargin: 680000, freightCost: 240000, dutyCost: 510000, clearingCost: 65000,
    paymentStatus: 'Unpaid', paidAmount: 0, dueAmount: 6800000,
  },
  {
    id: 'PO-012', rfqId: null, supplierId: 'SUP-009', date: d('2026-11-16'), status: 'Fully Received',
    items: [
      { itemId: 'ITM-020', qty: 25, unitPrice: 29023, receivedQty: 25 },
    ],
    subtotal: 725575, vatRate: 0.075, vatAmount: 54425, total: 780000,
    lcNumber: null, lcBank: null, lcMargin: 0, freightCost: 9000, dutyCost: 0, clearingCost: 0,
    paymentStatus: 'Unpaid', paidAmount: 0, dueAmount: 780000,
  },
];

// ═══ JOURNAL ENTRIES (Double-Entry) ═══
export const JOURNAL_ENTRIES = [
  { id: 'JE-001', date: d('2026-08-01'), ref: 'PO-002', description: 'Stock receipt — AHU & FCU from Daikin', debit: { account: 'Inventory Asset', amount: 1060000 }, credit: { account: 'Accounts Payable — SUP-001', amount: 1060000 } },
  { id: 'JE-002', date: d('2026-08-01'), ref: 'PO-002', description: 'VAT on purchase — PO-002', debit: { account: 'VAT Recoverable', amount: 79500 }, credit: { account: 'Accounts Payable — SUP-001', amount: 79500 } },
  { id: 'JE-003', date: d('2026-08-10'), ref: 'PO-002', description: 'Payment to Daikin — PO-002', debit: { account: 'Accounts Payable — SUP-001', amount: 1139500 }, credit: { account: 'Dutch-Bangla Bank (BNK-001)', amount: 1139500 } },
  { id: 'JE-004', date: d('2026-09-15'), ref: 'PO-003', description: 'Stock receipt — Duct sheets & insulation from Apex', debit: { account: 'Inventory Asset', amount: 254000 }, credit: { account: 'Accounts Payable — SUP-003', amount: 254000 } },
  { id: 'JE-005', date: d('2026-09-20'), ref: 'PO-003', description: 'Payment to Apex Steel — PO-003', debit: { account: 'Accounts Payable — SUP-003', amount: 273050 }, credit: { account: 'Dutch-Bangla Bank (BNK-001)', amount: 273050 } },
  { id: 'JE-006', date: d('2026-10-28'), ref: 'PO-001', description: 'Stock receipt — VRF units from Mitsubishi (partial)', debit: { account: 'Inventory Asset', amount: 2165000 }, credit: { account: 'Accounts Payable — SUP-006', amount: 2165000 } },
  { id: 'JE-007', date: d('2026-10-28'), ref: 'PO-001', description: 'VAT on partial receipt — PO-001', debit: { account: 'VAT Recoverable', amount: 162375 }, credit: { account: 'Accounts Payable — SUP-006', amount: 162375 } },
  { id: 'JE-008', date: d('2026-11-01'), ref: 'PO-001', description: 'Partial payment to Mitsubishi — PO-001', debit: { account: 'Accounts Payable — SUP-006', amount: 2000000 }, credit: { account: 'BRAC Bank (BNK-002)', amount: 2000000 } },
  { id: 'JE-009', date: d('2026-09-05'), ref: 'FR-001', description: 'Project fund disbursement — PRJ-001 labor & transport', debit: { account: 'Project Expenses — PRJ-001', amount: 500000 }, credit: { account: 'Dutch-Bangla Bank (BNK-001)', amount: 500000 } },
  { id: 'JE-010', date: d('2026-10-20'), ref: 'FR-002', description: 'Emergency fund — PRJ-001 pipe fittings', debit: { account: 'Project Expenses — PRJ-001', amount: 280000 }, credit: { account: 'Cash in Hand', amount: 280000 } },
  { id: 'JE-011', date: d('2026-08-10'), ref: 'FR-003', description: 'Project fund — PRJ-002 cleanroom materials', debit: { account: 'Project Expenses — PRJ-002', amount: 800000 }, credit: { account: 'Dutch-Bangla Bank (BNK-001)', amount: 800000 } },
  { id: 'JE-012', date: d('2026-11-01'), ref: 'FR-005', description: 'Project fund — PRJ-004 civil work', debit: { account: 'Project Expenses — PRJ-004', amount: 180000 }, credit: { account: 'Cash in Hand', amount: 180000 } },
  { id: 'JE-013', date: d('2026-11-25'), ref: 'VCH-001', description: 'Cash Out — Petty cash for office supplies', debit: { account: 'Office Expenses', amount: 15000 }, credit: { account: 'Cash in Hand', amount: 15000 } },
  { id: 'JE-014', date: d('2026-11-25'), ref: 'VCH-002', description: 'Cash In — Client advance payment received', debit: { account: 'Cash in Hand', amount: 200000 }, credit: { account: 'Revenue — Advance Receipts', amount: 200000 } },
  { id: 'JE-015', date: d('2026-11-15'), ref: 'PAYROLL-NOV', description: 'November salary provision', debit: { account: 'Salary & Wages Expense', amount: 2850000 }, credit: { account: 'Eastern Bank (BNK-003)', amount: 2850000 } },
];

// ═══ CASH VOUCHERS ═══
export const CASH_VOUCHERS = [
  { id: 'VCH-001', type: 'Cash Out', date: d('2026-11-25'), amount: 15000, note: 'Petty cash — printer paper, toner, stationery for office', enteredBy: 'EMP-003', category: 'Office Supplies' },
  { id: 'VCH-002', type: 'Cash In', date: d('2026-11-25'), amount: 200000, note: 'Advance payment from Uttara Group for PRJ-003 — cheque deposit', enteredBy: 'EMP-003', category: 'Client Payment' },
  { id: 'VCH-003', type: 'Cash Out', date: d('2026-11-24'), amount: 8500, note: 'Taxi & CNG fares for site visit team — Grameen Danone (Bogura)', enteredBy: 'EMP-003', category: 'Transport' },
  { id: 'VCH-004', type: 'Cash Out', date: d('2026-11-24'), amount: 12000, note: 'Emergency hardware purchase — 2" ball valves from Nawabpur market', enteredBy: 'EMP-003', category: 'Site Materials' },
  { id: 'VCH-005', type: 'Cash In', date: d('2026-11-23'), amount: 50000, note: 'Cash float replenishment from BNK-001 withdrawal', enteredBy: 'EMP-003', category: 'Float' },
  { id: 'VCH-006', type: 'Cash Out', date: d('2026-11-22'), amount: 25000, note: 'Daily wage payment for 5 welders — Pabna site (PRJ-002)', enteredBy: 'EMP-003', category: 'Labor' },
  { id: 'VCH-007', type: 'Cash Out', date: d('2026-11-21'), amount: 6500, note: 'Lunch & refreshments for client meeting — Square Pharma representatives', enteredBy: 'EMP-003', category: 'Entertainment' },
];

// ═══ STOCK MOVEMENTS ═══
export const STOCK_MOVEMENTS = [
  { id: 'SM-001', date: d('2026-08-02'), type: 'Stock In', itemId: 'ITM-003', qty: 2, warehouse: 'WH-001', ref: 'PO-002', note: 'GRN — AHU 5000 CFM received from Daikin' },
  { id: 'SM-002', date: d('2026-08-02'), type: 'Stock In', itemId: 'ITM-007', qty: 8, warehouse: 'WH-001', ref: 'PO-002', note: 'GRN — Fan Coil Units received from Daikin' },
  { id: 'SM-003', date: d('2026-08-10'), type: 'Allocation', itemId: 'ITM-003', qty: 2, warehouse: 'WH-001', ref: 'PRJ-001', note: 'Allocated to Grameen Danone project' },
  { id: 'SM-004', date: d('2026-08-10'), type: 'Allocation', itemId: 'ITM-007', qty: 8, warehouse: 'WH-001', ref: 'PRJ-001', note: 'Allocated to Grameen Danone project' },
  { id: 'SM-005', date: d('2026-09-16'), type: 'Stock In', itemId: 'ITM-017', qty: 50, warehouse: 'WH-001', ref: 'PO-003', note: 'GRN — GI Duct sheets from Apex Steel' },
  { id: 'SM-006', date: d('2026-09-16'), type: 'Stock In', itemId: 'ITM-018', qty: 200, warehouse: 'WH-001', ref: 'PO-003', note: 'GRN — Insulation sheets from Apex Steel' },
  { id: 'SM-007', date: d('2026-10-29'), type: 'Stock In', itemId: 'ITM-001', qty: 2, warehouse: 'WH-001', ref: 'PO-001', note: 'GRN — VRF 20HP from Mitsubishi (partial delivery)' },
  { id: 'SM-008', date: d('2026-10-29'), type: 'Stock In', itemId: 'ITM-002', qty: 1, warehouse: 'WH-001', ref: 'PO-001', note: 'GRN — VRF 10HP from Mitsubishi (partial — 1 of 3)' },
  { id: 'SM-009', date: d('2026-11-05'), type: 'Allocation', itemId: 'ITM-001', qty: 2, warehouse: 'WH-001', ref: 'PRJ-003', note: 'Allocated to Uttara Tower VRF project' },
  { id: 'SM-010', date: d('2026-11-15'), type: 'Return', itemId: 'ITM-019', qty: 1, warehouse: 'WH-001', ref: 'PRJ-001', note: 'Unused refrigerant returned from Bogura site' },
];

// ═══ SUPPORT TICKETS ═══
export const SUPPORT_TICKETS = [
  { id: 'TKT-001', date: d('2026-11-25'), client: 'CRM-006', channel: 'Phone/IVR', category: 'Breakdown', subject: 'Cold storage temperature rising above 4°C', priority: 'Critical', status: 'Open', assignee: 'EMP-014', sla: '4 Hours', description: 'ACI Pharma reported cold storage Zone B temp reached 7.2°C. Possible compressor relay failure.' },
  { id: 'TKT-002', date: d('2026-11-24'), client: 'CRM-001', channel: 'WhatsApp', category: 'Maintenance', subject: 'Scheduled quarterly AC filter replacement', priority: 'Medium', status: 'In Progress', assignee: 'EMP-007', sla: '48 Hours', description: 'Quarterly filter change for all 8 FCUs at Grameen Danone factory floor.' },
  { id: 'TKT-003', date: d('2026-11-23'), client: 'CRM-003', channel: 'Email', category: 'Pre-Sales', subject: 'VRF capacity upgrade inquiry for 11th floor expansion', priority: 'Low', status: 'Open', assignee: 'EMP-008', sla: '72 Hours', description: 'Uttara Group considering adding 11th floor. Need VRF capacity assessment and quotation.' },
  { id: 'TKT-004', date: d('2026-11-22'), client: 'CRM-002', channel: 'Phone/IVR', category: 'Breakdown', subject: 'AHU Zone A abnormal vibration & noise', priority: 'High', status: 'Resolved', assignee: 'EMP-016', sla: '8 Hours', description: 'Square Pharma reported unusual vibration from AHU in Zone A. Belt tension adjusted and bearings lubricated on-site.' },
  { id: 'TKT-005', date: d('2026-11-20'), client: 'CRM-004', channel: 'Phone/IVR', category: 'Technical Support', subject: 'VFD parameter setting for blower startup', priority: 'Medium', status: 'Resolved', assignee: 'EMP-031', sla: '24 Hours', description: 'Bashundhara requested remote guidance on VFD ramp-up parameters for the new blower system.' },
  { id: 'TKT-006', date: d('2026-11-19'), client: 'CRM-008', channel: 'Email', category: 'Pre-Sales', subject: 'Central AC system proposal for new Narsingdi plant', priority: 'Medium', status: 'Open', assignee: 'EMP-008', sla: '72 Hours', description: 'Pran-RFL exploring central AC for their new production facility. Need site visit scheduling.' },
];

// ═══ LC / IMPORT & EXPORT RECORDS ═══
export const LC_RECORDS = [
  {
    id: 'LC-001',
    lcNumber: 'LC-2026-00451',
    tradeType: 'Import',
    lcType: 'Sight LC',
    poId: 'PO-001',
    bankId: 'BNK-002',
    beneficiaryBank: 'MUFG Bank Tokyo (BOTKJPJT)',
    supplierId: 'SUP-006',
    currency: 'USD',
    fxRate: 120,
    foreignAmount: 28443,
    openDate: d('2026-10-20'),
    latestShipDate: d('2026-12-15'),
    expiryDate: d('2027-01-20'),
    amount: 3413125,
    margin: 250000,
    bankCharges: 35000,
    freightCost: 180000,
    insuranceCost: 22000,
    dutyCost: 320000,
    clearingCost: 45000,
    incoterm: 'CIF Chattogram',
    portOfLoading: 'Kobe Port, Japan',
    portOfDischarge: 'Chattogram Sea Port, BD',
    vesselOrFlight: 'MV Maersk Dhaka · Voy 412',
    blOrAwbNumber: 'MAEU-98451203',
    hsCode: '8415.10.90',
    billOfEntry: 'C-194821 / 2026',
    cnfAgent: 'Bengal Port Clearing Ltd',
    stage: 'Customs & Duty Cleared',
    docsChecklist: {
      commercialInvoice: true,
      packingList: true,
      blOrAwb: true,
      originCert: true,
      insuranceNote: true,
      billOfEntry: true,
      bankAcceptance: false,
    },
    status: 'Active',
    settledAmount: 2000000,
    description: 'VRF Units import from Mitsubishi Electric — Japan origin',
  },
  {
    id: 'LC-002',
    lcNumber: 'LC-2026-00518',
    tradeType: 'Import',
    lcType: 'Deferred / Usance 90D',
    poId: 'PO-011',
    bankId: 'BNK-001',
    beneficiaryBank: 'Bank of China Shanghai (BKCHCNBJ300)',
    supplierId: 'SUP-008',
    currency: 'USD',
    fxRate: 120,
    foreignAmount: 56667,
    openDate: d('2026-11-05'),
    latestShipDate: d('2026-12-10'),
    expiryDate: d('2026-12-22'),
    amount: 6800000,
    margin: 680000,
    bankCharges: 58000,
    freightCost: 240000,
    insuranceCost: 34000,
    dutyCost: 510000,
    clearingCost: 65000,
    incoterm: 'CFR Chattogram',
    portOfLoading: 'Shanghai Port, China',
    portOfDischarge: 'Chattogram Sea Port, BD',
    vesselOrFlight: 'COSCO Harmony · Voy 108',
    blOrAwbNumber: 'COSU-66320194',
    hsCode: '8402.19.00',
    billOfEntry: 'Pending Arrival',
    cnfAgent: 'Apex Customs & Logistics',
    stage: 'Goods Shipped (B/L Issued)',
    docsChecklist: {
      commercialInvoice: true,
      packingList: true,
      blOrAwb: true,
      originCert: false,
      insuranceNote: true,
      billOfEntry: false,
      bankAcceptance: false,
    },
    status: 'Active',
    settledAmount: 0,
    description: 'Industrial Boilers import from Shanghai Heavy Industries',
  },
];

// ═══ ATTENDANCE RECORDS (today sample) ═══
export function generateAttendance(employees) {
  return employees.map((emp, i) => ({
    empId: emp.id,
    date: today,
    biometricIn: i < 45 ? '08:' + String(50 + (i % 15)).padStart(2, '0') : (i < 52 ? '09:' + String(10 + (i % 20)).padStart(2, '0') : null),
    biometricOut: i < 40 ? '17:' + String((i % 30)).padStart(2, '0') : null,
    mobileCheckIn: emp.role === 'EMP' || emp.role === 'PM' ? { time: '08:' + String(55 + (i % 10)).padStart(2, '0'), lat: 23.7461 + (i % 5) * 0.01, lng: 90.3742 + (i % 3) * 0.02, site: i % 3 === 0 ? 'Bogura Factory' : (i % 3 === 1 ? 'Pabna Pharma Plant' : 'Uttara Tower Site') } : null,
    status: emp.attendanceToday,
  }));
}

// ═══ MANAGEMENT FUNDS ═══
export const MANAGEMENT_FUNDS = [
  { id: 'MF-001', date: d('2026-01-15'), description: 'Capital injection — Q1 operations', amount: 25000000, type: 'Capital In', bankId: 'BNK-001' },
  { id: 'MF-002', date: d('2026-04-01'), description: 'Capital injection — Project expansion', amount: 15000000, type: 'Capital In', bankId: 'BNK-002' },
  { id: 'MF-003', date: d('2026-07-01'), description: 'Director loan for LC margin — Mitsubishi order', amount: 5000000, type: 'Director Loan', bankId: 'BNK-002' },
];

// Cash in hand balance
export const CASH_IN_HAND = 485000;

// ═══ PAYROLL SUMMARY (current month) ═══
export const PAYROLL_SUMMARY = {
  month: 'November 2026',
  totalMonthly: 2150000,
  totalDaily: 580000,
  totalHourly: 120000,
  totalGross: 2850000,
  totalDeductions: 285000,
  totalNet: 2565000,
  paidVia: 'BNK-003',
  status: 'Pending Approval',
};

// ═══ BANK TRANSACTIONS (recent) ═══
export const BANK_TRANSACTIONS = [
  { id: 'BT-001', date: d('2026-11-25'), bankId: 'BNK-001', type: 'Debit', amount: 500000, description: 'Fund transfer to BNK-002 for LC margin top-up', balance: 12500000 },
  { id: 'BT-002', date: d('2026-11-24'), bankId: 'BNK-003', type: 'Debit', amount: 2565000, description: 'October payroll disbursement', balance: 3800000 },
  { id: 'BT-003', date: d('2026-11-22'), bankId: 'BNK-001', type: 'Credit', amount: 3500000, description: 'Client payment — ACI Pharma final invoice PRJ-006', balance: 13000000 },
  { id: 'BT-004', date: d('2026-11-20'), bankId: 'BNK-002', type: 'Debit', amount: 2000000, description: 'Partial payment to Mitsubishi — PO-001', balance: 8200000 },
  { id: 'BT-005', date: d('2026-11-18'), bankId: 'BNK-001', type: 'Credit', amount: 5000000, description: 'Square Pharma milestone payment — PRJ-002 Phase 2', balance: 9500000 },
  { id: 'BT-006', date: d('2026-11-15'), bankId: 'BNK-003', type: 'Debit', amount: 85000, description: 'Utility bills — Tejgaon warehouse & Uttara office', balance: 6365000 },
];
