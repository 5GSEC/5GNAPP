import type { ReactNode } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ColorModeProvider } from "../../../theme/ColorModeContext";
import DashboardPage from "../DashboardPage";

// jsdom has no layout: render all grid rows so the action buttons exist.
vi.mock("@mui/x-data-grid", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@mui/x-data-grid")>();
  const DataGrid = (props: React.ComponentProps<typeof mod.DataGrid>) => (
    <mod.DataGrid {...props} disableVirtualization />
  );
  return { ...mod, DataGrid };
});

const BACKEND: Record<string, unknown> = {
  "/fetchSdlData": {
    20000: {
      mcc: "001",
      mnc: "01",
      tac: "1",
      report_period: "1000",
      status: "1",
      timestamp: "1700000000",
      ue: {
        7: {
          gnb_cu_ue_f1ap_id: "3",
          rnti: "4601",
          s_tmsi: "1",
          mobile_id: "001010000000007",
          rrc_cipher_alg: "2",
          rrc_integrity_alg: "2",
          nas_cipher_alg: "0",
          nas_integrity_alg: "2",
          timestamp: "1700000000",
          mobiflow: [
            {
              msg_id: 1,
              rrc_msg: "RRCSetupRequest",
              nas_msg: "",
              rrc_state: "2",
              nas_state: "0",
              rrc_sec_state: "0",
            },
          ],
          event: {},
        },
      },
    },
  },
  "/fetchSdlEventData": {
    1: {
      id: 1,
      source: "MobieXpert",
      name: "Null Cipher",
      cellID: "20000",
      ueID: "7",
      timestamp: "1700000000",
      severity: "Critical",
      description: "UE uses null cipher",
      active: true,
    },
  },
  "/fetchTimeSeriesData": {
    active_bs: { 1700000000: 1 },
    active_ue: { 1700000000: 1 },
    critical_event: { 1700000000: 0, 1700000010: 1 },
    total_event: { 1700000000: 1 },
  },
  "/fetchServiceStatus": { "MobieXpert xApp": "mobiexpert;1/1;Running;0;1d", "MobiWatch xApp": "" },
};

let posts: Array<{ path: string; body: unknown }>;
let deployFails: boolean;

function Providers({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={client}>
      <ColorModeProvider>{children}</ColorModeProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  posts = [];
  deployFails = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;
      const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
      if (init?.method === "POST") {
        posts.push({ path, body: JSON.parse(String(init.body)) });
        return deployFails
          ? reply({ error: "helm install failed" }, 500)
          : reply({ message: "ok" });
      }
      if (path in BACKEND) return reply(BACKEND[path]);
      throw new Error(`unexpected request ${path}`);
    }),
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("DashboardPage", () => {
  it("shows services, metrics and the base station table", async () => {
    render(<DashboardPage />, { wrapper: Providers });

    expect(await screen.findByText("MobieXpert xApp")).toBeInTheDocument();
    expect(screen.getByText("Running (1d)")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(await screen.findByText(/BS ID: 20000/)).toBeInTheDocument();
    expect(screen.getByText("UEs: 1")).toBeInTheDocument();
    // Critical Events went 0 → 1.
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("opens UE details and events from the table", async () => {
    const user = userEvent.setup();
    render(<DashboardPage />, { wrapper: Providers });

    await user.click(await screen.findByText(/BS ID: 20000/));
    expect(await screen.findByText("UE ID: 7")).toBeInTheDocument();
    expect(screen.getByText("IMSI: 001010000000007")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Details" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("UE Metadata: 7")).toBeInTheDocument();
    expect(within(dialog).getByText("128-NEA2")).toBeInTheDocument();
    expect(within(dialog).getByText("RRC_Connected")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Close UE metadata" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Events" }));
    expect(await screen.findByText("UE Events: 7")).toBeInTheDocument();
    expect(screen.getByText("Null Cipher")).toBeInTheDocument();
    expect(screen.getByText("UE uses null cipher")).toBeInTheDocument();
  });

  it("switches to the icon view and opens UE details from an icon", async () => {
    const user = userEvent.setup();
    render(<DashboardPage />, { wrapper: Providers });

    await screen.findByText(/BS ID: 20000/);
    await user.click(screen.getByRole("button", { name: "Icon View" }));
    expect(await screen.findByTestId("bs-20000")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "UE 7" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("UE Metadata: 7")).toBeInTheDocument();
  });

  it("deploys an xApp and reports the result", async () => {
    const user = userEvent.setup();
    render(<DashboardPage />, { wrapper: Providers });

    await screen.findByText("MobieXpert xApp");
    await user.click(screen.getAllByRole("button", { name: "Deploy" })[0]);

    expect(await screen.findByText("Deploy of MobieXpert xApp finished!")).toBeInTheDocument();
    expect(posts).toEqual([{ path: "/deployXapp", body: { xapp_name: "MobieXpert xApp" } }]);
  });

  it("shows the backend's error when an action fails", async () => {
    deployFails = true;
    const user = userEvent.setup();
    render(<DashboardPage />, { wrapper: Providers });

    await screen.findByText("MobieXpert xApp");
    await user.click(screen.getAllByRole("button", { name: "Stop" })[0]);

    expect(
      await screen.findByText("Undeploy of MobieXpert xApp failed: helm install failed"),
    ).toBeInTheDocument();
  });
});
