import React from 'react';
import {
  TrendingUp,
  Wallet,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Building2,
  FolderKanban,
  Landmark,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { useStore } from '../store';

export default function Dashboard() {
  const {
    currentUser,
    projects,
    crmClients,
    bankAccounts,
    cashInHand,
    products,
    stockMovements,
    journalEntries,
    setActivePage,
    approveFundRequest,
    getTotalBankBalance,
    getTotalPayable,
    getTotalProjectRevenue,
    getActiveProjectCount,
    getLowStockItems,
    getProjectFinancials,
  } = useStore();

  const totalBank = getTotalBankBalance();
  const totalPayable = getTotalPayable();
  const totalRevenue = getTotalProjectRevenue();
  const activeProjects = getActiveProjectCount();
  const lowStockItems = getLowStockItems();

  const pendingFundRequests = projects.flatMap((p) =>
    p.fundRequests
      .filter((f) => f.status === 'Pending')
      .map((f) => ({ ...f, projectId: p.id, projectName: p.name }))
  );

  const chartData = projects.slice(0, 6).map((p) => {
    const fin = getProjectFinancials(p.id);
    return {
      name: p.id,
      fullName: p.name,
      contract: Math.round(p.contractValue / 100000),
      cost: Math.round((fin?.totalCost || 0) / 100000),
      progress: p.progress,
    };
  });

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            Good Morning, {currentUser?.name || 'Director'}
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Live financial, stock & engineering project snapshot across Shaheen Enterprises.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setActivePage('projects')} className="btn-secondary text-xs">
            View Projects
          </button>
          <button onClick={() => setActivePage('employee-app')} className="btn-primary text-xs">
            Open Employee App
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-compact p-4">
          <div className="flex items-center justify-between">
            <span className="section-label">Bank + Cash Balance</span>
            <Landmark className="w-4 h-4 text-accent" />
          </div>
          <div className="metric-value mt-2">৳{(totalBank + cashInHand).toLocaleString('en-IN')}</div>
          <div className="metric-label">Across {bankAccounts.length} banks + cash float</div>
        </div>

        <div className="card-compact p-4">
          <div className="flex items-center justify-between">
            <span className="section-label">Accounts Payable</span>
            <Wallet className="w-4 h-4 text-status-amber" />
          </div>
          <div className="metric-value mt-2">৳{totalPayable.toLocaleString('en-IN')}</div>
          <div className="metric-label">Outstanding supplier credit</div>
        </div>

        <div className="card-compact p-4">
          <div className="flex items-center justify-between">
            <span className="section-label">Active Projects</span>
            <FolderKanban className="w-4 h-4 text-accent" />
          </div>
          <div className="metric-value mt-2">{activeProjects}</div>
          <div className="metric-label">{pendingFundRequests.length} pending fund request(s)</div>
        </div>
      </div>

      {/* Main Two-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Projects */}
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-ink">Active Projects & Live Margin</h3>
                <p className="text-xs text-ink-muted">Contract value vs. material, labor & direct expenses</p>
              </div>
              <button onClick={() => setActivePage('projects')} className="text-xs font-medium text-accent inline-flex items-center gap-1 hover:underline">
                All Projects <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">Project</th>
                    <th className="table-header">Client</th>
                    <th className="table-header">Progress</th>
                    <th className="table-header">Status</th>
                    <th className="table-header text-right">Contract (৳)</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.slice(0, 5).map((p) => {
                    const client = crmClients.find((c) => c.id === p.client);
                    const fin = getProjectFinancials(p.id);
                    return (
                      <tr key={p.id} className="hover:bg-canvas-light/60">
                        <td className="table-cell">
                          <div className="font-semibold text-ink">{p.name}</div>
                          <div className="text-[11px] text-ink-muted">
                            {p.id} · {p.location} · Margin {fin?.marginPct.toFixed(1)}%
                          </div>
                        </td>
                        <td className="table-cell text-xs text-ink-secondary">{client?.name || p.client}</td>
                        <td className="table-cell min-w-[130px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  p.progress >= 70 ? 'bg-status-green' : p.progress >= 30 ? 'bg-status-amber' : 'bg-status-red'
                                }`}
                                style={{ width: `${p.progress}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-ink w-9 text-right">{p.progress}%</span>
                          </div>
                        </td>
                        <td className="table-cell">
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
                        </td>
                        <td className="table-cell text-right font-semibold">
                          ৳{p.contractValue.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Contract vs Cost Chart */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-ink">Project Contract Value vs. Incurred Cost (৳ Lakhs)</h3>
                <p className="text-xs text-ink-muted">1 Lakh = ৳100,000 · Updates live on stock allocation & fund approvals</p>
              </div>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={6}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#71717A' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#71717A' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value, name) => [`৳${value}L`, name === 'contract' ? 'Contract Value' : 'Total Cost']}
                    contentStyle={{ borderRadius: '10px', borderColor: '#E6E4DD', fontSize: '12px' }}
                  />
                  <Bar dataKey="contract" name="contract" radius={[4, 4, 0, 0]} fill="#2563EB" />
                  <Bar dataKey="cost" name="cost" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.cost > entry.contract ? '#DC2626' : '#16A34A'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Stock Movements */}
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">Recent Stock Movements</h3>
              <button onClick={() => setActivePage('inventory')} className="text-xs font-medium text-accent hover:underline">
                Inventory Log →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">ID</th>
                    <th className="table-header">Type</th>
                    <th className="table-header">Item</th>
                    <th className="table-header text-right">Qty</th>
                    <th className="table-header">Ref</th>
                  </tr>
                </thead>
                <tbody>
                  {[...stockMovements].reverse().slice(0, 5).map((m) => {
                    const item = products.find((p) => p.id === m.itemId);
                    return (
                      <tr key={m.id} className="hover:bg-canvas-light/60">
                        <td className="table-cell text-xs font-medium text-ink-muted">{m.id}</td>
                        <td className="table-cell">
                          <span className={m.type === 'Stock In' ? 'pill-green' : m.type === 'Allocation' ? 'pill-amber' : 'pill-blue'}>
                            {m.type}
                          </span>
                        </td>
                        <td className="table-cell">
                          <div className="text-xs font-semibold text-ink">{item?.name || m.itemId}</div>
                          <div className="text-[11px] text-ink-muted">{m.note}</div>
                        </td>
                        <td className="table-cell text-right font-semibold">{m.qty}</td>
                        <td className="table-cell text-xs font-medium text-ink-secondary">{m.ref}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-6">
          {/* Cash & Bank Summary */}
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">Cash & Bank Summary</h3>
              <button onClick={() => setActivePage('accounting')} className="text-xs font-medium text-accent hover:underline">
                Ledger
              </button>
            </div>
            <div className="space-y-2">
              {bankAccounts.map((b) => (
                <div key={b.id} className="p-3 rounded-lg bg-canvas-light border border-border flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-ink truncate">{b.name}</div>
                    <div className="text-[11px] text-ink-muted">{b.accountNo} · {b.branch}</div>
                  </div>
                  <div className="text-xs font-bold text-ink shrink-0">৳{b.balance.toLocaleString('en-IN')}</div>
                </div>
              ))}
              <div className="p-3 rounded-lg bg-status-blue-bg/60 border border-blue-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-ink">Cash in Hand (Petty Float)</div>
                  <div className="text-[11px] text-ink-muted">Cashier Desk</div>
                </div>
                <div className="text-xs font-bold text-status-blue">৳{cashInHand.toLocaleString('en-IN')}</div>
              </div>
            </div>
            <div className="pt-2 border-t border-border flex items-center justify-between text-xs font-bold">
              <span className="text-ink-secondary">Total Liquid Funds</span>
              <span className="text-ink">৳{(totalBank + cashInHand).toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Pending Approvals */}
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">Pending Fund Approvals</h3>
              <span className="pill-amber">{pendingFundRequests.length} Pending</span>
            </div>
            {pendingFundRequests.length === 0 ? (
              <div className="p-4 text-center text-xs text-ink-muted bg-canvas-light rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-status-green mx-auto mb-1" />
                All site fund requests approved.
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingFundRequests.map((fr) => (
                  <div key={fr.id} className="p-3 rounded-lg bg-canvas-light border border-border space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-ink">{fr.projectId} · {fr.id}</div>
                        <div className="text-[11px] text-ink-secondary">{fr.projectName}</div>
                      </div>
                      <span className="text-xs font-bold text-status-amber shrink-0">
                        ৳{fr.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-muted">{fr.reason}</p>
                    <button
                      onClick={() => approveFundRequest(fr.projectId, fr.id)}
                      className="btn-primary w-full py-1.5 text-xs"
                    >
                      Approve & Disburse (DBBL)
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Low Stock Alerts */}
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">Low Stock Alerts</h3>
              <span className="pill-red">{lowStockItems.length} Items</span>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {lowStockItems.length === 0 ? (
                <div className="text-xs text-ink-muted py-3 text-center">All items above minimum stock.</div>
              ) : (
                lowStockItems.map((item) => (
                  <div key={item.id} className="p-2.5 rounded-lg bg-status-red-bg/50 border border-red-200/70 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink truncate">{item.name}</div>
                      <div className="text-[11px] text-ink-muted">{item.id} · {item.warehouse}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-status-red">
                        {item.stock} / {item.minStock} min
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
