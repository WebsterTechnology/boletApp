import { Link, useNavigate } from "react-router-dom";
import styles from "./Home.module.css";
import lottoImage from "../assets/htnovatech-banner.svg";
import solSavingsImage from "../assets/sol-community-savings.svg";

const services = [
  {
    path: "/game",
    title: "Loto",
    description: "Jwenn jwèt ak rezilta tiraj yo.",
    image: lottoImage,
    action: "Antre nan Loto",
    primary: true,
  },
  {
    path: "/sol",
    title: "Sòl",
    description: "Mete lajan sou kote, ti pa ti pa.",
    image: solSavingsImage,
    action: "Antre nan Sòl",
    primary: false,
  },
] as const;

export default function Home({ openLogin }: { openLogin: () => void }) {
  const navigate = useNavigate();

  function enter(destination: (typeof services)[number]["path"]) {
    if (localStorage.getItem("token")) {
      navigate(destination);
      return;
    }
    sessionStorage.setItem("postAuthDestination", destination);
    openLogin();
  }

  return (
    <main className={styles.container}>
      <div className={styles.content}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>Byenvini</p>
          <h1>Chwazi yon sèvis</h1>
          <p className={styles.subtitle}>Loto ak Sòl, nan menm espas la.</p>
        </div>

        <div className={styles.grid}>
          {services.map((service) => (
            <article className={styles.card} key={service.path}>
              <img
                className={`${styles.art} ${service.primary ? styles.artLoto : styles.artSol}`}
                src={service.image}
                alt=""
              />
              <div className={styles.body}>
                <h2>{service.title}</h2>
                <p>{service.description}</p>
                <button
                  type="button"
                  className={`${styles.action} ${service.primary ? styles.primary : ""}`}
                  onClick={() => enter(service.path)}
                >
                  {service.action}
                  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12h15m-6-6 6 6-6 6" />
                  </svg>
                </button>
              </div>
            </article>
          ))}
        </div>

        <footer className={styles.footer}>
          <Link to="/support">Èd ak sipò</Link>
          <span>htnovatech.com</span>
        </footer>
      </div>
    </main>
  );
}
