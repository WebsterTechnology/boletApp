import React, { useState, useEffect, useRef } from "react"; // ✅ add useEffect
import { flushSync } from "react-dom";
import { useNavigate } from "react-router-dom"; // ✅ add this
import styles from "./PlayPage.module.css";
import YonChif from "../components/YonChif";
import DeChif from "../components/DeChif"; // ✅ NEW
import Maryaj from "../components/Maryaj";
import TwaChif from "../components/TwaChif";
import Katchif from "../components/Katchif"; // ✅ NEW
import Video from "../components/Video";
//import BetCart from "../components/BetCart";

const PlayPage = () => {
  const [mode, setMode] = useState("yon_chif");
  const [loading, setLoading] = useState(true); // ✅ NEW
  const navigate = useNavigate();
  const pageRef = useRef<HTMLDivElement>(null);

  function selectMode(next: string) {
    if (next === mode) return;
    const page = pageRef.current;
    if (page?.dataset.draftPageKeyboardOpen === "true") {
      // During a touch gesture, mount and focus the new numeric field together.
      // This lets mobile browsers keep the keypad open when switching games.
      flushSync(() => setMode(next));
      page.querySelector<HTMLInputElement>('[data-draft-form] input[inputmode="numeric"]')?.focus({ preventScroll: true });
    } else {
      setMode(next);
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/");
      return;
    }

    fetch("/api/auth/verify", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(res => {
        if (!res.ok) throw new Error();
        setLoading(false); // ✅ allow page
      })
      .catch(() => {
        localStorage.removeItem("token");
        navigate("/");
      });
  }, [navigate]);

  // ⛔ BLOCK UI until verified
  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className={styles.playPage} ref={pageRef} data-draft-page>
      <nav className={styles.modeSelector} aria-label="Chwazi jwèt" onPointerDown={event => {
        if (pageRef.current?.dataset.draftPageKeyboardOpen === "true" && event.target instanceof HTMLButtonElement) event.preventDefault();
      }}>
        <button
          className={mode === "yon_chif" ? styles.active : ""}
          type="button" aria-pressed={mode === "yon_chif"}
          onClick={() => selectMode("yon_chif")}
        >
          Yon Chif
        </button>

        <button
          className={mode === "de_chif" ? styles.active : ""}
          type="button" aria-pressed={mode === "de_chif"}
          onClick={() => selectMode("de_chif")}
        >
          Bòlèt
        </button>

        <button
          className={mode === "maryaj" ? styles.active : ""}
          type="button" aria-pressed={mode === "maryaj"}
          onClick={() => selectMode("maryaj")}
        >
          Maryaj
        </button>

        <button
          className={mode === "twa_chif" ? styles.active : ""}
          type="button" aria-pressed={mode === "twa_chif"}
          onClick={() => selectMode("twa_chif")}
        >
          Twa Chif
        </button>

        <button
          className={mode === "katchif" ? styles.active : ""}
          type="button" aria-pressed={mode === "katchif"}
          onClick={() => selectMode("katchif")}
        >
          Katchif
        </button>
      </nav>

      <div className={styles.content}>
        {mode === "yon_chif" && <YonChif />}
        {mode === "de_chif" && <DeChif />}
        {mode === "maryaj" && <Maryaj />}
        {mode === "twa_chif" && <TwaChif />}
        {mode === "katchif" && <Katchif />}
      </div>

      {/* ⬇️ Unified cart always visible */}
      {/* <div className={styles.cartSection}>
        <BetCart />
      </div> */}

      <Video />
    </div>
  );
};

export default PlayPage;

