import React, { useState } from 'react';
import {
  Sliders,
  Plus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  ToggleLeft,
  ToggleRight,
  Shield,
  Users,
  Building2,
  History,
  RotateCcw,
  UserCheck,
} from 'lucide-react';
import { useStore } from '../store';
import { ROLES, DEMO_USERS } from '../data/seedData';

const MODULES = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'procurement', label: 'Procurement & Suppliers' },
  { key: 'inventory', label: 'Inventory & Stock' },
  { key: 'accounting', label: 'Accounting & Finance' },
  { key: 'approvals', label: 'Approvals' },
  { key: 'projects', label: 'Projects & Tasks' },
  { key: 'crm', label: 'Corporate CRM' },
  { key: 'hrm', label: 'HRM & Payroll' },
  { key: 'admin', label: 'Admin Panel' },
  { key: 'employee-app', label: 'Employee App' },
];

export default function AdminPanel() {
  const {
    approvalWorkflows,
    updateApprovalWorkflow,
    auditLog,
    employees,
    bankAccounts,
    warehouses,
    roles,
    demoUsers,
    rolePermissions,
    addRole,
    toggleRolePermission,
    currentUser,
    switchUser,
    resetDemo,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState('approval-design');
  const [selectedId, setSelectedId] = useState(approvalWorkflows[0]?.id || 'WF-001');
  const [newStepRole, setNewStepRole] = useState('MD');
  const [newStepLabel, setNewStepLabel] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  // Add new role state
  const [showAddRole, setShowAddRole] = useState(false);
  const [newRoleId, setNewRoleId] = useState('');
  const [newRoleLabel, setNewRoleLabel] = useState('');
  const [newRoleColor, setNewRoleColor] = useState('#059669');
  const [newRolePerms, setNewRolePerms] = useState(['dashboard', 'employee-app']);

  // Company Settings state
  const [companyName, setCompanyName] = useState('Shaheen Enterprises Ltd.');
  const [vatRate, setVatRate] = useState(7.5);
  const [aitRate, setAitRate] = useState(5.0);
  const [currency, setCurrency] = useState('BDT (৳)');
  const [hqAddress, setHqAddress] = useState('Plot 15, Tejgaon Industrial Area, Dhaka-1208');

  const wf = approvalWorkflows.find((w) => w.id === selectedId) || approvalWorkflows[0];

  const handleAddStep = (e) => {
    e.preventDefault();
    if (!wf) return;
    const roleMeta = ROLES.find((r) => r.id === newStepRole);
    const nextSteps = [
      ...wf.steps,
      {
        order: wf.steps.length + 1,
        role: newStepRole,
        label: newStepLabel.trim() || roleMeta?.label || newStepRole,
      },
    ];
    updateApprovalWorkflow(wf.id, { steps: nextSteps });
    setNewStepLabel('');
  };

  const handleRemoveStep = (order) => {
    if (!wf) return;
    const nextSteps = wf.steps
      .filter((s) => s.order !== order)
      .map((s, idx) => ({ ...s, order: idx + 1 }));
    updateApprovalWorkflow(wf.id, { steps: nextSteps });
  };

  const filteredAudit = auditLog.filter(
    (a) =>
      !auditSearch ||
      a.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
      a.user.toLowerCase().includes(auditSearch.toLowerCase())
  );

  const tabs = [
    { key: 'approval-design', label: 'Approval Design', icon: Sliders },
    { key: 'roles', label: 'Roles & Permissions', icon: Shield },
    { key: 'company', label: 'Company & System Settings', icon: Building2 },
    { key: 'audit', label: `Audit Logs (${auditLog.length})`, icon: History },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="pill-blue mb-1">System Administration</span>
          <h2 className="text-xl font-bold text-ink">Admin Panel</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Configure approval workflows, role access permissions, company tax defaults, and live system audit logs.
          </p>
        </div>

        <button onClick={resetDemo} className="btn-secondary text-xs inline-flex items-center gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" /> Reset All Demo Data
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-border w-fit">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                activeTab === t.key ? 'bg-ink text-white' : 'text-ink-secondary hover:bg-canvas-light'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ═════ TAB 1: APPROVAL DESIGN ═════ */}
      {activeTab === 'approval-design' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            {approvalWorkflows.map((item) => {
              const active = item.id === wf?.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full card text-left transition-all space-y-1.5 ${
                    active ? 'border-accent ring-2 ring-accent/20' : 'hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-accent">{item.id}</span>
                    <span className={item.active ? 'pill-green' : 'pill-gray'}>
                      {item.active ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-ink">{item.name}</div>
                  <div className="text-xs text-ink-muted">{item.steps.length} approval step(s)</div>
                </button>
              );
            })}
          </div>

          {wf && (
            <div className="lg:col-span-8 card space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-border">
                <div>
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-accent" />
                    <h3 className="text-base font-bold text-ink">{wf.name}</h3>
                  </div>
                  <p className="text-xs text-ink-muted mt-1">{wf.description}</p>
                </div>
                <button
                  onClick={() => updateApprovalWorkflow(wf.id, { active: !wf.active })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                    wf.active ? 'bg-status-green-bg text-status-green border-emerald-200' : 'bg-gray-100 text-ink-muted border-border'
                  }`}
                >
                  {wf.active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                  <span>{wf.active ? 'Workflow Active' : 'Workflow Paused'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-canvas-light border border-border">
                  <label className="block text-[11px] font-semibold text-ink-muted uppercase mb-1">
                    Auto-Approve Below (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={wf.autoApproveLimit}
                    onChange={(e) => updateApprovalWorkflow(wf.id, { autoApproveLimit: Number(e.target.value) })}
                    className="input-field text-xs font-bold"
                  />
                </div>
                <div className="p-3.5 rounded-2xl bg-canvas-light border border-border">
                  <label className="block text-[11px] font-semibold text-ink-muted uppercase mb-1">
                    Dual Approval Above (৳ / Days)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={wf.dualApprovalAbove}
                    onChange={(e) => updateApprovalWorkflow(wf.id, { dualApprovalAbove: Number(e.target.value) })}
                    className="input-field text-xs font-bold"
                  />
                </div>
                <div className="p-3.5 rounded-2xl bg-canvas-light border border-border flex flex-col justify-between">
                  <span className="text-[11px] font-semibold text-ink-muted uppercase">Mandatory Note</span>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer mt-2">
                    <input
                      type="checkbox"
                      checked={wf.requireNote}
                      onChange={(e) => updateApprovalWorkflow(wf.id, { requireNote: e.target.checked })}
                      className="rounded border-border text-accent"
                    />
                    <span>Require reason</span>
                  </label>
                </div>
              </div>

              <div className="space-y-3">
                <div className="section-label">Approval Chain Steps</div>
                <div className="flex flex-wrap items-center gap-2">
                  {wf.steps.map((st, idx) => {
                    const r = ROLES.find((ro) => ro.id === st.role);
                    return (
                      <React.Fragment key={st.order}>
                        <div className="p-3 rounded-2xl bg-canvas-light border border-border flex items-center gap-3">
                          <div
                            className="w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: r?.color || '#2563EB' }}
                          >
                            {st.order}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-ink">{st.label}</div>
                            <div className="text-[11px] text-ink-muted">{r?.label || st.role}</div>
                          </div>
                          <button
                            onClick={() =>
                              useStore.getState().requestConfirm({
                                title: 'Remove Approval Step?',
                                message: `Are you sure you want to remove step "${st.label}" from this workflow?`,
                                confirmLabel: 'Yes, Remove Step',
                                onConfirm: () => handleRemoveStep(st.order),
                              })
                            }
                            className="p-1 rounded-lg hover:bg-status-red-bg text-status-red"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {idx < wf.steps.length - 1 && <ArrowRight className="w-4 h-4 text-ink-muted shrink-0" />}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleAddStep} className="p-4 rounded-2xl bg-canvas-light border border-border space-y-3">
                <div className="text-xs font-bold text-ink">Add Approval Step</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select value={newStepRole} onChange={(e) => setNewStepRole(e.target.value)} className="input-field text-xs">
                    {ROLES.map((r) => (
                      <option key={r.id} value={r.id}>{r.id} — {r.label}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newStepLabel}
                    onChange={(e) => setNewStepLabel(e.target.value)}
                    placeholder="Step title (e.g., Audit Sign-Off)"
                    className="input-field text-xs"
                  />
                  <button type="submit" className="btn-primary text-xs inline-flex items-center justify-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add Step
                  </button>
                </div>
              </form>

              <div className="flex justify-end">
                <button
                  onClick={() => showToast(`Saved approval design for ${wf.name}`)}
                  className="btn-primary text-xs inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Save Workflow Rules
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═════ TAB 2: ROLES & PERMISSIONS ═════ */}
      {activeTab === 'roles' && (
        <div className="space-y-4">
          <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-ink">Role-Based Access Matrix ({roles.length} Roles)</h3>
              <p className="text-xs text-ink-muted">Toggle checkboxes to grant/revoke module access per role, or add a new custom role.</p>
            </div>
            <button onClick={() => setShowAddRole(!showAddRole)} className="btn-primary text-xs inline-flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> {showAddRole ? 'Close Form' : 'Add New Role'}
            </button>
          </div>

          {showAddRole && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newRoleId.trim() || !newRoleLabel.trim()) return;
                addRole({
                  id: newRoleId.trim(),
                  label: newRoleLabel.trim(),
                  color: newRoleColor,
                  permissions: newRolePerms,
                });
                setNewRoleId('');
                setNewRoleLabel('');
                setShowAddRole(false);
              }}
              className="card space-y-3 border-blue-200 bg-status-blue-bg/30"
            >
              <div className="text-sm font-bold text-ink">Create New Role & Assign Module Permissions</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newRoleId}
                  onChange={(e) => setNewRoleId(e.target.value)}
                  placeholder="Role Code (e.g., AUDITOR)"
                  className="input-field text-xs uppercase"
                  required
                />
                <input
                  type="text"
                  value={newRoleLabel}
                  onChange={(e) => setNewRoleLabel(e.target.value)}
                  placeholder="Role Title (e.g., Internal Auditor)"
                  className="input-field text-xs"
                  required
                />
                <div className="flex items-center gap-2">
                  <span className="text-xs text-ink-muted">Badge Color:</span>
                  <input
                    type="color"
                    value={newRoleColor}
                    onChange={(e) => setNewRoleColor(e.target.value)}
                    className="h-9 w-14 rounded-xl border border-border cursor-pointer"
                  />
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-ink-secondary mb-1.5">Permitted Modules</div>
                <div className="flex flex-wrap gap-1.5">
                  {MODULES.map((m) => {
                    const active = newRolePerms.includes(m.key);
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() =>
                          setNewRolePerms(active ? newRolePerms.filter((x) => x !== m.key) : [...newRolePerms, m.key])
                        }
                        className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                          active ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}{m.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" className="btn-primary text-xs">Create Role & Demo Login</button>
              </div>
            </form>
          )}

          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">Role & Demo User</th>
                    {MODULES.map((m) => (
                      <th key={m.key} className="table-header text-center text-[10px]">{m.label}</th>
                    ))}
                    <th className="table-header text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.map((r) => {
                    const demoUser = demoUsers.find((u) => u.role === r.id);
                    const allowed = rolePermissions[r.id] || [];
                    const isCurrent = currentUser?.role === r.id;
                    return (
                      <tr key={r.id} className={isCurrent ? 'bg-status-blue-bg/30' : 'hover:bg-canvas-light/60'}>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                            <div>
                              <div className="text-xs font-bold text-ink">{r.label} ({r.id})</div>
                              <div className="text-[11px] text-ink-muted">{demoUser?.name}</div>
                            </div>
                          </div>
                        </td>
                        {MODULES.map((m) => {
                          const hasPerm = allowed.includes(m.key);
                          return (
                            <td key={m.key} className="table-cell text-center">
                              <input
                                type="checkbox"
                                checked={hasPerm}
                                onChange={() => toggleRolePermission(r.id, m.key)}
                                className="rounded border-border text-accent cursor-pointer"
                                title={`Toggle ${m.label} for ${r.id}`}
                              />
                            </td>
                          );
                        })}
                        <td className="table-cell text-right">
                          {demoUser && (
                            <button
                              onClick={() => switchUser(demoUser.id)}
                              className={`py-1 px-2.5 text-xs rounded-xl border ${
                                isCurrent ? 'bg-accent text-white border-accent' : 'bg-white border-border text-ink-secondary hover:bg-canvas-light'
                              }`}
                            >
                              {isCurrent ? 'Active' : 'Preview As'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═════ TAB 3: COMPANY & SYSTEM SETTINGS ═════ */}
      {activeTab === 'company' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              showToast('Company & Tax settings saved');
            }}
            className="lg:col-span-7 card space-y-4"
          >
            <h3 className="text-sm font-bold text-ink">Organization & Tax Configuration</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Legal Entity Name</label>
                <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="input-field text-xs" />
              </div>
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Base Currency</label>
                <input type="text" value={currency} onChange={(e) => setCurrency(e.target.value)} className="input-field text-xs" />
              </div>
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Default Input VAT (%)</label>
                <input type="number" step="0.5" value={vatRate} onChange={(e) => setVatRate(e.target.value)} className="input-field text-xs" />
              </div>
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Default Contractor AIT (%)</label>
                <input type="number" step="0.5" value={aitRate} onChange={(e) => setAitRate(e.target.value)} className="input-field text-xs" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-ink-secondary mb-1">Registered Head Office Address</label>
              <input type="text" value={hqAddress} onChange={(e) => setHqAddress(e.target.value)} className="input-field text-xs" />
            </div>
            <button type="submit" className="btn-primary text-xs">Save Settings</button>
          </form>

          <div className="lg:col-span-5 card space-y-3">
            <h3 className="text-sm font-bold text-ink">System Directory Snapshot</h3>
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-2xl bg-canvas-light border border-border flex justify-between">
                <span className="text-ink-muted">Active Staff Directory</span>
                <strong className="text-ink">{employees.length} Employees</strong>
              </div>
              <div className="p-3 rounded-2xl bg-canvas-light border border-border flex justify-between">
                <span className="text-ink-muted">Configured Bank Accounts</span>
                <strong className="text-ink">{bankAccounts.length} Accounts</strong>
              </div>
              <div className="p-3 rounded-2xl bg-canvas-light border border-border flex justify-between">
                <span className="text-ink-muted">Warehouses & Depots</span>
                <strong className="text-ink">{warehouses.length} Locations</strong>
              </div>
              <div className="p-3 rounded-2xl bg-canvas-light border border-border flex justify-between">
                <span className="text-ink-muted">Active Approval Workflows</span>
                <strong className="text-ink">{approvalWorkflows.filter((w) => w.active).length} / {approvalWorkflows.length}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════ TAB 4: AUDIT LOGS ═════ */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="card p-4">
            <input
              type="text"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Search audit trail by user or action..."
              className="input-field w-full sm:w-80 text-xs"
            />
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">Log ID</th>
                    <th className="table-header">Timestamp</th>
                    <th className="table-header">Actor / Role</th>
                    <th className="table-header">Action Performed</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAudit.map((item) => (
                    <tr key={item.id} className="hover:bg-canvas-light/60">
                      <td className="table-cell text-xs font-semibold text-ink-muted">{item.id}</td>
                      <td className="table-cell text-xs text-ink-muted">{new Date(item.time).toLocaleString()}</td>
                      <td className="table-cell text-xs font-medium text-ink">{item.user}</td>
                      <td className="table-cell text-xs text-ink-secondary">{item.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
