import { useEffect, useRef } from "react";
import { FaEdit, FaTrash, FaRedo } from "react-icons/fa";
import { useBet } from "../context/BetContext";
import styles from "../style/BetForm.module.css";
import type { CartBet } from "../types/bet";
import { keepDraftInputFocus } from "./draftKeyboard";

export interface BetSlipProps {
  onEdit?: (bet: CartBet) => void;
  onSubmit?: () => void;
  title?: string;
  disabledNumbers?: string[];
}

/** Only a two-digit Bòlèt draft whose two digits differ has a distinct reverse. */
export function reversedDraftNumber(bet: CartBet): string | null {
  if (bet.type !== "De Chif" || !bet.number || !/^\d{2}$/.test(bet.number) || bet.number[0] === bet.number[1]) return null;
  return bet.number[1] + bet.number[0];
}

export default function BetSlip({
  onEdit,
  onSubmit,
  title = "Pending Bets",
  disabledNumbers = [],
}: BetSlipProps) {
  const { bets, addBet, deleteBet, total } = useBet();
  const listRef = useRef<HTMLDivElement>(null);
  const count = useRef(bets.length);
  useEffect(() => {
    if (bets.length > count.current && listRef.current) {
      // Scroll only inside the fich when typing; do not scroll the page.
      const newest = listRef.current.querySelector<HTMLElement>(`[data-draft-row-id="${bets[bets.length - 1].id}"]`);
      if (newest) {
        const rowBox = newest.getBoundingClientRect();
        const listBox = listRef.current.getBoundingClientRect();
        if (rowBox.bottom > listBox.bottom) listRef.current.scrollTop += rowBox.bottom - listBox.bottom;
        else if (rowBox.top < listBox.top) listRef.current.scrollTop -= listBox.top - rowBox.top;
      }
    }
    count.current = bets.length;
  }, [bets.length]);

  const groupedBets: Record<string, CartBet[]> = {};
  for (const bet of bets) (groupedBets[bet.type] ||= []).push(bet);

  function reverse(bet: CartBet) {
    const number = reversedDraftNumber(bet);
    if (!number || !Number.isSafeInteger(bet.amount) || bet.amount <= 0) return;
    if (disabledNumbers.includes(number)) return alert(`Nimewo ${number} dezaktive.`);
    // The same number/amount is already visible in the local draft. Never add
    // a second copy by accident when a user taps the reverse icon again.
    if (bets.some(row => row.type === "De Chif" && row.number === number && row.amount === bet.amount)) return;
    let available = 0;
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      available = Number(user.points ?? localStorage.getItem("userPoints") ?? 0) + Number(user.withdrawablePoints ?? 0);
    } catch { available = Number(localStorage.getItem("userPoints") || 0); }
    if (!Number.isFinite(available) || total + bet.amount > available) {
      return alert("Ou pa gen ase pwen.");
    }
    // Only modify the unsent, client-side fich. Finalizing still requires the
    // customer's separate, existing location selection and confirmation.
    addBet({ type: "De Chif", number, amount: bet.amount });
  }

  return (
    <section className={styles.draftSlip} aria-label="Pending Bets">
      <h3 className={styles.draftTitle}>{title}</h3>
      <div className={styles.draftDash}/>
      <div className={styles.draftList} ref={listRef} tabIndex={0} aria-label="Nimewo nan fich la">
        {bets.length === 0 ? <p className={styles.draftEmpty}>Pa gen pari ankò</p> :
          Object.entries(groupedBets).map(([type, typeBets]) => (
            <div key={type}>
              <div className={styles.draftLabel}><span>{type}</span></div>
              {typeBets.map(bet => {
                const reversed = reversedDraftNumber(bet);
                const alreadyAdded = reversed && bets.some(row => row.type === "De Chif" && row.number === reversed && row.amount === bet.amount);
                const name = bet.display || bet.number || "";
                return <div key={bet.id} data-draft-row-id={bet.id} className={styles.draftRow}>
                  <span className={styles.draftNumber}>
                    {name}
                    {reversed && !alreadyAdded && <button type="button" className={styles.reverseButton}
                      aria-label={`Ranvèse ${name} pou ${reversed}`} title={`Ajoute ${reversed} = ${bet.amount}`}
                      onPointerDown={keepDraftInputFocus} onClick={() => reverse(bet)}><FaRedo aria-hidden="true"/></button>}
                  </span>
                  <div className={styles.draftActions}>
                    <button type="button" aria-label={`Modifye ${name}`} onPointerDown={keepDraftInputFocus}
                      onClick={() => onEdit?.(bet)}><FaEdit aria-hidden="true"/></button>
                    <button type="button" aria-label={`Retire ${name}`} onPointerDown={keepDraftInputFocus}
                      onClick={() => deleteBet(bet.id)}><FaTrash aria-hidden="true"/></button>
                  </div>
                  <strong className={styles.draftAmount}>= {bet.amount}</strong>
                </div>;
              })}
            </div>
          ))}
      </div>
      <div className={styles.draftDash}/>
      <div className={styles.draftTotal} aria-live="polite">*Total {total}*</div>
      <div className={styles.draftDash}/>
      {onSubmit && <button type="button" className={styles.submitBtn} onClick={onSubmit}>Soumèt Pari</button>}
    </section>
  );
}
