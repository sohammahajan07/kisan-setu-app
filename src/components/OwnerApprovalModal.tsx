import React, { useState, useEffect, useCallback } from 'react';
import { Language, VendorApplication } from '../types/market';
import {
  X,
  ShieldCheck,
  Lock,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  Phone,
  MapPin,
  FileBadge2,
  Mail,
  LogOut,
  RefreshCw,
  AlertCircle,
  KeyRound,
  Award,
  UserCheck
} from 'lucide-react';

interface OwnerApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  ownerToken: string | null;
  onOwnerTokenChange: (token: string | null) => void;
  onApplicationReviewed?: (app: VendorApplication) => void;
}

interface OwnerCounts {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

export const OwnerApprovalModal: React.FC<OwnerApprovalModalProps> = ({
  isOpen,
  onClose,
  currentLang,
  ownerToken,
  onOwnerTokenChange,
  onApplicationReviewed,
}) => {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [source, setSource] = useState<'env' | 'claimed' | 'unconfigured'>('unconfigured');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const [applications, setApplications] = useState<VendorApplication[]>([]);
  const [counts, setCounts] = useState<OwnerCounts>({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const founderDisplayName =
    currentLang === 'hi' || currentLang === 'mr' ? 'सोमनाथ महाजन' : 'Somnath Mahajan';

  const fetchOwnerStatus = useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (ownerToken) headers.Authorization = `Bearer ${ownerToken}`;
      const res = await fetch('/api/owner/status', { headers, cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setConfigured(Boolean(data.configured));
      setSource(data.source || 'unconfigured');
      if (ownerToken && !data.authenticated) {
        onOwnerTokenChange(null);
      }
    } catch {
      setAuthError('Unable to reach server. Please try again.');
    }
  }, [ownerToken, onOwnerTokenChange]);

  const fetchApplications = useCallback(async (token: string) => {
    setIsBusy(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/owner/vendor-applications', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        onOwnerTokenChange(null);
        return;
      }
      if (!res.ok) {
        setAuthError('Could not load vendor applications.');
        return;
      }
      const data = await res.json();
      setApplications(Array.isArray(data.applications) ? data.applications : []);
      if (data.counts) setCounts(data.counts);
    } catch {
      setAuthError('Network error while loading applications.');
    } finally {
      setIsBusy(false);
    }
  }, [onOwnerTokenChange]);

  useEffect(() => {
    if (!isOpen) return;
    setAuthError(null);
    setStatusMessage(null);
    fetchOwnerStatus();
    if (ownerToken) {
      fetchApplications(ownerToken);
    }
  }, [isOpen, ownerToken, fetchOwnerStatus, fetchApplications]);

  if (!isOpen) return null;

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passcode.trim().length < 6) {
      setAuthError('Please choose a passcode of at least 6 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setAuthError('Passcodes do not match.');
      return;
    }

    setIsBusy(true);
    try {
      const res = await fetch('/api/owner/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Setup failed.');
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      setConfigured(true);
      setSource('claimed');
      onOwnerTokenChange(data.token);
      setStatusMessage(
        currentLang === 'hi'
          ? 'मालिक पासकोड सेट हो गया है।'
          : currentLang === 'mr'
          ? 'मालक पासकोड सेट केला गेला आहे.'
          : 'Owner passcode configured securely for this session.'
      );
    } catch {
      setAuthError('Network error while setting up passcode.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!passcode.trim()) {
      setAuthError('Please enter your owner passcode.');
      return;
    }

    setIsBusy(true);
    try {
      const res = await fetch('/api/owner/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Incorrect passcode.');
        return;
      }
      setPasscode('');
      onOwnerTokenChange(data.token);
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleLogout = async () => {
    if (ownerToken) {
      try {
        await fetch('/api/owner/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${ownerToken}` },
        });
      } catch {
        // Ignore network failure on logout
      }
    }
    onOwnerTokenChange(null);
    setApplications([]);
  };

  const handleReview = async (appId: string, decision: 'approved' | 'rejected') => {
    if (!ownerToken) return;
    setReviewingId(appId);
    setAuthError(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/owner/vendor-applications/${encodeURIComponent(appId)}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          decision,
          ownerNote: notesById[appId]?.trim() || '',
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        onOwnerTokenChange(null);
        return;
      }
      if (!res.ok) {
        setAuthError(data.error || 'Failed to update vendor status.');
        return;
      }
      await fetchApplications(ownerToken);
      if (data.application && onApplicationReviewed) {
        onApplicationReviewed(data.application);
      }
      setStatusMessage(
        decision === 'approved'
          ? `Approved ${data.application?.companyName || 'vendor'}. They can now access the Vendor Portal.`
          : `Declined ${data.application?.companyName || 'vendor'} application.`
      );
    } catch {
      setAuthError('Network error while saving review.');
    } finally {
      setReviewingId(null);
    }
  };

  const visibleApps =
    filter === 'all' ? applications : applications.filter((a) => a.status === filter);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/80 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden text-stone-900 dark:text-stone-100">
        {/* Header */}
        <div className="bg-gradient-to-r from-stone-950 via-emerald-950 to-teal-950 text-white px-4 sm:px-6 py-4 border-b border-emerald-800/50 shrink-0">
          <div className="w-10 h-1 bg-white/30 rounded-full mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg font-bold tracking-tight truncate">
                    {currentLang === 'hi'
                      ? 'मालिक / प्रकाशक सत्यापन पैनल'
                      : currentLang === 'mr'
                      ? 'मालक / प्रकाशक पडताळणी पॅनेल'
                      : 'Owner / Publisher Verification Console'}
                  </h2>
                  <span className="text-[10px] font-black bg-amber-400 text-stone-950 px-2 py-0.5 rounded-full uppercase">
                    Publisher
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200/90 truncate">
                  {currentLang === 'hi' || currentLang === 'mr'
                    ? `संस्थापक: ${founderDisplayName} · व्यापारी लाइसेंस व विवरण जांच`
                    : `Founder: ${founderDisplayName} · Review & Approve Vendor Accounts`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {ownerToken && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/30 text-white transition cursor-pointer"
                  title="Lock Owner Console"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {statusMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Case 1: Loading status */}
          {!ownerToken && configured === null && (
            <div className="py-10 text-center text-xs text-stone-500 dark:text-stone-400">
              Loading owner console status...
            </div>
          )}

          {/* Case 2: First-run setup (no OWNER_PASSCODE env var & not claimed yet) */}
          {!ownerToken && configured === false && (
            <form onSubmit={handleSetup} className="space-y-4">
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/70 rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-xs">
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {currentLang === 'hi'
                      ? 'प्रथम-बार मालिक पासकोड सेटअप'
                      : currentLang === 'mr'
                      ? 'पहिल्यांदा मालक पासकोड सेटअप'
                      : 'First-Run Owner Passcode Setup'}
                  </span>
                </div>
                <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                  {currentLang === 'hi'
                    ? 'व्यापारी आवेदनों को मंज़ूरी देने के लिए अपना निजी मालिक पासकोड बनाएं (कम से कम 6 अक्षर)। यह सर्वर पर सुरक्षित रूप से एन्क्रिप्ट रहता है।'
                    : currentLang === 'mr'
                    ? 'व्यापारी अर्जांना मंजुरी देण्यासाठी तुमचा खाजगी मालक पासकोड तयार करा (किमान ६ अक्षरे). हा पासकोड सर्व्हरवर सुरक्षित राहतो.'
                    : 'Set a private passcode (at least 6 characters) to unlock vendor verification reviews. It is hashed securely on the server. For permanent deployments, configure OWNER_PASSCODE in server Secrets.'}
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                    New Owner Passcode
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter at least 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:ring-2 focus:ring-emerald-600 focus:outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                    Confirm Passcode
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:ring-2 focus:ring-emerald-600 focus:outline-none text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isBusy ? 'Saving...' : 'Set Passcode & Open Owner Console'}</span>
              </button>
            </form>
          )}

          {/* Case 3: Owner Login */}
          {!ownerToken && configured === true && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700 rounded-2xl p-4 space-y-1">
                <div className="flex items-center gap-2 font-bold text-xs text-stone-800 dark:text-stone-200">
                  <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {currentLang === 'hi'
                      ? 'मालिक सत्यापन आवश्यक'
                      : currentLang === 'mr'
                      ? 'मालक पडताळणी आवश्यक'
                      : 'Publisher Authentication Required'}
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {source === 'env'
                    ? 'Enter the OWNER_PASSCODE configured in server secrets to review vendor registrations.'
                    : 'Enter the owner passcode you set during setup to review pending vendor registrations.'}
                </p>
              </div>

              <div className="text-xs">
                <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                  Owner Passcode
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter owner passcode"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:ring-2 focus:ring-emerald-600 focus:outline-none text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isBusy ? 'Verifying...' : 'Unlock Approval Console'}</span>
              </button>
            </form>
          )}

          {/* Case 4: Authenticated Owner Review Queue */}
          {ownerToken && (
            <>
              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl p-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
                  <span className="block text-lg font-black text-amber-700 dark:text-amber-300">
                    {counts.pending}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-amber-800/80 dark:text-amber-400">
                    Pending
                  </span>
                </div>
                <div className="rounded-xl p-2.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                  <span className="block text-lg font-black text-emerald-700 dark:text-emerald-300">
                    {counts.approved}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-800/80 dark:text-emerald-400">
                    Approved
                  </span>
                </div>
                <div className="rounded-xl p-2.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
                  <span className="block text-lg font-black text-rose-700 dark:text-rose-300">
                    {counts.rejected}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-rose-800/80 dark:text-rose-400">
                    Rejected
                  </span>
                </div>
              </div>

              {/* Filter Tabs + Refresh */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-stone-800 p-1 rounded-xl text-[11px] font-semibold">
                  {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilter(tab)}
                      className={`px-2.5 py-1 rounded-lg capitalize transition cursor-pointer ${
                        filter === tab
                          ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-2xs font-bold'
                          : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => fetchApplications(ownerToken)}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 text-[11px] font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {/* Applications List */}
              {visibleApps.length === 0 ? (
                <div className="py-10 text-center bg-stone-50 dark:bg-stone-800/30 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 text-xs text-stone-500 dark:text-stone-400">
                  No {filter === 'all' ? '' : filter} vendor applications right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleApps.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950/60 p-4 space-y-3 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                              {app.companyName}
                            </h3>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                app.status === 'approved'
                                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                  : app.status === 'rejected'
                                  ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                                  : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                              }`}
                            >
                              {app.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                              {app.status === 'rejected' && <XCircle className="w-3 h-3" />}
                              {app.status === 'pending' && <Clock className="w-3 h-3" />}
                              <span>{app.status}</span>
                            </span>
                          </div>
                          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                            Contact: <strong className="text-stone-800 dark:text-stone-200">{app.name}</strong>
                          </p>
                        </div>
                        <span className="text-[10px] text-stone-400 shrink-0">
                          {new Date(app.submittedAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-stone-600 dark:text-stone-300 bg-stone-50 dark:bg-stone-900/80 p-3 rounded-xl border border-stone-200/70 dark:border-stone-800">
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="font-mono font-semibold">{app.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{app.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <FileBadge2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate">
                            License: <strong>{app.apmcLicenseNumber}</strong>
                          </span>
                        </div>
                        {app.gstNumber && (
                          <div className="flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <span className="truncate">GST: {app.gstNumber}</span>
                          </div>
                        )}
                        {app.email && (
                          <div className="flex items-center gap-1.5 sm:col-span-2">
                            <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <span className="truncate">{app.email}</span>
                          </div>
                        )}
                        <div className="sm:col-span-2 text-stone-600 dark:text-stone-400">
                          <strong>Address:</strong> {app.businessAddress}
                        </div>
                        {app.expectedMonthlyVolume && (
                          <div className="sm:col-span-2 text-stone-600 dark:text-stone-400">
                            <strong>Est. Volume:</strong> {app.expectedMonthlyVolume}
                          </div>
                        )}
                      </div>

                      {app.ownerNote && (
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 italic">
                          Owner note: {app.ownerNote}
                        </p>
                      )}

                      {app.status === 'pending' && (
                        <div className="space-y-2 pt-1">
                          <input
                            type="text"
                            value={notesById[app.id] || ''}
                            onChange={(e) =>
                              setNotesById((prev) => ({ ...prev, [app.id]: e.target.value }))
                            }
                            placeholder="Optional verification note (e.g. License verified on call)"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={reviewingId === app.id}
                              onClick={() => handleReview(app.id, 'approved')}
                              className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve Vendor</span>
                            </button>
                            <button
                              type="button"
                              disabled={reviewingId === app.id}
                              onClick={() => handleReview(app.id, 'rejected')}
                              className="px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 disabled:opacity-60 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400 shrink-0">
          <span className="flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {currentLang === 'hi' || currentLang === 'mr'
                ? `प्रकाशक: ${founderDisplayName}`
                : `Publisher: ${founderDisplayName}`}
            </span>
          </span>
          <span>Server-Verified Review Queue</span>
        </div>
      </div>
    </div>
  );
};
