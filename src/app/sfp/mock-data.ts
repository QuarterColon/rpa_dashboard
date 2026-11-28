export type Kind = "success" | "business" | "system";
export type Vendor = "CEN" | "Ciena";

export type Event = {
  id: string;
  vendor: Vendor;
  date: string;
  time: string;
  plan: string;
  device: string;
  status: string;
  kind: Kind;
  note: string;
};

const sampleRecords: Omit<Event, "vendor">[] = [
  { id: "EV-10482", date: "2026-11-26", time: "09:42:18", plan: "CEN/AC/SFP-A/MOB/14102026/054", device: "AMD_171_901_1AC_M_CNCS540R1982", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { id: "EV-10481", date: "2026-11-26", time: "09:37:04", plan: "CEN/AC/SFP-A/MOB/13102026/014", device: "BGL_PYA_909_1AC_M_CNCS540R556", status: "SFP Absent", kind: "business", note: "Expected SFP module was not detected on the selected port." },
  { id: "EV-10480", date: "2026-11-26", time: "09:31:52", plan: "CEN/AC/SFP-A/MOB/03092026/028", device: "BGL_CDR_919_1AC_M_CNCS540R1047", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { id: "EV-10479", date: "2026-11-26", time: "09:27:39", plan: "CEN/AC/SFP-A/B2B/25092026/052", device: "LCK_LUC_918_1AC_M_JXREXXR081", status: "Invalid Input Port Number", kind: "business", note: "Port number in the plan does not match a valid device interface." },
  { id: "EV-10478", date: "2026-11-26", time: "09:16:21", plan: "MPL/TS/SFP-A/B2B/30082026/002", device: "GHT-AG-SR-TR-CR212149", status: "Unable to find card type", kind: "system", note: "SFP-10G-LR-XR missing from the device card type mapping file." },
  { id: "EV-10477", date: "2026-11-26", time: "09:04:06", plan: "CEN/AC/SFP-A/MOB/05092026/096", device: "KOL_BGH_001_1AC_T0_M_CNCS540R0652", status: "SFP Absent", kind: "business", note: "Expected SFP module was not detected on the selected port." },
  { id: "EV-10476", date: "2026-11-26", time: "08:58:43", plan: "CEN/AC/SFP-A/MOB/17072026/003", device: "KOL_PYA_901_1AC_T_CNCS540R358", status: "Not able to find the Card Type", kind: "system", note: "Device inventory lookup returned no card type for this interface." },
  { id: "EV-10475", date: "2026-11-26", time: "08:43:17", plan: "CEN/AC/SFP-A/B2B/25092026/065", device: "BGL_BCLUE-DPR-T5-CR819", status: "SFP mismatch", kind: "business", note: "Installed module differs from the type specified in the plan." },
  { id: "EV-10474", date: "2026-11-25", time: "17:48:03", plan: "CEN/AC/SFP-A/MOB/18102026/025", device: "MUM_MOR_901_1AC_M_CNCS540R014", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { id: "EV-10473", date: "2026-11-25", time: "17:32:50", plan: "CEN/AC/SFP-A/MOB/09102026/041", device: "MUM_KSR_901_1AC_M_CNCS540R153", status: "Unable to login to Router", kind: "system", note: "Connection to router failed during automated audit." },
  { id: "EV-10472", date: "2026-11-25", time: "17:25:22", plan: "CEN/AC/SFP-A/MOB/14092026/083", device: "PUN_MBL_901_1AC_M_CNCS540R042", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { id: "EV-10471", date: "2026-11-25", time: "17:11:08", plan: "CEN/AC/SFP-A/MOB/21092026/019", device: "NOD_BCLUE-RRD-T5-CR1620", status: "Invalid Input Port Number", kind: "business", note: "Port number in the plan does not match a valid device interface." },
  { id: "EV-10470", date: "2026-11-25", time: "16:56:39", plan: "CEN/AC/SFP-A/MOB/11092026/011", device: "AMD_MNC_901_1AC_M_CNCS540R039", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { id: "EV-10469", date: "2026-11-25", time: "16:41:15", plan: "CEN/AC/SFP-A/B2B/07092026/033", device: "GHT-AG-SR-TR-CR212202", status: "Not able to find Card Type", kind: "system", note: "SFP-GE-T-XR missing from the device card type mapping file." },
  { id: "EV-10468", date: "2026-11-25", time: "16:18:28", plan: "CEN/AC/SFP-A/MOB/25092026/063", device: "BGL_CDR_915_1AC_M_CNCS540R088", status: "SFP Absent", kind: "business", note: "Expected SFP module was not detected on the selected port." },
  { id: "EV-10467", date: "2026-11-24", time: "15:53:51", plan: "CEN/AC/SFP-A/MOB/18102026/026", device: "PUN_PYA_959_1AC_M_CNCS540R115", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { id: "EV-10466", date: "2026-11-24", time: "15:35:02", plan: "CEN/AC/SFP-A/B2B/16092026/008", device: "MUM_BLR_901_1AC_M_CNCS540R921", status: "Unable to login to Router", kind: "system", note: "Authentication service timed out while connecting to router." },
  { id: "EV-10465", date: "2026-11-24", time: "15:02:46", plan: "CEN/AC/SFP-A/MOB/04102026/044", device: "KOL_BGH_001_1AC_T0_M_CNCS540R652", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { id: "EV-10464", date: "2026-11-24", time: "14:44:10", plan: "CEN/AC/SFP-A/B2B/03092026/027", device: "BGL_BCLUE-DPR-T5-CR931", status: "SFP mismatch", kind: "business", note: "Installed module differs from the type specified in the plan." },
  { id: "EV-10463", date: "2026-11-24", time: "14:19:37", plan: "MPL/TS/SFP-A/B2B/22092026/001", device: "LCK_LUC_918_1AC_M_JXREXXR087", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { id: "EV-10462", date: "2026-11-23", time: "13:52:41", plan: "CEN/AC/SFP-A/MOB/12092026/037", device: "AMD_171_901_1AC_M_CNCS540R189", status: "SFP Absent", kind: "business", note: "Expected SFP module was not detected on the selected port." },
  { id: "EV-10461", date: "2026-11-23", time: "13:31:20", plan: "CEN/AC/SFP-A/MOB/28092026/013", device: "BGL_PYA_909_1AC_M_CNCS540R559", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { id: "EV-10460", date: "2026-11-23", time: "13:04:58", plan: "CEN/AC/SFP-A/MOB/15092026/022", device: "MUM_KSR_901_1AC_M_CNCS540R169", status: "Unable to login to Router", kind: "system", note: "Connection refused by router at 100.64.163.157." },
  { id: "EV-10459", date: "2026-11-23", time: "12:40:15", plan: "CEN/AC/SFP-A/MOB/02102026/049", device: "PUN_MBL_901_1AC_M_CNCS540R041", status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
];

const cienaSampleRecords: Event[] = sampleRecords.slice(0, 12).map((event, index) => ({
  ...event,
  id: `CI-${String(2201 + index)}`,
  vendor: "Ciena",
  plan: event.plan.replace("CEN/AC/SFP-A", "PTN/AC/SFP-AMP"),
  device: event.device.replace("CNCS540", "CIENA6500"),
}));

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type OutcomeTemplate = {
  status: string;
  kind: Kind;
  note: string;
};

const OUTCOMES: OutcomeTemplate[] = [
  { status: "Activity Completed", kind: "success", note: "Audit activity completed successfully." },
  { status: "SFP Absent", kind: "business", note: "Expected SFP module was not detected on the selected port." },
  { status: "SFP mismatch", kind: "business", note: "Installed module differs from the type specified in the plan." },
  { status: "Invalid Input Port Number", kind: "business", note: "Port number in the plan does not match a valid device interface." },
  { status: "Unable to find card type", kind: "system", note: "SFP-10G-LR-XR missing from the device card type mapping file." },
  { status: "Not able to find the Card Type", kind: "system", note: "Device inventory lookup returned no card type for this interface." },
  { status: "Unable to login to Router", kind: "system", note: "Authentication service timed out while connecting to router." },
];

const CEN_DEVICES = [
  "AMD_171_901_1AC_M_CNCS540R1982",
  "BGL_PYA_909_1AC_M_CNCS540R556",
  "BGL_CDR_919_1AC_M_CNCS540R1047",
  "LCK_LUC_918_1AC_M_JXREXXR081",
  "GHT-AG-SR-TR-CR212149",
  "KOL_BGH_001_1AC_T0_M_CNCS540R0652",
  "KOL_PYA_901_1AC_T_CNCS540R358",
  "BGL_BCLUE-DPR-T5-CR819",
  "MUM_MOR_901_1AC_M_CNCS540R014",
  "MUM_KSR_901_1AC_M_CNCS540R153",
  "PUN_MBL_901_1AC_M_CNCS540R042",
  "NOD_BCLUE-RRD-T5-CR1620",
  "AMD_MNC_901_1AC_M_CNCS540R039",
  "GHT-AG-SR-TR-CR212202",
  "MUM_BLR_901_1AC_M_CNCS540R921",
];

const CIENA_DEVICES = [
  "AMD_171_901_1AC_M_CIENA6500R1982",
  "BGL_PYA_909_1AC_M_CIENA6500R556",
  "BGL_CDR_919_1AC_M_CIENA6500R1047",
  "MUM_MOR_901_1AC_M_CIENA6500R014",
  "MUM_KSR_901_1AC_M_CIENA6500R153",
  "PUN_MBL_901_1AC_M_CIENA6500R042",
  "KOL_BGH_001_1AC_T0_M_CIENA6500R652",
  "BGL_BCLUE-DPR-T5-CIENA819",
  "DEL_NZM_402_1AC_M_CIENA6500R214",
  "HYD_Hitech_108_1AC_M_CIENA6500R309",
];

const CEN_PLAN_PREFIXES = ["CEN/AC/SFP-A/MOB", "CEN/AC/SFP-A/B2B", "MPL/TS/SFP-A/B2B"];
const CIENA_PLAN_PREFIXES = ["PTN/AC/SFP-AMP/MOB", "PTN/AC/SFP-AMP/B2B", "PTN/TS/SFP-AMP/B2B"];

// Operational hours weighted toward business hours (08:00 - 18:00)
const HOUR_POOL = [6, 7, 8, 8, 9, 9, 9, 10, 10, 11, 11, 12, 13, 13, 14, 14, 15, 15, 16, 16, 17, 17, 18, 19, 20, 22];

// Monthly outcome weights: [Completed, SFP Absent, SFP mismatch, Invalid Port, Card type, Card Type inv, Router login]
const MONTHLY_WEIGHTS: Record<string, number[]> = {
  "2026-06": [50, 18, 8, 9, 6, 4, 5],
  "2026-07": [58, 15, 7, 7, 5, 3, 5],
  "2026-08": [48, 12, 6, 6, 13, 10, 5], // Card-type mapping spike
  "2026-09": [64, 13, 6, 6, 4, 3, 4],
  "2026-10": [56, 12, 5, 5, 4, 3, 15], // Router login timeout spike
  "2026-11": [70, 11, 5, 5, 3, 2, 4],  // Improving trend in Nov
};

function pickWeightedOutcome(rand: () => number, monthKey: string, vendor: Vendor): OutcomeTemplate {
  const baseWeights = MONTHLY_WEIGHTS[monthKey] ?? MONTHLY_WEIGHTS["2026-11"];
  // Ciena has slightly higher completion rate, fewer router login issues
  const weights = vendor === "Ciena"
    ? baseWeights.map((w, i) => (i === 0 ? w + 6 : i === 6 ? Math.max(2, w - 3) : w))
    : baseWeights;
  const total = weights.reduce((sum, w) => sum + w, 0);
  let r = rand() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return OUTCOMES[i];
  }
  return OUTCOMES[0];
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/**
 * Generates a deterministic 6-month dataset (Jun 2026 - Nov 2026) across CEN and Ciena,
 * preserving the canonical recent November sample records at the top.
 */
export function generateSixMonthRecords(): Event[] {
  const rand = createSeededRandom(20261129);
  const generated: Event[] = [];
  let cenSeq = 10458;
  let cienaSeq = 2200;

  // Iterate daily from 2026-06-01 through 2026-11-22 (Nov 23-26 covered by canonical sampleRecords)
  const start = new Date("2026-06-01T00:00:00Z");
  const end = new Date("2026-11-22T00:00:00Z");

  const dates: string[] = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    dates.push(d.toISOString().slice(0, 10));
  }

  // Generate in reverse chronological order so sequence IDs descend cleanly
  for (let idx = dates.length - 1; idx >= 0; idx--) {
    const date = dates[idx];
    const monthKey = date.slice(0, 7);
    const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const cenCount = isWeekend ? (rand() > 0.4 ? 1 : 0) : 1 + Math.floor(rand() * 2);
    const cienaCount = isWeekend ? (rand() > 0.65 ? 1 : 0) : rand() > 0.35 ? 1 : 0;

    const dayPart = `${date.slice(8, 10)}${date.slice(5, 7)}${date.slice(0, 4)}`;

    for (let i = 0; i < cenCount; i++) {
      const outcome = pickWeightedOutcome(rand, monthKey, "CEN");
      const device = CEN_DEVICES[Math.floor(rand() * CEN_DEVICES.length)];
      const prefix = CEN_PLAN_PREFIXES[Math.floor(rand() * CEN_PLAN_PREFIXES.length)];
      const hour = HOUR_POOL[Math.floor(rand() * HOUR_POOL.length)];
      const min = Math.floor(rand() * 60);
      const sec = Math.floor(rand() * 60);
      const planSeq = String(1 + Math.floor(rand() * 98)).padStart(3, "0");

      generated.push({
        id: `EV-${cenSeq--}`,
        vendor: "CEN",
        date,
        time: `${pad2(hour)}:${pad2(min)}:${pad2(sec)}`,
        plan: `${prefix}/${dayPart}/${planSeq}`,
        device,
        status: outcome.status,
        kind: outcome.kind,
        note: outcome.note,
      });
    }

    for (let i = 0; i < cienaCount; i++) {
      const outcome = pickWeightedOutcome(rand, monthKey, "Ciena");
      const device = CIENA_DEVICES[Math.floor(rand() * CIENA_DEVICES.length)];
      const prefix = CIENA_PLAN_PREFIXES[Math.floor(rand() * CIENA_PLAN_PREFIXES.length)];
      const hour = HOUR_POOL[Math.floor(rand() * HOUR_POOL.length)];
      const min = Math.floor(rand() * 60);
      const sec = Math.floor(rand() * 60);
      const planSeq = String(1 + Math.floor(rand() * 98)).padStart(3, "0");

      generated.push({
        id: `CI-${cienaSeq--}`,
        vendor: "Ciena",
        date,
        time: `${pad2(hour)}:${pad2(min)}:${pad2(sec)}`,
        plan: `${prefix}/${dayPart}/${planSeq}`,
        device,
        status: outcome.status,
        kind: outcome.kind,
        note: outcome.note,
      });
    }
  }

  const canonicalCen: Event[] = sampleRecords.map((event) => ({ ...event, vendor: "CEN" }));
  return [...canonicalCen, ...cienaSampleRecords, ...generated].sort((a, b) =>
    `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`)
  );
}

export const initialRecords: Event[] = generateSixMonthRecords();
