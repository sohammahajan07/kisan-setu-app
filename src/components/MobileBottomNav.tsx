import React from 'react';
import { Role, Language, UserProfile } from '../types/market';
import { Sprout, Store, Building2, Plus, Lock, Play } from 'lucide-react';

interface MobileBottomNavProps {
  currentUser: UserProfile;
  currentRole: Role;
  onRoleChange: (role: Role) => void;
  currentLang: Language;
  onOpenSellProduce: () => void;
  onOpenPostRequirement: () => void;
  onOpenPresentation?: () => void;
  pendingEnquiriesCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentUser,
  currentRole,
  onRoleChange,
  currentLang,
  onOpenSellProduce,
  onOpenPostRequirement,
  onOpenPresentation,
  pendingEnquiriesCount,
}) => {
  const farmerLabel =
    currentLang === 'hi' ? 'किसान' : currentLang === 'mr' ? 'शेतकरी' : 'Farmer';
  const vendorLabel =
    currentLang === 'hi' ? 'व्यापारी' : currentLang === 'mr' ? 'व्यापारी' : 'Vendor';
  const apmcLabel =
    currentLang === 'hi' ? 'मंडी' : currentLang === 'mr' ? 'बाजार' : 'APMC';

  const isFarmerLocked = currentUser.role === 'vendor';
  const isVendorLocked = currentUser.role === 'farmer';

  const actionLabel =
    currentRole === 'farmer'
      ? currentLang === 'hi'
        ? 'बेचें'
        : currentLang === 'mr'
        ? 'विका'
        : 'Sell Lot'
      : currentRole === 'vendor'
      ? currentLang === 'hi'
        ? 'मांग'
        : currentLang === 'mr'
        ? 'मागणी'
        : 'Post Req'
      : currentLang === 'hi'
      ? 'वीडियो'
      : currentLang === 'mr'
      ? 'व्हिडिओ'
      : '2m Video';

  const handlePrimaryAction = () => {
    if (currentRole === 'farmer') {
      onOpenSellProduce();
    } else if (currentRole === 'vendor') {
      onOpenPostRequirement();
    } else if (onOpenPresentation) {
      onOpenPresentation();
    }
  };

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 dark:bg-stone-950/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-safe"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-4 items-center gap-1 px-2 pt-1.5">
        {/* Farmer */}
        <button
          type="button"
          onClick={() => onRoleChange('farmer')}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition active:scale-95 cursor-pointer ${
            currentRole === 'farmer'
              ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70'
              : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <div className="relative">
            <Sprout className={`w-5 h-5 ${currentRole === 'farmer' ? 'stroke-[2.5]' : ''}`} />
            {isFarmerLocked && (
              <span className="absolute -top-1 -right-2 bg-amber-400 text-stone-950 rounded-full p-0.5 shadow-2xs">
                <Lock className="w-2.5 h-2.5" />
              </span>
            )}
            {currentRole === 'farmer' && pendingEnquiriesCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-stone-950 text-[9px] font-black flex items-center justify-center">
                {pendingEnquiriesCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold leading-none">{farmerLabel}</span>
        </button>

        {/* Vendor */}
        <button
          type="button"
          onClick={() => onRoleChange('vendor')}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition active:scale-95 cursor-pointer ${
            currentRole === 'vendor'
              ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70'
              : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <div className="relative">
            <Store className={`w-5 h-5 ${currentRole === 'vendor' ? 'stroke-[2.5]' : ''}`} />
            {isVendorLocked && (
              <span className="absolute -top-1 -right-2 bg-amber-400 text-stone-950 rounded-full p-0.5 shadow-2xs">
                <Lock className="w-2.5 h-2.5" />
              </span>
            )}
            {currentRole === 'vendor' && pendingEnquiriesCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-stone-950 text-[9px] font-black flex items-center justify-center">
                {pendingEnquiriesCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold leading-none">{vendorLabel}</span>
        </button>

        {/* APMC */}
        <button
          type="button"
          onClick={() => onRoleChange('apmc')}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition active:scale-95 cursor-pointer ${
            currentRole === 'apmc'
              ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70'
              : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <Building2 className={`w-5 h-5 ${currentRole === 'apmc' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[10px] font-bold leading-none">{apmcLabel}</span>
        </button>

        {/* Contextual Primary Action */}
        <button
          type="button"
          onClick={handlePrimaryAction}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl font-bold shadow-xs transition active:scale-95 cursor-pointer ${
            currentRole === 'apmc'
              ? 'bg-amber-500 text-stone-950'
              : 'bg-emerald-700 text-white'
          }`}
        >
          {currentRole === 'apmc' ? (
            <Play className="w-5 h-5 fill-stone-950" />
          ) : (
            <Plus className="w-5 h-5 stroke-[2.5]" />
          )}
          <span className="text-[10px] font-black leading-none">{actionLabel}</span>
        </button>
      </div>
    </nav>
  );
};
