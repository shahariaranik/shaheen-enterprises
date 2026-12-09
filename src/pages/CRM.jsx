import React, { useState } from 'react';
import {
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  Search,
  Star,
  X,
  Plus,
  FolderKanban,
} from 'lucide-react';
import { useStore } from '../store';

export default function CRM() {
  const { crmClients, projects, openProject, addCrmClient } = useStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [custName, setCustName] = useState('');
  const [custIndustry, setCustIndustry] = useState('Manufacturing');
  const [custContact, setCustContact] = useState('');
  const [custPhone, setCustPhone] = useState('+880 17');
  const [custEmail, setCustEmail] = useState('');
  const [custAddress, setCustAddress] = useState('Dhaka, Bangladesh');
  const [custStatus, setCustStatus] = useState('Active');

  const filtered = crmClients.filter((c) => {
    const matchSt = statusFilter === 'All' || c.status === statusFilter;
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.industry.toLowerCase().includes(search.toLowerCase());
    return matchSt && matchSearch;
  });

  const totalValue = crmClients.reduce((sum, c) => sum + c.totalContractValue, 0);
  const activeCount = crmClients.filter((c) => c.status === 'Active').length;

  const statusPill = (st) => {
    if (st === 'Active' || st === 'Completed') return 'pill-green';
    if (st === 'Negotiating') return 'pill-amber';
    if (st === 'Prospect') return 'pill-blue';
    return 'pill-gray';
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card-compact p-4">
          <div className="section-label">Corporate Accounts</div>
          <div className="metric-value mt-1">{crmClients.length}</div>
          <div className="metric-label">Bangladesh industrial leaders</div>
        </div>
        <div className="card-compact p-4">
          <div className="section-label">Active Retainers / Contracts</div>
          <div className="metric-value mt-1 text-status-green">{activeCount}</div>
          <div className="metric-label">Ongoing installations</div>
        </div>
        <div className="card-compact p-4">
          <div className="section-label">Total Contract Value</div>
          <div className="metric-value mt-1">৳{totalValue.toLocaleString('en-IN')}</div>
          <div className="metric-label">Lifetime portfolio</div>
        </div>
        <div className="card-compact p-4">
          <div className="section-label">Avg Contract Size</div>
          <div className="metric-value mt-1">
            ৳{Math.round(totalValue / Math.max(1, crmClients.filter((c) => c.totalContractValue > 0).length)).toLocaleString('en-IN')}
          </div>
          <div className="metric-label">Across signed deals</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search corporate clients..."
            className="input-field pl-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Active', 'Negotiating', 'Completed', 'On Hold', 'Prospect'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-xs font-medium border ${
                  statusFilter === st ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <button onClick={() => setShowAddModal(true)} className="btn-primary text-xs inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Add Customer
          </button>
        </div>
      </div>

      {/* Client Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((c) => {
          const isKeyAccount = c.id === 'CRM-001' || c.id === 'CRM-002';
          return (
            <div
              key={c.id}
              onClick={() => setSelectedClient(c)}
              className={`card cursor-pointer hover:border-accent/50 transition-all space-y-3 ${
                isKeyAccount ? 'border-blue-200 bg-gradient-to-b from-white to-blue-50/20' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-ink-muted">{c.id}</span>
                    {isKeyAccount && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700 bg-status-amber-bg px-1.5 py-0.5 rounded-full">
                        <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" /> Key Account
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-ink mt-1">{c.name}</h3>
                  <div className="text-xs text-ink-muted">{c.industry}</div>
                </div>
                <span className={statusPill(c.status)}>{c.status}</span>
              </div>

              <div className="space-y-1 text-xs text-ink-secondary">
                <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-ink-muted" /> {c.contact}</div>
                <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-ink-muted" /> {c.phone}</div>
                <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-ink-muted" /> {c.address}</div>
              </div>

              <div className="flex flex-wrap gap-1 pt-1">
                {c.equipmentInstalled.length > 0 ? (
                  c.equipmentInstalled.map((eq) => (
                    <span key={eq} className="px-2 py-0.5 rounded bg-canvas-light border border-border text-[11px] text-ink-secondary">
                      {eq}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-ink-muted italic">No equipment commissioned yet</span>
                )}
              </div>

              <div className="pt-2.5 border-t border-border flex items-center justify-between text-xs">
                <div>
                  <span className="text-ink-muted">Projects: </span>
                  <strong className="text-ink">{c.activeProjects.length}</strong>
                </div>
                <div className="font-bold text-ink">৳{c.totalContractValue.toLocaleString('en-IN')}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Client Detail Modal */}
      {selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl border border-border w-full max-w-2xl p-6 space-y-5 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="pill-blue">{selectedClient.id}</span>
                  <span className={statusPill(selectedClient.status)}>{selectedClient.status}</span>
                </div>
                <h3 className="text-xl font-bold text-ink mt-1">{selectedClient.name}</h3>
                <p className="text-xs text-ink-muted">{selectedClient.industry} · {selectedClient.address}</p>
              </div>
              <button onClick={() => setSelectedClient(null)} className="p-1.5 rounded-lg hover:bg-canvas-light">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-canvas-light border border-border text-xs">
              <div><span className="text-ink-muted">Primary Contact:</span> <strong>{selectedClient.contact}</strong></div>
              <div><span className="text-ink-muted">Phone:</span> <strong>{selectedClient.phone}</strong></div>
              <div><span className="text-ink-muted">Email:</span> <strong>{selectedClient.email}</strong></div>
              <div><span className="text-ink-muted">Contract Value:</span> <strong className="text-status-green">৳{selectedClient.totalContractValue.toLocaleString('en-IN')}</strong></div>
            </div>

            {/* Linked Projects */}
            <div className="space-y-2">
              <div className="section-label flex items-center gap-1.5"><FolderKanban className="w-3.5 h-3.5" /> Linked Engineering Projects</div>
              {projects.filter((p) => p.client === selectedClient.id).length === 0 ? (
                <div className="text-xs text-ink-muted p-3 rounded-lg bg-canvas-light">No active projects linked.</div>
              ) : (
                projects
                  .filter((p) => p.client === selectedClient.id)
                  .map((p) => (
                    <div key={p.id} className="p-3 rounded-lg border border-border flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-ink">{p.id} — {p.name}</div>
                        <div className="text-ink-muted">{p.location} · Progress: {p.progress}%</div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedClient(null);
                          openProject(p.id);
                        }}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        Open Project
                      </button>
                    </div>
                  ))
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button onClick={() => setSelectedClient(null)} className="btn-secondary text-xs">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-lg p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Add New Corporate Customer</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1.5 rounded-xl hover:bg-canvas-light">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!custName.trim()) return;
                addCrmClient({
                  name: custName,
                  industry: custIndustry,
                  contact: custContact,
                  phone: custPhone,
                  email: custEmail,
                  address: custAddress,
                  status: custStatus,
                });
                setCustName('');
                setCustContact('');
                setCustEmail('');
                setShowAddModal(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Company / Customer Name</label>
                <input type="text" value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="e.g., Walton Hi-Tech Industries" className="input-field text-xs" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Industry</label>
                  <input type="text" value={custIndustry} onChange={(e) => setCustIndustry(e.target.value)} className="input-field text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Status</label>
                  <select value={custStatus} onChange={(e) => setCustStatus(e.target.value)} className="input-field text-xs">
                    <option value="Active">Active</option>
                    <option value="Prospect">Prospect</option>
                    <option value="Negotiating">Negotiating</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Contact Person</label>
                  <input type="text" value={custContact} onChange={(e) => setCustContact(e.target.value)} placeholder="e.g., Mr. Rafiq" className="input-field text-xs" required />
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Phone</label>
                  <input type="text" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} className="input-field text-xs" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Email</label>
                  <input type="email" value={custEmail} onChange={(e) => setCustEmail(e.target.value)} placeholder="contact@company.com" className="input-field text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Address</label>
                  <input type="text" value={custAddress} onChange={(e) => setCustAddress(e.target.value)} className="input-field text-xs" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Save Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
