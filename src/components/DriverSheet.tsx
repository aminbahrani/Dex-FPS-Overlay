import type { DriverState } from '../types';

interface Props {
  driver: DriverState;
  onInstall(): void;
  onClose(): void;
}

/** Bottom sheet that offers the PawnIO driver and follows the install through `driver`. */
export function DriverSheet({ driver, onInstall, onClose }: Props) {
  return (
    // The scrim closes the sheet, except while installing.
    <div class="scrim" onClick={() => driver !== 'installing' && onClose()}>
      <div class="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {driver === 'installing' ? (
          <>
            <div class="sheet-installing">
              <span class="spinner" />
              <span class="sheet-title">Installing PawnIO…</span>
            </div>
            <span class="sheet-text">
              If Windows asks for permission, click "Yes". Do not close this window.
            </span>
            <div class="progress">
              <div class="progress-bar" />
            </div>
          </>
        ) : driver === 'failed' ? (
          <>
            <span class="sheet-title err">Failed to install driver</span>
            <span class="sheet-text">
              Administrator permission was denied or the installation was blocked by your antivirus. Other metrics will continue to work normally.
            </span>
            <div class="sheet-actions">
              <button class="btn-secondary" onClick={onClose}>
                Not now
              </button>
              <button class="btn-primary" onClick={onInstall}>
                Try again
              </button>
            </div>
          </>
        ) : (
          <>
            <span class="sheet-title">CPU temperature requires a driver</span>
            <span class="sheet-text">
              To read the CPU sensor, the app uses PawnIO — a free, digitally signed driver. Installation takes just a few seconds, and Windows will ask for administrator permission.
            </span>
            <div class="sheet-actions">
              <button class="btn-secondary" onClick={onClose}>
                Not now
              </button>
              <button class="btn-primary" onClick={onInstall}>
                Install
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
