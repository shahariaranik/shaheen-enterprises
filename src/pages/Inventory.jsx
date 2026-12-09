import React, { useState } from 'react';
import {
  Package,
  Warehouse,
  ArrowRightLeft,
  Search,
  AlertTriangle,
  Plus,
  Minus,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import SearchableSelect from '../components/SearchableSelect';

export default function Inventory() {
  const {
    products,
    warehouses,
    stockMovements,
    projects,
    employees,
    materialRequests,
    purchaseOrders,
    suppliers,
    addProduct,
    addWarehouse,
    allocateToProject,
    returnFromProject,
    issueMaterialRequest,
  } = useStore();

  const [activeTab, setActiveTab] = useState('catalog');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [movementFilter, setMovementFilter] = useState('All');
  const [selectedProductId, setSelectedProductId] = useState(null);

  // Add warehouse form
  const [showAddWh, setShowAddWh] = useState(false);
  const [whName, setWhName] = useState('');
  const [whAddress, setWhAddress] = useState('');
  const [whManager, setWhManager] = useState(employees[4]?.id || 'EMP-005');
  const [whCapacity, setWhCapacity] = useState('5000 sqft');
  const [whType, setWhType] = useState('Spare Parts & Machinery');

  // Add product modal + custom categories
  const [showAddProd, setShowAddProd] = useState(false);
  const [customCategories, setCustomCategories] = useState(['Central AC Units', 'Industrial Machinery', 'Spare Parts']);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const allCategories = Array.from(
    new Set([...customCategories, ...products.map((p) => p.category).filter(Boolean)])
  );
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState('Central AC Units');
  const [prodUnit, setProdUnit] = useState('Unit');
  const [prodCost, setProdCost] = useState('');
  const [prodStock, setProdStock] = useState(1);
  const [prodMin, setProdMin] = useState(1);
  const [prodWh, setProdWh] = useState(warehouses[0]?.id || 'WH-001');

  // Allocation form
  const [allocItemId, setAllocItemId] = useState(products[0]?.id || 'ITM-001');
  const [allocQty, setAllocQty] = useState(1);
  const [allocProjectId, setAllocProjectId] = useState(projects[0]?.id || 'PRJ-001');

  // Return form
  const [retProjectId, setRetProjectId] = useState(projects[0]?.id || 'PRJ-001');
  const retProject = projects.find((p) => p.id === retProjectId) || projects[0];
  const [retItemId, setRetItemId] = useState(retProject?.allocatedItems[0]?.itemId || '');
  const [retQty, setRetQty] = useState(1);

  const totalStockValue = products.reduce((sum, p) => sum + p.stock * p.unitCost, 0);
  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;

  const filteredProducts = products.filter((p) => {
    const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
    const matchLow = !lowStockOnly || p.stock <= p.minStock;
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchLow && matchSearch;
  });

  const filteredMovements = [...stockMovements]
    .reverse()
    .filter((m) => movementFilter === 'All' || m.type === movementFilter);

  const handleAllocate = (e) => {
    e.preventDefault();
    allocateToProject(allocItemId, Number(allocQty), allocProjectId);
  };

  const handleReturn = (e) => {
    e.preventDefault();
    const targetItem = retItemId || retProject?.allocatedItems[0]?.itemId;
    if (!targetItem) return;
    returnFromProject(targetItem, Number(retQty), retProjectId);
  };

  const tabs = [
    { key: 'catalog', label: 'Product Catalog' },
    { key: 'warehouses', label: `Warehouses (${warehouses.length})` },
    { key: 'movements', label: `Stock Movements (${stockMovements.length})` },
    { key: 'allocate', label: 'Allocate & Returns' },
  ];

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => {
            setActiveTab('catalog');
            setLowStockOnly(false);
          }}
          className={`card-compact p-4 flex items-center justify-between text-left transition-all ${
            activeTab === 'catalog' && !lowStockOnly ? 'ring-2 ring-accent/20 border-accent/40' : 'hover:border-gray-300'
          }`}
        >
          <div>
            <div className="section-label">Total Catalog SKUs</div>
            <div className="metric-value mt-1">{products.length}</div>
            <div className="metric-label">AC Units · Machinery · Spare Parts</div>
          </div>
          <Package className="w-8 h-8 text-accent/20" />
        </button>
        <div className="card-compact p-4 flex items-center justify-between">
          <div>
            <div className="section-label">Total Warehouse Stock Value</div>
            <div className="metric-value mt-1">৳{totalStockValue.toLocaleString('en-IN')}</div>
            <div className="metric-label">Live valuation at landed unit cost</div>
          </div>
          <Warehouse className="w-8 h-8 text-status-green/30" />
        </div>
        <button
          type="button"
          onClick={() => {
            setActiveTab('catalog');
            setLowStockOnly((prev) => !prev);
          }}
          className={`card-compact p-4 flex items-center justify-between text-left transition-all ${
            lowStockOnly ? 'ring-2 ring-red-400 border-red-300 bg-red-50/40' : 'hover:border-red-200'
          }`}
          title="Click to show only low stock items"
        >
          <div>
            <div className="section-label">Low / Critical Stock SKUs</div>
            <div className="metric-value mt-1 text-status-red">{lowStockCount}</div>
            <div className="metric-label">
              {lowStockOnly ? 'Showing low stock only · Click to show all' : 'Click to view all low stock items'}
            </div>
          </div>
          <AlertTriangle className="w-8 h-8 text-status-red/30" />
        </button>
      </div>

      {/* Tabs */}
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

      {/* ═════ CATALOG ═════ */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or item name..."
                className="input-field pl-9 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                {['All', ...allCategories].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border ${
                      categoryFilter === cat ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setLowStockOnly((prev) => !prev)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border inline-flex items-center gap-1 ${
                    lowStockOnly
                      ? 'bg-status-red text-white border-status-red'
                      : 'bg-red-50 text-status-red border-red-200 hover:bg-red-100'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" /> Low Stock ({lowStockCount})
                </button>
              </div>
              <button onClick={() => setShowAddProd(true)} className="btn-primary text-xs inline-flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>
          </div>

          {showAddProd && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
              <div className="bg-white rounded-3xl border border-border w-full max-w-2xl p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-ink">Add New Product / SKU</h3>
                    <p className="text-xs text-ink-muted">Create a new inventory item and assign it to a category &amp; warehouse.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddProd(false);
                      setShowAddCategory(false);
                    }}
                    className="p-1.5 rounded-xl hover:bg-canvas-light"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!prodName.trim()) return;
                    const newId = addProduct({
                      name: prodName,
                      category: prodCat,
                      unit: prodUnit,
                      unitCost: Number(prodCost || 0),
                      stock: Number(prodStock || 0),
                      minStock: Number(prodMin || 1),
                      warehouse: prodWh,
                    });
                    setAllocItemId(newId);
                    setProdName('');
                    setProdCost('');
                    setShowAddProd(false);
                    setShowAddCategory(false);
                  }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-ink-secondary mb-1">Product Name *</label>
                      <input
                        type="text"
                        value={prodName}
                        onChange={(e) => setProdName(e.target.value)}
                        placeholder="e.g., Daikin VRF Indoor Unit 5HP"
                        className="input-field text-xs"
                        required
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs text-ink-secondary">Category</label>
                        <button
                          type="button"
                          onClick={() => setShowAddCategory(!showAddCategory)}
                          className="text-[11px] font-semibold text-accent hover:underline"
                        >
                          {showAddCategory ? 'Cancel' : '+ Add New Category'}
                        </button>
                      </div>
                      {!showAddCategory ? (
                        <select value={prodCat} onChange={(e) => setProdCat(e.target.value)} className="input-field text-xs">
                          {allCategories.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      ) : (
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            placeholder="New category name..."
                            className="input-field text-xs flex-1"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = newCategoryName.trim();
                              if (!trimmed) return;
                              if (!allCategories.includes(trimmed)) {
                                setCustomCategories((prev) => [...prev, trimmed]);
                              }
                              setProdCat(trimmed);
                              setNewCategoryName('');
                              setShowAddCategory(false);
                            }}
                            className="btn-primary text-xs px-3"
                          >
                            Add
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs text-ink-secondary mb-1">Unit</label>
                      <input
                        type="text"
                        value={prodUnit}
                        onChange={(e) => setProdUnit(e.target.value)}
                        placeholder="Unit / Meter / Pcs"
                        className="input-field text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-ink-secondary mb-1">Unit Cost (৳) *</label>
                      <input
                        type="number"
                        min={0}
                        value={prodCost}
                        onChange={(e) => setProdCost(e.target.value)}
                        placeholder="0"
                        className="input-field text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-ink-secondary mb-1">Warehouse</label>
                      <select value={prodWh} onChange={(e) => setProdWh(e.target.value)} className="input-field text-xs">
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>{w.id} — {w.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-ink-secondary mb-1">Initial Stock</label>
                      <input
                        type="number"
                        min={0}
                        value={prodStock}
                        onChange={(e) => setProdStock(e.target.value)}
                        className="input-field text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-ink-secondary mb-1">Min Stock Alert Threshold</label>
                      <input
                        type="number"
                        min={0}
                        value={prodMin}
                        onChange={(e) => setProdMin(e.target.value)}
                        className="input-field text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-border">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddProd(false);
                        setShowAddCategory(false);
                      }}
                      className="btn-secondary text-xs"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary text-xs">Save Product SKU</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">Item ID</th>
                    <th className="table-header">Product Name</th>
                    <th className="table-header">Category</th>
                    <th className="table-header">Warehouse</th>
                    <th className="table-header text-right">Unit Cost (৳)</th>
                    <th className="table-header text-right">Stock</th>
                    <th className="table-header text-right">Min</th>
                    <th className="table-header">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const statusPill =
                      p.stock < p.minStock ? 'pill-red' : p.stock === p.minStock ? 'pill-amber' : 'pill-green';
                    const statusLabel =
                      p.stock < p.minStock ? 'Low Stock' : p.stock === p.minStock ? 'Reorder Point' : 'Healthy';
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedProductId(p.id)}
                        className="hover:bg-canvas-light/80 cursor-pointer transition-colors"
                      >
                        <td className="table-cell text-xs font-semibold text-ink-muted">{p.id}</td>
                        <td className="table-cell font-semibold text-ink hover:text-accent">
                          {p.name}
                          <div className="text-[11px] font-normal text-ink-muted">Unit: {p.unit}</div>
                        </td>
                        <td className="table-cell text-xs text-ink-secondary">{p.category}</td>
                        <td className="table-cell text-xs font-medium">{p.warehouse}</td>
                        <td className="table-cell text-right">৳{p.unitCost.toLocaleString('en-IN')}</td>
                        <td className="table-cell text-right font-bold">{p.stock}</td>
                        <td className="table-cell text-right text-ink-muted">{p.minStock}</td>
                        <td className="table-cell">
                          <span className={statusPill}>{statusLabel}</span>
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

      {/* ═════ WAREHOUSES ═════ */}
      {activeTab === 'warehouses' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-ink">Active Warehouses ({warehouses.length})</h3>
              <p className="text-xs text-ink-muted">Manage central and regional storage locations</p>
            </div>
            <button onClick={() => setShowAddWh(!showAddWh)} className="btn-primary text-xs inline-flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> {showAddWh ? 'Close Form' : 'Add Warehouse'}
            </button>
          </div>

          {showAddWh && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!whName.trim()) return;
                addWarehouse({
                  name: whName,
                  address: whAddress,
                  manager: whManager,
                  capacity: whCapacity,
                  type: whType,
                });
                setWhName('');
                setWhAddress('');
                setShowAddWh(false);
              }}
              className="card space-y-3 border-blue-200 bg-status-blue-bg/30"
            >
              <div className="text-sm font-bold text-ink">Add New Warehouse</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={whName}
                  onChange={(e) => setWhName(e.target.value)}
                  placeholder="Warehouse Name (e.g., Gazipur Depot)"
                  className="input-field text-xs"
                  required
                />
                <input
                  type="text"
                  value={whAddress}
                  onChange={(e) => setWhAddress(e.target.value)}
                  placeholder="Location / Address"
                  className="input-field text-xs"
                  required
                />
                <select value={whManager} onChange={(e) => setWhManager(e.target.value)} className="input-field text-xs">
                  {employees.slice(0, 20).map((e) => (
                    <option key={e.id} value={e.id}>Storekeeper: {e.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={whCapacity}
                  onChange={(e) => setWhCapacity(e.target.value)}
                  placeholder="Capacity (e.g., 5000 sqft)"
                  className="input-field text-xs"
                />
                <input
                  type="text"
                  value={whType}
                  onChange={(e) => setWhType(e.target.value)}
                  placeholder="Focus / Storage Type"
                  className="input-field text-xs sm:col-span-2"
                />
              </div>
              <div className="flex justify-end">
                <button type="submit" className="btn-primary text-xs">Save Warehouse</button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {warehouses.map((wh) => {
            const whItems = products.filter((p) => p.warehouse === wh.id);
            const mgr = employees.find((e) => e.id === wh.manager);
            const whVal = whItems.reduce((s, p) => s + p.stock * p.unitCost, 0);
            return (
              <div key={wh.id} className="card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="pill-blue mb-1">{wh.id}</span>
                    <h3 className="text-sm font-bold text-ink">{wh.name}</h3>
                    <p className="text-xs text-ink-muted">{wh.address}</p>
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-canvas-light border border-border text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Storekeeper</span>
                    <span className="font-semibold">{mgr?.name || wh.manager}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Capacity / Focus</span>
                    <span>{wh.capacity} · {wh.type}</span>
                  </div>
                  <div className="flex justify-between font-bold pt-1 border-t border-border">
                    <span>Stock Value</span>
                    <span className="text-accent">৳{whVal.toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {whItems.length === 0 ? (
                    <div className="text-xs text-ink-muted py-3 text-center">No items stored here yet.</div>
                  ) : (
                    whItems.map((it) => (
                      <div key={it.id} className="flex items-center justify-between text-xs py-1 border-b border-border/60">
                        <span className="truncate pr-2 text-ink-secondary">{it.name}</span>
                        <span className="font-semibold shrink-0">{it.stock} {it.unit}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* ═════ MOVEMENTS ═════ */}
      {activeTab === 'movements' && (
        <div className="space-y-4">
          <div className="flex gap-1.5">
            {['All', 'Stock In', 'Allocation', 'Return'].map((f) => (
              <button
                key={f}
                onClick={() => setMovementFilter(f)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  movementFilter === f ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">ID</th>
                    <th className="table-header">Date</th>
                    <th className="table-header">Type</th>
                    <th className="table-header">Item</th>
                    <th className="table-header text-right">Qty</th>
                    <th className="table-header">Warehouse</th>
                    <th className="table-header">Ref</th>
                    <th className="table-header">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMovements.map((m) => {
                    const item = products.find((p) => p.id === m.itemId);
                    return (
                      <tr key={m.id} className="hover:bg-canvas-light/60">
                        <td className="table-cell text-xs font-semibold text-ink-muted">{m.id}</td>
                        <td className="table-cell text-xs text-ink-muted">{new Date(m.date).toLocaleDateString()}</td>
                        <td className="table-cell">
                          <span className={m.type === 'Stock In' ? 'pill-green' : m.type === 'Allocation' ? 'pill-amber' : 'pill-blue'}>
                            {m.type}
                          </span>
                        </td>
                        <td className="table-cell font-medium text-ink">{item?.name || m.itemId}</td>
                        <td className="table-cell text-right font-bold">{m.qty}</td>
                        <td className="table-cell text-xs">{m.warehouse}</td>
                        <td className="table-cell"><span className="pill-gray">{m.ref}</span></td>
                        <td className="table-cell text-xs text-ink-secondary">{m.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═════ ALLOCATE & RETURN ═════ */}
      {activeTab === 'allocate' && (
        <div className="space-y-6">
          {/* Approved Material Requests from Projects */}
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-ink">Approved Project Material Requests</h3>
                <p className="text-xs text-ink-muted">Process approved material requests from projects and deduct from inventory</p>
              </div>
              <span className="pill-blue">{materialRequests.filter((m) => m.status === 'Approved').length} Ready to Issue</span>
            </div>
            {materialRequests.filter((m) => m.status === 'Approved').length === 0 ? (
              <p className="text-xs text-ink-muted py-2">No approved material requests waiting for warehouse issue.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {materialRequests
                  .filter((m) => m.status === 'Approved')
                  .map((mr) => {
                    const prod = products.find((p) => p.id === mr.itemId);
                    const proj = projects.find((p) => p.id === mr.projectId);
                    return (
                      <div key={mr.id} className="p-3.5 rounded-2xl bg-canvas-light border border-border flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-ink">
                            {mr.id} · {mr.qty}× {prod?.name || mr.itemId}
                          </div>
                          <div className="text-[11px] text-ink-muted truncate">
                            {proj?.id} — {proj?.name} · Avail: {prod?.stock || 0}
                          </div>
                          <div className="text-[11px] text-ink-secondary truncate">{mr.purpose}</div>
                        </div>
                        <button
                          onClick={() => issueMaterialRequest(mr.id)}
                          className="btn-primary py-1.5 px-3 text-xs shrink-0"
                        >
                          Issue Stock
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Allocate Stock to Project */}
          <form onSubmit={handleAllocate} className="card space-y-4">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-status-amber" />
              <div>
                <h3 className="text-sm font-bold text-ink">Allocate Warehouse Stock → Project</h3>
                <p className="text-xs text-ink-muted">Deducts warehouse stock & adds Qty × Unit Cost to Project Material Cost</p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Select Product</label>
              <SearchableSelect
                value={allocItemId}
                onChange={setAllocItemId}
                placeholder="Search product..."
                onAddNew={() => {
                  setActiveTab('catalog');
                  setShowAddProd(true);
                }}
                addNewLabel="+ Add New Product"
                options={products.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${p.id})`,
                  sublabel: `Avail: ${p.stock} ${p.unit} · ৳${p.unitCost.toLocaleString('en-IN')}`,
                  disabled: p.stock <= 0,
                }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">Quantity</label>
                <input
                  type="number"
                  min={1}
                  max={products.find((p) => p.id === allocItemId)?.stock || 1}
                  value={allocQty}
                  onChange={(e) => setAllocQty(e.target.value)}
                  className="input-field text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">Destination Project</label>
                <SearchableSelect
                  value={allocProjectId}
                  onChange={setAllocProjectId}
                  placeholder="Search project..."
                  options={projects.map((p) => ({
                    value: p.id,
                    label: `${p.id} — ${p.name}`,
                    sublabel: p.location,
                  }))}
                />
              </div>
            </div>
            <div className="p-3 rounded-lg bg-canvas-light border border-border flex items-center justify-between text-xs">
              <span className="text-ink-muted">Project Material Cost Impact:</span>
              <span className="font-bold text-ink">
                +৳{((products.find((p) => p.id === allocItemId)?.unitCost || 0) * Number(allocQty || 0)).toLocaleString('en-IN')}
              </span>
            </div>
            <button type="submit" className="btn-primary w-full text-xs">
              Confirm Stock Allocation
            </button>
          </form>

          {/* Return Stock from Project */}
          <form onSubmit={handleReturn} className="card space-y-4">
            <div className="flex items-center gap-2">
              <Minus className="w-4 h-4 text-status-blue" />
              <div>
                <h3 className="text-sm font-bold text-ink">Return Unused Stock from Project → Warehouse</h3>
                <p className="text-xs text-ink-muted">Re-adds stock to warehouse & credits/reduces Project Material Cost</p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Source Project</label>
              <select
                value={retProjectId}
                onChange={(e) => {
                  const pId = e.target.value;
                  setRetProjectId(pId);
                  const pr = projects.find((x) => x.id === pId);
                  setRetItemId(pr?.allocatedItems[0]?.itemId || '');
                }}
                className="input-field text-xs"
              >
                {projects
                  .filter((p) => p.allocatedItems.length > 0)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} — {p.name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">Allocated Item</label>
                <select
                  value={retItemId || retProject?.allocatedItems[0]?.itemId || ''}
                  onChange={(e) => setRetItemId(e.target.value)}
                  className="input-field text-xs"
                >
                  {(retProject?.allocatedItems || []).map((a) => {
                    const pr = products.find((x) => x.id === a.itemId);
                    return (
                      <option key={a.itemId} value={a.itemId}>
                        {a.itemId} — {pr?.name} (Allocated: {a.qty})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">Return Qty</label>
                <input
                  type="number"
                  min={1}
                  max={
                    retProject?.allocatedItems.find(
                      (a) => a.itemId === (retItemId || retProject?.allocatedItems[0]?.itemId)
                    )?.qty || 1
                  }
                  value={retQty}
                  onChange={(e) => setRetQty(e.target.value)}
                  className="input-field text-xs"
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn-secondary w-full text-xs border-blue-200 bg-status-blue-bg/60 text-status-blue hover:bg-blue-100/70">
              Process Return & Credit Project Cost
            </button>
          </form>
        </div>
        </div>
      )}
      {/* ═════ MODAL: PRODUCT DETAILS (MOVEMENTS, PROJECTS & BUYING HISTORY) ═════ */}
      {selectedProductId && (() => {
        const prod = products.find((p) => p.id === selectedProductId);
        if (!prod) return null;
        const prodMovements = [...stockMovements].reverse().filter((m) => m.itemId === prod.id);
        const prodProjects = projects
          .map((proj) => {
            const alloc = (proj.allocatedItems || []).find((a) => a.itemId === prod.id);
            return alloc ? { proj, alloc } : null;
          })
          .filter(Boolean);
        const prodPurchases = purchaseOrders
          .map((po) => {
            const item = (po.items || []).find((it) => it.itemId === prod.id);
            return item ? { po, item, sup: suppliers.find((s) => s.id === po.supplierId) } : null;
          })
          .filter(Boolean);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
            <div className="bg-white rounded-3xl border border-border w-full max-w-4xl p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="pill-blue text-xs">{prod.id}</span>
                    <h3 className="text-base font-bold text-ink">{prod.name}</h3>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Category: <strong>{prod.category}</strong> · Warehouse: <strong>{prod.warehouse}</strong> · Unit: <strong>{prod.unit}</strong>
                  </p>
                </div>
                <button onClick={() => setSelectedProductId(null)} className="p-1.5 rounded-xl hover:bg-canvas-light">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-canvas-light border border-border">
                  <div className="text-[10px] text-ink-muted">Current Stock</div>
                  <div className={`text-lg font-bold mt-0.5 ${prod.stock <= prod.minStock ? 'text-status-red' : 'text-status-green'}`}>
                    {prod.stock} {prod.unit}
                  </div>
                  <div className="text-[10px] text-ink-muted">Min Alert: {prod.minStock}</div>
                </div>
                <div className="p-3 rounded-2xl bg-canvas-light border border-border">
                  <div className="text-[10px] text-ink-muted">Current Unit Cost</div>
                  <div className="text-lg font-bold text-ink mt-0.5">৳{prod.unitCost.toLocaleString('en-IN')}</div>
                  <div className="text-[10px] text-ink-muted">Val: ৳{(prod.stock * prod.unitCost).toLocaleString('en-IN')}</div>
                </div>
                <div className="p-3 rounded-2xl bg-canvas-light border border-border">
                  <div className="text-[10px] text-ink-muted">Projects Issued To</div>
                  <div className="text-lg font-bold text-ink mt-0.5">{prodProjects.length}</div>
                  <div className="text-[10px] text-ink-muted">
                    Total Qty: {prodProjects.reduce((s, x) => s + x.alloc.qty, 0)} {prod.unit}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-canvas-light border border-border">
                  <div className="text-[10px] text-ink-muted">Purchase Orders</div>
                  <div className="text-lg font-bold text-ink mt-0.5">{prodPurchases.length}</div>
                  <div className="text-[10px] text-ink-muted">{prodMovements.length} stock movements</div>
                </div>
              </div>

              {/* 1. Buying History (Which Supplier / Buyer & What Price) */}
              <div className="space-y-2">
                <div className="section-label">Buying History (Supplier / Vendor &amp; Purchase Price)</div>
                {prodPurchases.length === 0 ? (
                  <div className="p-3 rounded-2xl bg-canvas-light text-xs text-ink-muted border border-border">
                    No purchase orders recorded for this item yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-border rounded-2xl">
                    <table className="w-full text-xs">
                      <thead>
                        <tr>
                          <th className="table-header">PO ID</th>
                          <th className="table-header">Date</th>
                          <th className="table-header">Supplier / Vendor</th>
                          <th className="table-header text-right">Ordered</th>
                          <th className="table-header text-right">Received</th>
                          <th className="table-header text-right">Buying Price (৳)</th>
                          <th className="table-header text-right">Line Total (৳)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {prodPurchases.map(({ po, item, sup }) => (
                          <tr key={po.id}>
                            <td className="table-cell font-semibold text-ink">{po.id}</td>
                            <td className="table-cell text-ink-muted">{new Date(po.date).toLocaleDateString()}</td>
                            <td className="table-cell font-medium text-ink">{sup?.name || po.supplierId}</td>
                            <td className="table-cell text-right">{item.qty}</td>
                            <td className="table-cell text-right">{item.receivedQty}</td>
                            <td className="table-cell text-right font-bold text-accent">৳{item.unitPrice.toLocaleString('en-IN')}</td>
                            <td className="table-cell text-right font-semibold">৳{(item.qty * item.unitPrice).toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 2. Projects Allocated / Issued To */}
              <div className="space-y-2">
                <div className="section-label">Projects Using This Product</div>
                {prodProjects.length === 0 ? (
                  <div className="p-3 rounded-2xl bg-canvas-light text-xs text-ink-muted border border-border">
                    Not allocated to any project yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-border rounded-2xl">
                    <table className="w-full text-xs">
                      <thead>
                        <tr>
                          <th className="table-header">Project ID</th>
                          <th className="table-header">Project Name</th>
                          <th className="table-header text-right">Qty Allocated</th>
                          <th className="table-header text-right">Unit Cost (৳)</th>
                          <th className="table-header text-right">Total Value (৳)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {prodProjects.map(({ proj, alloc }) => (
                          <tr key={proj.id}>
                            <td className="table-cell font-semibold text-ink">{proj.id}</td>
                            <td className="table-cell font-medium text-ink">{proj.name}</td>
                            <td className="table-cell text-right font-bold">{alloc.qty} {prod.unit}</td>
                            <td className="table-cell text-right">৳{alloc.unitCost.toLocaleString('en-IN')}</td>
                            <td className="table-cell text-right font-bold">৳{(alloc.qty * alloc.unitCost).toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 3. Stock Movement (In / Out / Allocation / Return) */}
              <div className="space-y-2">
                <div className="section-label">Stock Movement Log (In / Out)</div>
                {prodMovements.length === 0 ? (
                  <div className="p-3 rounded-2xl bg-canvas-light text-xs text-ink-muted border border-border">
                    No stock movements logged for this item yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-border rounded-2xl max-h-56">
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 z-10">
                        <tr>
                          <th className="table-header">ID</th>
                          <th className="table-header">Date</th>
                          <th className="table-header">Type</th>
                          <th className="table-header text-right">Qty</th>
                          <th className="table-header">Ref</th>
                          <th className="table-header">Note</th>
                        </tr>
                      </thead>
                      <tbody>
                        {prodMovements.map((m) => (
                          <tr key={m.id}>
                            <td className="table-cell font-semibold text-ink-muted">{m.id}</td>
                            <td className="table-cell text-ink-muted">{new Date(m.date).toLocaleDateString()}</td>
                            <td className="table-cell">
                              <span className={m.type === 'Stock In' ? 'pill-green' : m.type === 'Return' ? 'pill-blue' : 'pill-amber'}>
                                {m.type}
                              </span>
                            </td>
                            <td className="table-cell text-right font-bold">
                              {m.type === 'Stock In' || m.type === 'Return' ? `+${m.qty}` : `-${m.qty}`}
                            </td>
                            <td className="table-cell"><span className="pill-gray">{m.ref}</span></td>
                            <td className="table-cell text-ink-secondary">{m.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2 border-t border-border">
                <button type="button" onClick={() => setSelectedProductId(null)} className="btn-secondary text-xs">
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
