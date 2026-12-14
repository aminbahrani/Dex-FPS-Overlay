import type { Settings } from '../types';
type General = Settings['general'];
const ROWS: [keyof General, string][] = [
  ['startup', 'Start with Windows'],
  ['minimized', 'Open minimized to tray'],
  ['autoShow', 'Auto-show overlay when a game opens'],
  ['hideOutsideGame', 'Hide outside game'],
];
export function GeneralToggles({ general, onToggle }: { general: General; onToggle(k: keyof General): void }) {
  return (
    <div class="general">
      <span class="section-label">General</span>
      {ROWS.map(([k, label]) => (
        <div key={k} class={general[k] ? 'toggle-row on' : 'toggle-row'} role="switch" aria-checked={general[k]} onClick={() => onToggle(k)}>
          <span class="toggle-label">{label}</span>
          <span class="switch"><span class="switch-knob" /></span>
        </div>
      ))}
    </div>
  );
}
