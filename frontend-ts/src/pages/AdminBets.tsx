import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./AdminBets.css";
import type { AdminBetItem, AdminBetsResponse } from "../api/types";
import { matchedBolet, formatMaryajNumbers, missingLoto4Result } from "../utils/receiptResults";
import { BRASILIA, brasiliaDrawDateTime, todayInZone } from "../utils/drawTimeZone";

/** An admin bet row. The optional fields are legacy names the helpers below also accept. */
type BetRow = Partial<AdminBetItem> & {
  id: number;
  type?: string;
  status?: string;
  createdAt?: string;
  number?: string;
  part1?: string;
  part2?: string;
  location?: string;
  lot?: string;
  city?: string;
  amount?: number;
  name?: string;
  username?: string;
  userName?: string;
  customerPhone?: string;
};

type DateInput = string | number | Date | null | undefined;

interface Receipt {
  receiptId: string;
  location: string;
  createdAt?: string;
  status: string;
  customerName: string;
  phone: string;
  bets: BetRow[];
}

interface DayGroup {
  key: string;
  title: string;
  receipts: Receipt[];
}

const API = import.meta.env.VITE_API_URL || "http://localhost:3001";

const GAME_LABELS: Record<string, string> = {
  yonchif: "Yon Chif",
  dechif: "Bòlèt",
  twachif: "Loto 3",
  katchif: "Loto 4",
  maryaj: "Maryaj",
};

const GAME_ORDER = ["dechif", "twachif", "maryaj", "katchif", "yonchif"];

const STATUS_LABELS: Record<string, string> = {
  pending: "PENDING",
  won: "WON",
  lost: "LOST",
  paid: "PAID",
};

const normalizeType = (type = "") =>
  String(type).toLowerCase().replace(/\s+/g, "");

const fmtDate = (d: DateInput) => (!d ? "-" : new Date(d).toLocaleDateString("en-GB", {timeZone:BRASILIA}));

const fmtTime = (d: DateInput) =>
  !d
    ? "-"
    : new Date(d).toLocaleTimeString([], {
        timeZone: BRASILIA,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      });

const getDayKey = (d: DateInput) => {
  if (!d) return "unknown";
  return todayInZone(BRASILIA,new Date(d));
};

const getDayTitle = (d: DateInput) => {
  if (!d) return "Unknown Date";
  return new Date(d).toLocaleDateString(undefined, {
    timeZone: BRASILIA,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

const getLocation = (bet: BetRow) =>
  bet.draw || bet.location || bet.lot || bet.city || "Unknown";

const getNumbers = (bet: BetRow) => {
  const type = normalizeType(bet.type);

  if (type === "maryaj") {
    return formatMaryajNumbers(bet) ?? bet.numbers ?? bet.number ?? "-";
  }

  return bet.numbers || bet.number || "-";
};

const getPwen = (bet: BetRow) => Number(bet.pwen || bet.amount || 0);

const getCustomerName = (bet: BetRow) =>
  bet.name || bet.username || bet.customerName || bet.userName || "Customer";

const getPhone = (bet: BetRow) =>
  bet.phone || bet.customerPhone || `user:${bet.userId || "unknown"}`;

const receiptGroupKey = (bet: BetRow) => JSON.stringify([bet.userId ?? null, bet.receiptId || `old-${bet.id}`, getLocation(bet)]);

/* SAME LOGIC AS FICH.JSX */
const groupReceipts = (items: BetRow[]): Receipt[] => {
  const receipts: Record<string, Receipt> = {};

  items.forEach((bet) => {
    const receiptId = bet.receiptId || `old-${bet.id}`;

    // Split even historical cross-location receipt IDs into location-specific cards.
    const location = getLocation(bet);
    const key = receiptGroupKey(bet);
    if (!receipts[key]) {
      receipts[key] = {
        receiptId,
        location,
        createdAt: bet.createdAt,
        status: bet.status || "pending",
        customerName: getCustomerName(bet),
        phone: getPhone(bet),
        bets: [],
      };
    }

    receipts[key].bets.push(bet);
  });

  return Object.values(receipts).sort(
    (a, b) => new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime()
  );
};

const groupByDay = (receipts: Receipt[]): DayGroup[] => {
  const days: Record<string, DayGroup> = {};

  receipts.forEach((receipt) => {
    const key = getDayKey(receipt.createdAt);

    if (!days[key]) {
      days[key] = {
        key,
        title: getDayTitle(receipt.createdAt),
        receipts: [],
      };
    }

    days[key].receipts.push(receipt);
  });

  return Object.values(days).sort(
    (a, b) => new Date(b.key).getTime() - new Date(a.key).getTime()
  );
};

interface ReceiptCardProps {
  receipt: Receipt;
  busy: boolean;
  onChangeStatus: (receipt: Receipt, status: string) => void;
  onDeleteReceipt: (receipt: Receipt) => void;
  mixedLocationId: boolean;
  completeView: boolean;
}

function ReceiptCard({ receipt, busy, onChangeStatus, onDeleteReceipt, mixedLocationId, completeView }: ReceiptCardProps) {
  const grouped: Record<string, BetRow[]> = {};

  receipt.bets.forEach((bet) => {
    const type = normalizeType(bet.type);
    if (!grouped[type]) grouped[type] = [];
    grouped[type].push(bet);
  });

  const total = receipt.bets.reduce((sum, bet) => sum + getPwen(bet), 0);
  const status = String(receipt.status || "pending").toLowerCase();
  const result = completeView ? receipt.bets.find(bet => bet.publishedDraw)?.publishedDraw : undefined;
  const matches = new Map(receipt.bets.map(bet => [bet, result ? matchedBolet(bet, receipt.location) : []]));
  const gains = [...matches.values()];
  const missingLoto4 = completeView && missingLoto4Result(receipt.bets);
  const ambiguous = gains.some(los => los.length > 1);
  const gain = gains.flat().reduce((sum, lo) => sum + lo.gain, 0);
  const hasBolet = ["dechif", "twachif", "maryaj", "katchif"].some(type => grouped[type]?.length);

  return (
    <div className="adminReceiptWrap">
      <div className="receiptPaper">
        <div className="receiptTitle">{receipt.location}</div>

        <div className="receiptSub">
          Receipt #{String(receipt.receiptId).slice(0, 8)}
        </div>

        <div className={`receiptStatus status-${status}`}>
          {STATUS_LABELS[status] || "PENDING"}
        </div>

        <div className="receiptDash" />

        {result && <div className="receiptDrawInfo">Tiraj: {brasiliaDrawDateTime(result)}</div>}
        {hasBolet && !result && <div className="receiptDrawInfo receiptDrawNotice">{completeView ? <>Pa gen tiraj ki verifye pou fich sa a. <a href="/admin/rezilta">Verifye peryòd fich la.</a></> : "Retire filtè yo pou verifye fich konplè a."}</div>}
        {GAME_ORDER.map((type) => {
          const bets = grouped[type] || [];
          if (bets.length === 0) return null;

          return (
            <div key={type}>
              <div className="gameLabelBox">
                <span>{GAME_LABELS[type]}</span>
              </div>

              {bets.map((bet) => {
                const winning = matches.get(bet) || [];
                return <div key={`${bet.type}-${bet.id}`} className={`receiptRow ${winning.length ? "receiptRowMatch" : ""}`}>
                  <span>{getNumbers(bet)}{winning.map(lo => <small key={lo.position}>{lo.position}</small>)}</span>
                  <span>=</span>
                  <strong>{winning.length ? winning.map(lo => <span key={lo.position}>{getPwen(bet)} × {lo.multiplier} = {lo.gain}</span>) : getPwen(bet)}</strong>
                </div>;
              })}
            </div>
          );
        })}

        <div className="receiptDash" />

        {(gain > 0 || missingLoto4) && <div className="receiptGain"><strong>{missingLoto4?"Gain pasyèl":"Gain Total fich"}{!ambiguous && ` ${gain} p`}</strong>{missingLoto4&&<small>Rezilta Loto 4 poko disponib.</small>}<small>{ambiguous ? "Plizyè Lò koresponn. Verifye gain." : "Gain kalkile · se pa yon peman"}</small></div>}
        <div className="receiptTotal">*Total {total}*</div>

        <div className="receiptDash" />

        <div className="receiptInfo">
          <div>Customer: <strong>{receipt.customerName}</strong></div>
          <div>Phone: <strong>{receipt.phone}</strong></div>
          <div>{fmtDate(receipt.createdAt)}</div>
          <div>{fmtTime(receipt.createdAt)} Brasília</div>
          <div>LoteNetsoft</div>
        </div>
      </div>

      <div className="adminActions">
        <button className="actionBtn wonBtn" disabled={busy} onClick={() => onChangeStatus(receipt, "won")}>✅ WON</button>
        <button className="actionBtn lostBtn" disabled={busy} onClick={() => onChangeStatus(receipt, "lost")}>❌ LOST</button>
        <button className="actionBtn paidBtn" disabled={busy} onClick={() => onChangeStatus(receipt, "paid")}>💸 PAID</button>
        <button className="actionBtn pendingBtn" disabled={busy} onClick={() => onChangeStatus(receipt, "pending")}>🕓 PENDING</button>
        <button className="actionBtn lostBtn" disabled={busy || receipt.receiptId.startsWith("old-") || mixedLocationId || receipt.bets.some(b => b.status !== "pending" && b.status !== "lost")} onClick={() => onDeleteReceipt(receipt)}>🗑 Delete fich</button>
      </div>
    </div>
  );
}

export default function AdminBets() {
  const [items, setItems] = useState<BetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyReceipt, setBusyReceipt] = useState<string | null>(null);

  const [location, setLocation] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [openDays, setOpenDays] = useState<Record<string, boolean>>({});

  const token = localStorage.getItem("token") || "";

  const auth = useMemo(
    () => ({
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),
    [token]
  );

  const load = async () => {
    setLoading(true);

    try {
      const params: { status?: string } = {};
      if (status !== "all") params.status = status;

      const res = await axios.get<AdminBetsResponse | BetRow[]>(`${API}/api/admin/bets`, {
        ...auth,
        params,
      });

      const list = Array.isArray(res.data) ? res.data : res.data?.items || [];
      setItems(list);
    } catch (err) {
      console.error(err);
      alert("Unable to load bets");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  const updateReceiptStatus = async (receipt: Receipt, newStatus: string) => {
    setBusyReceipt(receipt.receiptId);

    try {
      await Promise.all(
        receipt.bets.map((bet) =>
          axios.patch(
            `${API}/api/admin/bets/${bet.type}/${bet.id}/status`,
            { status: newStatus },
            auth
          )
        )
      );

      await load();
    } catch (err) {
      console.error(err);
      alert("Unable to update receipt");
    } finally {
      setBusyReceipt(null);
    }
  };

  const deleteReceipt = async (receipt: Receipt) => {
    if (busyReceipt) return;
    if (!window.confirm("Retire fich sa a nan lis admin lan? Done finansye yo ap konsève pou verifikasyon. Kontinye?")) return;
    setBusyReceipt(receipt.receiptId);
    try {
      await axios.delete(`${API}/api/admin/bets/receipts/${encodeURIComponent(receipt.receiptId)}`, auth);
      await load();
    } catch (err) {
      console.error(err);
      alert("Nou pa kapab retire fich sa a. Se sèlman fich PENDING oswa LOST ki ka retire.");
    } finally {
      setBusyReceipt(null);
    }
  };

  const filtered = useMemo(() => {
    // Filter whole location-specific receipt groups, never individual game rows.
    const locationItems = location === "all" ? items : items.filter(b => getLocation(b).trim().toLowerCase() === location.toLowerCase());
    const q = search.trim().toLowerCase();
    if (!q) return locationItems;

    const matchingKeys = new Set(locationItems.filter((b) => {
      const text = `
        ${b.phone || ""}
        ${b.customerPhone || ""}
        ${b.numbers || ""}
        ${b.number || ""}
        ${b.type || ""}
        ${b.receiptId || ""}
        ${getLocation(b)}
      `.toLowerCase();

      return text.includes(q);
    }).map(receiptGroupKey));
    // Search matches a complete receipt, not just the matching number.
    return locationItems.filter(b => matchingKeys.has(receiptGroupKey(b)));
  }, [items, location, search]);

  const receipts = useMemo(() => groupReceipts(filtered), [filtered]);
  const dayGroups = useMemo(() => groupByDay(receipts), [receipts]);

  useEffect(() => {
    if (dayGroups.length === 0) return;

    setOpenDays((old) => {
      if (Object.keys(old).length > 0) return old;
      return { [dayGroups[0].key]: true };
    });
  }, [dayGroups]);

  const toggleDay = (key: string) => {
    setOpenDays((old) => ({
      ...old,
      [key]: !old[key],
    }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    dayGroups.forEach((g) => {
      all[g.key] = true;
    });
    setOpenDays(all);
  };

  const collapseAll = () => {
    setOpenDays({});
  };

  return (
    <div className="adminPage">
      <div className="topBar">
        <h1>🎰 Admin Bets</h1>
        <button className="refreshBtn" onClick={load}>
          Refresh
        </button>
      </div>

      <div className="filters">
        <select aria-label="Location" value={location} onChange={(e) => {
          setLocation(e.target.value);
          setOpenDays({});
        }}>
          <option value="all">All Locations</option>
          <option value="New York">New York</option>
          <option value="Georgia">Georgia</option>
          <option value="Florida">Florida</option>
        </select>

        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="won">Won</option>
          <option value="lost">Lost</option>
          <option value="paid">Paid</option>
        </select>

        <input
          placeholder="Search phone, number, receipt..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="quickButtons">
        <button onClick={expandAll}>Expand All Days</button>
        <button onClick={collapseAll}>Collapse All Days</button>
      </div>

      <div className="stats">
        <div>Receipts <strong>{receipts.length}</strong></div>
        <div>Bets <strong>{filtered.length}</strong></div>
        <div>Pending <strong>{filtered.filter((b) => b.status === "pending").length}</strong></div>
        <div>Won <strong>{filtered.filter((b) => b.status === "won").length}</strong></div>
        <div>Lost <strong>{filtered.filter((b) => b.status === "lost").length}</strong></div>
        <div>Paid <strong>{filtered.filter((b) => b.status === "paid").length}</strong></div>
      </div>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : dayGroups.length === 0 ? (
        <div className="loading">No Bets Found</div>
      ) : (
        dayGroups.map((day) => (
          <div key={day.key} className="daySection">
            <div className="dayHeader" onClick={() => toggleDay(day.key)}>
              <div>
                <h2>{day.title}</h2>
                <small>{day.receipts.length} receipts</small>
              </div>
              <div className="dayArrow">{openDays[day.key] ? "▲" : "▼"}</div>
            </div>

            {openDays[day.key] && (
              <div className="receiptGrid">
                {day.receipts.map((receipt) => (
                  <ReceiptCard
                    key={`${receipt.receiptId}:${receipt.location}`}
                    receipt={receipt}
                    completeView={status === "all"}
                    busy={busyReceipt === receipt.receiptId}
                    onChangeStatus={updateReceiptStatus}
                    onDeleteReceipt={deleteReceipt}
                    mixedLocationId={items.some(b => b.receiptId === receipt.receiptId && getLocation(b) !== receipt.location)}
                  />
                ))}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
