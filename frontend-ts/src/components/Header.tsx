import React, { useState, useEffect } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import BurgerMenu from "./BurgerMenu";
import styles from "../style/Header.module.css";
import logoFull from "../assets/logo.png";
import logoSmall from "../assets/loto.png";
import { FaBell } from "react-icons/fa";
import NotificationPanel from "./NotificationPanel";
import { useNotifications } from "../context/NotificationContext";

const Header = ({ openLogin }: { openLogin: () => void }) => {
  const [userPhone, setUserPhone] = useState(localStorage.getItem("userPhone"));
  const [showNotif, setShowNotif] = useState(false);
  const navigate = useNavigate();
  const pathname = useLocation().pathname;
  const isHome = pathname === "/";
  const isSol = pathname === "/sol";
  const isBoletGame = pathname === "/game";
  const { unreadCount } = useNotifications();

  useEffect(() => {
    const checkUser = () => {
      setUserPhone(localStorage.getItem("userPhone"));
    };
    checkUser();
    window.addEventListener("storage", checkUser);
    window.addEventListener("userLoggedIn", checkUser);
    return () => {
      window.removeEventListener("storage", checkUser);
      window.removeEventListener("userLoggedIn", checkUser);
    };
  }, []);

  return (
    <header className={`${styles.header} ${isHome ? styles.homeHeader : ""}`}>
      <div className={styles.container}>
        {/* LEFT */}
        <div className={styles.left}>
          <BurgerMenu />
          {!(isSol || isBoletGame) && <Link to="/" className={styles.logoLink}>
            {isHome ? (
              <>
                <img src={logoSmall} className={styles.homeMark} alt="" />
                <span className={styles.homeName}>HTNovaTech</span>
              </>
            ) : (
              <>
                <img src={logoFull} className={styles.logoFull} alt="Logo" />
                <img src={logoSmall} className={styles.logoSmall} alt="Logo" />
              </>
            )}
          </Link>}

          {(isSol || isBoletGame) && <Link to={isSol ? "/game" : "/sol"} className={styles.switchProduct} aria-label={isSol ? "Jwe Bolèt" : "Rantre nan Sòl"}>
            <span className={styles.switchFull}>{isSol ? "🎲 Jwe Bolèt" : "💰 Rantre nan Sòl"}</span>
            <span className={styles.switchSmall}>{isSol ? "🎲 Jwe Bolèt" : "💰 Rantre nan Sòl"}</span>
          </Link>}

          <nav className={styles.nav}>
            <NavLink
              to="/rezilta"
              className={({ isActive }) =>
                isActive ? `${styles.link} ${styles.active}` : styles.link
              }
            >
              Rezilta
            </NavLink>
          </nav>
        </div>

        {/* RIGHT */}
        <div className={styles.right}>
          {!userPhone ? (
            <Link to="#" className={styles.login} onClick={openLogin}>
              Konekte
            </Link>
          ) : (
            <div className={styles.pointsContainer}>
              <button className={styles.buyButton} onClick={() => navigate("/balans")}>
                💰 Balans
              </button>

              <button
                className={`${styles.bellButton} ${unreadCount > 0 ? styles.hasNotifications : ""}`}
                onClick={() => setShowNotif(!showNotif)}
              >
                <FaBell size={20} />
                {unreadCount > 0 && <span className={styles.unreadBadge}>{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </button>
            </div>
          )}
        </div>
      </div>

      {showNotif && <NotificationPanel onClose={() => setShowNotif(false)} />}

    </header>
  );
};

export default Header;

