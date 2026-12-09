import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Plus, Check } from 'lucide-react';

export default function SearchableSelect({
  options = [], // [{ value, label, sublabel }]
  value,
  onChange,
  placeholder = 'Search or select...',
  onAddNew = null,
  addNewLabel = '+ Add New',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selected = options.find((o) => o.value === value);
  const filtered = options.filter((o) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      o.label.toLowerCase().includes(q) ||
      String(o.value).toLowerCase().includes(q) ||
      (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  });

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="input-field text-xs flex items-center justify-between gap-2 text-left"
      >
        <span className={`truncate ${selected ? 'text-ink font-medium' : 'text-ink-muted'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-ink-muted shrink-0" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full bg-white rounded-2xl border border-border shadow-xl overflow-hidden">
          <div className="p-2 border-b border-border bg-canvas-light flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-ink-muted shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to search..."
              className="w-full bg-transparent text-xs outline-none placeholder:text-ink-muted"
              autoFocus
            />
          </div>

          <div className="max-h-52 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-xs text-ink-muted text-center">No matching records</div>
            ) : (
              filtered.map((opt) => {
                const isSel = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                      opt.disabled
                        ? 'opacity-40 cursor-not-allowed'
                        : isSel
                        ? 'bg-status-blue-bg text-accent font-semibold'
                        : 'hover:bg-canvas-light text-ink'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.sublabel && <div className="text-[10px] text-ink-muted truncate">{opt.sublabel}</div>}
                    </div>
                    {isSel && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          {onAddNew && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setQuery('');
                onAddNew();
              }}
              className="w-full px-3 py-2.5 border-t border-border bg-status-blue-bg/50 hover:bg-status-blue-bg text-xs font-semibold text-accent flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{addNewLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
