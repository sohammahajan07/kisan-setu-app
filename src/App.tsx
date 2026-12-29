import React, { useState, useEffect, useCallback } from 'react';
import {
  Role,
  Language,
  ProduceListing,
  VendorRequirement,
  BidOffer,
  MandiRate,
  GatePass,
  UserProfile,
  ContactEnquiry,
  ThemeMode,
  ApmcFeedMeta,
  VendorApplication
} from './types/market';
import {
  getStoredListings,
  saveStoredListings,
  getStoredRequirements,
  saveStoredRequirements,
  getStoredMandiRates,
  saveStoredMandiRates,
  getStoredBids,
  saveStoredBids,
  getStoredGatePasses,
  saveStoredGatePasses,
  getStoredRole,
  saveStoredRole,
  getStoredLang,
  saveStoredLang,
  getStoredUser,
  saveStoredUser,
  getStoredEnquiries,
  saveStoredEnquiries,
  getStoredTheme,
  saveStoredTheme,
  getHasLoggedIn,
  saveHasLoggedIn
} from './utils/storage';
import { enrichMandiRatesWithPredictions } from './utils/ratePredictor';
import { calculateDealAmount } from './utils/units';
import { TRANSLATIONS } from './utils/translations';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PriceTicker } from './components/PriceTicker';
import { FarmerView } from './components/FarmerView';
import { VendorView } from './components/VendorView';
import { ApmcView } from './components/ApmcView';
import { PostProduceModal } from './components/PostProduceModal';
import { PostRequirementModal } from './components/PostRequirementModal';
import { ProduceDetailModal } from './components/ProduceDetailModal';
import { GatePassModal } from './components/GatePassModal';
import { LoginModal } from './components/LoginModal';
import { StartLoginPage } from './components/StartLoginPage';
import { OwnerApprovalModal } from './components/OwnerApprovalModal';
import { EnquiryModal } from './components/EnquiryModal';
import { PredictionDetailModal } from './components/PredictionDetailModal';
import { FarmerPresentationModal } from './components/FarmerPresentationModal';
import { Sprout, CheckCircle2, UserCheck } from 'lucide-react';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(getHasLoggedIn);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [isOwnerModalOpen, setIsOwnerModalOpen] = useState<boolean>(false);
  const [lastReviewedApplication, setLastReviewedApplication] = useState<VendorApplication | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile>(getStoredUser);
  const [role, setRole] = useState<Role>(() => getStoredUser().role);
  const [lang, setLang] = useState<Language>(getStoredLang);
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme);
  const [listings, setListings] = useState<ProduceListing[]>(getStoredListings);

  // Apply dark mode class to html element and persist
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
    saveStoredTheme(theme);
  }, [theme]);
  const [requirements, setRequirements] = useState<VendorRequirement[]>(getStoredRequirements);
  const [mandiRates, setMandiRates] = useState<MandiRate[]>(getStoredMandiRates);
  const [feedMeta, setFeedMeta] = useState<ApmcFeedMeta>({
    source: 'live-auction-feed',
    sourceLabel: 'Live APMC Auction Stream',
    apiConfigured: false,
    lastSyncedAt: new Date().toISOString(),
    pollIntervalSeconds: 30,
    tickCount: 0,
    totalYards: 6,
    isLoading: false,
    error: null,
  });
  const [bids, setBids] = useState<BidOffer[]>(getStoredBids);
  const [gatePasses, setGatePasses] = useState<GatePass[]>(getStoredGatePasses);
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>(getStoredEnquiries);

  // Modals (store IDs for live data so open modals reflect continuous updates)
  const [isSellModalOpen, setIsSellModalOpen] = useState<boolean>(false);
  const [isReqModalOpen, setIsReqModalOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginTargetRole, setLoginTargetRole] = useState<Role>(() => getStoredUser().role);
  const [loginLockReason, setLoginLockReason] = useState<string | undefined>(undefined);
  const [isPresentationOpen, setIsPresentationOpen] = useState<boolean>(false);
  const [inspectingListingId, setInspectingListingId] = useState<string | null>(null);
  const [viewingGatePass, setViewingGatePass] = useState<GatePass | null>(null);
  const [tickerSelectedRateId, setTickerSelectedRateId] = useState<string | null>(null);

  const inspectingListing = inspectingListingId
    ? listings.find((l) => l.id === inspectingListingId) || null
    : null;
  const tickerSelectedRate = tickerSelectedRateId
    ? mandiRates.find((r) => r.id === tickerSelectedRateId) || null
    : null;

  // Fetch continuously updated APMC rates from backend API proxy
  const fetchLiveApmcRates = useCallback(async (forceRefresh = false) => {
    setFeedMeta((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const url = forceRefresh ? '/api/apmc-rates?refresh=1' : '/api/apmc-rates';
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (Array.isArray(data?.rates) && data.rates.length > 0) {
        const enriched = enrichMandiRatesWithPredictions(data.rates, true);
        setMandiRates(enriched);
        saveStoredMandiRates(enriched);
        setFeedMeta({
          source: data.source || 'live-auction-feed',
          sourceLabel: data.sourceLabel || 'Live APMC Auction Stream',
          apiConfigured: Boolean(data.apiConfigured),
          lastSyncedAt: data.lastSyncedAt || new Date().toISOString(),
          pollIntervalSeconds: Number(data.pollIntervalSeconds) || 30,
          tickCount: Number(data.tickCount) || 0,
          totalYards: Number(data.totalYards) || new Set(enriched.map((r) => r.mandiName)).size,
          isLoading: false,
          error: null,
          upstreamMessage: data.upstreamMessage,
        });
      } else {
        setFeedMeta((prev) => ({ ...prev, isLoading: false }));
      }
    } catch {
      setFeedMeta((prev) => ({
        ...prev,
        source: 'offline-cache',
        sourceLabel: 'Cached APMC Rates (retrying...)',
        isLoading: false,
        error: 'Unable to reach live APMC API; displaying cached rates.',
      }));
    }
  }, []);

  useEffect(() => {
    fetchLiveApmcRates(false);
    const interval = setInterval(() => {
      fetchLiveApmcRates(false);
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchLiveApmcRates]);

  const handleOpenLoginModal = (targetRole?: Role, lockReason?: string) => {
    setLoginTargetRole(targetRole || role);
    setLoginLockReason(lockReason);
    setIsLoginModalOpen(true);
  };
  const [enquiryContext, setEnquiryContext] = useState<{
    targetId: string;
    targetName: string;
    targetRole: 'farmer' | 'vendor';
    referenceType: 'produce' | 'requirement';
    referenceId: string;
    referenceTitle: string;
  } | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const t = TRANSLATIONS[lang];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleRoleChange = (newRole: Role) => {
    // Role Gate: Farmer cannot view Vendor portal/profiles without OTP login
    if (newRole === 'vendor' && currentUser.role === 'farmer') {
      const lockReason =
        lang === 'hi'
          ? 'व्यापारी (Vendor) प्रोफाइल व पोर्टल देखने के लिए व्यापारी मोबाइल नंबर और OTP से सत्यापन आवश्यक है।'
          : lang === 'mr'
          ? 'व्यापारी प्रोफाईल व मागण्या पाहण्यासाठी व्यापारी मोबाईल नंबर आणि OTP पडताळणी आवश्यक आहे.'
          : 'Accessing the Vendor Portal and Buyer profiles requires OTP verification with a registered Vendor Mobile Number.';
      handleOpenLoginModal('vendor', lockReason);
      return;
    }

    // Role Gate: Vendor cannot view Farmer portal without OTP login
    if (newRole === 'farmer' && currentUser.role === 'vendor') {
      const lockReason =
        lang === 'hi'
          ? 'किसान (Farmer) पोर्टल देखने के लिए किसान मोबाइल नंबर और OTP से सत्यापन आवश्यक है।'
          : lang === 'mr'
          ? 'शेतकरी पोर्टल पाहण्यासाठी शेतकरी मोबाईल नंबर आणि OTP पडताळणी आवश्यक आहे.'
          : 'Accessing the Farmer Portal requires OTP verification with a registered Farmer Mobile Number.';
      handleOpenLoginModal('farmer', lockReason);
      return;
    }

    setRole(newRole);
    saveStoredRole(newRole);
  };

  const handleLangChange = (newLang: Language) => {
    setLang(newLang);
    saveStoredLang(newLang);
  };

  const handleLogin = (user: UserProfile, token?: string) => {
    setCurrentUser(user);
    saveStoredUser(user);
    setRole(user.role);
    saveStoredRole(user.role);
    if (token) setAuthToken(token);
    saveHasLoggedIn(true);
    setIsAuthenticated(true);
    showToast(`Logged in successfully as ${user.name} (${user.role.toUpperCase()})`);
  };

  const handleLogout = () => {
    saveHasLoggedIn(false);
    setAuthToken(null);
    setIsAuthenticated(false);
    setIsLoginModalOpen(false);
    setLoginLockReason(undefined);
  };

  // Reference authToken to track session presence cleanly
  void authToken;

  // Add Produce
  const handleAddListing = (newListingData: Omit<ProduceListing, 'id' | 'createdAt' | 'bidsCount'>) => {
    const newListing: ProduceListing = {
      ...newListingData,
      id: `lot-${Date.now()}`,
      createdAt: 'Just now',
      bidsCount: 0,
    };
    const updated = [newListing, ...listings];
    setListings(updated);
    saveStoredListings(updated);
    showToast(`Produce lot for ${newListing.vegetableName} listed! Contact details protected.`);
  };

  // Add Requirement
  const handleAddRequirement = (newReqData: Omit<VendorRequirement, 'id' | 'createdAt' | 'matchedListingsCount'>) => {
    const newReq: VendorRequirement = {
      ...newReqData,
      id: `req-${Date.now()}`,
      createdAt: 'Just now',
      matchedListingsCount: 1,
    };
    const updated = [newReq, ...requirements];
    setRequirements(updated);
    saveStoredRequirements(updated);
    showToast(`Requirement for ${newReq.vegetableName} broadcast!`);
  };

  // Place Bid
  const handlePlaceBid = (bidData: Omit<BidOffer, 'id' | 'createdAt' | 'status'>) => {
    const newBid: BidOffer = {
      ...bidData,
      id: `bid-${Date.now()}`,
      status: 'pending',
      createdAt: 'Just now',
    };
    const updatedBids = [newBid, ...bids];
    setBids(updatedBids);
    saveStoredBids(updatedBids);

    const updatedListings = listings.map((l) =>
      l.id === bidData.listingId ? { ...l, bidsCount: l.bidsCount + 1 } : l
    );
    setListings(updatedListings);
    saveStoredListings(updatedListings);
    showToast(`Purchase offer of ₹${newBid.offeredPricePerKg}/kg submitted!`);
  };

  // Accept Bid & Generate Official Gate Pass
  const handleAcceptBid = (bid: BidOffer, listing: ProduceListing) => {
    const updatedBids = bids.map((b) =>
      b.id === bid.id ? { ...b, status: 'accepted' as const } : b
    );
    setBids(updatedBids);
    saveStoredBids(updatedBids);

    const updatedListings = listings.map((l) =>
      l.id === listing.id ? { ...l, status: 'sold' as const } : l
    );
    setListings(updatedListings);
    saveStoredListings(updatedListings);

    // Also approve contact details sharing automatically upon contract acceptance
    const updatedEnquiries = enquiries.map((e) =>
      e.referenceId === listing.id ? { ...e, status: 'approved' as const } : e
    );
    setEnquiries(updatedEnquiries);
    saveStoredEnquiries(updatedEnquiries);

    const totalAmount = calculateDealAmount(bid.offeredQuantity, bid.unit, bid.offeredPricePerKg);
    const mandiFeePercent = 1.05;
    const mandiFeeAmount = Math.round((totalAmount * mandiFeePercent) / 100);

    const generatedPass: GatePass = {
      passNumber: `APMC/${listing.mandiYard.slice(0, 3).toUpperCase()}/2026/G-${Math.floor(1000 + Math.random() * 9000)}`,
      farmerName: listing.farmerName,
      vendorName: bid.vendorName,
      mandiName: listing.mandiYard,
      commodity: `${listing.vegetableName} (${listing.qualityGrade})`,
      quantity: bid.offeredQuantity,
      unit: bid.unit,
      ratePerKg: bid.offeredPricePerKg,
      totalAmount,
      mandiFeePercent,
      mandiFeeAmount,
      vehicleNumber: 'MH-15-EG-4921',
      gateNumber: 'Gate 4 Weighbridge',
      issueTimestamp: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      qrData: `APMC-SAUDA-${listing.id}-${bid.id}`,
      status: 'ISSUED',
    };

    const updatedPasses = [generatedPass, ...gatePasses];
    setGatePasses(updatedPasses);
    saveStoredGatePasses(updatedPasses);

    setViewingGatePass(generatedPass);
    showToast(`Bid accepted! Contact details shared & APMC Gate Pass generated.`);
  };

  // Counter Bid
  const handleCounterBid = (bidId: string, counterPrice: number) => {
    const updatedBids = bids.map((b) =>
      b.id === bidId
        ? { ...b, status: 'countered' as const, counterPricePerKg: counterPrice }
        : b
    );
    setBids(updatedBids);
    saveStoredBids(updatedBids);
    showToast(`Counter offer of ₹${counterPrice}/kg sent.`);
  };

  // Reject Bid
  const handleRejectBid = (bidId: string) => {
    const updatedBids = bids.map((b) =>
      b.id === bidId ? { ...b, status: 'rejected' as const } : b
    );
    setBids(updatedBids);
    saveStoredBids(updatedBids);
    showToast(`Offer declined.`);
  };

  // Send Enquiry / Apply for Contact Details Sharing
  const handleSendEnquiry = (enquiryData: Omit<ContactEnquiry, 'id' | 'createdAt' | 'status'>) => {
    const newEnquiry: ContactEnquiry = {
      ...enquiryData,
      id: `enq-${Date.now()}`,
      status: 'pending',
      createdAt: 'Just now',
    };
    const updated = [newEnquiry, ...enquiries];
    setEnquiries(updated);
    saveStoredEnquiries(updated);
    showToast(t.enquirySent);
  };

  // Approve Enquiry -> Shares Mutual Contact Details between Farmer & Vendor!
  const handleApproveEnquiry = (enquiryId: string) => {
    const updated = enquiries.map((e) => {
      if (e.id !== enquiryId) return e;

      let farmerContact = e.farmerContact;
      let vendorContact = e.vendorContact;

      if (e.referenceType === 'produce') {
        const listing = listings.find((l) => l.id === e.referenceId);
        farmerContact = {
          name: listing?.farmerName || e.toUserName,
          phone: listing?.farmerPhone || '+91 98221 45678',
          farmAddress: listing?.exactFarmAddress || 'Patil Farm, Survey #44, Niphad, Nashik',
          location: listing?.farmLocation || 'Nashik, Maharashtra',
        };
        vendorContact = {
          name: e.fromUserName,
          companyName: e.fromUserName,
          phone: e.fromPhone || '+91 98190 77221',
          deliveryAddress: 'Sector 19 Cold Storage Hub, Vashi APMC, Navi Mumbai',
          location: e.fromLocation || 'Vashi APMC',
        };
      } else {
        const req = requirements.find((r) => r.id === e.referenceId);
        vendorContact = {
          name: req?.vendorName || e.toUserName,
          companyName: req?.companyName || 'FreshKart Wholesale',
          phone: req?.vendorPhone || '+91 98190 77221',
          deliveryAddress: req?.exactDeliveryAddress || 'Commercial Warehouse #B-4, Vashi APMC Complex',
          location: req?.deliveryLocation || 'Vashi, Maharashtra',
        };
        farmerContact = {
          name: e.fromUserName,
          phone: e.fromPhone || '+91 98221 45678',
          farmAddress: e.fromLocation || 'Gat #118, Rural Farm, Maharashtra',
          location: e.fromLocation || 'Maharashtra',
        };
      }

      return {
        ...e,
        status: 'approved' as const,
        farmerContact,
        vendorContact,
      };
    });

    setEnquiries(updated);
    saveStoredEnquiries(updated);
    showToast(t.sharedContactDetails);
  };

  // Reject Enquiry
  const handleRejectEnquiry = (enquiryId: string) => {
    const updated = enquiries.map((e) =>
      e.id === enquiryId ? { ...e, status: 'rejected' as const } : e
    );
    setEnquiries(updated);
    saveStoredEnquiries(updated);
    showToast(t.enquiryRejected);
  };

  const handleCreateGatePass = (newPass: GatePass) => {
    const updated = [newPass, ...gatePasses];
    setGatePasses(updated);
    saveStoredGatePasses(updated);
  };

  const pendingEnquiriesCount = enquiries.filter(
    (e) => e.status === 'pending' && (role === 'farmer' ? e.toRole === 'farmer' : e.toRole === 'vendor')
  ).length;

  const unreadBidsCount = bids.filter((b) => b.status === 'pending').length;

  const founderCredit =
    lang === 'hi' || lang === 'mr' ? 'संस्थापक: सोमनाथ महाजन' : 'Founder: Somnath Mahajan';

  if (!isAuthenticated) {
    return (
      <>
        <StartLoginPage
          currentLang={lang}
          onLangChange={handleLangChange}
          currentTheme={theme}
          onThemeChange={setTheme}
          onLogin={handleLogin}
          onOpenOwnerConsole={() => setIsOwnerModalOpen(true)}
          lastReviewedApplication={lastReviewedApplication}
          liveRatesCount={mandiRates.length}
          totalYards={feedMeta.totalYards || new Set(mandiRates.map((r) => r.mandiName)).size}
        />
        <OwnerApprovalModal
          isOpen={isOwnerModalOpen}
          onClose={() => setIsOwnerModalOpen(false)}
          currentLang={lang}
          ownerToken={ownerToken}
          onOwnerTokenChange={setOwnerToken}
          onApplicationReviewed={(app) => setLastReviewedApplication(app)}
        />
      </>
    );
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark bg-stone-950 text-stone-100' : 'bg-stone-100/70 text-stone-900'} flex flex-col font-sans selection:bg-emerald-200 transition-colors duration-200`}>
      
      {/* 1. Live APMC Price Ticker (Multilingual with 7D Predictions & Live API Sync) */}
      <PriceTicker
        rates={mandiRates}
        onSelectRate={(rate) => {
          setTickerSelectedRateId(rate.id);
        }}
        currentLang={lang}
        feedMeta={feedMeta}
        onRefreshRates={() => fetchLiveApmcRates(true)}
      />

      {/* 2. Top Header Navigation with Individual Login Profile */}
      <Header
        currentUser={currentUser}
        currentRole={role}
        onRoleChange={handleRoleChange}
        currentLang={lang}
        onLangChange={handleLangChange}
        currentTheme={theme}
        onThemeChange={setTheme}
        onOpenSellProduce={() => setIsSellModalOpen(true)}
        onOpenPostRequirement={() => setIsReqModalOpen(true)}
        onOpenLoginModal={handleOpenLoginModal}
        onOpenPresentation={() => setIsPresentationOpen(true)}
        pendingEnquiriesCount={pendingEnquiriesCount}
        unreadBidsCount={unreadBidsCount}
      />

      {/* 3. Toast Notifications (cleared above MobileBottomNav on mobile) */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-5 inset-x-3 sm:inset-x-auto sm:right-5 z-50 bg-stone-900 text-white px-4 py-3 rounded-xl shadow-lg border border-stone-700 flex items-center gap-2.5 text-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="flex-1">{toastMessage}</span>
        </div>
      )}

      {/* 4. Main Body Content based on active role */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {role === 'farmer' && (
          <FarmerView
            currentUser={currentUser}
            listings={listings}
            requirements={requirements}
            bids={bids}
            mandiRates={mandiRates}
            enquiries={enquiries}
            onOpenSellModal={() => setIsSellModalOpen(true)}
            onInspectProduce={(listing) => setInspectingListingId(listing.id)}
            onAcceptBid={handleAcceptBid}
            onCounterBid={handleCounterBid}
            onRejectBid={handleRejectBid}
            onRequestVendorEnquiry={(req) => {
              setEnquiryContext({
                targetId: req.vendorId,
                targetName: req.companyName,
                targetRole: 'vendor',
                referenceType: 'requirement',
                referenceId: req.id,
                referenceTitle: `${req.vegetableName} (${req.requiredQuantity} ${req.unit})`,
              });
            }}
            onApproveEnquiry={handleApproveEnquiry}
            onRejectEnquiry={handleRejectEnquiry}
            onSwitchUser={handleLogin}
            onOpenLoginModal={(targetRole, lockReason) => handleOpenLoginModal(targetRole || 'farmer', lockReason)}
            onOpenPresentation={() => setIsPresentationOpen(true)}
            currentLang={lang}
          />
        )}

        {role === 'vendor' && (
          <VendorView
            currentUser={currentUser}
            listings={listings}
            requirements={requirements}
            bids={bids}
            mandiRates={mandiRates}
            enquiries={enquiries}
            onOpenRequirementModal={() => setIsReqModalOpen(true)}
            onInspectProduce={(listing) => setInspectingListingId(listing.id)}
            onRequestFarmerEnquiry={(listing) => {
              setEnquiryContext({
                targetId: listing.farmerId,
                targetName: listing.farmerName,
                targetRole: 'farmer',
                referenceType: 'produce',
                referenceId: listing.id,
                referenceTitle: `${listing.vegetableName} (${listing.quantity} ${listing.unit})`,
              });
            }}
            onApproveEnquiry={handleApproveEnquiry}
            onRejectEnquiry={handleRejectEnquiry}
            onSwitchUser={handleLogin}
            onOpenLoginModal={(targetRole, lockReason) => handleOpenLoginModal(targetRole || 'vendor', lockReason)}
            currentLang={lang}
          />
        )}

        {role === 'apmc' && (
          <ApmcView
            currentUser={currentUser}
            mandiRates={mandiRates}
            gatePasses={gatePasses}
            onCreateGatePass={handleCreateGatePass}
            onViewGatePass={(pass) => setViewingGatePass(pass)}
            listings={listings}
            bids={bids}
            currentLang={lang}
            feedMeta={feedMeta}
            onRefreshRates={() => fetchLiveApmcRates(true)}
          />
        )}
      </main>

      {/* 5. Modals */}
      <PostProduceModal
        isOpen={isSellModalOpen}
        onClose={() => setIsSellModalOpen(false)}
        onSubmit={handleAddListing}
        mandiRates={mandiRates}
        currentUser={currentUser}
        currentLang={lang}
      />

      <PostRequirementModal
        isOpen={isReqModalOpen}
        onClose={() => setIsReqModalOpen(false)}
        onSubmit={handleAddRequirement}
        mandiRates={mandiRates}
        currentUser={currentUser}
        currentLang={lang}
      />

      <ProduceDetailModal
        listing={inspectingListing}
        isOpen={!!inspectingListing}
        onClose={() => setInspectingListingId(null)}
        mandiRates={mandiRates}
        onPlaceBid={handlePlaceBid}
        onRequestEnquiry={(listing) => {
          setEnquiryContext({
            targetId: listing.farmerId,
            targetName: listing.farmerName,
            targetRole: 'farmer',
            referenceType: 'produce',
            referenceId: listing.id,
            referenceTitle: `${listing.vegetableName} (${listing.quantity} ${listing.unit})`,
          });
        }}
        enquiries={enquiries}
        currentUser={currentUser}
        currentRole={role}
        currentLang={lang}
      />

      <GatePassModal
        gatePass={viewingGatePass}
        isOpen={!!viewingGatePass}
        onClose={() => setViewingGatePass(null)}
        currentLang={lang}
      />

      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          setLoginLockReason(undefined);
        }}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onOpenOwnerConsole={() => setIsOwnerModalOpen(true)}
        currentLang={lang}
        initialRole={loginTargetRole}
        lockReasonMessage={loginLockReason}
      />

      <OwnerApprovalModal
        isOpen={isOwnerModalOpen}
        onClose={() => setIsOwnerModalOpen(false)}
        currentLang={lang}
        ownerToken={ownerToken}
        onOwnerTokenChange={setOwnerToken}
        onApplicationReviewed={(app) => {
          setLastReviewedApplication(app);
          showToast(`Vendor "${app.companyName}" marked as ${app.status.toUpperCase()}.`);
        }}
      />

      {enquiryContext && (
        <EnquiryModal
          isOpen={!!enquiryContext}
          onClose={() => setEnquiryContext(null)}
          currentUser={currentUser}
          targetId={enquiryContext.targetId}
          targetName={enquiryContext.targetName}
          targetRole={enquiryContext.targetRole}
          referenceType={enquiryContext.referenceType}
          referenceId={enquiryContext.referenceId}
          referenceTitle={enquiryContext.referenceTitle}
          onSubmitEnquiry={handleSendEnquiry}
          currentLang={lang}
        />
      )}

      {/* 7-Day Rate Prediction & 4-Factor Intelligence Modal */}
      <PredictionDetailModal
        rate={tickerSelectedRate}
        onClose={() => setTickerSelectedRateId(null)}
        currentLang={lang}
      />

      {/* 2-Minute Playable Video Presentation Modal for Farmers */}
      <FarmerPresentationModal
        isOpen={isPresentationOpen}
        onClose={() => setIsPresentationOpen(false)}
        currentLang={lang}
      />

      {/* 6. Footer (extra bottom padding on mobile for fixed bottom nav) */}
      <footer className="bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 mt-8 sm:mt-12 pt-6 pb-24 md:pb-6 text-xs text-stone-500 dark:text-stone-400 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <Sprout className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span className="font-semibold text-stone-700 dark:text-stone-300">{t.appName}</span>
            <span>·</span>
            <span className="font-semibold text-emerald-800 dark:text-emerald-400">{founderCredit}</span>
            <span className="hidden sm:inline">·</span>
            <span>APMC & e-NAM Integrated</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 flex-wrap justify-center text-stone-600 dark:text-stone-400">
            <span>{t.officialMandiFeed}</span>
            <span className="hidden sm:inline">·</span>
            <span>{t.privacyNotice}</span>
            <span className="hidden sm:inline">·</span>
            <button
              type="button"
              onClick={() => setIsOwnerModalOpen(true)}
              className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Owner Panel</span>
            </button>
          </div>
        </div>
      </footer>

      {/* 7. Fixed Mobile Bottom Navigation */}
      <MobileBottomNav
        currentUser={currentUser}
        currentRole={role}
        onRoleChange={handleRoleChange}
        currentLang={lang}
        onOpenSellProduce={() => setIsSellModalOpen(true)}
        onOpenPostRequirement={() => setIsReqModalOpen(true)}
        onOpenPresentation={() => setIsPresentationOpen(true)}
        pendingEnquiriesCount={pendingEnquiriesCount}
      />

    </div>
  );
}
