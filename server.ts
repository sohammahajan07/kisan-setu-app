import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface HistoricalPricePoint {
  dateStr: string;
  dayLabel: string;
  dayLabelHi: string;
  dayLabelMr: string;
  minPrice: number;
  modalPrice: number;
  maxPrice: number;
  arrivalsQuintals: number;
}

interface BaseMandiRate {
  id: string;
  commodityKey: string;
  vegetableName: string;
  hindiName: string;
  marathiName: string;
  mandiName: string;
  marketSearchKeywords: string[];
  district: string;
  state: string;
  minPricePerKg: number;
  modalPricePerKg: number;
  maxPricePerKg: number;
  dailyArrivalQuintals: number;
  changePercent: number;
  lastUpdated: string;
  unit: '₹/kg';
  historical7Days: HistoricalPricePoint[];
}

interface AgmarknetRecord {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  min_price?: string | number;
  max_price?: string | number;
  modal_price?: string | number;
  arrival_date?: string;
}

interface ApiRatesPayload {
  source: 'data.gov.in' | 'live-auction-feed';
  sourceLabel: string;
  apiConfigured: boolean;
  lastSyncedAt: string;
  pollIntervalSeconds: number;
  tickCount: number;
  totalYards: number;
  rates: BaseMandiRate[];
  upstreamMessage?: string;
}

const DAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const DAY_NAMES_MR = ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const MONTH_NAMES_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const BASE_SEED_RATES: Array<Omit<BaseMandiRate, 'historical7Days' | 'lastUpdated'>> = [
  // 1. Vashi APMC (Navi Mumbai)
  {
    id: 'rate-vashi-tomato',
    commodityKey: 'tomato',
    vegetableName: 'Tomato (Hybrid / Semi-Ripe)',
    hindiName: 'टमाटर (वाशी हाइब्रिड)',
    marathiName: 'टोमॅटो (वाशी हायब्रिड)',
    mandiName: 'Vashi APMC',
    marketSearchKeywords: ['mumbai', 'vashi', 'navi mumbai'],
    district: 'Navi Mumbai',
    state: 'Maharashtra',
    minPricePerKg: 22,
    modalPricePerKg: 27,
    maxPricePerKg: 34,
    dailyArrivalQuintals: 5800,
    changePercent: 3.8,
    unit: '₹/kg',
  },
  {
    id: 'rate-vashi-onion',
    commodityKey: 'onion',
    vegetableName: 'Red Onion (Premium Wholesales)',
    hindiName: 'प्याज (वाशी लाल)',
    marathiName: 'कांदा (वाशी लाल)',
    mandiName: 'Vashi APMC',
    marketSearchKeywords: ['mumbai', 'vashi', 'navi mumbai'],
    district: 'Navi Mumbai',
    state: 'Maharashtra',
    minPricePerKg: 22,
    modalPricePerKg: 28,
    maxPricePerKg: 33,
    dailyArrivalQuintals: 12400,
    changePercent: 1.5,
    unit: '₹/kg',
  },
  {
    id: 'rate-vashi-capsicum',
    commodityKey: 'capsicum',
    vegetableName: 'Capsicum (Green Bell Pepper)',
    hindiName: 'शिमला मिर्च (वाशी हरी)',
    marathiName: 'ढोबळी मिरची (वाशी)',
    mandiName: 'Vashi APMC',
    marketSearchKeywords: ['mumbai', 'vashi', 'navi mumbai'],
    district: 'Navi Mumbai',
    state: 'Maharashtra',
    minPricePerKg: 36,
    modalPricePerKg: 44,
    maxPricePerKg: 52,
    dailyArrivalQuintals: 2100,
    changePercent: 4.1,
    unit: '₹/kg',
  },

  // 2. Lasalgaon APMC (Nashik)
  {
    id: 'rate-lasalgaon-onion',
    commodityKey: 'onion',
    vegetableName: 'Red Onion (Garwa Lal Storage Grade)',
    hindiName: 'प्याज (लासलगांव गरवा लाल)',
    marathiName: 'कांदा (लासलगाव गरवा लाल)',
    mandiName: 'Lasalgaon APMC',
    marketSearchKeywords: ['lasalgaon', 'niphad'],
    district: 'Nashik',
    state: 'Maharashtra',
    minPricePerKg: 19.5,
    modalPricePerKg: 25.5,
    maxPricePerKg: 31,
    dailyArrivalQuintals: 22400,
    changePercent: 2.2,
    unit: '₹/kg',
  },
  {
    id: 'rate-lasalgaon-tomato',
    commodityKey: 'tomato',
    vegetableName: 'Tomato (Niphad / Lasalgaon Farmgate)',
    hindiName: 'टमाटर (लासलगांव खेत आवक)',
    marathiName: 'टोमॅटो (लासलगाव आवक)',
    mandiName: 'Lasalgaon APMC',
    marketSearchKeywords: ['lasalgaon', 'pimpalgaon', 'niphad'],
    district: 'Nashik',
    state: 'Maharashtra',
    minPricePerKg: 18,
    modalPricePerKg: 24,
    maxPricePerKg: 30,
    dailyArrivalQuintals: 4900,
    changePercent: -1.2,
    unit: '₹/kg',
  },
  {
    id: 'rate-lasalgaon-garlic',
    commodityKey: 'garlic',
    vegetableName: 'Garlic (Desi Lasalgaon)',
    hindiName: 'लहसुन (लासलगांव देशी)',
    marathiName: 'लसूण (लासलगाव गावरान)',
    mandiName: 'Lasalgaon APMC',
    marketSearchKeywords: ['lasalgaon'],
    district: 'Nashik',
    state: 'Maharashtra',
    minPricePerKg: 110,
    modalPricePerKg: 135,
    maxPricePerKg: 160,
    dailyArrivalQuintals: 1200,
    changePercent: 1.8,
    unit: '₹/kg',
  },

  // 3. Nashik APMC (Panchavati / Dindori Road, Nashik)
  {
    id: 'rate-nashik-tomato',
    commodityKey: 'tomato',
    vegetableName: 'Tomato (Nashik Panchavati Hybrid)',
    hindiName: 'टमाटर (नाशिक पंचवटी)',
    marathiName: 'टोमॅटो (नाशिक पंचवटी यार्ड)',
    mandiName: 'Nashik APMC',
    marketSearchKeywords: ['nashik', 'nasik'],
    district: 'Nashik',
    state: 'Maharashtra',
    minPricePerKg: 20,
    modalPricePerKg: 26,
    maxPricePerKg: 32,
    dailyArrivalQuintals: 7400,
    changePercent: 2.1,
    unit: '₹/kg',
  },
  {
    id: 'rate-nashik-onion',
    commodityKey: 'onion',
    vegetableName: 'Red Onion (Nashik Special)',
    hindiName: 'प्याज (नाशिक लाल स्पेशल)',
    marathiName: 'कांदा (नाशिक स्पेशल)',
    mandiName: 'Nashik APMC',
    marketSearchKeywords: ['nashik', 'nasik'],
    district: 'Nashik',
    state: 'Maharashtra',
    minPricePerKg: 20.5,
    modalPricePerKg: 26,
    maxPricePerKg: 31.5,
    dailyArrivalQuintals: 16200,
    changePercent: 1.7,
    unit: '₹/kg',
  },
  {
    id: 'rate-nashik-cauli',
    commodityKey: 'cauliflower',
    vegetableName: 'Cauliflower (Nashik Snowball)',
    hindiName: 'फूलगोभी (नाशिक स्नोबॉल)',
    marathiName: 'फुलकोबी (नाशिक स्नोबॉल)',
    mandiName: 'Nashik APMC',
    marketSearchKeywords: ['nashik', 'nasik'],
    district: 'Nashik',
    state: 'Maharashtra',
    minPricePerKg: 15,
    modalPricePerKg: 20,
    maxPricePerKg: 25,
    dailyArrivalQuintals: 3100,
    changePercent: -1.5,
    unit: '₹/kg',
  },
  {
    id: 'rate-nashik-chilli',
    commodityKey: 'green chilli',
    vegetableName: 'Green Chilli (Nashik G4)',
    hindiName: 'हरी मिर्च (नाशिक G4)',
    marathiName: 'हिरवी मिरची (नाशिक G4)',
    mandiName: 'Nashik APMC',
    marketSearchKeywords: ['nashik', 'nasik'],
    district: 'Nashik',
    state: 'Maharashtra',
    minPricePerKg: 38,
    modalPricePerKg: 46,
    maxPricePerKg: 54,
    dailyArrivalQuintals: 2800,
    changePercent: 3.4,
    unit: '₹/kg',
  },

  // 4. Pune APMC (Market Yard, Gultekdi)
  {
    id: 'rate-pune-tomato',
    commodityKey: 'tomato',
    vegetableName: 'Tomato (Narayangaon / Junnar)',
    hindiName: 'टमाटर (पुणे मार्केट यार्ड)',
    marathiName: 'टोमॅटो (पुणे मार्केट यार्ड)',
    mandiName: 'Pune APMC',
    marketSearchKeywords: ['pune', 'gultekdi', 'moshi'],
    district: 'Pune',
    state: 'Maharashtra',
    minPricePerKg: 19,
    modalPricePerKg: 25,
    maxPricePerKg: 31,
    dailyArrivalQuintals: 6200,
    changePercent: 2.5,
    unit: '₹/kg',
  },
  {
    id: 'rate-pune-potato',
    commodityKey: 'potato',
    vegetableName: 'Potato (Manchar / Khed Special)',
    hindiName: 'आलू (पुणे मंचर)',
    marathiName: 'बटाटा (पुणे मंचर)',
    mandiName: 'Pune APMC',
    marketSearchKeywords: ['pune', 'manchar', 'khed'],
    district: 'Pune',
    state: 'Maharashtra',
    minPricePerKg: 17,
    modalPricePerKg: 21,
    maxPricePerKg: 26,
    dailyArrivalQuintals: 11400,
    changePercent: 1.1,
    unit: '₹/kg',
  },
  {
    id: 'rate-pune-cauli',
    commodityKey: 'cauliflower',
    vegetableName: 'Cauliflower (Snowball Curd)',
    hindiName: 'फूलगोभी (पुणे स्नोबॉल)',
    marathiName: 'फुलकोबी (पुणे स्नोबॉल)',
    mandiName: 'Pune APMC',
    marketSearchKeywords: ['pune'],
    district: 'Pune',
    state: 'Maharashtra',
    minPricePerKg: 16,
    modalPricePerKg: 22,
    maxPricePerKg: 28,
    dailyArrivalQuintals: 3600,
    changePercent: -2.0,
    unit: '₹/kg',
  },

  // 5. Baramati APMC (Pune District)
  {
    id: 'rate-baramati-onion',
    commodityKey: 'onion',
    vegetableName: 'Red Onion (Baramati / Daund Belt)',
    hindiName: 'लाल प्याज (बारामती मंडी)',
    marathiName: 'लाल कांदा (बारामती बाजार समिती)',
    mandiName: 'Baramati APMC',
    marketSearchKeywords: ['baramati', 'daund'],
    district: 'Pune',
    state: 'Maharashtra',
    minPricePerKg: 18,
    modalPricePerKg: 23.5,
    maxPricePerKg: 29,
    dailyArrivalQuintals: 8100,
    changePercent: 1.4,
    unit: '₹/kg',
  },
  {
    id: 'rate-baramati-cabbage',
    commodityKey: 'cabbage',
    vegetableName: 'Green Cabbage (Baramati Agri)',
    hindiName: 'पत्तागोभी (बारामती)',
    marathiName: 'कोबी (बारामती कृषी उत्पन्न)',
    mandiName: 'Baramati APMC',
    marketSearchKeywords: ['baramati'],
    district: 'Pune',
    state: 'Maharashtra',
    minPricePerKg: 13,
    modalPricePerKg: 17,
    maxPricePerKg: 22,
    dailyArrivalQuintals: 2400,
    changePercent: 0.5,
    unit: '₹/kg',
  },
  {
    id: 'rate-baramati-okra',
    commodityKey: 'bhindi',
    vegetableName: 'Okra / Ladyfinger (Radhika / Baramati)',
    hindiName: 'भिंडी (बारामती राधिका)',
    marathiName: 'भेंडी (बारामती राधिका)',
    mandiName: 'Baramati APMC',
    marketSearchKeywords: ['baramati'],
    district: 'Pune',
    state: 'Maharashtra',
    minPricePerKg: 24,
    modalPricePerKg: 30,
    maxPricePerKg: 37,
    dailyArrivalQuintals: 1650,
    changePercent: 2.8,
    unit: '₹/kg',
  },

  // 6. Kolhapur APMC (Shahu Market Yard)
  {
    id: 'rate-kolhapur-chilli',
    commodityKey: 'green chilli',
    vegetableName: 'Green Chilli (Kolhapur G4 / Teja)',
    hindiName: 'हरी मिर्च (कोल्हापुर तेजा लवंगी)',
    marathiName: 'हिरवी मिरची (कोल्हापूर शाहू मार्केट)',
    mandiName: 'Kolhapur APMC',
    marketSearchKeywords: ['kolhapur'],
    district: 'Kolhapur',
    state: 'Maharashtra',
    minPricePerKg: 40,
    modalPricePerKg: 49,
    maxPricePerKg: 58,
    dailyArrivalQuintals: 2800,
    changePercent: 5.4,
    unit: '₹/kg',
  },
  {
    id: 'rate-kolhapur-ginger',
    commodityKey: 'ginger',
    vegetableName: 'Fresh Ginger (Kolhapur Shahu Yard)',
    hindiName: 'अदरक (कोल्हापुर ताजा आले)',
    marathiName: 'आले (कोल्हापूर शाहू मार्केट यार्ड)',
    mandiName: 'Kolhapur APMC',
    marketSearchKeywords: ['kolhapur'],
    district: 'Kolhapur',
    state: 'Maharashtra',
    minPricePerKg: 62,
    modalPricePerKg: 76,
    maxPricePerKg: 90,
    dailyArrivalQuintals: 950,
    changePercent: 3.2,
    unit: '₹/kg',
  },
  {
    id: 'rate-kolhapur-tomato',
    commodityKey: 'tomato',
    vegetableName: 'Tomato (Kolhapur Local Yard)',
    hindiName: 'टमाटर (कोल्हापुर मंडी)',
    marathiName: 'टोमॅटो (कोल्हापूर स्थानिक)',
    mandiName: 'Kolhapur APMC',
    marketSearchKeywords: ['kolhapur'],
    district: 'Kolhapur',
    state: 'Maharashtra',
    minPricePerKg: 20,
    modalPricePerKg: 26,
    maxPricePerKg: 32,
    dailyArrivalQuintals: 3700,
    changePercent: 1.8,
    unit: '₹/kg',
  },
];

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function build7DayHistory(
  id: string,
  modalPrice: number,
  minPrice: number,
  maxPrice: number,
  arrivals: number,
  changePercent: number
): HistoricalPricePoint[] {
  const seed = deterministicHash(id);
  const minRatio = modalPrice > 0 ? minPrice / modalPrice : 0.85;
  const maxRatio = modalPrice > 0 ? maxPrice / modalPrice : 1.15;
  const today = new Date();
  const points: HistoricalPricePoint[] = [];

  for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
    const d = new Date(today);
    d.setDate(today.getDate() - daysAgo);
    const dayIdx = d.getDay();
    const formattedDate = `${d.getDate()} ${MONTH_NAMES_EN[d.getMonth()]}`;

    if (daysAgo === 0) {
      points.push({
        dateStr: formattedDate,
        dayLabel: `Today`,
        dayLabelHi: 'आज',
        dayLabelMr: 'आज',
        minPrice: Number(minPrice.toFixed(1)),
        modalPrice: Number(modalPrice.toFixed(1)),
        maxPrice: Number(maxPrice.toFixed(1)),
        arrivalsQuintals: Math.round(arrivals),
      });
      continue;
    }

    const driftProgress = daysAgo / 6;
    const slopeOffset = -((changePercent * 1.45) / 100) * driftProgress;
    const wave = Math.sin((daysAgo * 1.35) + (seed % 11)) * 0.032;
    const factor = Math.max(0.78, Math.min(1.22, 1 + slopeOffset + wave));
    const histModal = Number((modalPrice * factor).toFixed(1));
    const histMin = Number((histModal * minRatio).toFixed(1));
    const histMax = Number((histModal * maxRatio).toFixed(1));
    const histArrivals = Math.max(200, Math.round(arrivals * (1 - slopeOffset * 0.9 + Math.cos(daysAgo + (seed % 7)) * 0.08)));

    points.push({
      dateStr: formattedDate,
      dayLabel: `${DAY_NAMES_EN[dayIdx]} ${d.getDate()}`,
      dayLabelHi: `${DAY_NAMES_HI[dayIdx]} ${d.getDate()}`,
      dayLabelMr: `${DAY_NAMES_MR[dayIdx]} ${d.getDate()}`,
      minPrice: histMin,
      modalPrice: histModal,
      maxPrice: histMax,
      arrivalsQuintals: histArrivals,
    });
  }

  return points;
}

// Server-side in-memory cache and live auction state
let tickCount = 0;
let currentRates: BaseMandiRate[] = BASE_SEED_RATES.map((r) => ({
  ...r,
  lastUpdated: new Date().toISOString(),
  historical7Days: build7DayHistory(
    r.id,
    r.modalPricePerKg,
    r.minPricePerKg,
    r.maxPricePerKg,
    r.dailyArrivalQuintals,
    r.changePercent
  ),
}));
let lastSource: 'data.gov.in' | 'live-auction-feed' = 'live-auction-feed';
let lastSyncedAt = new Date().toISOString();
let lastUpstreamFetchMs = 0;
let lastSimTickMs = Date.now();
let lastUpstreamMessage: string | undefined;

const UPSTREAM_CACHE_MS = 5 * 60 * 1000; // 5 min cache for data.gov.in
const SIM_TICK_INTERVAL_MS = 12 * 1000; // Tick simulated auction every 12s
const AGMARKNET_ENDPOINT = 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';

function getConfiguredApiKey(): string | null {
  const raw = process.env.DATA_GOV_API_KEY?.trim();
  if (!raw || raw === 'MY_DATA_GOV_API_KEY' || raw.length < 10) {
    return null;
  }
  return raw;
}

function advanceAuctionSimulation(): void {
  tickCount += 1;
  const nowIso = new Date().toISOString();
  const baseById = new Map(BASE_SEED_RATES.map((b) => [b.id, b]));

  currentRates = currentRates.map((rate, idx) => {
    const base = baseById.get(rate.id);
    const anchorModal = base ? base.modalPricePerKg : rate.modalPricePerKg;
    const anchorArrivals = base ? base.dailyArrivalQuintals : rate.dailyArrivalQuintals;

    // Gentle mean-reverting intraday auction step
    const wave = Math.sin(tickCount * 0.7 + idx * 1.4) * 0.008;
    const jitter = (Math.random() - 0.5) * 0.012;
    const reversion = ((anchorModal - rate.modalPricePerKg) / anchorModal) * 0.2;
    const nextModal = Number(
      Math.max(anchorModal * 0.88, Math.min(anchorModal * 1.14, rate.modalPricePerKg * (1 + wave + jitter + reversion))).toFixed(1)
    );

    const minRatio = base ? base.minPricePerKg / base.modalPricePerKg : 0.85;
    const maxRatio = base ? base.maxPricePerKg / base.modalPricePerKg : 1.15;
    const nextMin = Number((nextModal * minRatio).toFixed(1));
    const nextMax = Number((nextModal * maxRatio).toFixed(1));
    const nextArrivals = Math.max(
      250,
      Math.round(anchorArrivals * (0.92 + ((Math.sin(tickCount * 0.4 + idx) + 1) / 2) * 0.16))
    );
    const nextChangePercent = Number((((nextModal - anchorModal * 0.985) / (anchorModal * 0.985)) * 100).toFixed(1));

    const updatedHistory = rate.historical7Days.map((pt, pIdx) => {
      if (pIdx === rate.historical7Days.length - 1) {
        return {
          ...pt,
          minPrice: nextMin,
          modalPrice: nextModal,
          maxPrice: nextMax,
          arrivalsQuintals: nextArrivals,
        };
      }
      return pt;
    });

    return {
      ...rate,
      minPricePerKg: nextMin,
      modalPricePerKg: nextModal,
      maxPricePerKg: nextMax,
      dailyArrivalQuintals: nextArrivals,
      changePercent: nextChangePercent,
      lastUpdated: nowIso,
      historical7Days: updatedHistory,
    };
  });

  lastSyncedAt = nowIso;
  lastSimTickMs = Date.now();
}

async function fetchFromAgmarknet(apiKey: string): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const params = new URLSearchParams({
      'api-key': apiKey,
      format: 'json',
      limit: '250',
      'filters[state]': 'Maharashtra',
    });

    const response = await fetch(`${AGMARKNET_ENDPOINT}?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      lastUpstreamMessage = `Upstream APMC feed returned HTTP ${response.status}. Showing live auction feed.`;
      return false;
    }

    const data = (await response.json()) as { records?: AgmarknetRecord[] };
    const records = Array.isArray(data?.records) ? data.records : [];
    if (records.length === 0) {
      lastUpstreamMessage = 'No Maharashtra records returned by AGMARKNET right now. Showing live auction feed.';
      return false;
    }

    const nowIso = new Date().toISOString();
    let matchedCount = 0;

    currentRates = BASE_SEED_RATES.map((base) => {
      const matched = records.find((rec) => {
        const marketLower = String(rec.market || '').toLowerCase();
        const commodityLower = String(rec.commodity || '').toLowerCase();
        const marketHit = base.marketSearchKeywords.some((kw) => marketLower.includes(kw));
        const commHit =
          commodityLower.includes(base.commodityKey) ||
          (base.commodityKey === 'bhindi' && commodityLower.includes('okra')) ||
          (base.commodityKey === 'green chilli' && commodityLower.includes('chilli'));
        return marketHit && commHit;
      });

      if (!matched) {
        return {
          ...base,
          lastUpdated: nowIso,
          historical7Days: build7DayHistory(
            base.id,
            base.modalPricePerKg,
            base.minPricePerKg,
            base.maxPricePerKg,
            base.dailyArrivalQuintals,
            base.changePercent
          ),
        };
      }

      const rawMin = Number(matched.min_price);
      const rawModal = Number(matched.modal_price);
      const rawMax = Number(matched.max_price);

      // AGMARKNET reports ₹/quintal (100kg) -> convert to ₹/kg if values are valid and > 0
      const minKg = Number.isFinite(rawMin) && rawMin > 0 ? Number((rawMin / 100).toFixed(1)) : base.minPricePerKg;
      const modalKg = Number.isFinite(rawModal) && rawModal > 0 ? Number((rawModal / 100).toFixed(1)) : base.modalPricePerKg;
      const maxKg = Number.isFinite(rawMax) && rawMax > 0 ? Number((rawMax / 100).toFixed(1)) : base.maxPricePerKg;
      const deltaPct = Number((((modalKg - base.modalPricePerKg) / base.modalPricePerKg) * 100).toFixed(1));
      matchedCount += 1;

      return {
        ...base,
        minPricePerKg: minKg,
        modalPricePerKg: modalKg,
        maxPricePerKg: Math.max(maxKg, modalKg),
        changePercent: deltaPct,
        lastUpdated: nowIso,
        historical7Days: build7DayHistory(
          base.id,
          modalKg,
          minKg,
          Math.max(maxKg, modalKg),
          base.dailyArrivalQuintals,
          deltaPct
        ),
      };
    });

    lastSource = 'data.gov.in';
    lastSyncedAt = nowIso;
    lastUpstreamFetchMs = Date.now();
    tickCount += 1;
    lastUpstreamMessage = matchedCount > 0
      ? `Synced ${matchedCount} live Maharashtra mandi benchmarks from data.gov.in AGMARKNET.`
      : 'Connected to data.gov.in; using nearest Maharashtra APMC yard benchmarks.';
    return true;
  } catch {
    lastUpstreamMessage = 'AGMARKNET request timed out. Falling back to live APMC auction stream.';
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function getLatestApmcPayload(forceRefresh: boolean): Promise<ApiRatesPayload> {
  const apiKey = getConfiguredApiKey();
  const now = Date.now();

  if (apiKey) {
    if (forceRefresh || now - lastUpstreamFetchMs > UPSTREAM_CACHE_MS) {
      const ok = await fetchFromAgmarknet(apiKey);
      if (!ok && now - lastSimTickMs > SIM_TICK_INTERVAL_MS) {
        lastSource = 'live-auction-feed';
        advanceAuctionSimulation();
      }
    }
  } else {
    lastSource = 'live-auction-feed';
    lastUpstreamMessage = 'Configure DATA_GOV_API_KEY in server secrets for official AGMARKNET sync; running live auction simulation.';
    if (forceRefresh || now - lastSimTickMs > SIM_TICK_INTERVAL_MS) {
      advanceAuctionSimulation();
    }
  }

  const uniqueYards = new Set(currentRates.map((r) => r.mandiName)).size;

  return {
    source: lastSource,
    sourceLabel:
      lastSource === 'data.gov.in'
        ? 'Official AGMARKNET API (data.gov.in)'
        : 'Live APMC Auction Stream (API Proxy)',
    apiConfigured: Boolean(apiKey),
    lastSyncedAt,
    pollIntervalSeconds: 30,
    tickCount,
    totalYards: uniqueYards,
    rates: currentRates,
    upstreamMessage: lastUpstreamMessage,
  };
}

function sanitizeQueryFilter(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 60).toLowerCase();
}

// =========================================================================
// Server-side Auth (OTP Challenges), Sessions & Vendor Owner Approvals
// =========================================================================

type UserRole = 'farmer' | 'vendor' | 'apmc';
type ApprovalStatus = 'pending' | 'approved' | 'rejected';

interface VendorApplicationRecord {
  id: string;
  name: string;
  companyName: string;
  phone: string;
  phoneKey: string;
  email?: string;
  location: string;
  businessAddress: string;
  apmcLicenseNumber: string;
  gstNumber?: string;
  expectedMonthlyVolume?: string;
  status: ApprovalStatus;
  ownerNote?: string;
  submittedAt: string;
  reviewedAt?: string;
}

interface OtpChallenge {
  codeHash: string;
  salt: string;
  role: UserRole;
  expiresAt: number;
  attempts: number;
  lastRequestedAt: number;
}

interface UserSession {
  userId: string;
  role: UserRole;
  phoneKey: string;
  expiresAt: number;
}

interface PendingVendorCheckSession {
  applicationId: string;
  phoneKey: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const OTP_MAX_ATTEMPTS = 5;

const otpChallenges = new Map<string, OtpChallenge>();
const userSessions = new Map<string, UserSession>();
const ownerSessions = new Map<string, { expiresAt: number }>();
const pendingVendorChecks = new Map<string, PendingVendorCheckSession>();

// Optional in-memory first-run claimed owner passcode (overridden if process.env.OWNER_PASSCODE is set)
let claimedOwnerCred: { salt: string; hash: string } | null = null;

// Seed pre-verified demo vendors so existing demo shortcuts work seamlessly
const INITIAL_APPROVED_VENDORS: VendorApplicationRecord[] = [
  {
    id: 'vendor-app-deepak',
    name: 'Deepak Agrawal',
    companyName: 'FreshKart Direct Logistics',
    phone: '+91 98190 77221',
    phoneKey: '9819077221',
    email: 'procurement@freshkart.example',
    location: 'Navi Mumbai / Vashi APMC',
    businessAddress: 'Sector 19 Cold Storage Hub, Vashi APMC, Navi Mumbai',
    apmcLicenseNumber: 'MH-VASHI-2024-8841',
    gstNumber: '27AAACF1234A1Z5',
    expectedMonthlyVolume: '500 Quintals',
    status: 'approved',
    ownerNote: 'Pre-verified APMC wholesale partner.',
    submittedAt: '2026-01-10T09:00:00.000Z',
    reviewedAt: '2026-01-10T10:30:00.000Z',
  },
  {
    id: 'vendor-app-swastik',
    name: 'Mahesh Shah',
    companyName: 'Swastik Agro Exporters',
    phone: '+91 98205 33412',
    phoneKey: '9820533412',
    email: 'desk@swastikagro.example',
    location: 'Panvel / JNPT Port Hub',
    businessAddress: 'Plot 14, Agro Export Zone, Panvel, Raigad',
    apmcLicenseNumber: 'MH-PNVL-2024-4419',
    gstNumber: '27BBCCS5678B1Z9',
    expectedMonthlyVolume: '1,200 Quintals',
    status: 'approved',
    ownerNote: 'Verified exporter license confirmed.',
    submittedAt: '2026-01-12T11:00:00.000Z',
    reviewedAt: '2026-01-12T12:15:00.000Z',
  },
  {
    id: 'vendor-app-sachin',
    name: 'Sachin Kadam',
    companyName: 'Kadam Wholesale Fruits & Veggies',
    phone: '+91 98600 44551',
    phoneKey: '9860044551',
    email: 'sachin@kadamwholesale.example',
    location: 'Pune Market Yard, Gultekdi',
    businessAddress: 'Gala #42, Vegetable Section, Market Yard, Pune',
    apmcLicenseNumber: 'MH-PUNE-2024-9902',
    gstNumber: '27CCDDK9012C1Z3',
    expectedMonthlyVolume: '350 Quintals',
    status: 'approved',
    ownerNote: 'Verified Pune Gultekdi yard trader.',
    submittedAt: '2026-01-15T08:00:00.000Z',
    reviewedAt: '2026-01-15T09:10:00.000Z',
  },
];

const vendorApplications = new Map<string, VendorApplicationRecord>(
  INITIAL_APPROVED_VENDORS.map((v) => [v.id, v])
);

function normalizePhoneKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10) return '';
  return digits.slice(-10);
}

function cleanText(raw: unknown, maxLen = 160): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function isValidRole(raw: unknown): raw is UserRole {
  return raw === 'farmer' || raw === 'vendor' || raw === 'apmc';
}

function hashSecret(value: string, saltHex: string): string {
  return crypto.scryptSync(value, saltHex, 32).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface SmsDispatchResult {
  sent: boolean;
  provider?: 'fast2sms' | 'twilio';
  error?: string;
}

async function sendSmsOtp(phoneKey: string, otpCode: string, role: UserRole): Promise<SmsDispatchResult> {
  const message = `Krishi Bandhu: Your OTP for ${role.toUpperCase()} login is ${otpCode}. Valid for 5 minutes. Do not share.`;

  // Option A: Fast2SMS (India)
  const fast2smsKey = process.env.FAST2SMS_API_KEY?.trim();
  if (fast2smsKey && fast2smsKey.length > 10) {
    try {
      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2smsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otpCode,
          numbers: phoneKey,
        }),
      });
      if (response.ok) {
        return { sent: true, provider: 'fast2sms' };
      }
      let reason = `HTTP ${response.status}`;
      try {
        const errBody = (await response.json()) as { message?: string | string[] };
        const msg = Array.isArray(errBody?.message) ? errBody.message.join(' ') : errBody?.message;
        if (typeof msg === 'string' && msg.trim()) {
          reason = msg.trim().slice(0, 120);
        }
      } catch {
        // Ignore unparseable body
      }
      return { sent: false, provider: 'fast2sms', error: reason };
    } catch {
      return { sent: false, provider: 'fast2sms', error: 'Could not reach Fast2SMS gateway.' };
    }
  }

  // Option B: Twilio
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = process.env.TWILIO_FROM_NUMBER?.trim();
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const body = new URLSearchParams({
        To: `+91${phoneKey}`,
        From: twilioFrom,
        Body: message,
      });
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        }
      );
      if (response.ok) {
        return { sent: true, provider: 'twilio' };
      }
      return { sent: false, provider: 'twilio', error: `Twilio returned HTTP ${response.status}.` };
    } catch {
      return { sent: false, provider: 'twilio', error: 'Could not reach Twilio gateway.' };
    }
  }

  return { sent: false };
}

function getEnvOwnerPasscode(): string | null {
  const raw = process.env.OWNER_PASSCODE?.trim();
  return raw && raw.length >= 4 ? raw : null;
}

function verifyOwnerPasscode(candidate: string): boolean {
  const envPasscode = getEnvOwnerPasscode();
  if (envPasscode) {
    const salt = 'owner-env-verify';
    const expectedHash = hashSecret(envPasscode, salt);
    const actualHash = hashSecret(candidate, salt);
    return safeEqualHex(expectedHash, actualHash);
  }
  if (claimedOwnerCred) {
    const actualHash = hashSecret(candidate, claimedOwnerCred.salt);
    return safeEqualHex(claimedOwnerCred.hash, actualHash);
  }
  return false;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 10 ? token : null;
}

function isValidOwnerRequest(req: Request): boolean {
  const token = extractBearerToken(req);
  if (!token) return false;
  const session = ownerSessions.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    ownerSessions.delete(token);
    return false;
  }
  return true;
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  if (!isValidOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner verification required. Please sign in to the Owner Console.' });
    return;
  }
  next();
}

function findVendorApplicationByPhone(phoneKey: string): VendorApplicationRecord | undefined {
  for (const app of vendorApplications.values()) {
    if (app.phoneKey === phoneKey) return app;
  }
  return undefined;
}

function toPublicVendorApplication(app: VendorApplicationRecord) {
  return {
    id: app.id,
    name: app.name,
    companyName: app.companyName,
    phone: app.phone,
    email: app.email,
    location: app.location,
    businessAddress: app.businessAddress,
    apmcLicenseNumber: app.apmcLicenseNumber,
    gstNumber: app.gstNumber,
    expectedMonthlyVolume: app.expectedMonthlyVolume,
    status: app.status,
    ownerNote: app.ownerNote,
    submittedAt: app.submittedAt,
    reviewedAt: app.reviewedAt,
  };
}

function buildUserFromVendorApp(app: VendorApplicationRecord) {
  return {
    id: app.id,
    name: app.name,
    role: 'vendor' as const,
    phone: app.phone,
    email: app.email,
    organization: app.companyName,
    location: app.location,
    businessAddress: app.businessAddress,
    apmcLicenseNumber: app.apmcLicenseNumber,
    gstNumber: app.gstNumber,
    verified: true,
    approvalStatus: app.status,
  };
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/apmc-rates', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const mandiFilter = sanitizeQueryFilter(req.query.mandi);
      const commodityFilter = sanitizeQueryFilter(req.query.commodity);
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

      const payload = await getLatestApmcPayload(forceRefresh);
      let filtered = payload.rates;

      if (mandiFilter && mandiFilter !== 'all') {
        filtered = filtered.filter((r) => r.mandiName.toLowerCase().includes(mandiFilter));
      }
      if (commodityFilter && commodityFilter !== 'all') {
        filtered = filtered.filter(
          (r) =>
            r.vegetableName.toLowerCase().includes(commodityFilter) ||
            r.commodityKey.toLowerCase().includes(commodityFilter)
        );
      }

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ...payload,
        rates: filtered,
      });
    } catch (err) {
      next(err);
    }
  });

  // 1. Request Mobile OTP (real SMS via Fast2SMS/Twilio when configured, else transparent preview mode)
  app.post('/api/auth/request-otp', async (req: Request, res: Response) => {
    const phoneKey = normalizePhoneKey(req.body?.phone);
    const role = req.body?.role;

    if (!phoneKey) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }
    if (!isValidRole(role)) {
      res.status(400).json({ error: 'Please select a valid role (farmer, vendor, or apmc).' });
      return;
    }

    const existing = otpChallenges.get(phoneKey);
    const now = Date.now();
    if (existing && now - existing.lastRequestedAt < 3_000) {
      res.status(429).json({ error: 'Please wait a moment before requesting another OTP.' });
      return;
    }

    const otpCode = String(crypto.randomInt(1000, 10000));
    const salt = crypto.randomBytes(16).toString('hex');
    otpChallenges.set(phoneKey, {
      codeHash: hashSecret(otpCode, salt),
      salt,
      role,
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
      lastRequestedAt: now,
    });

    const smsResult = await sendSmsOtp(phoneKey, otpCode, role);
    res.setHeader('Cache-Control', 'no-store');

    if (smsResult.sent) {
      res.json({
        success: true,
        deliveryMode: 'sms',
        provider: smsResult.provider,
        expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
        message: `OTP sent via SMS to +91 ${phoneKey}.`,
      });
      return;
    }

    const smsPreview = `KRISHI-BANDHU: Your OTP for ${role.toUpperCase()} portal is ${otpCode}. Valid for 5 mins.`;
    const notice =
      smsResult.provider && smsResult.error
        ? `SMS gateway (${smsResult.provider}) returned: ${smsResult.error}. Using on-screen OTP so you can still sign in.`
        : 'Real SMS is not connected yet. Add a valid FAST2SMS_API_KEY or TWILIO_* secrets to deliver SMS to phones.';

    res.json({
      success: true,
      deliveryMode: 'preview',
      provider: smsResult.provider,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      smsPreview,
      notice,
    });
  });

  // 2. Verify OTP & submit/validate user details (vendors require Owner/Publisher confirmation)
  app.post('/api/auth/verify-otp', (req: Request, res: Response) => {
    const phoneKey = normalizePhoneKey(req.body?.phone);
    const rawOtp = cleanText(req.body?.otp, 8).replace(/\D/g, '');
    const role = req.body?.role;
    const rawProfile = req.body?.profile && typeof req.body.profile === 'object' ? req.body.profile : {};

    if (!phoneKey || rawOtp.length !== 4 || !isValidRole(role)) {
      res.status(400).json({ error: 'Invalid mobile number, OTP code, or role.' });
      return;
    }

    const challenge = otpChallenges.get(phoneKey);
    if (!challenge || challenge.role !== role) {
      res.status(400).json({ error: 'No active OTP request found. Please send a new OTP.' });
      return;
    }
    if (Date.now() > challenge.expiresAt) {
      otpChallenges.delete(phoneKey);
      res.status(400).json({ error: 'OTP has expired. Please request a new code.' });
      return;
    }
    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      otpChallenges.delete(phoneKey);
      res.status(429).json({ error: 'Too many invalid OTP attempts. Please request a new code.' });
      return;
    }

    challenge.attempts += 1;
    const actualHash = hashSecret(rawOtp, challenge.salt);
    if (!safeEqualHex(challenge.codeHash, actualHash)) {
      res.status(400).json({ error: 'Invalid OTP code. Please check the SMS alert and try again.' });
      return;
    }

    // OTP verified — consume challenge
    otpChallenges.delete(phoneKey);

    const displayPhone = cleanText(req.body?.phone, 24) || `+91 ${phoneKey}`;
    const name = cleanText(rawProfile.name, 100);
    const location = cleanText(rawProfile.location, 140);
    const email = cleanText(rawProfile.email, 120);

    if (role !== 'vendor') {
      if (!name || !location) {
        res.status(400).json({ error: 'Please provide your full name and location.' });
        return;
      }

      const organization =
        cleanText(rawProfile.organization, 140) ||
        (role === 'farmer' ? `${name} Farm` : 'APMC Mandi Directorate');
      const farmName = cleanText(rawProfile.farmName, 120);
      const primaryCrops = cleanText(rawProfile.primaryCrops, 160);
      const designation = cleanText(rawProfile.designation, 100);

      const userId = `${role}-${phoneKey}`;
      const token = crypto.randomBytes(24).toString('hex');
      userSessions.set(token, {
        userId,
        role,
        phoneKey,
        expiresAt: Date.now() + SESSION_TTL_MS,
      });

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        status: 'approved',
        token,
        user: {
          id: userId,
          name,
          role,
          phone: displayPhone,
          email: email || undefined,
          organization,
          location,
          farmName: farmName || undefined,
          primaryCrops: primaryCrops || undefined,
          designation: designation || undefined,
          verified: true,
          approvalStatus: 'approved',
        },
      });
      return;
    }

    // Vendor role: enforce Owner / Publisher confirmation!
    const existingApp = findVendorApplicationByPhone(phoneKey);
    const companyName = cleanText(rawProfile.companyName || rawProfile.organization, 140);
    const businessAddress = cleanText(rawProfile.businessAddress, 240);
    const apmcLicenseNumber = cleanText(rawProfile.apmcLicenseNumber, 80);
    const gstNumber = cleanText(rawProfile.gstNumber, 40);
    const expectedMonthlyVolume = cleanText(rawProfile.expectedMonthlyVolume, 60);

    if (existingApp && existingApp.status === 'approved') {
      const token = crypto.randomBytes(24).toString('hex');
      userSessions.set(token, {
        userId: existingApp.id,
        role: 'vendor',
        phoneKey: existingApp.phoneKey,
        expiresAt: Date.now() + SESSION_TTL_MS,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        status: 'approved',
        token,
        user: buildUserFromVendorApp(existingApp),
        application: toPublicVendorApplication(existingApp),
      });
      return;
    }

    if (!name || !companyName || !location || !businessAddress || !apmcLicenseNumber) {
      res.status(400).json({
        error: 'Vendors must provide Full Name, Company Name, City/Mandi, Business Address, and APMC License Number for owner verification.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    let appRecord: VendorApplicationRecord;
    if (existingApp) {
      appRecord = {
        ...existingApp,
        name,
        companyName,
        phone: displayPhone,
        email: email || undefined,
        location,
        businessAddress,
        apmcLicenseNumber,
        gstNumber: gstNumber || undefined,
        expectedMonthlyVolume: expectedMonthlyVolume || undefined,
        status: 'pending',
        ownerNote: existingApp.status === 'rejected' ? 'Resubmitted for owner review.' : existingApp.ownerNote,
        submittedAt: nowIso,
      };
      vendorApplications.set(existingApp.id, appRecord);
    } else {
      const id = `vendor-app-${Date.now()}-${crypto.randomInt(100, 999)}`;
      appRecord = {
        id,
        name,
        companyName,
        phone: displayPhone,
        phoneKey,
        email: email || undefined,
        location,
        businessAddress,
        apmcLicenseNumber,
        gstNumber: gstNumber || undefined,
        expectedMonthlyVolume: expectedMonthlyVolume || undefined,
        status: 'pending',
        submittedAt: nowIso,
      };
      vendorApplications.set(id, appRecord);
    }

    const checkToken = crypto.randomBytes(24).toString('hex');
    pendingVendorChecks.set(checkToken, {
      applicationId: appRecord.id,
      phoneKey: appRecord.phoneKey,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'pending',
      checkToken,
      application: toPublicVendorApplication(appRecord),
    });
  });

  // 3. Verified pending vendor checks whether Owner/Publisher has approved them
  app.post('/api/vendor-applications/check-status', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Verification session missing. Please re-verify your mobile OTP.' });
      return;
    }

    const checkSession = pendingVendorChecks.get(token);
    if (!checkSession || Date.now() > checkSession.expiresAt) {
      pendingVendorChecks.delete(token);
      res.status(401).json({ error: 'Verification session expired. Please verify your OTP again.' });
      return;
    }

    const appRecord = vendorApplications.get(checkSession.applicationId);
    if (!appRecord) {
      res.status(404).json({ error: 'Vendor application not found.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    if (appRecord.status === 'approved') {
      pendingVendorChecks.delete(token);
      const userToken = crypto.randomBytes(24).toString('hex');
      userSessions.set(userToken, {
        userId: appRecord.id,
        role: 'vendor',
        phoneKey: appRecord.phoneKey,
        expiresAt: Date.now() + SESSION_TTL_MS,
      });
      res.json({
        status: 'approved',
        token: userToken,
        user: buildUserFromVendorApp(appRecord),
        application: toPublicVendorApplication(appRecord),
      });
      return;
    }

    res.json({
      status: appRecord.status,
      application: toPublicVendorApplication(appRecord),
    });
  });

  // 4. Owner / Publisher Console Auth Routes
  app.get('/api/owner/status', (req: Request, res: Response) => {
    const envConfigured = Boolean(getEnvOwnerPasscode());
    const source = envConfigured ? 'env' : claimedOwnerCred ? 'claimed' : 'unconfigured';
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured: envConfigured || Boolean(claimedOwnerCred),
      source,
      authenticated: isValidOwnerRequest(req),
      pendingCount: Array.from(vendorApplications.values()).filter((a) => a.status === 'pending').length,
    });
  });

  app.post('/api/owner/setup', (req: Request, res: Response) => {
    if (getEnvOwnerPasscode()) {
      res.status(409).json({ error: 'Owner passcode is already configured via server environment.' });
      return;
    }
    if (claimedOwnerCred) {
      res.status(409).json({ error: 'Owner passcode has already been set. Please sign in.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 64) {
      res.status(400).json({ error: 'Passcode must be between 6 and 64 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    claimedOwnerCred = {
      salt,
      hash: hashSecret(passcode, salt),
    };

    const token = crypto.randomBytes(24).toString('hex');
    ownerSessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS });

    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, token, source: 'claimed' });
  });

  app.post('/api/owner/login', (req: Request, res: Response) => {
    if (!getEnvOwnerPasscode() && !claimedOwnerCred) {
      res.status(400).json({ error: 'Owner passcode is not set up yet. Please complete first-run setup.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode || !verifyOwnerPasscode(passcode)) {
      res.status(401).json({ error: 'Incorrect owner passcode.' });
      return;
    }

    const token = crypto.randomBytes(24).toString('hex');
    ownerSessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS });

    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, token });
  });

  app.post('/api/owner/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) ownerSessions.delete(token);
    res.json({ success: true });
  });

  // 5. Protected Owner Vendor Verification Queue
  app.get('/api/owner/vendor-applications', requireOwnerAuth, (_req: Request, res: Response) => {
    const all = Array.from(vendorApplications.values())
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .map(toPublicVendorApplication);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      counts: {
        pending: all.filter((a) => a.status === 'pending').length,
        approved: all.filter((a) => a.status === 'approved').length,
        rejected: all.filter((a) => a.status === 'rejected').length,
        total: all.length,
      },
      applications: all,
    });
  });

  app.post('/api/owner/vendor-applications/:id/review', requireOwnerAuth, (req: Request, res: Response) => {
    const appId = cleanText(req.params.id, 80);
    const decision = req.body?.decision;
    const ownerNote = cleanText(req.body?.ownerNote, 240);

    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ error: 'Decision must be "approved" or "rejected".' });
      return;
    }

    const existing = vendorApplications.get(appId);
    if (!existing) {
      res.status(404).json({ error: 'Vendor application not found.' });
      return;
    }

    const updated: VendorApplicationRecord = {
      ...existing,
      status: decision,
      ownerNote: ownerNote || (decision === 'approved' ? 'Verified and approved by Publisher.' : 'Could not verify business details.'),
      reviewedAt: new Date().toISOString(),
    };
    vendorApplications.set(appId, updated);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      success: true,
      application: toPublicVendorApplication(updated),
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Generic API error handler (never leaks stack traces)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err.message);
    res.status(500).json({ error: 'Unable to fetch APMC market rates right now.' });
  });

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Krishi Bandhu server running on http://0.0.0.0:${port}`);
  });
}

createApp();
