'use client';
import { useInstallPrompt } from '../pwa';
export default function InstallButton() {
  const prompt = useInstallPrompt();
  return prompt ? <button className="primary" onClick={() => prompt.prompt()}>Install Rooms <span>→</span></button> : null;
}
