import React from 'react';
import { MandiRate, Language } from '../types/market';
import { TRANSLATIONS } from '../utils/translations';
import { generateRatePrediction } from '../utils/ratePredictor';
import { Sparkles, CheckCircle2, MapPin } from 'lucide-react';

interface MandiRateMobileCardsProps {
  rates: MandiRate[];
  currentLang: Language;
  onSelectPrediction: (rateId: string) => void;
  actionLabel?: string;
  showOfficialBadge?: boolean;
}

export const MandiRateMobileCards: React.FC<MandiRateMobileCardsProps> = ({
  rates,
  currentLang,
  onSelectPrediction,
  actionLabel,
  showOfficialBadge = false,
}) => {
  const t = TRANSLATIONS[currentLang];

  if (rates.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-stone-500 dark:text-stone-400">
        {currentLang === 'hi'
          ? 'इस मंडी के लिए कोई भाव उपलब्ध नहीं है।'
          : currentLang === 'mr'
          ? 'या बाजार समितीसाठी कोणतेही दर उपलब्ध नाहीत.'
          : 'No rates available for this mandi yard.'}
      </div>
    );
  }

  return (
    <div className="divide-y divide-stone-100 dark:divide-stone-800 md:hidden">
      {rates.map((rate) => {
        const displayName =
          currentLang === 'hi'
            ? rate.hindiName || rate.vegetableName
            : currentLang === 'mr'
            ? rate.marathiName || rate.vegetableName
            : rate.vegetableName;
        const pred = rate.prediction || generateRatePrediction(rate);
        const isBullish = pred.trendOutlook === 'Bullish';
        const isBearish = pred.trendOutlook === 'Bearish';
        const isPositive24h = rate.changePercent >= 0;

        return (
          <div key={rate.id} className="p-3.5 space-y-2.5">
            {/* Top row: Commodity + Mandi + Modal Price */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="font-bold text-stone-900 dark:text-stone-100 text-sm leading-tight">
                    {displayName}
                  </h4>
                  {showOfficialBadge && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Official</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="w-3 h-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="truncate">
                    {rate.mandiName} · {rate.district}
                  </span>
                </p>
              </div>

              <div className="text-right shrink-0">
                <div className="font-black text-emerald-800 dark:text-emerald-300 text-base leading-none">
                  ₹{rate.modalPricePerKg}
                  <span className="text-[10px] font-semibold text-stone-500 dark:text-stone-400">/kg</span>
                </div>
                <span
                  className={`inline-block text-[10px] font-bold mt-0.5 ${
                    isPositive24h ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  24h: {isPositive24h ? '+' : ''}
                  {rate.changePercent}%
                </span>
              </div>
            </div>

            {/* Compact stats grid */}
            <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
              <div className="bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 rounded-lg py-1.5 px-1">
                <span className="block text-[9px] uppercase font-bold text-stone-500 dark:text-stone-400">
                  {t.minPrice}
                </span>
                <span className="font-bold text-stone-800 dark:text-stone-100">₹{rate.minPricePerKg}</span>
              </div>
              <div className="bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 rounded-lg py-1.5 px-1">
                <span className="block text-[9px] uppercase font-bold text-stone-500 dark:text-stone-400">
                  {t.maxPrice}
                </span>
                <span className="font-bold text-stone-800 dark:text-stone-100">₹{rate.maxPricePerKg}</span>
              </div>
              <div className="bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 rounded-lg py-1.5 px-1">
                <span className="block text-[9px] uppercase font-bold text-stone-500 dark:text-stone-400">
                  Arrivals
                </span>
                <span className="font-bold text-stone-800 dark:text-stone-100">
                  {rate.dailyArrivalQuintals.toLocaleString('en-IN')} Qtl
                </span>
              </div>
            </div>

            {/* 7D Forecast Strip + Button */}
            <div className="flex items-center justify-between gap-2 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-2.5">
              <div className="min-w-0">
                <span className="block text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wide">
                  {t.predictionColumn}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                  <span className="font-black text-stone-900 dark:text-white text-sm">
                    ₹{pred.predictedModal7Day}/kg
                  </span>
                  <span
                    className={`inline-flex items-center text-[10px] font-black px-1.5 py-0.5 rounded ${
                      isBullish
                        ? 'bg-emerald-100 dark:bg-emerald-900/90 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-600'
                        : isBearish
                        ? 'bg-rose-100 dark:bg-rose-900/90 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-600'
                        : 'bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-600'
                    }`}
                  >
                    {isBullish ? '▲' : isBearish ? '▼' : '⬌'} {pred.expectedChange7DayPercent >= 0 ? '+' : ''}
                    {pred.expectedChange7DayPercent}%
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectPrediction(rate.id)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 px-3 py-2 rounded-lg transition active:scale-95 shrink-0 cursor-pointer shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                <span>
                  {actionLabel ||
                    (currentLang === 'hi'
                      ? '7D चार्ट'
                      : currentLang === 'mr'
                      ? '७D आलेख'
                      : '7D Chart')}
                </span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
