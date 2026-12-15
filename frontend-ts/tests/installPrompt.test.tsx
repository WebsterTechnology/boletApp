import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import InstallPrompt from '../src/components/InstallPrompt';

const TITLE = 'Enstale aplikasyon an';

function setDevice(userAgent: string, standalone = false) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: standalone })));
}

const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');

beforeEach(() => {
  sessionStorage.clear();
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value(this: HTMLDialogElement) { this.setAttribute('open', ''); },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (originalShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal);
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
});

describe('first-visit install prompt', () => {
  it('shows iPhone steps and remembers a dismissal in the same session', () => {
    setDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile Safari');
    const first = render(<InstallPrompt />);
    expect(screen.getByRole('dialog', { name: TITLE })).toBeVisible();
    expect(screen.getByText('agoch htnovatech.com')).toBeVisible();
    expect(screen.getByText('Share', { exact: true })).toBeVisible();
    expect(screen.getByText('Add to Home Screen')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Pa kounye a' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    first.unmount();
    render(<InstallPrompt />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('uses the native Android prompt when the browser supplies it', async () => {
    setDevice('Mozilla/5.0 (Linux; Android 15) Chrome Mobile');
    render(<InstallPrompt />);
    expect(screen.getByText('Install app')).toBeVisible();
    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    });
    act(() => { window.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(true);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Enstale kounye a' })); });
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not prompt when installed in standalone mode', () => {
    setDevice('Mozilla/5.0 (Linux; Android 15)', true);
    render(<InstallPrompt />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not show the mobile prompt on desktop', () => {
    setDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome');
    render(<InstallPrompt />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
