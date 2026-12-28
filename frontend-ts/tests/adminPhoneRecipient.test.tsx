import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import { beforeEach, describe, it, expect, vi } from "vitest";
import AdminDashboard from "../src/pages/AdminDashboard";

vi.mock("../src/components/AdminChat", () => ({ default: () => null }));

const users = [
  { id: 11, phone: "+1 (416) 555-0101", fullName: "Test A" },
  { id: 22, phone: "+1 (647) 555-0122", fullName: "Test B" },
  { id: 33, phone: "+1 (416) 555-0133", fullName: "Test C" },
];
beforeEach(() => {
  localStorage.setItem("token", "fake-admin-test");
  vi.spyOn(axios, "get").mockImplementation(async (url) => ({ data: url.endsWith("/api/admin/users") ? users : [] }));
  vi.spyOn(axios, "post").mockResolvedValue({ data: {} });
  vi.spyOn(window, "alert").mockImplementation(() => {});
});

async function openPicker() {
  const user = userEvent.setup();
  render(<MemoryRouter><AdminDashboard /></MemoryRouter>);
  await user.click(screen.getByRole("button", { name: /Broadcast Notification/ }));
  await user.selectOptions(screen.getByRole("combobox", { name: "Notification recipient" }), "user");
  return user;
}

describe("Admin broadcast searchable phone picker", () => {
  it("shows all existing users and filters partial phone digits including formatting", async () => {
    const user = await openPicker();
    const input = screen.getByRole("textbox", { name: "Select user by phone" });
    expect(input).toHaveAttribute("inputmode", "tel");
    await user.click(screen.getByRole("button", { name: "Browse users" }));
    const region = screen.getByRole("region", { name: "Matching phone numbers" });
    expect(within(region).getAllByRole("button")).toHaveLength(3);
    await user.type(input, "416555");
    expect(within(region).getAllByRole("button")).toHaveLength(2);
    expect(within(region).queryByText(/User #22/)).not.toBeInTheDocument();
    await user.clear(input);
    await user.type(input, "0122");
    expect(within(region).getAllByRole("button")).toHaveLength(1);
    expect(within(region).getByText("User #22")).toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it("requires explicit selection, clears stale selection on edit, and handles no matches", async () => {
    const user = await openPicker();
    const input = screen.getByRole("textbox", { name: "Select user by phone" });
    const send = screen.getByRole("button", { name: "Send Notification" });
    expect(send).toBeDisabled();
    await user.type(input, "0101");
    expect(send).toBeDisabled();
    await user.click(screen.getByRole("button", { name: /User #11/ }));
    expect(screen.getByText(/Selected:.*User #11/)).toBeInTheDocument();
    expect(send).toBeEnabled();
    await user.clear(input);
    await user.type(input, "999999");
    expect(screen.getByText("No matching phone numbers.")).toBeInTheDocument();
    expect(send).toBeDisabled();
    expect(screen.queryByText(/Selected:.*User #11/)).not.toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it("passes only the explicitly selected ID to the mocked existing notification endpoint", async () => {
    const user = await openPicker();
    await user.type(screen.getByPlaceholderText("Title"), "Synthetic test");
    await user.type(screen.getByPlaceholderText("Message"), "Mock payload only");
    await user.type(screen.getByRole("textbox", { name: "Select user by phone" }), "0133");
    await user.click(screen.getByRole("button", { name: /User #33/ }));
    expect(axios.post).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Send Notification" }));
    await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(1));
    expect(axios.post).toHaveBeenCalledWith(expect.stringContaining("/api/notifications/send"),
      expect.objectContaining({ recipientType: "user", recipientUserId: 33 }), expect.anything());
    expect(screen.queryByRole("textbox", { name: "Select user by phone" })).not.toBeInTheDocument();
  });
});
