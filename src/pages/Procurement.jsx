import React, { useState } from 'react';
import {
  Search,
  Plus,
  Truck,
  Star,
  MessageSquare,
  CheckCircle2,
  X,
  Ship,
  Landmark,
  ArrowLeft,
  ArrowRight,
  Edit3,
  Trash2,
  Mail,
  Send,
  Link2,
  Copy,
  ExternalLink,
  History,
  Tag,
  Upload,
  Check,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { useStore } from '../store';
import SearchableSelect from '../components/SearchableSelect';

const DEFAULT_FORM_FIELDS = [
  'Unit Price (৳)',
  'Lead Time (Days)',
  'Credit Days',
  'Warranty Period',
  'Brand / Country of Origin',
  'Delivery / Freight Charge (৳)',
];

const BRAND_COLORS = ['#2563EB', '#0284C7', '#059669', '#7C3AED', '#DC2626', '#D97706', '#EA580C', '#0891B2'];

export default function Procurement() {
  const {
    suppliers,
    supplierTypes,
    rfqs,
    purchaseOrders,
    products,
    projects,
    bankAccounts,
    cashInHand,
    warehouses,
    lcRecords,
    messageTemplates,
    currentUser,
    addMessageTemplate,
    addSupplierType,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addProduct,
    createRfq,
    addQuote,
    moveQuoteToPo,
    requestQuoteRevision,
    acceptQuoteAndImport,
    createDirectPo,
    receiveStock,
    confirmPoBuyAndAddStock,
    attachLcDocToPo,
    removeLcDocFromPo,
    paySupplier,
    updateSupplierWhatsapp,
    attachLcToPo,
    createLc,
    updateLcStage,
    updateLcDetails,
    toggleLcDoc,
    settleLc,
    requestConfirm,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState('suppliers'); // suppliers | requests | pos | lc
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedSupplierIds, setSelectedSupplierIds] = useState([]);

  // Add new supplier type inline
  const [showAddType, setShowAddType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');

  // Supplier Add / Edit Modal (with logo & multi-types)
  const [supplierFormModal, setSupplierFormModal] = useState(null);
  const [supForm, setSupForm] = useState({
    name: '',
    contact: '',
    phone: '',
    email: '',
    types: ['AC'],
    brandColor: '#2563EB',
    logo: '',
    creditDays: 30,
    creditLimit: 3000000,
    address: 'Dhaka, Bangladesh',
  });

  // Supplier Purchase History & Pay Drawer Modal
  const [historySupplierId, setHistorySupplierId] = useState(null);
  const historySupplier = historySupplierId ? suppliers.find((s) => s.id === historySupplierId) : null;
  const [payAmount, setPayAmount] = useState('');
  const [payBankId, setPayBankId] = useState(bankAccounts[0]?.id || 'BNK-001');
  const [poPayInputs, setPoPayInputs] = useState({});
  const [pendingPayConfirm, setPendingPayConfirm] = useState(null);
  const [showSupplierBank, setShowSupplierBank] = useState(false);
  const canRevealBank = ['MD', 'FIN', 'CASH'].includes(currentUser?.role);

  // Create Direct Purchase Order Modal
  const [showCreatePoModal, setShowCreatePoModal] = useState(false);

  // LC & Import/Export Tracking State
  const [selectedLcId, setSelectedLcId] = useState(null);
  const [lcTradeFilter, setLcTradeFilter] = useState('All');
  const [lcStatusFilter, setLcStatusFilter] = useState('All');
  const [lcSearch, setLcSearch] = useState('');
  const [showNewLcModal, setShowNewLcModal] = useState(false);
  const [newLcForm, setNewLcForm] = useState({
    lcNumber: `LC-2026-00${520 + lcRecords.length}`,
    tradeType: 'Import',
    lcType: 'Sight LC',
    supplierId: suppliers[0]?.id || 'SUP-001',
    poId: '',
    bankId: bankAccounts[0]?.id || 'BNK-001',
    beneficiaryBank: '',
    currency: 'USD',
    fxRate: '120',
    foreignAmount: '25000',
    incoterm: 'CIF Chattogram',
    portOfLoading: 'Shanghai Port, China',
    portOfDischarge: 'Chattogram Sea Port, BD',
    hsCode: '8415.10.90',
    margin: '250000',
    bankCharges: '35000',
    freightCost: '150000',
    insuranceCost: '20000',
    dutyCost: '300000',
    clearingCost: '40000',
    expiryDate: '2027-02-28',
    description: '',
  });
  const [editingLcLogistics, setEditingLcLogistics] = useState(false);
  const [lcLogisticsForm, setLcLogisticsForm] = useState({});
  const [lcSettleBankId, setLcSettleBankId] = useState(bankAccounts[0]?.id || 'BNK-001');
  const [lcSettleAmt, setLcSettleAmt] = useState('');

  // Revise Quotation Request Modal
  const [reviseQuoteModal, setReviseQuoteModal] = useState(null);
  const [reviseChannel, setReviseChannel] = useState('Email');
  const [reviseNote, setReviseNote] = useState('');

  // Confirm Buy & Add to Stock Modal
  const [confirmBuyPoModal, setConfirmBuyPoModal] = useState(null);
  const [confirmBuyPaySource, setConfirmBuyPaySource] = useState('bank');
  const [confirmBuyBankId, setConfirmBuyBankId] = useState(bankAccounts[0]?.id || 'BNK-001');
  const [confirmBuyAmount, setConfirmBuyAmount] = useState('');

  const buildLcFormFromOrder = (poId, baseForm = newLcForm) => {
    const po = poId ? purchaseOrders.find((p) => p.id === poId) : null;
    if (!po) {
      return { ...baseForm, poId: '' };
    }
    const fx = Number(baseForm.fxRate || 120) || 120;
    const itemSummary = (po.items || [])
      .map((it) => {
        const prod = products.find((p) => p.id === it.itemId);
        return `${prod?.name || it.itemId} × ${it.qty}`;
      })
      .join(', ');
    return {
      ...baseForm,
      poId: po.id,
      supplierId: po.supplierId,
      foreignAmount: String(Math.round((po.total || 0) / fx)),
      margin: String(po.lcMargin || Math.round((po.total || 0) * 0.1)),
      freightCost: String(po.freightCost || 0),
      dutyCost: String(po.dutyCost || 0),
      clearingCost: String(po.clearingCost || 0),
      description: `${po.id}: ${itemSummary}`,
    };
  };

  const openNewLcModalForPo = (po = null) => {
    const targetPo =
      po ||
      purchaseOrders.find((p) => !p.lcNumber && !lcRecords.some((l) => l.poId === p.id)) ||
      null;
    const base = {
      ...newLcForm,
      lcNumber: `LC-2026-00${520 + lcRecords.length}`,
    };
    setNewLcForm(targetPo ? buildLcFormFromOrder(targetPo.id, base) : { ...base, poId: '' });
    setShowNewLcModal(true);
  };
  const [poFormSupplierId, setPoFormSupplierId] = useState(suppliers[0]?.id || 'SUP-001');
  const [poFormProjectId, setPoFormProjectId] = useState(projects[0]?.id || '');
  const [poFormDate, setPoFormDate] = useState('2026-11-30');
  const [poFormStatus, setPoFormStatus] = useState('Ordered');
  const [poFormItems, setPoFormItems] = useState([]);
  const [poFormItemId, setPoFormItemId] = useState(products[0]?.id || 'ITM-001');
  const [poFormItemQty, setPoFormItemQty] = useState(1);
  const [poFormItemPrice, setPoFormItemPrice] = useState(String(products[0]?.unitCost || 0));
  const [poFormVatPct, setPoFormVatPct] = useState('7.5');
  const [poFormFreight, setPoFormFreight] = useState('0');
  const [poFormBankId, setPoFormBankId] = useState(bankAccounts[0]?.id || 'BNK-001');
  const [poFormFirstPay, setPoFormFirstPay] = useState('0');

  // New Request / Send Buying Interest Modal
  const [showRfqModal, setShowRfqModal] = useState(false);
  const [rfqTitle, setRfqTitle] = useState('');
  const [rfqProjectId, setRfqProjectId] = useState(projects[0]?.id || 'PRJ-001');
  const [rfqItemId, setRfqItemId] = useState(products[0]?.id || 'ITM-001');
  const [rfqItemQty, setRfqItemQty] = useState(2);
  const [rfqItems, setRfqItems] = useState([]);
  const [rfqSuppliers, setRfqSuppliers] = useState([]);
  const [deliveryChannel, setDeliveryChannel] = useState('Both');
  const [inviteMessage, setInviteMessage] = useState(
    'Assalamu Alaikum,\n\nWe are interested in buying the listed product(s). Please review what we need and submit your best price via your unique link.'
  );
  const [formFields, setFormFields] = useState([
    'Unit Price (৳)',
    'Lead Time (Days)',
    'Credit Days',
    'Warranty Period',
  ]);
  const [customFieldInput, setCustomFieldInput] = useState('');
  const [newTplName, setNewTplName] = useState('');
  const [showSaveTpl, setShowSaveTpl] = useState(false);
  const [showMessagePreview, setShowMessagePreview] = useState(true);
  const [showQuickProd, setShowQuickProd] = useState(false);
  const [quickProdName, setQuickProdName] = useState('');
  const [quickProdUnit, setQuickProdUnit] = useState('Unit');
  const [quickProdCost, setQuickProdCost] = useState('');

  // Active Request selected in Requests Tab
  const [selectedRfqId, setSelectedRfqId] = useState(rfqs[0]?.id || 'RFQ-001');

  // Simulate Supplier Opening Unique Link Modal
  const [linkSimModal, setLinkSimModal] = useState(null);
  const [simPrices, setSimPrices] = useState({});
  const [simLeadDays, setSimLeadDays] = useState(18);
  const [simCreditDays, setSimCreditDays] = useState(30);
  const [simWarranty, setSimWarranty] = useState('2 Years');
  const [simCustomAnswers, setSimCustomAnswers] = useState({});

  // Accept Quote & Convert to Buy Modal (select bank + editable amount)
  const [importModal, setImportModal] = useState(null);
  const [importBankId, setImportBankId] = useState(bankAccounts[0]?.id || 'BNK-001');
  const [importWarehouseId, setImportWarehouseId] = useState(warehouses[0]?.id || 'WH-001');
  const [importPaidAmount, setImportPaidAmount] = useState(0);
  const [importUnitPrices, setImportUnitPrices] = useState({});

  // Receive Stock & LC on PO
  const [receiveQtys, setReceiveQtys] = useState({});
  const [lcPoModal, setLcPoModal] = useState(null);
  const [lcNumber, setLcNumber] = useState('LC-2026-00590');
  const [lcBankId, setLcBankId] = useState('BNK-002');
  const [lcMargin, setLcMargin] = useState(200000);
  const [lcCharges, setLcCharges] = useState(25000);
  const [lcFreight, setLcFreight] = useState(120000);
  const [lcDuty, setLcDuty] = useState(180000);
  const [lcClearing, setLcClearing] = useState(30000);

  const filteredSuppliers = suppliers.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.id.toLowerCase().includes(search.toLowerCase()) ||
      s.contact.toLowerCase().includes(search.toLowerCase());
    const supTypes = s.types || [s.category];
    const matchesType = typeFilter === 'All' || supTypes.includes(typeFilter);
    return matchesSearch && matchesType;
  });

  const getSupplierBoughtItems = (supId) => {
    const supPos = purchaseOrders.filter((po) => po.supplierId === supId);
    const items = supPos.flatMap((po) =>
      po.items.map((it) => {
        const prod = products.find((p) => p.id === it.itemId);
        return {
          poId: po.id,
          date: po.date,
          name: prod?.name || it.itemId,
          qty: it.qty,
          unitPrice: it.unitPrice,
          total: it.qty * it.unitPrice,
          paymentStatus: po.paymentStatus,
        };
      })
    );
    return { pos: supPos, items };
  };

  const renderSupplierLogo = (sup, size = 'md') => {
    const dim = size === 'lg' ? 'w-12 h-12 text-sm' : 'w-11 h-11 text-xs';
    if (sup.logo) {
      return (
        <img
          src={sup.logo}
          alt={sup.name}
          className={`${dim} rounded-2xl object-cover border border-border shrink-0 bg-white`}
        />
      );
    }
    const initials = sup.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    return (
      <div
        className={`${dim} rounded-2xl flex items-center justify-center font-bold text-white shrink-0 shadow-xs`}
        style={{ backgroundColor: sup.brandColor || '#2563EB' }}
      >
        {initials}
      </div>
    );
  };

  const openAddSupplier = () => {
    setSupForm({
      name: '',
      contact: '',
      phone: '+880 17',
      email: '',
      types: typeFilter !== 'All' ? [typeFilter] : ['AC'],
      brandColor: BRAND_COLORS[suppliers.length % BRAND_COLORS.length],
      logo: '',
      creditDays: 30,
      creditLimit: 3000000,
      address: 'Dhaka, Bangladesh',
    });
    setSupplierFormModal({ mode: 'add' });
  };

  const openEditSupplier = (sup) => {
    setSupForm({
      name: sup.name,
      contact: sup.contact,
      phone: sup.phone,
      email: sup.email,
      types: sup.types || [sup.category],
      brandColor: sup.brandColor || '#2563EB',
      logo: sup.logo || '',
      creditDays: sup.creditDays,
      creditLimit: sup.creditLimit,
      address: sup.address,
    });
    setSupplierFormModal({ mode: 'edit', id: sup.id });
  };

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setSupForm((prev) => ({ ...prev, logo: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSaveSupplier = (e) => {
    e.preventDefault();
    if (!supForm.name.trim()) return;
    const payload = {
      ...supForm,
      category: supForm.types[0] || 'General Equipment',
      logo: supForm.logo?.trim() || null,
      creditDays: Number(supForm.creditDays),
      creditLimit: Number(supForm.creditLimit),
    };
    if (supplierFormModal.mode === 'add') {
      addSupplier(payload);
    } else {
      updateSupplier(supplierFormModal.id, payload);
    }
    setSupplierFormModal(null);
  };

  const toggleSupplierSelection = (id) => {
    setSelectedSupplierIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openRfqComposer = (supplierIds) => {
    setRfqSuppliers(supplierIds.length > 0 ? supplierIds : [suppliers[0]?.id].filter(Boolean));
    setShowRfqModal(true);
  };

  const handleAddRfqItem = () => {
    const prod = products.find((p) => p.id === rfqItemId);
    if (!prod || rfqItemQty <= 0) return;
    setRfqItems((prev) => [
      ...prev.filter((i) => i.itemId !== rfqItemId),
      { itemId: prod.id, qty: Number(rfqItemQty), description: prod.name },
    ]);
  };

  const handleCreateRfq = (e) => {
    e.preventDefault();
    const itemsToSubmit =
      rfqItems.length > 0
        ? rfqItems
        : [
            {
              itemId: rfqItemId,
              qty: Number(rfqItemQty),
              description: products.find((p) => p.id === rfqItemId)?.name || '',
            },
          ];
    if (!rfqTitle.trim() || rfqSuppliers.length === 0) return;
    createRfq({
      title: rfqTitle.trim(),
      projectId: null,
      items: itemsToSubmit,
      suppliers: rfqSuppliers,
      deliveryChannel,
      inviteMessage,
      formFields,
    });
    setRfqTitle('');
    setRfqItems([]);
    setShowRfqModal(false);
    setSelectedSupplierIds([]);
    setActiveTab('requests');
  };

  const activeRfq = rfqs.find((r) => r.id === selectedRfqId) || rfqs[0];

  const openLinkSimulator = (rfq, sup) => {
    const defaults = {};
    rfq.items.forEach((it, idx) => {
      const prod = products.find((p) => p.id === it.itemId);
      defaults[idx] = prod?.unitCost || 350000;
    });
    setSimPrices(defaults);
    setSimLeadDays(18);
    setSimCreditDays(sup.creditDays || 30);
    setSimWarranty('2 Years');
    setSimCustomAnswers({});
    setLinkSimModal({ rfq, supplier: sup });
  };

  const handleSubmitSimulatedLinkQuote = (e) => {
    e.preventDefault();
    if (!linkSimModal) return;
    const { rfq, supplier } = linkSimModal;
    const unitPrices = rfq.items.map((_, idx) => Number(simPrices[idx] || 0));
    addQuote(rfq.id, {
      supplierId: supplier.id,
      unitPrices,
      leadDays: Number(simLeadDays),
      creditDays: Number(simCreditDays),
      warranty: simWarranty,
      customAnswers: simCustomAnswers,
      submittedAt: new Date().toISOString(),
      selected: false,
    });
    setLinkSimModal(null);
    setSelectedRfqId(rfq.id);
    setActiveTab('requests');
  };

  const openAcceptImportModal = (rfq, quote) => {
    const priceMap = {};
    let subtotal = 0;
    rfq.items.forEach((it, i) => {
      const p = quote.unitPrices[i] || 0;
      priceMap[i] = p;
      subtotal += it.qty * p;
    });
    const totalWithVat = Math.round(subtotal * 1.075);
    setImportUnitPrices(priceMap);
    setImportPaidAmount(totalWithVat);
    setImportBankId(bankAccounts[0]?.id || 'BNK-001');
    setImportWarehouseId(warehouses[0]?.id || 'WH-001');
    setImportModal({ rfq, quote });
  };

  const handleConfirmAcceptImport = (e) => {
    e.preventDefault();
    if (!importModal) return;
    acceptQuoteAndImport({
      rfqId: importModal.rfq.id,
      supplierId: importModal.quote.supplierId,
      bankId: importBankId,
      paidAmount: Number(importPaidAmount),
      warehouseId: importWarehouseId,
      customPrices: importUnitPrices,
    });
    setImportModal(null);
    setActiveTab('pos');
  };

  const openSupplierDetails = (sup) => {
    setHistorySupplierId(sup.id);
    setShowSupplierBank(false);
    setPayAmount(sup.outstanding > 0 ? String(sup.outstanding) : '');
    const supOrders = purchaseOrders.filter((po) => po.supplierId === sup.id && po.dueAmount > 0);
    const initInputs = {};
    supOrders.forEach((po) => {
      initInputs[po.id] = {
        amount: String(po.dueAmount),
        bankId: bankAccounts[0]?.id || 'BNK-001',
      };
    });
    setPoPayInputs(initInputs);
  };

  const handlePaySupplier = (e) => {
    e.preventDefault();
    const amt = Number(payAmount);
    if (!historySupplier || !amt || amt <= 0) return;
    setPendingPayConfirm({
      supplierId: historySupplier.id,
      supplierName: historySupplier.name,
      amount: amt,
      bankId: payBankId,
      poId: null,
      currentDue: historySupplier.outstanding,
    });
  };

  const handlePayOrderDue = (po) => {
    const entry = poPayInputs[po.id] || { amount: String(po.dueAmount), bankId: bankAccounts[0]?.id || 'BNK-001' };
    const amt = Number(entry.amount);
    const sup = suppliers.find((s) => s.id === po.supplierId);
    if (!amt || amt <= 0) return;
    setPendingPayConfirm({
      supplierId: po.supplierId,
      supplierName: sup?.name || po.supplierId,
      amount: amt,
      bankId: entry.bankId,
      poId: po.id,
      currentDue: po.dueAmount,
    });
  };

  const executeConfirmedPayment = () => {
    if (!pendingPayConfirm) return;
    const { supplierId, amount, bankId, poId, currentDue } = pendingPayConfirm;
    paySupplier(supplierId, amount, bankId, poId);
    if (poId) {
      const nextDue = Math.max(0, currentDue - amount);
      setPoPayInputs((prev) => ({
        ...prev,
        [poId]: { ...(prev[poId] || { bankId }), amount: nextDue > 0 ? String(nextDue) : '' },
      }));
    } else {
      const remaining = Math.max(0, currentDue - amount);
      setPayAmount(remaining > 0 ? String(remaining) : '');
    }
    setPendingPayConfirm(null);
  };

  const handleAttachLc = (e) => {
    e.preventDefault();
    if (!lcPoModal) return;
    attachLcToPo(lcPoModal.id, {
      lcNumber,
      bankId: lcBankId,
      margin: lcMargin,
      bankCharges: lcCharges,
      freightCost: lcFreight,
      dutyCost: lcDuty,
      clearingCost: lcClearing,
    });
    setLcPoModal(null);
  };

  const tabs = [
    { key: 'suppliers', label: `Suppliers (${suppliers.length})` },
    { key: 'requests', label: `Requests & Quotes (${rfqs.length})` },
    { key: 'pos', label: `Purchase Orders (${purchaseOrders.length})` },
  ];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-border">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === t.key ? 'bg-ink text-white' : 'text-ink-secondary hover:bg-canvas-light'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedSupplierIds.length > 0 && (
            <button
              onClick={() => openRfqComposer(selectedSupplierIds)}
              className="btn-primary text-xs inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Buying Interest ({selectedSupplierIds.length})</span>
            </button>
          )}
          <button
            onClick={() => openRfqComposer(selectedSupplierIds)}
            className="btn-secondary text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Request</span>
          </button>
        </div>
      </div>

      {/* ═════ TAB 1: SUPPLIER CARDS (LOGO, TYPES, ONGOING DUE, BOUGHT ITEMS, HISTORY) ═════ */}
      {activeTab === 'suppliers' && (
        <div className="space-y-4">
          {/* Search + Type Filter Pills + Add Type + Add Supplier */}
          <div className="card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search supplier name, contact..."
                  className="input-field pl-9 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedSupplierIds.length > 0 && (
                  <button
                    onClick={() => setSelectedSupplierIds([])}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Clear Selection ({selectedSupplierIds.length})
                  </button>
                )}
                <button onClick={openAddSupplier} className="btn-primary text-xs inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" /> Add Supplier
                </button>
              </div>
            </div>

            {/* Filter by Product Type + Add New Type */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mr-1 flex items-center gap-1">
                <Tag className="w-3 h-3" /> Types:
              </span>
              {['All', ...supplierTypes].map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    typeFilter === t
                      ? 'bg-ink text-white border-ink'
                      : 'bg-white text-ink-secondary border-border hover:bg-canvas-light'
                  }`}
                >
                  {t}
                </button>
              ))}
              {!showAddType ? (
                <button
                  onClick={() => setShowAddType(true)}
                  className="px-3 py-1 rounded-full text-xs font-medium border border-dashed border-accent text-accent hover:bg-status-blue-bg"
                >
                  + Add Type
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newTypeName.trim()) {
                      addSupplierType(newTypeName.trim());
                      setTypeFilter(newTypeName.trim());
                      setNewTypeName('');
                    }
                    setShowAddType(false);
                  }}
                  className="inline-flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={newTypeName}
                    onChange={(e) => setNewTypeName(e.target.value)}
                    placeholder="e.g., Valve, Chiller..."
                    className="input-field py-1 px-2.5 text-xs w-36"
                    autoFocus
                  />
                  <button type="submit" className="btn-primary py-1 px-2.5 text-xs">Save</button>
                  <button type="button" onClick={() => setShowAddType(false)} className="text-xs text-ink-muted px-1">×</button>
                </form>
              )}
            </div>
          </div>

          {!historySupplier ? (
            /* Compact Supplier Cards Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredSuppliers.map((sup) => {
                const isSelected = selectedSupplierIds.includes(sup.id);
                const supTypes = sup.types || [sup.category];
                const supOrderCount = purchaseOrders.filter((po) => po.supplierId === sup.id).length;

                return (
                  <div
                    key={sup.id}
                    onClick={() => openSupplierDetails(sup)}
                    className={`card p-4 flex flex-col justify-between space-y-3 transition-all cursor-pointer ${
                      isSelected ? 'border-accent ring-2 ring-accent/20 bg-status-blue-bg/15' : 'hover:border-accent/50 hover:shadow-sm'
                    }`}
                  >
                    <div className="space-y-2.5">
                      {/* Top Row: Logo + Name + Select Checkbox */}
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {renderSupplierLogo(sup)}
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-ink truncate">{sup.name}</h3>
                            <div className="text-[11px] text-ink-muted truncate">
                              {sup.id} · {sup.contact}
                            </div>
                            <div className="text-[11px] text-ink-muted truncate">{sup.phone}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSupplierSelection(sup.id);
                          }}
                          title="Select to send buying interest"
                          className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-accent border-accent text-white'
                              : 'bg-white border-border text-transparent hover:border-accent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Type Pills */}
                      <div className="flex flex-wrap gap-1">
                        {supTypes.map((t) => (
                          <span key={t} className="pill-blue text-[10px]">
                            {t}
                          </span>
                        ))}
                        <span className="pill-gray text-[10px]">
                          <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" /> {sup.rating}
                        </span>
                      </div>

                      {/* Compact Ongoing Due */}
                      <div className="px-3 py-2 rounded-xl bg-canvas-light border border-border flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                            Ongoing Due · {supOrderCount} PO{supOrderCount !== 1 ? 's' : ''}
                          </div>
                          <div className={`text-sm font-bold ${sup.outstanding > 0 ? 'text-status-red' : 'text-status-green'}`}>
                            ৳{sup.outstanding.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-accent inline-flex items-center gap-0.5">
                          View &amp; Pay <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>

                    {/* Compact Footer Actions */}
                    <div
                      className="pt-2.5 border-t border-border flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => openRfqComposer([sup.id])}
                        className="flex-1 btn-secondary py-1 px-2.5 text-xs text-accent border-blue-200 bg-status-blue-bg/40 hover:bg-status-blue-bg inline-flex items-center justify-center gap-1"
                      >
                        <Send className="w-3 h-3" /> Send Interest
                      </button>
                      <button
                        onClick={() => openEditSupplier(sup)}
                        className="p-1.5 rounded-xl border border-border bg-white text-ink-secondary hover:bg-canvas-light"
                        title="Edit Supplier & Logo"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          requestConfirm({
                            title: 'Delete Supplier?',
                            message: `Are you sure you want to remove "${sup.name}" (${sup.id}) from your supplier list?`,
                            confirmLabel: 'Yes, Delete Supplier',
                            onConfirm: () => deleteSupplier(sup.id),
                          })
                        }
                        className="p-1.5 rounded-xl border border-border bg-white text-status-red hover:bg-status-red-bg"
                        title="Remove Supplier"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (() => {
            /* Full-Screen Supplier Details, Bought Items & Per-Order Due Management */
            const supOrders = purchaseOrders.filter((po) => po.supplierId === historySupplier.id);
            const totalBilled = supOrders.reduce((sum, po) => sum + (po.total || 0), 0);
            const totalOrderPaid = supOrders.reduce((sum, po) => sum + (po.paidAmount || 0), 0);
            const totalOrderDue = supOrders.reduce((sum, po) => sum + (po.dueAmount || 0), 0);
            const { items: boughtItems } = getSupplierBoughtItems(historySupplier.id);

            return (
              <div className="space-y-4">
                {/* Top Navigation Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setHistorySupplierId(null)}
                    className="btn-secondary text-xs inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to All Suppliers
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={historySupplier.id}
                      onChange={(e) => {
                        const next = suppliers.find((s) => s.id === e.target.value);
                        if (next) openSupplierDetails(next);
                      }}
                      className="input-field w-64 text-xs"
                    >
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.id} — {s.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => openRfqComposer([historySupplier.id])}
                      className="btn-secondary text-xs inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" /> Send Interest
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditSupplier(historySupplier)}
                      className="btn-secondary text-xs inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Supplier
                    </button>
                  </div>
                </div>

                {/* Supplier Profile + Financial Summary Card */}
                <div className="card space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-border">
                    <div className="flex items-center gap-3.5">
                      {renderSupplierLogo(historySupplier)}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-lg font-bold text-ink">{historySupplier.name}</h2>
                          <span className="pill-blue text-xs">{historySupplier.id}</span>
                          <span className="pill-gray text-xs">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> {historySupplier.rating}
                          </span>
                        </div>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {historySupplier.category} · {historySupplier.address}
                        </p>
                        <p className="text-xs text-ink-secondary mt-0.5">
                          Contact: <strong>{historySupplier.contact}</strong> · {historySupplier.phone} · {historySupplier.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(historySupplier.types || [historySupplier.category]).map((t) => (
                        <span key={t} className="pill-blue text-xs">{t}</span>
                      ))}
                    </div>
                  </div>

                  {/* 4 Financial KPIs */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-2xl bg-canvas-light border border-border">
                      <div className="section-label">Total Orders</div>
                      <div className="text-lg font-bold text-ink mt-1">{supOrders.length} POs</div>
                      <div className="text-[11px] text-ink-muted">Credit: {historySupplier.creditDays} days</div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-canvas-light border border-border">
                      <div className="section-label">Total Billed (POs)</div>
                      <div className="text-lg font-bold text-ink mt-1">৳{totalBilled.toLocaleString('en-IN')}</div>
                      <div className="text-[11px] text-ink-muted">Credit Limit: ৳{(historySupplier.creditLimit || 0).toLocaleString('en-IN')}</div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-canvas-light border border-border">
                      <div className="section-label">Paid on Orders</div>
                      <div className="text-lg font-bold text-status-green mt-1">৳{totalOrderPaid.toLocaleString('en-IN')}</div>
                      <div className="text-[11px] text-ink-muted">Order Due: ৳{totalOrderDue.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-canvas-light border border-border">
                      <div className="section-label">Total Ongoing Due</div>
                      <div className={`text-lg font-bold mt-1 ${historySupplier.outstanding > 0 ? 'text-status-red' : 'text-status-green'}`}>
                        ৳{historySupplier.outstanding.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-ink-muted">{historySupplier.whatsappStatus}</div>
                    </div>
                  </div>

                  {/* Supplier Bank Details (Masked — Revealable Only by Accounts & MD) */}
                  {(() => {
                    const bd = historySupplier.bankDetails || {};
                    const isRevealed = canRevealBank && showSupplierBank;
                    const maskStr = (val) => {
                      if (!val) return 'Not Provided';
                      const s = String(val);
                      return s.length > 4 ? `•••• •••• ${s.slice(-4)}` : '••••';
                    };
                    return (
                      <div className="p-4 rounded-2xl bg-canvas-light border border-border space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Landmark className="w-4 h-4 text-accent" />
                            <span className="text-xs font-bold text-ink">Supplier Bank Details</span>
                            <span className="pill-gray text-[10px] inline-flex items-center gap-1">
                              <Lock className="w-2.5 h-2.5" /> Accounts &amp; MD Only
                            </span>
                          </div>
                          {canRevealBank ? (
                            <button
                              type="button"
                              onClick={() => setShowSupplierBank((prev) => !prev)}
                              className="btn-secondary py-1 px-2.5 text-[11px] inline-flex items-center gap-1"
                            >
                              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              {isRevealed ? 'Hide Details' : 'View Bank Details'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-ink-muted italic">
                              Masked (Restricted to Accounts &amp; MD)
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                          <div>
                            <div className="text-[10px] text-ink-muted">Bank Name</div>
                            <div className="font-semibold text-ink">{bd.bankName || 'Not Provided'}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-ink-muted">Account Title</div>
                            <div className="font-semibold text-ink">{bd.accountName || historySupplier.name}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-ink-muted">Account No.</div>
                            <div className="font-mono font-bold text-ink">
                              {isRevealed ? bd.accountNo || 'Not Provided' : maskStr(bd.accountNo)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-ink-muted">Branch</div>
                            <div className="font-medium text-ink">{bd.branch || '—'}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-ink-muted">Routing No.</div>
                            <div className="font-mono font-semibold text-ink">
                              {isRevealed ? bd.routingNo || '—' : maskStr(bd.routingNo)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Main 2-Column Content: Orders & Due (Left 8 cols) + Bought From Them & General Pay (Right 4 cols) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left: Purchase Orders & Per-Order Due Clearing */}
                    <div className="lg:col-span-8 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-bold text-ink">
                          Purchase Orders &amp; Due Per Order ({supOrders.length})
                        </div>
                        <span className="text-[11px] text-ink-muted">Type an amount &amp; select a bank to clear each order&apos;s due</span>
                      </div>

                      {supOrders.length === 0 ? (
                        <div className="p-6 rounded-2xl bg-canvas-light text-xs text-ink-muted text-center border border-border">
                          No purchase orders recorded for this supplier yet.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {supOrders.map((po) => {
                            const entry = poPayInputs[po.id] || {
                              amount: po.dueAmount > 0 ? String(po.dueAmount) : '',
                              bankId: bankAccounts[0]?.id || 'BNK-001',
                            };
                            return (
                              <div key={po.id} className="p-4 rounded-2xl bg-canvas-light border border-border space-y-3">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                  <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-sm font-bold text-ink">{po.id}</span>
                                      <span className={po.status === 'Fully Received' ? 'pill-green' : po.status === 'Partially Received' ? 'pill-amber' : 'pill-blue'}>
                                        {po.status}
                                      </span>
                                      <span className={po.paymentStatus === 'Paid' ? 'pill-green' : po.paymentStatus === 'Partial' ? 'pill-amber' : 'pill-red'}>
                                        {po.paymentStatus}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-ink-muted mt-1">
                                      Order Date: {new Date(po.date).toLocaleDateString()} · {po.items.length} line item(s)
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-5 text-right text-xs">
                                    <div>
                                      <div className="text-[10px] text-ink-muted">Order Total</div>
                                      <div className="font-bold text-ink">৳{po.total.toLocaleString('en-IN')}</div>
                                    </div>
                                    <div>
                                      <div className="text-[10px] text-ink-muted">Paid</div>
                                      <div className="font-bold text-status-green">৳{po.paidAmount.toLocaleString('en-IN')}</div>
                                    </div>
                                    <div>
                                      <div className="text-[10px] text-ink-muted">Order Due</div>
                                      <div className={`text-sm font-bold ${po.dueAmount > 0 ? 'text-status-red' : 'text-status-green'}`}>
                                        ৳{po.dueAmount.toLocaleString('en-IN')}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Items in this order */}
                                <div className="flex flex-wrap gap-1.5">
                                  {po.items.map((it, idx) => {
                                    const prod = products.find((p) => p.id === it.itemId);
                                    return (
                                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-white border border-border text-[11px] text-ink-secondary">
                                        {it.qty}× {prod?.name || it.itemId} (@ ৳{it.unitPrice.toLocaleString('en-IN')})
                                      </span>
                                    );
                                  })}
                                </div>

                                {/* Clear Order Due From Bank */}
                                {po.dueAmount > 0 && (
                                  <div className="pt-2.5 border-t border-border/70 flex flex-wrap items-center gap-2">
                                    <select
                                      value={entry.bankId}
                                      onChange={(e) =>
                                        setPoPayInputs((prev) => ({
                                          ...prev,
                                          [po.id]: { ...entry, bankId: e.target.value },
                                        }))
                                      }
                                      className="input-field text-xs flex-1 min-w-[200px]"
                                    >
                                      {bankAccounts.map((b) => (
                                        <option key={b.id} value={b.id}>
                                          {b.id} — {b.name.split('—')[0]} (৳{b.balance.toLocaleString('en-IN')})
                                        </option>
                                      ))}
                                    </select>
                                    <input
                                      type="number"
                                      min={1}
                                      max={po.dueAmount}
                                      value={entry.amount}
                                      onChange={(e) =>
                                        setPoPayInputs((prev) => ({
                                          ...prev,
                                          [po.id]: { ...entry, amount: e.target.value },
                                        }))
                                      }
                                      placeholder="Amount to clear"
                                      className="input-field text-xs w-36"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handlePayOrderDue(po)}
                                      className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1 shrink-0"
                                    >
                                      <Landmark className="w-3.5 h-3.5" /> Clear Due
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Right: Bought From Them + General Bank Payment */}
                    <div className="lg:col-span-4 space-y-4">
                      <div className="p-4 rounded-2xl bg-canvas-light border border-border space-y-2.5">
                        <div className="text-xs font-bold text-ink">
                          Bought From Them ({boughtItems.length} items)
                        </div>
                        {boughtItems.length === 0 ? (
                          <div className="text-xs text-ink-muted italic py-2">No items purchased yet.</div>
                        ) : (
                          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                            {boughtItems.map((item, i) => (
                              <div key={i} className="p-2.5 rounded-xl bg-white border border-border flex items-center justify-between text-xs">
                                <div className="min-w-0 pr-2">
                                  <div className="font-semibold text-ink truncate">{item.qty}× {item.name}</div>
                                  <div className="text-[11px] text-ink-muted">
                                    {item.poId} · ৳{item.unitPrice.toLocaleString('en-IN')}/u
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="font-bold text-ink">৳{item.total.toLocaleString('en-IN')}</div>
                                  <span className={item.paymentStatus === 'Paid' ? 'pill-green text-[10px]' : 'pill-amber text-[10px]'}>
                                    {item.paymentStatus}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <form onSubmit={handlePaySupplier} className="p-4 rounded-2xl bg-canvas-light border border-border space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-ink">Pay General Supplier Due</span>
                          <span className="font-bold text-status-red">৳{historySupplier.outstanding.toLocaleString('en-IN')}</span>
                        </div>
                        <select value={payBankId} onChange={(e) => setPayBankId(e.target.value)} className="input-field text-xs w-full">
                          {bankAccounts.map((b) => (
                            <option key={b.id} value={b.id}>{b.id} — {b.name.split('—')[0]} (৳{b.balance.toLocaleString('en-IN')})</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={historySupplier.outstanding || undefined}
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          placeholder="Enter amount (৳)"
                          className="input-field text-xs w-full"
                          disabled={historySupplier.outstanding <= 0}
                          required
                        />
                        <button
                          type="submit"
                          disabled={historySupplier.outstanding <= 0}
                          className="btn-primary text-xs w-full inline-flex items-center justify-center gap-1 disabled:opacity-50"
                        >
                          <Landmark className="w-3.5 h-3.5" /> Pay From Bank
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ═════ TAB 2: REQUESTS SECTION (MAKE NEW, SEE OLD, SEE WHO QUOTED, ACCEPT & BUY WITH BANK) ═════ */}
      {activeTab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: List of New & Old Requests */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">All Buying Requests ({rfqs.length})</h3>
              <button onClick={() => openRfqComposer(selectedSupplierIds)} className="btn-primary py-1.5 px-3 text-xs inline-flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> New Request
              </button>
            </div>

            <div className="space-y-2.5">
              {rfqs.map((r) => {
                const isSelected = activeRfq?.id === r.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedRfqId(r.id)}
                    className={`card cursor-pointer transition-all space-y-2 ${
                      isSelected ? 'border-accent ring-2 ring-accent/20' : 'hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-accent">{r.id}</span>
                      <span
                        className={
                          r.status === 'Converted to PO'
                            ? 'pill-green'
                            : r.status === 'Awaiting Quotes'
                            ? 'pill-amber'
                            : 'pill-gray'
                        }
                      >
                        {r.status}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-ink">{r.title}</div>
                    <div className="text-xs text-ink-muted">
                      {r.items.map((it) => `${it.qty}× ${it.description}`).join(', ')}
                    </div>
                    <div className="pt-2 border-t border-border flex items-center justify-between text-[11px] text-ink-secondary">
                      <span>{new Date(r.date).toLocaleDateString()}</span>
                      <span className="font-semibold text-ink">
                        {r.quotes.length} / {r.suppliers.length} companies quoted
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Request Details, Unique Links, Quotations Received, Accept & Buy */}
          <div className="lg:col-span-7 space-y-4">
            {activeRfq && (
              <>
                <div className="card space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="pill-blue">{activeRfq.id}</span>
                        {activeRfq.deliveryChannel && <span className="pill-gray">{activeRfq.deliveryChannel}</span>}
                      </div>
                      <h3 className="text-lg font-bold text-ink mt-1">{activeRfq.title}</h3>
                      <p className="text-xs text-ink-muted">Project: {activeRfq.projectId}</p>
                    </div>
                    <span className={activeRfq.status === 'Converted to PO' ? 'pill-green' : 'pill-amber'}>
                      {activeRfq.status}
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-canvas-light border border-border">
                    <div className="section-label mb-1.5">Products Requested</div>
                    <div className="flex flex-wrap gap-2">
                      {activeRfq.items.map((it) => (
                        <span key={it.itemId} className="px-3 py-1 rounded-xl bg-white border border-border text-xs font-semibold text-ink">
                          {it.qty}× {it.description}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Side-by-Side Supplier Quote Comparison */}
                {activeRfq.quotes.length > 0 && (() => {
                  const quoteTotals = activeRfq.quotes.map((q) => {
                    const sub = activeRfq.items.reduce((sum, it, idx) => sum + it.qty * (q.unitPrices[idx] || 0), 0);
                    return { supplierId: q.supplierId, subtotal: sub, totalVat: Math.round(sub * 1.075) };
                  });
                  const minTotal = Math.min(...quoteTotals.map((t) => t.totalVat));
                  return (
                    <div className="card space-y-3 border-blue-200">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-ink">Side-by-Side Supplier Quote Comparison</h4>
                          <p className="text-[11px] text-ink-muted">Compare submitted prices, lead time, credit terms &amp; form responses to pick the best supplier.</p>
                        </div>
                        <span className="pill-blue">{activeRfq.quotes.length} Quotes Submitted</span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr>
                              <th className="table-header min-w-[160px]">Comparison Criteria</th>
                              {activeRfq.quotes.map((q) => {
                                const sup = suppliers.find((s) => s.id === q.supplierId);
                                const qTot = quoteTotals.find((t) => t.supplierId === q.supplierId)?.totalVat || 0;
                                const isBest = qTot === minTotal;
                                return (
                                  <th key={q.supplierId} className="table-header min-w-[170px] text-left">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-bold text-ink">{sup?.name || q.supplierId}</span>
                                      {isBest && <span className="pill-green text-[10px]">Best Price</span>}
                                      {q.selected && <span className="pill-blue text-[10px]">Selected</span>}
                                    </div>
                                  </th>
                                );
                              })}
                            </tr>
                          </thead>
                          <tbody>
                            {activeRfq.items.map((it, idx) => {
                              const prices = activeRfq.quotes.map((q) => q.unitPrices[idx] || 0).filter((p) => p > 0);
                              const minUnit = prices.length ? Math.min(...prices) : 0;
                              return (
                                <tr key={it.itemId}>
                                  <td className="table-cell font-medium text-ink">
                                    {it.qty}× {it.description}
                                  </td>
                                  {activeRfq.quotes.map((q) => {
                                    const up = q.unitPrices[idx] || 0;
                                    const isLowestUnit = up > 0 && up === minUnit && activeRfq.quotes.length > 1;
                                    return (
                                      <td key={q.supplierId} className="table-cell">
                                        <span className={`font-semibold ${isLowestUnit ? 'text-status-green' : 'text-ink'}`}>
                                          ৳{up.toLocaleString('en-IN')}/u
                                        </span>
                                        <div className="text-[10px] text-ink-muted">
                                          Line: ৳{(up * it.qty).toLocaleString('en-IN')}
                                        </div>
                                      </td>
                                    );
                                  })}
                                </tr>
                              );
                            })}

                            <tr className="bg-canvas-light/60">
                              <td className="table-cell font-semibold text-ink-secondary">Subtotal</td>
                              {activeRfq.quotes.map((q) => {
                                const sub = quoteTotals.find((t) => t.supplierId === q.supplierId)?.subtotal || 0;
                                return (
                                  <td key={q.supplierId} className="table-cell font-semibold text-ink">
                                    ৳{sub.toLocaleString('en-IN')}
                                  </td>
                                );
                              })}
                            </tr>

                            <tr className="bg-canvas-light">
                              <td className="table-cell font-bold text-ink">Total incl. VAT (7.5%)</td>
                              {activeRfq.quotes.map((q) => {
                                const tot = quoteTotals.find((t) => t.supplierId === q.supplierId)?.totalVat || 0;
                                const isBest = tot === minTotal;
                                return (
                                  <td key={q.supplierId} className={`table-cell font-bold text-sm ${isBest ? 'text-status-green' : 'text-ink'}`}>
                                    ৳{tot.toLocaleString('en-IN')}
                                  </td>
                                );
                              })}
                            </tr>

                            <tr>
                              <td className="table-cell text-ink-secondary">Lead Time (Days)</td>
                              {activeRfq.quotes.map((q) => (
                                <td key={q.supplierId} className="table-cell font-medium">{q.leadDays} days</td>
                              ))}
                            </tr>

                            <tr>
                              <td className="table-cell text-ink-secondary">Credit Days</td>
                              {activeRfq.quotes.map((q) => (
                                <td key={q.supplierId} className="table-cell font-medium">{q.creditDays} days</td>
                              ))}
                            </tr>

                            <tr>
                              <td className="table-cell text-ink-secondary">Warranty Period</td>
                              {activeRfq.quotes.map((q) => (
                                <td key={q.supplierId} className="table-cell font-medium">{q.warranty || 'Standard'}</td>
                              ))}
                            </tr>

                            <tr>
                              <td className="table-cell font-semibold text-ink">Action</td>
                              {activeRfq.quotes.map((q) => (
                                <td key={q.supplierId} className="table-cell">
                                  {activeRfq.status !== 'Converted to PO' ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const poId = moveQuoteToPo(activeRfq.id, q.supplierId);
                                        if (poId) setActiveTab('pos');
                                      }}
                                      className="btn-primary py-1 px-3 text-[11px] inline-flex items-center gap-1"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Move to PO
                                    </button>
                                  ) : q.selected ? (
                                    <span className="pill-green text-[10px]">Selected → PO Created</span>
                                  ) : (
                                    <span className="text-[11px] text-ink-muted">Not selected</span>
                                  )}
                                </td>
                              ))}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}

                {/* Companies Invited & Quotations Received */}
                <div className="card space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-ink">
                      Companies & Quotations ({activeRfq.quotes.length} Received / {activeRfq.suppliers.length} Invited)
                    </h4>
                  </div>

                  <div className="space-y-3">
                    {activeRfq.suppliers.map((supId) => {
                      const sup = suppliers.find((s) => s.id === supId);
                      const quote = activeRfq.quotes.find((q) => q.supplierId === supId);
                      const linkUrl =
                        activeRfq.supplierLinks?.[supId]?.url ||
                        `https://erp.shaheen.com.bd/quote/${activeRfq.id}/${supId}-LINK`;
                      const subtotal = quote
                        ? activeRfq.items.reduce((sum, it, idx) => sum + it.qty * (quote.unitPrices[idx] || 0), 0)
                        : 0;
                      const totalVat = Math.round(subtotal * 1.075);

                      return (
                        <div
                          key={supId}
                          className={`p-4 rounded-2xl border transition-all space-y-3 ${
                            quote?.selected
                              ? 'border-status-green bg-status-green-bg/30'
                              : quote
                              ? 'border-blue-200 bg-white'
                              : 'border-border bg-canvas-light/60'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              {sup ? renderSupplierLogo(sup) : null}
                              <div>
                                <div className="text-sm font-bold text-ink">{sup?.name || supId}</div>
                                <div className="text-[11px] text-ink-muted">{sup?.phone} · {sup?.email}</div>
                              </div>
                            </div>

                            {quote ? (
                              <div className="text-right">
                                <div className="text-xs text-ink-muted">Quoted Total (incl. VAT)</div>
                                <div className="text-base font-bold text-ink">৳{totalVat.toLocaleString('en-IN')}</div>
                                <div className="text-[11px] text-ink-muted">
                                  {quote.leadDays}d lead · {quote.creditDays}d credit
                                </div>
                              </div>
                            ) : (
                              <span className="pill-amber">Awaiting Price via Link</span>
                            )}
                          </div>

                          {/* Unique Link Bar */}
                          <div className="flex flex-wrap items-center gap-2 bg-canvas-light px-3 py-2 rounded-xl border border-border text-[11px]">
                            <Link2 className="w-3.5 h-3.5 text-accent shrink-0" />
                            <span className="font-mono text-ink-muted truncate flex-1">{linkUrl}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard?.writeText(linkUrl);
                                showToast(`Copied link for ${sup?.name || supId}`, 'info');
                              }}
                              className="text-ink-secondary hover:text-ink font-medium inline-flex items-center gap-1"
                            >
                              <Copy className="w-3 h-3" /> Copy
                            </button>
                            {sup && activeRfq.status !== 'Converted to PO' && (
                              <>
                                <button
                                  onClick={() => openLinkSimulator(activeRfq, sup)}
                                  className="text-accent font-semibold inline-flex items-center gap-1 ml-2"
                                >
                                  <ExternalLink className="w-3 h-3" /> {quote ? 'Edit Quote' : 'Open Link (Simulate)'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReviseChannel('Email');
                                    setReviseNote('Please share a revised quotation with updated unit prices and credit days.');
                                    setReviseQuoteModal({ rfq: activeRfq, supplier: sup });
                                  }}
                                  className="text-amber-700 font-semibold inline-flex items-center gap-1 ml-2 hover:underline"
                                >
                                  <Send className="w-3 h-3" /> Revise Quote Request
                                </button>
                              </>
                            )}
                          </div>

                          {/* Revision Requests Sent to this Vendor */}
                          {(activeRfq.revisionRequests || []).filter((rev) => rev.supplierId === supId).length > 0 && (
                            <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] space-y-1">
                              {(activeRfq.revisionRequests || [])
                                .filter((rev) => rev.supplierId === supId)
                                .map((rev) => (
                                  <div key={rev.id} className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-amber-900">
                                      <strong>Revision Sent ({rev.channel}):</strong> {rev.note}
                                    </span>
                                    <span className="text-ink-muted text-[10px]">
                                      {new Date(rev.sentAt).toLocaleDateString()} · {rev.sentBy}
                                    </span>
                                  </div>
                                ))}
                            </div>
                          )}

                          {/* Itemized Prices & Move to Purchase Order Button */}
                          {quote && (
                            <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap gap-2 text-xs text-ink-secondary">
                                {activeRfq.items.map((it, idx) => (
                                  <span key={it.itemId} className="px-2.5 py-1 rounded-xl bg-canvas-light border border-border">
                                    {it.description}: <strong>৳{(quote.unitPrices[idx] || 0).toLocaleString('en-IN')}/u</strong>
                                  </span>
                                ))}
                              </div>

                              {activeRfq.status !== 'Converted to PO' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const poId = moveQuoteToPo(activeRfq.id, quote.supplierId);
                                    if (poId) setActiveTab('pos');
                                  }}
                                  className="btn-primary py-1.5 px-4 text-xs inline-flex items-center gap-1.5"
                                >
                                  <CheckCircle2 className="w-4 h-4" /> Move to Purchase Order
                                </button>
                              ) : quote.selected ? (
                                <span className="pill-green">Moved to Purchase Order</span>
                              ) : null}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ═════ TAB 3: PURCHASE ORDERS ═════ */}
      {activeTab === 'pos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-ink">Purchase Orders ({purchaseOrders.length})</h3>
              <p className="text-xs text-ink-muted">Create direct POs, assign first bank payment, attach LCs, and receive stock.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPoFormItems([]);
                setPoFormFirstPay('0');
                setShowCreatePoModal(true);
              }}
              className="btn-primary text-xs inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Create Purchase Order
            </button>
          </div>

          {purchaseOrders.map((po) => {
            const sup = suppliers.find((s) => s.id === po.supplierId);
            return (
              <div key={po.id} className="card space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-border">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-ink">{po.id}</span>
                      <span className={po.status === 'Fully Received' ? 'pill-green' : po.status === 'Partially Received' ? 'pill-amber' : 'pill-blue'}>
                        {po.status}
                      </span>
                      <span className={po.paymentStatus === 'Paid' ? 'pill-green' : po.paymentStatus === 'Partial' ? 'pill-amber' : 'pill-red'}>
                        {po.paymentStatus}
                      </span>
                      {po.lcNumber && <span className="pill-blue"><Ship className="w-3 h-3" /> {po.lcNumber}</span>}
                    </div>
                    <div className="text-xs text-ink-muted mt-1">
                      Supplier: <strong className="text-ink-secondary">{sup?.name || po.supplierId}</strong> · {new Date(po.date).toLocaleDateString()} · Credit: <strong className="text-ink-secondary">{po.creditDays || 30}d</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="text-right">
                      <div className="text-xs text-ink-muted">Total incl. VAT</div>
                      <div className="text-lg font-bold text-ink">৳{po.total.toLocaleString('en-IN')}</div>
                      {po.dueAmount > 0 && <div className="text-[11px] text-status-red font-medium">Due: ৳{po.dueAmount.toLocaleString('en-IN')}</div>}
                    </div>
                    <label className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Attach LC Doc
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            attachLcDocToPo(po.id, {
                              name: file.name,
                              size: file.size,
                              type: file.type,
                              dataUrl: typeof reader.result === 'string' ? reader.result : '',
                            });
                          };
                          reader.readAsDataURL(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {po.status !== 'Fully Received' && (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmBuyPaySource('bank');
                          setConfirmBuyBankId(bankAccounts[0]?.id || 'BNK-001');
                          setConfirmBuyAmount(String(po.dueAmount ?? po.total));
                          setConfirmBuyPoModal(po);
                        }}
                        className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Buy &amp; Add Stock
                      </button>
                    )}
                    {po.dueAmount > 0 && (() => {
                      const entry = poPayInputs[po.id] || {
                        amount: String(po.dueAmount),
                        bankId: bankAccounts[0]?.id || 'BNK-001',
                      };
                      return (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            value={entry.bankId}
                            onChange={(e) =>
                              setPoPayInputs((prev) => ({
                                ...prev,
                                [po.id]: { ...entry, bankId: e.target.value },
                              }))
                            }
                            className="input-field text-xs py-1 w-44"
                          >
                            {bankAccounts.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.id} — {b.name.split('—')[0]} (৳{b.balance.toLocaleString('en-IN')})
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            max={po.dueAmount}
                            value={entry.amount}
                            onChange={(e) =>
                              setPoPayInputs((prev) => ({
                                ...prev,
                                [po.id]: { ...entry, amount: e.target.value },
                              }))
                            }
                            className="input-field text-xs py-1 w-28"
                            placeholder="Amount"
                          />
                          <button
                            onClick={() => handlePayOrderDue(po)}
                            className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1"
                          >
                            <Landmark className="w-3.5 h-3.5" /> Clear Due
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="table-header">Product</th>
                        <th className="table-header text-right">Ordered</th>
                        <th className="table-header text-right">Received</th>
                        <th className="table-header text-right">Buying Price (৳)</th>
                        <th className="table-header text-right">Receive Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {po.items.map((it) => {
                        const prod = products.find((p) => p.id === it.itemId);
                        const remaining = it.qty - it.receivedQty;
                        const key = `${po.id}-${it.itemId}`;
                        const qtyVal = receiveQtys[key] ?? remaining;
                        return (
                          <tr key={it.itemId}>
                            <td className="table-cell font-medium text-ink">{prod?.name || it.itemId}</td>
                            <td className="table-cell text-right">{it.qty}</td>
                            <td className="table-cell text-right font-semibold">{it.receivedQty}</td>
                            <td className="table-cell text-right">৳{it.unitPrice.toLocaleString('en-IN')}</td>
                            <td className="table-cell text-right">
                              {remaining > 0 ? (
                                <div className="inline-flex items-center gap-2">
                                  <input
                                    type="number"
                                    min={1}
                                    max={remaining}
                                    value={qtyVal}
                                    onChange={(e) => setReceiveQtys({ ...receiveQtys, [key]: Number(e.target.value) })}
                                    className="w-16 rounded-xl border-border text-xs py-1 px-2 text-right"
                                  />
                                  <button onClick={() => receiveStock(po.id, it.itemId, Number(qtyVal))} className="btn-primary py-1 px-2.5 text-xs inline-flex items-center gap-1">
                                    <Truck className="w-3.5 h-3.5" /> Receive
                                  </button>
                                </div>
                              ) : (
                                <span className="pill-green">In Stock</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Attached LC Documents on PO */}
                {(po.lcDocs || []).length > 0 && (
                  <div className="pt-2 border-t border-border/70 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[11px] font-semibold text-ink-muted">Attached LC Files:</span>
                    {po.lcDocs.map((doc) => (
                      <div key={doc.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-50 border border-blue-200 text-accent text-[11px] font-medium">
                        <FileText className="w-3 h-3" />
                        {doc.dataUrl ? (
                          <a href={doc.dataUrl} download={doc.name} className="hover:underline">
                            {doc.name}
                          </a>
                        ) : (
                          <span>{doc.name}</span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: 'Remove LC Document?',
                              message: `Remove "${doc.name}" from ${po.id}?`,
                              confirmLabel: 'Yes, Remove',
                              onConfirm: () => removeLcDocFromPo(po.id, doc.id),
                            })
                          }
                          className="text-status-red hover:text-red-700 ml-0.5"
                          title="Remove LC Document"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ═════ MODAL: ADD / EDIT SUPPLIER (LOGO + TYPES) ═════ */}
      {supplierFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-lg p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">
                {supplierFormModal.mode === 'add' ? 'Add New Supplier' : `Edit Supplier (${supplierFormModal.id})`}
              </h3>
              <button onClick={() => setSupplierFormModal(null)} className="p-1.5 rounded-xl hover:bg-canvas-light"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveSupplier} className="space-y-3.5">
              {/* Logo Picker */}
              <div className="p-3.5 rounded-2xl bg-canvas-light border border-border flex items-center gap-4">
                {renderSupplierLogo({ name: supForm.name || 'SE', logo: supForm.logo, brandColor: supForm.brandColor }, 'lg')}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="btn-secondary py-1 px-2.5 text-xs cursor-pointer inline-flex items-center gap-1">
                      <Upload className="w-3 h-3" /> Upload Logo
                      <input type="file" accept="image/*" onChange={handleLogoFileChange} className="hidden" />
                    </label>
                    <input
                      type="url"
                      value={supForm.logo}
                      onChange={(e) => setSupForm({ ...supForm, logo: e.target.value })}
                      placeholder="Or paste logo image URL..."
                      className="input-field py-1 px-2.5 text-xs flex-1"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-ink-muted mr-1">Badge Color:</span>
                    {BRAND_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSupForm({ ...supForm, brandColor: c })}
                        className={`w-5 h-5 rounded-full border-2 ${supForm.brandColor === c ? 'border-ink scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs text-ink-secondary mb-1">Supplier Name</label>
                <input type="text" value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} className="input-field text-xs" required />
              </div>

              {/* Types Multi-select */}
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Supplier Product Types (e.g., AC, PVC Pipe)</label>
                <div className="flex flex-wrap gap-1.5">
                  {supplierTypes.map((t) => {
                    const active = supForm.types.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() =>
                          setSupForm({
                            ...supForm,
                            types: active ? supForm.types.filter((x) => x !== t) : [...supForm.types, t],
                          })
                        }
                        className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                          active ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                        }`}
                      >
                        {active ? '✓ ' : ''}{t}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Contact Person</label>
                  <input type="text" value={supForm.contact} onChange={(e) => setSupForm({ ...supForm, contact: e.target.value })} className="input-field text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Phone / WhatsApp</label>
                  <input type="text" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="input-field text-xs" required />
                </div>
                <div>
                  <label className="block text-xs text-ink-secondary mb-1">Email</label>
                  <input type="email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} className="input-field text-xs" required />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSupplierFormModal(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Save Supplier</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════ MODAL: CREATE DIRECT PURCHASE ORDER ═════ */}
      {showCreatePoModal && (() => {
        const subtotal = poFormItems.reduce((sum, it) => sum + Number(it.qty || 0) * Number(it.unitPrice || 0), 0);
        const vatRate = Number(poFormVatPct || 0) / 100;
        const vatAmount = Math.round(subtotal * vatRate);
        const freight = Number(poFormFreight || 0);
        const grandTotal = subtotal + vatAmount + freight;
        const firstPay = Math.max(0, Math.min(grandTotal, Number(poFormFirstPay || 0)));
        const remDue = Math.max(0, grandTotal - firstPay);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-3xl border border-border w-full max-w-2xl p-6 space-y-4 shadow-xl max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-ink">Create Direct Purchase Order</h3>
                  <p className="text-xs text-ink-muted">Select supplier, products, unit prices, and assign bank for first payment.</p>
                </div>
                <button onClick={() => setShowCreatePoModal(false)} className="p-1.5 rounded-xl hover:bg-canvas-light">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (poFormItems.length === 0) {
                    showToast('Please add at least one product to the Purchase Order', 'error');
                    return;
                  }
                  createDirectPo({
                    supplierId: poFormSupplierId,
                    projectId: poFormProjectId || null,
                    date: poFormDate,
                    status: poFormStatus,
                    items: poFormItems,
                    vatRate,
                    freightCost: freight,
                    bankId: poFormBankId,
                    firstPaidAmount: firstPay,
                  });
                  setShowCreatePoModal(false);
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Supplier *</label>
                    <SearchableSelect
                      value={poFormSupplierId}
                      onChange={setPoFormSupplierId}
                      placeholder="Select supplier..."
                      options={suppliers.map((s) => ({
                        value: s.id,
                        label: `${s.name} (${s.id})`,
                        sublabel: `${s.category} · Due: ৳${s.outstanding.toLocaleString('en-IN')}`,
                      }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Project (Optional)</label>
                    <SearchableSelect
                      value={poFormProjectId}
                      onChange={setPoFormProjectId}
                      placeholder="Link to project..."
                      options={[
                        { value: '', label: 'General / Warehouse Stock', sublabel: 'No specific project' },
                        ...projects.map((p) => ({
                          value: p.id,
                          label: `${p.id} — ${p.name}`,
                          sublabel: p.location,
                        })),
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Order Date</label>
                    <input type="date" value={poFormDate} onChange={(e) => setPoFormDate(e.target.value)} className="input-field text-xs" required />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Delivery Status</label>
                    <select value={poFormStatus} onChange={(e) => setPoFormStatus(e.target.value)} className="input-field text-xs">
                      <option value="Ordered">Ordered (Pending Delivery)</option>
                      <option value="Partially Received">Partially Received</option>
                      <option value="Fully Received">Fully Received (Add to Stock Now)</option>
                    </select>
                  </div>
                </div>

                {/* Add Products */}
                <div className="p-3.5 rounded-2xl bg-canvas-light border border-border space-y-2.5">
                  <div className="text-xs font-bold text-ink">Products &amp; Buying Prices</div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-6">
                      <SearchableSelect
                        value={poFormItemId}
                        onChange={(val) => {
                          setPoFormItemId(val);
                          const p = products.find((pr) => pr.id === val);
                          if (p) setPoFormItemPrice(String(p.unitCost));
                        }}
                        placeholder="Search product..."
                        options={products.map((p) => ({
                          value: p.id,
                          label: `${p.name} (${p.id})`,
                          sublabel: `Cost: ৳${p.unitCost.toLocaleString('en-IN')}/${p.unit}`,
                        }))}
                      />
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={poFormItemQty}
                      onChange={(e) => setPoFormItemQty(e.target.value)}
                      placeholder="Qty"
                      className="input-field text-xs sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={0}
                      value={poFormItemPrice}
                      onChange={(e) => setPoFormItemPrice(e.target.value)}
                      placeholder="Unit Price (৳)"
                      className="input-field text-xs sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const prod = products.find((p) => p.id === poFormItemId);
                        if (!prod) return;
                        setPoFormItems((prev) => [
                          ...prev,
                          {
                            itemId: prod.id,
                            name: prod.name,
                            qty: Number(poFormItemQty || 1),
                            unitPrice: Number(poFormItemPrice || prod.unitCost || 0),
                          },
                        ]);
                      }}
                      className="btn-secondary text-xs py-1.5 sm:col-span-2"
                    >
                      + Add
                    </button>
                  </div>

                  {poFormItems.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {poFormItems.map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-border text-xs">
                          <span className="font-medium text-ink">
                            {it.qty}× {it.name} @ ৳{Number(it.unitPrice).toLocaleString('en-IN')}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-ink">৳{(it.qty * it.unitPrice).toLocaleString('en-IN')}</span>
                            <button
                              type="button"
                              onClick={() => setPoFormItems((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-status-red hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* VAT, Freight & First Bank Payment */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">VAT (%)</label>
                    <input type="number" step="0.5" min={0} value={poFormVatPct} onChange={(e) => setPoFormVatPct(e.target.value)} className="input-field text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Freight / Delivery Cost (৳)</label>
                    <input type="number" min={0} value={poFormFreight} onChange={(e) => setPoFormFreight(e.target.value)} className="input-field text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Bank for First Payment</label>
                    <select value={poFormBankId} onChange={(e) => setPoFormBankId(e.target.value)} className="input-field text-xs">
                      {bankAccounts.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.id} — {b.name.split('—')[0]} (৳{b.balance.toLocaleString('en-IN')})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs text-ink-secondary">First Payment Amount (৳)</label>
                      {grandTotal > 0 && (
                        <button
                          type="button"
                          onClick={() => setPoFormFirstPay(String(grandTotal))}
                          className="text-[11px] font-semibold text-accent hover:underline"
                        >
                          Pay Full
                        </button>
                      )}
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={grandTotal || undefined}
                      value={poFormFirstPay}
                      onChange={(e) => setPoFormFirstPay(e.target.value)}
                      className="input-field text-xs"
                    />
                  </div>
                </div>

                {/* Summary Box */}
                <div className="p-3.5 rounded-2xl bg-canvas-light border border-border grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="text-[10px] text-ink-muted">Subtotal + VAT + Freight</div>
                    <div className="font-bold text-ink">৳{grandTotal.toLocaleString('en-IN')}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-ink-muted">First Bank Payment</div>
                    <div className="font-bold text-status-green">৳{firstPay.toLocaleString('en-IN')}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-ink-muted">Remaining Due</div>
                    <div className={`font-bold ${remDue > 0 ? 'text-status-red' : 'text-status-green'}`}>
                      ৳{remDue.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-ink-muted">Payment Status</div>
                    <div className="font-bold text-ink">{remDue === 0 && grandTotal > 0 ? 'Paid' : firstPay > 0 ? 'Partial' : 'Unpaid'}</div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-border">
                  <button type="button" onClick={() => setShowCreatePoModal(false)} className="btn-secondary text-xs">Cancel</button>
                  <button type="submit" className="btn-primary text-xs inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Create Purchase Order
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ═════ MODAL: CONFIRM BANK PAYMENT ═════ */}
      {pendingPayConfirm && (() => {
        const bank = bankAccounts.find((b) => b.id === pendingPayConfirm.bankId);
        const afterBalance = (bank?.balance || 0) - pendingPayConfirm.amount;
        const afterDue = Math.max(0, pendingPayConfirm.currentDue - pendingPayConfirm.amount);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
            <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-ink">Confirm Bank Payment</h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Are you sure you want to clear this due from your bank account?
                  </p>
                </div>
                <button onClick={() => setPendingPayConfirm(null)} className="p-1.5 rounded-xl hover:bg-canvas-light">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-canvas-light border border-border space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Supplier</span>
                  <span className="font-bold text-ink">{pendingPayConfirm.supplierName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Reference</span>
                  <span className="font-semibold text-ink">{pendingPayConfirm.poId || 'General Ongoing Due'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Pay From Bank</span>
                  <span className="font-semibold text-ink">{bank ? `${bank.id} — ${bank.name.split('—')[0]}` : pendingPayConfirm.bankId}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-border">
                  <span className="text-ink-muted">Payment Amount</span>
                  <span className="text-base font-bold text-status-red">৳{pendingPayConfirm.amount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[11px] text-ink-muted">
                  <span>Remaining Due After Payment</span>
                  <span className="font-semibold text-ink">৳{afterDue.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[11px] text-ink-muted">
                  <span>Bank Balance After Payment</span>
                  <span className={`font-semibold ${afterBalance < 0 ? 'text-status-red' : 'text-status-green'}`}>
                    ৳{afterBalance.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {afterBalance < 0 && (
                <div className="p-2.5 rounded-xl bg-status-red-bg text-status-red text-xs font-medium">
                  Insufficient balance in {bank?.name || pendingPayConfirm.bankId}. Please choose another bank or lower the amount.
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setPendingPayConfirm(null)} className="btn-secondary text-xs">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={afterBalance < 0}
                  onClick={executeConfirmedPayment}
                  className="btn-primary text-xs inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirm &amp; Pay
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ═════ MODAL: NEW BUYING REQUEST + SHARED LINK ═════ */}
      {showRfqModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-2xl p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">Send Buying Interest & Generate Unique Links</h3>
                <p className="text-xs text-ink-muted">Suppliers open their unique link, see what you want to buy, and submit their price.</p>
              </div>
              <button onClick={() => setShowRfqModal(false)} className="p-1.5 rounded-xl hover:bg-canvas-light"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleCreateRfq} className="space-y-3.5">
              <div>
                <label className="block text-xs text-ink-secondary mb-1">Request Title</label>
                <input type="text" value={rfqTitle} onChange={(e) => setRfqTitle(e.target.value)} placeholder="e.g., 5 Ton AC & PVC Pipe Order" className="input-field text-xs" required />
              </div>

              <div className="p-3.5 rounded-2xl bg-canvas-light border border-border space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-ink">Products You Want to Buy</div>
                  <button
                    type="button"
                    onClick={() => setShowQuickProd(!showQuickProd)}
                    className="text-[11px] font-semibold text-accent hover:underline"
                  >
                    {showQuickProd ? 'Cancel' : '+ Add New Product'}
                  </button>
                </div>
                <div className="flex gap-2 items-start">
                  <div className="flex-1">
                    <SearchableSelect
                      value={rfqItemId}
                      onChange={setRfqItemId}
                      placeholder="Search product..."
                      onAddNew={() => setShowQuickProd(true)}
                      addNewLabel="+ Add New Product"
                      options={products.map((p) => ({
                        value: p.id,
                        label: `${p.name} (${p.id})`,
                        sublabel: `${p.category} · Stock: ${p.stock} ${p.unit}`,
                      }))}
                    />
                  </div>
                  <input type="number" min={1} value={rfqItemQty} onChange={(e) => setRfqItemQty(e.target.value)} className="input-field text-xs w-20" />
                  <button type="button" onClick={handleAddRfqItem} className="btn-secondary text-xs px-3">Add</button>
                </div>

                {showQuickProd && (
                  <div className="p-3 rounded-2xl bg-white border border-blue-200 space-y-2">
                    <div className="text-xs font-bold text-ink">Quick Add Product to Catalog</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={quickProdName}
                        onChange={(e) => setQuickProdName(e.target.value)}
                        placeholder="Product Name *"
                        className="input-field text-xs sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={quickProdUnit}
                        onChange={(e) => setQuickProdUnit(e.target.value)}
                        placeholder="Unit (Unit/Meter/Pcs)"
                        className="input-field text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="number"
                        value={quickProdCost}
                        onChange={(e) => setQuickProdCost(e.target.value)}
                        placeholder="Est. Unit Cost (৳)"
                        className="input-field text-xs w-44"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!quickProdName.trim()) return;
                          const newId = addProduct({
                            name: quickProdName,
                            unit: quickProdUnit || 'Unit',
                            unitCost: Number(quickProdCost || 0),
                            stock: 0,
                          });
                          setRfqItemId(newId);
                          setQuickProdName('');
                          setQuickProdCost('');
                          setShowQuickProd(false);
                        }}
                        className="btn-primary py-1.5 px-3 text-xs"
                      >
                        Save & Select Product
                      </button>
                    </div>
                  </div>
                )}
                {rfqItems.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {rfqItems.map((it) => (
                      <div key={it.itemId} className="text-xs flex justify-between bg-white px-3 py-1.5 rounded-xl border border-border">
                        <span>{it.qty}× {it.description}</span>
                        <button type="button" onClick={() => setRfqItems(rfqItems.filter((x) => x.itemId !== it.itemId))} className="text-status-red">Remove</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'Email', label: 'Email', icon: Mail },
                  { key: 'WhatsApp', label: 'WhatsApp', icon: MessageSquare },
                  { key: 'Both', label: 'Email + WhatsApp', icon: Send },
                ].map((ch) => {
                  const Icon = ch.icon;
                  return (
                    <button
                      key={ch.key}
                      type="button"
                      onClick={() => setDeliveryChannel(ch.key)}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                        deliveryChannel === ch.key ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {ch.label}
                    </button>
                  );
                })}
              </div>

              {/* Message Templates & Custom Message */}
              <div className="p-3.5 rounded-2xl bg-canvas-light border border-border space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-ink">Message Templates &amp; Custom Text</div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSaveTpl(!showSaveTpl)}
                      className="text-[11px] font-semibold text-accent hover:underline"
                    >
                      {showSaveTpl ? 'Cancel' : '+ Save as New Template'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const previewItems =
                          rfqItems.length > 0
                            ? rfqItems
                            : [{ itemId: rfqItemId, qty: rfqItemQty, description: products.find((p) => p.id === rfqItemId)?.name || 'Selected Product' }];
                        const firstSup = suppliers.find((s) => s.id === (rfqSuppliers[0] || suppliers[0]?.id));
                        const payload = {
                          rfqId: 'PREVIEW',
                          title: rfqTitle || 'Quotation Request — Shaheen Enterprises',
                          supplierName: firstSup?.name || 'Supplier Partner',
                          message: inviteMessage,
                          items: previewItems,
                          formFields: DEFAULT_FORM_FIELDS,
                        };
                        const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
                        window.open(`${window.location.origin}/?quotePreview=${encodeURIComponent(encoded)}`, '_blank');
                      }}
                      className="px-3 py-1 rounded-full bg-accent text-white text-[11px] font-semibold hover:bg-blue-700 inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" /> Preview Form (New Tab)
                    </button>
                  </div>
                </div>

                {/* Template Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {messageTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setInviteMessage(tpl.body)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                        inviteMessage === tpl.body
                          ? 'bg-ink text-white border-ink'
                          : 'bg-white text-ink-secondary border-border hover:bg-gray-50'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>

                {showSaveTpl && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTplName}
                      onChange={(e) => setNewTplName(e.target.value)}
                      placeholder="New template name (e.g., HVAC Spare Parts)..."
                      className="input-field text-xs flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newTplName.trim() || !inviteMessage.trim()) return;
                        addMessageTemplate({ name: newTplName, body: inviteMessage });
                        setNewTplName('');
                        setShowSaveTpl(false);
                      }}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      Save Template
                    </button>
                  </div>
                )}

                <textarea
                  rows={3}
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  placeholder="Write your custom message to suppliers..."
                  className="input-field text-xs"
                />
              </div>

              <div>
                <label className="block text-xs text-ink-secondary mb-1">Recipients ({rfqSuppliers.length} selected)</label>
                <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto p-2.5 border border-border rounded-2xl">
                  {suppliers.map((s) => {
                    const checked = rfqSuppliers.includes(s.id);
                    return (
                      <label key={s.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setRfqSuppliers(checked ? rfqSuppliers.filter((x) => x !== s.id) : [...rfqSuppliers, s.id])}
                          className="rounded border-border text-accent"
                        />
                        <span className="truncate">{s.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowRfqModal(false)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs inline-flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" /> Send & Generate Links
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════ MODAL: SIMULATE SUPPLIER SHARED LINK ═════ */}
      {linkSimModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-lg p-6 space-y-4 shadow-xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="pill-blue mb-1">Shared Supplier Link Preview</span>
                <h3 className="text-base font-bold text-ink">{linkSimModal.supplier.name}</h3>
                <p className="text-xs text-ink-muted">Shaheen Enterprises wants to buy the following product(s):</p>
              </div>
              <button onClick={() => setLinkSimModal(null)} className="p-1.5 rounded-xl hover:bg-canvas-light"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSubmitSimulatedLinkQuote} className="space-y-3">
              {linkSimModal.rfq.items.map((it, idx) => (
                <div key={it.itemId} className="p-3 rounded-2xl bg-canvas-light border border-border">
                  <label className="block text-xs font-semibold text-ink mb-1">
                    {it.description} (Qty: {it.qty})
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-ink-muted">Your Unit Price (৳):</span>
                    <input type="number" min={1} value={simPrices[idx] ?? 0} onChange={(e) => setSimPrices({ ...simPrices, [idx]: e.target.value })} className="input-field text-xs flex-1" required />
                  </div>
                </div>
              ))}
              <div className="grid grid-cols-3 gap-2">
                <div><label className="block text-[11px] text-ink-muted mb-1">Lead Days</label><input type="number" value={simLeadDays} onChange={(e) => setSimLeadDays(e.target.value)} className="input-field text-xs" /></div>
                <div><label className="block text-[11px] text-ink-muted mb-1">Credit Days</label><input type="number" value={simCreditDays} onChange={(e) => setSimCreditDays(e.target.value)} className="input-field text-xs" /></div>
                <div><label className="block text-[11px] text-ink-muted mb-1">Warranty</label><input type="text" value={simWarranty} onChange={(e) => setSimWarranty(e.target.value)} className="input-field text-xs" /></div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setLinkSimModal(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Submit Quotation Price</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════ MODAL: ACCEPT & CONVERT TO BUY (SELECT BANK + ADD STOCK) ═════ */}
      {importModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-xl p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="pill-green mb-1">Accept Quotation & Convert to Buy</span>
                <h3 className="text-base font-bold text-ink">
                  Buy from {suppliers.find((s) => s.id === importModal.quote.supplierId)?.name}
                </h3>
                <p className="text-xs text-ink-muted">Choose which bank to deduct from, adjust amount if needed, and add to warehouse stock.</p>
              </div>
              <button onClick={() => setImportModal(null)} className="p-1.5 rounded-xl hover:bg-canvas-light"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleConfirmAcceptImport} className="space-y-4">
              <div className="space-y-2">
                {importModal.rfq.items.map((it, idx) => (
                  <div key={it.itemId} className="p-3 rounded-2xl bg-canvas-light border border-border flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-ink">{it.description}</div>
                      <div className="text-[11px] text-ink-muted">Adding +{it.qty} units to stock</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-ink-muted">Buying ৳:</span>
                      <input
                        type="number"
                        min={1}
                        value={importUnitPrices[idx] ?? 0}
                        onChange={(e) => {
                          const next = { ...importUnitPrices, [idx]: Number(e.target.value) };
                          setImportUnitPrices(next);
                          const sub = importModal.rfq.items.reduce((s, item, i) => s + item.qty * (next[i] ?? 0), 0);
                          setImportPaidAmount(Math.round(sub * 1.075));
                        }}
                        className="input-field w-28 text-xs text-right py-1.5"
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">Deduct From Bank Account</label>
                  <select value={importBankId} onChange={(e) => setImportBankId(e.target.value)} className="input-field text-xs">
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>{b.id} — {b.name.split('—')[0]} (৳{b.balance.toLocaleString('en-IN')})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">Destination Warehouse</label>
                  <select value={importWarehouseId} onChange={(e) => setImportWarehouseId(e.target.value)} className="input-field text-xs">
                    {warehouses.map((w) => <option key={w.id} value={w.id}>{w.id} — {w.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Payment Amount Deducted (৳ Editable)</label>
                <input type="number" min={0} value={importPaidAmount} onChange={(e) => setImportPaidAmount(e.target.value)} className="input-field text-sm font-bold text-ink" required />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setImportModal(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Convert to Buy & Add Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════ MODAL: SEND REVISE QUOTATION REQUEST ═════ */}
      {reviseQuoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">Send Revise Quotation Request</h3>
                <p className="text-xs text-ink-muted">
                  To: <strong>{reviseQuoteModal.supplier?.name}</strong> ({reviseQuoteModal.rfq?.id})
                </p>
              </div>
              <button onClick={() => setReviseQuoteModal(null)} className="p-1 rounded-xl hover:bg-canvas-light">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                requestQuoteRevision(
                  reviseQuoteModal.rfq.id,
                  reviseQuoteModal.supplier.id,
                  reviseNote,
                  reviseChannel
                );
                setReviseQuoteModal(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-ink-secondary mb-1">Delivery Channel</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Email', 'WhatsApp', 'Both'].map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setReviseChannel(ch)}
                      className={`py-2 rounded-xl font-semibold border ${
                        reviseChannel === ch ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-ink-secondary mb-1">Revision Message / Instructions *</label>
                <textarea
                  rows={3}
                  value={reviseNote}
                  onChange={(e) => setReviseNote(e.target.value)}
                  placeholder="e.g., Please revise unit price or offer 45 days credit..."
                  className="input-field text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setReviseQuoteModal(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs inline-flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" /> Send Revise Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════ MODAL: CONFIRM BUY & ADD TO STOCK ═════ */}
      {confirmBuyPoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-3xl border border-border w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">Confirm Buy &amp; Add to Stock — {confirmBuyPoModal.id}</h3>
                <p className="text-xs text-ink-muted">
                  Deducts payment from your selected account and adds all PO items to inventory stock.
                </p>
              </div>
              <button onClick={() => setConfirmBuyPoModal(null)} className="p-1 rounded-xl hover:bg-canvas-light">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                confirmPoBuyAndAddStock(confirmBuyPoModal.id, {
                  paySource: confirmBuyPaySource,
                  bankId: confirmBuyBankId,
                  paidAmount: Number(confirmBuyAmount || 0),
                });
                setConfirmBuyPoModal(null);
              }}
              className="space-y-3 text-xs"
            >
              <div className="p-3 rounded-2xl bg-canvas-light border border-border space-y-1">
                <div className="flex justify-between">
                  <span className="text-ink-muted">PO Total (incl. VAT)</span>
                  <strong className="text-ink">৳{confirmBuyPoModal.total.toLocaleString('en-IN')}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Remaining Due</span>
                  <strong className="text-status-red">৳{confirmBuyPoModal.dueAmount.toLocaleString('en-IN')}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Items to Add to Stock</span>
                  <strong className="text-status-green">{confirmBuyPoModal.items.length} line item(s)</strong>
                </div>
              </div>

              <div>
                <label className="block text-ink-secondary mb-1">Deduct Payment From</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'bank', label: 'Bank Account' },
                    { key: 'cash', label: 'Cash in Hand' },
                  ].map((src) => (
                    <button
                      key={src.key}
                      type="button"
                      onClick={() => setConfirmBuyPaySource(src.key)}
                      className={`py-2 rounded-xl font-semibold border ${
                        confirmBuyPaySource === src.key ? 'bg-ink text-white border-ink' : 'bg-white text-ink-secondary border-border'
                      }`}
                    >
                      {src.label}
                    </button>
                  ))}
                </div>
              </div>

              {confirmBuyPaySource === 'bank' ? (
                <div>
                  <label className="block text-ink-secondary mb-1">Select Bank Account</label>
                  <select
                    value={confirmBuyBankId}
                    onChange={(e) => setConfirmBuyBankId(e.target.value)}
                    className="input-field text-xs"
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} — {b.name.split('—')[0]} (৳{b.balance.toLocaleString('en-IN')})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex justify-between">
                  <span className="text-ink-secondary">Available Cash in Hand</span>
                  <strong className="text-ink">৳{cashInHand.toLocaleString('en-IN')}</strong>
                </div>
              )}

              <div>
                <label className="block text-ink-secondary mb-1">Amount to Deduct Now (৳)</label>
                <input
                  type="number"
                  min={0}
                  max={confirmBuyPoModal.dueAmount}
                  value={confirmBuyAmount}
                  onChange={(e) => setConfirmBuyAmount(e.target.value)}
                  className="input-field text-sm font-bold text-ink"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setConfirmBuyPoModal(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs bg-emerald-600 hover:bg-emerald-700 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Confirm Buy &amp; Add Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
