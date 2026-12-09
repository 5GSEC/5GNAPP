import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { errorReply, renderWithProviders, stubBackend } from "../../../test/utils";
import MobieXpertPage from "../MobieXpertPage";

afterEach(() => vi.unstubAllGlobals());

describe("MobieXpertPage", () => {
  it("loads the rules, saves edits and deploys", async () => {
    const requests = stubBackend({
      "GET /api/mobieexpert/rules": "rule A",
      "PUT /api/mobieexpert/rules": "",
      "POST /deployXapp": { message: "ok" },
      "GET /fetchServiceStatus": {},
    });
    const user = userEvent.setup();
    renderWithProviders(<MobieXpertPage />);

    const editor = await screen.findByRole("textbox", { name: "rules.pbest" });
    expect(editor).toHaveValue("rule A");
    await user.type(editor, "\nrule B");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/Saved!/)).toBeInTheDocument();
    expect(requests).toContainEqual({
      method: "PUT",
      path: "/api/mobieexpert/rules",
      body: "rule A\nrule B",
    });

    await user.click(screen.getByRole("button", { name: "Deploy" }));
    expect(await screen.findByText(/MobieXpert xApp deployed successfully!/)).toBeInTheDocument();
    expect(requests).toContainEqual({
      method: "POST",
      path: "/deployXapp",
      body: { xapp_name: "MobieXpert xApp" },
    });
  });

  it("shows the backend's hint when rules.pbest is missing", async () => {
    stubBackend({
      "GET /api/mobieexpert/rules": errorReply(404, {
        error: "/xapp/rules.pbest not found",
        hint: "Have you built MobieXpert?",
      }),
    });
    renderWithProviders(<MobieXpertPage />);

    expect(
      await screen.findByText(/Failed to load rules.pbest: \/xapp\/rules.pbest not found/),
    ).toBeInTheDocument();
    expect(screen.getByText("Hint: Have you built MobieXpert?")).toBeInTheDocument();
    expect(screen.getByText("Cannot edit until the file is available.")).toBeInTheDocument();
  });

  it("keeps a failed save's error on screen", async () => {
    stubBackend({
      "GET /api/mobieexpert/rules": "rule A",
      "PUT /api/mobieexpert/rules": errorReply(500, { error: "disk full" }),
    });
    const user = userEvent.setup();
    renderWithProviders(<MobieXpertPage />);

    await user.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByText(/disk full/)).toBeInTheDocument();
  });
});
