import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";

export type Kind = "success" | "business" | "system";
export type Vendor = "CEN" | "Ciena";

export type LoadedEvent = {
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

export type VendorLoadResult = {
  configured: boolean;
  filesLoaded: number;
  events: LoadedEvent[];
};

const MONTH_MAP: Record<string, string> = {
  jan: "01", january: "01", "01": "01", "1": "01",
  feb: "02", february: "02", "02": "02", "2": "02",
  mar: "03", march: "03", "03": "03", "3": "03",
  apr: "04", april: "04", "04": "04", "4": "04",
  may: "05", "05": "05", "5": "05",
  jun: "06", june: "06", "06": "06", "6": "06",
  jul: "07", july: "07", "07": "07", "7": "07",
  aug: "08", august: "08", "08": "08", "8": "08",
  sep: "09", sept: "09", september: "09", "09": "09", "9": "09",
  oct: "10", october: "10", "10": "10",
  nov: "11", november: "11", "11": "11",
  dec: "12", december: "12", "12": "12",
};

const norm = (value: unknown) => String(value ?? "").trim();
const key = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

const find = (row: Record<string, unknown>, choices: string[]) => {
  const indexed = new Map(Object.entries(row).map(([k, v]) => [key(k), v]));
  for (const choice of choices) if (indexed.has(key(choice))) return indexed.get(key(choice));
  return "";
};

export function classify(status: string): Kind {
  const s = status.toLowerCase();
  if (s.includes("completed") || s === "success") return "success";
  if (
    ["unable to find", "unable to login", "not able to", "mapping", "connection", "router", "system", "timeout"].some((v) =>
      s.includes(v)
    )
  ) {
    return "system";
  }
  return "business";
}

function isSupportedSpreadsheet(name: string) {
  const lower = name.toLowerCase();
  if (name.startsWith("~$")) return false;
  return lower.endsWith(".csv") || lower.endsWith(".xlsx") || lower.endsWith(".xls");
}

function parseMonthToken(token: string): string | null {
  return MONTH_MAP[token.trim().toLowerCase()] ?? null;
}

function inferYearMonthFromFile(filePath: string, vendor: Vendor): string | null {
  const parts = filePath.split(/[\\/]/).filter(Boolean);
  const fileName = parts[parts.length - 1] ?? "";
  const stem = fileName.replace(/\.(csv|xlsx|xls)$/i, "");

  if (vendor === "Ciena") {
    // Expected: .../2026/MonthlyStatus_Nov_2026(.xlsx|.csv)
    const match = stem.match(/monthlystatus[_-]([a-z0-9]+)[_-](\d{4})/i);
    if (match) {
      const mm = parseMonthToken(match[1]);
      if (mm) return `${match[2]}-${mm}`;
    }
  }

  // Expected CEN: .../2026/Nov/Monthly_status.csv (or generic .../<YYYY>/<Month>/<file>)
  for (let i = parts.length - 2; i >= 1; i--) {
    const mm = parseMonthToken(parts[i]);
    const yyyy = parts[i - 1];
    if (mm && /^\d{4}$/.test(yyyy)) {
      return `${yyyy}-${mm}`;
    }
  }
  return null;
}

function readEventsFromFile(
  filePath: string,
  vendor: Vendor,
  worksheetName?: string
): LoadedEvent[] {
  const workbook = XLSX.readFile(filePath, { cellDates: true });
  const sheetName = worksheetName?.trim() || workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`${vendor} worksheet "${sheetName}" was not found in ${filePath}.`);
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  const fallbackYm = inferYearMonthFromFile(filePath, vendor);
  const idSlug = fallbackYm ?? path.basename(filePath, path.extname(filePath)).replace(/[^a-zA-Z0-9_-]/g, "");

  return rows
    .map((row, index) => {
      const rawDate = find(row, ["StartTime", "Timestamp", "DateTime", "Date & Time", "Date"]);
      const dateValue = rawDate instanceof Date ? rawDate : new Date(norm(rawDate));
      const validDate = norm(rawDate) !== "" && !Number.isNaN(dateValue.getTime());
      const status = norm(find(row, ["Status", "ActivityStatus", "Outcome"]));
      const plan = norm(find(row, ["Plan ID", "PlanID", "PlanNumber", "Plan Number"]));
      const device = norm(find(row, ["DeviceName", "Device Name", "Model", "Node"]));
      const suppliedKind = norm(find(row, ["ExceptionType", "Classification", "Exception Class"])).toLowerCase();
      const kind: Kind = suppliedKind.includes("system")
        ? "system"
        : suppliedKind.includes("business")
        ? "business"
        : classify(status);

      return {
        id:
          norm(find(row, ["Event ID", "EventID", "ID"])) ||
          `${vendor}-${idSlug}-${String(index + 1).padStart(5, "0")}`,
        vendor,
        date: validDate ? dateValue.toISOString().slice(0, 10) : fallbackYm ? `${fallbackYm}-01` : "",
        time: validDate ? dateValue.toTimeString().slice(0, 8) : "",
        plan,
        device,
        status,
        kind,
        note: norm(find(row, ["Details", "Message", "Reason", "Description"])) || status,
      };
    })
    .filter((r) => r.status);
}

function discoverCenFiles(baseDir: string): string[] {
  const files: string[] = [];
  const entries = readdirSync(baseDir, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const subPath = path.join(baseDir, entry.name);

    if (/^\d{4}$/.test(entry.name)) {
      // <base>/<YYYY>/<Month>/Monthly_status.csv
      const monthEntries = readdirSync(subPath, { withFileTypes: true });
      for (const monthDir of monthEntries) {
        if (!monthDir.isDirectory()) continue;
        const monthPath = path.join(subPath, monthDir.name);
        const monthFiles = readdirSync(monthPath, { withFileTypes: true })
          .filter((f) => f.isFile() && isSupportedSpreadsheet(f.name))
          .map((f) => f.name);
        const preferred =
          monthFiles.find((n) => n.toLowerCase() === "monthly_status.csv") ??
          monthFiles.find((n) => n.toLowerCase().startsWith("monthly_status.")) ??
          monthFiles.find((n) => n.toLowerCase() === "logs.xlsx");
        if (preferred) files.push(path.join(monthPath, preferred));
      }
    } else {
      // Fallback if pointed directly at <base>/<YYYY>: <Month>/Monthly_status.csv
      const monthFiles = readdirSync(subPath, { withFileTypes: true })
        .filter((f) => f.isFile() && isSupportedSpreadsheet(f.name))
        .map((f) => f.name);
      const preferred =
        monthFiles.find((n) => n.toLowerCase() === "monthly_status.csv") ??
        monthFiles.find((n) => n.toLowerCase().startsWith("monthly_status.")) ??
        monthFiles.find((n) => n.toLowerCase() === "logs.xlsx");
      if (preferred) files.push(path.join(subPath, preferred));
    }
  }

  return files;
}

function discoverCienaFiles(baseDir: string): string[] {
  const files: string[] = [];
  const entries = readdirSync(baseDir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(baseDir, entry.name);
    if (entry.isDirectory() && /^\d{4}$/.test(entry.name)) {
      // <base>/<YYYY>/MonthlyStatus_<Month>_<YYYY>.(xlsx|xls|csv)
      const yearFiles = readdirSync(fullPath, { withFileTypes: true });
      for (const f of yearFiles) {
        if (f.isFile() && isSupportedSpreadsheet(f.name) && f.name.toLowerCase().startsWith("monthlystatus_")) {
          files.push(path.join(fullPath, f.name));
        }
      }
    } else if (entry.isFile() && isSupportedSpreadsheet(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

export function loadVendorFromPath(
  vendor: Vendor,
  configuredPath: string | undefined,
  worksheetName?: string
): VendorLoadResult {
  const target = configuredPath?.trim();
  if (!target) return { configured: false, filesLoaded: 0, events: [] };
  if (!existsSync(target)) {
    throw new Error(`${vendor} path not found at configured location: ${target}`);
  }

  const stat = statSync(target);
  const files = stat.isDirectory()
    ? vendor === "CEN"
      ? discoverCenFiles(target)
      : discoverCienaFiles(target)
    : [target];

  const events = files.flatMap((file) => readEventsFromFile(file, vendor, worksheetName));
  events.sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));

  return {
    configured: true,
    filesLoaded: files.length,
    events,
  };
}

export function loadAllVendorEvents(env: NodeJS.ProcessEnv = process.env) {
  const cenPath = env.CEN_MONTHLY_DIR?.trim() || env.CEN_WORKBOOK_PATH?.trim();
  const cienaPath = env.CIENA_MONTHLY_DIR?.trim() || env.CIENA_WORKBOOK_PATH?.trim();

  const cen = loadVendorFromPath("CEN", cenPath, env.CEN_WORKSHEET);
  const ciena = loadVendorFromPath("Ciena", cienaPath, env.CIENA_WORKSHEET);

  const events = [...cen.events, ...ciena.events].sort((a, b) =>
    `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`)
  );

  return {
    configured: cen.configured || ciena.configured,
    events,
    sources: {
      cenFiles: cen.filesLoaded,
      cienaFiles: ciena.filesLoaded,
    },
  };
}
