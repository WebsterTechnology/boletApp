import { waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { watchHomepageVersion } from "../src/utils/homepageVersion";

let stop: (() => void) | undefined;
const response = (buildId: string) => new Response(JSON.stringify({ buildId }));

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  sessionStorage.clear();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
});

afterEach(() => {
  stop?.();
  stop = undefined;
  document.querySelector("[data-test-draft]")?.remove();
  window.history.replaceState({}, "", "/");
  vi.unstubAllGlobals();
});

describe("homepage refresh on a new deployment", () => {
  it("reloads once when a new build is published, even with the install guide visible", async () => {
    const guide = document.createElement("dialog");
    guide.setAttribute("open", "");
    guide.setAttribute("data-test-draft", "");
    document.body.append(guide);
    const fetchMock = vi.fn().mockImplementation(async () => response("new-build"));
    vi.stubGlobal("fetch", fetchMock);
    const reload = vi.fn();
    stop = watchHomepageVersion("current-build", reload);
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith("/htn-version.json", expect.objectContaining({ cache: "no-store" }));
    stop?.();
    stop = watchHomepageVersion("current-build", reload);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not refresh if the current build is still live", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => response("current-build"));
    vi.stubGlobal("fetch", fetchMock);
    const reload = vi.fn();
    stop = watchHomepageVersion("current-build", reload);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not check from payment or other non-home pages", () => {
    window.history.replaceState({}, "", "/buy-credits");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    stop = watchHomepageVersion("current-build", vi.fn());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("waits until a native install dialog is closed", async () => {
    const dialog = document.createElement("dialog");
    dialog.setAttribute("data-test-draft", "");
    dialog.setAttribute("data-htn-native-install", "");
    document.body.append(dialog);
    const fetchMock = vi.fn().mockResolvedValue(response("new-build"));
    vi.stubGlobal("fetch", fetchMock);
    const reload = vi.fn();
    stop = watchHomepageVersion("current-build", reload);
    expect(fetchMock).not.toHaveBeenCalled();
    dialog.removeAttribute("data-htn-native-install");
    window.dispatchEvent(new Event("focus"));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  });

  it("keeps an unfinished chat message intact", () => {
    const draft = document.createElement("textarea");
    draft.setAttribute("data-test-draft", "");
    draft.value = "unfinished message";
    document.body.append(draft);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    stop = watchHomepageVersion("current-build", vi.fn());
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
