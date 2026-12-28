import type { Metadata } from 'next';
import InstallButton from './install-button';
export const metadata: Metadata = {title: 'Install Rooms — Hyphenate'};
export default function InstallPage() {
  return <main className="signin-page"><div className="signin-card install-card">
    <span className="eyebrow">HYPHENATE · NEW YORK</span>
    <h1>Rooms, on your phone.</h1>
    <p>Add Rooms to your home screen and open it like any other app. There’s nothing to download from a store.</p>
    <InstallButton/>
    <h2>iPhone</h2>
    <ol>
      <li>Open this page in <strong>Safari</strong>.</li>
      <li>Tap <strong>Share</strong>. You may need to tap <strong>•••</strong> first.</li>
      <li>Choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
    </ol>
    <h2>Android</h2>
    <ol>
      <li>Open this page in <strong>Chrome</strong>.</li>
      <li>Tap the <strong>⋮</strong> menu.</li>
      <li>Choose <strong>Add to Home screen</strong> or <strong>Install app</strong>, then confirm.</li>
    </ol>
    <p>Open Rooms from its new icon and sign in with your work Google account. Booking needs an internet connection.</p>
    <a className="text-button" href="/">Go to Rooms</a>
  </div></main>;
}
