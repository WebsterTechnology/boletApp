

// import React, { useEffect, useMemo, useRef, useState } from "react";
// import axios from "axios";

// const API =
//   import.meta.env.VITE_API_URL ||
//   "http://localhost:3001";

// const GAME_LABELS = {
//   yonchif: "Yon Chif",
//   dechif: "Bòlèt",
//   twachif: "Loto 3",
//   katchif: "Loto 4",
//   maryaj: "Maryaj",
// };

// const GAME_ORDER = [
//   "dechif",
//   "twachif",
//   "maryaj",
//   "katchif",
//   "yonchif",
// ];

// const normalizeType = (type = "") =>
//   String(type)
//     .toLowerCase()
//     .replace(/\s+/g, "");

// const fmtDate = (d) => {
//   if (!d) return "-";
//   return new Date(d).toLocaleDateString();
// };

// const fmtTime = (d) => {
//   if (!d) return "-";
//   return new Date(d).toLocaleTimeString([], {
//     hour: "2-digit",
//     minute: "2-digit",
//   });
// };

// const getLocation = (bet) =>
//   bet.draw ||
//   bet.location ||
//   bet.lot ||
//   bet.city ||
//   "Unknown";

// const getNumbers = (bet) => {
//   const type = normalizeType(bet.type);

//   if (type === "maryaj") {
//     if (bet.part1 && bet.part2) {
//       return `${bet.part1} x ${bet.part2}`;
//     }

//     if (bet.numbers) {
//       return String(bet.numbers).replace(
//         "-",
//         " x "
//       );
//     }
//   }

//   return bet.numbers || bet.number || "-";
// };

// const getPwen = (bet) =>
//   Number(bet.pwen || bet.amount || 0);

// const groupReceipts = (items) => {
//   const receipts = {};

//   items.forEach((bet) => {
//     const receiptId =
//       bet.receiptId || "old-receipt";

//     if (!receipts[receiptId]) {
//       receipts[receiptId] = {
//         receiptId,
//         location: getLocation(bet),
//         createdAt: bet.createdAt,
//         bets: [],
//       };
//     }

//     receipts[receiptId].bets.push(bet);
//   });

//   return Object.values(receipts).sort(
//     (a, b) =>
//       new Date(b.createdAt) -
//       new Date(a.createdAt)
//   );
// };

// export default function Fich() {
//   const [loading, setLoading] = useState(true);
//   const [items, setItems] = useState([]);
//   const [totalPwen, setTotalPwen] = useState(0);

//   const mounted = useRef(true);

//   useEffect(() => {
//     return () => {
//       mounted.current = false;
//     };
//   }, []);

//   const load = async ({ silent = false } = {}) => {
//     if (!silent) setLoading(true);

//     try {
//       const token = localStorage.getItem("token");

//       if (!token) {
//         if (mounted.current) {
//           setItems([]);
//           setTotalPwen(0);
//         }
//         return;
//       }

//       const res = await axios.get(
//         `${API}/api/bets/me`,
//         {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//         }
//       );

//       const data = res.data || {};

//       if (mounted.current) {
//         setItems(
//           Array.isArray(data.items)
//             ? data.items
//             : []
//         );

//         setTotalPwen(
//           Number(data.totalPwen || 0)
//         );
//       }
//     } catch (err) {
//       console.error(err);

//       if (mounted.current) {
//         setItems([]);
//         setTotalPwen(0);
//       }
//     } finally {
//       if (!silent && mounted.current) {
//         setLoading(false);
//       }
//     }
//   };

//   useEffect(() => {
//     load();
//   }, []);

//   useEffect(() => {
//     const tick = () => {
//       if (document.visibilityState === "visible") {
//         load({ silent: true });
//       }
//     };

//     const interval = setInterval(
//       tick,
//       7000
//     );

//     window.addEventListener(
//       "focus",
//       tick
//     );

//     document.addEventListener(
//       "visibilitychange",
//       tick
//     );

//     return () => {
//       clearInterval(interval);
//       window.removeEventListener(
//         "focus",
//         tick
//       );
//       document.removeEventListener(
//         "visibilitychange",
//         tick
//       );
//     };
//   }, []);

//   const receipts = useMemo(
//     () => groupReceipts(items),
//     [items]
//   );
//     return (
//     <div
//       style={{
//         padding: "16px",
//         background: "#000",
//         minHeight: "100vh",
//       }}
//     >
//       <h2
//         style={{
//           color: "#fff",
//           textAlign: "center",
//           marginBottom: 14,
//         }}
//       >
//         Fich Pari Mwen Yo
//       </h2>

//       <div
//         style={{
//           display: "flex",
//           justifyContent: "center",
//           gap: 12,
//           marginBottom: 20,
//         }}
//       >
//         <button
//           onClick={() => load()}
//           disabled={loading}
//           style={{
//             background: "#ffc107",
//             border: "none",
//             borderRadius: 10,
//             padding: "10px 16px",
//             fontWeight: "bold",
//             cursor: "pointer",
//           }}
//         >
//           {loading ? "Chajman..." : "Rafrechi"}
//         </button>

//         <div
//           style={{
//             background: "#1f2937",
//             color: "#fff",
//             padding: "10px 16px",
//             borderRadius: 10,
//             fontWeight: "bold",
//           }}
//         >
//           Total: {totalPwen} p
//         </div>
//       </div>

//       {loading ? (
//         <p style={{ color: "#fff", textAlign: "center" }}>
//           Chajman...
//         </p>
//       ) : receipts.length === 0 ? (
//         <p style={{ color: "#fff", textAlign: "center" }}>
//           Pa gen pari ankò.
//         </p>
//       ) : (
//         <div
//           style={{
//             display: "grid",
//             gap: 24,
//             justifyContent: "center",
//           }}
//         >
//           {receipts.map((receipt) => {
//             const grouped = {};

//             receipt.bets.forEach((bet) => {
//               const type = normalizeType(bet.type);

//               if (!grouped[type]) {
//                 grouped[type] = [];
//               }

//               grouped[type].push(bet);
//             });

//             const receiptTotal = receipt.bets.reduce(
//               (sum, bet) => sum + getPwen(bet),
//               0
//             );

//             return (
//               <div
//                 key={receipt.receiptId}
//                 style={{
//                   width: "320px",
//                   background: "#fff",
//                   color: "#000",
//                   padding: "14px 16px",
//                   borderRadius: 6,
//                   fontFamily: "monospace",
//                   boxShadow:
//                     "0 8px 25px rgba(0,0,0,.35)",
//                 }}
//               >
//                 <div
//                   style={{
//                     textAlign: "center",
//                     fontWeight: "bold",
//                     fontSize: 24,
//                   }}
//                 >
//                   {receipt.location}
//                 </div>

//                 <div
//                   style={{
//                     textAlign: "center",
//                     fontSize: 12,
//                     color: "#666",
//                     marginBottom: 8,
//                   }}
//                 >
//                   Receipt #{receipt.receiptId.slice(0,8)}
//                 </div>

//                 <div
//                   style={{
//                     borderTop: "2px dashed #000",
//                     margin: "8px 0",
//                   }}
//                 />
//                                 {GAME_ORDER.map((type) => {
//                   const bets = grouped[type] || [];

//                   if (bets.length === 0) return null;

//                   return (
//                     <div key={type}>
//                       <div
//                         style={{
//                           textAlign: "center",
//                           margin: "8px 0",
//                         }}
//                       >
//                         <span
//                           style={{
//                             background: "#102a63",
//                             color: "#fff",
//                             padding: "3px 12px",
//                             borderRadius: 4,
//                             fontWeight: "bold",
//                           }}
//                         >
//                           {GAME_LABELS[type]}
//                         </span>
//                       </div>

//                       {bets.map((bet) => (
//                         <div
//                           key={bet.id}
//                           style={{
//                             display: "grid",
//                             gridTemplateColumns: "1fr auto auto",
//                             columnGap: 10,
//                             lineHeight: "22px",
//                           }}
//                         >
//                           <span>{getNumbers(bet)}</span>
//                           <span>=</span>
//                           <strong>{getPwen(bet)}</strong>
//                         </div>
//                       ))}
//                     </div>
//                   );
//                 })}

//                 <div
//                   style={{
//                     borderTop: "2px dashed #000",
//                     margin: "10px 0",
//                   }}
//                 />

//                 <div
//                   style={{
//                     textAlign: "center",
//                     fontWeight: "bold",
//                     fontSize: 28,
//                   }}
//                 >
//                   *Total {receiptTotal}*
//                 </div>

//                 <div
//                   style={{
//                     borderTop: "2px dashed #000",
//                     margin: "10px 0",
//                   }}
//                 />

//                 <div
//                   style={{
//                     textAlign: "center",
//                     fontSize: 12,
//                   }}
//                 >
//                   <div>{fmtDate(receipt.createdAt)}</div>
//                   <div>{fmtTime(receipt.createdAt)}</div>
//                   <div>LoteNetsoft</div>
//                 </div>
//               </div>
//             );
//           })}
//         </div>
//       )}
//     </div>
//   );
// }

import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { toBlob } from "html-to-image";
import { FiShare2 } from "react-icons/fi";

const API =
  import.meta.env.VITE_API_URL ||
  "http://localhost:3001";

const GAME_LABELS = {
  yonchif: "Yon Chif",
  dechif: "Bòlèt",
  twachif: "Loto 3",
  katchif: "Loto 4",
  maryaj: "Maryaj",
};

const GAME_ORDER = [
  "dechif",
  "twachif",
  "maryaj",
  "katchif",
  "yonchif",
];

/* ================= STATUS ================= */

const STATUS_LABELS = {
  pending: "ANNATANT",
  won: "GENYEN",
  lost: "PÈDI",
  paid: "PEYE",
  void: "ANILE",
  cancelled: "ANILE",
};

const STATUS_COLORS = {
  pending: "#f59e0b",
  won: "#16a34a",
  lost: "#dc2626",
  paid: "#2563eb",
  void: "#6b7280",
  cancelled: "#6b7280",
};

const normalizeType = (type = "") =>
  String(type)
    .toLowerCase()
    .replace(/\s+/g, "");

const fmtDate = (d) => {
  if (!d) return "-";
  return new Date(d).toLocaleDateString();
};

const fmtTime = (d) => {
  if (!d) return "-";

  return new Date(d).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getLocation = (bet) =>
  bet.draw ||
  bet.location ||
  bet.lot ||
  bet.city ||
  "Unknown";

const getNumbers = (bet) => {
  const type = normalizeType(bet.type);

  if (type === "maryaj") {
    if (bet.part1 && bet.part2) {
      return `${bet.part1} x ${bet.part2}`;
    }

    if (bet.numbers) {
      return String(bet.numbers).replace("-", " x ");
    }
  }

  return bet.numbers || bet.number || "-";
};

const getPwen = (bet) =>
  Number(bet.pwen || bet.amount || 0);

/* ================= SHARE RECEIPT AS PNG ================= */

// Elements carrying this attribute (the share button) are left out of the PNG.
const NO_EXPORT_ATTR = "data-no-export";

const EXPORT_PIXEL_RATIO = 3; // 320px card -> 960px wide PNG

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Renders only the given receipt node to a PNG blob.
const renderReceiptPng = (node) => {
  // The share button is removed from the image, so also remove the
  // space it occupies on screen (otherwise a blank band is left).
  let excluded = 0;
  node.querySelectorAll(`[${NO_EXPORT_ATTR}]`).forEach((el) => {
    const marginTop =
      parseFloat(getComputedStyle(el).marginTop) || 0;
    excluded += el.offsetHeight + marginTop;
  });

  return toBlob(node, {
    width: node.offsetWidth,
    height: Math.ceil(node.offsetHeight - excluded),
    pixelRatio: EXPORT_PIXEL_RATIO,
    backgroundColor: "#ffffff",
    skipFonts: true,
    filter: (el) =>
      !(el.hasAttribute && el.hasAttribute(NO_EXPORT_ATTR)),
    // The on-screen card has a drop shadow and rounded corners that
    // would be cropped or leave transparent corners in the image.
    style: {
      boxShadow: "none",
      borderRadius: "0",
      margin: "0",
    },
  });
};

/* ================= GROUP RECEIPTS ================= */

const groupReceipts = (items) => {
  const receipts = {};

  items.forEach((bet) => {
    const receiptId =
      bet.receiptId || `old-${bet.id}`;

    if (!receipts[receiptId]) {
      receipts[receiptId] = {
        receiptId,
        location: getLocation(bet),
        createdAt: bet.createdAt,
        status: bet.status || "pending",
        bets: [],
      };
    }

    receipts[receiptId].bets.push(bet);
  });

  return Object.values(receipts).sort(
    (a, b) =>
      new Date(b.createdAt) -
      new Date(a.createdAt)
  );
};

export default function Fich() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [totalPwen, setTotalPwen] = useState(0);

  const mounted = useRef(true);
  useEffect(() => {
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        if (mounted.current) {
          setItems([]);
          setTotalPwen(0);
        }
        return;
      }

      const res = await axios.get(
        `${API}/api/bets/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = res.data || {};

      if (mounted.current) {
        setItems(
          Array.isArray(data.items)
            ? data.items
            : []
        );

        setTotalPwen(
          Number(data.totalPwen || 0)
        );
      }
    } catch (err) {
      console.error(err);

      if (mounted.current) {
        setItems([]);
        setTotalPwen(0);
      }
    } finally {
      if (!silent && mounted.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const tick = () => {
      if (
        document.visibilityState === "visible"
      ) {
        load({ silent: true });
      }
    };

    const interval = setInterval(
      tick,
      7000
    );

    window.addEventListener(
      "focus",
      tick
    );

    document.addEventListener(
      "visibilitychange",
      tick
    );

    return () => {
      clearInterval(interval);

      window.removeEventListener(
        "focus",
        tick
      );

      document.removeEventListener(
        "visibilitychange",
        tick
      );
    };
  }, []);

  const receipts = useMemo(
    () => groupReceipts(items),
    [items]
  );

  /* ===== share receipt ===== */

  const receiptRefs = useRef({});
  const [sharingId, setSharingId] = useState(null);
  const [shareMsg, setShareMsg] = useState({});

  const flashMsg = (receiptId, text) => {
    setShareMsg((m) => ({ ...m, [receiptId]: text }));
    setTimeout(() => {
      if (!mounted.current) return;
      setShareMsg((m) => {
        const next = { ...m };
        delete next[receiptId];
        return next;
      });
    }, 4000);
  };

  const shareReceipt = async (receipt) => {
    const node = receiptRefs.current[receipt.receiptId];
    if (!node || sharingId) return;

    setSharingId(receipt.receiptId);

    const filename = `fich-${String(receipt.receiptId).slice(0, 8)}.png`;

    try {
      const blob = await renderReceiptPng(node);
      if (!blob) throw new Error("PNG export failed");

      const file = new File([blob], filename, {
        type: "image/png",
      });

      const canShareFile =
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] });

      if (canShareFile) {
        try {
          await navigator.share({
            files: [file],
            title: "Fich pari mwen",
          });
          return;
        } catch (err) {
          // User closed the share sheet: nothing else to do.
          if (err && err.name === "AbortError") return;
          // Any other share failure (e.g. iOS expiring the tap
          // permission after rendering): fall back to download.
          console.warn("Share failed, downloading instead", err);
        }
      }

      downloadBlob(blob, filename);
      flashMsg(receipt.receiptId, "Fich la telechaje (PNG).");
    } catch (err) {
      console.error(err);
      flashMsg(
        receipt.receiptId,
        "Pa kapab pataje fich la. Eseye ankò."
      );
    } finally {
      if (mounted.current) setSharingId(null);
    }
  };

  return (
    <div
      style={{
        padding: "16px",
        background: "#000",
        minHeight: "100vh",
      }}
    >
      <h2
        style={{
          color: "#fff",
          textAlign: "center",
          marginBottom: 14,
        }}
      >
        Fich Pari Mwen Yo
      </h2>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 12,
          marginBottom: 20,
        }}
      >
        <button
          onClick={() => load()}
          disabled={loading}
          style={{
            background: "#ffc107",
            border: "none",
            borderRadius: 10,
            padding: "10px 16px",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          {loading
            ? "Chajman..."
            : "Rafrechi"}
        </button>

        <div
          style={{
            background: "#1f2937",
            color: "#fff",
            padding: "10px 16px",
            borderRadius: 10,
            fontWeight: "bold",
          }}
        >
          Total: {totalPwen} p
        </div>
      </div>

      {loading ? (
        <p
          style={{
            color: "#fff",
            textAlign: "center",
          }}
        >
          Chajman...
        </p>
      ) : receipts.length === 0 ? (
        <p
          style={{
            color: "#fff",
            textAlign: "center",
          }}
        >
          Pa gen pari ankò.
        </p>
      ) : (
        <div
          style={{
            display: "grid",
            gap: 24,
            justifyContent: "center",
          }}
        >
          {receipts.map((receipt) => {
            const grouped = {};

            receipt.bets.forEach((bet) => {
              const type = normalizeType(bet.type);

              if (!grouped[type]) {
                grouped[type] = [];
              }

              grouped[type].push(bet);
            });

            const receiptTotal = receipt.bets.reduce(
              (sum, bet) => sum + getPwen(bet),
              0
            );

            return (
              <div
                key={receipt.receiptId}
                ref={(el) => {
                  if (el) {
                    receiptRefs.current[receipt.receiptId] = el;
                  } else {
                    delete receiptRefs.current[receipt.receiptId];
                  }
                }}
                style={{
                  width: "320px",
                  background: "#fff",
                  color: "#000",
                  padding: "14px 16px",
                  borderRadius: 6,
                  fontFamily: "monospace",
                  boxShadow:
                    "0 8px 25px rgba(0,0,0,.35)",
                }}
              >
                <div
                  style={{
                    textAlign: "center",
                    fontWeight: "bold",
                    fontSize: 24,
                  }}
                >
                  {receipt.location}
                </div>

                <div
                  style={{
                    textAlign: "center",
                    fontSize: 12,
                    color: "#666",
                    marginBottom: 8,
                  }}
                >
                  Receipt #{receipt.receiptId.slice(0, 8)}
                </div>

                {/* ===== STATUS ===== */}

                <div
                  style={{
                    textAlign: "center",
                    marginBottom: 10,
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      padding: "5px 16px",
                      borderRadius: 20,
                      background:
                        STATUS_COLORS[
                        receipt.status
                        ] || "#6b7280",
                      color: "#fff",
                      fontWeight: "bold",
                      fontSize: 13,
                      letterSpacing: "0.5px",
                    }}
                  >
                    {STATUS_LABELS[
                      receipt.status
                    ] || "ANNATANT"}
                  </span>
                </div>

                <div
                  style={{
                    borderTop:
                      "2px dashed #000",
                    margin: "8px 0",
                  }}
                />

                {GAME_ORDER.map((type) => {
                  const bets =
                    grouped[type] || [];

                  if (bets.length === 0)
                    return null;

                  return (
                    <div key={type}>
                      <div
                        style={{
                          textAlign: "center",
                          margin: "8px 0",
                        }}
                      >
                        <span
                          style={{
                            background:
                              "#102a63",
                            color: "#fff",
                            padding:
                              "3px 12px",
                            borderRadius: 4,
                            fontWeight:
                              "bold",
                          }}
                        >
                          {GAME_LABELS[type]}
                        </span>
                      </div>

                      {bets.map((bet) => (
                        <div
                          key={bet.id}
                          style={{
                            display: "grid",
                            gridTemplateColumns:
                              "1fr auto auto",
                            columnGap: 10,
                            lineHeight:
                              "22px",
                          }}
                        >
                          <span>
                            {getNumbers(bet)}
                          </span>

                          <span>=</span>

                          <strong>
                            {getPwen(bet)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  );
                })}

                <div
                  style={{
                    borderTop:
                      "2px dashed #000",
                    margin: "10px 0",
                  }}
                />

                <div
                  style={{
                    textAlign: "center",
                    fontWeight: "bold",
                    fontSize: 28,
                  }}
                >
                  *Total {receiptTotal}*
                </div>

                <div
                  style={{
                    borderTop:
                      "2px dashed #000",
                    margin: "10px 0",
                  }}
                />                <div
                  style={{
                    textAlign: "center",
                    fontSize: 12,
                  }}
                >
                  <div>
                    {fmtDate(receipt.createdAt)}
                  </div>

                  <div>
                    {fmtTime(receipt.createdAt)}
                  </div>

                  <div>LoteNetsoft</div>
                </div>

                {/* ===== SHARE (not included in the PNG) ===== */}

                <div
                  {...{ [NO_EXPORT_ATTR]: "true" }}
                  style={{ marginTop: 12 }}
                >
                  <button
                    type="button"
                    onClick={() => shareReceipt(receipt)}
                    disabled={sharingId === receipt.receiptId}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      background: "#16a34a",
                      color: "#fff",
                      border: "none",
                      borderRadius: 10,
                      padding: "11px 14px",
                      fontWeight: "bold",
                      fontSize: 15,
                      fontFamily: "inherit",
                      cursor:
                        sharingId === receipt.receiptId
                          ? "wait"
                          : "pointer",
                      opacity:
                        sharingId === receipt.receiptId ? 0.7 : 1,
                    }}
                  >
                    <FiShare2 size={18} aria-hidden="true" />
                    {sharingId === receipt.receiptId
                      ? "Ap prepare..."
                      : "Pataje fich mwen"}
                  </button>

                  {shareMsg[receipt.receiptId] && (
                    <div
                      role="status"
                      style={{
                        marginTop: 6,
                        textAlign: "center",
                        fontSize: 12,
                        color: "#444",
                      }}
                    >
                      {shareMsg[receipt.receiptId]}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}