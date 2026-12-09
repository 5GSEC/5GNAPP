import { describe, expect, it } from "vitest";

import { toComplianceTable } from "../compliance";

describe("toComplianceTable", () => {
  it("uses the first row as headers and trims cells", () => {
    const { columns, rows } = toComplianceTable({
      data: [
        ["Category ", "Requirement", "SE-RAN Solutions"],
        ["Crypto", " TLS ", "MobieXpert"],
        ["Auth"],
      ],
    });
    expect(columns).toEqual([
      { field: "col0", header: "Category", flex: 1, checked: false },
      { field: "col1", header: "Requirement", flex: 2, checked: false },
      { field: "col2", header: "SE-RAN Solutions", flex: 2, checked: true },
    ]);
    expect(rows).toEqual([
      { id: 0, col0: "Crypto", col1: "TLS", col2: "MobieXpert" },
      { id: 1, col0: "Auth", col1: "", col2: "" },
    ]);
  });

  it("handles no data", () => {
    expect(toComplianceTable(undefined)).toEqual({ columns: [], rows: [] });
    expect(toComplianceTable({ data: [] })).toEqual({ columns: [], rows: [] });
  });
});
