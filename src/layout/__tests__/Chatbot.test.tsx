import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { errorReply, renderWithProviders, stubBackend } from "../../test/utils";
import Chatbot from "../Chatbot";

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

describe("Chatbot", () => {
  it("sends a message, shows the reply and keeps the history", async () => {
    const requests = stubBackend({ "POST /mobillm/chat": { output: "3 UEs are connected." } });
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(<Chatbot />);

    await user.click(screen.getByRole("button", { name: "Open MobiLLM chat" }));
    const chat = screen.getByRole("dialog", { name: "MobiLLM Chat" });
    await user.type(
      within(chat).getByRole("textbox", { name: "Chat message" }),
      "How many UEs?{Enter}",
    );

    expect(await within(chat).findByText("3 UEs are connected.")).toBeInTheDocument();
    expect(requests).toEqual([
      { method: "POST", path: "/mobillm/chat", body: { message: "How many UEs?" } },
    ]);

    // History survives a reload.
    unmount();
    renderWithProviders(<Chatbot />);
    await user.click(screen.getByRole("button", { name: "Open MobiLLM chat" }));
    expect(screen.getByText("How many UEs?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear chat history" }));
    expect(screen.queryByText("How many UEs?")).not.toBeInTheDocument();
    expect(screen.getByText(/I'm MobiLLM/)).toBeInTheDocument();
  });

  it("shows the error when the agent fails", async () => {
    stubBackend({ "POST /mobillm/chat": errorReply(500, { error: "quota exceeded" }) });
    const user = userEvent.setup();
    renderWithProviders(<Chatbot />);

    await user.click(screen.getByRole("button", { name: "Open MobiLLM chat" }));
    await user.type(screen.getByRole("textbox", { name: "Chat message" }), "hi{Enter}");
    expect(
      await screen.findByText("Error: could not get reply: quota exceeded"),
    ).toBeInTheDocument();
  });

  it("starts fresh when stored history is corrupt", async () => {
    localStorage.setItem("mobillm_chat_history", "{not json");
    stubBackend({});
    const user = userEvent.setup();
    renderWithProviders(<Chatbot />);
    await user.click(screen.getByRole("button", { name: "Open MobiLLM chat" }));
    expect(screen.getByText(/I'm MobiLLM/)).toBeInTheDocument();
  });
});
