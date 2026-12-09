import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// jsdom has no layout, so the Data Grid's virtualization would render zero rows
// and cell renderers would never run. Render every row instead.
vi.mock("@mui/x-data-grid", async (importOriginal) => {
  const mod = await importOriginal();
  const DataGrid = (props) => <mod.DataGrid {...props} disableVirtualization />;
  return { ...mod, DataGrid };
});

import AppRoutes from "../routes";
import { ColorModeProvider } from "../theme/ColorModeContext";
import { AnalysisProvider } from "../pages/issues/analysis/AnalysisProvider";
import { BsIconProvider } from "../pages/dashboard/topology/BaseStation";

// Minimal backend responses: one base station with one UE and one event.
const BACKEND = {
  "/fetchSdlData": {
    20000: {
      mcc: "001",
      mnc: "01",
      tac: "1",
      report_period: "1000",
      status: "1",
      timestamp: "1700000000",
      ue: {
        1: {
          rnti: "1",
          s_tmsi: "1",
          mobile_id: "1",
          timestamp: "1700000000",
          mobiflow: [],
          event: {},
        },
      },
    },
  },
  "/fetchSdlEventData": {
    1: {
      id: 1,
      source: "MobieXpert",
      name: "Blind DoS",
      cellID: "20000",
      ueID: "1",
      timestamp: "1700000000",
      severity: "Critical",
      description: "test",
      active: true,
    },
  },
  "/fetchTimeSeriesData": {
    active_bs: { 1700000000: 1 },
    active_ue: { 1700000000: 1 },
    critical_event: { 1700000000: 1 },
    total_event: { 1700000000: 1 },
  },
  "/fetchServiceStatus": { "MobieXpert xApp": "mobiexpert;1/1;Running;0;1d" },
  "/getComplianceData": {
    data: [
      ["Requirement", "Status"],
      ["TLS", "Pass"],
    ],
  },
  "/llm/config": { api_key: null, model: null },
  "/api/mobieexpert/rules": "rule A",
};

// Each page waits for text that only appears once backend data has rendered,
// so cell renderers and data-driven components actually run.
const PAGES = [
  ["/dashboard", /^MobieXpert xApp$/],
  ["/issues", /Blind DoS/],
  ["/compliance", /^TLS$/],
  ["/xapps/mobiexpert", /MobieXpert/i],
  ["/xapps/mobillm", /MobiLLM/i],
  ["/settings", /./],
  ["/profile", /./],
];

function renderAt(path) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ColorModeProvider>
        <AnalysisProvider>
          <BsIconProvider>
            <MemoryRouter initialEntries={[path]}>
              <AppRoutes />
            </MemoryRouter>
          </BsIconProvider>
        </AnalysisProvider>
      </ColorModeProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => {
      const body = BACKEND[new URL(url).pathname] ?? {};
      const text = typeof body === "string" ? body : JSON.stringify(body);
      return new Response(text, { status: 200 });
    }),
  );
  // jsdom lacks these browser APIs used by MUI X / charts.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe.each(["light", "dark"])("pages render in %s mode", (mode) => {
  it.each(PAGES)("%s", async (path, text) => {
    localStorage.setItem("5gnapp_color_mode", mode);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});

    renderAt(path);

    // Lazy pages resolve, then the page content appears.
    await waitFor(() => expect(screen.getAllByText(text).length).toBeGreaterThan(0), {
      timeout: 5000,
    });
    const crashes = errors.mock.calls.filter(([msg]) =>
      String(msg).match(/is not defined|Cannot read properties|The above error occurred/),
    );
    expect(crashes).toEqual([]);
    errors.mockRestore();
  });
});
