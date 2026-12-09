import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders, stubBackend } from "../../../test/utils";
import MobiLLMPage from "../MobiLLMPage";

afterEach(() => vi.unstubAllGlobals());

describe("MobiLLMPage", () => {
  it("lists models on load when a key is already saved", async () => {
    stubBackend({
      "GET /llm/config": { api_key: "secret", model: "models/gemini-2.5-flash" },
      "GET /llm/models": { models: ["models/gemini-2.5-flash", "models/gemini-2.5-pro"] },
    });
    const user = userEvent.setup();
    renderWithProviders(<MobiLLMPage />);

    await waitFor(() => expect(screen.getByLabelText("API Key")).toHaveValue("secret"));
    const select = screen.getByRole("combobox", { name: "Model" });
    await waitFor(() => expect(select).toHaveTextContent("models/gemini-2.5-flash"));
    await user.click(select);
    expect(within(screen.getByRole("listbox")).getAllByRole("option")).toHaveLength(2);
  });

  it("first setup: saving a key loads the model list", async () => {
    let savedKey: string | null = null;
    const requests = stubBackend({
      "GET /llm/config": () => ({ api_key: savedKey, model: null }),
      "POST /llm/config": (body) => {
        savedKey = (body as { api_key: string }).api_key;
        return {};
      },
      "GET /llm/models": { models: ["models/gemini-2.5-flash"] },
    });
    const user = userEvent.setup();
    renderWithProviders(<MobiLLMPage />);

    const select = await screen.findByRole("combobox", { name: "Model" });
    expect(select).toHaveAttribute("aria-disabled", "true");
    expect(requests.some((r) => r.path === "/llm/models")).toBe(false);

    await user.type(screen.getByLabelText("API Key"), "new-key");
    await user.click(screen.getByRole("button", { name: "Save Settings" }));

    expect(await screen.findByText("Settings saved")).toBeInTheDocument();
    expect(requests).toContainEqual({
      method: "POST",
      path: "/llm/config",
      body: { api_key: "new-key", model: "" },
    });
    await waitFor(() => expect(select).not.toHaveAttribute("aria-disabled"));
  });
});
