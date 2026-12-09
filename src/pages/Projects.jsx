import React, { useState } from 'react';
import {
  FolderKanban,
  Calendar,
  Users,
  TrendingUp,
  CheckCircle2,
  Banknote,
  Package,
  Plus,
  X,
  ArrowLeft,
  Trash2,
  Activity,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useStore } from '../store';
import SearchableSelect from '../components/SearchableSelect';

export default function Projects() {
  const {
    projects,
    crmClients,
    employees,
    products,
    attendance,
    materialRequests,
    projectActivities,
    fieldVisits,
    currentUser,
    selectedProjectId,
    setSelectedProjectId,
    getVisibleProjects,
    getProjectFinancials,
    updateTaskStatus,
    submitFundRequest,
    submitDraftFundRequest,
    approveFundRequest,
    createProject,
    addCrmClient,
    addTask,
    submitMaterialRequest,
    approveMaterialRequest,
    issueMaterialRequest,
    returnFromProject,
    addTeamMember,
    removeTeamMember,
    requestConfirm,
  } = useStore();

  const [statusFilter, setStatusFilter] = useState('All');
  const [detailTab, setDetailTab] = useState('overview');

  // Fund request modal
  const [showFundModal, setShowFundModal] = useState(false);
  const [fundAmount, setFundAmount] = useState('');
  const [fundReason, setFundReason] = useState('');

  // Create project modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjClient, setNewProjClient] = useState(crmClients[0]?.id || 'CRM-001');
  const [newProjLoc, setNewProjLoc] = useState('');
  const [newProjContract, setNewProjContract] = useState('');
  const [newProjBudget, setNewProjBudget] = useState('');
  const [newProjLead, setNewProjLead] = useState('EMP-006');
  const [showQuickCustomer, setShowQuickCustomer] = useState(false);
  const [quickCustName, setQuickCustName] = useState('');
  const [quickCustContact, setQuickCustContact] = useState('');
  const [quickCustPhone, setQuickCustPhone] = useState('+880 17');
  const [quickCustIndustry, setQuickCustIndustry] = useState('Manufacturing');

  // Add Task inside project
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('Medium');
  const [taskAssignee, setTaskAssignee] = useState(employees[6]?.id || 'EMP-007');
  const [taskDueDate, setTaskDueDate] = useState('2026-12-15');

  // Material Request inside project
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [matItemId, setMatItemId] = useState(products[0]?.id || 'ITM-001');
  const [matQty, setMatQty] = useState(1);
  const [matPurpose, setMatPurpose] = useState('');

  // Add Team Member inside project
  const [newTeamMemberId, setNewTeamMemberId] = useState('');

  const visibleProjects = getVisibleProjects();
  const filteredProjects = visibleProjects.filter((p) => statusFilter === 'All' || p.status === statusFilter);
  const selectedProject = selectedProjectId ? visibleProjects.find((p) => p.id === selectedProjectId) : null;
  const fin = selectedProject ? getProjectFinancials(selectedProject.id) : null;
  const client = crmClients.find((c) => c.id === selectedProject?.client);
  const manager = employees.find((e) => e.id === selectedProject?.managerId);

  const canApproveFunds = ['MD', 'FIN'].includes(currentUser?.role);

  const costChartData = fin
    ? [
        { name: 'Budget', value: fin.budgetValue, color: '#2563EB' },
        { name: 'Material', value: fin.materialCost, color: '#D97706' },
        { name: 'Labor', value: fin.laborCost, color: '#0891B2' },
        { name: 'Expenses', value: fin.directExpenses, color: '#7C3AED' },
        { name: 'Total Cost', value: fin.totalCost, color: fin.totalCost > fin.budgetValue ? '#DC2626' : '#16A34A' },
      ]
    : [];

  const handleFundSubmit = (e) => {
    e.preventDefault();
    const amt = Number(fundAmount);
    if (!amt || amt <= 0 || !fundReason.trim()) return;
    submitFundRequest(selectedProject.id, amt, fundReason.trim());
    setFundAmount('');
    setFundReason('');
    setShowFundModal(false);
  };

  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    createProject({
      name: newProjName.trim(),
      client: newProjClient,
      location: newProjLoc.trim() || 'Dhaka, Bangladesh',
      contractValue: Number(newProjContract || 5000000),
      budgetValue: Number(newProjBudget || 4200000),
      managerId: newProjLead,
    });
    setNewProjName('');
    setNewProjLoc('');
    setNewProjContract('');
    setNewProjBudget('');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      {!selectedProject ? (
        <>
          {/* Header Filters + Create Project */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['All', 'In Progress', 'Planning', 'Completed', 'On Hold'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                    statusFilter === st ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button onClick={() => setShowCreateModal(true)} className="btn-primary text-xs inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> New Project
            </button>
          </div>

          {/* Project Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProjects.map((p) => {
              const pFin = getProjectFinancials(p.id);
              const pClient = crmClients.find((c) => c.id === p.client);
              return (
                <div
                  key={p.id}
                  onClick={() => {
                    setSelectedProjectId(p.id);
                    setDetailTab('overview');
                  }}
                  className="card cursor-pointer transition-all space-y-3 hover:border-accent/50 hover:shadow-sm"
                >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-accent">{p.id}</span>
                    <span
                      className={
                        p.priority === 'Critical'
                          ? 'pill-red'
                          : p.priority === 'High'
                          ? 'pill-amber'
                          : 'pill-gray'
                      }
                    >
                      {p.priority}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-ink mt-1 leading-snug">{p.name}</h3>
                  <p className="text-xs text-ink-muted truncate">{pClient?.name} · {p.location}</p>
                </div>
                <span
                  className={
                    p.status === 'Completed'
                      ? 'pill-green'
                      : p.status === 'In Progress'
                      ? 'pill-amber'
                      : p.status === 'Planning'
                      ? 'pill-blue'
                      : 'pill-gray'
                  }
                >
                  {p.status}
                </span>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-ink-muted">Completion</span>
                  <span className="font-bold text-ink">{p.progress}%</span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      p.progress >= 70 ? 'bg-status-green' : p.progress >= 30 ? 'bg-status-amber' : 'bg-status-red'
                    }`}
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-border grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-[10px] text-ink-muted">Contract</div>
                  <div className="font-semibold text-ink">৳{(p.contractValue / 100000).toFixed(1)}L</div>
                </div>
                <div>
                  <div className="text-[10px] text-ink-muted">Total Cost</div>
                  <div className="font-semibold text-ink">৳{((pFin?.totalCost || 0) / 100000).toFixed(1)}L</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-ink-muted">Margin</div>
                  <div className={`font-bold ${pFin?.grossMargin >= 0 ? 'text-status-green' : 'text-status-red'}`}>
                    {pFin?.marginPct.toFixed(1)}%
                  </div>
                </div>
              </div>
              </div>
            );
          })}
          </div>
        </>
      ) : (
        /* Dedicated Project Detail View (Top-level, not at bottom) */
        selectedProject && fin && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => setSelectedProjectId(null)}
                className="btn-secondary text-xs inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to All Projects
              </button>

              <select
                value={selectedProject.id}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="input-field w-72 text-xs"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="card space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-border">
            <div>
              <div className="flex items-center gap-2">
                <span className="pill-blue">{selectedProject.id}</span>
                <h2 className="text-lg font-bold text-ink">{selectedProject.name}</h2>
              </div>
              <p className="text-xs text-ink-muted mt-1">
                Client: <strong className="text-ink-secondary">{client?.name}</strong> · Site: {selectedProject.location} · Lead:{' '}
                <strong className="text-ink-secondary">{manager?.name || 'Unassigned'}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 bg-canvas-light p-1 rounded-xl border border-border">
              {[
                { key: 'overview', label: 'Overview & P&L' },
                { key: 'tasks', label: `Tasks (${selectedProject.tasks.length})` },
                { key: 'stock', label: `Materials (${selectedProject.allocatedItems.length})` },
                { key: 'funds', label: `Funds (${selectedProject.fundRequests.length})` },
                { key: 'team', label: `Team (${selectedProject.teamMembers.length})` },
                { key: 'activity', label: 'Activity History' },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setDetailTab(t.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    detailTab === t.key ? 'bg-white text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* ── DETAIL: OVERVIEW & P&L ── */}
          {detailTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="card-compact p-3.5 bg-canvas-light">
                    <div className="section-label">Contract Value</div>
                    <div className="text-lg font-bold text-ink mt-1">৳{fin.contractValue.toLocaleString('en-IN')}</div>
                  </div>
                  <div className="card-compact p-3.5 bg-canvas-light">
                    <div className="section-label">Approved Budget</div>
                    <div className="text-lg font-bold text-ink mt-1">৳{fin.budgetValue.toLocaleString('en-IN')}</div>
                  </div>
                  <div className="card-compact p-3.5 bg-canvas-light">
                    <div className="section-label">Material Cost (Approved)</div>
                    <div className="text-lg font-bold text-status-amber mt-1">৳{fin.materialCost.toLocaleString('en-IN')}</div>
                  </div>
                  <div className="card-compact p-3.5 bg-canvas-light">
                    <div className="section-label">Manpower / Labor (Estimated)</div>
                    <div className="text-lg font-bold text-ink mt-1">৳{fin.laborCost.toLocaleString('en-IN')}</div>
                    <div className="text-[11px] text-ink-muted mt-0.5">{fin.manpowerCount} assigned staff</div>
                  </div>
                  <div className="card-compact p-3.5 bg-canvas-light">
                    <div className="section-label">Direct Expenses (Approved Funds)</div>
                    <div className="text-lg font-bold text-ink mt-1">৳{fin.directExpenses.toLocaleString('en-IN')}</div>
                  </div>
                  <div className="card-compact p-3.5 bg-canvas-light">
                    <div className="section-label">Total Cost Incurred</div>
                    <div className="text-lg font-bold text-ink mt-1">৳{fin.totalCost.toLocaleString('en-IN')}</div>
                  </div>
                  <div className="card-compact p-3.5 col-span-2 sm:col-span-3 flex flex-wrap items-center justify-between gap-4 border-emerald-200 bg-status-green-bg/50">
                    <div>
                      <div className="section-label">Gross Margin / Profit</div>
                      <div className={`text-xl font-bold ${fin.grossMargin >= 0 ? 'text-status-green' : 'text-status-red'}`}>
                        ৳{fin.grossMargin.toLocaleString('en-IN')} ({fin.marginPct.toFixed(1)}%)
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="section-label">Budget Variance</div>
                      <div className={`text-base font-bold ${fin.budgetVariance >= 0 ? 'text-status-green' : 'text-status-red'}`}>
                        {fin.budgetVariance >= 0 ? 'Under by ' : 'Over by '}৳{Math.abs(fin.budgetVariance).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="text-xs font-bold text-ink mb-2">Cost vs. Budget Breakdown</div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={costChartData}>
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#71717A' }} axisLine={false} tickLine={false} />
                        <YAxis
                          tickFormatter={(v) => `${(v / 100000).toFixed(0)}L`}
                          tick={{ fontSize: 11, fill: '#71717A' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip formatter={(v) => `৳${Number(v).toLocaleString('en-IN')}`} />
                        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                          {costChartData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Manpower / Labor (Estimated) Breakdown */}
              <div className="border-t border-border pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-ink">
                      Manpower / Labor Breakdown (Estimated) — {fin.manpowerCount} Personnel
                    </div>
                    <p className="text-[11px] text-ink-muted">
                      Each employee&apos;s monthly salary is divided equally across the projects they are assigned to.
                    </p>
                  </div>
                  <div className="text-xs font-bold text-ink">
                    Project Manpower Share: <span className="text-accent">৳{fin.laborCost.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="table-header">Employee</th>
                        <th className="table-header">Designation</th>
                        <th className="table-header text-right">Monthly Salary (৳)</th>
                        <th className="table-header">Assigned Projects</th>
                        <th className="table-header text-right">Share This Project (৳)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fin.manpowerBreakdown.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="table-cell text-center text-ink-muted py-5">
                            No personnel assigned to this project yet.
                          </td>
                        </tr>
                      ) : (
                        fin.manpowerBreakdown.map((m) => (
                          <tr key={m.empId}>
                            <td className="table-cell font-semibold text-ink text-xs">
                              {m.name}
                              {m.isLead && <span className="pill-blue ml-1.5 text-[10px]">Lead</span>}
                            </td>
                            <td className="table-cell text-xs text-ink-muted">{m.designation}</td>
                            <td className="table-cell text-right text-xs font-medium">
                              ৳{m.monthlySalary.toLocaleString('en-IN')}
                              {m.payType !== 'monthly' && (
                                <span className="text-[10px] text-ink-muted ml-1">({m.payType})</span>
                              )}
                            </td>
                            <td className="table-cell text-xs">
                              <div className="flex flex-wrap gap-1 items-center">
                                <span className="pill-gray text-[10px]">{m.projectCount} project{m.projectCount > 1 ? 's' : ''}</span>
                                {m.assignedProjects.map((ap) => (
                                  <button
                                    key={ap.id}
                                    type="button"
                                    onClick={() => setSelectedProjectId(ap.id)}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                                      ap.id === selectedProject.id
                                        ? 'bg-blue-50 text-accent border-blue-200'
                                        : 'bg-canvas-light text-ink-muted border-border hover:text-ink'
                                    }`}
                                    title={ap.name}
                                  >
                                    {ap.id}
                                  </button>
                                ))}
                              </div>
                            </td>
                            <td className="table-cell text-right font-bold text-ink text-xs">
                              ৳{m.allocatedShare.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── DETAIL: TASKS ── */}
          {detailTab === 'tasks' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-ink-muted">
                  Completing tasks automatically recalculates project progress ({selectedProject.progress}%).
                </p>
                <button
                  onClick={() => setShowAddTask(!showAddTask)}
                  className="btn-primary text-xs inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> {showAddTask ? 'Close' : 'Add New Task'}
                </button>
              </div>

              {showAddTask && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!taskTitle.trim()) return;
                    addTask({
                      projectId: selectedProject.id,
                      title: taskTitle,
                      description: taskDesc,
                      priority: taskPriority,
                      assignee: taskAssignee,
                      deadline: taskDueDate,
                    });
                    setTaskTitle('');
                    setTaskDesc('');
                    setShowAddTask(false);
                  }}
                  className="p-4 rounded-2xl bg-canvas-light border border-blue-200 space-y-3"
                >
                  <div className="text-xs font-bold text-ink">New Project Task (Synced with ERP &amp; Team)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="Task / Milestone title *"
                      className="input-field text-xs"
                      required
                    />
                    <SearchableSelect
                      value={taskAssignee}
                      onChange={setTaskAssignee}
                      placeholder="Assign to staff..."
                      options={employees.map((e) => ({
                        value: e.id,
                        label: `${e.name} (${e.id})`,
                        sublabel: e.designation,
                      }))}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={taskDesc}
                      onChange={(e) => setTaskDesc(e.target.value)}
                      placeholder="Description / checklist notes..."
                      className="input-field text-xs"
                    />
                    <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} className="input-field text-xs">
                      <option value="Low">Low Priority</option>
                      <option value="Medium">Medium Priority</option>
                      <option value="High">High Priority</option>
                      <option value="Critical">Critical Priority</option>
                    </select>
                    <input
                      type="date"
                      value={taskDueDate}
                      onChange={(e) => setTaskDueDate(e.target.value)}
                      className="input-field text-xs"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button type="submit" className="btn-primary text-xs">Save &amp; Assign Task</button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-header">Task ID</th>
                      <th className="table-header">Milestone / Task</th>
                      <th className="table-header">Assignee</th>
                      <th className="table-header">Due Date</th>
                      <th className="table-header">Status</th>
                      <th className="table-header text-right">Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedProject.tasks.map((t) => {
                      const emp = employees.find((e) => e.id === t.assignee);
                      return (
                        <tr key={t.id} className="hover:bg-canvas-light/60">
                          <td className="table-cell text-xs font-semibold text-ink-muted">{t.id}</td>
                          <td className="table-cell font-semibold text-ink">{t.title}</td>
                          <td className="table-cell text-xs text-ink-secondary">{emp?.name || 'Unassigned'}</td>
                          <td className="table-cell text-xs text-ink-muted">{new Date(t.dueDate).toLocaleDateString()}</td>
                          <td className="table-cell">
                            <span
                              className={
                                t.status === 'Completed'
                                  ? 'pill-green'
                                  : t.status === 'In Progress'
                                  ? 'pill-amber'
                                  : 'pill-gray'
                              }
                            >
                              {t.status}
                            </span>
                          </td>
                          <td className="table-cell text-right">
                            <select
                              value={t.status}
                              onChange={(e) => updateTaskStatus(selectedProject.id, t.id, e.target.value)}
                              className="rounded-xl border-border text-xs py-1 px-2"
                            >
                              <option value="Pending">Pending</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                              <option value="Overdue">Overdue</option>
                              <option value="Blocked">Blocked</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── DETAIL: MATERIALS & INVENTORY REQUESTS ── */}
          {detailTab === 'stock' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-ink-muted">
                  Submit material requests through Approval → Warehouse Issue, synced with ERP inventory.
                </p>
                <button
                  onClick={() => setShowAddMaterial(!showAddMaterial)}
                  className="btn-primary text-xs inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> {showAddMaterial ? 'Close' : 'Request Materials'}
                </button>
              </div>

              {showAddMaterial && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitMaterialRequest({
                      projectId: selectedProject.id,
                      itemId: matItemId,
                      qty: Number(matQty),
                      purpose: matPurpose,
                    });
                    setMatQty(1);
                    setMatPurpose('');
                    setShowAddMaterial(false);
                  }}
                  className="p-4 rounded-2xl bg-canvas-light border border-blue-200 space-y-3"
                >
                  <div className="text-xs font-bold text-ink">Submit Material Request (Synced with Approvals &amp; Warehouse)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <SearchableSelect
                        value={matItemId}
                        onChange={setMatItemId}
                        placeholder="Search product in warehouse..."
                        options={products.map((p) => ({
                          value: p.id,
                          label: `${p.name} (${p.id})`,
                          sublabel: `Warehouse Avail: ${p.stock} ${p.unit} · ৳${p.unitCost.toLocaleString('en-IN')}/u`,
                        }))}
                      />
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={matQty}
                      onChange={(e) => setMatQty(e.target.value)}
                      className="input-field text-xs"
                      placeholder="Qty"
                      required
                    />
                  </div>
                  <input
                    type="text"
                    value={matPurpose}
                    onChange={(e) => setMatPurpose(e.target.value)}
                    placeholder="Purpose / site zone justification *"
                    className="input-field text-xs"
                    required
                  />
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">
                      Requester: {currentUser?.name} · Est. Value: ৳{((products.find((p) => p.id === matItemId)?.unitCost || 0) * Number(matQty || 0)).toLocaleString('en-IN')}
                    </span>
                    <button type="submit" className="btn-primary text-xs">Submit Material Request</button>
                  </div>
                </form>
              )}

              {/* Material Requests Pipeline (Requested, Approved, Issued, Remaining) */}
              {materialRequests.filter((m) => m.projectId === selectedProject.id).length > 0 && (
                <div className="space-y-2">
                  <div className="section-label">Material Requests Pipeline</div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr>
                          <th className="table-header">Req ID</th>
                          <th className="table-header">Material</th>
                          <th className="table-header text-right">Requested</th>
                          <th className="table-header text-right">Issued</th>
                          <th className="table-header text-right">Remaining</th>
                          <th className="table-header">Status</th>
                          <th className="table-header text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {materialRequests
                          .filter((m) => m.projectId === selectedProject.id)
                          .map((mr) => {
                            const prod = products.find((p) => p.id === mr.itemId);
                            const remaining = Math.max(0, mr.qty - (mr.issuedQty || 0));
                            return (
                              <tr key={mr.id}>
                                <td className="table-cell text-xs font-semibold text-ink-muted">{mr.id}</td>
                                <td className="table-cell text-xs font-semibold text-ink">
                                  {prod?.name || mr.itemId}
                                  <div className="text-[11px] font-normal text-ink-muted">{mr.purpose}</div>
                                </td>
                                <td className="table-cell text-right font-semibold">{mr.qty}</td>
                                <td className="table-cell text-right font-semibold text-status-green">{mr.issuedQty || 0}</td>
                                <td className="table-cell text-right font-semibold text-status-amber">{remaining}</td>
                                <td className="table-cell">
                                  <span className={mr.status === 'Issued' ? 'pill-green' : mr.status === 'Approved' ? 'pill-blue' : mr.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                                    {mr.status}
                                  </span>
                                </td>
                                <td className="table-cell text-right">
                                  {mr.status === 'Pending Approval' && (
                                    <button onClick={() => approveMaterialRequest(mr.id)} className="btn-secondary py-1 px-2.5 text-[11px]">
                                      Approve
                                    </button>
                                  )}
                                  {mr.status === 'Approved' && (
                                    <button onClick={() => issueMaterialRequest(mr.id)} className="btn-primary py-1 px-2.5 text-[11px]">
                                      Issue from WH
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
              )}

              <div className="space-y-2">
                <div className="section-label">Issued &amp; Allocated Project Stock</div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="table-header">Item ID</th>
                        <th className="table-header">Product</th>
                        <th className="table-header text-right">Qty Issued</th>
                        <th className="table-header text-right">Unit Cost (৳)</th>
                        <th className="table-header text-right">Total Cost (৳)</th>
                        <th className="table-header text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedProject.allocatedItems.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="table-cell text-center text-ink-muted py-6">
                            No materials issued yet.
                          </td>
                        </tr>
                      ) : (
                        selectedProject.allocatedItems.map((ai) => {
                          const prod = products.find((p) => p.id === ai.itemId);
                          return (
                            <tr key={ai.itemId}>
                              <td className="table-cell text-xs font-semibold text-ink-muted">{ai.itemId}</td>
                              <td className="table-cell font-medium text-ink">{prod?.name || ai.itemId}</td>
                              <td className="table-cell text-right font-semibold">{ai.qty} {prod?.unit}</td>
                              <td className="table-cell text-right">৳{ai.unitCost.toLocaleString('en-IN')}</td>
                              <td className="table-cell text-right font-bold">
                                ৳{(ai.qty * ai.unitCost).toLocaleString('en-IN')}
                              </td>
                              <td className="table-cell text-right">
                                <button
                                  onClick={() => returnFromProject(ai.itemId, 1, selectedProject.id)}
                                  className="btn-secondary py-1 px-2.5 text-[11px]"
                                  title="Return 1 unit back to warehouse"
                                >
                                  Return 1
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── DETAIL: FUND REQUESTS (8-STEP WORKFLOW) ── */}
          {detailTab === 'funds' && (
            <div className="space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <p className="text-xs text-ink-muted">
                  Lifecycle: Draft → Pending Approval → Sent to Accounting → Processing Payment → Paid
                </p>
                <button onClick={() => setShowFundModal(true)} className="btn-primary text-xs inline-flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> Request Project Fund
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-header">Request ID</th>
                      <th className="table-header">Date</th>
                      <th className="table-header">Reason / Justification</th>
                      <th className="table-header text-right">Amount (৳)</th>
                      <th className="table-header">Workflow Status</th>
                      <th className="table-header text-right">Action / Info</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedProject.fundRequests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="table-cell text-center text-ink-muted py-6">
                          No fund requests recorded for this project.
                        </td>
                      </tr>
                    ) : (
                      selectedProject.fundRequests.map((fr) => (
                        <tr key={fr.id}>
                          <td className="table-cell text-xs font-semibold">{fr.id}</td>
                          <td className="table-cell text-xs text-ink-muted">{new Date(fr.date).toLocaleDateString()}</td>
                          <td className="table-cell text-xs text-ink">{fr.reason}</td>
                          <td className="table-cell text-right font-bold">৳{fr.amount.toLocaleString('en-IN')}</td>
                          <td className="table-cell">
                            <span
                              className={
                                fr.status === 'Paid' || fr.status === 'Approved'
                                  ? 'pill-green'
                                  : fr.status === 'Sent to Accounting' || fr.status === 'Processing Payment'
                                  ? 'pill-blue'
                                  : fr.status === 'Rejected'
                                  ? 'pill-red'
                                  : fr.status === 'Draft'
                                  ? 'pill-gray'
                                  : 'pill-amber'
                              }
                            >
                              {fr.status}
                            </span>
                          </td>
                          <td className="table-cell text-right">
                            {fr.status === 'Draft' ? (
                              <button
                                onClick={() => submitDraftFundRequest(selectedProject.id, fr.id)}
                                className="btn-primary py-1 px-2.5 text-xs"
                              >
                                Submit for Approval
                              </button>
                            ) : ['Pending', 'Pending Approval'].includes(fr.status) && canApproveFunds ? (
                              <button
                                onClick={() => approveFundRequest(selectedProject.id, fr.id)}
                                className="btn-primary py-1 px-2.5 text-xs"
                              >
                                Approve → Accounting
                              </button>
                            ) : fr.paidBankId ? (
                              <span className="text-xs text-status-green font-medium">Paid via {fr.paidBankId}</span>
                            ) : fr.approvedBy ? (
                              <span className="text-xs text-ink-muted">Approved by {fr.approvedBy}</span>
                            ) : (
                              <span className="text-xs text-ink-muted">In Approval Queue</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── DETAIL: TEAM ── */}
          {detailTab === 'team' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-canvas-light border border-border flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[220px]">
                  <SearchableSelect
                    value={newTeamMemberId}
                    onChange={setNewTeamMemberId}
                    placeholder="Search staff to add to project team..."
                    options={employees
                      .filter((e) => !selectedProject.teamMembers.includes(e.id))
                      .map((e) => ({
                        value: e.id,
                        label: `${e.name} (${e.id})`,
                        sublabel: `${e.department} · ${e.designation}`,
                      }))}
                  />
                </div>
                <button
                  type="button"
                  disabled={!newTeamMemberId}
                  onClick={() => {
                    if (!newTeamMemberId) return;
                    addTeamMember(selectedProject.id, newTeamMemberId);
                    setNewTeamMemberId('');
                  }}
                  className="btn-primary text-xs inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Team Member
                </button>
              </div>

              {selectedProject.teamMembers.length === 0 ? (
                <div className="p-6 text-center text-xs text-ink-muted bg-canvas-light rounded-2xl">
                  No team members assigned yet. Search and add staff above.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selectedProject.teamMembers.map((mId) => {
                    const emp = employees.find((e) => e.id === mId);
                    const att = attendance.find((a) => a.empId === mId);
                    if (!emp) return null;
                    return (
                      <div key={mId} className="p-3 rounded-2xl bg-canvas-light border border-border flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-ink text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {emp.avatar}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-ink truncate">{emp.name}</div>
                            <div className="text-[11px] text-ink-muted truncate">{emp.designation} · {emp.id}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={att?.status === 'present' ? 'pill-green' : att?.status === 'late' ? 'pill-amber' : 'pill-red'}>
                            {att?.status || 'present'}
                          </span>
                          <button
                            onClick={() =>
                              requestConfirm({
                                title: 'Remove Team Member?',
                                message: `Are you sure you want to remove ${emp?.name || mId} from ${selectedProject.name}?`,
                                confirmLabel: 'Yes, Remove',
                                onConfirm: () => removeTeamMember(selectedProject.id, mId),
                              })
                            }
                            title="Remove from project team"
                            className="p-1.5 rounded-xl bg-white border border-border text-status-red hover:bg-status-red-bg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── DETAIL: ACTIVITY HISTORY ── */}
          {detailTab === 'activity' && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-ink flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-accent" /> Chronological Project Activity &amp; Field Updates
              </div>
              {projectActivities.filter((a) => a.projectId === selectedProject.id).length === 0 &&
              fieldVisits.filter((v) => v.projectId === selectedProject.id).length === 0 ? (
                <div className="p-6 text-center text-xs text-ink-muted bg-canvas-light rounded-2xl">
                  No activity recorded yet for {selectedProject.id}.
                </div>
              ) : (
                <div className="space-y-2">
                  {projectActivities
                    .filter((a) => a.projectId === selectedProject.id)
                    .map((a) => {
                      const actor = employees.find((e) => e.id === a.actorId);
                      return (
                        <div key={a.id} className="p-3 rounded-2xl bg-canvas-light border border-border flex items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="font-semibold text-ink">{a.text}</div>
                            <div className="text-[11px] text-ink-muted mt-0.5">
                              By {actor?.name || a.actorId} · {new Date(a.time).toLocaleString()}
                            </div>
                          </div>
                          <span className="pill-blue capitalize">{a.type}</span>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </div>
        </div>
        )
      )}

      {/* Fund Request Modal */}
      {showFundModal && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Request Funds — {selectedProject.id}</h3>
              <button onClick={() => setShowFundModal(false)} className="p-1 rounded-lg hover:bg-canvas-light"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleFundSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Amount (৳)</label>
                <input type="number" min={500} value={fundAmount} onChange={(e) => setFundAmount(e.target.value)} className="input-field text-xs" required />
              </div>
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Reason / Justification</label>
                <textarea rows={3} value={fundReason} onChange={(e) => setFundReason(e.target.value)} className="input-field text-xs" required />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowFundModal(false)} className="btn-secondary text-xs">Cancel</button>
                <button
                  type="button"
                  onClick={() => {
                    const amt = Number(fundAmount);
                    if (!amt || amt <= 0 || !fundReason.trim()) return;
                    submitFundRequest(selectedProject.id, amt, fundReason.trim(), true);
                    setFundAmount('');
                    setFundReason('');
                    setShowFundModal(false);
                  }}
                  className="btn-secondary text-xs"
                >
                  Save Draft
                </button>
                <button type="submit" className="btn-primary text-xs">Submit for Approval</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-lg p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Create New Engineering Project</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1.5 rounded-xl hover:bg-canvas-light"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-3">
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Project Name</label>
                <input type="text" value={newProjName} onChange={(e) => setNewProjName(e.target.value)} placeholder="e.g., Pran-RFL Narsingdi Central AC" className="input-field text-xs" required />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-ink-secondary">Corporate Customer</label>
                    <button
                      type="button"
                      onClick={() => setShowQuickCustomer(!showQuickCustomer)}
                      className="text-[11px] font-semibold text-accent hover:underline"
                    >
                      {showQuickCustomer ? 'Cancel' : '+ Add New Customer'}
                    </button>
                  </div>
                  <SearchableSelect
                    value={newProjClient}
                    onChange={setNewProjClient}
                    placeholder="Search customer..."
                    onAddNew={() => setShowQuickCustomer(true)}
                    addNewLabel="+ Add New Customer"
                    options={crmClients.map((c) => ({
                      value: c.id,
                      label: c.name,
                      sublabel: `${c.id} · ${c.industry} · ${c.contact}`,
                    }))}
                  />
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Project Lead</label>
                  <SearchableSelect
                    value={newProjLead}
                    onChange={setNewProjLead}
                    placeholder="Search project lead..."
                    options={employees.map((e) => ({
                      value: e.id,
                      label: e.name,
                      sublabel: `${e.id} · ${e.designation}`,
                    }))}
                  />
                </div>
              </div>

              {showQuickCustomer && (
                <div className="p-3.5 rounded-2xl bg-status-blue-bg/40 border border-blue-200 space-y-2.5">
                  <div className="text-xs font-bold text-ink">Quick Add Corporate Customer</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={quickCustName}
                      onChange={(e) => setQuickCustName(e.target.value)}
                      placeholder="Customer Company Name *"
                      className="input-field text-xs sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={quickCustContact}
                      onChange={(e) => setQuickCustContact(e.target.value)}
                      placeholder="Contact Person"
                      className="input-field text-xs"
                    />
                    <input
                      type="text"
                      value={quickCustPhone}
                      onChange={(e) => setQuickCustPhone(e.target.value)}
                      placeholder="Phone"
                      className="input-field text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!quickCustName.trim()) return;
                        const newId = addCrmClient({
                          name: quickCustName,
                          contact: quickCustContact || 'Procurement Lead',
                          phone: quickCustPhone,
                          industry: quickCustIndustry,
                        });
                        setNewProjClient(newId);
                        setQuickCustName('');
                        setQuickCustContact('');
                        setShowQuickCustomer(false);
                      }}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      Save & Select Customer
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs text-ink-secondary mb-1">Site Location</label>
                <input type="text" value={newProjLoc} onChange={(e) => setNewProjLoc(e.target.value)} placeholder="e.g., Narsingdi Industrial Park" className="input-field text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Contract Value (৳)</label>
                  <input type="number" value={newProjContract} onChange={(e) => setNewProjContract(e.target.value)} placeholder="10000000" className="input-field text-xs" required />
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Target Budget (৳)</label>
                  <input type="number" value={newProjBudget} onChange={(e) => setNewProjBudget(e.target.value)} placeholder="8200000" className="input-field text-xs" required />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Launch Project</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
