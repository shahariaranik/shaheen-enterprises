import React, { useState } from 'react';
import { CheckCircle2, FileText, Building2, Send } from 'lucide-react';

export default function QuoteFormPage({ payload }) {
  const {
    rfqId = 'PREVIEW',
    title = 'Quotation Request — Shaheen Enterprises',
    supplierName = 'Supplier Partner',
    message = '',
    items = [],
    formFields = ['Unit Price (৳)', 'Lead Time (Days)', 'Credit Days', 'Warranty Period'],
  } = payload || {};

  const [prices, setPrices] = useState({});
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const subtotal = items.reduce((sum, it, idx) => sum + Number(it.qty || 1) * Number(prices[idx] || 0), 0);

  return (
    <div className="min-h-screen bg-canvas py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Google-Form-style Top Accent Header Card */}
        <div className="bg-white rounded-3xl border border-border overflow-hidden shadow-sm">
          <div className="h-3 bg-accent w-full" />
          <div className="p-6 sm:p-8 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent">
                <Building2 className="w-4 h-4" />
                <span>Shaheen Enterprises · Vendor Quotation Portal</span>
              </div>
              <span className="pill-blue">{rfqId}</span>
            </div>
            <h1 className="text-2xl font-bold text-ink">{title}</h1>
            <div className="text-xs text-ink-muted">
              Prepared for: <strong className="text-ink-secondary">{supplierName}</strong>
            </div>

            {message && (
              <div className="mt-3 p-4 rounded-2xl bg-canvas-light border border-border text-sm text-ink-secondary whitespace-pre-line leading-relaxed">
                {message}
              </div>
            )}
          </div>
        </div>

        {submitted ? (
          <div className="bg-white rounded-3xl border border-border p-8 text-center space-y-3 shadow-sm">
            <CheckCircle2 className="w-12 h-12 text-status-green mx-auto" />
            <h2 className="text-xl font-bold text-ink">Quotation Submitted</h2>
            <p className="text-sm text-ink-muted max-w-md mx-auto">
              Thank you, {supplierName}. Your quotation (Est. Subtotal: ৳{subtotal.toLocaleString('en-IN')}) has been formatted for side-by-side comparison in Shaheen Enterprises ERP.
            </p>
            <button onClick={() => setSubmitted(false)} className="btn-secondary text-xs mt-2">
              Edit Response
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
            className="space-y-4"
          >
            {/* Requested Products Pricing Card */}
            <div className="bg-white rounded-3xl border border-border p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-accent" />
                <h2 className="text-sm font-bold text-ink">1. Requested Products &amp; Unit Pricing</h2>
              </div>
              <div className="space-y-3">
                {items.map((it, idx) => (
                  <div key={it.itemId || idx} className="p-4 rounded-2xl bg-canvas-light border border-border flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-ink">{it.description}</div>
                      <div className="text-xs text-ink-muted">Requested Quantity: <strong>{it.qty}</strong></div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-ink-secondary">Unit Price (৳):</span>
                      <input
                        type="number"
                        min={1}
                        required
                        value={prices[idx] ?? ''}
                        onChange={(e) => setPrices({ ...prices, [idx]: e.target.value })}
                        placeholder="Enter ৳ price"
                        className="input-field w-36 text-sm text-right"
                      />
                    </div>
                  </div>
                ))}
              </div>
              {subtotal > 0 && (
                <div className="pt-2 border-t border-border flex justify-between text-sm font-bold">
                  <span className="text-ink-secondary">Estimated Subtotal (Excl. VAT)</span>
                  <span className="text-ink">৳{subtotal.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>

            {/* Dynamic Commercial & Custom Form Questions */}
            <div className="bg-white rounded-3xl border border-border p-6 space-y-4 shadow-sm">
              <h2 className="text-sm font-bold text-ink">2. Commercial Terms &amp; Form Questions</h2>
              <div className="space-y-3">
                {formFields
                  .filter((f) => f !== 'Unit Price (৳)')
                  .map((field) => (
                    <div key={field} className="p-4 rounded-2xl bg-canvas-light border border-border space-y-1.5">
                      <label className="block text-xs font-semibold text-ink">
                        {field} <span className="text-status-red">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={answers[field] || ''}
                        onChange={(e) => setAnswers({ ...answers, [field]: e.target.value })}
                        placeholder={`Enter ${field}...`}
                        className="input-field text-sm"
                      />
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex items-center justify-between px-1">
              <span className="text-xs text-ink-muted">Shaheen Enterprises · Secure Vendor Link</span>
              <button type="submit" className="btn-primary px-6 py-2.5 text-sm inline-flex items-center gap-2">
                <Send className="w-4 h-4" /> Submit Quotation
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
