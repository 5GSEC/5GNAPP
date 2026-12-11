import { describe, expect, it } from "vitest";

import { computeTrend, serviceState, toPoints, toServiceRows, valueRange } from "../status/status";

describe("toServiceRows", () => {
  it("shows status and age, or Inactive when not running", () => {
    expect(
      toServiceRows({
        "MobieXpert xApp": "mobiexpert;1/1;Running;0;1d",
        "MobiWatch xApp": "",
      }),
    ).toEqual([
      { id: 0, service: "MobieXpert xApp", status: "Running (1d)" },
      { id: 1, service: "MobiWatch xApp", status: "Inactive" },
    ]);
    expect(toServiceRows(undefined)).toEqual([]);
  });

  it("shows Docker container states and leaves out an unknown age", () => {
    expect(
      toServiceRows({
        "MobiFlow Agent": "mobiflow-agent;0/1;Exited (137);0;5m",
        Other: ";;Unreachable;;",
      }),
    ).toEqual([
      { id: 0, service: "MobiFlow Agent", status: "Exited (137) (5m)" },
      { id: 1, service: "Other", status: "Unreachable" },
    ]);
  });

  it("classifies pod states", () => {
    expect(serviceState("Running (1d)")).toBe("running");
    expect(serviceState("ContainerCreating (2s)")).toBe("pending");
    expect(serviceState("Terminating (5s)")).toBe("pending");
    expect(serviceState("Inactive")).toBe("inactive");
    expect(serviceState("CrashLoopBackOff (1m)")).toBe("unknown");
    expect(serviceState("Exited (137) (5m)")).toBe("inactive");
    expect(serviceState("Starting (3s)")).toBe("pending");
    expect(serviceState("Unreachable")).toBe("unknown");
  });
});

describe("metrics", () => {
  it("converts series keyed by timestamp", () => {
    expect(toPoints({ 100: 1, 110: 3 })).toEqual([
      { ts: 100, val: 1 },
      { ts: 110, val: 3 },
    ]);
  });

  it("compares against the last value that differs", () => {
    expect(computeTrend([])).toEqual({ direction: "flat", percent: 0 });
    expect(computeTrend([5, 5, 5])).toEqual({ direction: "flat", percent: 0 });
    expect(computeTrend([4, 5, 5, 5])).toEqual({ direction: "up", percent: 25 });
    expect(computeTrend([10, 4, 4])).toEqual({ direction: "down", percent: 60 });
    expect(computeTrend([0, 3])).toEqual({ direction: "up", percent: 100 });
  });

  it("pads the value range, centering a flat zero line", () => {
    expect(valueRange([])).toBeUndefined();
    expect(valueRange([0, 0])).toEqual({ min: -0.5, max: 0.5 });
    expect(valueRange([10, 20])).toEqual({ min: 9, max: 22 });
  });
});
