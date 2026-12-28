'use client';
import { useEffect, useSyncExternalStore } from 'react';

type InstallPrompt = Event & {prompt: () => Promise<unknown>};
let installPrompt: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(f => f());
if (typeof window !== 'undefined') {
  // Chrome fires this once, possibly before the install page is open.
  window.addEventListener('beforeinstallprompt', e => {e.preventDefault(); installPrompt = e as InstallPrompt; notify();});
  window.addEventListener('appinstalled', () => {installPrompt = null; notify();});
}
export function useInstallPrompt() {
  return useSyncExternalStore(f => {listeners.add(f); return () => {listeners.delete(f);};}, () => installPrompt, () => null);
}
export function useOnline() {
  return useSyncExternalStore(f => {
    window.addEventListener('online', f); window.addEventListener('offline', f);
    return () => {window.removeEventListener('online', f); window.removeEventListener('offline', f);};
  }, () => navigator.onLine, () => true);
}
export default function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
