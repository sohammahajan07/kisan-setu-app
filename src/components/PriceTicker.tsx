import React from 'react';
import { MandiRate, Language, ApmcFeedMeta } from '../types/market';
import { TRANSLATIONS } from '../utils/translations';
import { TrendingUp, TrendingDown, Radio, RefreshCw } from 'lucide-react';

interface PriceTickerProps {
  rates: MandiRate[];
  onSelectRate?: (rate: MandiRate) => void;
  currentLang: Language;
  feedMeta?: ApmcFeedMeta;
  onRefreshRates?: () => void;
}

export const PriceTicker: React.FC<PriceTickerProps> = ({
  rates,
  onSelectRate,
  currentLang,
  feedMeta,
  onRefreshRates,
}) => {
  const t = TRANSLATIONS[currentLang];

  const syncedTime = feedMeta?.lastSyncedAt
    ? new Date(feedMeta.lastSyncedAt).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  const isOfficialApi = feedMeta?.source === 'data.gov.in';

  return (
    <div className="bg-emerald-950 text-emerald-100 border-b border-emerald-900 overflow-hidden select-none">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-emerald-400 shrink-0">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <Radio className="w-3.5 h-3.5 hidden sm:inline" />
          <span className="sm:hidden font-black">LIVE</span>
          <span className="hidden sm:inline">{t.liveApmcTicker}</span>
        </div>

        {/* Scrollable Rate Strip */}
        <div className="flex-1 overflow-x-auto no-scrollbar flex items-center gap-2.5 sm:gap-5 text-[11px] sm:text-xs whitespace-nowrap py-0.5">
          {rates.map((rate) => {
            const isPositive = rate.changePercent >= 0;
            const displayName =
              currentLang === 'hi'
                ? rate.hindiName || rate.vegetableName
                : currentLang === 'mr'
                ? rate.marathiName || rate.vegetableName
                : rate.vegetableName;

            return (
              <button
                key={rate.id}
                type="button"
                onClick={() => onSelectRate?.(rate)}
                className="inline-flex items-center gap-1.5 sm:gap-2 bg-emerald-900/40 sm:bg-transparent hover:bg-emerald-900/70 px-2 py-0.5 rounded-full sm:rounded transition text-left cursor-pointer"
                title={
                  currentLang === 'hi'
                    ? '7-दिवसीय ऐतिहासिक चार्ट व पूर्वानुमान देखें'
                    : currentLang === 'mr'
                    ? '७ दिवसांचा आलेख व अंदाज पहा'
                    : 'Click to view 7-day trend chart & forecast'
                }
              >
                <span className="font-semibold text-white">{displayName}</span>
                <span className="hidden sm:inline text-emerald-400/80">({rate.mandiName})</span>
                <span className="font-bold text-emerald-200">₹{rate.modalPricePerKg}</span>
                <span
                  className={`inline-flex items-center text-[10px] sm:text-[11px] font-semibold ${
                    isPositive ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isPositive ? (
                    <TrendingUp className="w-3 h-3 mr-0.5 hidden sm:inline" />
                  ) : (
                    <TrendingDown className="w-3 h-3 mr-0.5 hidden sm:inline" />
                  )}
                  {isPositive ? '+' : ''}
                  {rate.changePercent}%
                </span>

                {/* 7-Day Prediction Pill */}
                {rate.prediction && (
                  <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] bg-black/60 text-white px-1.5 sm:px-2 py-0.5 rounded-full border border-emerald-400/80 font-mono shadow-xs">
                    <span className="text-amber-300 font-black">7D:</span>
                    <span className="text-white font-black">₹{rate.prediction.predictedModal7Day}</span>
                    <span className={`hidden sm:inline font-black ${rate.prediction.expectedChange7DayPercent >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                      ({rate.prediction.expectedChange7DayPercent >= 0 ? '+' : ''}{rate.prediction.expectedChange7DayPercent}%)
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Live API Status & Manual Refresh */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 text-[11px]">
          <span
            className={`hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold ${
              isOfficialApi
                ? 'bg-emerald-900/90 text-emerald-200 border-emerald-500/60'
                : 'bg-stone-900/90 text-amber-200 border-amber-500/40'
            }`}
            title={feedMeta?.upstreamMessage || feedMeta?.sourceLabel || t.updatedRealtime}
          >
            <span>{isOfficialApi ? 'AGMARKNET API' : 'Live API Feed'}</span>
            {syncedTime && <span className="font-mono text-[10px] opacity-80">· {syncedTime}</span>}
          </span>

          {onRefreshRates && (
            <button
              type="button"
              onClick={onRefreshRates}
              disabled={feedMeta?.isLoading}
              aria-label="Refresh APMC rates"
              className="inline-flex items-center justify-center gap-1 w-7 h-7 sm:w-auto sm:h-auto sm:px-2 sm:py-0.5 rounded-full sm:rounded-lg bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-emerald-100 border border-emerald-600/60 font-semibold transition cursor-pointer"
              title={
                currentLang === 'hi'
                  ? 'APMC भाव तुरंत अपडेट करें'
                  : currentLang === 'mr'
                  ? 'APMC दर त्वरित अपडेट करा'
                  : 'Refresh live APMC rates from API now'
              }
            >
              <RefreshCw className={`w-3.5 h-3.5 sm:w-3 sm:h-3 ${feedMeta?.isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">
                {feedMeta?.isLoading
                  ? (currentLang === 'hi' ? 'अपडेट...' : 'Syncing...')
                  : (currentLang === 'hi' ? 'रिफ्रेश' : currentLang === 'mr' ? 'अपडेट' : 'Refresh')}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
