import type { ReactNode } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ColorModeProvider } from "../../../contexts/ColorModeContext";
import { AnalysisProvider } from "../analysis/AnalysisProvider";
import IssuesPage from "../IssuesPage";

// jsdom has no layout: render all grid rows so the Insight buttons exist.
vi.mock("@mui/x-data-grid", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@mui/x-data-grid")>();
  const DataGrid = (props: React.ComponentProps<typeof mod.DataGrid>) => (
    <mod.DataGrid {...props} disableVirtualization />
  );
  return { ...mod, DataGrid };
});

const EVENTS = {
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
    source: "MobiWatch_lstm",
    name: "Bidding Down",
    cellID: "20000",
    ueID: "8",
    timestamp: "1700000100",
    severity: "Warning",
    description: "Cipher downgrade",
    active: false,
  },
};

let resumeCalls: Array<Record<string, unknown>>;

function Providers({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={client}>
      <ColorModeProvider>
        <AnalysisProvider>{children}</AnalysisProvider>
      </ColorModeProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  resumeCalls = [];
  const resumeReplies = [
    { interrupted: true, interrupt_prompt: "Reboot the RAN?" },
    { outcome: "Config applied successfully" },
  ];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;
      const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
      if (path === "/fetchSdlEventData") return reply(EVENTS);
      if (path === "/mobillm/security_analysis") {
        return reply({
          output: "**Threat summary**: RRC flooding from UE 7.",
          thread_id: "t1",
          interrupted: true,
          interrupt_prompt: "Review the proposed config.",
          original_config: "max_ue=100",
          updated_config: { max_ue: 10 },
        });
      }
      if (path === "/mobillm/sendLLMResumeCommand") {
        resumeCalls.push(JSON.parse(String(init?.body)));
        return reply(resumeReplies.shift());
      }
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

describe("IssuesPage", () => {
  it("lists events and filters them with search", async () => {
    const user = userEvent.setup();
    render(<IssuesPage />, { wrapper: Providers });

    expect(await screen.findByText("Blind DoS")).toBeInTheDocument();
    expect(screen.getByText("Bidding Down")).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "search events" }), "downgrade");
    await waitFor(() => expect(screen.queryByText("Blind DoS")).not.toBeInTheDocument());
    expect(screen.getByText("Bidding Down")).toBeInTheDocument();
  });

  it("runs the insight → review → approve and reboot flow", async () => {
    const user = userEvent.setup();
    render(<IssuesPage />, { wrapper: Providers });

    // Open MobiLLM Insight for the first event.
    await screen.findByText("Blind DoS");
    await user.click(screen.getAllByRole("button", { name: /MobiLLM Insight/ })[0]);
    expect(await screen.findByText(/RRC flooding from UE 7/)).toBeInTheDocument();

    // Review the proposed config: the editor starts with the agent's proposal.
    await user.click(screen.getByRole("button", { name: "Review Actions" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Review the proposed config.")).toBeInTheDocument();
    const editor = within(dialog).getByRole("textbox", { name: "Updated RAN Config" });
    expect(editor).toHaveValue('{\n  "max_ue": 10\n}');

    // Edit, then approve with reboot.
    await user.clear(editor);
    await user.type(editor, "max_ue=20");
    await user.click(within(dialog).getByRole("button", { name: "Approve and Reboot RAN" }));

    expect(await within(dialog).findByText("Config applied successfully")).toBeInTheDocument();
    expect(resumeCalls).toEqual([
      { type: "edit", config_data: "max_ue=20", thread_id: "t1" },
      { type: "accept", thread_id: "t1" },
    ]);
  });
});
