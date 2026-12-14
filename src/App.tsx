import { useEffect, useRef, useState } from 'preact/hooks';
import { DriverSheet } from './components/DriverSheet';
import { GeneralToggles } from './components/GeneralToggles';
import { MetricPills } from './components/MetricPills';
import { Preview } from './components/Preview';
import { Segmented } from './components/Segmented';
import { Slider } from './components/Slider';
import { ShortcutField } from './components/ShortcutField';
import { StatusRow } from './components/StatusRow';
import { TitleBar } from './components/TitleBar';
import { Toast } from './components/Toast';
import { api } from './ipc';
import { exampleSample, nextExample } from './mock';
import type { AppState, DriverState, Metrics, MetricsSample, Settings, Style, Theme } from './types';

type SettingsPatch = Partial<Omit<Settings, 'metrics' | 'general'>> & { metrics?: Partial<Metrics>; general?: Partial<Settings['general']> };

const merge = (s: Settings, p: SettingsPatch): Settings => ({ ...s, ...p, metrics: { ...s.metrics, ...p.metrics }, general: { ...s.general, ...p.general } });
const NO_DATA: MetricsSample = { fps: null, frametimeMs: null, graph: [], graphMaxMs: 0, gpuUse: null, gpuTemp: null, cpuUse: null, cpuTemp: null };

const STYLES: [Style, string][] = [['line', 'Line'], ['card', 'Card']];
const THEMES: [Theme, string][] = [['dark', 'Dark'], ['light', 'Light']];
const FONTS: [string, string][] = [
  ["'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif", 'Segoe UI (Default)'],
  ["'Inter', system-ui, sans-serif", 'Inter'],
  ["'Roboto', system-ui, sans-serif", 'Roboto'],
  ["'JetBrains Mono', monospace", 'JetBrains Mono'],
];

function useExampleSample(active: boolean): MetricsSample {
  const [sample, setSample] = useState(exampleSample);
  useEffect(() => { if (!active) return; const id = setInterval(() => setSample(nextExample), 500); return () => clearInterval(id); }, [active]);
  return sample;
}

export function App() {
  const [st, setSt] = useState<AppState | null>(null);
  const [live, setLive] = useState<MetricsSample | null>(null);
  const pending = useRef(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const driverNow = useRef<DriverState>('missing');
  const example = useExampleSample(st != null && st.status.gameName == null);

  const flash = (text: string) => { clearTimeout(toastTimer.current); setToast(text); toastTimer.current = setTimeout(() => setToast(null), 2600); };

  useEffect(() => {
    let alive = true;
    const offs = [
      api.on('status', (status) => setSt((s) => s && { ...s, status })),
      api.on('availability', (availability) => setSt((s) => s && { ...s, availability })),
      api.on('driver', (driver) => {
        const wasInstalling = driverNow.current === 'installing';
        driverNow.current = driver;
        setSt((s) => s && { ...s, driver });
        if (driver === 'installed' && wasInstalling) { setSheetOpen(false); flash('Driver installed. CPU temperature enabled.'); }
      }),
      api.on('settings', (settings) => { if (pending.current === 0) setSt((s) => s && { ...s, settings }); }),
      api.on('metrics', setLive),
    ];
    api.getState().then((s) => { if (!alive) return; driverNow.current = s.driver; setSt(s); });
    return () => { alive = false; clearTimeout(toastTimer.current); for (const off of offs) off.then((f) => f()); };
  }, []);

  useEffect(() => {
    if (!st) return;
    document.documentElement.style.setProperty('--p', st.settings.accentColor);
    document.documentElement.style.setProperty('--bg', st.settings.theme === 'dark' ? '#0a0a12' : '#f4f4f5');
    document.documentElement.style.setProperty('--text', st.settings.theme === 'dark' ? '#ffffff' : '#18181b');
    const app = document.querySelector('.app') as HTMLElement;
    if (app) {
      app.style.fontFamily = st.settings.fontFamily;
      app.style.background = st.settings.theme === 'dark' ? '#0a0a12' : '#f4f4f5';
      app.style.color = st.settings.theme === 'dark' ? '#ffffff' : '#18181b';
    }
  }, [st?.settings.theme, st?.settings.accentColor, st?.settings.fontFamily]);

  if (!st) return <div class="app"><TitleBar /></div>;

  const { settings, status } = st;
  const update = (patch: SettingsPatch) => {
    setSt((s) => s && { ...s, settings: merge(s.settings, patch) });
    pending.current++;
    api.updateSettings(patch).then(
      (next) => { if (--pending.current === 0) setSt((s) => s && { ...s, settings: next }); },
      (err) => { console.error('update_settings failed:', err); if (--pending.current === 0) api.getState().then(setSt); }
    );
  };

  return (
    <div class="app">
      <TitleBar />
      <div class="panel">
        <StatusRow status={status} onToggle={() => api.setOverlayVisible(!status.overlayVisible)}
          onMarkNotGame={() => api.markNotGame().catch((e) => flash(String(e)))}
          onMarkGame={() => api.markGame().catch((e) => flash(String(e)))} />
        <Preview settings={settings} availability={st.availability} driver={st.driver} overlayVisible={status.overlayVisible}
          sample={status.gameName != null ? (live ?? NO_DATA) : example} onPos={(pos) => update({ pos })} />
        <MetricPills metrics={settings.metrics} availability={st.availability} driver={st.driver}
          onToggle={(k) => update({ metrics: { [k]: !settings.metrics[k] } })} onNeedsDriver={() => setSheetOpen(true)} />
        
        <div class="controls">
          <Segmented label="Style" options={STYLES} value={settings.style} onChange={(style) => update({ style })} />
          <Segmented label="Theme" options={THEMES} value={settings.theme} onChange={(theme) => update({ theme })} />
        </div>
        <div class="controls" style={{ display: 'flex', flexDirection: 'column', gap: '12px', gridColumn: '1 / -1' }}>
          <div class="segmented">
            <span class="section-label">Font Family</span>
            <select class="font-select" value={settings.fontFamily} onChange={(e) => update({ fontFamily: (e.target as HTMLSelectElement).value })}>
              {FONTS.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
            </select>
          </div>
          <div class="segmented">
            <span class="section-label">Accent Color</span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
              <input type="color" value={settings.accentColor} onChange={(e) => update({ accentColor: (e.target as HTMLInputElement).value })}
                style={{ width: '40px', height: '32px', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '6px', background: 'transparent', cursor: 'pointer' }} />
              <span style={{ fontSize: '12px', opacity: 0.7 }}>{settings.accentColor}</span>
            </div>
          </div>
        </div>
        <div class="controls">
          <Slider label="Size" value={settings.size} min={75} max={200} step={5} onChange={(size) => update({ size })} />
          <Slider label="Opacity" value={settings.opacity} min={30} max={100} step={5} onChange={(opacity) => update({ opacity })} />
        </div>
        <ShortcutField shortcut={settings.shortcut} hotkeyError={st.hotkeyError} onChanged={(combo) => {
          setSt((s) => s && { ...s, hotkeyError: null }); flash(`Shortcut changed to ${combo.join(' + ')}`);
        }} />
        <GeneralToggles general={settings.general} onToggle={(k) => update({ general: { [k]: !settings.general[k] } })} />
      </div>
      {toast && <Toast text={toast} />}
      {sheetOpen && <DriverSheet driver={st.driver} onInstall={() => api.installDriver().catch(console.error)} onClose={() => setSheetOpen(false)} />}
    </div>
  );
}
