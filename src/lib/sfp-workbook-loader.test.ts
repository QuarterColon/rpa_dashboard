import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import * as XLSX from "xlsx";
import { afterEach, describe, expect, it } from "vitest";
import { loadVendorFromPath } from "./sfp-workbook-loader";

const tempDirs: string[] = [];

function makeTempDir() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "sfp-loader-test-"));
  tempDirs.push(dir);
  return dir;
}

function writeExcelFile(filePath: string, rows: Record<string, unknown>[]) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
  XLSX.writeFile(wb, filePath);
}

afterEach(() => {
  while (tempDirs.length) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe("loadVendorFromPath", () => {
  it("loads CEN monthly CSV files from <base>/<YYYY>/<Month>/Monthly_status.csv", () => {
    const base = makeTempDir();
    const octDir = path.join(base, "2026", "Oct");
    const novDir = path.join(base, "2026", "Nov");
    const emptyDir = path.join(base, "2026", "Dec");
    mkdirSync(octDir, { recursive: true });
    mkdirSync(novDir, { recursive: true });
    mkdirSync(emptyDir, { recursive: true });

    writeFileSync(
      path.join(octDir, "Monthly_status.csv"),
      [
        "Event ID,StartTime,Plan ID,DeviceName,Status,Details",
        "EV-1001,2026-10-15T10:20:00,CEN/AC/SFP-A/MOB/15102026/001,MUM_KSR_901,Unable to login to Router,Timeout",
      ].join("\n"),
      "utf8"
    );

    writeFileSync(
      path.join(novDir, "Monthly_status.csv"),
      [
        "Plan ID,DeviceName,Status",
        "CEN/AC/SFP-A/MOB/18112026/002,AMD_171_901,Activity Completed",
      ].join("\n"),
      "utf8"
    );

    // Lock file should be ignored
    writeFileSync(path.join(novDir, "~$Monthly_status.csv"), "lock", "utf8");

    const result = loadVendorFromPath("CEN", base);
    expect(result.configured).toBe(true);
    expect(result.filesLoaded).toBe(2);
    expect(result.events).toHaveLength(2);

    const novEvent = result.events.find((e) => e.status === "Activity Completed");
    expect(novEvent?.date).toBe("2026-11-01");
    expect(novEvent?.kind).toBe("success");

    const octEvent = result.events.find((e) => e.id === "EV-1001");
    expect(octEvent?.kind).toBe("system");
    expect(octEvent?.date).toBe("2026-10-15");
  });

  it("loads Ciena monthly workbooks from <base>/<YYYY>/MonthlyStatus_<Month>_<YYYY>.xlsx", () => {
    const base = makeTempDir();
    const yearDir = path.join(base, "2026");
    mkdirSync(yearDir, { recursive: true });

    writeExcelFile(path.join(yearDir, "MonthlyStatus_Oct_2026.xlsx"), [
      {
        "Event ID": "CI-901",
        StartTime: "2026-10-12 14:30:00",
        "Plan ID": "PTN/AC/SFP-AMP/01",
        DeviceName: "BGL_CIENA6500",
        Status: "SFP Absent",
      },
    ]);

    writeExcelFile(path.join(yearDir, "MonthlyStatus_Nov_2026.xlsx"), [
      {
        "Plan ID": "PTN/AC/SFP-AMP/02",
        DeviceName: "MUM_CIENA6500",
        Status: "Activity Completed",
      },
    ]);

    // Excel temp lock file should be ignored
    writeFileSync(path.join(yearDir, "~$MonthlyStatus_Nov_2026.xlsx"), "lock", "utf8");

    const result = loadVendorFromPath("Ciena", base);
    expect(result.configured).toBe(true);
    expect(result.filesLoaded).toBe(2);
    expect(result.events).toHaveLength(2);
    expect(result.events.some((e) => e.id === "CI-901" && e.kind === "business")).toBe(true);
    expect(result.events.some((e) => e.date === "2026-11-01" && e.kind === "success")).toBe(true);
  });

  it("supports single-file backward compatibility", () => {
    const base = makeTempDir();
    const file = path.join(base, "single.csv");
    writeFileSync(
      file,
      "Event ID,StartTime,Plan ID,DeviceName,Status\nEV-1,2026-11-20T09:00:00,P1,D1,Activity Completed\n",
      "utf8"
    );

    const result = loadVendorFromPath("CEN", file);
    expect(result.configured).toBe(true);
    expect(result.filesLoaded).toBe(1);
    expect(result.events[0].id).toBe("EV-1");
  });
});
