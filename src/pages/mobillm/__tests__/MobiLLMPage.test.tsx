import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders, stubBackend } from "../../../test/utils";
import MobiLLMPage from "../MobiLLMPage";

afterEach(() => vi.unstubAllGlobals());

const savedConfig = {
  api_key_set: true,
  api_key_hint: "…1234",
  model: "models/gemini-2.5-flash",
};

describe("MobiLLMPage", () => {
  it("lists models on load when a key is already saved", async () => {
    stubBackend({
      "GET /llm/config": savedConfig,
      "GET /llm/models": { models: ["models/gemini-2.5-flash", "models/gemini-2.5-pro"] },
    });
    const user = userEvent.setup();
    renderWithProviders(<MobiLLMPage />);

    expect(await screen.findByText("A key is saved (ending …1234)")).toBeInTheDocument();
    // The key itself is never shown.
    expect(screen.getByLabelText("API Key")).toHaveValue("");
    const select = screen.getByRole("combobox", { name: "Model" });
    await waitFor(() => expect(select).toHaveTextContent("models/gemini-2.5-flash"));
    await user.click(select);
    expect(within(screen.getByRole("listbox")).getAllByRole("option")).toHaveLength(2);
  });

  it("changing only the model keeps the saved key", async () => {
    const requests = stubBackend({
      "GET /llm/config": savedConfig,
      "GET /llm/models": { models: ["models/gemini-2.5-flash", "models/gemini-2.5-pro"] },
      "POST /llm/config": { status: "ok" },
    });
    const user = userEvent.setup();
    renderWithProviders(<MobiLLMPage />);

    const select = screen.getByRole("combobox", { name: "Model" });
    await waitFor(() => expect(select).toHaveTextContent("models/gemini-2.5-flash"));
    await user.click(select);
    await user.click(screen.getByRole("option", { name: "models/gemini-2.5-pro" }));
    await user.click(screen.getByRole("button", { name: "Save Settings" }));

    expect(await screen.findByText("Settings saved")).toBeInTheDocument();
    expect(requests).toContainEqual({
      method: "POST",
      path: "/llm/config",
      body: { model: "models/gemini-2.5-pro" },
    });
  });

  it("first setup: saving a key loads the model list", async () => {
    let savedKey: string | null = null;
    const requests = stubBackend({
      "GET /llm/config": () => ({
        api_key_set: savedKey !== null,
        api_key_hint: savedKey && `…${savedKey.slice(-4)}`,
        model: null,
      }),
      "POST /llm/config": (body) => {
        savedKey = (body as { api_key: string }).api_key;
        return { status: "ok" };
      },
      "GET /llm/models": { models: ["models/gemini-2.5-flash"] },
    });
    const user = userEvent.setup();
    renderWithProviders(<MobiLLMPage />);

    const select = await screen.findByRole("combobox", { name: "Model" });
    expect(select).toHaveAttribute("aria-disabled", "true");
    expect(requests.some((r) => r.path === "/llm/models")).toBe(false);

    await user.type(screen.getByLabelText("API Key"), "new-key-5678");
    await user.click(screen.getByRole("button", { name: "Save Settings" }));

    expect(await screen.findByText("Settings saved")).toBeInTheDocument();
    expect(requests).toContainEqual({
      method: "POST",
      path: "/llm/config",
      body: { api_key: "new-key-5678", model: "" },
    });
    await waitFor(() => expect(select).not.toHaveAttribute("aria-disabled"));
    expect(screen.getByLabelText("API Key")).toHaveValue("");
    expect(screen.getByText("A key is saved (ending …5678)")).toBeInTheDocument();
  });
});
