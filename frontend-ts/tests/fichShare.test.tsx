import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("html-to-image", () => ({
  toBlob: vi.fn(async () => new Blob(["png-bytes"], { type: "image/png" })),
}));

import { toBlob } from "html-to-image";
import Fich from "../src/pages/Fich";

const BETS = {
  totalPwen: 80,
  items: [
    {
      id: 1, receiptId: "aaaaaaaa-1111", type: "dechif", numbers: "12", pwen: 20,
      draw: "Florida", status: "pending", createdAt: "2026-12-14T15:00:00Z",
    },
    {
      id: 2, receiptId: "bbbbbbbb-2222", type: "maryaj", numbers: "12-34", pwen: 50,
      draw: "New York", status: "won", createdAt: "2026-12-14T16:00:00Z",
    },
  ],
};

const setNav = (nav: Record<string, unknown>) => {
  for (const k of ["share", "canShare"]) {
    Object.defineProperty(navigator, k, { value: nav[k], configurable: true, writable: true });
  }
};

let anchorClicks: HTMLAnchorElement[] = [];

beforeEach(() => {
  localStorage.setItem("token", "t");
  vi.spyOn(axios, "get").mockResolvedValue({ data: BETS });
  vi.mocked(toBlob).mockClear();
  anchorClicks = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    anchorClicks.push(this);
  });
  (URL as unknown as { createObjectURL: () => string }).createObjectURL = () => "blob:fake";
  (URL as unknown as { revokeObjectURL: () => void }).revokeObjectURL = () => {};
  setNav({ share: undefined, canShare: undefined });
});

async function renderFich() {
  render(<Fich />);
  return screen.findAllByRole("button", { name: /Pataje fich mwen/i });
}

describe("Fich share receipt", () => {
  it("renders one green share button per receipt", async () => {
    const buttons = await renderFich();
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toHaveStyle({ background: "rgb(22, 163, 74)" });
  });

  it("places the button after the LoteNetsoft line inside the receipt card", async () => {
    const [button] = await renderFich();
    const lote = screen.getAllByText("LoteNetsoft")[0];
    expect(
      lote.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("shows the verify notice above the share button, and keeps it in the exported PNG", async () => {
    const share = vi.fn(async () => {});
    setNav({ share, canShare: () => true });

    const buttons = await renderFich();
    const notices = screen.getAllByTestId("fich-verify-notice");
    expect(notices).toHaveLength(2);
    expect(notices[0]).toHaveTextContent("Verifye fich ou avan tiraj!");
    expect(notices[0]).toHaveTextContent("Paske se numero ki nan fich la kap peye!");
    expect(notices[0]).toHaveTextContent("Kontak santral 51989171342");
    expect(
      notices[0].compareDocumentPosition(buttons[0]) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    fireEvent.click(buttons[0]);
    await waitFor(() => expect(share).toHaveBeenCalled());
    const [node, opts] = vi.mocked(toBlob).mock.calls[0] as [HTMLElement, Record<string, unknown>];
    expect(node.contains(notices[0])).toBe(true);
    expect((opts.filter as (el: Element) => boolean)(notices[0])).toBe(true); // notice is exported
  });

  it("exports only the selected receipt, excluding the button, and shares it as a PNG file", async () => {
    const share = vi.fn(async () => {});
    setNav({ share, canShare: () => true });

    const buttons = await renderFich();
    // Receipts are sorted newest first: [New York, Florida]; pick Florida (2nd).
    fireEvent.click(buttons[1]);

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));

    expect(toBlob).toHaveBeenCalledTimes(1);
    const [node, opts] = vi.mocked(toBlob).mock.calls[0] as [HTMLElement, Record<string, unknown>];
    expect(node.textContent).toContain("Florida");
    expect(node.textContent).not.toContain("New York");
    expect(opts.pixelRatio).toBe(3);
    const filter = opts.filter as (el: Element) => boolean;
    expect(filter(buttons[1].parentElement as Element)).toBe(false); // button wrapper excluded
    expect(filter(document.createElement("div"))).toBe(true);

    const arg = (share.mock.calls[0] as unknown as [{ files: File[] }])[0];
    expect(arg.files).toHaveLength(1);
    expect(arg.files[0].type).toBe("image/png");
    expect(arg.files[0].name).toBe("fich-aaaaaaaa.png");
    expect(anchorClicks).toHaveLength(0); // no download when sharing works
  });

  it("downloads the PNG when file sharing is unsupported", async () => {
    setNav({ share: undefined, canShare: undefined });
    const buttons = await renderFich();
    fireEvent.click(buttons[0]);

    await waitFor(() => expect(anchorClicks).toHaveLength(1));
    expect(anchorClicks[0].download).toBe("fich-bbbbbbbb.png");
  });

  it("does nothing more when the user cancels the share sheet", async () => {
    const share = vi.fn(async () => {
      throw new DOMException("cancel", "AbortError");
    });
    setNav({ share, canShare: () => true });

    const buttons = await renderFich();
    fireEvent.click(buttons[0]);

    await waitFor(() => expect(share).toHaveBeenCalled());
    await waitFor(() => expect(buttons[0]).not.toBeDisabled());
    expect(anchorClicks).toHaveLength(0);
  });

  it("falls back to download when share fails for another reason (e.g. iOS gesture expiry)", async () => {
    const share = vi.fn(async () => {
      throw new DOMException("expired", "NotAllowedError");
    });
    setNav({ share, canShare: () => true });

    const buttons = await renderFich();
    fireEvent.click(buttons[0]);

    await waitFor(() => expect(anchorClicks).toHaveLength(1));
    expect(await screen.findByRole("status")).toHaveTextContent(/telechaje/i);
  });

  it("shows an error message if PNG rendering fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(toBlob).mockRejectedValueOnce(new Error("boom"));

    const buttons = await renderFich();
    fireEvent.click(buttons[0]);

    expect(await screen.findByRole("status")).toHaveTextContent(/Pa kapab pataje/i);
    expect(anchorClicks).toHaveLength(0);
  });

  it("only reads data: no mutating API calls are made", async () => {
    const post = vi.spyOn(axios, "post");
    const put = vi.spyOn(axios, "put");
    const del = vi.spyOn(axios, "delete");
    setNav({ share: vi.fn(async () => {}), canShare: () => true });

    const buttons = await renderFich();
    fireEvent.click(buttons[0]);
    await waitFor(() => expect(toBlob).toHaveBeenCalled());

    expect(post).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
  });
});
