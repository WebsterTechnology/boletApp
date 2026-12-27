// src/App.tsx
import React, { useEffect, useState, type ReactNode } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";

import Header from "./components/Header";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import LoginModal from "./components/LoginModal";
import RegisterModal from "./components/RegisterModal";
import PlayPage from "./pages/PlayPage";
import BuyCreditPage from "./pages/BuyCreditPage";
import CreditCardForm from "./pages/CreditCardForm";
import PixPayment from "./pages/PixPayment";
import Fich from "./pages/Fich";
import AdminDashboard from "./pages/AdminDashboard";
import AdminBets from "./pages/AdminBets";
import AdminClaims from "./pages/AdminClaims"; // ✅ NEW (admin claims manager)
import Support from "./pages/Support";
import InfinitePayment from "./pages/InfinitePayment";
import CompleteProfile from "./pages/CompleteProfile";
import ChatWidget from "./components/ChatWidget";
import Balans from "./pages/Balans";
import SolPage from "./pages/SolPage";
import DeveloperMaintenance from "./pages/DeveloperMaintenance";
import DrawResults from "./pages/DrawResults";
import AdminDrawResults from "./pages/AdminDrawResults";

// -------- Guard (supports admin-only) --------
function ProtectedRoute({ children, requireAdmin = false }: { children: ReactNode; requireAdmin?: boolean }) {
  const token = localStorage.getItem("token");
  const isAdmin = (() => {
    try {
      return JSON.parse(localStorage.getItem("isAdmin") ?? "false") === true;
    } catch {
      return false;
    }
  })();

  if (!token) return <Navigate to="/" replace />;
  if (requireAdmin && !isAdmin) return <Navigate to="/" replace />;

  if (!isAdmin) {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const complete = !!(user.fullName && user.email);
      if (!complete && window.location.pathname !== "/complete-profile") {
        return <Navigate to="/complete-profile" replace />;
      }
    } catch {
      return <Navigate to="/complete-profile" replace />;
    }
  }
  return children;
}

function App() {
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [siteStatus, setSiteStatus] = useState<{ maintenance: boolean | null; connectionIssue: boolean }>({
    maintenance: null,
    connectionIssue: false,
  });
  const isDeveloperPath = window.location.pathname === "/developer/maintenance";

  useEffect(() => {
    if (isDeveloperPath) return;
    let mounted = true;
    let retryTimer: number | undefined;
    let requestTimer: number | undefined;
    let request: AbortController | undefined;

    const check = async () => {
      const controller = new AbortController();
      request = controller;
      requestTimer = window.setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:3001"}/api/developer/status`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Status unavailable");
        const data = await response.json();
        if (typeof data?.maintenance !== "boolean") throw new Error("Invalid maintenance status");
        if (mounted) setSiteStatus({ maintenance: data.maintenance, connectionIssue: false });
      } catch {
        // A network error does not change the last confirmed maintenance state.
        if (mounted) setSiteStatus((previous) => ({ ...previous, connectionIssue: true }));
      } finally {
        window.clearTimeout(requestTimer);
        if (mounted) retryTimer = window.setTimeout(() => void check(), 15000);
      }
    };

    void check();
    return () => {
      mounted = false;
      window.clearTimeout(requestTimer);
      window.clearTimeout(retryTimer);
      request?.abort();
    };
  }, [isDeveloperPath]);

  const openLogin = () => {
    if (localStorage.getItem("token")) return;
    setShowRegister(false);
    setShowLogin(true);
  };

  // Keep axios Authorization header in sync with localStorage token.
  useEffect(() => {
    const applyAuthHeader = () => {
      const t = localStorage.getItem("token");
      if (t) axios.defaults.headers.common.Authorization = `Bearer ${t}`;
      else delete axios.defaults.headers.common.Authorization;
    };
    applyAuthHeader();

    // Update when other tabs log in/out or when app dispatches a custom event.
    const onStorage = (e: StorageEvent) => {
      if (e.key === "token") applyAuthHeader();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("authChanged", applyAuthHeader);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("authChanged", applyAuthHeader);
    };
  }, []);

  if (isDeveloperPath) return <DeveloperMaintenance />;
  const { maintenance, connectionIssue } = siteStatus;
  const connectionNotice = "Koneksyon an koupe pou yon ti moman. N ap eseye ankò…";
  if (maintenance === null) return <main role="status" style={{ padding: 40, textAlign: "center" }}>HTNovaTech — {connectionIssue ? connectionNotice : "Ap chaje…"}</main>;
  if (maintenance) return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#101827", color: "white", padding: 24, textAlign: "center" }}><div><h1>HTNovaTech</h1><h2>Sit entènèt la an antretyen</h2><p>Nou pral retounen byento. Mèsi pou pasyans ou.</p></div></main>;

  return (
    <>
      <Header openLogin={openLogin} />
      {connectionIssue && (
        <div role="status" style={{ padding: "8px 16px", textAlign: "center", background: "#fff4ce", color: "#453400" }}>
          {connectionNotice}
        </div>
      )}

      <Routes>
        <Route path="/" element={<Home openLogin={openLogin} />} />
        <Route path="/rezilta" element={<DrawResults />} />
        <Route path="/admin/rezilta" element={<ProtectedRoute requireAdmin><AdminDrawResults /></ProtectedRoute>} />

        <Route path="/complete-profile" element={<ProtectedRoute><CompleteProfile /></ProtectedRoute>} />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/game"
          element={
            <ProtectedRoute>
              <PlayPage />
            </ProtectedRoute>
          }
        />

        <Route path="/sol" element={<ProtectedRoute><SolPage /></ProtectedRoute>} />
        <Route path="/balans" element={<ProtectedRoute><Balans /></ProtectedRoute>} />

        <Route
          path="/buy-credits"
          element={
            <ProtectedRoute>
              <BuyCreditPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/credit-card"
          element={
            <ProtectedRoute>
              <CreditCardForm />
            </ProtectedRoute>
          }
        />

        <Route
          path="/pix-payment"
          element={
            <ProtectedRoute>
              <PixPayment />
            </ProtectedRoute>
          }
        />

        <Route
          path="/infinite-payment"
          element={
            <ProtectedRoute>
              <InfinitePayment />
            </ProtectedRoute>
          }
        />

        {/* User bets (Fich) */}
        <Route
          path="/fich"
          element={
            <ProtectedRoute>
              <Fich />
            </ProtectedRoute>
          }
        />

        {/* Admin pages */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute requireAdmin>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/support" element={<Support />} />
        <Route
          path="/admin/bets"
          element={
            <ProtectedRoute requireAdmin>
              <AdminBets />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/claims"
          element={
            <ProtectedRoute requireAdmin>
              <AdminClaims />
            </ProtectedRoute>
          }
        />

        {/* Redirect unknown routes to Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {showLogin && !localStorage.getItem("token") && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          openRegister={() => {
            setShowLogin(false);
            setShowRegister(true);
          }}
        />
      )}

      {showRegister && !localStorage.getItem("token") && <RegisterModal onClose={() => setShowRegister(false)} />}

      <ChatWidget />
      <div id="recaptcha-container" />
    </>
  );
}

export default App;

