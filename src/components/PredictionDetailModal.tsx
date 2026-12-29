import React, { useState, useEffect } from 'react';
import {
  X,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Calendar,
  History,
  Boxes,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  CheckCircle2,
  Lightbulb,
  Building2,
  Activity,
  Warehouse,
  BarChart3,
  Award,
  Table as TableIcon,
  LineChart as LineChartIcon
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { MandiRate, Language } from '../types/market';
import { TRANSLATIONS } from '../utils/translations';
import {
  generateRatePrediction,
  buildHistorical7Days,
  getFarmerAdvice,
  getVendorAdvice
} from '../utils/ratePredictor';

interface PredictionDetailModalProps {
  rate: MandiRate | null;
  onClose: () => void;
  currentLang: Language;
}

export const PredictionDetailModal: React.FC<PredictionDetailModalProps> = ({
  rate,
  onClose,
  currentLang
}) => {
  const [activeTab, setActiveTab] = useState<'forecast' | 'factors'>('forecast');
  const [selectedDayOffset, setSelectedDayOffset] = useState<number>(1);
  const [forecastViewMode, setForecastViewMode] = useState<'cards' | 'table'>('cards');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const checkDark = () => setIsDarkMode(document.documentElement.classList.contains('dark'));
    checkDark();
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  if (!rate) return null;

  const t = TRANSLATIONS[currentLang];
  const prediction = rate.prediction || generateRatePrediction(rate);
  const historical7Days = buildHistorical7Days(rate);

  const historyChartData = historical7Days.map((pt) => ({
    ...pt,
    label:
      currentLang === 'hi'
        ? pt.dayLabelHi || pt.dayLabel
        : currentLang === 'mr'
        ? pt.dayLabelMr || pt.dayLabel
        : pt.dayLabel,
  }));

  const historyPrices = historical7Days.flatMap((p) => [p.minPrice, p.modalPrice, p.maxPrice]);
  const histMinDomain = Math.max(0, Math.floor(Math.min(...historyPrices) * 0.92));
  const histMaxDomain = Math.ceil(Math.max(...historyPrices) * 1.08);
  const histStartModal = historical7Days[0]?.modalPrice || rate.modalPricePerKg;
  const histEndModal = historical7Days[historical7Days.length - 1]?.modalPrice || rate.modalPricePerKg;
  const histDeltaPct = histStartModal > 0 ? Number((((histEndModal - histStartModal) / histStartModal) * 100).toFixed(1)) : 0;

  const displayName =
    currentLang === 'hi'
      ? rate.hindiName || rate.vegetableName
      : currentLang === 'mr'
      ? rate.marathiName || rate.vegetableName
      : rate.vegetableName;

  const isBullish = prediction.trendOutlook === 'Bullish';
  const isBearish = prediction.trendOutlook === 'Bearish';

  const selectedPoint =
    prediction.sevenDayForecast.find((p) => p.dayOffset === selectedDayOffset) ||
    prediction.sevenDayForecast[0];

  const peakForecastPoint = prediction.sevenDayForecast.reduce(
    (best, pt) => (pt.predictedModalPrice > best.predictedModalPrice ? pt : best),
    prediction.sevenDayForecast[0]
  );

  // Calculate min and max across all 7 days for visual graph scaling
  const allPrices = prediction.sevenDayForecast.flatMap((p) => [
    p.predictedMinPrice,
    p.predictedModalPrice,
    p.predictedMaxPrice,
    rate.modalPricePerKg
  ]);
  const minGraphPrice = Math.floor(Math.min(...allPrices) * 0.95);
  const maxGraphPrice = Math.ceil(Math.max(...allPrices) * 1.05);
  const priceRange = Math.max(1, maxGraphPrice - minGraphPrice);

  const getDayLabel = (point: typeof prediction.sevenDayForecast[0]) => {
    if (currentLang === 'hi') return point.dayNameHi || point.dayName;
    if (currentLang === 'mr') return point.dayNameMr || point.dayName;
    return point.dayName;
  };

  const getMarketNote = (point: typeof prediction.sevenDayForecast[0]) => {
    if (currentLang === 'hi') return point.marketNoteHi || point.marketNote;
    if (currentLang === 'mr') return point.marketNoteMr || point.marketNote;
    return point.marketNote;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 rounded-t-3xl sm:rounded-3xl max-w-4xl w-full max-h-[92dvh] overflow-y-auto shadow-2xl border border-stone-200 dark:border-stone-700 flex flex-col transition-colors">
        
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-stone-200 dark:border-stone-800 bg-gradient-to-r from-stone-950 via-stone-900 to-emerald-950 text-white rounded-t-3xl relative">
          <div className="w-10 h-1 bg-white/30 rounded-full mx-auto mb-3 sm:hidden" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>{t.predictedRate}</span>
            </span>
            <span className="bg-white/15 text-stone-100 text-[11px] font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <Building2 className="w-3 h-3 text-emerald-300" />
              <span>{rate.mandiName} ({rate.district})</span>
            </span>
            <span className="bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              Confidence: {prediction.confidenceScorePercent}%
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-1">
            <div>
              <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                <span>{displayName}</span>
              </h2>
              <p className="text-xs text-stone-300 mt-0.5">
                {rate.vegetableName} · {currentLang === 'hi' ? 'महाराष्ट्र APMC 7-दिवसीय पूर्वानुमान' : currentLang === 'mr' ? 'महाराष्ट्र APMC ७-दिवसीय अंदाज' : 'Maharashtra APMC 7-Day Predictive Benchmark'}
              </p>
            </div>

            {/* Current vs Day 7 Prediction Comparison */}
            <div className="flex items-center gap-4 bg-white/10 p-3 rounded-2xl border border-white/15 backdrop-blur-xs">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-stone-300 font-bold block">
                  {currentLang === 'hi' ? 'आज का भाव' : currentLang === 'mr' ? 'आजचा दर' : "Today's Rate"}
                </span>
                <span className="text-xl font-black text-white">
                  ₹{rate.modalPricePerKg}
                  <span className="text-xs font-normal text-stone-300">/kg</span>
                </span>
              </div>

              <div className="text-emerald-400 font-black text-xl">→</div>

              <div>
                <span className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold block">
                  {currentLang === 'hi' ? '7वें दिन का लक्ष्य' : currentLang === 'mr' ? '७ व्या दिवसाचा अंदाज' : 'Day 7 Target'}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-2xl font-black text-emerald-300">
                    ₹{prediction.predictedModal7Day}
                    <span className="text-xs font-normal text-emerald-200">/kg</span>
                  </span>
                  <span
                    className={`inline-flex items-center text-xs font-black px-2 py-0.5 rounded-full ${
                      isBullish
                        ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/60'
                        : isBearish
                        ? 'bg-rose-500/30 text-rose-300 border border-rose-400/60'
                        : 'bg-stone-500/30 text-stone-200 border border-stone-400/60'
                    }`}
                  >
                    {isBullish ? <ArrowUpRight className="w-3.5 h-3.5" /> : isBearish ? <ArrowDownRight className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                    <span>{prediction.expectedChange7DayPercent >= 0 ? '+' : ''}{prediction.expectedChange7DayPercent}%</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 sm:gap-2 px-4 sm:px-6 pt-3 sm:pt-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-xs font-semibold overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('forecast')}
            className={`pb-3 px-3 border-b-2 flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'forecast'
                ? 'border-emerald-600 dark:border-emerald-400 text-emerald-800 dark:text-emerald-300 font-black'
                : 'border-transparent text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t.forecastTimeline}</span>
          </button>
          <button
            onClick={() => setActiveTab('factors')}
            className={`pb-3 px-3 border-b-2 flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'factors'
                ? 'border-emerald-600 dark:border-emerald-400 text-emerald-800 dark:text-emerald-300 font-black'
                : 'border-transparent text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t.factorsBreakdown}</span>
          </button>
        </div>

        {/* Tab 1: 7-Day Forecast Trajectory */}
        {activeTab === 'forecast' && (
          <div className="p-5 sm:p-6 space-y-6">
            
            {/* Top Metric Cards - High Contrast in Dark Mode */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-stone-50 dark:bg-stone-800 border-2 border-stone-200 dark:border-stone-700 p-3.5 rounded-2xl shadow-xs">
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-300 uppercase tracking-wider block">
                  {t.priceOutlook}
                </span>
                <span
                  className={`text-base font-black flex items-center gap-1 mt-1 ${
                    isBullish ? 'text-emerald-700 dark:text-emerald-400' : isBearish ? 'text-rose-600 dark:text-rose-400' : 'text-stone-900 dark:text-white'
                  }`}
                >
                  {isBullish ? <TrendingUp className="w-4 h-4" /> : isBearish ? <TrendingDown className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                  <span>{prediction.trendOutlook} Market</span>
                </span>
                <span className="text-[11px] text-stone-600 dark:text-stone-300 mt-0.5 block font-semibold">
                  {prediction.expectedChange7DayPercent >= 0 ? '+' : ''}{prediction.expectedChange7DayPercent}% {currentLang === 'hi' ? '7 दिन में' : 'in 7 days'}
                </span>
              </div>

              <div className="bg-stone-50 dark:bg-stone-800 border-2 border-stone-200 dark:border-stone-700 p-3.5 rounded-2xl shadow-xs">
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-300 uppercase tracking-wider block">
                  {t.peakDayLabel}
                </span>
                <span className="text-base font-black text-amber-600 dark:text-amber-400 mt-1 block">
                  {prediction.peakDay}
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-bold block">
                  {currentLang === 'hi' ? 'सर्वोत्तम बिक्री खिड़की' : 'Best price window'}
                </span>
              </div>

              <div className="bg-stone-50 dark:bg-stone-800 border-2 border-stone-200 dark:border-stone-700 p-3.5 rounded-2xl shadow-xs">
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-300 uppercase tracking-wider block">
                  {t.lowDayLabel}
                </span>
                <span className="text-base font-black text-stone-900 dark:text-white mt-1 block">
                  {prediction.lowDay}
                </span>
                <span className="text-[11px] text-stone-600 dark:text-stone-300 font-semibold block">
                  {currentLang === 'hi' ? 'न्यूनतम समर्थन स्तर' : 'Support level'}
                </span>
              </div>

              <div className="bg-emerald-50 dark:bg-stone-800 border-2 border-emerald-300 dark:border-emerald-600 p-3.5 rounded-2xl shadow-xs">
                <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block">
                  {t.confidenceScore}
                </span>
                <span className="text-2xl font-black text-emerald-800 dark:text-emerald-300 mt-0.5 block">
                  {prediction.confidenceScorePercent}%
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>30D & Stock Grounded</span>
                </span>
              </div>
            </div>

            {/* Strategic Recommendations for Farmer and Buyer in Selected Language */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Farmer Advice */}
              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/70 dark:from-emerald-950/80 dark:to-teal-950/80 border-2 border-emerald-400 dark:border-emerald-600 p-4 rounded-2xl space-y-2 shadow-xs transition-colors">
                <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-black text-xs uppercase tracking-wide">
                  <Lightbulb className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>{t.farmerRecommendation}</span>
                </div>
                <p className="text-xs text-emerald-950 dark:text-stone-100 font-semibold leading-relaxed">
                  {getFarmerAdvice(prediction, currentLang)}
                </p>
              </div>

              {/* Vendor Advice */}
              <div className="bg-gradient-to-br from-stone-50 to-stone-100 dark:from-stone-800 dark:to-stone-900 border-2 border-stone-300 dark:border-stone-600 p-4 rounded-2xl space-y-2 shadow-xs transition-colors">
                <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-black text-xs uppercase tracking-wide">
                  <Building2 className="w-4 h-4 text-stone-700 dark:text-stone-300" />
                  <span>{t.vendorRecommendation}</span>
                </div>
                <p className="text-xs text-stone-900 dark:text-stone-100 font-semibold leading-relaxed">
                  {getVendorAdvice(prediction, currentLang)}
                </p>
              </div>
            </div>

            {/* HISTORICAL 7-DAY PRICE TREND LINE CHART (Recharts) */}
            <div className="bg-white dark:bg-stone-950 rounded-2xl p-4 sm:p-5 border-2 border-stone-200 dark:border-stone-700 space-y-3 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    <LineChartIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-black text-stone-900 dark:text-white text-xs sm:text-sm">
                      {currentLang === 'hi'
                        ? 'पिछले 7 दिनों का ऐतिहासिक भाव ट्रेंड (Recharts)'
                        : currentLang === 'mr'
                        ? 'मागील ७ दिवसांचा ऐतिहासिक बाजारभाव कल (Recharts)'
                        : 'Historical 7-Day Price Trend (Modal, Min & Max)'}
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 font-medium">
                      {currentLang === 'hi'
                        ? `${rate.mandiName} में दैनिक नीलामी दरों का वास्तविक उतार-चढ़ाव`
                        : currentLang === 'mr'
                        ? `${rate.mandiName} मधील दैनिक लिलाव दरांचे वास्तव चढ-उतार`
                        : `Daily auction modal price corridor at ${rate.mandiName} (₹/kg)`}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                    <span className="w-3 h-0.5 bg-emerald-500 inline-block rounded-full" />
                    <span>{currentLang === 'hi' ? 'मॉडल भाव' : currentLang === 'mr' ? 'मॉडेल भाव' : 'Modal'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-300">
                    <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-500 inline-block" />
                    <span>{currentLang === 'hi' ? 'अधिकतम' : currentLang === 'mr' ? 'कमाल' : 'Max'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-300">
                    <span className="w-3 h-0.5 border-t-2 border-dashed border-sky-500 inline-block" />
                    <span>{currentLang === 'hi' ? 'न्यूनतम' : currentLang === 'mr' ? 'किमान' : 'Min'}</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${
                      histDeltaPct >= 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700'
                        : 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-700'
                    }`}
                  >
                    7D: {histDeltaPct >= 0 ? '+' : ''}{histDeltaPct}%
                  </span>
                </div>
              </div>

              <div className="h-52 sm:h-64 w-full pt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyChartData} margin={{ top: 8, right: 8, left: -12, bottom: 2 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDarkMode ? '#292524' : '#e7e5e4'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: isDarkMode ? '#d6d3d1' : '#44403c', fontSize: 11, fontWeight: 600 }}
                      axisLine={{ stroke: isDarkMode ? '#44403c' : '#d6d3d1' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[histMinDomain, histMaxDomain]}
                      tickFormatter={(v) => `₹${v}`}
                      tick={{ fill: isDarkMode ? '#d6d3d1' : '#44403c', fontSize: 11, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const point = payload[0].payload as typeof historyChartData[number];
                        return (
                          <div className="bg-stone-950 text-white border border-emerald-500/50 rounded-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1">
                            <div className="font-black text-emerald-300 flex items-center justify-between gap-4 border-b border-stone-800 pb-1">
                              <span>{point.label}</span>
                              <span className="text-[10px] text-stone-400 font-semibold">{point.dateStr}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-stone-300">Modal:</span>
                              <span className="font-black text-emerald-400">₹{point.modalPrice}/kg</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-stone-300">Max:</span>
                              <span className="font-bold text-amber-300">₹{point.maxPrice}/kg</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-stone-300">Min:</span>
                              <span className="font-bold text-sky-300">₹{point.minPrice}/kg</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 pt-1 border-t border-stone-800 text-[11px]">
                              <span className="text-stone-400">Arrivals:</span>
                              <span className="font-semibold text-stone-200">
                                {point.arrivalsQuintals.toLocaleString('en-IN')} Qtl
                              </span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine
                      y={rate.modalPricePerKg}
                      stroke={isDarkMode ? '#34d399' : '#059669'}
                      strokeOpacity={0.35}
                      strokeDasharray="4 4"
                    />
                    <Line
                      type="monotone"
                      dataKey="maxPrice"
                      name="Max Price"
                      stroke={isDarkMode ? '#fbbf24' : '#d97706'}
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={{ r: 3, fill: isDarkMode ? '#fbbf24' : '#d97706' }}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="modalPrice"
                      name="Modal Price"
                      stroke={isDarkMode ? '#34d399' : '#059669'}
                      strokeWidth={3}
                      dot={{
                        r: 4,
                        fill: isDarkMode ? '#10b981' : '#059669',
                        stroke: isDarkMode ? '#09090b' : '#ffffff',
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6,
                        fill: '#34d399',
                        stroke: '#ffffff',
                        strokeWidth: 2,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="minPrice"
                      name="Min Price"
                      stroke={isDarkMode ? '#38bdf8' : '#0284c7'}
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={{ r: 3, fill: isDarkMode ? '#38bdf8' : '#0284c7' }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 7-DAY VISUAL TRAJECTORY GRAPH - HIGH CONTRAST & VIEWABLE IN DARK MODE */}
            <div className="bg-stone-50 dark:bg-stone-950 rounded-2xl p-4 sm:p-5 border-2 border-stone-200 dark:border-stone-700 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="font-black text-stone-900 dark:text-white text-xs sm:text-sm">
                    {currentLang === 'hi'
                      ? '7-दिवसीय मूल्य वक्र दृश्य ग्राफ (High Contrast Dark Mode)'
                      : currentLang === 'mr'
                      ? '७-दिवसीय भाव आलेख (High Contrast Dark Mode)'
                      : '7-Day Price Trajectory Curve & Visual Graph'}
                  </h4>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-stone-700 dark:text-stone-200">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-emerald-300 dark:ring-emerald-400" />
                    <span>{currentLang === 'hi' ? 'अनुमानित भाव' : 'Predicted Price'}</span>
                  </span>
                  <span className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
                    <span className="w-3 h-3 rounded-sm bg-amber-400 ring-1 ring-amber-300" />
                    <span>{currentLang === 'hi' ? 'उच्चतम दिन' : 'Peak Day'}</span>
                  </span>
                  <div className="flex items-center rounded-lg border border-stone-300 dark:border-stone-700 p-0.5 bg-white dark:bg-stone-900 ml-2">
                    <button
                      type="button"
                      onClick={() => setForecastViewMode('cards')}
                      className={`px-2 py-0.5 text-[11px] font-bold rounded cursor-pointer transition ${
                        forecastViewMode === 'cards'
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setForecastViewMode('table')}
                      className={`px-2 py-0.5 text-[11px] font-bold rounded cursor-pointer transition flex items-center gap-1 ${
                        forecastViewMode === 'table'
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      <TableIcon className="w-3 h-3" />
                      <span>Table</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Responsive Visual Bar Chart with Glowing Bars in Dark Mode */}
              <div className="pt-2">
                <div className="grid grid-cols-7 gap-1.5 sm:gap-3 items-end h-44 sm:h-48 bg-white dark:bg-stone-900 p-3 sm:p-4 rounded-2xl border-2 border-stone-200 dark:border-stone-700 shadow-inner">
                  {prediction.sevenDayForecast.map((point) => {
                    const isSelected = selectedDayOffset === point.dayOffset;
                    const isPeak = point.dayOffset === peakForecastPoint.dayOffset;
                    const heightPercent = Math.max(
                      24,
                      Math.round(((point.predictedModalPrice - minGraphPrice) / priceRange) * 100)
                    );
                    const isPositive = point.expectedChangePercent >= 0;

                    return (
                      <div
                        key={point.dayOffset}
                        onClick={() => setSelectedDayOffset(point.dayOffset)}
                        className="h-full flex flex-col justify-end items-center group cursor-pointer transition relative"
                      >
                        {/* Peak Badge */}
                        {isPeak && (
                          <div className="absolute -top-1 sm:-top-2 z-10 flex items-center justify-center">
                            <span className="bg-amber-400 text-stone-950 font-black text-[9px] px-1.5 py-0.2 rounded-full shadow-md flex items-center gap-0.5 ring-2 ring-amber-300">
                              <Award className="w-2.5 h-2.5 text-stone-950" />
                              <span className="hidden sm:inline">PEAK</span>
                            </span>
                          </div>
                        )}

                        {/* Price Hover Label - High Contrast in Dark Mode */}
                        <div className="mb-1 text-center">
                          <span className={`text-[11px] sm:text-xs font-black block leading-tight ${
                            isSelected
                              ? 'text-emerald-700 dark:text-emerald-300 scale-110 drop-shadow-sm'
                              : 'text-stone-900 dark:text-white drop-shadow-xs'
                          }`}>
                            ₹{point.predictedModalPrice}
                          </span>
                          <span className={`text-[9px] sm:text-[10px] font-black block ${
                            isPositive
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-600 dark:text-rose-300'
                          }`}>
                            {isPositive ? '+' : ''}{point.expectedChangePercent}%
                          </span>
                        </div>

                        {/* Bar - High Luminous Contrast */}
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full max-w-[44px] rounded-t-xl transition-all duration-300 relative flex items-center justify-center ${
                            isSelected
                              ? 'bg-gradient-to-t from-emerald-600 via-teal-400 to-cyan-300 ring-4 ring-cyan-300 shadow-xl shadow-cyan-500/40'
                              : isPeak
                              ? 'bg-gradient-to-t from-amber-600 via-amber-400 to-yellow-300 ring-2 ring-amber-300/80 shadow-md shadow-amber-500/30'
                              : 'bg-emerald-600/40 dark:bg-emerald-500/40 border border-emerald-500/60 dark:border-emerald-400/80 hover:bg-emerald-500/60'
                          }`}
                        >
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-white animate-pulse shadow-xs" />
                          )}
                        </div>

                        {/* Day Name / Offset - High Contrast in Dark Mode */}
                        <div className="mt-2 text-center w-full">
                          <span className={`text-[11px] sm:text-xs font-black block truncate ${
                            isSelected
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-stone-900 dark:text-white'
                          }`}>
                            {getDayLabel(point)}
                          </span>
                          <span className="text-[9px] sm:text-[10px] text-emerald-800 dark:text-emerald-300 font-bold block">
                            +{point.dayOffset}d
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* TABULAR VIEW OF 7-DAY FORECAST (IF TOGGLED) */}
            {forecastViewMode === 'table' && (
              <div className="bg-white dark:bg-stone-900 rounded-2xl border-2 border-stone-200 dark:border-stone-700 overflow-hidden shadow-sm">
                <div className="p-3.5 bg-emerald-50 dark:bg-stone-800 border-b border-emerald-200 dark:border-stone-700 flex items-center justify-between">
                  <h4 className="font-black text-stone-900 dark:text-white text-xs sm:text-sm flex items-center gap-1.5">
                    <TableIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{currentLang === 'hi' ? '7-दिवसीय पूर्ण डेटा तालिका (Day-by-Day Table)' : '7-Day Complete Forecast Matrix'}</span>
                  </h4>
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {rate.mandiName}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-stone-100 dark:bg-stone-950 text-stone-700 dark:text-stone-300 uppercase text-[10px] tracking-wider border-b border-stone-200 dark:border-stone-800 font-black">
                      <tr>
                        <th className="px-3.5 py-3">Day</th>
                        <th className="px-3.5 py-3">Date</th>
                        <th className="px-3.5 py-3 text-emerald-800 dark:text-emerald-300">Target Modal</th>
                        <th className="px-3.5 py-3">Min - Max Corridor</th>
                        <th className="px-3.5 py-3">Delta vs Today</th>
                        <th className="px-3.5 py-3">Arrival Volume</th>
                        <th className="px-3.5 py-3">Confidence</th>
                        <th className="px-3.5 py-3">Market Strategy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {prediction.sevenDayForecast.map((point) => {
                        const isSelected = selectedDayOffset === point.dayOffset;
                        const isPositive = point.expectedChangePercent >= 0;
                        return (
                          <tr
                            key={point.dayOffset}
                            onClick={() => setSelectedDayOffset(point.dayOffset)}
                            className={`cursor-pointer transition ${
                              isSelected
                                ? 'bg-emerald-50 dark:bg-emerald-950/60'
                                : 'hover:bg-stone-50 dark:hover:bg-stone-800/50'
                            }`}
                          >
                            <td className="px-3.5 py-3 font-black text-stone-900 dark:text-white">
                              {getDayLabel(point)} (+{point.dayOffset}d)
                            </td>
                            <td className="px-3.5 py-3 text-stone-700 dark:text-stone-300 font-medium">
                              {point.dateStr}
                            </td>
                            <td className="px-3.5 py-3 font-black text-emerald-700 dark:text-emerald-300 text-sm">
                              ₹{point.predictedModalPrice} / kg
                            </td>
                            <td className="px-3.5 py-3 text-stone-800 dark:text-stone-200 font-bold">
                              ₹{point.predictedMinPrice} - ₹{point.predictedMaxPrice}
                            </td>
                            <td className="px-3.5 py-3">
                              <span className={`font-black text-xs ${isPositive ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-400'}`}>
                                {isPositive ? '+' : ''}{point.expectedChangePercent}%
                              </span>
                            </td>
                            <td className="px-3.5 py-3 text-stone-800 dark:text-stone-200 font-medium">
                              {point.expectedArrivalVolumeQuintals.toLocaleString('en-IN')} Qtl
                            </td>
                            <td className="px-3.5 py-3 text-stone-800 dark:text-stone-300 font-bold">
                              {point.confidencePercent}%
                            </td>
                            <td className="px-3.5 py-3 text-stone-700 dark:text-stone-200 text-[11px] font-medium max-w-xs">
                              {getMarketNote(point)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 7-Day Interactive Day Selector Cards Carousel */}
            {forecastViewMode === 'cards' && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-black text-stone-900 dark:text-white text-sm flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>
                      {currentLang === 'hi'
                        ? 'दिन-प्रति-दिन विस्तृत भाव कार्ड (Day-by-Day Forecast)'
                        : currentLang === 'mr'
                        ? 'दिवसनिहाय तपशीलवार भाव कार्ड'
                        : 'Day-by-Day Forecasted Trajectory (Click any card)'}
                    </span>
                  </h3>
                  <span className="text-xs text-stone-600 dark:text-stone-300 font-bold">
                    {currentLang === 'hi' ? 'विवरण देखने के लिए किसी भी कार्ड पर क्लिक करें' : 'Click any card to inspect'}
                  </span>
                </div>

                {/* Day Cards with High Contrast for Dark Mode */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                  {prediction.sevenDayForecast.map((point) => {
                    const isSelected = selectedDayOffset === point.dayOffset;
                    const isPositive = point.expectedChangePercent >= 0;
                    return (
                      <button
                        key={point.dayOffset}
                        type="button"
                        onClick={() => setSelectedDayOffset(point.dayOffset)}
                        className={`p-3 rounded-2xl text-left transition border-2 cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-br from-emerald-800 to-teal-900 dark:from-emerald-700 dark:to-teal-800 text-white border-emerald-400 dark:border-cyan-300 shadow-xl ring-2 ring-emerald-400/50 scale-[1.04]'
                            : 'bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 text-stone-900 dark:text-white border-stone-200 dark:border-stone-700 hover:border-emerald-500 dark:hover:border-emerald-400 shadow-xs'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-md ${
                            isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          }`}>
                            Day +{point.dayOffset}
                          </span>
                          <span className={`text-[11px] font-black ${
                            isSelected
                              ? 'text-cyan-200'
                              : isPositive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}>
                            {isPositive ? '+' : ''}{point.expectedChangePercent}%
                          </span>
                        </div>

                        <div className="mt-2">
                          <span className={`text-xs font-black block truncate ${isSelected ? 'text-white' : 'text-stone-900 dark:text-white'}`}>
                            {getDayLabel(point)}
                          </span>
                          <span className={`text-xl font-black block mt-0.5 ${isSelected ? 'text-white' : 'text-stone-950 dark:text-white'}`}>
                            ₹{point.predictedModalPrice}
                            <span className={`text-xs font-bold ${isSelected ? 'text-emerald-200' : 'text-emerald-700 dark:text-emerald-400'}`}>/kg</span>
                          </span>
                        </div>

                        <div className={`mt-2 pt-2 border-t text-[11px] font-bold ${
                          isSelected
                            ? 'border-white/25 text-emerald-100'
                            : 'border-stone-100 dark:border-stone-700 text-stone-700 dark:text-stone-200'
                        }`}>
                          ₹{point.predictedMinPrice} - ₹{point.predictedMaxPrice}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Selected Day Deep-Dive Card - High Contrast in Dark Mode */}
            {selectedPoint && (
              <div className="bg-white dark:bg-stone-800 rounded-2xl p-5 border-2 border-emerald-500/70 dark:border-emerald-500 space-y-3.5 shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-700 pb-3">
                  <div>
                    <span className="text-[11px] uppercase font-black text-emerald-700 dark:text-emerald-400 tracking-wider">
                      {currentLang === 'hi' ? `चयनित दिन विश्लेषण (Day +${selectedPoint.dayOffset})` : `Selected Day Deep-Dive (Day +${selectedPoint.dayOffset})`}
                    </span>
                    <h4 className="font-black text-stone-950 dark:text-white text-lg">
                      {selectedPoint.dateStr} ({getDayLabel(selectedPoint)})
                    </h4>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] text-stone-600 dark:text-stone-300 uppercase block font-bold">Expected Modal</span>
                      <span className="text-2xl sm:text-3xl font-black text-emerald-700 dark:text-emerald-300 drop-shadow-xs">
                        ₹{selectedPoint.predictedModalPrice} / kg
                      </span>
                    </div>
                    <div className="bg-stone-100 dark:bg-stone-800 px-3 py-1.5 rounded-xl border border-stone-300 dark:border-stone-600 text-xs font-black text-stone-800 dark:text-white">
                      Confidence: {selectedPoint.confidencePercent}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-stone-50 dark:bg-stone-900 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700">
                    <span className="text-stone-600 dark:text-stone-300 block text-[11px] font-bold">{t.modalCorridor}</span>
                    <strong className="text-stone-950 dark:text-white font-black text-base block mt-0.5">
                      ₹{selectedPoint.predictedMinPrice} - ₹{selectedPoint.predictedMaxPrice} / kg
                    </strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-900 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700">
                    <span className="text-stone-600 dark:text-stone-300 block text-[11px] font-bold">{currentLang === 'hi' ? 'अनुमानित दैनिक आवक' : 'Expected Daily Arrivals'}</span>
                    <strong className="text-stone-950 dark:text-white font-black text-base block mt-0.5">
                      {selectedPoint.expectedArrivalVolumeQuintals.toLocaleString('en-IN')} Quintals
                    </strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-900 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700">
                    <span className="text-stone-600 dark:text-stone-300 block text-[11px] font-bold">{currentLang === 'hi' ? 'आज के मुकाबले अंतर' : 'Price Delta vs Today'}</span>
                    <strong className={`font-black text-base block mt-0.5 ${selectedPoint.expectedChangePercent >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {selectedPoint.expectedChangePercent >= 0 ? '+' : ''}{selectedPoint.expectedChangePercent}% (₹{(selectedPoint.predictedModalPrice - rate.modalPricePerKg).toFixed(1)}/kg)
                    </strong>
                  </div>
                </div>

                <p className="text-xs text-stone-900 dark:text-stone-100 bg-stone-50 dark:bg-stone-900 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-700/80 leading-relaxed font-medium">
                  💡 <strong className="font-black text-emerald-800 dark:text-emerald-300">{currentLang === 'hi' ? 'मंडी नोट:' : currentLang === 'mr' ? 'बाजार टीप:' : 'Market Note:'}</strong> {getMarketNote(selectedPoint)}
                </p>
              </div>
            )}

          </div>
        )}

        {/* Tab 2: 4-Factor Intelligence Breakdown */}
        {activeTab === 'factors' && (
          <div className="p-5 sm:p-6 space-y-6">
            
            <div className="bg-emerald-50/90 dark:bg-emerald-950/70 border-2 border-emerald-300 dark:border-emerald-700 rounded-2xl p-4 text-xs text-emerald-950 dark:text-emerald-100 flex items-start gap-3">
              <Activity className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-black text-emerald-950 dark:text-emerald-200 text-sm">
                  {currentLang === 'hi'
                    ? 'पारदर्शी 4-स्तंभीय एल्गोरिद्मिक फॉर्मूलेशन'
                    : 'Transparent 4-Pillar Algorithmic Formulation'}
                </h4>
                <p className="text-emerald-900 dark:text-emerald-100 mt-0.5 leading-relaxed font-medium">
                  {currentLang === 'hi'
                    ? 'कृषि बंधु 7-दिवसीय भाव भविष्यवाणी में (1) 30-दिवसीय गतिशील मूल्य रुझान, (2) पिछले वर्ष का मौसमी चक्र, (3) वर्तमान यार्ड आवक व स्टॉक बफर, और (4) पंजीकृत कृषि क्षेत्रों से भविष्य की फसल पाइपलाइन को समाहित किया गया है।'
                    : 'The Krishi Bandhu 7-Day rate prediction blends (1) 30-Day moving price momentum, (2) YoY seasonal historical cycle, (3) Present yard arrivals and stock buffers, and (4) Future field harvest pipeline data from registered farm belts.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Factor 1: Last 30 Days Trend */}
              <div className="bg-white dark:bg-stone-900 rounded-2xl border-2 border-stone-200 dark:border-stone-700 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <h4 className="font-black text-stone-900 dark:text-white text-sm">
                      1. {t.last30DaysTrend}
                    </h4>
                  </div>
                  <span className={`text-xs font-black px-2 py-0.5 rounded-full ${
                    prediction.last30Days.priceChange30dPercent >= 0
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                      : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700'
                  }`}>
                    {prediction.last30Days.priceChange30dPercent >= 0 ? '+' : ''}
                    {prediction.last30Days.priceChange30dPercent}% in 30d
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">30-Day Moving Avg</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">₹{prediction.last30Days.avgPrice}/kg</strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">30-Day Range</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">₹{prediction.last30Days.minPrice} - ₹{prediction.last30Days.maxPrice}</strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Avg Daily Arrivals</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">{prediction.last30Days.avgDailyArrivalsQuintals.toLocaleString('en-IN')} Qtl</strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Arrival Volume Trend</span>
                    <strong className="text-stone-900 dark:text-white font-black capitalize text-sm">{prediction.last30Days.arrivalTrend}</strong>
                  </div>
                </div>

                <p className="text-xs text-stone-700 dark:text-stone-200 bg-stone-50 dark:bg-stone-800 p-3 rounded-xl border border-stone-100 dark:border-stone-700 font-medium">
                  {prediction.last30Days.trendSummary}
                </p>

                {/* 30-Day Timeline Mini Visualization */}
                <div className="pt-2">
                  <span className="text-[10px] font-bold uppercase text-stone-600 dark:text-stone-300 block mb-1.5">
                    Sampled 30-Day Price Progression (₹/kg)
                  </span>
                  <div className="flex items-end gap-1.5 h-16 pt-2 bg-stone-50 dark:bg-stone-800 p-2 rounded-xl border border-stone-100 dark:border-stone-700">
                    {prediction.last30Days.historyPoints.map((pt, i) => {
                      const maxP = Math.max(...prediction.last30Days.historyPoints.map((p) => p.price));
                      const minP = Math.min(...prediction.last30Days.historyPoints.map((p) => p.price));
                      const heightPercent = Math.max(25, Math.round(((pt.price - minP + 1) / (maxP - minP + 1)) * 100));
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                          <div
                            className={`w-full rounded-t transition ${
                              i === prediction.last30Days.historyPoints.length - 1
                                ? 'bg-emerald-600 dark:bg-emerald-400'
                                : 'bg-stone-300 dark:bg-stone-600 group-hover:bg-emerald-500'
                            }`}
                            style={{ height: `${heightPercent}%` }}
                          />
                          <span className="text-[9px] text-stone-600 dark:text-stone-300 font-bold truncate w-full text-center">
                            ₹{pt.price}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Factor 2: Last Year Historical Benchmark */}
              <div className="bg-white dark:bg-stone-900 rounded-2xl border-2 border-stone-200 dark:border-stone-700 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <h4 className="font-black text-stone-900 dark:text-white text-sm">
                      2. {t.lastYearBenchmark}
                    </h4>
                  </div>
                  <span className="text-xs font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                    {prediction.lastYear.yoyPriceChangePercent >= 0 ? '+' : ''}{prediction.lastYear.yoyPriceChangePercent}% YoY
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Same Week Last Year</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">₹{prediction.lastYear.samePeriodPrice} / kg</strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Annual Price Difference</span>
                    <strong className="text-emerald-700 dark:text-emerald-400 font-black text-sm">
                      +₹{(rate.modalPricePerKg - prediction.lastYear.samePeriodPrice).toFixed(1)} / kg
                    </strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl col-span-2">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Historical Annual Peak Month</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">{prediction.lastYear.historicalPeakMonth}</strong>
                  </div>
                </div>

                <div className="bg-stone-50 dark:bg-stone-800 p-3 rounded-xl border border-stone-100 dark:border-stone-700 space-y-1 text-xs">
                  <span className="font-black text-stone-900 dark:text-white block text-[11px]">Seasonal Pattern Analysis:</span>
                  <p className="text-stone-700 dark:text-stone-200 leading-relaxed font-medium">
                    {prediction.lastYear.seasonalTrendNote}
                  </p>
                </div>

                <p className="text-[11px] text-stone-600 dark:text-stone-300 font-semibold italic">
                  {prediction.lastYear.yoyComparisonNote}
                </p>
              </div>

              {/* Factor 3: Present Stock & Market Inflow */}
              <div className="bg-white dark:bg-stone-900 rounded-2xl border-2 border-stone-200 dark:border-stone-700 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Boxes className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <h4 className="font-black text-stone-900 dark:text-white text-sm">
                      3. {t.presentStock}
                    </h4>
                  </div>
                  <span className="text-xs font-black px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-600">
                    {prediction.presentStock.yardInventoryStatus}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Today's Recorded Inflow</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">
                      {prediction.presentStock.currentArrivalsQuintals.toLocaleString('en-IN')} Quintals
                    </strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Yard Coverage Buffer</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">
                      {prediction.presentStock.estimatedDaysOfCoverage} Days
                    </strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl col-span-2">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Mandi Clearing Buffer</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">
                      {prediction.presentStock.mandiBufferLevel}
                    </strong>
                  </div>
                </div>

                <p className="text-xs text-stone-700 dark:text-stone-200 bg-stone-50 dark:bg-stone-800 p-3 rounded-xl border border-stone-100 dark:border-stone-700 font-medium">
                  {prediction.presentStock.stockSummary}
                </p>
              </div>

              {/* Factor 4: Future Stock & Harvest Pipeline */}
              <div className="bg-white dark:bg-stone-900 rounded-2xl border-2 border-stone-200 dark:border-stone-700 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Warehouse className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <h4 className="font-black text-stone-900 dark:text-white text-sm">
                      4. {t.futureStock}
                    </h4>
                  </div>
                  <span className="text-xs font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                    {prediction.futureStock.expectedSupplyPhase}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Upcoming Inflow Forecast (7-14d)</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">
                      {prediction.futureStock.upcomingHarvestArrivalForecastQuintals.toLocaleString('en-IN')} Qtl
                    </strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Farmer Registered Pipeline</span>
                    <strong className={`font-black text-sm ${prediction.futureStock.farmerPipelineChangePercent >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {prediction.futureStock.farmerPipelineChangePercent >= 0 ? '+' : ''}{prediction.futureStock.farmerPipelineChangePercent}% vs norm
                    </strong>
                  </div>
                  <div className="bg-stone-50 dark:bg-stone-800 p-2.5 rounded-xl col-span-2">
                    <span className="text-stone-600 dark:text-stone-300 block text-[10px] font-bold">Regional Farming Belts Coverage</span>
                    <strong className="text-stone-900 dark:text-white font-black text-sm">
                      {prediction.futureStock.regionalBeltSupply}
                    </strong>
                  </div>
                </div>

                <div className="bg-emerald-50/80 dark:bg-emerald-950/60 p-3 rounded-xl border border-emerald-200/90 dark:border-emerald-700 space-y-1 text-xs text-emerald-950 dark:text-emerald-200">
                  <span className="font-black block text-[11px]">Upcoming Harvest Outlook:</span>
                  <p className="leading-relaxed font-medium">
                    {prediction.futureStock.harvestOutlookNote}
                  </p>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* Footer */}
        <div className="p-4 bg-stone-100 dark:bg-stone-950 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-600 dark:text-stone-300 sm:rounded-b-3xl pb-safe">
          <div className="flex items-center gap-2 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-xs shrink-0" />
            <span>
              Krishi Bandhu Predictive Rate Intelligence · Calibrated against Maharashtra Mandi Auction telemetry
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-stone-900 dark:bg-emerald-600 hover:bg-stone-800 dark:hover:bg-emerald-500 text-white font-bold rounded-xl transition cursor-pointer shadow-sm"
          >
            {t.cancel || 'Close'}
          </button>
        </div>

      </div>
    </div>
  );
};
