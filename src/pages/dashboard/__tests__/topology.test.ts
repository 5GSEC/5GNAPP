import { describe, expect, it } from "vitest";

import type { NetworkEvent, UserEquipment } from "../../../api";
import {
  bsStatusLabel,
  everyOtherDegree,
  formatField,
  highestSeverity,
  summarizeEvents,
  ueLastUpdate,
  ueStateLabel,
} from "../topology/topology";

const ev = (severity: string, extra: Partial<NetworkEvent> = {}) =>
  ({ id: 1, severity, ueID: "1", cellID: "20000", active: true, ...extra }) as NetworkEvent;

describe("everyOtherDegree", () => {
  it("alternates either side of 0°", () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => everyOtherDegree(i, 6))).toEqual([
      0, 300, 60, 240, 120, 180,
    ]);
    expect([0, 1, 2, 3].map((i) => everyOtherDegree(i, 4))).toEqual([0, 270, 90, 180]);
  });
});

describe("formatField", () => {
  it("decodes known codes and shows N/A for empty values", () => {
    expect(formatField("rrc_cipher_alg", "2")).toBe("128-NEA2");
    expect(formatField("nas_integrity_alg", "0")).toBe("5G-IA0");
    expect(formatField("rrc_state", "2")).toBe("RRC_Connected");
    expect(formatField("rnti", "4601")).toBe("4601");
    expect(formatField("rnti", "")).toBe("N/A");
    expect(formatField("msg_id", 0)).toBe("0");
  });

  it("keeps each field's previous fallback for unknown codes", () => {
    expect(formatField("rrc_cipher_alg", "9")).toBe("Unknown");
    expect(formatField("nas_cipher_alg", "9")).toBe("9");
    expect(formatField("rrc_state", "9")).toBe("9");
  });
});

describe("UE helpers", () => {
  const ue = (extra: Partial<UserEquipment>) =>
    ({ mobiflow: [], ...extra }) as unknown as UserEquipment;

  it("uses the latest MobiFlow record for the state", () => {
    expect(ueStateLabel(ue({}))).toBe("Unknown");
    expect(
      ueStateLabel(
        ue({ mobiflow: [{ rrc_state: "1" }, { rrc_state: "2" }] as UserEquipment["mobiflow"] }),
      ),
    ).toBe("RRC_Connected");
  });

  it("falls back to the first-seen time when there is no update yet", () => {
    expect(ueLastUpdate(ue({ timestamp: "100" }))).toBe("100");
    expect(ueLastUpdate(ue({ timestamp: "100", Timestamp: "200" }))).toBe("200");
  });
});

describe("bsStatusLabel", () => {
  it("maps status codes", () => {
    expect(bsStatusLabel("1")).toBe("Connected");
    expect(bsStatusLabel("2")).toBe("Disconnected");
    expect(bsStatusLabel("0")).toBe("Unknown");
    expect(bsStatusLabel("")).toBeNull();
  });
});

describe("event summaries", () => {
  it("counts events and derives health", () => {
    expect(summarizeEvents([])).toEqual({ total: 0, critical: 0, health: "healthy" });
    expect(summarizeEvents([ev("Warning")])).toMatchObject({
      total: 1,
      critical: 0,
      health: "warning",
    });
    expect(summarizeEvents([ev("Warning"), ev("Critical")])).toMatchObject({
      critical: 1,
      health: "critical",
    });
  });

  it("finds the most severe level", () => {
    expect(highestSeverity([])).toBeNull();
    expect(highestSeverity([ev("Info"), ev("Warning")])).toBe("Warning");
    expect(highestSeverity([ev("Warning"), ev("Critical"), ev("Info")])).toBe("Critical");
  });
});
