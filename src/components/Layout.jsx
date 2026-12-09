import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Landmark,
  FolderKanban,
  Users,
  Building2,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search,
  RotateCcw,
  LogOut,
  UserCircle,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  ShieldAlert,
  History,
  CheckSquare,
  Sliders,
} from 'lucide-react';
import { useStore } from '../store';
import { DEMO_USERS, ROLES } from '../data/seedData';
import SearchableSelect from './SearchableSelect';

const PAGE_TITLES = {
  dashboard: 'Executive Dashboard',
  procurement: 'Procurement & Suppliers',
  inventory: 'Inventory & Stock Control',
  accounting: 'Accounting & Double-Entry Finance',
  approvals: 'Approval Center',
  projects: 'Project Details',
  team: 'Team Management & Tasks',
  crm: 'Corporate CRM',
  hrm: 'HRM & Flexible Payroll',
  admin: 'Admin Panel',
  'employee-app': 'Employee Mobile App',
};

export default function Layout({ children }) {
  const {
    currentUser,
    activePage,
    setActivePage,
    sidebarCollapsed,
    toggleSidebar,
    switchUser,
    logout,
    resetDemo,
    toast,
    auditLog,
    roles,
    demoUsers,
    employees,
    rolePermissions,
    confirmDialog,
    closeConfirm,
    getLowStockItems,
    getPendingFundRequests,
  } = useStore();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const lowStockCount = getLowStockItems().length;
  const pendingFunds = getPendingFundRequests();

  const userRole = currentUser?.role || 'MD';
  const roleMeta = roles.find((r) => r.id === userRole) || ROLES.find((r) => r.id === userRole);
  const allowedPages = rolePermissions[userRole] || ['dashboard'];
  const isRestrictedPage = !allowedPages.includes(activePage);

  const coreGroup = {
    label: 'CORE',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { key: 'procurement', label: 'Procurement & Suppliers', icon: ShoppingCart },
      { key: 'inventory', label: 'Inventory & Stock', icon: Package, badge: lowStockCount, badgeColor: 'amber' },
      { key: 'accounting', label: 'Accounting & Finance', icon: Landmark },
      { key: 'approvals', label: 'Approvals', icon: CheckSquare, badge: pendingFunds, badgeColor: 'amber' },
    ],
  };

  const operationsGroup = {
    label: 'OPERATIONS',
    items: [
      { key: 'projects', label: 'Projects & Tasks', icon: FolderKanban },
      { key: 'team', label: 'Team Management', icon: Users },
      { key: 'crm', label: 'Corporate CRM', icon: Building2 },
      { key: 'hrm', label: 'HRM & Payroll', icon: Users },
    ],
  };

  const adminGroup = {
    label: 'ADMIN',
    items: [
      { key: 'admin', label: 'Admin Panel', icon: Sliders, highlight: userRole === 'ADMIN' },
    ],
  };

  const appsGroup = {
    label: 'APPS',
    items: [
      { key: 'employee-app', label: 'Employee App', icon: Smartphone, highlight: true },
    ],
  };

  // For ADMIN, place Admin Panel at the very top (and dashboard is excluded by permissions)
  const rawGroups =
    userRole === 'ADMIN'
      ? [adminGroup, coreGroup, operationsGroup, appsGroup]
      : [coreGroup, operationsGroup, adminGroup, appsGroup];

  const navGroups = rawGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => allowedPages.includes(item.key)),
    }))
    .filter((g) => g.items.length > 0);

  const handleNav = (key) => {
    setActivePage(key);
    setMobileOpen(false);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-white border-r border-border">
      {/* Brand */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-border shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-ink text-white flex items-center justify-center font-bold text-sm shrink-0">
            SE
          </div>
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-ink truncate">Shaheen ERP</div>
              <div className="text-[10px] text-ink-muted truncate">Shaheen Enterprises BD</div>
            </div>
          )}
        </div>
        {isMobile ? (
          <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-canvas-light text-ink-muted">
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={toggleSidebar}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg hover:bg-canvas-light text-ink-muted"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            {(!sidebarCollapsed || isMobile) && (
              <div className="section-label px-3 mb-2">{group.label}</div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.key;
                const hasAccess = allowedPages.includes(item.key);
                return (
                  <button
                    key={item.key}
                    onClick={() => handleNav(item.key)}
                    title={sidebarCollapsed && !isMobile ? item.label : undefined}
                    className={`w-full ${
                      active
                        ? 'sidebar-item-active'
                        : item.highlight
                        ? 'sidebar-item bg-status-blue-bg/60 text-status-blue border border-blue-200/70 font-medium'
                        : 'sidebar-item'
                    } ${!hasAccess ? 'opacity-60' : ''} ${sidebarCollapsed && !isMobile ? 'justify-center px-2' : 'justify-between'}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </div>
                    {(!sidebarCollapsed || isMobile) && item.badge > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          item.badgeColor === 'red'
                            ? 'bg-status-red-bg text-status-red'
                            : item.badgeColor === 'amber'
                            ? 'bg-status-amber-bg text-status-amber'
                            : 'bg-status-blue-bg text-status-blue'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Profile Footer */}
      <div className="p-3 border-t border-border bg-canvas-light/60 shrink-0">
        {!sidebarCollapsed || isMobile ? (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: roleMeta?.color || '#2563EB' }}
              >
                {currentUser?.avatar || 'SE'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-ink truncate">{currentUser?.name}</div>
                <div className="text-[11px] text-ink-muted truncate">{currentUser?.designation}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setShowProfileModal(true)}
                className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-border bg-white text-[11px] font-medium text-ink-secondary hover:bg-gray-50"
              >
                <UserCircle className="w-3.5 h-3.5" />
                <span>Switch Role</span>
              </button>
              <button
                onClick={logout}
                className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-border bg-white text-[11px] font-medium text-ink-secondary hover:text-status-red hover:bg-status-red-bg/50"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Lock</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => setShowProfileModal(true)}
              title="Switch Profile"
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white"
              style={{ backgroundColor: roleMeta?.color || '#2563EB' }}
            >
              {currentUser?.avatar || 'SE'}
            </button>
            <button onClick={logout} title="Lock Screen" className="p-1.5 rounded-lg hover:bg-white text-ink-muted hover:text-status-red">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Desktop Sidebar */}
      <aside className={`hidden md:block shrink-0 transition-all duration-200 ${sidebarCollapsed ? 'w-16' : 'w-64'}`}>
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{renderSidebarContent(true)}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-border px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg border border-border text-ink-secondary hover:bg-canvas-light"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-ink truncate">
                {PAGE_TITLES[activePage] || 'Shaheen ERP'}
              </h1>
              <p className="text-[11px] text-ink-muted hidden sm:block">
                26 Nov 2026 · Active Role: <span className="font-medium text-ink-secondary">{roleMeta?.label}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden lg:flex items-center relative w-64">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Quick jump (PO, PRJ, SUP, ITM)..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && globalSearch.trim()) {
                    const q = globalSearch.trim().toUpperCase();
                    if (q.startsWith('PO') || q.startsWith('RFQ') || q.startsWith('SUP')) setActivePage('procurement');
                    else if (q.startsWith('ITM') || q.startsWith('WH')) setActivePage('inventory');
                    else if (q.startsWith('PRJ')) setActivePage('projects');
                    else if (q.startsWith('CRM')) setActivePage('crm');
                    else if (q.startsWith('EMP')) setActivePage('hrm');
                    else if (q.startsWith('VCH') || q.startsWith('BNK') || q.startsWith('JE')) setActivePage('accounting');
                    setGlobalSearch('');
                  }
                }}
                className="w-full rounded-lg border-border bg-canvas-light pl-8 pr-3 py-1.5 text-xs placeholder:text-ink-muted focus:border-accent focus:ring-1 focus:ring-accent"
              />
            </div>

            <button
              onClick={() => setShowAuditModal(true)}
              className="relative p-2 rounded-lg border border-border bg-white text-ink-secondary hover:bg-canvas-light"
              title="Audit Trail & Notifications"
            >
              <Bell className="w-4 h-4" />
              {pendingFunds > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-status-red text-white text-[10px] font-bold flex items-center justify-center">
                  {pendingFunds}
                </span>
              )}
            </button>

            <button
              onClick={resetDemo}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-border bg-white text-xs font-medium text-ink-secondary hover:bg-canvas-light"
              title="Restore initial seeded state"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Demo Data</span>
            </button>

            <button
              onClick={() => setShowProfileModal(true)}
              className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-border bg-canvas-light hover:bg-white transition-colors"
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: roleMeta?.color || '#2563EB' }}
              />
              <span className="text-xs font-semibold text-ink">{currentUser?.role}</span>
            </button>
          </div>
        </header>

        {/* Role Scope Notice if viewing a module outside primary role */}
        {isRestrictedPage && (
          <div className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-xl bg-status-amber-bg border border-amber-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-amber-900">
              <ShieldAlert className="w-4 h-4 text-status-amber shrink-0" />
              <span>
                <strong>Read/Demo Scope Notice:</strong> You are signed in as <strong>{currentUser?.designation} ({userRole})</strong>. In production, this module is scoped to specialized roles, but demo mode allows inspection.
              </span>
            </div>
            <button
              onClick={() => setShowProfileModal(true)}
              className="px-3 py-1 rounded-lg bg-white border border-amber-300 text-xs font-medium text-amber-900 hover:bg-amber-50"
            >
              Switch Profile
            </button>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Toast Overlay */}
      {toast && (
        <div className="fixed top-20 right-5 z-50 max-w-sm animate-fade-in">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg bg-white ${
              toast.type === 'error'
                ? 'border-red-200 text-status-red'
                : toast.type === 'info'
                ? 'border-blue-200 text-status-blue'
                : 'border-emerald-200 text-status-green'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : toast.type === 'info' ? (
              <Info className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span className="text-xs font-medium text-ink">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Role Switcher Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Switch Role / Employee Profile</h3>
                <p className="text-xs text-ink-muted">
                  Test role-based permissions, approvals, cashier vouchers, and the adaptive Employee App.
                </p>
              </div>
              <button onClick={() => setShowProfileModal(false)} className="p-1.5 rounded-lg hover:bg-canvas-light">
                <X className="w-4 h-4 text-ink-muted" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto">
              {demoUsers.map((u) => {
                const r = roles.find((ro) => ro.id === u.role);
                const isCurrent = currentUser?.id === u.id;
                return (
                  <button
                    key={u.id}
                    onClick={() => {
                      switchUser(u.id);
                      setShowProfileModal(false);
                    }}
                    className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all ${
                      isCurrent ? 'border-accent bg-status-blue-bg/50 ring-1 ring-accent' : 'border-border hover:bg-canvas-light'
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{ backgroundColor: r?.color || '#52525B' }}
                    >
                      {u.avatar}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-ink truncate">{u.name}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-ink-secondary">
                          {u.role}
                        </span>
                      </div>
                      <div className="text-xs text-ink-secondary truncate">{u.designation}</div>
                      <div className="text-[11px] text-ink-muted truncate">{u.id} · {u.department}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-border">
              <div className="section-label mb-2">Or Switch to Any Staff Member (All {employees.length} Employees)</div>
              <SearchableSelect
                value={currentUser?.id || ''}
                onChange={(empId) => {
                  switchUser(empId);
                  setShowProfileModal(false);
                }}
                placeholder="Search any employee by name or ID..."
                options={employees.map((e) => ({
                  value: e.id,
                  label: `${e.name} (${e.id})`,
                  sublabel: `${e.designation} · ${e.department} · Role: ${e.role}`,
                }))}
              />
            </div>
          </div>
        </div>
      )}

      {/* Audit Trail Modal */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-accent" />
                <h3 className="text-base font-bold text-ink">Live Audit Trail & Alerts</h3>
              </div>
              <button onClick={() => setShowAuditModal(false)} className="p-1.5 rounded-lg hover:bg-canvas-light">
                <X className="w-4 h-4 text-ink-muted" />
              </button>
            </div>
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {auditLog.map((item) => (
                <div key={item.id} className="p-3 rounded-lg bg-canvas-light border border-border flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-ink">{item.action}</div>
                    <div className="text-[11px] text-ink-muted mt-0.5">{item.user}</div>
                  </div>
                  <span className="text-[10px] text-ink-muted shrink-0">
                    {new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Global Delete / Remove Confirmation Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div className="bg-white rounded-3xl border border-border w-full max-w-sm p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-ink">{confirmDialog.title || 'Confirm Delete'}</h3>
                <p className="text-xs text-ink-muted mt-1">{confirmDialog.message}</p>
              </div>
              <button onClick={closeConfirm} className="p-1.5 rounded-xl hover:bg-canvas-light">
                <X className="w-4 h-4 text-ink-muted" />
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={closeConfirm} className="btn-secondary text-xs">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmDialog.onConfirm?.();
                  closeConfirm();
                }}
                className="px-4 py-2 rounded-xl bg-status-red text-white text-xs font-semibold hover:opacity-90"
              >
                {confirmDialog.confirmLabel || 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
