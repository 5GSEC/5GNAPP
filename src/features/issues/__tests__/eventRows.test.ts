import { describe, expect, it } from "vitest";

import type { EventData } from "../../../api";
import {
  buildAnalysisPrompt,
  configToText,
  filterRows,
  outcomeKind,
  toEventRows,
} from "../eventRows";

const EVENTS: EventData = {
  "1": {
    id: 1,
    source: "MobieXpert",
    name: "Blind DoS",
    cellID: "20000",
    ueID: "7",
    timestamp: "1700000000",
    severity: "Critical",
    description: "RRC flood",
    active: true,
  },
  "2": {
    id: 2,
    source: "",
    name: "",
    cellID: "20001",
    ueID: "8",
    timestamp: "",
    severity: "",
    description: "",
    active: false,
  },
};

describe("toEventRows", () => {
  it("maps events and fills defaults for missing fields", () => {
    const [first, second] = toEventRows(EVENTS);
    expect(first).toMatchObject({ id: 1, name: "Blind DoS", severity: "Critical", active: true });
    expect(first.time).toBe(new Date(1700000000 * 1000).toString());
    expect(second).toMatchObject({
      source: "Unknown",
      name: "Unknown",
      time: "N/A",
      severity: "Medium",
      description: "No description available",
      active: false,
    });
  });

  it("handles no data yet", () => {
    expect(toEventRows(undefined)).toEqual([]);
  });
});

describe("filterRows", () => {
  const rows = toEventRows(EVENTS);

  it("matches any visible column, case-insensitively", () => {
    expect(filterRows(rows, "blind").map((r) => r.id)).toEqual([1]);
    expect(filterRows(rows, "20001").map((r) => r.id)).toEqual([2]);
    expect(filterRows(rows, "CRITICAL").map((r) => r.id)).toEqual([1]);
  });

  it("returns everything for an empty query and tolerates missing values", () => {
    expect(filterRows(rows, "  ")).toHaveLength(2);
    const sparse = [{ ...rows[0], cellID: undefined as unknown as string }];
    expect(() => filterRows(sparse, "x")).not.toThrow();
  });
});

describe("helpers", () => {
  it("builds the analysis prompt from the row", () => {
    const prompt = buildAnalysisPrompt(toEventRows(EVENTS)[0]);
    expect(prompt).toContain("- Name: Blind DoS");
    expect(prompt).toContain("- Cell ID: 20000");
  });

  it("renders config payloads as text", () => {
    expect(configToText({ a: 1 })).toBe('{\n  "a": 1\n}');
    expect(configToText("x=1")).toBe("x=1");
    expect(configToText(undefined)).toBe("");
  });

  it("classifies action outcomes", () => {
    expect(outcomeKind("Error: failed to apply")).toBe("error");
    expect(outcomeKind("Config applied successfully")).toBe("success");
    expect(outcomeKind("Action approved")).toBe("success");
    expect(outcomeKind("Changes were rejected")).toBe("info");
  });
});
