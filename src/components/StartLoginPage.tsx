import React, { useState, useEffect, useCallback } from 'react';
import { Role, UserProfile, Language, ThemeMode, VendorApplication } from '../types/market';
import { DEMO_USERS } from '../data/mockData';
import { TRANSLATIONS } from '../utils/translations';
import { ThemeToggle } from './ThemeToggle';
import { LanguageSelector } from './LanguageSelector';
import {
  Sprout,
  Store,
  Building2,
  ShieldCheck,
  Phone,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  AlertCircle,
  RefreshCw,
  MessageSquare,
  TrendingUp,
  Award,
  Sparkles,
  Lock,
  Truck,
  FileCheck2,
  EyeOff,
  Handshake,
  Clock,
  XCircle,
  ChevronDown,
  ChevronUp,
  UserCheck,
  ArrowDown,
  BadgeCheck,
  MapPin,
  Mail,
  FileBadge2
} from 'lucide-react';

interface StartLoginPageProps {
  currentLang: Language;
  onLangChange: (lang: Language) => void;
  currentTheme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  onLogin: (user: UserProfile, token?: string) => void;
  onOpenOwnerConsole: () => void;
  lastReviewedApplication?: VendorApplication | null;
  liveRatesCount: number;
  totalYards: number;
}

export const StartLoginPage: React.FC<StartLoginPageProps> = ({
  currentLang,
  onLangChange,
  currentTheme,
  onThemeChange,
  onLogin,
  onOpenOwnerConsole,
  lastReviewedApplication,
  liveRatesCount,
  totalYards,
}) => {
  const t = TRANSLATIONS[currentLang];
  const [selectedRole, setSelectedRole] = useState<Role>('farmer');
  const [step, setStep] = useState<'details' | 'otp' | 'pending'>('details');
  const [showDemoPicker, setShowDemoPicker] = useState(false);

  // Common + Role-specific user details
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  // Farmer
  const [farmName, setFarmName] = useState('');
  const [primaryCrops, setPrimaryCrops] = useState('');
  // Vendor
  const [companyName, setCompanyName] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [apmcLicenseNumber, setApmcLicenseNumber] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [expectedMonthlyVolume, setExpectedMonthlyVolume] = useState('');
  // APMC
  const [designation, setDesignation] = useState('');
  const [organization, setOrganization] = useState('');

  // OTP state
  const [enteredOtp, setEnteredOtp] = useState('');
  const [smsBanner, setSmsBanner] = useState<string | null>(null);
  const [smsNotice, setSmsNotice] = useState<string | null>(null);
  const [otpDeliveryMode, setOtpDeliveryMode] = useState<'sms' | 'preview' | null>(null);
  const [demoExtractedOtp, setDemoExtractedOtp] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Pending vendor confirmation state
  const [pendingApp, setPendingApp] = useState<VendorApplication | null>(null);
  const [pendingCheckToken, setPendingCheckToken] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const founderDisplayName =
    currentLang === 'hi' || currentLang === 'mr' ? 'सोमनाथ महाजन' : 'Somnath Mahajan';
  const founderLabel =
    currentLang === 'hi' ? 'संस्थापक' : currentLang === 'mr' ? 'संस्थापक' : 'Founder';

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetFormErrors = () => {
    setFormError(null);
    setStatusFeedback(null);
  };

  const handleRoleSelect = (role: Role) => {
    setSelectedRole(role);
    setStep('details');
    setEnteredOtp('');
    setSmsBanner(null);
    setDemoExtractedOtp(null);
    setPendingApp(null);
    setPendingCheckToken(null);
    resetFormErrors();
  };

  const handleFillDemoProfile = (demo: UserProfile) => {
    setName(demo.name);
    setPhone(demo.phone);
    setLocation(demo.location);
    if (demo.role === 'farmer') {
      setFarmName(demo.organization || '');
      setPrimaryCrops('Tomato, Red Onion');
    } else if (demo.role === 'vendor') {
      setCompanyName(demo.organization || '');
      setEmail('trade@demo-apmc.example');
      setBusinessAddress(demo.location);
      setApmcLicenseNumber('VERIFIED-DEMO-LICENSE');
    } else {
      setOrganization(demo.organization || '');
      setDesignation('APMC Market Inspector');
    }
    setShowDemoPicker(false);
    resetFormErrors();
  };

  const validateDetails = (): string | null => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      return currentLang === 'hi'
        ? 'कृपया सही 10-अंकीय मोबाइल नंबर दर्ज करें।'
        : currentLang === 'mr'
        ? 'कृपया वैध १०-अंकी मोबाईल नंबर टाका.'
        : 'Please enter a valid 10-digit mobile number.';
    }
    if (!name.trim()) {
      return currentLang === 'hi'
        ? 'कृपया अपना पूरा नाम दर्ज करें।'
        : currentLang === 'mr'
        ? 'कृपया तुमचे पूर्ण नाव टाका.'
        : 'Please enter your full name.';
    }
    if (!location.trim()) {
      return currentLang === 'hi'
        ? 'कृपया अपना गांव / शहर / मंडी दर्ज करें।'
        : currentLang === 'mr'
        ? 'कृपया तुमचे गाव / शहर / बाजार टाका.'
        : 'Please enter your village, city, or mandi location.';
    }
    if (selectedRole === 'vendor') {
      if (!companyName.trim()) {
        return 'Please enter your Company / Trading Firm name.';
      }
      if (!businessAddress.trim()) {
        return 'Please enter your full business/shop address for owner verification.';
      }
      if (!apmcLicenseNumber.trim()) {
        return 'Please enter your APMC Trading License Number for owner verification.';
      }
    }
    return null;
  };

  const handleRequestOtp = async () => {
    resetFormErrors();
    const validationErr = validateDetails();
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setIsBusy(true);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), role: selectedRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not send OTP. Please try again.');
        return;
      }
      if (data.deliveryMode === 'sms') {
        setOtpDeliveryMode('sms');
        setSmsBanner(data.message || `OTP sent via SMS to ${phone}. Please check your phone messages.`);
        setSmsNotice(null);
        setDemoExtractedOtp(null);
      } else {
        const preview = String(data.smsPreview || '');
        const otpMatch = preview.match(/\b(\d{4})\b/);
        setOtpDeliveryMode('preview');
        setSmsBanner(preview);
        setSmsNotice(typeof data.notice === 'string' ? data.notice : null);
        setDemoExtractedOtp(otpMatch ? otpMatch[1] : null);
      }
      setStep('otp');
      setCountdown(30);
    } catch {
      setFormError('Network error while sending OTP. Please check your connection.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFormErrors();
    if (enteredOtp.trim().length !== 4) {
      setFormError('Please enter the 4-digit OTP code.');
      return;
    }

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
            email: email.trim(),
            location: location.trim(),
            organization:
              selectedRole === 'farmer'
                ? farmName.trim()
                : selectedRole === 'vendor'
                ? companyName.trim()
                : organization.trim(),
            farmName: farmName.trim(),
            primaryCrops: primaryCrops.trim(),
            companyName: companyName.trim(),
            businessAddress: businessAddress.trim(),
            apmcLicenseNumber: apmcLicenseNumber.trim(),
            gstNumber: gstNumber.trim(),
            expectedMonthlyVolume: expectedMonthlyVolume.trim(),
            designation: designation.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'OTP verification failed.');
        return;
      }

      if (data.status === 'approved' && data.user) {
        onLogin(data.user, data.token);
        return;
      }

      if (data.status === 'pending' && data.application) {
        setPendingApp(data.application);
        setPendingCheckToken(data.checkToken || null);
        setStep('pending');
        setSmsBanner(null);
      }
    } catch {
      setFormError('Network error while verifying OTP.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleCheckApprovalStatus = useCallback(async () => {
    if (!pendingCheckToken) return;
    setIsBusy(true);
    setStatusFeedback(null);
    setFormError(null);
    try {
      const res = await fetch('/api/vendor-applications/check-status', {
        method: 'POST',
        headers: { Authorization: `Bearer ${pendingCheckToken}` },
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not check status.');
        return;
      }
      if (data.application) setPendingApp(data.application);
      if (data.status === 'approved' && data.user) {
        onLogin(data.user, data.token);
        return;
      }
      if (data.status === 'rejected') {
        setStatusFeedback(
          'Your application was declined by the owner. You can edit your details and resubmit.'
        );
      } else {
        setStatusFeedback(
          'Still awaiting confirmation from the Owner / Publisher. Check again shortly.'
        );
      }
    } catch {
      setFormError('Unable to check status right now.');
    } finally {
      setIsBusy(false);
    }
  }, [pendingCheckToken, onLogin]);

  // Automatically re-check when owner reviews the same vendor application inside Owner Console
  useEffect(() => {
    if (
      step === 'pending' &&
      pendingApp &&
      lastReviewedApplication &&
      lastReviewedApplication.id === pendingApp.id
    ) {
      handleCheckApprovalStatus();
    }
  }, [lastReviewedApplication, step, pendingApp, handleCheckApprovalStatus]);

  const features = [
    {
      icon: TrendingUp,
      title:
        currentLang === 'hi'
          ? 'लाइव APMC मंडी भाव'
          : currentLang === 'mr'
          ? 'थेट APMC बाजारभाव'
          : 'Live APMC Mandi Rates',
      desc:
        currentLang === 'hi'
          ? `${totalYards} महाराष्ट्र मंडियों से हर 30 सेकंड में अपडेट होने वाले ताज़ा भाव।`
          : currentLang === 'mr'
          ? `${totalYards} महाराष्ट्र बाजार समित्यांमधील दर ३० सेकंदांनी अद्ययावत भाव.`
          : `Continuously synced vegetable rates across ${totalYards} major Maharashtra APMC yards every 30 seconds.`,
    },
    {
      icon: Sparkles,
      title:
        currentLang === 'hi'
          ? '7-दिन का भाव पूर्वानुमान व चार्ट'
          : currentLang === 'mr'
          ? '७-दिवसांचा भाव अंदाज व आलेख'
          : '7-Day Price Forecast & Charts',
      desc:
        currentLang === 'hi'
          ? 'पिछले 7 दिनों के ट्रेंड ग्राफ और आने वाले सप्ताह की भविष्यवाणी के साथ सही निर्णय लें।'
          : currentLang === 'mr'
          ? 'मागील ७ दिवसांचे ट्रेंड आलेख आणि पुढील आठवड्याच्या अंदाजासह योग्य निर्णय घ्या.'
          : 'Interactive Recharts historical trends and 4-factor weekly predictions to time every harvest and purchase.',
    },
    {
      icon: Handshake,
      title:
        currentLang === 'hi'
          ? 'सीधी खरीद-बिक्री व बोली'
          : currentLang === 'mr'
          ? 'थेट खरेदी-विक्री व बोली'
          : 'Direct Bidding & Counter-Offers',
      desc:
        currentLang === 'hi'
          ? 'बिना किसी अनावश्यक बिचौलिए के सीधे प्रमाणित खरीदारों से बोली व काउंटर-ऑफर पाएं।'
          : currentLang === 'mr'
          ? 'मध्यस्थांशिवाय थेट प्रमाणित व्यापाऱ्यांकडून बोली आणि काउंटर-ऑफर मिळवा.'
          : 'Post produce lots or bulk requirements and negotiate transparent rates directly inside the portal.',
    },
    {
      icon: EyeOff,
      title:
        currentLang === 'hi'
          ? 'संपर्क नंबर की सुरक्षा'
          : currentLang === 'mr'
          ? 'मोबाईल नंबर व पत्ता संरक्षण'
          : 'Privacy-First Contact Protection',
      desc:
        currentLang === 'hi'
          ? 'आपकी मंजूरी के बाद ही फोन नंबर और खेत/गोदाम का पूरा पता साझा किया जाता है।'
          : currentLang === 'mr'
          ? 'तुमच्या संमतीनंतरच फोन नंबर आणि शेताचा/गोदामाचा पत्ता दाखवला जातो.'
          : 'Phone numbers and exact addresses stay hidden until both farmer and vendor approve an enquiry.',
    },
    {
      icon: FileCheck2,
      title:
        currentLang === 'hi'
          ? 'डिजिटल APMC गेट पास'
          : currentLang === 'mr'
          ? 'डिजिटल APMC गेट पास'
          : 'Official Digital Gate Pass',
      desc:
        currentLang === 'hi'
          ? 'सौदा पक्का होते ही QR कोड और मंडी शुल्क रसीद के साथ गेट पास तैयार।'
          : currentLang === 'mr'
          ? 'व्यवहार पक्का होताच QR कोड आणि बाजार शुल्कासह गेट पास तयार.'
          : 'Auto-generated QR-ready mandi gate passes with transparent weight, rate, and fee breakdown.',
    },
    {
      icon: Truck,
      title:
        currentLang === 'hi'
          ? 'किफायती साझा परिवहन'
          : currentLang === 'mr'
          ? 'परवडणारी एकत्रित वाहतूक'
          : 'Smart Shared Transport',
      desc:
        currentLang === 'hi'
          ? 'किसान पूलिंग और रिटर्न-लोड गाड़ियों से मालभाड़ा खर्च में बड़ी बचत।'
          : currentLang === 'mr'
          ? 'शेतकरी पूलिंग आणि रिटर्न-लोड वाहनांमुळे वाहतूक खर्चात मोठी बचत.'
          : 'Compare shared farmer pool trucks and return-load rates to cut freight costs and maximize net profit.',
    },
  ];

  const roleBenefits = [
    {
      icon: Sprout,
      accent: 'emerald',
      title:
        currentLang === 'hi'
          ? 'किसानों के लाभ'
          : currentLang === 'mr'
          ? 'शेतकऱ्यांसाठी फायदे'
          : 'Benefits for Farmers',
      points:
        currentLang === 'hi'
          ? [
              'असली मंडी भाव जानकर उचित मूल्य पर फसल बेचें',
              'केवल मालिक द्वारा प्रमाणित व्यापारियों से सौदा करें',
              'अंग्रेज़ी, हिंदी और मराठी में आसान उपयोग',
            ]
          : currentLang === 'mr'
          ? [
              'खरे बाजारभाव पाहून योग्य दराने माल विका',
              'केवळ मालकाने पडताळणी केलेल्या व्यापाऱ्यांशीच व्यवहार',
              'इंग्रजी, हिंदी आणि मराठी भाषेत सहज वापर',
            ]
          : [
              'Sell at fair market prices backed by live APMC benchmarks',
              'Trade safely only with Owner-verified wholesale buyers',
              'Simple mobile-first experience in English, Hindi & Marathi',
            ],
    },
    {
      icon: Store,
      accent: 'amber',
      title:
        currentLang === 'hi'
          ? 'व्यापारियों के लाभ'
          : currentLang === 'mr'
          ? 'व्यापाऱ्यांसाठी फायदे'
          : 'Benefits for Vendors',
      points:
        currentLang === 'hi'
          ? [
              'थोक खरीद आवश्यकता सीधे किसानों तक पहुंचाएं',
              'लाइसेंस सत्यापन के बाद भरोसेमंद खरीदार बैज पाएं',
              'सौदा व गेट पास रिकॉर्ड एक ही जगह प्रबंधित करें',
            ]
          : currentLang === 'mr'
          ? [
              'घाऊक खरेदीच्या मागण्या थेट शेतकऱ्यांपर्यंत पोहोचवा',
              'परवाना पडताळणीनंतर विश्वासू व्यापारी बॅज मिळवा',
              'व्यवहार आणि गेट पास एकाच ठिकाणी व्यवस्थापित करा',
            ]
          : [
              'Broadcast bulk requirements directly to Maharashtra growers',
              'Earn a Verified Buyer badge after quick publisher review',
              'Manage bids, enquiries, and gate passes in one dashboard',
            ],
    },
    {
      icon: Building2,
      accent: 'sky',
      title:
        currentLang === 'hi'
          ? 'APMC मंडी व सुरक्षा'
          : currentLang === 'mr'
          ? 'APMC व विश्वासार्हता'
          : 'Trust & APMC Governance',
      points:
        currentLang === 'hi'
          ? [
              'हर नए व्यापारी की पुष्टि प्रकाशक / मालिक करते हैं',
              'सभी उपयोगकर्ताओं के लिए सुरक्षित मोबाइल OTP लॉगिन',
              'पारदर्शी आवक, शुल्क और सौदा निगरानी',
            ]
          : currentLang === 'mr'
          ? [
              'प्रत्येक नवीन व्यापाऱ्याची पडताळणी मालक / प्रकाशक करतात',
              'सर्व वापरकर्त्यांसाठी सुरक्षित मोबाईल OTP लॉगिन',
              'पारदर्शक आवक, शुल्क आणि व्यवहार निरीक्षण',
            ]
          : [
              'Every new vendor is reviewed & confirmed by the Owner / Publisher',
              'Server-verified mobile OTP sign-in for all accounts',
              'Transparent yard arrivals, fee calculations, and trade records',
            ],
    },
  ];

  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${
        currentTheme === 'dark'
          ? 'dark bg-stone-950 text-stone-100'
          : 'bg-gradient-to-b from-sky-50/80 via-stone-50 to-stone-100/70 text-stone-900'
      }`}
    >
      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-stone-900/90 backdrop-blur-md border-b border-stone-200 dark:border-stone-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-700 text-white flex items-center justify-center shadow-xs shrink-0">
              <Sprout className="w-5 h-5 text-sky-200" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-base sm:text-lg font-black tracking-tight text-stone-900 dark:text-white truncate">
                  {currentLang === 'hi' ? (
                    <>कृषि<span className="text-sky-700 dark:text-sky-400"> बंधु</span></>
                  ) : currentLang === 'mr' ? (
                    <>कृषी<span className="text-sky-700 dark:text-sky-400"> बंधू</span></>
                  ) : (
                    <>Krishi<span className="text-sky-700 dark:text-sky-400">Bandhu</span></>
                  )}
                </span>
                <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800 px-1.5 py-0.5 rounded">
                  APMC Maharashtra
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-stone-500 dark:text-stone-400 font-medium truncate">
                {founderLabel}:{' '}
                <span className="font-bold text-stone-800 dark:text-stone-200">
                  {founderDisplayName}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenOwnerConsole}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 text-[11px] font-bold hover:bg-amber-100 dark:hover:bg-amber-900/50 transition cursor-pointer"
              title="Owner / Publisher Vendor Approval Console"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>
                {currentLang === 'hi' ? 'मालिक पैनल' : currentLang === 'mr' ? 'मालक पॅनेल' : 'Owner Panel'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('login-section')}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-bold transition cursor-pointer shadow-2xs"
            >
              <Lock className="w-3 h-3" />
              <span>
                {currentLang === 'hi' ? 'लॉगिन' : currentLang === 'mr' ? 'लॉगिन' : 'Sign In'}
              </span>
            </button>
            <ThemeToggle
              theme={currentTheme}
              onThemeChange={onThemeChange}
              currentLang={currentLang}
              compact
            />
            <LanguageSelector
              currentLang={currentLang}
              onLangChange={onLangChange}
              compact
            />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. Hero & Platform Overview */}
        <section className="max-w-7xl mx-auto px-3.5 sm:px-6 pt-6 sm:pt-10 pb-8 sm:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* Left: Description, Founder, CTAs */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider bg-sky-100 dark:bg-sky-950/90 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-700 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
                <span>
                  {currentLang === 'hi'
                    ? `${totalYards} महाराष्ट्र APMC मंडियां · ${liveRatesCount}+ लाइव भाव`
                    : currentLang === 'mr'
                    ? `${totalYards} महाराष्ट्र बाजार समित्या · ${liveRatesCount}+ थेट दर`
                    : `${totalYards} Maharashtra APMC Yards · ${liveRatesCount}+ Live Rates`}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-stone-900 dark:text-white leading-[1.12]">
                {currentLang === 'hi'
                  ? 'महाराष्ट्र के किसानों और व्यापारियों का विश्वसनीय डिजिटल मंडी मंच'
                  : currentLang === 'mr'
                  ? 'महाराष्ट्रातील शेतकरी व व्यापाऱ्यांसाठी विश्वासार्ह डिजिटल बाजारपेठ'
                  : 'Maharashtra’s Trusted Digital Mandi for Farmers & Verified Buyers'}
              </h1>

              <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
                {currentLang === 'hi'
                  ? 'कृषि बंधु किसानों, थोक व्यापारियों और APMC अधिकारियों को एक पारदर्शी मंच पर जोड़ता है। पहले अपनी जानकारी भरकर मोबाइल OTP सत्यापित करें — व्यापारियों की पुष्टि हमारे प्रकाशक / मालिक द्वारा की जाती है ताकि हर सौदा सुरक्षित रहे।'
                  : currentLang === 'mr'
                  ? 'कृषी बंधू शेतकरी, घाऊक व्यापारी आणि APMC अधिकाऱ्यांना एका पारदर्शक व्यासपीठावर जोडतो. प्रथम तुमचा तपशील भरून मोबाईल OTP पडताळणी करा — प्रत्येक व्यवहार सुरक्षित राहण्यासाठी व्यापाऱ्यांची खात्री मालक / प्रकाशक करतात.'
                  : 'Krishi Bandhu connects Maharashtra farmers, wholesale vendors, and APMC officials on one transparent platform. Enter your details and verify with mobile OTP — new vendors are manually reviewed and approved by the Owner / Publisher to keep trading safe and trustworthy.'}
              </p>

              {/* Action CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection('login-section')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-sm shadow-md transition cursor-pointer active:scale-98"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {currentLang === 'hi'
                      ? 'विवरण भरें व OTP लॉगिन करें'
                      : currentLang === 'mr'
                      ? 'तपशील भरा व OTP लॉगिन करा'
                      : 'Enter Details & OTP Login'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('features-section')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 font-semibold text-sm transition cursor-pointer"
                >
                  <span>
                    {currentLang === 'hi'
                      ? 'फीचर्स व लाभ देखें'
                      : currentLang === 'mr'
                      ? 'वैशिष्ट्ये व फायदे पहा'
                      : 'Explore Features & Benefits'}
                  </span>
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>

              {/* Founder Showcase Card */}
              <div className="bg-gradient-to-r from-sky-950 via-blue-950 to-stone-900 text-white rounded-2xl p-4 sm:p-5 border border-sky-700/60 shadow-lg max-w-2xl">
                <div className="flex items-center gap-3.5 sm:gap-4">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-stone-950 font-black text-lg sm:text-xl flex items-center justify-center shadow-md shrink-0 ring-2 ring-amber-300/60">
                    SM
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-amber-400 text-stone-950 px-2 py-0.5 rounded-full">
                        <Award className="w-3 h-3" />
                        <span>{founderLabel} & Publisher</span>
                      </span>
                      <span className="text-[11px] text-sky-300 font-semibold">
                        Krishi Bandhu
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-black tracking-tight text-white mt-1">
                      {founderDisplayName}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-sky-100/85 mt-0.5 leading-snug">
                      {currentLang === 'hi'
                        ? 'पारदर्शी मंडी भाव, सुरक्षित व्यापार और हर नए व्यापारी की व्यक्तिगत पुष्टि।'
                        : currentLang === 'mr'
                        ? 'पारदर्शक बाजारभाव, सुरक्षित व्यापार आणि प्रत्येक नवीन व्यापाऱ्याची प्रत्यक्ष खात्री.'
                        : 'Driving transparent APMC pricing, direct farmer earnings, and owner-verified buyer safety.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3-Step Login Flow Preview */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-2xl pt-1">
                <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl p-2.5 sm:p-3">
                  <span className="inline-flex w-6 h-6 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 text-[11px] font-black items-center justify-center mb-1.5">
                    1
                  </span>
                  <strong className="block text-[11px] sm:text-xs text-stone-900 dark:text-white leading-tight">
                    {currentLang === 'hi' ? 'विवरण भरें' : currentLang === 'mr' ? 'तपशील भरा' : 'Enter Details'}
                  </strong>
                  <span className="block text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                    {currentLang === 'hi' ? 'नाम, मोबाइल, पता' : currentLang === 'mr' ? 'नाव, मोबाईल, पत्ता' : 'Name, phone & info'}
                  </span>
                </div>
                <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl p-2.5 sm:p-3">
                  <span className="inline-flex w-6 h-6 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 text-[11px] font-black items-center justify-center mb-1.5">
                    2
                  </span>
                  <strong className="block text-[11px] sm:text-xs text-stone-900 dark:text-white leading-tight">
                    {currentLang === 'hi' ? 'OTP सत्यापन' : currentLang === 'mr' ? 'OTP पडताळणी' : 'Verify OTP'}
                  </strong>
                  <span className="block text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                    {currentLang === 'hi' ? '4-अंकीय कोड' : currentLang === 'mr' ? '४-अंकी कोड' : 'Secure 4-digit SMS'}
                  </span>
                </div>
                <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl p-2.5 sm:p-3">
                  <span className="inline-flex w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[11px] font-black items-center justify-center mb-1.5">
                    3
                  </span>
                  <strong className="block text-[11px] sm:text-xs text-stone-900 dark:text-white leading-tight">
                    {currentLang === 'hi' ? 'प्रवेश / पुष्टि' : currentLang === 'mr' ? 'प्रवेश / मंजुरी' : 'Enter / Approve'}
                  </strong>
                  <span className="block text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                    {currentLang === 'hi' ? 'व्यापारी: मालिक पुष्टि' : currentLang === 'mr' ? 'व्यापारी: मालक मंजुरी' : 'Vendors: owner check'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: User Details + OTP Login Card */}
            <div id="login-section" className="lg:col-span-5 scroll-mt-20">
              <div className="bg-white dark:bg-stone-900 rounded-3xl shadow-xl border border-stone-200 dark:border-stone-800 overflow-hidden">
                {/* Card Header */}
                <div className="bg-gradient-to-r from-sky-900 via-sky-800 to-blue-900 text-white px-5 py-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                      <Lock className="w-5 h-5 text-sky-200" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold tracking-tight truncate">
                        {currentLang === 'hi'
                          ? 'पंजीकरण व OTP लॉगिन'
                          : currentLang === 'mr'
                          ? 'नोंदणी व OTP लॉगिन'
                          : 'Details & OTP Sign In'}
                      </h2>
                      <p className="text-[11px] text-sky-200 truncate">
                        {step === 'details'
                          ? currentLang === 'hi'
                            ? 'चरण 1/2: पहले अपनी जानकारी भरें'
                            : currentLang === 'mr'
                            ? 'टप्पा १/२: प्रथम तुमची माहिती भरा'
                            : 'Step 1 of 2: Enter your details first'
                          : step === 'otp'
                          ? currentLang === 'hi'
                            ? 'चरण 2/2: मोबाइल OTP सत्यापित करें'
                            : currentLang === 'mr'
                            ? 'टप्पा २/२: मोबाईल OTP पडताळा'
                            : 'Step 2 of 2: Verify your mobile OTP'
                          : 'Owner Confirmation Status'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black bg-amber-400 text-stone-950 px-2 py-0.5 rounded-full uppercase shrink-0">
                    {step === 'pending' ? 'Review' : 'OTP'}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="grid grid-cols-3 text-[10px] font-bold border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60">
                  <div
                    className={`py-2 text-center border-b-2 transition ${
                      step === 'details'
                        ? 'border-sky-600 text-sky-700 dark:text-sky-400'
                        : 'border-sky-500/40 text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    1. Details
                  </div>
                  <div
                    className={`py-2 text-center border-b-2 transition ${
                      step === 'otp'
                        ? 'border-sky-600 text-sky-700 dark:text-sky-400'
                        : step === 'pending'
                        ? 'border-sky-500/40 text-stone-500 dark:text-stone-400'
                        : 'border-transparent text-stone-400'
                    }`}
                  >
                    2. OTP
                  </div>
                  <div
                    className={`py-2 text-center border-b-2 transition ${
                      step === 'pending'
                        ? 'border-amber-500 text-amber-700 dark:text-amber-300'
                        : 'border-transparent text-stone-400'
                    }`}
                  >
                    3. Access
                  </div>
                </div>

                {/* SMS Delivery Status / Preview Banner */}
                {smsBanner && step === 'otp' && (
                  <div className={`${otpDeliveryMode === 'sms' ? 'bg-sky-900 border-sky-600/60' : 'bg-sky-950 border-amber-500/50'} text-white px-4 py-3 border-b flex items-start justify-between gap-2 text-xs`}>
                    <div className="flex items-start gap-2 min-w-0">
                      <MessageSquare className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                      <div className="min-w-0 space-y-0.5">
                        <span className="font-bold text-amber-300 block text-[10px] uppercase tracking-wide">
                          {otpDeliveryMode === 'sms'
                            ? 'SMS Sent to Your Phone'
                            : 'Preview Mode · SMS Gateway Not Connected'}
                        </span>
                        <span className="font-mono text-sky-100 text-[11px] break-words block">
                          {smsBanner}
                        </span>
                        {smsNotice && otpDeliveryMode === 'preview' && (
                          <span className="text-[10px] text-amber-200/90 block leading-snug">
                            {smsNotice}
                          </span>
                        )}
                      </div>
                    </div>
                    {demoExtractedOtp && otpDeliveryMode === 'preview' && (
                      <button
                        type="button"
                        onClick={() => setEnteredOtp(demoExtractedOtp)}
                        className="px-2.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-lg text-[10px] shrink-0 transition cursor-pointer"
                      >
                        Auto-fill
                      </button>
                    )}
                  </div>
                )}

                <div className="p-4 sm:p-5 space-y-4">
                  {/* Role Selector (visible in details step) */}
                  {step !== 'pending' && (
                    <div>
                      <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider mb-1.5">
                        {currentLang === 'hi'
                          ? 'भूमिका चुनें:'
                          : currentLang === 'mr'
                          ? 'भूमिका निवडा:'
                          : 'Select Role:'}
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleRoleSelect('farmer')}
                          className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center gap-1 cursor-pointer ${
                            selectedRole === 'farmer'
                              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/70 text-sky-900 dark:text-sky-200 ring-2 ring-sky-500/30 font-bold'
                              : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/40 text-stone-600 dark:text-stone-400'
                          }`}
                        >
                          <Sprout className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                          <span className="text-[11px] font-bold">
                            {currentLang === 'hi' ? 'किसान' : currentLang === 'mr' ? 'शेतकरी' : 'Farmer'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRoleSelect('vendor')}
                          className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center gap-1 cursor-pointer ${
                            selectedRole === 'vendor'
                              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/30 font-bold'
                              : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/40 text-stone-600 dark:text-stone-400'
                          }`}
                        >
                          <Store className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          <span className="text-[11px] font-bold">
                            {currentLang === 'hi' ? 'व्यापारी' : currentLang === 'mr' ? 'व्यापारी' : 'Vendor'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRoleSelect('apmc')}
                          className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center gap-1 cursor-pointer ${
                            selectedRole === 'apmc'
                              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/70 text-sky-900 dark:text-sky-200 ring-2 ring-sky-500/30 font-bold'
                              : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/40 text-stone-600 dark:text-stone-400'
                          }`}
                        >
                          <Building2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                          <span className="text-[11px] font-bold">APMC</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Vendor Owner Confirmation Policy Notice */}
                  {selectedRole === 'vendor' && step === 'details' && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/70 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                      <BadgeCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span className="leading-snug">
                        {currentLang === 'hi'
                          ? 'महत्वपूर्ण: OTP सत्यापन के बाद नए व्यापारियों के विवरण व लाइसेंस की जांच मालिक/प्रकाशक (सोमनाथ महाजन) करेंगे। पुष्टि के बाद ही प्रवेश मिलेगा।'
                          : currentLang === 'mr'
                          ? 'महत्वाचे: OTP पडताळणीनंतर नवीन व्यापाऱ्यांचा तपशील व परवाना मालक/प्रकाशक (सोमनाथ महाजन) तपासतील. मंजुरीनंतरच प्रवेश मिळेल.'
                          : 'Owner Confirmation Required: After OTP verification, new vendor details & APMC license are reviewed by the Publisher / Owner (Somnath Mahajan) before portal access is granted.'}
                      </span>
                    </div>
                  )}

                  {/* STEP 1: Full User Details Form */}
                  {step === 'details' && (
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                            {currentLang === 'hi' ? 'पूरा नाम *' : currentLang === 'mr' ? 'पूर्ण नाव *' : 'Full Name *'}
                          </label>
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => {
                              setName(e.target.value);
                              resetFormErrors();
                            }}
                            placeholder={selectedRole === 'vendor' ? 'Contact person name' : 'e.g. Ramesh Patil'}
                            className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950 focus:ring-2 focus:ring-sky-600 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                            {currentLang === 'hi' ? 'मोबाइल नंबर *' : currentLang === 'mr' ? 'मोबाईल नंबर *' : 'Mobile Number *'}
                          </label>
                          <div className="relative">
                            <input
                              type="tel"
                              required
                              value={phone}
                              onChange={(e) => {
                                setPhone(e.target.value);
                                resetFormErrors();
                              }}
                              placeholder="+91 98XXX XXXXX"
                              className="w-full px-3 py-2 pr-8 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950 font-mono font-semibold focus:ring-2 focus:ring-sky-600 focus:outline-none"
                            />
                            <Phone className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-2.5" />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                          {currentLang === 'hi'
                            ? 'गांव / शहर / मंडी *'
                            : currentLang === 'mr'
                            ? 'गाव / शहर / बाजार *'
                            : 'Village / City / Mandi *'}
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            required
                            value={location}
                            onChange={(e) => {
                              setLocation(e.target.value);
                              resetFormErrors();
                            }}
                            placeholder="e.g. Niphad, Nashik"
                            className="w-full px-3 py-2 pr-8 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950 focus:ring-2 focus:ring-sky-600 focus:outline-none"
                          />
                          <MapPin className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-2.5" />
                        </div>
                      </div>

                      {/* Farmer-specific fields */}
                      {selectedRole === 'farmer' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                              Farm / FPO Name
                            </label>
                            <input
                              type="text"
                              value={farmName}
                              onChange={(e) => setFarmName(e.target.value)}
                              placeholder="Optional"
                              className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                              Main Crops
                            </label>
                            <input
                              type="text"
                              value={primaryCrops}
                              onChange={(e) => setPrimaryCrops(e.target.value)}
                              placeholder="e.g. Onion, Tomato"
                              className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                            />
                          </div>
                        </div>
                      )}

                      {/* Vendor-specific fields (for Owner/Publisher Review) */}
                      {selectedRole === 'vendor' && (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                                Company / Firm Name *
                              </label>
                              <input
                                type="text"
                                required
                                value={companyName}
                                onChange={(e) => {
                                  setCompanyName(e.target.value);
                                  resetFormErrors();
                                }}
                                placeholder="e.g. Mahajan Agro Traders"
                                className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                              />
                            </div>
                            <div>
                              <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                                APMC License No. *
                              </label>
                              <div className="relative">
                                <input
                                  type="text"
                                  required
                                  value={apmcLicenseNumber}
                                  onChange={(e) => {
                                    setApmcLicenseNumber(e.target.value);
                                    resetFormErrors();
                                  }}
                                  placeholder="e.g. MH-VASHI-2026-104"
                                  className="w-full px-3 py-2 pr-8 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                                />
                                <FileBadge2 className="w-3.5 h-3.5 text-amber-500 absolute right-2.5 top-2.5" />
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                              Full Business Address *
                            </label>
                            <input
                              type="text"
                              required
                              value={businessAddress}
                              onChange={(e) => {
                                setBusinessAddress(e.target.value);
                                resetFormErrors();
                              }}
                              placeholder="Gala / Shop No., Market Yard, City"
                              className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                                GST Number (Optional)
                              </label>
                              <input
                                type="text"
                                value={gstNumber}
                                onChange={(e) => setGstNumber(e.target.value)}
                                placeholder="27AAAAA0000A1Z5"
                                className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                                Email (Optional)
                              </label>
                              <div className="relative">
                                <input
                                  type="email"
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  placeholder="buyer@firm.com"
                                  className="w-full px-3 py-2 pr-8 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                                />
                                <Mail className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-2.5" />
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                              Monthly Buying Volume (Optional)
                            </label>
                            <input
                              type="text"
                              value={expectedMonthlyVolume}
                              onChange={(e) => setExpectedMonthlyVolume(e.target.value)}
                              placeholder="e.g. 200 Quintals / month"
                              className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                            />
                          </div>
                        </div>
                      )}

                      {/* APMC-specific fields */}
                      {selectedRole === 'apmc' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                              APMC Board / Yard
                            </label>
                            <input
                              type="text"
                              value={organization}
                              onChange={(e) => setOrganization(e.target.value)}
                              placeholder="e.g. Lasalgaon APMC"
                              className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                              Designation
                            </label>
                            <input
                              type="text"
                              value={designation}
                              onChange={(e) => setDesignation(e.target.value)}
                              placeholder="e.g. Market Inspector"
                              className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-950"
                            />
                          </div>
                        </div>
                      )}

                      {formError && (
                        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{formError}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={handleRequestOtp}
                        className="w-full py-3 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>
                          {isBusy
                            ? 'Sending OTP...'
                            : currentLang === 'hi'
                            ? 'OTP भेजें व सत्यापन करें'
                            : currentLang === 'mr'
                            ? 'OTP पाठवा व पडताळणी करा'
                            : 'Send OTP & Continue'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      {/* Optional Quick Demo Fill */}
                      <div className="pt-1 border-t border-stone-100 dark:border-stone-800">
                        <button
                          type="button"
                          onClick={() => setShowDemoPicker((v) => !v)}
                          className="w-full flex items-center justify-between text-[11px] font-semibold text-stone-500 dark:text-stone-400 hover:text-sky-700 dark:hover:text-sky-400 py-1 cursor-pointer"
                        >
                          <span>
                            {selectedRole === 'vendor'
                              ? 'Or fill an already-verified demo vendor'
                              : 'Or quick-fill a sample profile'}
                          </span>
                          {showDemoPicker ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {showDemoPicker && (
                          <div className="mt-1.5 space-y-1.5">
                            {DEMO_USERS.filter((u) => u.role === selectedRole).map((demo) => (
                              <button
                                key={demo.id}
                                type="button"
                                onClick={() => handleFillDemoProfile(demo)}
                                className="w-full flex items-center justify-between p-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 hover:border-sky-500 text-left transition cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <span className="block font-bold text-stone-900 dark:text-white truncate">
                                    {demo.name}
                                  </span>
                                  <span className="block text-[10px] text-stone-500 dark:text-stone-400 truncate">
                                    {demo.organization} · {demo.phone}
                                  </span>
                                </div>
                                <span className="text-[10px] font-bold text-sky-700 dark:text-sky-400 shrink-0">
                                  Fill
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* STEP 2: Server-Verified 4-Digit OTP */}
                  {step === 'otp' && (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                      <div className="bg-sky-50 dark:bg-sky-950/50 p-4 rounded-2xl border border-sky-300 dark:border-sky-800 text-center space-y-2">
                        <span className="text-[11px] font-bold text-sky-800 dark:text-sky-300 uppercase tracking-wider block">
                          {currentLang === 'hi'
                            ? '4-अंकीय OTP दर्ज करें'
                            : currentLang === 'mr'
                            ? '४-अंकी OTP टाका'
                            : 'Enter 4-Digit Verification OTP'}
                        </span>
                        <p className="text-xs text-stone-600 dark:text-stone-300">
                          Sent to <strong className="font-mono">{phone}</strong>
                        </p>
                        <div className="py-1 flex items-center justify-center">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            autoFocus
                            required
                            placeholder="• • • •"
                            value={enteredOtp}
                            onChange={(e) => {
                              setEnteredOtp(e.target.value.replace(/\D/g, ''));
                              resetFormErrors();
                            }}
                            className="w-48 text-center tracking-[0.8em] text-2xl font-black font-mono py-2.5 px-3 bg-white dark:bg-stone-950 border-2 border-sky-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400"
                          />
                        </div>
                        <div className="flex items-center justify-center text-[11px] text-stone-500 dark:text-stone-400">
                          {countdown > 0 ? (
                            <span>Resend OTP in {countdown}s</span>
                          ) : (
                            <button
                              type="button"
                              onClick={handleRequestOtp}
                              className="text-sky-700 dark:text-sky-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Resend OTP</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {formError && (
                        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{formError}</span>
                        </div>
                      )}

                      <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setStep('details');
                            setSmsBanner(null);
                            resetFormErrors();
                          }}
                          className="px-4 py-2.5 border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Edit Details
                        </button>
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="flex-1 py-2.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                        >
                          <ShieldCheck className="w-4 h-4 text-sky-200" />
                          <span>
                            {isBusy
                              ? 'Verifying...'
                              : selectedRole === 'vendor'
                              ? 'Verify OTP & Submit for Approval'
                              : 'Verify OTP & Enter App'}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* STEP 3 (Vendors Only): Pending / Declined Owner Confirmation Screen */}
                  {step === 'pending' && pendingApp && (
                    <div className="space-y-4 text-xs">
                      <div
                        className={`p-4 rounded-2xl border text-center space-y-2 ${
                          pendingApp.status === 'rejected'
                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
                            : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/70'
                        }`}
                      >
                        <div className="flex justify-center">
                          {pendingApp.status === 'rejected' ? (
                            <XCircle className="w-10 h-10 text-rose-600 dark:text-rose-400" />
                          ) : (
                            <Clock className="w-10 h-10 text-amber-600 dark:text-amber-400" />
                          )}
                        </div>
                        <h3 className="text-base font-black text-stone-900 dark:text-white">
                          {pendingApp.status === 'rejected'
                            ? 'Vendor Application Declined'
                            : 'Pending Owner Confirmation'}
                        </h3>
                        <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                          {pendingApp.status === 'rejected'
                            ? 'The Publisher / Owner declined your current submission. Please review the note below, update your details, and resubmit.'
                            : `Your mobile OTP is verified! Your vendor profile is awaiting review and confirmation from the Publisher / Owner (${founderDisplayName}).`}
                        </p>
                      </div>

                      <div className="rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 p-3 space-y-1 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-stone-500">Application ID:</span>
                          <span className="font-mono font-bold text-stone-800 dark:text-stone-200">
                            {pendingApp.id.slice(-10).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-stone-500">Firm Name:</span>
                          <strong className="text-stone-800 dark:text-stone-200">
                            {pendingApp.companyName}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-stone-500">License No.:</span>
                          <span className="font-mono font-semibold text-stone-800 dark:text-stone-200">
                            {pendingApp.apmcLicenseNumber}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-stone-500">Mobile:</span>
                          <span className="font-mono text-stone-800 dark:text-stone-200">
                            {pendingApp.phone}
                          </span>
                        </div>
                        {pendingApp.ownerNote && (
                          <p className="pt-1.5 border-t border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 italic">
                            Note: {pendingApp.ownerNote}
                          </p>
                        )}
                      </div>

                      {statusFeedback && (
                        <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200">
                          {statusFeedback}
                        </div>
                      )}
                      {formError && (
                        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{formError}</span>
                        </div>
                      )}

                      <div className="space-y-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={handleCheckApprovalStatus}
                          className="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white font-bold flex items-center justify-center gap-2 cursor-pointer transition"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                          <span>Check Approval Status</span>
                        </button>
                        <button
                          type="button"
                          onClick={onOpenOwnerConsole}
                          className="w-full py-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/50 transition"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Are you the Owner/Publisher? Open Approval Panel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStep('details');
                            resetFormErrors();
                          }}
                          className="w-full py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 font-semibold cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-800"
                        >
                          Edit Details / Use Another Account
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Footer line inside card */}
                  <div className="pt-2.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2 text-[10px] text-stone-500 dark:text-stone-400">
                    <span>
                      {founderLabel}:{' '}
                      <strong className="text-stone-800 dark:text-stone-200">
                        {founderDisplayName}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={onOpenOwnerConsole}
                      className="text-amber-700 dark:text-amber-400 font-bold hover:underline cursor-pointer sm:hidden"
                    >
                      Owner Panel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Features Section */}
        <section
          id="features-section"
          className="scroll-mt-16 bg-white/80 dark:bg-stone-900/60 border-y border-stone-200 dark:border-stone-800 py-10 sm:py-14"
        >
          <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                {currentLang === 'hi'
                  ? 'प्लेटफ़ॉर्म विशेषताएं'
                  : currentLang === 'mr'
                  ? 'प्लॅटफॉर्मची वैशिष्ट्ये'
                  : 'Platform Features'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-stone-900 dark:text-white">
                {currentLang === 'hi'
                  ? 'खेती से मंडी तक सब कुछ एक ही ऐप में'
                  : currentLang === 'mr'
                  ? 'शेतापासून बाजार समितीपर्यंत सर्व काही एकाच ठिकाणी'
                  : 'Everything You Need From Farmgate to APMC Yard'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {features.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-2.5 shadow-2xs hover:shadow-md transition"
                  >
                    <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-400 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-white">
                      {feat.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Benefits by Role Section */}
        <section className="max-w-7xl mx-auto px-3.5 sm:px-6 py-10 sm:py-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              {currentLang === 'hi'
                ? 'फायदे और सुरक्षा'
                : currentLang === 'mr'
                ? 'फायदे आणि सुरक्षितता'
                : 'Benefits & Safety'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-stone-900 dark:text-white">
              {currentLang === 'hi'
                ? 'हर उपयोगकर्ता के लिए पारदर्शी लाभ'
                : currentLang === 'mr'
                ? 'प्रत्येक वापरकर्त्यासाठी पारदर्शक फायदे'
                : 'Built for Farmers, Verified Vendors & Mandi Officials'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {roleBenefits.map((group, idx) => {
              const Icon = group.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-4 shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        group.accent === 'amber'
                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400'
                          : group.accent === 'sky'
                          ? 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-400'
                          : 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-400'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-stone-900 dark:text-white">
                      {group.title}
                    </h3>
                  </div>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-stone-600 dark:text-stone-300">
                    {group.points.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* Bottom CTA */}
          <div className="rounded-3xl bg-gradient-to-r from-sky-900 via-blue-900 to-stone-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
            <div className="space-y-1">
              <h3 className="text-lg sm:text-xl font-black tracking-tight">
                {currentLang === 'hi'
                  ? 'आज ही कृषि बंधु से जुड़ें'
                  : currentLang === 'mr'
                  ? 'आजच कृषी बंधू मध्ये सामील व्हा'
                  : 'Ready to Trade Safely on Krishi Bandhu?'}
              </h3>
              <p className="text-xs sm:text-sm text-sky-100/85">
                {founderLabel}: <strong>{founderDisplayName}</strong> · APMC Maharashtra Direct Mandi Network
              </p>
            </div>
            <button
              type="button"
              onClick={() => scrollToSection('login-section')}
              className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs sm:text-sm transition cursor-pointer shrink-0 flex items-center gap-2"
            >
              <span>
                {currentLang === 'hi'
                  ? 'लॉगिन सेक्शन पर जाएं'
                  : currentLang === 'mr'
                  ? 'लॉगिनकडे जा'
                  : 'Go to Login Form'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-5 px-4 border-t border-stone-200 dark:border-stone-800 bg-white/80 dark:bg-stone-900/80 text-center text-[11px] text-stone-500 dark:text-stone-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © 2026 {t.appName} · {founderLabel}:{' '}
            <strong className="text-stone-700 dark:text-stone-200">{founderDisplayName}</strong> · APMC Maharashtra
          </span>
          <button
            type="button"
            onClick={onOpenOwnerConsole}
            className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Owner / Publisher Vendor Approval Panel</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
