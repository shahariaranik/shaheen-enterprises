import React, { useState, useEffect, useRef } from 'react';
import { Lock, Smartphone, ArrowRight, Shield, Zap, CheckCircle2, RefreshCw } from 'lucide-react';
import { useStore } from '../store';
import { DEMO_USERS, ROLES } from '../data/seedData';

export default function Login() {
  const {
    loginInput,
    setLoginInput,
    selectedLoginUserId,
    setSelectedLoginUser,
    otpSent,
    sendOtp,
    verifyOtp,
  } = useStore();

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(60);
  const [error, setError] = useState('');
  const inputRefs = useRef([]);

  useEffect(() => {
    if (!otpSent) return;
    setCountdown(60);
    setError('');
    setDigits(['', '', '', '', '', '']);
    setTimeout(() => inputRefs.current[0]?.focus(), 100);
  }, [otpSent]);

  useEffect(() => {
    if (!otpSent || countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [otpSent, countdown]);

  const handleDigitChange = (idx, val) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    setError('');
    if (clean && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
    if (e.key === 'Enter') {
      handleVerify();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 0) {
      e.preventDefault();
      const next = Array.from({ length: 6 }, (_, i) => pasted[i] || '');
      setDigits(next);
      setError('');
      const focusIdx = Math.min(pasted.length, 5);
      inputRefs.current[focusIdx]?.focus();
    }
  };

  const handleSendOtp = (e) => {
    e.preventDefault();
    if (!loginInput.trim()) {
      setError('Please enter Employee ID, email, or mobile number.');
      return;
    }
    setError('');
    sendOtp();
  };

  const handleVerify = () => {
    const code = digits.join('');
    if (code.length < 6) {
      setError('Enter all 6 digits of your OTP.');
      return;
    }
    const ok = verifyOtp(code);
    if (!ok) {
      setError('Invalid OTP code. Use 482910 or click Auto-Fill OTP.');
    }
  };

  const handleAutoFill = () => {
    const demoCode = ['4', '8', '2', '9', '1', '0'];
    setDigits(demoCode);
    setError('');
    if (!otpSent) {
      sendOtp();
    }
    setTimeout(() => {
      verifyOtp('482910');
    }, 250);
  };

  const selectedUser = DEMO_USERS.find((u) => u.id === selectedLoginUserId) || DEMO_USERS[0];
  const roleInfo = ROLES.find((r) => r.id === selectedUser.role);

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl border border-border overflow-hidden shadow-sm">
        {/* Left Brand & Demo Role Selector */}
        <div className="lg:col-span-5 bg-canvas-light border-b lg:border-b-0 lg:border-r border-border p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-ink text-white flex items-center justify-center font-bold text-lg">
                SE
              </div>
              <div>
                <h1 className="text-lg font-bold text-ink leading-tight">Shaheen Enterprises</h1>
                <p className="text-xs text-ink-muted">Industrial Machinery & Central HVAC ERP</p>
              </div>
            </div>

            <p className="text-xs text-ink-secondary leading-relaxed mb-5">
              Integrated operations portal for procurement, warehouse inventory, double-entry accounting, project profitability, and field workforce management across Bangladesh.
            </p>

            <div className="mb-3">
              <div className="section-label mb-2.5">Quick Select Demo Profile</div>
              <div className="grid grid-cols-1 gap-1.5 max-h-[300px] overflow-y-auto pr-1">
                {DEMO_USERS.map((u) => {
                  const active = u.id === selectedLoginUserId;
                  const r = ROLES.find((ro) => ro.id === u.role);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setSelectedLoginUser(u.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left border transition-all ${
                        active
                          ? 'bg-white border-accent shadow-xs ring-1 ring-accent/20'
                          : 'bg-white/60 border-border hover:bg-white'
                      }`}
                    >
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold text-white shrink-0"
                        style={{ backgroundColor: r?.color || '#52525B' }}
                      >
                        {u.avatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-ink truncate">{u.name}</div>
                        <div className="text-[11px] text-ink-muted truncate">{u.designation}</div>
                      </div>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-ink-secondary">
                        {u.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center gap-2 text-[11px] text-ink-muted">
            <Shield className="w-3.5 h-3.5 text-status-green shrink-0" />
            <span>60 Active Staff · 3 Warehouses · Live BDT (৳) Ledger</span>
          </div>
        </div>

        {/* Right OTP Auth Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md mx-auto w-full">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-status-blue-bg text-status-blue text-xs font-medium mb-4">
              <Lock className="w-3.5 h-3.5" />
              <span>OTP Security Verification</span>
            </div>

            <h2 className="text-2xl font-bold text-ink tracking-tight">
              {otpSent ? 'Enter 6-digit verification code' : 'Sign in to ERP Workspace'}
            </h2>
            <p className="text-sm text-ink-muted mt-1.5 mb-6">
              {otpSent
                ? `We sent a one-time code for ${selectedUser.name} (${selectedUser.phone}).`
                : 'Enter your Employee ID, corporate email, or +880 mobile number.'}
            </p>

            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                    Employee ID / Email / Mobile
                  </label>
                  <div className="relative">
                    <Smartphone className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={loginInput}
                      onChange={(e) => setLoginInput(e.target.value)}
                      placeholder="EMP-001 or rafiqul@shaheen.com.bd or +880 17..."
                      className="input-field pl-9 py-2.5"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-canvas-light border border-border flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: roleInfo?.color || '#2563EB' }}
                  >
                    {selectedUser.avatar}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-ink">
                      Selected: {selectedUser.name} ({selectedUser.id})
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      Role: {roleInfo?.label} · {selectedUser.phone}
                    </div>
                  </div>
                </div>

                {error && <p className="text-xs text-status-red font-medium">{error}</p>}

                <button type="submit" className="btn-primary w-full py-2.5 flex items-center justify-center gap-2">
                  <span>Send OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-[11px] uppercase">
                    <span className="bg-white px-2 text-ink-muted">Demo Shortcut</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAutoFill}
                  className="w-full py-2.5 px-4 rounded-lg border border-amber-300 bg-status-amber-bg text-status-amber text-sm font-medium hover:bg-amber-100/70 transition-colors flex items-center justify-center gap-2"
                >
                  <Zap className="w-4 h-4" />
                  <span>Quick Demo Bypass — Auto-Fill OTP (482910)</span>
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-medium text-ink-secondary">6-Digit OTP Code</label>
                    <span className="text-xs text-ink-muted">
                      {countdown > 0 ? `Expires in 00:${String(countdown).padStart(2, '0')}` : 'Code expired'}
                    </span>
                  </div>

                  <div className="grid grid-cols-6 gap-2 sm:gap-3" onPaste={handlePaste}>
                    {digits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => (inputRefs.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                        className="h-12 text-center text-lg font-bold rounded-lg border border-border bg-white focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-ink-muted mt-2">
                    Demo OTP hint: <code className="px-1.5 py-0.5 rounded bg-canvas-light font-semibold text-ink">482910</code> (paste supported)
                  </p>
                </div>

                {error && <p className="text-xs text-status-red font-medium">{error}</p>}

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleVerify}
                    className="btn-primary w-full py-2.5 flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify & Enter Workspace</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAutoFill}
                    className="w-full py-2.5 px-4 rounded-lg border border-amber-300 bg-status-amber-bg text-status-amber text-sm font-medium hover:bg-amber-100/70 transition-colors flex items-center justify-center gap-2"
                  >
                    <Zap className="w-4 h-4" />
                    <span>Auto-Fill OTP (482910) & Sign In</span>
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => useStore.setState({ otpSent: false })}
                    className="text-ink-muted hover:text-ink"
                  >
                    ← Change ID / Phone
                  </button>
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={() => {
                      sendOtp();
                      setCountdown(60);
                    }}
                    className="inline-flex items-center gap-1 font-medium text-accent disabled:opacity-40"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
