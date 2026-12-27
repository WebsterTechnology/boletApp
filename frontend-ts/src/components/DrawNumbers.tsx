import { drawBalls } from "../api/drawResults";
import styles from "../pages/DrawResults.module.css";

export default function DrawNumbers({firstLo, secondLo, thirdLo}: {firstLo: string; secondLo: string; thirdLo: string}) {
  const [firstDigit, firstPair, second, third] = drawBalls(firstLo, secondLo, thirdLo);
  return <>
    <div className={styles.firstGroup} role="group" aria-label={"Premye Lò " + firstLo}>
      <span className={styles.ball} aria-hidden="true">{firstDigit}</span>
      <span className={styles.ball} aria-hidden="true">{firstPair}</span>
    </div>
    <div className={styles.otherGroup} role="group" aria-label={"Dezyèm Lò " + secondLo}><span className={styles.ball} aria-hidden="true">{second}</span></div>
    <div className={styles.otherGroup} role="group" aria-label={"Twazyèm Lò " + thirdLo}><span className={styles.ball} aria-hidden="true">{third}</span></div>
  </>;
}
