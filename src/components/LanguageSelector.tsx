import React, { useEffect, useRef, useState, useLayoutEffect } from 'react';
import { Languages, Check } from 'lucide-react';
import { Language } from '../types/market';

interface LanguageSelectorProps {
  currentLang: Language;
  onLangChange: (lang: Language) => void;
  compact?: boolean;
}

interface LanguageOption {
  code: Language;
  label: string;
  compactLabel: string;
  nativeTitle: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', compactLabel: 'EN', nativeTitle: 'English' },
  { code: 'hi', label: 'हिन्दी', compactLabel: 'हिं', nativeTitle: 'हिन्दी (Hindi)' },
  { code: 'mr', label: 'मराठी', compactLabel: 'मरा', nativeTitle: 'मराठी (Marathi)' },
];

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLang,
  onLangChange,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Record<Language, HTMLButtonElement | null>>({
    en: null,
    hi: null,
    mr: null,
  });

  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    width: number;
    opacity: number;
  }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  const [iconRotation, setIconRotation] = useState(0);
  const isFirstRender = useRef(true);

  // Measure and align sliding indicator pill with active button
  const updateIndicator = () => {
    const activeBtn = buttonRefs.current[currentLang];
    const container = containerRef.current;
    if (activeBtn && container) {
      const containerRect = container.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      setIndicatorStyle({
        left: btnRect.left - containerRect.left,
        width: btnRect.width,
        opacity: 1,
      });
    }
  };

  useLayoutEffect(() => {
    updateIndicator();
  }, [currentLang, compact]);

  useEffect(() => {
    // Recompute on window resize to keep pill aligned perfectly
    const handleResize = () => updateIndicator();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [currentLang]);

  const handleSelect = (lang: Language) => {
    if (lang !== currentLang) {
      setIconRotation((prev) => prev + 360);
      onLangChange(lang);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center p-1 rounded-xl bg-stone-100/90 dark:bg-stone-800/90 border border-stone-200/90 dark:border-stone-700/80 shadow-2xs select-none backdrop-blur-xs transition-colors duration-200 ${
        compact ? 'gap-0.5' : 'gap-1'
      }`}
      role="radiogroup"
      aria-label="Language selection"
    >
      {/* Sliding Glider Pill Animation */}
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 rounded-lg bg-white dark:bg-stone-900 border border-stone-200/70 dark:border-stone-700/90 shadow-xs pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          transform: `translateX(${indicatorStyle.left}px)`,
          width: `${indicatorStyle.width}px`,
          opacity: indicatorStyle.opacity,
          left: 0,
        }}
      >
        {/* Subtle glowing emerald accent indicator at bottom */}
        <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-3 h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300" />
      </span>

      {/* Languages Icon with spin animation on change */}
      {!compact && (
        <div className="flex items-center pl-1.5 pr-0.5 text-stone-400 dark:text-stone-500">
          <Languages
            className="w-3.5 h-3.5 transition-transform duration-500 ease-out"
            style={{ transform: `rotate(${iconRotation}deg)` }}
          />
        </div>
      )}

      {/* Language Buttons */}
      {LANGUAGES.map((lang) => {
        const isSelected = currentLang === lang.code;
        return (
          <button
            key={lang.code}
            ref={(el) => {
              buttonRefs.current[lang.code] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => handleSelect(lang.code)}
            title={lang.nativeTitle}
            className={`relative z-10 flex items-center justify-center gap-1 rounded-lg font-medium transition-all duration-200 cursor-pointer active:scale-95 ${
              compact
                ? 'px-2 py-1 text-xs min-w-[32px]'
                : 'px-2.5 py-1 text-xs min-w-[54px]'
            } ${
              isSelected
                ? 'text-stone-900 dark:text-stone-100 font-bold'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-200/40 dark:hover:bg-stone-700/40'
            }`}
          >
            <span
              className={`transition-transform duration-200 inline-block ${
                isSelected ? 'scale-105' : 'scale-100'
              }`}
            >
              {compact ? lang.compactLabel : lang.label}
            </span>
            {isSelected && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse hidden sm:inline-block" />
            )}
          </button>
        );
      })}
    </div>
  );
};
