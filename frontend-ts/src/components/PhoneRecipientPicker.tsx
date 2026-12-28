import { useId, useMemo, useState } from "react";
import type { AdminUser } from "../api/types";

type PhoneUser = Pick<AdminUser, "id" | "phone">;
const digits = (value: string) => value.replace(/\D/g, "");

interface Props {
  users: PhoneUser[];
  selectedId: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
}

/** Search by any part of the phone number, but select only an existing user ID. */
export default function PhoneRecipientPicker({ users, selectedId, onSelect, disabled = false }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const id = useId();
  const selected = users.find(user => String(user.id) === selectedId);
  const matches = useMemo(() => {
    const needle = digits(query);
    if (!query.trim()) return users;
    if (!needle) return [];
    return users.filter(user => digits(user.phone || "").includes(needle));
  }, [users, query]);

  return (
    <div className="notification-phone-picker">
      <label htmlFor={id}>Select user by phone</label>
      <div className="notification-phone-search">
        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          placeholder="Type part of a phone number"
          value={selected?.phone ?? query}
          disabled={disabled}
          onFocus={() => setOpen(true)}
          onChange={event => {
            setQuery(event.target.value);
            onSelect("");
            setOpen(true);
          }}
          onKeyDown={event => {
            if (event.key === "Escape") setOpen(false);
          }}
        />
        <button type="button" disabled={disabled} aria-expanded={open} aria-controls={id + "-matches"}
          onClick={() => { setOpen(value => !value); if (!open && selected) setQuery(""); }}>
          {open ? "Close list" : "Browse users"}
        </button>
      </div>
      {selected && <div className="notification-phone-selected" role="status">
        Selected: {selected.phone} · User #{selected.id}
        <button type="button" disabled={disabled} onClick={() => { onSelect(""); setQuery(""); setOpen(true); }}>Clear</button>
      </div>}
      {open && <div id={id + "-matches"} className="notification-phone-matches" role="region" aria-label="Matching phone numbers">
        <p role="status">{matches.length ? `${matches.length} user${matches.length === 1 ? "" : "s"} found` : "No matching phone numbers."}</p>
        {matches.length > 0 && <ul>
          {matches.map(user => <li key={user.id}>
            <button type="button" disabled={disabled} aria-pressed={String(user.id) === selectedId}
              onClick={() => { onSelect(String(user.id)); setQuery(""); setOpen(false); }}>
              <strong>{user.phone}</strong><span>User #{user.id}</span>
            </button>
          </li>)}
        </ul>}
      </div>}
    </div>
  );
}
