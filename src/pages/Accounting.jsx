import React, { useState } from 'react';
import {
  Landmark,
  Wallet,
  ArrowUpDown,
  FileText,
  Calculator,
  Plus,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { useStore } from '../store';

const COLORS = ['#2563EB', '#16A34A', '#D97706', '#0891B2'];

export default function Accounting() {
  const {
    bankAccounts,
    bankTransactions,
    bankTransferRequests,
    cashVouchers,
    cashInHand,
    journalEntries,
    purchaseOrders,
    managementFunds,
    payrollSummary,
    projects,
    addCashVoucher,
    submitBankTransferRequest,
    transferCashBank,
    addBankAccount,
    addManagementFund,
    processFundPayment,
    getTotalBankBalance,
    getTotalPayable,
    getTotalProjectRevenue,
  } = useStore();

  const [activeTab, setActiveTab] = useState('overview');

  // Cash voucher form
  const [vchType, setVchType] = useState('Cash Out');
  const [vchAmount, setVchAmount] = useState('');
  const [vchCategory, setVchCategory] = useState('Site Materials');
  const [vchNote, setVchNote] = useState('');
  const [vchError, setVchError] = useState('');

  // Bank transfer form
  const [fromBank, setFromBank] = useState(bankAccounts[0]?.id || 'BNK-001');
  const [toBank, setToBank] = useState(bankAccounts[1]?.id || 'BNK-002');
  const [transferAmt, setTransferAmt] = useState('');
  const [transferDesc, setTransferDesc] = useState('');

  // Cash in Hand <-> Bank Transfer
  const [cbDirection, setCbDirection] = useState('cash_to_bank');
  const [cbBankId, setCbBankId] = useState(bankAccounts[0]?.id || 'BNK-001');
  const [cbAmount, setCbAmount] = useState('');
  const [cbDesc, setCbDesc] = useState('');

  // Add new bank form
  const [showAddBank, setShowAddBank] = useState(false);
  const [newBankName, setNewBankName] = useState('');
  const [newBankAccNo, setNewBankAccNo] = useState('');
  const [newBankBranch, setNewBankBranch] = useState('');
  const [newBankType, setNewBankType] = useState('Current');
  const [newBankInitial, setNewBankInitial] = useState('');

  // Management fund injection form
  const [mfType, setMfType] = useState('Capital In');
  const [mfAmount, setMfAmount] = useState('');
  const [mfBankId, setMfBankId] = useState(bankAccounts[0]?.id || 'BNK-001');
  const [mfDesc, setMfDesc] = useState('');

  // Journal filter
  const [jeFilter, setJeFilter] = useState('');
  const [disbBankId, setDisbBankId] = useState(bankAccounts[0]?.id || 'BNK-001');

  const totalBank = getTotalBankBalance();
  const totalPayable = getTotalPayable();
  const totalRevenue = getTotalProjectRevenue();

  const bankChartData = [
    ...bankAccounts.map((b) => ({ name: b.name.split('—')[0].trim(), value: b.balance })),
    { name: 'Cash in Hand', value: cashInHand },
  ];

  const accountingFundQueue = projects.flatMap((p) =>
    p.fundRequests
      .filter((f) => ['Sent to Accounting', 'Processing Payment'].includes(f.status))
      .map((f) => ({ ...f, projectId: p.id, projectName: p.name }))
  );

  const totalVatRecoverable = purchaseOrders.reduce((sum, po) => sum + po.vatAmount, 0);

  const handleVoucherSubmit = (e) => {
    e.preventDefault();
    if (!vchNote.trim()) {
      setVchError('Explanation note is mandatory for all Cash In / Cash Out vouchers.');
      return;
    }
    const amt = Number(vchAmount);
    if (!amt || amt <= 0) {
      setVchError('Enter a valid amount greater than 0.');
      return;
    }
    setVchError('');
    addCashVoucher({
      type: vchType,
      amount: amt,
      category: vchCategory,
      note: vchNote.trim(),
    });
    setVchAmount('');
    setVchNote('');
  };

  const handleTransfer = (e) => {
    e.preventDefault();
    const amt = Number(transferAmt);
    if (!amt || amt <= 0 || fromBank === toBank) return;
    submitBankTransferRequest(fromBank, toBank, amt, transferDesc.trim());
    setTransferAmt('');
    setTransferDesc('');
  };

  const handleAddMgmtFund = (e) => {
    e.preventDefault();
    const amt = Number(mfAmount);
    if (!amt || amt <= 0 || !mfDesc.trim()) return;
    addManagementFund({ type: mfType, amount: amt, bankId: mfBankId, description: mfDesc.trim() });
    setMfAmount('');
    setMfDesc('');
  };

  const filteredJournal = [...journalEntries]
    .reverse()
    .filter(
      (j) =>
        !jeFilter ||
        j.ref.toLowerCase().includes(jeFilter.toLowerCase()) ||
        j.description.toLowerCase().includes(jeFilter.toLowerCase()) ||
        j.debit.account.toLowerCase().includes(jeFilter.toLowerCase()) ||
        j.credit.account.toLowerCase().includes(jeFilter.toLowerCase())
    );

  const tabs = [
    { key: 'overview', label: 'Overview & Mgmt Funds' },
    { key: 'banks', label: 'Bank Setup & Transfers' },
    { key: 'vouchers', label: `Cash In / Out (${cashVouchers.length})` },
    { key: 'journal', label: `Double-Entry GL (${journalEntries.length})` },
    { key: 'tax', label: 'Tax & VAT Automation' },
  ];

  return (
    <div className="space-y-6">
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

      {/* ═════ OVERVIEW & MANAGEMENT FUNDS ═════ */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="card-compact p-4">
              <div className="section-label">Total Bank Balance</div>
              <div className="metric-value mt-1.5">৳{totalBank.toLocaleString('en-IN')}</div>
              <div className="metric-label">3 Corporate Accounts</div>
            </div>
            <div className="card-compact p-4">
              <div className="section-label">Cash in Hand</div>
              <div className="metric-value mt-1.5 text-status-blue">৳{cashInHand.toLocaleString('en-IN')}</div>
              <div className="metric-label">Daily Cashier Float</div>
            </div>
            <div className="card-compact p-4">
              <div className="section-label">Accounts Payable</div>
              <div className="metric-value mt-1.5 text-status-amber">৳{totalPayable.toLocaleString('en-IN')}</div>
              <div className="metric-label">Supplier Credit Due</div>
            </div>
            <div className="card-compact p-4">
              <div className="section-label">Contract Portfolio</div>
              <div className="metric-value mt-1.5 text-status-green">৳{totalRevenue.toLocaleString('en-IN')}</div>
              <div className="metric-label">7 Engineering Projects</div>
            </div>
            <div className="card-compact p-4">
              <div className="section-label">Monthly Payroll</div>
              <div className="metric-value mt-1.5">৳{payrollSummary.totalNet.toLocaleString('en-IN')}</div>
              <div className="metric-label">{payrollSummary.status}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Liquidity Pie */}
            <div className="lg:col-span-5 card">
              <h3 className="text-sm font-bold text-ink mb-2">Liquidity Distribution</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={bankChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                      {bankChartData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => `৳${Number(val).toLocaleString('en-IN')}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 mt-2">
                {bankChartData.map((d, i) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-ink-secondary">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      {d.name}
                    </span>
                    <span className="font-semibold">৳{d.value.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Management Funds + Approvals */}
            <div className="lg:col-span-7 space-y-6">
              <div className="card space-y-4">
                <h3 className="text-sm font-bold text-ink">Management Capital & Director Fund Injection</h3>
                <form onSubmit={handleAddMgmtFund} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <select value={mfType} onChange={(e) => setMfType(e.target.value)} className="input-field text-xs">
                    <option value="Capital In">Capital In</option>
                    <option value="Director Loan">Director Loan</option>
                  </select>
                  <select value={mfBankId} onChange={(e) => setMfBankId(e.target.value)} className="input-field text-xs">
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>{b.id} — {b.branch}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1000}
                    value={mfAmount}
                    onChange={(e) => setMfAmount(e.target.value)}
                    placeholder="Amount (৳)"
                    className="input-field text-xs"
                    required
                  />
                  <button type="submit" className="btn-primary text-xs">Inject Fund</button>
                  <input
                    type="text"
                    value={mfDesc}
                    onChange={(e) => setMfDesc(e.target.value)}
                    placeholder="Description / source of management capital..."
                    className="input-field text-xs sm:col-span-4"
                    required
                  />
                </form>

                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {managementFunds.map((mf) => (
                    <div key={mf.id} className="p-2.5 rounded-lg bg-canvas-light border border-border flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-ink">{mf.id}</span> · {mf.description}
                        <div className="text-[11px] text-ink-muted">{mf.type} → {mf.bankId} · {new Date(mf.date).toLocaleDateString()}</div>
                      </div>
                      <span className="font-bold text-status-green">+৳{mf.amount.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════ BANK SETUP & TRANSFERS ═════ */}
      {activeTab === 'banks' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-ink">Corporate Bank Accounts ({bankAccounts.length})</h3>
              <p className="text-xs text-ink-muted">Add new corporate or LC accounts with opening initial balance</p>
            </div>
            <button onClick={() => setShowAddBank(!showAddBank)} className="btn-primary text-xs inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> {showAddBank ? 'Close Form' : 'Add Bank Account'}
            </button>
          </div>

          {showAddBank && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newBankName.trim() || !newBankAccNo.trim()) return;
                addBankAccount({
                  name: newBankName.trim(),
                  accountNo: newBankAccNo.trim(),
                  branch: newBankBranch.trim() || 'Dhaka Main Branch',
                  type: newBankType,
                  initialBalance: Number(newBankInitial || 0),
                });
                setNewBankName('');
                setNewBankAccNo('');
                setNewBankBranch('');
                setNewBankInitial('');
                setShowAddBank(false);
              }}
              className="card space-y-3 border-blue-200 bg-status-blue-bg/30"
            >
              <div className="text-sm font-bold text-ink">Add New Bank Account</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  type="text"
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  placeholder="Bank Name (e.g., Islami Bank — Trade)"
                  className="input-field text-xs lg:col-span-2"
                  required
                />
                <input
                  type="text"
                  value={newBankAccNo}
                  onChange={(e) => setNewBankAccNo(e.target.value)}
                  placeholder="Account No (e.g., 205-112233-001)"
                  className="input-field text-xs"
                  required
                />
                <input
                  type="text"
                  value={newBankBranch}
                  onChange={(e) => setNewBankBranch(e.target.value)}
                  placeholder="Branch (e.g., Gulshan)"
                  className="input-field text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={newBankInitial}
                  onChange={(e) => setNewBankInitial(e.target.value)}
                  placeholder="Initial Balance (৳)"
                  className="input-field text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-ink-muted">Account Type:</span>
                  <select value={newBankType} onChange={(e) => setNewBankType(e.target.value)} className="input-field w-36 text-xs py-1.5">
                    <option value="Current">Current</option>
                    <option value="Savings">Savings</option>
                    <option value="LC / Trade">LC / Trade</option>
                  </select>
                </div>
                <button type="submit" className="btn-primary text-xs">
                  Save Bank & Post Opening Balance
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Cash in Hand Card */}
            <div className="card space-y-2 border-amber-200 bg-amber-50/30">
              <div className="flex items-center justify-between">
                <span className="pill-amber">CASH</span>
                <span className="text-xs text-ink-muted">Petty / Vault</span>
              </div>
              <div className="text-sm font-bold text-ink">Cash in Hand</div>
              <div className="text-xs text-ink-muted">Head Office Cash Ledger</div>
              <div className="pt-2 border-t border-amber-200/70">
                <div className="text-[11px] text-ink-muted">Available Cash</div>
                <div className="text-2xl font-bold text-ink">৳{cashInHand.toLocaleString('en-IN')}</div>
              </div>
            </div>

            {bankAccounts.map((b) => (
              <div key={b.id} className="card space-y-2">
                <div className="flex items-center justify-between">
                  <span className="pill-blue">{b.id}</span>
                  <span className="text-xs text-ink-muted">{b.type}</span>
                </div>
                <div className="text-sm font-bold text-ink">{b.name}</div>
                <div className="text-xs text-ink-muted">A/C: {b.accountNo} · {b.branch}</div>
                <div className="pt-2 border-t border-border">
                  <div className="text-[11px] text-ink-muted">Available Balance</div>
                  <div className="text-2xl font-bold text-ink">৳{b.balance.toLocaleString('en-IN')}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Cash in Hand <-> Bank Transfer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const amt = Number(cbAmount);
              if (!amt || amt <= 0) return;
              transferCashBank(cbDirection, cbBankId, amt, cbDesc);
              setCbAmount('');
              setCbDesc('');
            }}
            className="card space-y-3 border-amber-200/80"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-status-amber" />
                <h3 className="text-sm font-bold text-ink">Cash in Hand ↔ Bank Transfer</h3>
              </div>
              <div className="flex gap-1.5">
                {[
                  { key: 'cash_to_bank', label: 'Cash in Hand → Bank (Deposit)' },
                  { key: 'bank_to_cash', label: 'Bank → Cash in Hand (Withdraw)' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setCbDirection(opt.key)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      cbDirection === opt.key ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-ink-muted mb-1">
                  {cbDirection === 'cash_to_bank' ? 'Deposit To Bank' : 'Withdraw From Bank'}
                </label>
                <select value={cbBankId} onChange={(e) => setCbBankId(e.target.value)} className="input-field text-xs">
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} — {b.name.split('—')[0]} (৳{b.balance.toLocaleString('en-IN')})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">Amount (৳)</label>
                <input
                  type="number"
                  min={1}
                  value={cbAmount}
                  onChange={(e) => setCbAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="input-field text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">Reference Note</label>
                <input
                  type="text"
                  value={cbDesc}
                  onChange={(e) => setCbDesc(e.target.value)}
                  placeholder={cbDirection === 'cash_to_bank' ? 'e.g., Daily cash deposit' : 'e.g., Petty cash replenishment'}
                  className="input-field text-xs"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-ink-muted">
                Cash in Hand: <strong className="text-ink">৳{cashInHand.toLocaleString('en-IN')}</strong> · Posts Cash Voucher, Bank Transaction &amp; Journal Entry automatically.
              </span>
              <button type="submit" className="btn-primary text-xs">
                {cbDirection === 'cash_to_bank' ? 'Deposit Cash to Bank' : 'Withdraw Bank to Cash'}
              </button>
            </div>
          </form>

          <form onSubmit={handleTransfer} className="card space-y-3">
            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-accent" />
              <h3 className="text-sm font-bold text-ink">Inter-Bank Fund Transfer</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-ink-muted mb-1">From Bank</label>
                <select value={fromBank} onChange={(e) => setFromBank(e.target.value)} className="input-field text-xs">
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>{b.id} — {b.name.split('—')[0]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">To Bank</label>
                <select value={toBank} onChange={(e) => setToBank(e.target.value)} className="input-field text-xs">
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>{b.id} — {b.name.split('—')[0]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">Amount (৳)</label>
                <input
                  type="number"
                  min={1}
                  value={transferAmt}
                  onChange={(e) => setTransferAmt(e.target.value)}
                  className="input-field text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-ink-muted mb-1">Reference Note</label>
                <input
                  type="text"
                  value={transferDesc}
                  onChange={(e) => setTransferDesc(e.target.value)}
                  placeholder="e.g., LC margin top-up"
                  className="input-field text-xs"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-ink-muted">
                Transfers require MD / Finance approval in the Approval Center before funds move.
              </span>
              <button type="submit" disabled={fromBank === toBank} className="btn-primary text-xs">
                Submit Transfer for Approval
              </button>
            </div>

            {bankTransferRequests?.length > 0 && (
              <div className="pt-3 border-t border-border space-y-2">
                <div className="section-label">Inter-Bank Transfer Requests ({bankTransferRequests.length})</div>
                <div className="space-y-1.5">
                  {bankTransferRequests.slice(0, 5).map((trf) => (
                    <div key={trf.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-canvas-light border border-border text-xs">
                      <div>
                        <span className="font-bold text-ink">{trf.id}</span> ·{' '}
                        <span className="text-ink-secondary">{trf.fromBankId} → {trf.toBankId}</span> ·{' '}
                        <span className="text-ink-muted">{trf.description}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink">৳{trf.amount.toLocaleString('en-IN')}</span>
                        <span className={trf.status === 'Approved' ? 'pill-green' : trf.status === 'Rejected' ? 'pill-red' : 'pill-amber'}>
                          {trf.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border text-sm font-bold text-ink">Recent Bank Transactions</div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">ID</th>
                    <th className="table-header">Date</th>
                    <th className="table-header">Bank</th>
                    <th className="table-header">Type</th>
                    <th className="table-header">Description</th>
                    <th className="table-header text-right">Amount (৳)</th>
                    <th className="table-header text-right">Balance (৳)</th>
                  </tr>
                </thead>
                <tbody>
                  {[...bankTransactions].reverse().map((bt) => (
                    <tr key={bt.id} className="hover:bg-canvas-light/60">
                      <td className="table-cell text-xs font-semibold text-ink-muted">{bt.id}</td>
                      <td className="table-cell text-xs text-ink-muted">{new Date(bt.date).toLocaleDateString()}</td>
                      <td className="table-cell text-xs font-medium">{bt.bankId}</td>
                      <td className="table-cell">
                        <span className={bt.type === 'Credit' ? 'pill-green' : 'pill-red'}>{bt.type}</span>
                      </td>
                      <td className="table-cell text-xs text-ink">{bt.description}</td>
                      <td className={`table-cell text-right font-bold ${bt.type === 'Credit' ? 'text-status-green' : 'text-status-red'}`}>
                        {bt.type === 'Credit' ? '+' : '-'}৳{bt.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="table-cell text-right font-semibold">৳{bt.balance.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═════ CASH IN / CASH OUT VOUCHERS ═════ */}
      {activeTab === 'vouchers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleVoucherSubmit} className="lg:col-span-4 card space-y-4 h-fit">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-sm font-bold text-ink">New Cash Voucher</h3>
                <p className="text-[11px] text-ink-muted">Mandatory explanation note enforced</p>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-ink-muted uppercase font-semibold">Cash in Hand</div>
                <div className="text-sm font-bold text-status-blue">৳{cashInHand.toLocaleString('en-IN')}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-canvas-light border border-border">
              {['Cash Out', 'Cash In'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setVchType(t)}
                  className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                    vchType === t
                      ? t === 'Cash In'
                        ? 'bg-status-green text-white'
                        : 'bg-status-red text-white'
                      : 'text-ink-secondary'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Amount (৳)</label>
              <input
                type="number"
                min={1}
                value={vchAmount}
                onChange={(e) => setVchAmount(e.target.value)}
                placeholder="e.g., 12500"
                className="input-field text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Category</label>
              <select value={vchCategory} onChange={(e) => setVchCategory(e.target.value)} className="input-field text-xs">
                <option value="Site Materials">Site Materials</option>
                <option value="Transport">Transport & Conveyance</option>
                <option value="Labor">Daily Site Labor</option>
                <option value="Office Supplies">Office Supplies</option>
                <option value="Client Payment">Client Payment</option>
                <option value="Float">Bank Cash Withdrawal / Float</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">
                Explanation Note <span className="text-status-red">*</span>
              </label>
              <textarea
                rows={3}
                value={vchNote}
                onChange={(e) => {
                  setVchNote(e.target.value);
                  setVchError('');
                }}
                placeholder="Required: Explain purpose, site/project ID, or receipt reference..."
                className="input-field text-xs"
              />
              {vchError && <p className="text-xs text-status-red mt-1 font-medium">{vchError}</p>}
            </div>

            <button type="submit" className="btn-primary w-full text-xs">
              Post {vchType} Voucher
            </button>
          </form>

          <div className="lg:col-span-8 card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-border text-sm font-bold text-ink">
              Daily Cash Register ({cashVouchers.length} Vouchers)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">ID</th>
                    <th className="table-header">Type</th>
                    <th className="table-header">Category</th>
                    <th className="table-header">Mandatory Note</th>
                    <th className="table-header text-right">Amount (৳)</th>
                  </tr>
                </thead>
                <tbody>
                  {cashVouchers.map((v) => (
                    <tr key={v.id} className="hover:bg-canvas-light/60">
                      <td className="table-cell text-xs font-semibold text-ink-muted">{v.id}</td>
                      <td className="table-cell">
                        <span className={v.type === 'Cash In' ? 'pill-green' : 'pill-red'}>
                          {v.type === 'Cash In' ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          {v.type}
                        </span>
                      </td>
                      <td className="table-cell text-xs text-ink-secondary">{v.category}</td>
                      <td className="table-cell text-xs text-ink">
                        {v.note}
                        <div className="text-[10px] text-ink-muted">
                          {new Date(v.date).toLocaleDateString()} · Entered by {v.enteredBy}
                        </div>
                      </td>
                      <td className={`table-cell text-right font-bold ${v.type === 'Cash In' ? 'text-status-green' : 'text-status-red'}`}>
                        {v.type === 'Cash In' ? '+' : '-'}৳{v.amount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═════ DOUBLE-ENTRY JOURNAL ═════ */}
      {activeTab === 'journal' && (
        <div className="space-y-4">
          <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={jeFilter}
              onChange={(e) => setJeFilter(e.target.value)}
              placeholder="Filter by reference (PO-001, PRJ-001, VCH) or account..."
              className="input-field w-full sm:w-80 text-xs"
            />
            <span className="pill-green">
              <CheckCircle2 className="w-3.5 h-3.5" /> Double-Entry Balanced ({filteredJournal.length} entries)
            </span>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">ID</th>
                    <th className="table-header">Date</th>
                    <th className="table-header">Ref</th>
                    <th className="table-header">Description</th>
                    <th className="table-header">Debit Account</th>
                    <th className="table-header text-right">Debit (৳)</th>
                    <th className="table-header">Credit Account</th>
                    <th className="table-header text-right">Credit (৳)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredJournal.map((je) => (
                    <tr key={je.id} className="hover:bg-canvas-light/60">
                      <td className="table-cell text-xs font-semibold text-ink">{je.id}</td>
                      <td className="table-cell text-xs text-ink-muted">{new Date(je.date).toLocaleDateString()}</td>
                      <td className="table-cell"><span className="pill-gray">{je.ref}</span></td>
                      <td className="table-cell text-xs text-ink">{je.description}</td>
                      <td className="table-cell text-xs text-ink-secondary">{je.debit.account}</td>
                      <td className="table-cell text-right font-semibold text-status-green">
                        ৳{je.debit.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="table-cell text-xs text-ink-secondary">{je.credit.account}</td>
                      <td className="table-cell text-right font-semibold text-status-red">
                        ৳{je.credit.amount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═════ TAX & VAT AUTOMATION ═════ */}
      {activeTab === 'tax' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card-compact p-4">
              <div className="section-label">Standard Input VAT Rate</div>
              <div className="metric-value mt-1">7.5%</div>
              <div className="metric-label">Auto-computed on Purchase Orders</div>
            </div>
            <div className="card-compact p-4">
              <div className="section-label">Total VAT Recoverable</div>
              <div className="metric-value mt-1 text-accent">৳{totalVatRecoverable.toLocaleString('en-IN')}</div>
              <div className="metric-label">Across {purchaseOrders.length} Purchase Orders</div>
            </div>
            <div className="card-compact p-4">
              <div className="section-label">AIT / Withholding Rate</div>
              <div className="metric-value mt-1">5.0%</div>
              <div className="metric-label">Contractor & Corporate Supply</div>
            </div>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-border text-sm font-bold text-ink">
              Purchase Order Tax & VAT Breakdown
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">PO ID</th>
                    <th className="table-header">Supplier</th>
                    <th className="table-header text-right">Base Amount (৳)</th>
                    <th className="table-header text-right">VAT %</th>
                    <th className="table-header text-right">VAT Amount (৳)</th>
                    <th className="table-header text-right">Est. AIT 5% (৳)</th>
                    <th className="table-header text-right">Gross Total (৳)</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseOrders.map((po) => (
                    <tr key={po.id} className="hover:bg-canvas-light/60">
                      <td className="table-cell font-semibold">{po.id}</td>
                      <td className="table-cell text-xs">{po.supplierId}</td>
                      <td className="table-cell text-right">৳{po.subtotal.toLocaleString('en-IN')}</td>
                      <td className="table-cell text-right">{(po.vatRate * 100).toFixed(1)}%</td>
                      <td className="table-cell text-right font-semibold text-accent">
                        ৳{po.vatAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="table-cell text-right text-ink-muted">
                        ৳{Math.round(po.subtotal * 0.05).toLocaleString('en-IN')}
                      </td>
                      <td className="table-cell text-right font-bold">৳{po.total.toLocaleString('en-IN')}</td>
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
