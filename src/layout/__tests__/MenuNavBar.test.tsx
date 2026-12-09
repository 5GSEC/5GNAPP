import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../../test/utils";
import MenuNavBar from "../MenuNavBar";

describe("MenuNavBar", () => {
  it("marks the current page", () => {
    renderWithProviders(<MenuNavBar />, { path: "/issues" });
    expect(screen.getByRole("link", { name: /Issues/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Dashboard/ })).not.toHaveAttribute("aria-current");
  });

  it("opens the xApps submenu on xApp pages and toggles it", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MenuNavBar />, { path: "/xapps/mobillm" });
    expect(screen.getByRole("link", { name: "MobiLLM" })).toHaveAttribute("aria-current", "page");

    await user.click(screen.getByRole("link", { name: /xApps/ }));
    expect(screen.queryByRole("link", { name: "MobiLLM" })).not.toBeInTheDocument();
  });
});
