import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Wallet,
  Calendar,
  Banknote,
  ShieldCheck,
  ArrowRight,
  Sliders,
  Package,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import { ROLES } from '../data/seedData';

export default function Approvals() {
  const {
    projects,
    leaveRequests,
    materialRequests,
    bankTransferRequests,
    products,
    employees,
    payrollSummary,
    payrollRuns,
    approvalWorkflows,
    approveFundRequest,
    rejectFundRequest,
    approveMaterialRequest,
    rejectMaterialRequest,
    approveBankTransferRequest,
    rejectBankTransferRequest,
    approveLeaveRequest,
    approvePayroll,
    payBankPayroll,
    payCashPayroll,
    rejectPayrollApproval,
    setActivePage,
  } = useStore();

  const [filterType, setFilterType] = useState('All');
  const [payrollDetailModal, setPayrollDetailModal] = useState(null); // { monthKey, payType }

  const pendingFundRequests = projects.flatMap((p) =>
    p.fundRequests
      .filter((f) => ['Pending', 'Pending Approval'].includes(f.status))
      .map((f) => ({ ...f, projectId: p.id, projectName: p.name }))
  );

  const pendingMaterialRequests = materialRequests.filter((m) => m.status === 'Pending Approval');
  const pendingBankTransfers = (bankTransferRequests || []).filter((r) => r.status === 'Pending Approval');
  const pendingLeaveRequests = leaveRequests.filter((l) => l.status === 'Pending');
  const pendingPayrollBatches = (payrollRuns || []).flatMap((run) => {
    const out = [];
    if (run.bankStatus === 'Pending MD Approval') {
      const items = run.items.filter((i) => !i.removed && i.paymentMethod === 'Bank');
      out.push({
        key: `${run.monthKey}-Bank`,
        monthKey: run.monthKey,
        monthLabel: run.monthLabel,
        payType: 'Bank',
        bankId: run.bankId,
        items,
        gross: items.reduce((s, i) => s + i.gross, 0),
        tax: items.reduce((s, i) => s + i.tax, 0),
        net: items.reduce((s, i) => s + i.net, 0),
      });
    }
    if (run.cashStatus === 'Pending MD Approval') {
      const items = run.items.filter((i) => !i.removed && i.paymentMethod === 'Cash');
      out.push({
        key: `${run.monthKey}-Cash`,
        monthKey: run.monthKey,
        monthLabel: run.monthLabel,
        payType: 'Cash',
        bankId: null,
        items,
        gross: items.reduce((s, i) => s + i.gross, 0),
        tax: items.reduce((s, i) => s + i.tax, 0),
        net: items.reduce((s, i) => s + i.net, 0),
      });
    }
    return out;
  });
  const payrollPending = pendingPayrollBatches.length > 0 || payrollSummary.status !== 'Paid';

  const totalPending =
    pendingFundRequests.length +
    pendingMaterialRequests.length +
    pendingBankTransfers.length +
    pendingLeaveRequests.length +
    (pendingPayrollBatches.length > 0 ? pendingPayrollBatches.length : payrollPending ? 1 : 0);

  const getWorkflow = (moduleKey) => approvalWorkflows.find((w) => w.module === moduleKey);

  const renderChain = (wf) => {
    if (!wf) return null;
    return (
      <div className="flex flex-wrap items-center gap-1.5 mt-2">
        {wf.steps.map((st, i) => {
          const r = ROLES.find((ro) => ro.id === st.role);
          return (
            <React.Fragment key={st.order}>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-canvas-light border border-border text-ink-secondary">
                {st.order}. {st.label} ({r?.id || st.role})
              </span>
              {i < wf.steps.length - 1 && <ArrowRight className="w-3 h-3 text-ink-muted" />}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header + Stats */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">Unified Approval Center</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            All pending financial, project fund, leave, and payroll approvals governed by your Approval Design rules.
          </p>
        </div>
        <button
          onClick={() => setActivePage('admin')}
          className="btn-secondary text-xs inline-flex items-center gap-1.5"
        >
          <Sliders className="w-3.5 h-3.5" /> Configure in Admin Panel
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card-compact p-4">
          <div className="section-label">Total Pending</div>
          <div className="metric-value mt-1 text-status-amber">{totalPending}</div>
          <div className="metric-label">Awaiting action</div>
        </div>
        <div className="card-compact p-4">
          <div className="section-label">Project Fund Requests</div>
          <div className="metric-value mt-1">{pendingFundRequests.length}</div>
          <div className="metric-label">
            ৳{pendingFundRequests.reduce((s, f) => s + f.amount, 0).toLocaleString('en-IN')} total
          </div>
        </div>
        <div className="card-compact p-4">
          <div className="section-label">Leave Approvals</div>
          <div className="metric-value mt-1">{pendingLeaveRequests.length}</div>
          <div className="metric-label">Staff time-off queue</div>
        </div>
        <div className="card-compact p-4">
          <div className="section-label">Payroll Batch</div>
          <div className="metric-value mt-1">{payrollPending ? '1' : '0'}</div>
          <div className="metric-label">{payrollSummary.status}</div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Project Funds', 'Bank Transfers', 'Material Requests', 'Leave Requests', 'Payroll'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                filterType === t ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="text-xs text-ink-muted">
          Approved Fund Requests route to Accounting for bank payment · Approved Materials route to Warehouse
        </span>
      </div>

      {totalPending === 0 && (
        <div className="card text-center py-12 space-y-2">
          <CheckCircle2 className="w-10 h-10 text-status-green mx-auto" />
          <div className="text-base font-bold text-ink">All caught up!</div>
          <p className="text-xs text-ink-muted">There are no pending approvals in the queue right now.</p>
        </div>
      )}

      {/* ── PROJECT FUND REQUESTS ── */}
      {(filterType === 'All' || filterType === 'Project Funds') && pendingFundRequests.length > 0 && (
        <div className="space-y-3">
          <div className="section-label flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5" /> Project Fund Requests ({pendingFundRequests.length})
          </div>
          {pendingFundRequests.map((fr) => {
            const wf = getWorkflow('project_funds');
            const needsDual = wf && fr.amount >= wf.dualApprovalAbove;
            return (
              <div key={fr.id} className="card flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="pill-blue">{fr.id}</span>
                    <span className="text-sm font-bold text-ink">{fr.projectId} — {fr.projectName}</span>
                    {needsDual && <span className="pill-red">Dual Approval Required (&gt;৳{wf.dualApprovalAbove.toLocaleString('en-IN')})</span>}
                  </div>
                  <p className="text-xs text-ink-secondary">{fr.reason}</p>
                  {renderChain(wf)}
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs text-ink-muted">Requested Amount</div>
                    <div className="text-lg font-bold text-ink">৳{fr.amount.toLocaleString('en-IN')}</div>
                  </div>
                  <button
                    onClick={() => approveFundRequest(fr.projectId, fr.id)}
                    className="btn-primary text-xs inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Approve → Accounting
                  </button>
                  <button
                    onClick={() => rejectFundRequest(fr.projectId, fr.id)}
                    className="btn-secondary text-xs text-status-red inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── MATERIAL REQUESTS ── */}
      {(filterType === 'All' || filterType === 'Material Requests') && pendingMaterialRequests.length > 0 && (
        <div className="space-y-3">
          <div className="section-label flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5" /> Project Material Requests ({pendingMaterialRequests.length})
          </div>
          {pendingMaterialRequests.map((mr) => {
            const prod = products.find((p) => p.id === mr.itemId);
            const proj = projects.find((p) => p.id === mr.projectId);
            const reqEmp = employees.find((e) => e.id === mr.requestedBy);
            return (
              <div key={mr.id} className="card flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="pill-blue">{mr.id}</span>
                    <span className="text-sm font-bold text-ink">
                      {mr.qty}× {prod?.name || mr.itemId}
                    </span>
                    <span className="text-xs text-ink-muted">for {proj?.id} — {proj?.name}</span>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Requested by <strong>{reqEmp?.name || mr.requestedBy}</strong> · Purpose: {mr.purpose}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => approveMaterialRequest(mr.id)}
                    className="btn-primary text-xs inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve → Warehouse
                  </button>
                  <button
                    onClick={() => rejectMaterialRequest(mr.id)}
                    className="btn-secondary text-xs text-status-red inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── LEAVE REQUESTS ── */}
      {(filterType === 'All' || filterType === 'Leave Requests') && pendingLeaveRequests.length > 0 && (
        <div className="space-y-3">
          <div className="section-label flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" /> Employee Leave Requests ({pendingLeaveRequests.length})
          </div>
          {pendingLeaveRequests.map((lr) => {
            const emp = employees.find((e) => e.id === lr.empId);
            const wf = getWorkflow('leave_requests');
            return (
              <div key={lr.id} className="card flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="pill-amber">{lr.id}</span>
                    <span className="text-sm font-bold text-ink">{emp?.name || lr.empId}</span>
                    <span className="text-xs text-ink-muted">({emp?.department} · {emp?.designation})</span>
                  </div>
                  <p className="text-xs text-ink-secondary capitalize">
                    <strong>{lr.leaveType} Leave</strong> · {lr.days} day(s){lr.startDate ? ` (${lr.startDate} → ${lr.endDate})` : ''} — {lr.reason}
                  </p>
                  {renderChain(wf)}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => approveLeaveRequest(lr.id, 'Approved')}
                    className="btn-primary text-xs inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    onClick={() => approveLeaveRequest(lr.id, 'Rejected')}
                    className="btn-secondary text-xs text-status-red inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── INTER-BANK TRANSFERS ── */}
      {(filterType === 'All' || filterType === 'Bank Transfers') && pendingBankTransfers.length > 0 && (
        <div className="space-y-3">
          <div className="section-label flex items-center gap-1.5">
            <Banknote className="w-3.5 h-3.5" /> Inter-Bank Fund Transfer Approvals ({pendingBankTransfers.length})
          </div>
          {pendingBankTransfers.map((trf) => {
            const requester = employees.find((e) => e.id === trf.requestedBy);
            return (
              <div key={trf.id} className="card flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-[260px]">
                  <div className="flex items-center gap-2">
                    <span className="pill-blue">{trf.id}</span>
                    <span className="text-sm font-bold text-ink">{trf.fromBankId} → {trf.toBankId}</span>
                    <span className="pill-amber">{trf.status}</span>
                  </div>
                  <div className="text-xs text-ink-secondary">{trf.description}</div>
                  <div className="text-[11px] text-ink-muted">
                    Requested by {requester?.name || trf.requestedBy} · {new Date(trf.date).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right mr-2">
                    <div className="text-[10px] text-ink-muted">Transfer Amount</div>
                    <div className="text-base font-bold text-ink">৳{trf.amount.toLocaleString('en-IN')}</div>
                  </div>
                  <button
                    onClick={() => approveBankTransferRequest(trf.id)}
                    className="btn-primary text-xs inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Transfer
                  </button>
                  <button
                    onClick={() => rejectBankTransferRequest(trf.id)}
                    className="btn-secondary text-xs text-status-red inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── PAYROLL ── */}
      {(filterType === 'All' || filterType === 'Payroll') && payrollPending && (
        <div className="space-y-3">
          <div className="section-label flex items-center gap-1.5">
            <Banknote className="w-3.5 h-3.5" /> Payroll Batch Approval ({pendingPayrollBatches.length > 0 ? pendingPayrollBatches.length : 1})
          </div>

          {pendingPayrollBatches.length > 0 ? (
            pendingPayrollBatches.map((batch) => (
              <div
                key={batch.key}
                onClick={() => setPayrollDetailModal({ monthKey: batch.monthKey, payType: batch.payType })}
                className="card flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:border-accent/60 transition-all"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={batch.payType === 'Bank' ? 'pill-blue' : 'pill-amber'}>
                      {batch.payType} Payroll
                    </span>
                    <span className="text-sm font-bold text-ink">
                      {batch.monthLabel} — {batch.items.length} Employees
                    </span>
                    <span className="text-[11px] font-semibold text-accent hover:underline">
                      Click to inspect all {batch.items.length} staff →
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Source: <strong>{batch.payType === 'Bank' ? batch.bankId : 'Accounting Cash in Hand'}</strong> · Gross: ৳{batch.gross.toLocaleString('en-IN')} · Tax: -৳{batch.tax.toLocaleString('en-IN')}
                  </p>
                  {renderChain(getWorkflow('payroll_run'))}
                </div>
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <div className="text-right mr-2">
                    <div className="text-xs text-ink-muted">Net Disbursement</div>
                    <div className="text-lg font-bold text-ink">৳{batch.net.toLocaleString('en-IN')}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPayrollDetailModal({ monthKey: batch.monthKey, payType: batch.payType })}
                    className="btn-secondary text-xs"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      batch.payType === 'Bank'
                        ? payBankPayroll(batch.monthKey, batch.bankId)
                        : payCashPayroll(batch.monthKey)
                    }
                    className="btn-primary text-xs inline-flex items-center gap-1"
                  >
                    <ShieldCheck className="w-4 h-4" /> Approve &amp; Pay
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectPayrollApproval(batch.monthKey, batch.payType)}
                    className="btn-secondary text-xs text-status-red inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="card flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="pill-blue">PAYROLL</span>
                  <span className="text-sm font-bold text-ink">{payrollSummary.month} — {employees.length} Employees</span>
                </div>
                <p className="text-xs text-ink-secondary">
                  Monthly: ৳{payrollSummary.totalMonthly.toLocaleString('en-IN')} · Daily: ৳{payrollSummary.totalDaily.toLocaleString('en-IN')} · Hourly: ৳{payrollSummary.totalHourly.toLocaleString('en-IN')}
                </p>
                {renderChain(getWorkflow('payroll_run'))}
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-ink-muted">Net Disbursement</div>
                  <div className="text-lg font-bold text-ink">৳{payrollSummary.totalNet.toLocaleString('en-IN')}</div>
                </div>
                <button onClick={approvePayroll} className="btn-primary text-xs inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> Approve &amp; Release Payroll
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═════ MODAL: MD PAYROLL BATCH FULL DETAILS ═════ */}
      {payrollDetailModal && (() => {
        const batch = pendingPayrollBatches.find(
          (b) => b.monthKey === payrollDetailModal.monthKey && b.payType === payrollDetailModal.payType
        );
        if (!batch) return null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
            <div className="bg-white rounded-3xl border border-border w-full max-w-4xl p-6 space-y-4 shadow-xl max-h-[90vh] flex flex-col">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-border shrink-0">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={batch.payType === 'Bank' ? 'pill-blue' : 'pill-amber'}>{batch.payType} Payroll</span>
                    <h3 className="text-base font-bold text-ink">{batch.monthLabel} — Full Batch Breakdown</h3>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Source: <strong>{batch.payType === 'Bank' ? batch.bankId : 'Accounting Cash in Hand'}</strong> · {batch.items.length} Employees
                  </p>
                </div>
                <button onClick={() => setPayrollDetailModal(null)} className="p-1.5 rounded-xl hover:bg-canvas-light">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs shrink-0">
                <div className="p-3 rounded-2xl bg-canvas-light border border-border">
                  <div className="text-[10px] text-ink-muted">Total Gross</div>
                  <div className="text-base font-bold text-ink">৳{batch.gross.toLocaleString('en-IN')}</div>
                </div>
                <div className="p-3 rounded-2xl bg-canvas-light border border-border">
                  <div className="text-[10px] text-ink-muted">Total Tax</div>
                  <div className="text-base font-bold text-status-red">-৳{batch.tax.toLocaleString('en-IN')}</div>
                </div>
                <div className="p-3 rounded-2xl bg-canvas-light border border-border">
                  <div className="text-[10px] text-ink-muted">Net Payout</div>
                  <div className="text-base font-bold text-status-green">৳{batch.net.toLocaleString('en-IN')}</div>
                </div>
              </div>

              <div className="overflow-y-auto flex-1 border border-border rounded-2xl">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 z-10">
                    <tr>
                      <th className="table-header">Employee</th>
                      <th className="table-header">Department</th>
                      <th className="table-header">Account / Method</th>
                      <th className="table-header text-right">Gross (৳)</th>
                      <th className="table-header text-right">Tax</th>
                      <th className="table-header text-right">Net (৳)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batch.items.map((item) => (
                      <tr key={item.empId}>
                        <td className="table-cell">
                          <div className="font-semibold text-ink">{item.name}</div>
                          <div className="text-[10px] text-ink-muted">{item.empId} · {item.designation}</div>
                        </td>
                        <td className="table-cell text-ink-secondary">{item.department}</td>
                        <td className="table-cell text-ink-muted">{item.paymentMethod === 'Bank' ? item.bankAccount : 'Cash in Hand'}</td>
                        <td className="table-cell text-right">৳{item.gross.toLocaleString('en-IN')}</td>
                        <td className="table-cell text-right text-status-red">-{item.taxRate}% (৳{item.tax.toLocaleString('en-IN')})</td>
                        <td className="table-cell text-right font-bold text-ink">৳{item.net.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border shrink-0">
                <button type="button" onClick={() => setPayrollDetailModal(null)} className="btn-secondary text-xs">
                  Close
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      rejectPayrollApproval(batch.monthKey, batch.payType);
                      setPayrollDetailModal(null);
                    }}
                    className="btn-secondary text-xs text-status-red inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject Batch
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (batch.payType === 'Bank') payBankPayroll(batch.monthKey, batch.bankId);
                      else payCashPayroll(batch.monthKey);
                      setPayrollDetailModal(null);
                    }}
                    className="btn-primary text-xs inline-flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" /> Approve &amp; Disburse (৳{batch.net.toLocaleString('en-IN')})
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
