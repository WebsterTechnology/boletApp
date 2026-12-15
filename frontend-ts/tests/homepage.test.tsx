import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "../src/pages/Home";

function renderHome() {
  const openLogin = vi.fn();
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Home openLogin={openLogin} />} />
        <Route path="/game" element={<h1>Loto destination</h1>} />
        <Route path="/sol" element={<h1>Sòl destination</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  return openLogin;
}

afterEach(() => sessionStorage.clear());

describe("homepage redesign", () => {
  it("keeps both services and the support route available", () => {
    renderHome();
    expect(screen.getByRole("heading", { name: "Chwazi yon sèvis" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Antre nan Loto" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Antre nan Sòl" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Èd ak sipò" })).toHaveAttribute("href", "/support");
  });

  it.each([["Loto", "/game"], ["Sòl", "/sol"]])(
    "opens login for %s guests and remembers the destination",
    (name, path) => {
      const openLogin = renderHome();
      fireEvent.click(screen.getByRole("button", { name: `Antre nan ${name}` }));
      expect(openLogin).toHaveBeenCalledTimes(1);
      expect(sessionStorage.getItem("postAuthDestination")).toBe(path);
    },
  );

  it.each(["Loto", "Sòl"])("navigates directly to %s for signed-in users", (name) => {
    localStorage.setItem("token", "test-token");
    const openLogin = renderHome();
    fireEvent.click(screen.getByRole("button", { name: `Antre nan ${name}` }));
    expect(screen.getByRole("heading", { name: `${name} destination` })).toBeVisible();
    expect(openLogin).not.toHaveBeenCalled();
  });
});
