import React, { useState, useEffect } from 'react';
import { Role, UserProfile, Language } from '../types/market';
import { DEMO_USERS } from '../data/mockData';
import { TRANSLATIONS } from '../utils/translations';
import {
  X,
  Sprout,
  Store,
  Building2,
  ShieldCheck,
  User,
  Phone,
  MapPin,
  Lock,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  FileCheck,
  AlertCircle,
  RefreshCw,
  MessageSquare,
  LogOut,
  Award,
  Clock,
  UserCheck,
  FileBadge2
} from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: UserProfile, token?: string) => void;
  onLogout?: () => void;
  onOpenOwnerConsole?: () => void;
  currentLang: Language;
  initialRole?: Role;
  lockReasonMessage?: string;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  onLogout,
  onOpenOwnerConsole,
  currentLang,
  initialRole = 'farmer',
  lockReasonMessage
}) => {
  const t = TRANSLATIONS[currentLang];
  const [selectedRole, setSelectedRole] = useState<Role>(initialRole);
  const [step, setStep] = useState<'phone' | 'otp' | 'pending'>('phone');
  
  // Credentials
  const [selectedDemoUser, setSelectedDemoUser] = useState<UserProfile | null>(null);
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [organization, setOrganization] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [businessAddress, setBusinessAddress] = useState<string>('');
  const [apmcLicenseNumber, setApmcLicenseNumber] = useState<string>('');
  
  // OTP state
  const [generatedOtp, setGeneratedOtp] = useState<string>('');
  const [enteredOtp, setEnteredOtp] = useState<string>('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [smsBanner, setSmsBanner] = useState<string | null>(null);
  const [smsNotice, setSmsNotice] = useState<string | null>(null);
  const [otpDeliveryMode, setOtpDeliveryMode] = useState<'sms' | 'preview' | null>(null);
  const [countdown, setCountdown] = useState<number>(30);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [pendingNote, setPendingNote] = useState<string | null>(null);

  // Sync initialRole when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedRole(initialRole);
      setStep('phone');
      setOtpError(null);
      setPendingNote(null);
      setSmsBanner(null);
      setEnteredOtp('');
      const defaultUser = DEMO_USERS.find((u) => u.role === initialRole) || DEMO_USERS[0];
      setSelectedDemoUser(defaultUser);
      setName(defaultUser.name);
      setPhone(defaultUser.phone);
      setOrganization(defaultUser.organization || '');
      setLocation(defaultUser.location);
      setBusinessAddress(defaultUser.role === 'vendor' ? defaultUser.location : '');
      setApmcLicenseNumber(defaultUser.role === 'vendor' ? 'VERIFIED-DEMO-LICENSE' : '');
    }
  }, [isOpen, initialRole]);

  // Countdown timer for resend
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 'otp' && countdown > 0) {
      timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [step, countdown]);

  if (!isOpen) return null;

  const handleRoleSelect = (role: Role) => {
    setSelectedRole(role);
    setStep('phone');
    setOtpError(null);
    setEnteredOtp('');
    const demo = DEMO_USERS.find((u) => u.role === role);
    if (demo) {
      setSelectedDemoUser(demo);
      setName(demo.name);
      setPhone(demo.phone);
      setOrganization(demo.organization || '');
      setLocation(demo.location);
      setBusinessAddress(role === 'vendor' ? demo.location : '');
      setApmcLicenseNumber(role === 'vendor' ? 'VERIFIED-DEMO-LICENSE' : '');
    }
  };

  const handleSelectPreVerifiedAccount = (demo: UserProfile) => {
    setSelectedDemoUser(demo);
    setName(demo.name);
    setPhone(demo.phone);
    setOrganization(demo.organization || '');
    setLocation(demo.location);
    setBusinessAddress(demo.role === 'vendor' ? demo.location : '');
    setApmcLicenseNumber(demo.role === 'vendor' ? 'VERIFIED-DEMO-LICENSE' : '');
  };

  const handleSendOtp = async () => {
    if (!phone || phone.replace(/\D/g, '').length < 10) {
      setOtpError('Please enter a valid 10-digit mobile number');
      return;
    }
    if (!name.trim() || !location.trim()) {
      setOtpError('Please enter your name and location.');
      return;
    }
    if (selectedRole === 'vendor' && (!organization.trim() || !businessAddress.trim() || !apmcLicenseNumber.trim())) {
      setOtpError('Vendors must provide Company Name, Business Address, and APMC License Number.');
      return;
    }

    setOtpError(null);
    setIsBusy(true);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), role: selectedRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || 'Could not send OTP.');
        return;
      }
      if (data.deliveryMode === 'sms') {
        setOtpDeliveryMode('sms');
        setGeneratedOtp('');
        setSmsNotice(null);
        setSmsBanner(data.message || `OTP sent via SMS to ${phone}. Please check your phone messages.`);
      } else {
        const preview = String(data.smsPreview || '');
        const match = preview.match(/\b(\d{4})\b/);
        setOtpDeliveryMode('preview');
        setGeneratedOtp(match ? match[1] : '');
        setSmsNotice(typeof data.notice === 'string' ? data.notice : null);
        setSmsBanner(preview);
      }
      setStep('otp');
      setCountdown(30);
    } catch {
      setOtpError('Network error while requesting OTP.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enteredOtp.trim().length !== 4) {
      setOtpError('Please enter the 4-digit OTP code.');
      return;
    }

    setOtpError(null);
    setIsBusy(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phone.trim(),
          otp: enteredOtp.trim(),
          role: selectedRole,
          profile: {
            name: name.trim(),
            organization: organization.trim(),
            companyName: organization.trim(),
            location: location.trim(),
            businessAddress: businessAddress.trim(),
            apmcLicenseNumber: apmcLicenseNumber.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || 'Invalid OTP code.');
        return;
      }
      if (data.status === 'pending') {
        setPendingNote(
          data.application?.companyName
            ? `${data.application.companyName} has been submitted for Owner/Publisher confirmation.`
            : 'Your vendor application is pending Owner/Publisher confirmation.'
        );
        setSmsBanner(null);
        setStep('pending');
        return;
      }
      if (data.user) {
        onLogin(data.user, data.token);
        onClose();
      }
    } catch {
      setOtpError('Network error while verifying OTP.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/80 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 w-full max-w-lg sm:my-6 max-h-[92dvh] overflow-y-auto text-stone-900 dark:text-stone-100 transition-colors pb-safe">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-950 via-blue-950 to-stone-950 text-white px-4 sm:px-6 py-4 sm:py-5 border-b border-sky-800/40">
          <div className="w-10 h-1 bg-white/30 rounded-full mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-800/80 border border-sky-600/40 text-sky-100 flex items-center justify-center shadow-xs">
              <Lock className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  {selectedRole === 'vendor'
                    ? (currentLang === 'hi' ? 'व्यापारी (Vendor) व्यक्तिगत लॉगिन' : 'Vendor Portal Login')
                    : selectedRole === 'farmer'
                    ? (currentLang === 'hi' ? 'किसान (Farmer) व्यक्तिगत लॉगिन' : 'Farmer Portal Login')
                    : 'APMC Directorate Login'}
                </h2>
                <span className="text-[10px] font-black bg-amber-400 text-stone-950 px-2 py-0.5 rounded-full uppercase">
                  Mobile OTP
                </span>
              </div>
              <p className="text-xs text-sky-200/90 mt-0.5">
                {currentLang === 'hi'
                  ? 'सुरक्षा एवं गोपनीयता: मोबाइल नंबर व OTP द्वारा सुरक्षित सत्यापन'
                  : currentLang === 'mr'
                  ? 'सुरक्षा व गोपनीयता: मोबाइल नंबर आणि OTP द्वारे पडताळणी'
                  : 'Role-Protected: Mobile Number & OTP Verification'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-300 hover:text-white p-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
          </div>
        </div>

        {/* Informative Lock Reason Warning (if triggered from role gate) */}
        {lockReasonMessage && (
          <div className="bg-amber-500/15 border-b border-amber-500/30 px-6 py-2.5 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{lockReasonMessage}</span>
          </div>
        )}

        {/* SMS Delivery Status / Preview Banner */}
        {smsBanner && (
          <div className={`${otpDeliveryMode === 'sms' ? 'bg-sky-900 border-sky-500/50' : 'bg-sky-950 border-amber-500/50'} text-white px-5 py-3 border-b flex items-start justify-between gap-3 text-xs animate-in slide-in-from-top-2`}>
            <div className="flex items-start gap-2.5">
              <div className="w-6 h-6 rounded-full bg-sky-600 flex items-center justify-center shrink-0 mt-0.5">
                <MessageSquare className="w-3.5 h-3.5 text-white" />
              </div>
              <div>
                <span className="font-bold text-amber-300 block text-[11px] uppercase tracking-wide">
                  {otpDeliveryMode === 'sms'
                    ? 'SMS Sent to Your Phone'
                    : 'Preview Mode · SMS Gateway Not Connected'}
                </span>
                <span className="font-mono text-sky-100 text-xs block">
                  {smsBanner}
                </span>
                {smsNotice && otpDeliveryMode === 'preview' && (
                  <span className="text-[10px] text-amber-200/90 block leading-snug mt-0.5">
                    {smsNotice}
                  </span>
                )}
              </div>
            </div>
            {generatedOtp && otpDeliveryMode === 'preview' && (
              <button
                type="button"
                onClick={() => setEnteredOtp(generatedOtp)}
                className="px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-lg text-[11px] shrink-0 transition cursor-pointer shadow-xs active:scale-95"
                title="Click to auto-fill OTP code"
              >
                Auto-fill OTP
              </button>
            )}
          </div>
        )}

        <div className="p-5 sm:p-6 space-y-5">

          {/* Role Tabs */}
          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider mb-2">
              {currentLang === 'hi' ? 'भूमिका चुनें (Select Role):' : 'Select Portal:'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              
              <button
                type="button"
                onClick={() => handleRoleSelect('farmer')}
                className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 cursor-pointer ${
                  selectedRole === 'farmer'
                    ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-950 dark:text-sky-100 font-bold ring-2 ring-sky-500/30 shadow-xs'
                    : 'border-stone-200 dark:border-stone-700 hover:border-stone-300 text-stone-600 dark:text-stone-400 bg-stone-50 dark:bg-stone-800/40'
                }`}
              >
                <Sprout className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <span className="text-xs font-bold block">{t.farmerRole}</span>
                <span className="text-[10px] opacity-75">{currentLang === 'hi' ? 'फसल व भाव' : 'Farmer'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleRoleSelect('vendor')}
                className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 cursor-pointer ${
                  selectedRole === 'vendor'
                    ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-950 dark:text-sky-100 font-bold ring-2 ring-sky-500/30 shadow-xs'
                    : 'border-stone-200 dark:border-stone-700 hover:border-stone-300 text-stone-600 dark:text-stone-400 bg-stone-50 dark:bg-stone-800/40'
                }`}
              >
                <Store className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <span className="text-xs font-bold block">{t.vendorRole}</span>
                <span className="text-[10px] opacity-75">{currentLang === 'hi' ? 'थोक खरीदार' : 'Buyer/Vendor'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleRoleSelect('apmc')}
                className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 cursor-pointer col-span-2 sm:col-span-1 ${
                  selectedRole === 'apmc'
                    ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-950 dark:text-sky-100 font-bold ring-2 ring-sky-500/30 shadow-xs'
                    : 'border-stone-200 dark:border-stone-700 hover:border-stone-300 text-stone-600 dark:text-stone-400 bg-stone-50 dark:bg-stone-800/40'
                }`}
              >
                <Building2 className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <span className="text-xs font-bold block">{t.apmcRole}</span>
                <span className="text-[10px] opacity-75">Mandi Board</span>
              </button>
            </div>
          </div>

          {/* STEP 1: Phone & Profile Selection */}
          {step === 'phone' && (
            <div className="space-y-4">
              
              {/* Verified Individual Profiles */}
              <div className="bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider block">
                    {selectedRole === 'vendor'
                      ? (currentLang === 'hi' ? 'प्रमाणित व्यापारी खाते (चुनें व OTP प्राप्त करें)' : 'Select Verified Vendor Profile:')
                      : (currentLang === 'hi' ? 'प्रमाणित किसान खाते (चुनें व OTP प्राप्त करें)' : 'Select Verified Farmer Profile:')}
                  </span>
                  <span className="text-[10px] text-sky-700 dark:text-sky-400 font-semibold">
                    1-Tap Select
                  </span>
                </div>

                <div className="space-y-1.5">
                  {DEMO_USERS.filter((demo) => demo.role === selectedRole).map((demo) => {
                    const isSelected = selectedDemoUser?.id === demo.id;
                    return (
                      <button
                        type="button"
                        key={demo.id}
                        onClick={() => handleSelectPreVerifiedAccount(demo)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs text-left transition cursor-pointer ${
                          isSelected
                            ? 'bg-sky-50 dark:bg-sky-950/70 border-sky-600 text-sky-950 dark:text-sky-100 font-semibold ring-1 ring-sky-500/30'
                            : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${isSelected ? 'bg-sky-700 text-white' : 'bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200'}`}>
                            {demo.name.charAt(0)}
                          </div>
                          <div>
                            <strong className="block text-stone-900 dark:text-stone-100">{demo.name}</strong>
                            <span className="text-[10px] text-stone-500 dark:text-stone-400">{demo.organization} · {demo.phone}</span>
                          </div>
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Input Field */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-stone-700 dark:text-stone-300 font-bold mb-1">
                    {currentLang === 'hi' ? 'सत्यापन के लिए मोबाइल नंबर:' : 'Mobile Number for OTP Verification:'}
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      placeholder="+91 98XXX XXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-stone-300 dark:border-stone-700 rounded-xl focus:ring-2 focus:ring-sky-600 bg-white dark:bg-stone-900 font-mono font-bold text-sm"
                    />
                    <Phone className="w-4 h-4 text-stone-400 absolute right-3 top-3" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-stone-700 dark:text-stone-300 font-semibold mb-1">
                      {selectedRole === 'vendor' ? 'Company Name' : 'Farm / Name'}
                    </label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-700 dark:text-stone-300 font-semibold mb-1">
                      Mandi / Location
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-900"
                    />
                  </div>
                </div>

                {selectedRole === 'vendor' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-stone-700 dark:text-stone-300 font-semibold mb-1">
                        Business Address *
                      </label>
                      <input
                        type="text"
                        value={businessAddress}
                        onChange={(e) => setBusinessAddress(e.target.value)}
                        placeholder="Shop / Gala No., Yard"
                        className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-900"
                      />
                    </div>
                    <div>
                      <label className="block text-stone-700 dark:text-stone-300 font-semibold mb-1">
                        APMC License No. *
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={apmcLicenseNumber}
                          onChange={(e) => setApmcLicenseNumber(e.target.value)}
                          placeholder="e.g. MH-VASHI-2026"
                          className="w-full px-3 py-2 pr-8 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-900"
                        />
                        <FileBadge2 className="w-3.5 h-3.5 text-amber-500 absolute right-2.5 top-2.5" />
                      </div>
                    </div>
                  </div>
                )}

                {otpError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{otpError}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleSendOtp}
                  className="w-full mt-2 py-3 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {isBusy
                      ? 'Sending OTP...'
                      : currentLang === 'hi'
                      ? `${selectedRole === 'vendor' ? 'व्यापारी' : 'किसान'} सत्यापन के लिए OTP भेजें`
                      : `Send OTP for ${selectedRole.toUpperCase()} Verification`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          )}

          {/* STEP 2: 4-Digit OTP Entry & Verification */}
          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="bg-sky-50 dark:bg-sky-950/50 p-4 rounded-2xl border border-sky-300 dark:border-sky-800 text-center space-y-1.5">
                <span className="text-[11px] font-bold text-sky-800 dark:text-sky-300 uppercase tracking-wider block">
                  {currentLang === 'hi' ? 'सत्यापन कोड (OTP) दर्ज करें' : 'Enter 4-Digit Verification OTP'}
                </span>
                <p className="text-xs text-stone-600 dark:text-stone-300">
                  {currentLang === 'hi'
                    ? `${phone} पर 4-अंकीय OTP भेजा गया है:`
                    : `Enter the 4-digit OTP sent to ${phone}:`}
                </p>
                <div className="py-2 flex items-center justify-center">
                  <input
                    type="text"
                    maxLength={4}
                    autoFocus
                    required
                    placeholder="• • • •"
                    value={enteredOtp}
                    onChange={(e) => {
                      setEnteredOtp(e.target.value.replace(/\D/g, ''));
                      setOtpError(null);
                    }}
                    className="w-48 text-center tracking-[1em] text-2xl font-black font-mono py-2.5 px-3 bg-white dark:bg-stone-900 border-2 border-sky-600 rounded-xl shadow-inner focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
                <div className="flex items-center justify-center gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                  {countdown > 0 ? (
                    <span>Resend OTP in {countdown}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="text-sky-700 dark:text-sky-400 font-bold hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Resend OTP Now</span>
                    </button>
                  )}
                </div>
              </div>

              {otpError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{otpError}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="px-4 py-2.5 border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Change Number
                </button>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="flex-1 py-2.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                >
                  <ShieldCheck className="w-4 h-4 text-sky-200" />
                  <span>
                    {isBusy
                      ? 'Verifying...'
                      : currentLang === 'hi'
                      ? `OTP सत्यापित करें व ${selectedRole === 'vendor' ? 'व्यापारी' : 'किसान'} पोर्टल खोलें`
                      : `Verify OTP & Access ${selectedRole.toUpperCase()} Portal`}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Pending Owner Confirmation for new Vendors */}
          {step === 'pending' && (
            <div className="space-y-3 text-center text-xs">
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-2">
                <Clock className="w-9 h-9 text-amber-600 dark:text-amber-400 mx-auto" />
                <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                  Pending Owner Confirmation
                </h3>
                <p className="text-stone-600 dark:text-stone-300">
                  {pendingNote || 'Your details have been submitted for review by the Owner / Publisher (Somnath Mahajan).'}
                </p>
              </div>
              {onOpenOwnerConsole && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOwnerConsole();
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Open Owner Approval Panel</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 rounded-xl border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          )}

        </div>

        {/* Footer with Founder Attribution & Log Out */}
        <div className="px-5 sm:px-6 py-3.5 bg-stone-50 dark:bg-stone-950/60 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-stone-600 dark:text-stone-400 min-w-0">
            <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">
              {currentLang === 'hi' || currentLang === 'mr' ? (
                <>संस्थापक: <strong className="text-stone-900 dark:text-stone-100">सोमनाथ महाजन</strong></>
              ) : (
                <>Founder: <strong className="text-stone-900 dark:text-stone-100">Somnath Mahajan</strong></>
              )}
            </span>
          </div>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 font-semibold transition cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>
                {currentLang === 'hi' ? 'लॉग आउट' : currentLang === 'mr' ? 'लॉग आउट' : 'Log Out'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
