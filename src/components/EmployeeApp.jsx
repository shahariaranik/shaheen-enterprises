import React, { useState, useRef } from 'react';
import {
  MapPin,
  CheckSquare,
  Calendar,
  Banknote,
  Home,
  Users,
  FolderKanban,
  Wallet,
  Navigation,
  LogIn,
  LogOut as LogOutIcon,
  ChevronRight,
  Circle,
  CheckCircle2,
  Signal,
  Wifi,
  Battery,
  Package,
  Smartphone,
  Clock,
  Fingerprint,
  ArrowLeft,
  Search,
} from 'lucide-react';
import { useStore } from '../store';
import { DEMO_USERS, getEmployeeDayRecord, computeMonthlyAttendanceMetrics } from '../data/seedData';

const SITES = [
  { site: 'Grameen Danone Bogura Plant', lat: 24.8481, lng: 89.373 },
  { site: 'Square Pharma Pabna Cleanroom', lat: 24.0064, lng: 89.2372 },
  { site: 'Uttara Commercial Tower Site', lat: 23.8759, lng: 90.3795 },
  { site: 'Shaheen HQ — Tejgaon, Dhaka', lat: 23.7598, lng: 90.3914 },
];

function calcDaysInclusive(startStr, endStr) {
  if (!startStr || !endStr) return 1;
  const s = new Date(startStr);
  const e = new Date(endStr);
  if (isNaN(s) || isNaN(e) || e < s) return 1;
  return Math.floor((e - s) / 86400000) + 1;
}

export default function EmployeeApp() {
  const {
    currentUser,
    switchUser,
    employeeAppTab,
    setEmployeeAppTab,
    employees,
    projects,
    crmClients,
    products,
    attendance,
    leaveRequests,
    materialRequests,
    fieldVisits,
    payrollRuns,
    getAllTasks,
    getVisibleProjects,
    getProjectFinancials,
    checkIn,
    checkOut,
    updateTaskStatus,
    addTask,
    logFieldVisit,
    approveLeaveRequest,
    submitLeave,
    submitFundRequest,
    submitMaterialRequest,
    acceptCashSalary,
  } = useStore();

  const user = currentUser || DEMO_USERS[6];
  const empRecord = employees.find((e) => e.id === user.id) || employees[6];
  const isPmCapable = user.role === 'PM' || user.role === 'MD';

  const [pmMode, setPmMode] = useState(user.role === 'PM');
  const [selectedSiteIdx, setSelectedSiteIdx] = useState(2);
  const [taskFilter, setTaskFilter] = useState('All');

  // Leave state with Start & End Date pickers
  const [leaveType, setLeaveType] = useState('annual');
  const [leaveStartDate, setLeaveStartDate] = useState('2026-11-27');
  const [leaveEndDate, setLeaveEndDate] = useState('2026-11-28');
  const [leaveReason, setLeaveReason] = useState('');

  const [selectedPmProjectId, setSelectedPmProjectId] = useState(
    projects.find((p) => p.managerId === user.id)?.id || projects[0]?.id || 'PRJ-001'
  );
  const [pmProjectDetailOpen, setPmProjectDetailOpen] = useState(false);
  const [fundAmount, setFundAmount] = useState('');
  const [fundReason, setFundReason] = useState('');
  const [reqItemId, setReqItemId] = useState(products[0]?.id || 'ITM-001');
  const [reqQty, setReqQty] = useState(1);
  const [reqPurpose, setReqPurpose] = useState('');
  const [taskNotes, setTaskNotes] = useState({});

  // PM Mode: Assign Task to Employee
  const [pmShowAssignTask, setPmShowAssignTask] = useState(false);
  const [pmTaskTitle, setPmTaskTitle] = useState('');
  const [pmTaskAssignee, setPmTaskAssignee] = useState(employees[6]?.id || 'EMP-007');
  const [pmTaskDue, setPmTaskDue] = useState('2026-12-15');

  // PM Mode: Team People Hub (list | visits | leaves) + Selected Member
  const [pmTeamSubTab, setPmTeamSubTab] = useState('list');
  const [pmSelectedMemberId, setPmSelectedMemberId] = useState(null);
  const [pmTeamSearch, setPmTeamSearch] = useState('');
  const [pmGiveTaskTitle, setPmGiveTaskTitle] = useState('');
  const [pmGiveTaskProject, setPmGiveTaskProject] = useState(projects[0]?.id || 'PRJ-001');
  const [pmVisitProject, setPmVisitProject] = useState(projects[0]?.id || 'PRJ-001');
  const [pmVisitSite, setPmVisitSite] = useState('');
  const [pmVisitSummary, setPmVisitSummary] = useState('');
  const [pmVisitFilterEmp, setPmVisitFilterEmp] = useState('All');
  const [pmVisitFilterProj, setPmVisitFilterProj] = useState('All');

  // Hold-to-Check-In / Out (2 seconds) + Google/GPS Location Fetch + Map Visit Workflow
  const [attSubTab, setAttSubTab] = useState('checkin'); // checkin | visits
  const [appCalMonth, setAppCalMonth] = useState('2026-11');
  const [appSelectedCalDate, setAppSelectedCalDate] = useState('2026-11-26');
  const [holdProgress, setHoldProgress] = useState(0);
  const [holdingAction, setHoldingAction] = useState(false);
  const [lastFetchedLocation, setLastFetchedLocation] = useState(null);
  const holdTimerRef = useRef(null);

  const [visitSearchQuery, setVisitSearchQuery] = useState('Uttara Commercial Tower, Dhaka');
  const [visitDestCoords, setVisitDestCoords] = useState({ lat: 23.8759, lng: 90.3795, label: 'Uttara Commercial Tower, Dhaka' });
  const [visitProjectId, setVisitProjectId] = useState(projects[0]?.id || 'PRJ-001');
  const [visitPurpose, setVisitPurpose] = useState('');
  const [activeVisit, setActiveVisit] = useState(null); // { status: 'En Route' | 'In Visit', dest, projectId, purpose, startTime, startLoc, arrivalTime, arrivalLoc }
  const [visitEndNotes, setVisitEndNotes] = useState('');

  const fetchGoogleLocation = (fallback = SITES[selectedSiteIdx]) =>
    new Promise((resolve) => {
      const finish = (lat, lng, source) => {
        const loc = {
          lat,
          lng,
          site: fallback.site || visitDestCoords.label,
          googleMapsUrl: `https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}`,
          source,
          fetchedAt: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
        };
        setLastFetchedLocation(loc);
        resolve(loc);
      };
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => finish(pos.coords.latitude, pos.coords.longitude, 'Google / GPS Live'),
          () => finish(fallback.lat, fallback.lng, 'Google Maps Site Pin'),
          { timeout: 2500 }
        );
      } else {
        finish(fallback.lat, fallback.lng, 'Google Maps Site Pin');
      }
    });

  const startHoldCheck = (type) => {
    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    setHoldingAction(true);
    setHoldProgress(0);
    const startMs = Date.now();
    const duration = 2000; // 2 seconds hold
    holdTimerRef.current = setInterval(async () => {
      const elapsed = Date.now() - startMs;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setHoldProgress(pct);
      if (elapsed >= duration) {
        clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        setHoldingAction(false);
        setHoldProgress(0);
        const loc = await fetchGoogleLocation(SITES[selectedSiteIdx]);
        if (type === 'in') {
          checkIn(user.id, { site: loc.site, lat: loc.lat, lng: loc.lng, googleMapsUrl: loc.googleMapsUrl });
        } else {
          checkOut(user.id);
        }
      }
    }, 50);
  };

  const cancelHoldCheck = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingAction(false);
    setHoldProgress(0);
  };

  const searchMapDestination = async (e) => {
    e?.preventDefault();
    const q = visitSearchQuery.trim();
    if (!q) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q + ', Bangladesh')}`);
      const data = await res.json();
      if (Array.isArray(data) && data[0]) {
        setVisitDestCoords({
          lat: Number(data[0].lat),
          lng: Number(data[0].lon),
          label: data[0].display_name.split(',').slice(0, 2).join(', '),
        });
        return;
      }
    } catch {
      // Fallback to preset coordinates below
    }
    const preset = SITES.find((s) => s.site.toLowerCase().includes(q.toLowerCase())) || SITES[selectedSiteIdx];
    setVisitDestCoords({ lat: preset.lat, lng: preset.lng, label: q });
  };

  const activePmMode = isPmCapable && pmMode;
  const userAttendance = attendance.find((a) => a.empId === user.id);
  const isCheckedIn = Boolean(userAttendance?.mobileCheckIn && !userAttendance?.mobileCheckIn?.checkOut);
  const computedLeaveDays = calcDaysInclusive(leaveStartDate, leaveEndDate);

  const myAssignedTasks = getAllTasks().filter((t) => t.assignee === user.id);
  const myAssignedVisits = fieldVisits.filter((v) => v.empId === user.id);

  const filteredTasks = myAssignedTasks.filter((t) => {
    if (taskFilter === 'Active') return t.status !== 'Completed';
    if (taskFilter === 'Done') return t.status === 'Completed';
    return true;
  });

  const myProjects = getVisibleProjects();
  const activePmProject = myProjects.find((p) => p.id === selectedPmProjectId) || myProjects[0] || projects[0];

  const payCalc = (() => {
    const base = empRecord.baseSalary;
    if (empRecord.payType === 'daily') {
      const daysWorked = 24;
      const gross = base * daysWorked;
      const deduction = Math.round(gross * 0.05);
      return { label: `Daily Wage (24 days × ৳${base.toLocaleString()})`, gross, deduction, net: gross - deduction };
    }
    if (empRecord.payType === 'hourly') {
      const hoursWorked = 192;
      const gross = base * hoursWorked;
      const deduction = Math.round(gross * 0.05);
      return { label: `Hourly Payout (192 hrs × ৳${base.toLocaleString()})`, gross, deduction, net: gross - deduction };
    }
    const gross = base;
    const deduction = Math.round(gross * 0.1);
    return { label: 'Monthly Fixed Salary', gross, deduction, net: gross - deduction };
  })();

  const empTabs = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'attendance', label: 'Check-In', icon: MapPin },
    { key: 'tasks', label: 'Tasks', icon: CheckSquare },
    { key: 'leave', label: 'Leave', icon: Calendar },
    { key: 'pay', label: 'Payslip', icon: Banknote },
  ];

  const pmTabs = [
    { key: 'home', label: 'Projects', icon: FolderKanban },
    { key: 'tasks', label: 'Tasks', icon: CheckSquare },
    { key: 'fund', label: 'Funds', icon: Wallet },
    { key: 'stock', label: 'Stock', icon: Package },
    { key: 'team', label: 'Team', icon: Users },
  ];

  const tabs = activePmMode ? pmTabs : empTabs;
  const currentTab = tabs.some((t) => t.key === employeeAppTab) ? employeeAppTab : 'home';

  const handleLeaveSubmit = (e) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    submitLeave(user.id, leaveType, computedLeaveDays, leaveReason.trim(), leaveStartDate, leaveEndDate);
    setLeaveReason('');
  };

  const handleFundSubmit = (e) => {
    e.preventDefault();
    const amt = Number(fundAmount);
    if (!amt || amt <= 0 || !fundReason.trim()) return;
    submitFundRequest(activePmProject.id, amt, fundReason.trim());
    setFundAmount('');
    setFundReason('');
  };

  return (
    <div className="flex flex-col xl:flex-row items-start justify-center gap-6">
      {/* Contextual Sidebar Panel (Desktop) */}
      <div className="w-full xl:w-80 space-y-4 shrink-0">
        <div className="card space-y-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-bold text-ink">Mobile Employee Companion</h2>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Every tap inside the phone syncs live with the Web ERP: GPS check-ins appear in HRM Attendance, leave dates route to Approvals, and task updates recalculate Project %.
          </p>

          <div className="pt-2 border-t border-border space-y-2">
            <div className="section-label">Preview As Profile</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  switchUser('EMP-007');
                  setPmMode(false);
                  setEmployeeAppTab('home');
                }}
                className={`p-2.5 rounded-2xl border text-left text-xs transition-all ${
                  user.id === 'EMP-007' ? 'border-accent bg-status-blue-bg text-accent font-semibold' : 'border-border hover:bg-canvas-light'
                }`}
              >
                <div>Abdul Karim</div>
                <div className="text-[10px] opacity-75">Field Tech (EMP)</div>
              </button>
              <button
                onClick={() => {
                  switchUser('EMP-006');
                  setPmMode(true);
                  setEmployeeAppTab('home');
                }}
                className={`p-2.5 rounded-2xl border text-left text-xs transition-all ${
                  user.id === 'EMP-006' ? 'border-accent bg-status-blue-bg text-accent font-semibold' : 'border-border hover:bg-canvas-light'
                }`}
              >
                <div>Tanvir Rahman</div>
                <div className="text-[10px] opacity-75">Project Lead (PM)</div>
              </button>
            </div>
          </div>

          {isPmCapable && (
            <div className="pt-2 border-t border-border">
              <div className="section-label mb-2">App Mode</div>
              <div className="grid grid-cols-2 gap-1.5 bg-canvas-light p-1 rounded-xl border border-border">
                <button
                  onClick={() => {
                    setPmMode(false);
                    setEmployeeAppTab('home');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    !pmMode ? 'bg-white text-ink shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  Employee
                </button>
                <button
                  onClick={() => {
                    setPmMode(true);
                    setEmployeeAppTab('home');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    pmMode ? 'bg-white text-accent shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  PM Mode
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="card space-y-2 hidden xl:block">
          <div className="section-label">Live Sync Status</div>
          <div className="text-xs text-ink-secondary flex justify-between py-1 border-b border-border">
            <span>Biometric Punch:</span>
            <span className="font-semibold text-ink">{userAttendance?.biometricIn || 'Not punched'}</span>
          </div>
          <div className="text-xs text-ink-secondary flex justify-between py-1 border-b border-border">
            <span>Mobile GPS:</span>
            <span className="font-semibold text-ink">{userAttendance?.mobileCheckIn?.time || 'Pending'}</span>
          </div>
          <div className="text-xs text-ink-secondary flex justify-between py-1">
            <span>Pay Structure:</span>
            <span className="font-semibold capitalize text-ink">{empRecord.payType}</span>
          </div>
        </div>
      </div>

      {/* Smartphone Frame (Apple-style squircle) */}
      <div className="w-full sm:w-auto flex justify-center">
        <div className="w-full sm:w-[385px] sm:h-[790px] bg-white sm:bg-gray-900 sm:rounded-[48px] sm:p-3 sm:shadow-2xl sm:border-[3px] sm:border-gray-800 relative flex flex-col overflow-hidden">
          {/* Status Bar */}
          <div className="hidden sm:flex items-center justify-between px-6 pt-2 pb-1.5 text-white text-[11px] font-semibold relative shrink-0">
            <span>14:45</span>
            <div className="w-24 h-5 bg-black rounded-full absolute left-1/2 -translate-x-1/2 top-1.5 flex items-center justify-end pr-2">
              <span className="w-2 h-2 rounded-full bg-gray-800 border border-gray-700" />
            </div>
            <div className="flex items-center gap-1.5">
              <Signal className="w-3 h-3" />
              <Wifi className="w-3 h-3" />
              <Battery className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Inner Screen */}
          <div className="flex-1 bg-canvas-light sm:rounded-[36px] overflow-hidden flex flex-col border border-border sm:border-0">
            {/* App Top Bar */}
            <div className="bg-white border-b border-border px-4 py-3 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-ink text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {user.avatar}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-ink truncate">{user.name}</div>
                  <div className="text-[10px] text-ink-muted truncate">
                    {empRecord.designation} · {activePmMode ? 'PM Mode' : empRecord.id}
                  </div>
                </div>
              </div>
              {isPmCapable && (
                <button
                  onClick={() => {
                    setPmMode(!pmMode);
                    setEmployeeAppTab('home');
                  }}
                  className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-status-blue-bg text-status-blue border border-blue-200"
                >
                  {activePmMode ? '→ Employee' : '→ PM Mode'}
                </button>
              )}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* ═════ GENERAL EMPLOYEE: HOME ═════ */}
              {!activePmMode && currentTab === 'home' && (
                <>
                  {/* Cash Salary Receipt Confirmation (if Cash Payroll paid and awaiting employee acceptance) */}
                  {(payrollRuns || [])
                    .filter((run) => run.cashPaid)
                    .map((run) => {
                      const item = run.items.find(
                        (i) => i.empId === user.id && !i.removed && i.paymentMethod === 'Cash' && !i.cashAccepted
                      );
                      if (!item) return null;
                      return (
                        <div key={run.id} className="bg-amber-50 rounded-2xl border border-amber-300 p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-ink">Cash Salary Ready — {run.monthLabel}</span>
                            <span className="pill-amber text-[10px]">Confirm Receipt</span>
                          </div>
                          <div className="text-[11px] text-ink-secondary">
                            Accounting has disbursed your net cash salary of <strong>৳{item.net.toLocaleString('en-IN')}</strong>. Tap below once you have received the cash in hand.
                          </div>
                          <button
                            type="button"
                            onClick={() => acceptCashSalary(run.monthKey, user.id)}
                            className="btn-primary w-full py-2 text-xs inline-flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Accept Cash Received (৳{item.net.toLocaleString('en-IN')})
                          </button>
                        </div>
                      );
                    })}

                  {/* Status Banner */}
                  <div className="bg-white rounded-2xl border border-border p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-ink-muted">Today · 26 Nov 2026</div>
                        <div className="text-base font-bold text-ink">Ready for Duty</div>
                      </div>
                      <span className={isCheckedIn ? 'pill-green' : 'pill-amber'}>
                        {isCheckedIn ? '● Checked In' : 'Off Site'}
                      </span>
                    </div>

                    {/* Quick Tap Actions */}
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      <button
                        onClick={() => setEmployeeAppTab('attendance')}
                        className="flex flex-col items-center gap-1 p-2 rounded-2xl bg-status-green-bg/60 text-status-green active:scale-95 transition-transform"
                      >
                        <MapPin className="w-4 h-4" />
                        <span className="text-[10px] font-semibold">Check-In</span>
                      </button>
                      <button
                        onClick={() => setEmployeeAppTab('leave')}
                        className="flex flex-col items-center gap-1 p-2 rounded-2xl bg-status-blue-bg/70 text-status-blue active:scale-95 transition-transform"
                      >
                        <Calendar className="w-4 h-4" />
                        <span className="text-[10px] font-semibold">Leave</span>
                      </button>
                      <button
                        onClick={() => setEmployeeAppTab('tasks')}
                        className="flex flex-col items-center gap-1 p-2 rounded-2xl bg-status-amber-bg/70 text-status-amber active:scale-95 transition-transform"
                      >
                        <CheckSquare className="w-4 h-4" />
                        <span className="text-[10px] font-semibold">Tasks</span>
                      </button>
                      <button
                        onClick={() => setEmployeeAppTab('pay')}
                        className="flex flex-col items-center gap-1 p-2 rounded-2xl bg-gray-100 text-ink active:scale-95 transition-transform"
                      >
                        <Banknote className="w-4 h-4" />
                        <span className="text-[10px] font-semibold">Payslip</span>
                      </button>
                    </div>
                  </div>

                  {/* Summary Tiles */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-white rounded-2xl border border-border p-3.5">
                      <div className="text-[10px] uppercase font-semibold text-ink-muted">Assigned Work</div>
                      <div className="text-xl font-bold text-ink mt-0.5">{myAssignedTasks.length}</div>
                      <div className="text-[10px] text-ink-muted">
                        {myAssignedTasks.filter((t) => t.status === 'Completed').length} completed
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-border p-3.5">
                      <div className="text-[10px] uppercase font-semibold text-ink-muted">Leave Balance</div>
                      <div className="text-xl font-bold text-ink mt-0.5">
                        {empRecord.leaveBalance.annual + empRecord.leaveBalance.sick + empRecord.leaveBalance.casual}d
                      </div>
                      <div className="text-[10px] text-ink-muted">Annual / Sick / Casual</div>
                    </div>
                  </div>

                  {/* Next Tasks */}
                  <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink">My Next Tasks</span>
                      <button onClick={() => setEmployeeAppTab('tasks')} className="text-[11px] font-medium text-accent">
                        View All
                      </button>
                    </div>
                    {myAssignedTasks.slice(0, 3).map((t) => (
                      <div key={t.id} className="p-2.5 rounded-xl bg-canvas-light border border-border">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ink truncate">{t.title}</span>
                          <span className={t.status === 'Completed' ? 'pill-green' : t.status === 'In Progress' ? 'pill-amber' : 'pill-gray'}>
                            {t.status}
                          </span>
                        </div>
                        <div className="text-[10px] text-ink-muted mt-0.5 truncate">{t.projectName}</div>
                      </div>
                    ))}
                  </div>

                  {/* Assigned Site Visits */}
                  {myAssignedVisits.length > 0 && (
                    <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                      <span className="text-xs font-bold text-ink">My Assigned Site Visits ({myAssignedVisits.length})</span>
                      {myAssignedVisits.slice(0, 3).map((v) => (
                        <div key={v.id} className="p-2.5 rounded-xl bg-status-blue-bg/50 border border-blue-200/70">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-ink truncate">{v.site}</span>
                            <span className="pill-blue">{v.projectId}</span>
                          </div>
                          <div className="text-[10px] text-ink-secondary mt-0.5">{v.summary}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ═════ GENERAL EMPLOYEE: GPS ATTENDANCE & SITE VISITS ═════ */}
              {!activePmMode && currentTab === 'attendance' && (
                <div className="space-y-3">
                  {/* Sub-Tab Toggle: Check-In/Out vs Map Visits */}
                  <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-2xl border border-border">
                    <button
                      type="button"
                      onClick={() => setAttSubTab('checkin')}
                      className={`py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        attSubTab === 'checkin' ? 'bg-ink text-white' : 'text-ink-muted'
                      }`}
                    >
                      Hold Check-In / Out
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttSubTab('visits')}
                      className={`py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        attSubTab === 'visits' ? 'bg-ink text-white' : 'text-ink-muted'
                      }`}
                    >
                      Map Visits ({myAssignedVisits.length})
                    </button>
                  </div>

                  {attSubTab === 'checkin' ? (
                    <>
                      <div className="bg-white rounded-2xl border border-border p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-ink">
                            <Navigation className="w-4 h-4 text-accent" />
                            <span>GPS Site Check-In (Hold 2s)</span>
                          </div>
                          <span className={isCheckedIn ? 'pill-green' : 'pill-gray'}>
                            {isCheckedIn ? 'Active' : 'Idle'}
                          </span>
                        </div>
                        <div>
                          <label className="block text-[11px] text-ink-muted mb-1">Select Work Site</label>
                          <select
                            value={selectedSiteIdx}
                            onChange={(e) => setSelectedSiteIdx(Number(e.target.value))}
                            className="input-field text-xs py-2"
                          >
                            {SITES.map((s, idx) => (
                              <option key={idx} value={idx}>{s.site}</option>
                            ))}
                          </select>
                        </div>
                        <div className="p-2.5 rounded-xl bg-canvas-light border border-border text-[11px] text-ink-secondary space-y-1">
                          <div className="flex items-center justify-between">
                            <span>Google / GPS Coordinates</span>
                            <span className="font-mono font-medium">
                              {(lastFetchedLocation?.lat ?? SITES[selectedSiteIdx].lat).toFixed(4)}°N, {(lastFetchedLocation?.lng ?? SITES[selectedSiteIdx].lng).toFixed(4)}°E
                            </span>
                          </div>
                          {lastFetchedLocation && (
                            <div className="text-[10px] text-accent flex items-center justify-between">
                              <span>{lastFetchedLocation.source}</span>
                              <span>Fetched {lastFetchedLocation.fetchedAt}</span>
                            </div>
                          )}
                        </div>

                        {/* Hold for 2 seconds button */}
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onMouseDown={() => startHoldCheck(isCheckedIn ? 'out' : 'in')}
                            onMouseUp={cancelHoldCheck}
                            onMouseLeave={cancelHoldCheck}
                            onTouchStart={() => startHoldCheck(isCheckedIn ? 'out' : 'in')}
                            onTouchEnd={cancelHoldCheck}
                            className={`relative overflow-hidden w-full py-3.5 rounded-2xl text-white font-semibold text-sm flex items-center justify-center gap-2 select-none transition-transform active:scale-[0.99] ${
                              isCheckedIn ? 'bg-status-red' : 'bg-status-green'
                            }`}
                          >
                            {holdingAction && (
                              <div
                                className="absolute inset-y-0 left-0 bg-black/25 transition-all duration-75"
                                style={{ width: `${holdProgress}%` }}
                              />
                            )}
                            <span className="relative z-10 inline-flex items-center gap-2">
                              {isCheckedIn ? <LogOutIcon className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                              {holdingAction
                                ? `Hold... ${holdProgress}%`
                                : isCheckedIn
                                ? 'Hold 2s to Check Out'
                                : 'Hold 2s to Check In'}
                            </span>
                          </button>
                          <div className="text-[10px] text-center text-ink-muted">
                            Press and hold for 2 seconds — fetches live location from Google/GPS
                          </div>
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                        <div className="text-xs font-bold text-ink flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-ink-muted" /> Today&apos;s Attendance Log
                        </div>
                        <div className="p-3 rounded-xl bg-canvas-light border border-border text-xs space-y-1.5">
                          <div className="flex justify-between"><span className="text-ink-muted">Fingerprint In</span><span className="font-semibold">{userAttendance?.biometricIn || '—'}</span></div>
                          <div className="flex justify-between"><span className="text-ink-muted">Fingerprint Out</span><span className="font-semibold">{userAttendance?.biometricOut || '—'}</span></div>
                          <div className="flex justify-between"><span className="text-ink-muted">Mobile GPS In</span><span className="font-semibold text-status-green">{userAttendance?.mobileCheckIn?.time || '—'}</span></div>
                          <div className="flex justify-between"><span className="text-ink-muted">Site</span><span className="font-medium truncate max-w-[160px]">{userAttendance?.mobileCheckIn?.site || '—'}</span></div>
                          {userAttendance?.mobileCheckIn?.checkOut && (
                            <div className="flex justify-between"><span className="text-ink-muted">Mobile Out</span><span className="font-semibold text-status-red">{userAttendance.mobileCheckIn.checkOut}</span></div>
                          )}
                        </div>
                      </div>

                      {/* My Attendance Calendar */}
                      {(() => {
                        const [yr, mo] = appCalMonth.split('-').map(Number);
                        const daysInMo = new Date(yr, mo, 0).getDate();
                        const firstDow = new Date(yr, mo - 1, 1).getDay();
                        const cells = [];
                        for (let i = 0; i < firstDow; i++) cells.push(null);
                        for (let d = 1; d <= daysInMo; d++) {
                          const ds = `${yr}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                          cells.push({ day: d, ds, rec: getEmployeeDayRecord(empRecord, ds, attendance) });
                        }
                        const dayRec = getEmployeeDayRecord(empRecord, appSelectedCalDate, attendance);
                        const metrics = computeMonthlyAttendanceMetrics(empRecord, appCalMonth, attendance);
                        return (
                          <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs font-bold text-ink flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-accent" /> Attendance Calendar
                              </div>
                              <select
                                value={appCalMonth}
                                onChange={(e) => {
                                  setAppCalMonth(e.target.value);
                                  setAppSelectedCalDate(`${e.target.value}-01`);
                                }}
                                className="input-field text-[11px] py-1 px-2 w-32"
                              >
                                <option value="2026-11">Nov 2026</option>
                                <option value="2026-10">Oct 2026</option>
                                <option value="2026-09">Sep 2026</option>
                              </select>
                            </div>
                            <div className="text-[10px] text-ink-muted flex justify-between">
                              <span>{metrics.daysWorked}d worked · {metrics.totalHours}h logged</span>
                              <span>{metrics.absentDays} absent · {metrics.lateDays} late</span>
                            </div>

                            <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-semibold text-ink-muted">
                              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                                <div key={i}>{d}</div>
                              ))}
                            </div>
                            <div className="grid grid-cols-7 gap-1">
                              {cells.map((c, idx) => {
                                if (!c) return <div key={idx} className="h-8" />;
                                const st = c.rec.status;
                                const isSel = appSelectedCalDate === c.ds;
                                const cls =
                                  st === 'present'
                                    ? 'bg-emerald-50 border-emerald-200 text-status-green'
                                    : st === 'late'
                                    ? 'bg-amber-50 border-amber-200 text-status-amber'
                                    : st === 'absent'
                                    ? 'bg-red-50 border-red-200 text-status-red'
                                    : 'bg-gray-50 border-gray-200 text-ink-muted';
                                return (
                                  <button
                                    key={c.ds}
                                    type="button"
                                    onClick={() => setAppSelectedCalDate(c.ds)}
                                    className={`h-8 rounded-lg border text-[10px] font-bold flex items-center justify-center ${cls} ${
                                      isSel ? 'ring-2 ring-accent' : ''
                                    }`}
                                  >
                                    {c.day}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="p-2.5 rounded-xl bg-canvas-light border border-border text-[11px] flex items-center justify-between">
                              <div>
                                <div className="font-bold text-ink">{appSelectedCalDate}</div>
                                <div className="text-ink-muted">
                                  In: {dayRec.biometricIn || '—'} · Out: {dayRec.biometricOut || '—'}
                                </div>
                              </div>
                              <span
                                className={
                                  dayRec.status === 'present'
                                    ? 'pill-green text-[10px]'
                                    : dayRec.status === 'late'
                                    ? 'pill-amber text-[10px]'
                                    : dayRec.status === 'absent'
                                    ? 'pill-red text-[10px]'
                                    : 'pill-gray text-[10px]'
                                }
                              >
                                {dayRec.status}
                              </span>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Check-In / Check-Out History */}
                      <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                        <div className="text-xs font-bold text-ink">Check-In / Check-Out History</div>
                        <div className="space-y-1.5 max-h-40 overflow-y-auto">
                          {[26, 25, 24, 23, 22, 21, 19, 18].map((d) => {
                            const ds = `2026-11-${String(d).padStart(2, '0')}`;
                            const r = getEmployeeDayRecord(empRecord, ds, attendance);
                            return (
                              <div key={ds} className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-canvas-light border border-border text-[11px]">
                                <span className="font-semibold text-ink">{ds}</span>
                                <span className="text-ink-muted">
                                  In {r.biometricIn || '—'} · Out {r.biometricOut || '—'}
                                </span>
                                <span
                                  className={
                                    r.status === 'present'
                                      ? 'pill-green text-[9px]'
                                      : r.status === 'late'
                                      ? 'pill-amber text-[9px]'
                                      : 'pill-red text-[9px]'
                                  }
                                >
                                  {r.status}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  ) : (
                    /* STREAMLINED GOOGLE MAP VISIT WORKFLOW */
                    <div className="space-y-3">
                      {!activeVisit ? (
                        <div className="bg-white rounded-2xl border border-border p-3.5 space-y-3">
                          <div className="text-xs font-bold text-ink flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-accent" /> Visit — Search Company on Google Maps
                          </div>

                          <form onSubmit={searchMapDestination} className="flex gap-1.5">
                            <div className="relative flex-1">
                              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={visitSearchQuery}
                                onChange={(e) => setVisitSearchQuery(e.target.value)}
                                placeholder="Search company on Google Maps..."
                                className="input-field pl-8 text-xs py-1.5"
                              />
                            </div>
                            <button type="submit" className="btn-secondary text-xs px-2.5 py-1.5">Pin</button>
                          </form>

                          {/* Quick Company Chips */}
                          <div className="flex flex-wrap gap-1">
                            {crmClients.slice(0, 4).map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  const q = `${c.name}, ${c.address}`;
                                  setVisitSearchQuery(q);
                                  setVisitDestCoords((prev) => ({ ...prev, label: q }));
                                }}
                                className="px-2 py-0.5 rounded-full bg-canvas-light border border-border text-[10px] text-ink-secondary hover:border-accent"
                              >
                                {c.name.split(' ')[0]}
                              </button>
                            ))}
                          </div>

                          {/* Google Maps Embed */}
                          <div className="rounded-xl overflow-hidden border border-border h-36 bg-canvas-light">
                            <iframe
                              title="Company Location Google Map"
                              width="100%"
                              height="100%"
                              style={{ border: 0 }}
                              loading="lazy"
                              src={`https://maps.google.com/maps?q=${encodeURIComponent(visitDestCoords.label)}&z=14&output=embed`}
                            />
                          </div>

                          <div className="text-[10px] text-ink-muted flex justify-between">
                            <span className="truncate pr-2">Location: <strong>{visitDestCoords.label}</strong></span>
                            <span className="font-mono shrink-0">{visitDestCoords.lat.toFixed(4)}, {visitDestCoords.lng.toFixed(4)}</span>
                          </div>

                          <select
                            value={visitProjectId}
                            onChange={(e) => setVisitProjectId(e.target.value)}
                            className="input-field text-xs py-1.5"
                          >
                            {projects.map((p) => (
                              <option key={p.id} value={p.id}>{p.id} — {p.name}</option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={async () => {
                              const startLoc = await fetchGoogleLocation({
                                site: visitDestCoords.label,
                                lat: visitDestCoords.lat,
                                lng: visitDestCoords.lng,
                              });
                              setActiveVisit({
                                status: 'En Route',
                                dest: visitDestCoords.label,
                                destCoords: visitDestCoords,
                                projectId: visitProjectId,
                                startTime: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
                                startLoc,
                              });
                            }}
                            className="btn-primary w-full py-2.5 text-xs inline-flex items-center justify-center gap-1.5"
                          >
                            <Navigation className="w-3.5 h-3.5" /> Start Visit
                          </button>
                        </div>
                      ) : (
                        <div className="bg-white rounded-2xl border border-emerald-200 p-3.5 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-ink">Visit in Progress</span>
                            <span className={activeVisit.status === 'En Route' ? 'pill-amber' : 'pill-green'}>
                              {activeVisit.status === 'En Route' ? 'En Route' : 'Arrived · In Visit'}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-xl bg-canvas-light border border-border text-[11px] space-y-1">
                            <div className="font-bold text-ink">{activeVisit.dest}</div>
                            <div className="text-ink-muted">Project: {activeVisit.projectId}</div>
                            <div className="text-ink-secondary">
                              Started: <strong>{activeVisit.startTime}</strong> ({activeVisit.startLoc.lat.toFixed(4)}, {activeVisit.startLoc.lng.toFixed(4)})
                            </div>
                            {activeVisit.arrivalTime && (
                              <div className="text-status-green">
                                Arrived: <strong>{activeVisit.arrivalTime}</strong> ({activeVisit.arrivalLoc.lat.toFixed(4)}, {activeVisit.arrivalLoc.lng.toFixed(4)})
                              </div>
                            )}
                          </div>

                          <div className="rounded-xl overflow-hidden border border-border h-28 bg-canvas-light">
                            <iframe
                              title="Active Visit Map"
                              width="100%"
                              height="100%"
                              style={{ border: 0 }}
                              loading="lazy"
                              src={`https://maps.google.com/maps?q=${encodeURIComponent(activeVisit.dest)}&z=15&output=embed`}
                            />
                          </div>

                          {activeVisit.status === 'En Route' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                const arrivalLoc = await fetchGoogleLocation({
                                  site: activeVisit.dest,
                                  lat: activeVisit.destCoords.lat,
                                  lng: activeVisit.destCoords.lng,
                                });
                                setActiveVisit((prev) => ({
                                  ...prev,
                                  status: 'In Visit',
                                  arrivalTime: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
                                  arrivalLoc,
                                }));
                              }}
                              className="btn-primary w-full py-2.5 text-xs inline-flex items-center justify-center gap-1.5"
                            >
                              <MapPin className="w-3.5 h-3.5" /> Arrived at Location
                            </button>
                          ) : (
                            <div className="space-y-2">
                              <label className="block text-[11px] font-semibold text-ink">Visit Note (End Visit Details)</label>
                              <textarea
                                rows={3}
                                value={visitEndNotes}
                                onChange={(e) => setVisitEndNotes(e.target.value)}
                                placeholder="Write all visit details, client feedback, and work done..."
                                className="input-field text-xs"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const endLoc = await fetchGoogleLocation({
                                    site: activeVisit.dest,
                                    lat: activeVisit.destCoords.lat,
                                    lng: activeVisit.destCoords.lng,
                                  });
                                  const endTime = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
                                  logFieldVisit({
                                    empId: user.id,
                                    projectId: activeVisit.projectId,
                                    site: activeVisit.dest,
                                    summary: `${visitEndNotes.trim() || 'Visit completed'} (Start ${activeVisit.startTime}, Arrived ${activeVisit.arrivalTime}, End ${endTime} @ ${endLoc.lat.toFixed(4)},${endLoc.lng.toFixed(4)})`,
                                    status: 'Completed',
                                  });
                                  setActiveVisit(null);
                                  setVisitEndNotes('');
                                }}
                                className="w-full py-2.5 rounded-2xl bg-status-red text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> End Visit &amp; Save Note
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Recent Visits */}
                      {myAssignedVisits.length > 0 && (
                        <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                          <div className="text-xs font-bold text-ink">My Recent Visits ({myAssignedVisits.length})</div>
                          <div className="space-y-1.5 max-h-36 overflow-y-auto">
                            {myAssignedVisits.slice(0, 4).map((v) => (
                              <div key={v.id} className="p-2 rounded-xl bg-canvas-light border border-border text-[11px]">
                                <div className="flex justify-between font-semibold text-ink">
                                  <span className="truncate pr-2">{v.site}</span>
                                  <span className="pill-green text-[9px]">{v.status}</span>
                                </div>
                                <div className="text-ink-muted mt-0.5">{v.summary}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ═════ GENERAL EMPLOYEE: TASKS ═════ */}
              {!activePmMode && currentTab === 'tasks' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-xs font-bold text-ink">Assigned Work ({filteredTasks.length})</span>
                    <div className="flex gap-1">
                      {['All', 'Active', 'Done'].map((f) => (
                        <button
                          key={f}
                          onClick={() => setTaskFilter(f)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                            taskFilter === f ? 'bg-ink text-white' : 'bg-white border border-border text-ink-muted'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredTasks.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-border p-6 text-center text-xs text-ink-muted">
                      No tasks in this view.
                    </div>
                  ) : (
                    filteredTasks.map((t) => (
                      <div key={t.id} className="bg-white rounded-2xl border border-border p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-ink">{t.title}</div>
                            <div className="text-[11px] text-ink-muted">{t.projectName}</div>
                            <div className="text-[10px] text-ink-muted mt-0.5">
                              {t.id} · Due {new Date(t.dueDate).toLocaleDateString()}
                            </div>
                          </div>
                          <span className={t.status === 'Completed' ? 'pill-green' : t.status === 'In Progress' ? 'pill-amber' : 'pill-gray'}>
                            {t.status}
                          </span>
                        </div>
                        <input
                          type="text"
                          placeholder="Add quick field update note..."
                          value={taskNotes[t.id] || ''}
                          onChange={(e) => setTaskNotes({ ...taskNotes, [t.id]: e.target.value })}
                          className="input-field text-xs py-1.5"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => updateTaskStatus(t.projectId, t.id, 'In Progress')}
                            className={`py-2 rounded-xl text-[11px] font-semibold border ${
                              t.status === 'In Progress' ? 'bg-status-amber-bg border-amber-300 text-status-amber' : 'bg-white border-border text-ink-secondary'
                            }`}
                          >
                            In Progress
                          </button>
                          <button
                            onClick={() => updateTaskStatus(t.projectId, t.id, 'Completed')}
                            className={`py-2 rounded-xl text-[11px] font-semibold border ${
                              t.status === 'Completed' ? 'bg-status-green-bg border-emerald-300 text-status-green' : 'bg-accent text-white border-accent'
                            }`}
                          >
                            Completed
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ═════ GENERAL EMPLOYEE: LEAVE WITH DATE PICKER ═════ */}
              {!activePmMode && currentTab === 'leave' && (
                <div className="space-y-3">
                  {/* Balances */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white rounded-2xl border border-border p-2.5 text-center">
                      <div className="text-[10px] text-ink-muted uppercase font-semibold">Annual</div>
                      <div className="text-lg font-bold text-ink">{empRecord.leaveBalance.annual}d</div>
                    </div>
                    <div className="bg-white rounded-2xl border border-border p-2.5 text-center">
                      <div className="text-[10px] text-ink-muted uppercase font-semibold">Sick</div>
                      <div className="text-lg font-bold text-ink">{empRecord.leaveBalance.sick}d</div>
                    </div>
                    <div className="bg-white rounded-2xl border border-border p-2.5 text-center">
                      <div className="text-[10px] text-ink-muted uppercase font-semibold">Casual</div>
                      <div className="text-lg font-bold text-ink">{empRecord.leaveBalance.casual}d</div>
                    </div>
                  </div>

                  {/* Apply Leave Form with Date Selection */}
                  <form onSubmit={handleLeaveSubmit} className="bg-white rounded-2xl border border-border p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-ink">Apply for Leave</div>
                      <span className="pill-blue">{computedLeaveDays} Day(s)</span>
                    </div>

                    {/* Leave Type Pills */}
                    <div className="grid grid-cols-3 gap-1.5 bg-canvas-light p-1 rounded-xl border border-border">
                      {[
                        { id: 'annual', label: 'Annual' },
                        { id: 'sick', label: 'Sick' },
                        { id: 'casual', label: 'Casual' },
                      ].map((lt) => (
                        <button
                          key={lt.id}
                          type="button"
                          onClick={() => setLeaveType(lt.id)}
                          className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                            leaveType === lt.id ? 'bg-white text-ink shadow-xs' : 'text-ink-muted'
                          }`}
                        >
                          {lt.label}
                        </button>
                      ))}
                    </div>

                    {/* From & To Date Pickers */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-ink-muted mb-1">From Date</label>
                        <input
                          type="date"
                          value={leaveStartDate}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLeaveStartDate(val);
                            if (val > leaveEndDate) setLeaveEndDate(val);
                          }}
                          className="input-field text-xs py-1.5 px-2"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-ink-muted mb-1">To Date</label>
                        <input
                          type="date"
                          min={leaveStartDate}
                          value={leaveEndDate}
                          onChange={(e) => setLeaveEndDate(e.target.value)}
                          className="input-field text-xs py-1.5 px-2"
                          required
                        />
                      </div>
                    </div>

                    {/* Quick Date Presets */}
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setLeaveStartDate('2026-11-26');
                          setLeaveEndDate('2026-11-26');
                        }}
                        className="px-2.5 py-1 rounded-full bg-canvas-light border border-border text-[10px] font-medium text-ink-secondary"
                      >
                        Today (1d)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLeaveStartDate('2026-11-27');
                          setLeaveEndDate('2026-11-27');
                        }}
                        className="px-2.5 py-1 rounded-full bg-canvas-light border border-border text-[10px] font-medium text-ink-secondary"
                      >
                        Tomorrow (1d)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLeaveStartDate('2026-11-27');
                          setLeaveEndDate('2026-11-29');
                        }}
                        className="px-2.5 py-1 rounded-full bg-canvas-light border border-border text-[10px] font-medium text-ink-secondary"
                      >
                        3 Days
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={leaveReason}
                      onChange={(e) => setLeaveReason(e.target.value)}
                      placeholder="Reason for leave..."
                      className="input-field text-xs"
                      required
                    />
                    <button type="submit" className="btn-primary w-full py-2.5 text-xs">
                      Submit Leave ({leaveStartDate} → {leaveEndDate})
                    </button>
                  </form>

                  {/* Recent Leave Requests */}
                  <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                    <div className="text-xs font-bold text-ink">My Leave History</div>
                    {leaveRequests
                      .filter((r) => r.empId === user.id || user.role === 'EMP')
                      .slice(0, 5)
                      .map((lr) => (
                        <div key={lr.id} className="p-2.5 rounded-xl bg-canvas-light border border-border flex items-center justify-between text-xs">
                          <div className="min-w-0 pr-2">
                            <div className="font-semibold capitalize">
                              {lr.leaveType} · {lr.days}d
                            </div>
                            <div className="text-[10px] text-ink-secondary font-medium">
                              {lr.startDate ? `${lr.startDate} → ${lr.endDate}` : new Date(lr.date).toLocaleDateString()}
                            </div>
                            <div className="text-[10px] text-ink-muted truncate">{lr.reason}</div>
                          </div>
                          <span className={lr.status === 'Approved' ? 'pill-green' : lr.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                            {lr.status}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* ═════ GENERAL EMPLOYEE: PAYSLIP ═════ */}
              {!activePmMode && currentTab === 'pay' && (
                <div className="space-y-3">
                  <div className="bg-white rounded-2xl border border-border p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink">Payslip — November 2026</span>
                      <span className="pill-blue capitalize">{empRecord.payType}</span>
                    </div>
                    <div className="text-[11px] text-ink-muted">{payCalc.label}</div>
                    <div className="pt-2 border-t border-border space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-ink-muted">Gross Earnings</span><span className="font-semibold text-ink">৳{payCalc.gross.toLocaleString('en-IN')}</span></div>
                      <div className="flex justify-between"><span className="text-ink-muted">Tax / PF Deductions</span><span className="font-semibold text-status-red">-৳{payCalc.deduction.toLocaleString('en-IN')}</span></div>
                      <div className="flex justify-between pt-2 border-t border-border text-sm font-bold">
                        <span>Net Payout</span>
                        <span className="text-status-green">৳{payCalc.net.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                    <div className="text-xs font-bold text-ink">Monthly Salary &amp; Cash Receipts</div>
                    {(payrollRuns || []).map((run) => {
                      const item = run.items.find((i) => i.empId === user.id);
                      if (!item) return null;
                      const isPaid = item.paymentMethod === 'Bank' ? run.bankPaid : run.cashPaid;
                      return (
                        <div key={run.id} className="p-2.5 rounded-xl bg-canvas-light border border-border space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-semibold">{run.monthLabel}</div>
                              <div className="text-[10px] text-ink-muted">
                                {item.paymentMethod === 'Cash' ? 'Cash in Hand' : empRecord.bankAccount}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold">৳{item.net.toLocaleString('en-IN')}</div>
                              {item.removed ? (
                                <span className="text-[10px] text-status-red font-semibold">Due (Removed)</span>
                              ) : isPaid ? (
                                <span className="text-[10px] text-status-green font-medium">
                                  {item.paymentMethod === 'Cash'
                                    ? item.cashAccepted
                                      ? 'Cash Accepted ✓'
                                      : 'Paid · Tap Accept'
                                    : 'Disbursed'}
                                </span>
                              ) : (
                                <span className="text-[10px] text-status-amber font-medium">Pending</span>
                              )}
                            </div>
                          </div>
                          {!item.removed && item.paymentMethod === 'Cash' && run.cashPaid && !item.cashAccepted && (
                            <button
                              type="button"
                              onClick={() => acceptCashSalary(run.monthKey, user.id)}
                              className="btn-primary w-full py-1.5 text-[11px] inline-flex items-center justify-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Accept Cash Received (৳{item.net.toLocaleString('en-IN')})
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Assigned Site Visits */}
                  {myAssignedVisits.length > 0 && (
                    <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                      <span className="text-xs font-bold text-ink">My Assigned Site Visits ({myAssignedVisits.length})</span>
                      {myAssignedVisits.slice(0, 3).map((v) => (
                        <div key={v.id} className="p-2.5 rounded-xl bg-status-blue-bg/50 border border-blue-200/70">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-ink truncate">{v.site}</span>
                            <span className="pill-blue">{v.projectId}</span>
                          </div>
                          <div className="text-[10px] text-ink-secondary mt-0.5">{v.summary}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ═════ PROJECT MANAGER MODE ═════ */}
              {activePmMode && currentTab === 'home' && !pmProjectDetailOpen && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-ink px-1">My Assigned Projects ({myProjects.length})</div>
                  {myProjects.map((p) => {
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelectedPmProjectId(p.id);
                          setPmProjectDetailOpen(true);
                        }}
                        className="bg-white rounded-2xl border border-border p-3.5 cursor-pointer hover:border-accent transition-all space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-semibold text-accent">{p.id}</div>
                            <div className="text-xs font-bold text-ink leading-snug">{p.name}</div>
                            <div className="text-[11px] text-ink-muted">{p.location}</div>
                          </div>
                          <span className={p.status === 'Completed' ? 'pill-green' : 'pill-amber'}>{p.progress}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${p.progress}%` }} />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-ink-muted">
                          <span>{p.teamMembers.length} staff · {p.tasks.length} tasks</span>
                          <span className="font-semibold text-accent inline-flex items-center gap-0.5">
                            Details <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {activePmMode && currentTab === 'home' && pmProjectDetailOpen && activePmProject && (() => {
                const pmFin = getProjectFinancials(activePmProject.id);
                const pmClient = crmClients.find((c) => c.id === activePmProject.client);
                return (
                  <div className="space-y-3">
                    <button
                      onClick={() => setPmProjectDetailOpen(false)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Back to My Projects
                    </button>

                    <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="pill-blue">{activePmProject.id}</span>
                          <div className="text-sm font-bold text-ink mt-1 leading-snug">{activePmProject.name}</div>
                          <div className="text-[11px] text-ink-muted">{pmClient?.name} · {activePmProject.location}</div>
                        </div>
                        <span className={activePmProject.status === 'Completed' ? 'pill-green' : 'pill-amber'}>
                          {activePmProject.status}
                        </span>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-ink-muted">Completion</span>
                          <span className="font-bold text-ink">{activePmProject.progress}%</span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-accent rounded-full" style={{ width: `${activePmProject.progress}%` }} />
                        </div>
                      </div>

                      {pmFin && (
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-xs">
                          <div className="p-2 rounded-xl bg-canvas-light">
                            <div className="text-[10px] text-ink-muted">Total Cost</div>
                            <div className="font-bold text-ink">৳{pmFin.totalCost.toLocaleString('en-IN')}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-canvas-light">
                            <div className="text-[10px] text-ink-muted">Material Cost</div>
                            <div className="font-bold text-status-amber">৳{pmFin.materialCost.toLocaleString('en-IN')}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-canvas-light">
                            <div className="text-[10px] text-ink-muted">Manpower (Est.)</div>
                            <div className="font-bold text-ink">৳{pmFin.laborCost.toLocaleString('en-IN')}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-canvas-light">
                            <div className="text-[10px] text-ink-muted">Direct Expenses</div>
                            <div className="font-bold text-ink">৳{pmFin.directExpenses.toLocaleString('en-IN')}</div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setEmployeeAppTab('tasks')}
                        className="bg-white rounded-2xl border border-border p-3 text-left hover:border-accent"
                      >
                        <div className="text-xs font-bold text-ink">Tasks ({activePmProject.tasks.length})</div>
                        <div className="text-[10px] text-ink-muted">Update task status</div>
                      </button>
                      <button
                        onClick={() => setEmployeeAppTab('stock')}
                        className="bg-white rounded-2xl border border-border p-3 text-left hover:border-accent"
                      >
                        <div className="text-xs font-bold text-ink">Stock &amp; Request</div>
                        <div className="text-[10px] text-ink-muted">Request materials</div>
                      </button>
                      <button
                        onClick={() => setEmployeeAppTab('fund')}
                        className="bg-white rounded-2xl border border-border p-3 text-left hover:border-accent"
                      >
                        <div className="text-xs font-bold text-ink">Request Funds</div>
                        <div className="text-[10px] text-ink-muted">Site expense request</div>
                      </button>
                      <button
                        onClick={() => setEmployeeAppTab('team')}
                        className="bg-white rounded-2xl border border-border p-3 text-left hover:border-accent"
                      >
                        <div className="text-xs font-bold text-ink">Team ({activePmProject.teamMembers.length})</div>
                        <div className="text-[10px] text-ink-muted">Field attendance</div>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {activePmMode && currentTab === 'tasks' && activePmProject && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <select value={activePmProject.id} onChange={(e) => setSelectedPmProjectId(e.target.value)} className="input-field text-xs py-2 flex-1">
                      {myProjects.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPmShowAssignTask(!pmShowAssignTask)}
                      className="btn-primary px-3 py-2 text-xs shrink-0"
                    >
                      {pmShowAssignTask ? 'Close' : '+ Assign'}
                    </button>
                  </div>

                  {pmShowAssignTask && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!pmTaskTitle.trim()) return;
                        addTask({
                          projectId: activePmProject.id,
                          title: pmTaskTitle.trim(),
                          assignee: pmTaskAssignee,
                          deadline: pmTaskDue,
                          priority: 'High',
                        });
                        setPmTaskTitle('');
                        setPmShowAssignTask(false);
                      }}
                      className="bg-white rounded-2xl border border-blue-200 p-3.5 space-y-2.5"
                    >
                      <div className="text-xs font-bold text-ink">Assign Task to Employee</div>
                      <input
                        type="text"
                        value={pmTaskTitle}
                        onChange={(e) => setPmTaskTitle(e.target.value)}
                        placeholder="Task title *"
                        className="input-field text-xs py-2"
                        required
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select value={pmTaskAssignee} onChange={(e) => setPmTaskAssignee(e.target.value)} className="input-field text-xs py-2">
                          {employees.map((e) => (
                            <option key={e.id} value={e.id}>{e.name} ({e.id})</option>
                          ))}
                        </select>
                        <input
                          type="date"
                          value={pmTaskDue}
                          onChange={(e) => setPmTaskDue(e.target.value)}
                          className="input-field text-xs py-2"
                        />
                      </div>
                      <button type="submit" className="btn-primary w-full py-2 text-xs">
                        Assign &amp; Sync to Employee App
                      </button>
                    </form>
                  )}

                  <div className="bg-white rounded-2xl border border-border p-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">Project Tasks Progress</span>
                    <span className="text-sm font-bold text-accent">{activePmProject.progress}%</span>
                  </div>
                  <div className="space-y-2">
                    {activePmProject.tasks.map((t) => {
                      const done = t.status === 'Completed';
                      const emp = employees.find((e) => e.id === t.assignee);
                      return (
                        <div
                          key={t.id}
                          className="w-full bg-white rounded-2xl border border-border p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className={`text-xs font-semibold ${done ? 'line-through text-ink-muted' : 'text-ink'}`}>{t.title}</div>
                              <div className="text-[10px] text-ink-muted mt-0.5">{t.id} · {emp?.name || 'Unassigned'}</div>
                            </div>
                            <span className={t.status === 'Completed' ? 'pill-green' : t.status === 'In Progress' ? 'pill-amber' : t.status === 'Overdue' || t.status === 'Blocked' ? 'pill-red' : 'pill-gray'}>
                              {t.status}
                            </span>
                          </div>
                          <select
                            value={t.status}
                            onChange={(e) => updateTaskStatus(activePmProject.id, t.id, e.target.value)}
                            className="input-field text-xs py-1.5"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Overdue">Overdue</option>
                            <option value="Blocked">Blocked</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activePmMode && currentTab === 'fund' && activePmProject && (
                <div className="space-y-3">
                  <form onSubmit={handleFundSubmit} className="bg-white rounded-2xl border border-border p-3.5 space-y-2.5">
                    <div className="text-xs font-bold text-ink">Request Money for Project</div>
                    <select value={activePmProject.id} onChange={(e) => setSelectedPmProjectId(e.target.value)} className="input-field text-xs py-2">
                      {myProjects.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
                    </select>
                    <input type="number" min={500} value={fundAmount} onChange={(e) => setFundAmount(e.target.value)} placeholder="Amount in BDT (৳)" className="input-field text-xs py-2" required />
                    <textarea rows={2} value={fundReason} onChange={(e) => setFundReason(e.target.value)} placeholder="Justification / site expense reason..." className="input-field text-xs" required />
                    <button type="submit" className="btn-primary w-full py-2.5 text-xs">Submit to Approvals</button>
                  </form>

                  <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                    <div className="text-xs font-bold text-ink">Project Fund Requests</div>
                    {activePmProject.fundRequests.length === 0 ? (
                      <div className="text-xs text-ink-muted py-2">No fund requests for this project.</div>
                    ) : (
                      activePmProject.fundRequests.map((fr) => (
                        <div key={fr.id} className="p-2.5 rounded-xl bg-canvas-light border border-border text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold">৳{fr.amount.toLocaleString('en-IN')}</span>
                            <span className={fr.status === 'Approved' ? 'pill-green' : 'pill-amber'}>{fr.status}</span>
                          </div>
                          <div className="text-[11px] text-ink-muted mt-1">{fr.reason}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {activePmMode && currentTab === 'stock' && activePmProject && (
                <div className="space-y-3">
                  <select value={activePmProject.id} onChange={(e) => setSelectedPmProjectId(e.target.value)} className="input-field text-xs py-2">
                    {myProjects.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
                  </select>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!reqQty || reqQty <= 0) return;
                      submitMaterialRequest({
                        projectId: activePmProject.id,
                        itemId: reqItemId,
                        qty: Number(reqQty),
                        purpose: reqPurpose.trim() || `Requested via Mobile App for ${activePmProject.id}`,
                      });
                      setReqQty(1);
                      setReqPurpose('');
                    }}
                    className="bg-white rounded-2xl border border-border p-3.5 space-y-2.5"
                  >
                    <div className="text-xs font-bold text-ink">Request Stock for {activePmProject.id}</div>
                    <select value={reqItemId} onChange={(e) => setReqItemId(e.target.value)} className="input-field text-xs py-2">
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (Avail: {p.stock} {p.unit})
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        min={1}
                        value={reqQty}
                        onChange={(e) => setReqQty(e.target.value)}
                        placeholder="Qty"
                        className="input-field text-xs py-2"
                        required
                      />
                      <input
                        type="text"
                        value={reqPurpose}
                        onChange={(e) => setReqPurpose(e.target.value)}
                        placeholder="Purpose / site note..."
                        className="input-field text-xs py-2 col-span-2"
                        required
                      />
                    </div>
                    <button type="submit" className="btn-primary w-full py-2 text-xs">
                      Submit Stock Request
                    </button>
                  </form>

                  {materialRequests.filter((m) => m.projectId === activePmProject.id).length > 0 && (
                    <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                      <div className="text-xs font-bold text-ink">Stock Requests</div>
                      {materialRequests
                        .filter((m) => m.projectId === activePmProject.id)
                        .map((mr) => {
                          const prod = products.find((pr) => pr.id === mr.itemId);
                          return (
                            <div key={mr.id} className="p-2.5 rounded-xl bg-canvas-light border border-border flex items-center justify-between text-xs">
                              <div className="min-w-0 pr-2">
                                <div className="font-semibold truncate">{mr.qty}× {prod?.name || mr.itemId}</div>
                                <div className="text-[10px] text-ink-muted truncate">{mr.purpose}</div>
                              </div>
                              <span className={mr.status === 'Issued' ? 'pill-green' : mr.status === 'Approved' ? 'pill-blue' : mr.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                                {mr.status}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                  )}

                  <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                    <div className="text-xs font-bold text-ink">Allocated Materials ({activePmProject.allocatedItems.length})</div>
                    {activePmProject.allocatedItems.map((ai) => {
                      const prod = products.find((pr) => pr.id === ai.itemId);
                      return (
                        <div key={ai.itemId} className="p-2.5 rounded-xl bg-canvas-light border border-border flex items-center justify-between text-xs">
                          <div className="min-w-0 pr-2">
                            <div className="font-semibold truncate">{prod?.name || ai.itemId}</div>
                            <div className="text-[10px] text-ink-muted">{ai.qty} {prod?.unit} × ৳{ai.unitCost.toLocaleString('en-IN')}</div>
                          </div>
                          <div className="font-bold shrink-0">৳{(ai.qty * ai.unitCost).toLocaleString('en-IN')}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activePmMode && currentTab === 'team' && (() => {
                const pendingLeaves = leaveRequests.filter((l) => l.status === 'Pending');
                const selectedMember = pmSelectedMemberId ? employees.find((e) => e.id === pmSelectedMemberId) : null;
                const filteredTeam = employees.filter(
                  (e) =>
                    !pmTeamSearch.trim() ||
                    e.name.toLowerCase().includes(pmTeamSearch.toLowerCase()) ||
                    e.id.toLowerCase().includes(pmTeamSearch.toLowerCase()) ||
                    e.designation.toLowerCase().includes(pmTeamSearch.toLowerCase())
                );

                // Helper for November 2026 calendar attendance
                const renderCalendar = (emp) => {
                  const days = Array.from({ length: 30 }, (_, i) => i + 1);
                  return (
                    <div className="bg-white rounded-2xl border border-border p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink">Attendance Calendar — Nov 2026</span>
                        <span className="text-[10px] text-ink-muted">G:Present · A:Late · R:Absent</span>
                      </div>
                      <div className="grid grid-cols-7 gap-1 text-center">
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
                          <div key={idx} className="text-[9px] font-bold text-ink-muted">{d}</div>
                        ))}
                        {days.map((day) => {
                          const isWeekend = day % 7 === 6; // Fridays
                          const st =
                            day === 26
                              ? emp.attendanceToday
                              : day > 26
                              ? 'future'
                              : isWeekend
                              ? 'off'
                              : (day + emp.id.charCodeAt(4)) % 11 === 0
                              ? 'late'
                              : (day + emp.id.charCodeAt(5)) % 19 === 0
                              ? 'absent'
                              : 'present';
                          const cls =
                            st === 'present'
                              ? 'bg-status-green-bg text-status-green font-bold'
                              : st === 'late'
                              ? 'bg-status-amber-bg text-status-amber font-bold'
                              : st === 'absent'
                              ? 'bg-status-red-bg text-status-red font-bold'
                              : st === 'off'
                              ? 'bg-gray-100 text-ink-muted'
                              : 'bg-canvas-light text-ink-muted/50';
                          return (
                            <div key={day} className={`py-1 rounded-lg text-[10px] ${cls}`}>
                              {day}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                };

                if (selectedMember) {
                  const memberProjects = projects.filter(
                    (p) => p.managerId === selectedMember.id || p.teamMembers.includes(selectedMember.id)
                  );
                  const memberAtt = attendance.find((a) => a.empId === selectedMember.id);
                  const memberVisits = fieldVisits.filter((v) => v.empId === selectedMember.id);
                  return (
                    <div className="space-y-3">
                      <button
                        onClick={() => setPmSelectedMemberId(null)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-accent"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> Back to Team List
                      </button>

                      {/* Member Profile Info */}
                      <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-ink text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {selectedMember.avatar}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-ink truncate">{selectedMember.name}</div>
                            <div className="text-[11px] text-ink-secondary">{selectedMember.designation} · {selectedMember.department}</div>
                          </div>
                          <span className={memberAtt?.status === 'present' ? 'pill-green' : memberAtt?.status === 'late' ? 'pill-amber' : 'pill-red'}>
                            {memberAtt?.status || 'present'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-[11px]">
                          <div><span className="text-ink-muted">Joining Date:</span> <strong>{new Date(selectedMember.joinDate).toLocaleDateString()}</strong></div>
                          <div><span className="text-ink-muted">Pay Mode:</span> <strong className="capitalize">{selectedMember.payType}</strong></div>
                          <div><span className="text-ink-muted">Phone:</span> <strong>{selectedMember.phone}</strong></div>
                          <div><span className="text-ink-muted">Projects:</span> <strong>{memberProjects.length}</strong></div>
                        </div>
                        {memberProjects.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {memberProjects.map((mp) => (
                              <span key={mp.id} className="pill-blue text-[10px]">{mp.id} — {mp.name.split('—')[0]}</span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Calendar Attendance */}
                      {renderCalendar(selectedMember)}

                      {/* Give Task to Him */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!pmGiveTaskTitle.trim()) return;
                          addTask({
                            projectId: pmGiveTaskProject || null,
                            title: pmGiveTaskTitle.trim(),
                            assignee: selectedMember.id,
                            deadline: '2026-12-12',
                            priority: 'High',
                          });
                          setPmGiveTaskTitle('');
                        }}
                        className="bg-white rounded-2xl border border-border p-3.5 space-y-2"
                      >
                        <div className="text-xs font-bold text-ink">Give Task to {selectedMember.name.split(' ')[0]}</div>
                        <input
                          type="text"
                          value={pmGiveTaskTitle}
                          onChange={(e) => setPmGiveTaskTitle(e.target.value)}
                          placeholder="Task title *"
                          className="input-field text-xs py-1.5"
                          required
                        />
                        <div className="flex gap-2">
                          <select value={pmGiveTaskProject} onChange={(e) => setPmGiveTaskProject(e.target.value)} className="input-field text-xs py-1.5 flex-1">
                            <option value="">Standalone Task</option>
                            {projects.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
                          </select>
                          <button type="submit" className="btn-primary px-3 py-1.5 text-xs shrink-0">Assign</button>
                        </div>
                      </form>

                      {/* Create Visit for Him */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!pmVisitSummary.trim()) return;
                          const pr = projects.find((x) => x.id === pmVisitProject);
                          logFieldVisit({
                            empId: selectedMember.id,
                            projectId: pmVisitProject,
                            site: pmVisitSite.trim() || pr?.location || 'Client Site',
                            summary: pmVisitSummary.trim(),
                            outcome: 'Assigned',
                          });
                          setPmVisitSite('');
                          setPmVisitSummary('');
                        }}
                        className="bg-white rounded-2xl border border-border p-3.5 space-y-2"
                      >
                        <div className="text-xs font-bold text-ink">Create Site Visit for {selectedMember.name.split(' ')[0]}</div>
                        <select value={pmVisitProject} onChange={(e) => setPmVisitProject(e.target.value)} className="input-field text-xs py-1.5">
                          {projects.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
                        </select>
                        <input
                          type="text"
                          value={pmVisitSite}
                          onChange={(e) => setPmVisitSite(e.target.value)}
                          placeholder="Site name / location..."
                          className="input-field text-xs py-1.5"
                        />
                        <input
                          type="text"
                          value={pmVisitSummary}
                          onChange={(e) => setPmVisitSummary(e.target.value)}
                          placeholder="Visit purpose / inspection instructions *"
                          className="input-field text-xs py-1.5"
                          required
                        />
                        <button type="submit" className="btn-secondary w-full py-1.5 text-xs text-accent border-blue-200">
                          Assign Site Visit (Syncs to Employee App)
                        </button>
                      </form>

                      {/* Member Visit History */}
                      {memberVisits.length > 0 && (
                        <div className="bg-white rounded-2xl border border-border p-3.5 space-y-2">
                          <div className="text-xs font-bold text-ink">Recent Visits ({memberVisits.length})</div>
                          {memberVisits.map((v) => (
                            <div key={v.id} className="p-2.5 rounded-xl bg-canvas-light border border-border text-xs">
                              <div className="font-semibold text-ink">{v.site} ({v.projectId})</div>
                              <div className="text-[11px] text-ink-secondary">{v.summary}</div>
                              <div className="text-[10px] text-ink-muted mt-0.5">{new Date(v.date).toLocaleDateString()} · {v.outcome}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div className="space-y-3">
                    {/* Sub-tabs inside Team Hub */}
                    <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-2xl border border-border">
                      {[
                        { key: 'list', label: 'Team' },
                        { key: 'visits', label: `Visits (${fieldVisits.length})` },
                        { key: 'leaves', label: `Leaves (${pendingLeaves.length})` },
                      ].map((st) => (
                        <button
                          key={st.key}
                          onClick={() => setPmTeamSubTab(st.key)}
                          className={`py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                            pmTeamSubTab === st.key ? 'bg-ink text-white' : 'text-ink-muted'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    {pmTeamSubTab === 'list' && (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={pmTeamSearch}
                          onChange={(e) => setPmTeamSearch(e.target.value)}
                          placeholder="Search staff by name, role..."
                          className="input-field text-xs py-2"
                        />
                        {filteredTeam.slice(0, 15).map((emp) => {
                          const att = attendance.find((a) => a.empId === emp.id);
                          const projCount = projects.filter((p) => p.managerId === emp.id || p.teamMembers.includes(emp.id)).length;
                          return (
                            <div
                              key={emp.id}
                              onClick={() => setPmSelectedMemberId(emp.id)}
                              className="bg-white rounded-2xl border border-border p-3 flex items-center justify-between gap-2 cursor-pointer hover:border-accent"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-full bg-ink text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                  {emp.avatar}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-ink truncate">{emp.name}</div>
                                  <div className="text-[10px] text-ink-muted truncate">
                                    {emp.designation} · {projCount} project(s)
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className={att?.status === 'present' ? 'pill-green' : att?.status === 'late' ? 'pill-amber' : 'pill-red'}>
                                  {att?.status || 'present'}
                                </span>
                                <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {pmTeamSubTab === 'visits' && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          <select value={pmVisitFilterEmp} onChange={(e) => setPmVisitFilterEmp(e.target.value)} className="input-field text-xs py-1.5">
                            <option value="All">All Staff</option>
                            {employees.slice(0, 25).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                          </select>
                          <select value={pmVisitFilterProj} onChange={(e) => setPmVisitFilterProj(e.target.value)} className="input-field text-xs py-1.5">
                            <option value="All">All Projects</option>
                            {projects.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
                          </select>
                        </div>
                        {fieldVisits
                          .filter(
                            (v) =>
                              (pmVisitFilterEmp === 'All' || v.empId === pmVisitFilterEmp) &&
                              (pmVisitFilterProj === 'All' || v.projectId === pmVisitFilterProj)
                          )
                          .map((v) => {
                            const emp = employees.find((e) => e.id === v.empId);
                            return (
                              <div key={v.id} className="bg-white rounded-2xl border border-border p-3 text-xs space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-ink">{emp?.name || v.empId}</span>
                                  <span className="pill-blue">{v.projectId}</span>
                                </div>
                                <div className="text-[11px] font-medium text-ink-secondary">{v.site}</div>
                                <div className="text-[11px] text-ink-muted">{v.summary}</div>
                                <div className="text-[10px] text-ink-muted">{new Date(v.date).toLocaleDateString()} · {v.outcome}</div>
                              </div>
                            );
                          })}
                      </div>
                    )}

                    {pmTeamSubTab === 'leaves' && (
                      <div className="space-y-2.5">
                        {leaveRequests.map((lr) => {
                          const emp = employees.find((e) => e.id === lr.empId);
                          return (
                            <div key={lr.id} className="bg-white rounded-2xl border border-border p-3 space-y-2 text-xs">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-bold text-ink">{emp?.name || lr.empId}</div>
                                  <div className="text-[10px] text-ink-muted capitalize">
                                    {lr.leaveType} · {lr.days}d ({lr.startDate} → {lr.endDate})
                                  </div>
                                </div>
                                <span className={lr.status === 'Approved' ? 'pill-green' : lr.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                                  {lr.status}
                                </span>
                              </div>
                              <div className="text-[11px] text-ink-secondary">{lr.reason}</div>
                              {lr.status === 'Pending' && (
                                <div className="grid grid-cols-2 gap-2 pt-1">
                                  <button onClick={() => approveLeaveRequest(lr.id, 'Approved')} className="btn-primary py-1.5 text-xs">
                                    Approve
                                  </button>
                                  <button onClick={() => approveLeaveRequest(lr.id, 'Rejected')} className="btn-secondary py-1.5 text-xs text-status-red">
                                    Reject
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Bottom Navigation */}
            <div className="bg-white border-t border-border px-2 py-1.5 grid grid-cols-5 shrink-0">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = currentTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setEmployeeAppTab(tab.key)}
                    className={`flex flex-col items-center justify-center py-1 rounded-2xl min-h-[44px] transition-colors ${
                      active ? 'text-accent bg-accent/5' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px] font-medium mt-0.5">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Home Indicator */}
          <div className="hidden sm:flex justify-center pt-2 pb-0.5 shrink-0">
            <div className="w-28 h-1 rounded-full bg-gray-600" />
          </div>
        </div>
      </div>
    </div>
  );
}
