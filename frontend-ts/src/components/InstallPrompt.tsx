import { useEffect, useRef, useState } from 'react';
import './InstallPrompt.css';

type InstallEvent = Event & {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const DISMISSED_KEY = 'htnova:install-dismissed';

function installerForDevice() {
  const { userAgent, platform, maxTouchPoints } = navigator;
  if (/iPhone|iPod|iPad/i.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1)) {
    return 'ios';
  }
  return /Android/i.test(userAgent) ? 'android' : null;
}

function shouldOfferInstall() {
  if ((navigator as Navigator & { standalone?: boolean }).standalone ||
      window.matchMedia('(display-mode: standalone)').matches) return false;
  try {
    return sessionStorage.getItem(DISMISSED_KEY) !== '1';
  } catch {
    return true;
  }
}

export default function InstallPrompt() {
  const [platform] = useState(installerForDevice);
  const [visible, setVisible] = useState(() => !!platform && shouldOfferInstall());
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!visible) return;
    dialogRef.current?.showModal();

    const onPrompt = (event: Event) => {
      if (platform !== 'android') return;
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };
    const onInstalled = () => setVisible(false);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [platform, visible]);

  function dismiss() {
    try {
      sessionStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // The visitor can still close the prompt when storage is blocked.
    }
    setVisible(false);
  }

  async function install() {
    if (!installEvent) return;
    setInstallEvent(null);
    try {
      await installEvent.prompt();
      if ((await installEvent.userChoice).outcome === 'accepted') dismiss();
    } catch {
      // Keep the manual steps visible when the native prompt cannot open.
    }
  }

  if (!visible) return null;

  return (
    <dialog
      ref={dialogRef}
      className="htn-install"
      aria-labelledby="htn-install-title"
      aria-describedby="htn-install-description"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
    >
      <img src="/icons/htnova-192.png" alt="" width="64" height="64" />
      <h1 id="htn-install-title">Enstale aplikasyon an</h1>
      <p id="htn-install-description">Ajoute HTNovaTech sou ekran dakèy telefòn ou.</p>
      {platform === 'ios' ? (
        <ol>
          <li>Louvri sit la nan <strong>Safari</strong>.</li>
          <li>Peze <strong>Share</strong>, epi <strong>Add to Home Screen</strong>.</li>
          <li>Aktive <strong>Open as Web App</strong> si li parèt, epi peze <strong>Add</strong>.</li>
        </ol>
      ) : (
        <>
          {installEvent && <button className="htn-install-primary" type="button" onClick={install}>Enstale kounye a</button>}
          {!installEvent && (
            <ol>
              <li>Louvri sit la nan <strong>Chrome</strong>.</li>
              <li>Peze meni <strong>⋮</strong>, epi <strong>Add to Home screen</strong> oswa <strong>Install app</strong>.</li>
            </ol>
          )}
        </>
      )}
      <button className="htn-install-dismiss" type="button" onClick={dismiss}>Pa kounye a</button>
    </dialog>
  );
}
