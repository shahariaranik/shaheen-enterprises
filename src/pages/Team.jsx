import React, { useState } from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Search,
  ArrowLeft,
  MapPin,
  Fingerprint,
  FolderKanban,
  Activity,
  X,
  Navigation,
} from 'lucide-react';
import { useStore } from '../store';
import SearchableSelect from '../components/SearchableSelect';

export default function Team() {
  const {
    employees,
    projects,
    attendance,
    fieldVisits,
    projectActivities,
    getAllTasks,
    addTask,
    updateTaskStatus,
    logFieldVisit,
    setActivePage,
  } = useStore();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [selectedEmpId, setSelectedEmpId] = useState(null);
  const [taskStatusFilter, setTaskStatusFilter] = useState('All');

  // Assign Task Modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskProjectId, setTaskProjectId] = useState('');
  const [taskAssignee, setTaskAssignee] = useState(employees[6]?.id || 'EMP-007');
  const [taskPriority, setTaskPriority] = useState('Medium');
  const [taskDeadline, setTaskDeadline] = useState('2026-12-10');

  // Log Field Visit Modal
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [visitProjectId, setVisitProjectId] = useState(projects[0]?.id || 'PRJ-001');
  const [visitSite, setVisitSite] = useState('');
  const [visitSummary, setVisitSummary] = useState('');
  const [visitOutcome, setVisitOutcome] = useState('Completed');

  const allTasks = getAllTasks();
  const now = new Date();

  const isTaskOverdue = (t) => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < now;

  // Focus on operational, project, and technical staff (or all 60 searchable)
  const departments = ['All', ...new Set(employees.map((e) => e.department))];
  const filteredEmployees = employees.filter((e) => {
    const mSearch =
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.id.toLowerCase().includes(search.toLowerCase()) ||
      e.designation.toLowerCase().includes(search.toLowerCase());
    const mDept = deptFilter === 'All' || e.department === deptFilter;
    return mSearch && mDept;
  });

  // Sort so team members with active projects/tasks appear first
  const sortedEmployees = [...filteredEmployees].sort((a, b) => {
    const aTasks = allTasks.filter((t) => t.assignee === a.id).length;
    const bTasks = allTasks.filter((t) => t.assignee === b.id).length;
    return bTasks - aTasks;
  });

  const getEmpMetrics = (empId) => {
    const empTasks = allTasks.filter((t) => t.assignee === empId);
    const completed = empTasks.filter((t) => t.status === 'Completed').length;
    const active = empTasks.filter((t) => t.status === 'In Progress').length;
    const pending = empTasks.filter((t) => ['Pending', 'Overdue', 'Blocked'].includes(t.status)).length;
    const overdue = empTasks.filter((t) => t.status === 'Overdue' || isTaskOverdue(t)).length;
    const empProjects = projects.filter(
      (p) => p.managerId === empId || p.teamMembers.includes(empId) || p.tasks.some((t) => t.assignee === empId)
    );
    const visits = fieldVisits.filter((v) => v.empId === empId);
    const att = attendance.find((a) => a.empId === empId);
    const acts = projectActivities.filter((a) => a.actorId === empId);
    const completionPct = empTasks.length > 0 ? Math.round((completed / empTasks.length) * 100) : 0;
    return { empTasks, completed, active, pending, overdue, empProjects, visits, att, acts, completionPct };
  };

  const selectedEmp = selectedEmpId ? employees.find((e) => e.id === selectedEmpId) : null;
  const selectedMetrics = selectedEmp ? getEmpMetrics(selectedEmp.id) : null;

  const openAssignFor = (empId = null) => {
    if (empId) setTaskAssignee(empId);
    setShowAssignModal(true);
  };

  const handleAssignSubmit = (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addTask({
      title: taskTitle,
      description: taskDesc,
      deadline: taskDeadline,
      priority: taskPriority,
      projectId: taskProjectId || null,
      assignee: taskAssignee,
    });
    setTaskTitle('');
    setTaskDesc('');
    setShowAssignModal(false);
  };

  const handleVisitSubmit = (e) => {
    e.preventDefault();
    if (!visitSummary.trim()) return;
    const proj = projects.find((p) => p.id === visitProjectId);
    logFieldVisit({
      empId: selectedEmp?.id || 'EMP-007',
      projectId: visitProjectId,
      site: visitSite.trim() || proj?.location || 'Client Site',
      summary: visitSummary.trim(),
      outcome: visitOutcome,
    });
    setVisitSite('');
    setVisitSummary('');
    setShowVisitModal(false);
  };

  const statusPill = (st) => {
    if (st === 'Completed') return 'pill-green';
    if (st === 'In Progress') return 'pill-amber';
    if (st === 'Overdue' || st === 'Blocked') return 'pill-red';
    return 'pill-gray';
  };

  return (
    <div className="space-y-6">
      {!selectedEmp ? (
        <>
          {/* Team Overview KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card-compact p-4">
              <div className="section-label">Total Team Members</div>
              <div className="metric-value mt-1">{employees.length}</div>
              <div className="metric-label">Synced with HRM & Projects</div>
            </div>
            <div className="card-compact p-4">
              <div className="section-label">Active / In-Progress Tasks</div>
              <div className="metric-value mt-1 text-status-amber">
                {allTasks.filter((t) => t.status === 'In Progress').length}
              </div>
              <div className="metric-label">{allTasks.filter((t) => t.status === 'Pending').length} pending</div>
            </div>
            <div className="card-compact p-4">
              <div className="section-label">Completed Tasks</div>
              <div className="metric-value mt-1 text-status-green">
                {allTasks.filter((t) => t.status === 'Completed').length}
              </div>
              <div className="metric-label">Across {projects.length} projects + standalone</div>
            </div>
            <div className="card-compact p-4">
              <div className="section-label">Field Visits Logged</div>
              <div className="metric-value mt-1 text-accent">{fieldVisits.length}</div>
              <div className="metric-label">Site inspections & technical work</div>
            </div>
          </div>

          {/* Toolbar */}
          <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search team member..."
                  className="input-field pl-9 text-xs"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="input-field w-44 text-xs"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
                ))}
              </select>
            </div>

            <button onClick={() => openAssignFor()} className="btn-primary text-xs inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Assign New Task
            </button>
          </div>

          {/* Team Member Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sortedEmployees.slice(0, 18).map((emp) => {
              const m = getEmpMetrics(emp.id);
              const latestAct = m.visits[0]?.summary || m.acts[0]?.text || (m.att?.mobileCheckIn ? `Checked in at ${m.att.mobileCheckIn.site}` : 'Office attendance synced');
              return (
                <div
                  key={emp.id}
                  onClick={() => setSelectedEmpId(emp.id)}
                  className="card cursor-pointer hover:border-accent/50 transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-ink text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {emp.avatar}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-ink truncate">{emp.name}</h3>
                          <div className="text-[11px] text-ink-muted truncate">
                            {emp.designation} · {emp.department}
                          </div>
                        </div>
                      </div>
                      <span className={m.att?.status === 'present' ? 'pill-green' : m.att?.status === 'late' ? 'pill-amber' : 'pill-red'}>
                        {m.att?.status || 'present'}
                      </span>
                    </div>

                    {/* Assigned Projects */}
                    <div className="flex flex-wrap gap-1">
                      {m.empProjects.length === 0 ? (
                        <span className="text-[11px] text-ink-muted italic">No active project assigned</span>
                      ) : (
                        m.empProjects.map((p) => (
                          <span key={p.id} className="pill-blue text-[10px]">
                            {p.id}
                          </span>
                        ))
                      )}
                    </div>

                    {/* Task Stats */}
                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-2xl bg-canvas-light border border-border text-center text-xs">
                      <div>
                        <div className="text-[10px] text-ink-muted">Active</div>
                        <div className="font-bold text-status-amber">{m.active}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-ink-muted">Completed</div>
                        <div className="font-bold text-status-green">{m.completed}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-ink-muted">Pending</div>
                        <div className="font-bold text-ink">{m.pending}</div>
                      </div>
                    </div>

                    {/* Workload / Progress */}
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-ink-muted">Task Completion</span>
                        <span className="font-semibold text-ink">{m.completionPct}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-status-green rounded-full" style={{ width: `${m.completionPct}%` }} />
                      </div>
                    </div>

                    <div className="text-[11px] text-ink-muted truncate">
                      <strong className="text-ink-secondary">Latest:</strong> {latestAct}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-border flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-accent">View Full Profile →</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openAssignFor(emp.id);
                      }}
                      className="btn-secondary py-1 px-2.5 text-[11px] inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Assign Task
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* ═════ INDIVIDUAL TEAM MEMBER PROFILE & ACTIVITY DASHBOARD ═════ */
        selectedEmp &&
        selectedMetrics && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button onClick={() => setSelectedEmpId(null)} className="btn-secondary text-xs inline-flex items-center gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Team Overview
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setShowVisitModal(true)}
                  className="btn-secondary text-xs inline-flex items-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" /> Log Field Visit
                </button>
                <button
                  onClick={() => openAssignFor(selectedEmp.id)}
                  className="btn-primary text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Assign Task to {selectedEmp.name.split(' ')[0]}
                </button>
              </div>
            </div>

            {/* Profile Summary Card */}
            <div className="card flex flex-wrap items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-ink text-white text-lg font-bold flex items-center justify-center shrink-0">
                  {selectedEmp.avatar}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-ink">{selectedEmp.name}</h2>
                    <span className="pill-blue">{selectedEmp.id}</span>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    {selectedEmp.designation} · {selectedEmp.department}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    {selectedEmp.phone} · {selectedEmp.email} · Joined: {new Date(selectedEmp.joinDate).toLocaleDateString()} · Pay: {selectedEmp.payType}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4 text-center">
                <div className="p-2.5 rounded-2xl bg-canvas-light border border-border min-w-[75px]">
                  <div className="text-[10px] text-ink-muted uppercase">Projects</div>
                  <div className="text-lg font-bold text-ink">{selectedMetrics.empProjects.length}</div>
                </div>
                <div className="p-2.5 rounded-2xl bg-canvas-light border border-border min-w-[75px]">
                  <div className="text-[10px] text-ink-muted uppercase">Active</div>
                  <div className="text-lg font-bold text-status-amber">{selectedMetrics.active}</div>
                </div>
                <div className="p-2.5 rounded-2xl bg-canvas-light border border-border min-w-[75px]">
                  <div className="text-[10px] text-ink-muted uppercase">Done</div>
                  <div className="text-lg font-bold text-status-green">{selectedMetrics.completed}</div>
                </div>
                <div className="p-2.5 rounded-2xl bg-canvas-light border border-border min-w-[75px]">
                  <div className="text-[10px] text-ink-muted uppercase">Overdue</div>
                  <div className="text-lg font-bold text-status-red">{selectedMetrics.overdue}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Assigned Tasks + Projects */}
              <div className="lg:col-span-7 space-y-6">
                <div className="card space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-ink">
                      Assigned Tasks ({selectedMetrics.empTasks.length})
                    </h3>
                    <div className="flex flex-wrap gap-1">
                      {['All', 'Pending', 'In Progress', 'Completed', 'Overdue', 'Blocked'].map((st) => (
                        <button
                          key={st}
                          onClick={() => setTaskStatusFilter(st)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                            taskStatusFilter === st ? 'bg-ink text-white border-ink' : 'bg-white text-ink-muted border-border'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {selectedMetrics.empTasks
                      .filter((t) => taskStatusFilter === 'All' || t.status === taskStatusFilter)
                      .map((t) => (
                        <div key={t.id} className="p-3 rounded-2xl bg-canvas-light border border-border flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-ink-muted">{t.id}</span>
                              <span className="text-xs font-bold text-ink">{t.title}</span>
                              {t.priority && <span className="pill-gray text-[10px]">{t.priority}</span>}
                            </div>
                            <div className="text-[11px] text-ink-muted mt-0.5">
                              {t.projectName} · Due {new Date(t.dueDate).toLocaleDateString()}
                            </div>
                            {t.description && <p className="text-[11px] text-ink-secondary mt-1">{t.description}</p>}
                          </div>

                          <select
                            value={t.status}
                            onChange={(e) => updateTaskStatus(t.projectId, t.id, e.target.value)}
                            className="rounded-xl border-border text-xs py-1 px-2.5 bg-white"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Overdue">Overdue</option>
                            <option value="Blocked">Blocked</option>
                          </select>
                        </div>
                      ))}
                    {selectedMetrics.empTasks.length === 0 && (
                      <div className="text-xs text-ink-muted py-4 text-center">No tasks assigned yet.</div>
                    )}
                  </div>
                </div>

                {/* Assigned Projects */}
                <div className="card space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-ink">Current & Past Projects ({selectedMetrics.empProjects.length})</h3>
                    <button onClick={() => setActivePage('projects')} className="text-xs text-accent font-medium hover:underline">
                      Open Projects →
                    </button>
                  </div>
                  <div className="space-y-2">
                    {selectedMetrics.empProjects.map((p) => (
                      <div key={p.id} className="p-3 rounded-2xl bg-canvas-light border border-border flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-ink">{p.id} — {p.name}</div>
                          <div className="text-[11px] text-ink-muted">{p.location} · Progress: {p.progress}%</div>
                        </div>
                        <span className={p.status === 'Completed' ? 'pill-green' : 'pill-amber'}>{p.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Check-In/Out, Field Visits & Actual Activity History */}
              <div className="lg:col-span-5 space-y-6">
                {/* Check-In / Check-Out */}
                <div className="card space-y-3">
                  <h3 className="text-sm font-bold text-ink">Check-In / Check-Out Records (Today)</h3>
                  <div className="p-3.5 rounded-2xl bg-canvas-light border border-border space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-ink-muted flex items-center gap-1.5"><Fingerprint className="w-3.5 h-3.5" /> Office Biometric In / Out</span>
                      <span className="font-semibold">
                        {selectedMetrics.att?.biometricIn || '—'} / {selectedMetrics.att?.biometricOut || '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Mobile GPS Check-In</span>
                      <span className="font-semibold text-status-green">
                        {selectedMetrics.att?.mobileCheckIn?.time || 'Not punched'}
                      </span>
                    </div>
                    {selectedMetrics.att?.mobileCheckIn && (
                      <div className="flex justify-between">
                        <span className="text-ink-muted">Site / Coordinates</span>
                        <span className="font-medium">
                          {selectedMetrics.att.mobileCheckIn.site} ({selectedMetrics.att.mobileCheckIn.lat.toFixed(2)}°N)
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Field Visits & Actual Work History */}
                <div className="card space-y-3">
                  <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-accent" /> Project Visits & Activity History
                  </h3>
                  <div className="space-y-2.5 max-h-80 overflow-y-auto">
                    {selectedMetrics.visits.map((v) => (
                      <div key={v.id} className="p-3 rounded-2xl bg-status-blue-bg/40 border border-blue-200/70 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-ink">{v.site} ({v.projectId})</span>
                          <span className="pill-green">{v.outcome}</span>
                        </div>
                        <p className="text-ink-secondary">{v.summary}</p>
                        <div className="text-[10px] text-ink-muted">{new Date(v.date).toLocaleString()}</div>
                      </div>
                    ))}
                    {selectedMetrics.acts.map((a) => (
                      <div key={a.id} className="p-3 rounded-2xl bg-canvas-light border border-border text-xs">
                        <div className="font-medium text-ink">{a.text}</div>
                        <div className="text-[10px] text-ink-muted mt-0.5">{a.projectId} · {new Date(a.time).toLocaleString()}</div>
                      </div>
                    ))}
                    {selectedMetrics.visits.length === 0 && selectedMetrics.acts.length === 0 && (
                      <div className="text-xs text-ink-muted py-4 text-center">No field visits or activities recorded yet.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {/* ═════ MODAL: ASSIGN NEW TASK ═════ */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-lg p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Assign New Task</h3>
              <button onClick={() => setShowAssignModal(false)} className="p-1.5 rounded-xl hover:bg-canvas-light"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleAssignSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Task Title</label>
                <input type="text" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="e.g., Inspect VRF Piping Pressure at Uttara" className="input-field text-xs" required />
              </div>
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Description</label>
                <textarea rows={2} value={taskDesc} onChange={(e) => setTaskDesc(e.target.value)} placeholder="Instructions, checklist notes..." className="input-field text-xs" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Assign to Employee</label>
                  <SearchableSelect
                    value={taskAssignee}
                    onChange={setTaskAssignee}
                    placeholder="Search employee..."
                    options={employees.map((e) => ({
                      value: e.id,
                      label: `${e.name} (${e.id})`,
                      sublabel: `${e.department} · ${e.designation}`,
                    }))}
                  />
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Project Association (Optional)</label>
                  <SearchableSelect
                    value={taskProjectId}
                    onChange={setTaskProjectId}
                    placeholder="Standalone Team Task"
                    options={[
                      { value: '', label: 'Standalone Team Task (No Project)', sublabel: 'General operations' },
                      ...projects.map((p) => ({
                        value: p.id,
                        label: `${p.id} — ${p.name}`,
                        sublabel: p.location,
                      })),
                    ]}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Priority</label>
                  <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} className="input-field text-xs">
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Deadline</label>
                  <input type="date" value={taskDeadline} onChange={(e) => setTaskDeadline(e.target.value)} className="input-field text-xs" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAssignModal(false)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Assign Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════ MODAL: LOG FIELD VISIT ═════ */}
      {showVisitModal && selectedEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Log Field Visit — {selectedEmp.name}</h3>
              <button onClick={() => setShowVisitModal(false)} className="p-1.5 rounded-xl hover:bg-canvas-light"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleVisitSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Project</label>
                <select value={visitProjectId} onChange={(e) => setVisitProjectId(e.target.value)} className="input-field text-xs">
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Site Location</label>
                <input type="text" value={visitSite} onChange={(e) => setVisitSite(e.target.value)} placeholder="e.g., Bogura Chiller Plant" className="input-field text-xs" />
              </div>
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Work Done / Summary</label>
                <textarea rows={3} value={visitSummary} onChange={(e) => setVisitSummary(e.target.value)} placeholder="Describe what was inspected, installed, or tested..." className="input-field text-xs" required />
              </div>
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Outcome</label>
                <input type="text" value={visitOutcome} onChange={(e) => setVisitOutcome(e.target.value)} className="input-field text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowVisitModal(false)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Save Visit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
