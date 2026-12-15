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
    const dialog = dialogRef.current;
    dialog?.setAttribute("data-htn-native-install", "");
    try {
      await installEvent.prompt();
      if ((await installEvent.userChoice).outcome === 'accepted') dismiss();
    } catch {
      // Keep the manual steps visible when the native prompt cannot open.
    } finally {
      dialog?.removeAttribute("data-htn-native-install");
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
        <ol className="htn-install-ios-steps">
          <li>
            Nan <strong>Safari</strong>, gade ba adrès la anba ekran an.
            Peze ikòn ki gen twa ti liy yo, <strong>agoch htnovatech.com</strong>.
            <div className="htn-install-address-example" aria-hidden="true">
              <span className="htn-install-menu-example">
                <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M4 6h16M4 12h13M4 18h9" />
                </svg>
              </span>
              <span>htnovatech.com</span>
            </div>
          </li>
          <li>
            Nan meni ki louvri a, peze <strong>Share</strong>{' '}
            <svg className="htn-install-share-icon" aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 15V2m-4 4 4-4 4 4M8 9H5v13h14V9h-3" />
            </svg>
            <small>Si w deja wè ikòn Share la nan ba Safari a, peze l dirèkteman.</small>
          </li>
          <li>
            Desann nan lis la epi peze <strong>Add to Home Screen</strong>.
            Aktive <strong>Open as Web App</strong> si li parèt, epi peze <strong>Add</strong>.
          </li>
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
