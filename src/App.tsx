import { Box, Check, ChevronLeft, ChevronRight, LayoutGrid, Maximize2, Ruler } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TechnicalViews } from './components/2d/TechnicalViews';
import { SceneViewer } from './components/3d/SceneViewer';
import { Navbar } from './components/layout/Navbar';
import { ExportModal } from './components/modals/ExportModal';
import { AppTheme, GraphicsQuality, SettingsModal, TEXT_SCALES } from './components/modals/SettingsModal';
import { AlignmentAndClearancePanel } from './components/panels/AlignmentAndClearancePanel';
import { BalanceGaugePanel } from './components/panels/BalanceGaugePanel';
import { CargoConfigPanel } from './components/panels/CargoConfigPanel';
import { LayerControlPanel } from './components/panels/LayerControlPanel';
import { MetricsSummaryCard } from './components/panels/MetricsSummaryCard';
import { CargoMode, MultiCargoPanel } from './components/panels/MultiCargoPanel';
import { CasesPanel } from './components/panels/CasesPanel';
import { ScenarioSelectorPanel } from './components/panels/ScenarioSelectorPanel';
import { VehicleConfigPanel } from './components/panels/VehicleConfigPanel';
import { packMixed, packVehicle } from './engine/packer';
import { generateSmartScenarios, PackingScenario } from './engine/scenarios';
import { Language, translations } from './i18n/translations';
import { Glossary } from './components/ui/Term';
import { STANDARD_PACKAGES } from './presets/packages';
import { STANDARD_WAGONS } from './presets/wagons';
import { getThemeClasses } from './styles/themeClasses';
import {
  AlignmentStrategy,
  CargoItemDefinition,
  LoadOption,
  PackingResult,
  VehicleDefinition,
  WallClearance,
} from './types/cargo';

// One whole setup to compare: a vehicle with its packages, mode, alignment and clearance (owner, 2026-11-19).
interface SetupCase {
  name: string;
  vehicle: VehicleDefinition;
  cargos: CargoItemDefinition[];
  activeCargo: number;
  cargoMode: CargoMode;
  clearance: WallClearance;
  alignment: AlignmentStrategy;
}
const isMixed = (c: SetupCase) => c.cargoMode === 'mix' && c.cargos.length > 1;
// A case's loads: its mixed load, or each package alone in the vehicle (compare mode).
const setupResults = (c: SetupCase): PackingResult[] =>
  isMixed(c) ? [packMixed(c.vehicle, c.cargos, c.clearance, c.alignment)] : c.cargos.map((x) => packVehicle(c.vehicle, x, c.clearance, c.alignment));
// The load a case shows when it is one row: the mix, or the package it has open.
const shownIndex = (c: SetupCase) => (isMixed(c) ? 0 : Math.min(c.activeCargo, c.cargos.length - 1));

// What one package weighs in a load (total-weight mode spreads the total), and a mix's types with their counts.
const round1 = (v: number) => Math.round(v * 10) / 10;
const loadOf = (cargos: CargoItemDefinition[], k: number, r: PackingResult, mixed: boolean): Pick<LoadOption, 'cargo' | 'mix'> => {
  if (mixed && r.perCargo) {
    return {
      cargo: cargos[k],
      mix: cargos.map((c, i) => {
        const p = r.perCargo![i];
        return { cargo: { ...c, weightKg: p.count ? round1(p.weightKg / p.count) : c.weightKg }, count: p.count };
      }),
    };
  }
  const c = cargos[k];
  return { cargo: c.weightMode === 'total' && r.totalBoxesCount ? { ...c, weightKg: round1(r.totalWeightKg / r.totalBoxesCount) } : c };
};

// The language and theme a reader chose in mostahub.com's display settings (same origin), if any. English and dark otherwise.
const sitePrefs = (() => {
  try { return JSON.parse(localStorage.getItem('mostahub-display') || '{}'); } catch { return {}; }
})();

// The fleet portal's resolved theme when the tool runs in its frame (same origin), else null.
const hostTheme = (): AppTheme | null => {
  try {
    const portal = window.parent !== window ? (window.parent as any).frtAppearance : null;
    return portal ? (portal.resolved() === 'dark' ? 'dark' : 'light') : null;
  } catch { return null; }
};

// A new package, or one whose colour another already has, takes the first free colour: mixed blocks must tell apart in 3D.
const PALETTE = ['#38bdf8', '#fef08a', '#f472b6', '#a3e635', '#fb923c', '#c084fc', '#2dd4bf', '#f87171'];
const withFreeColor = (c: CargoItemDefinition, i: number, list: CargoItemDefinition[]): CargoItemDefinition => {
  const taken = (color: string) => list.some((x, j) => j !== i && x.color === color);
  return taken(c.color) ? { ...c, color: PALETTE.find((p) => !taken(p)) ?? c.color } : c;
};

// Setup order: the inputs (vehicle, cargo) first, then placement, then the scenarios built from them.
const STEPS = ['vehicle', 'cargo', 'alignment', 'scenarios'] as const;
type StepId = (typeof STEPS)[number];

export const App: React.FC = () => {
  const [lang, setLang] = useState<Language>(sitePrefs.lang === 'fa' ? 'fa' : 'en');
  // Inside the fleet portal the tool takes the portal's light or dark and follows it when it changes, so it is not a
  // dark block in a light page (owner, 2026-11-22: "my eye cannot settle"). On the site, its display setting.
  const [theme, setTheme] = useState<AppTheme>(() => hostTheme() ?? (sitePrefs.theme === 'light' ? 'light' : 'dark'));
  useEffect(() => {
    if (!hostTheme()) return;
    const follow = () => setTheme(hostTheme() ?? 'dark');
    window.parent.addEventListener('frt-appearance', follow);
    return () => window.parent.removeEventListener('frt-appearance', follow);
  }, []);
  const [graphics, setGraphics] = useState<GraphicsQuality>('high');
  // Text size, kept in this browser (storage can be refused; then the default holds).
  const [textScale, setTextScale] = useState<number>(() => {
    try { const v = Number(localStorage.getItem('cargo-optimizer-text')); return (TEXT_SCALES as readonly number[]).includes(v) ? v : 1.2; } catch { return 1.2; }
  });
  useEffect(() => {
    document.documentElement.style.setProperty('--ui-text', String(textScale));
    try { localStorage.setItem('cargo-optimizer-text', String(textScale)); } catch { /* the default holds */ }
  }, [textScale]);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

  const t = translations[lang];
  const tc = getThemeClasses(theme);

  useEffect(() => {
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // Vehicle & Cargo State (Default to wagon_high_sided_4axle with accurate 12770 x 2780 x 1960 dimensions)
  const [vehicle, setVehicle] = useState<VehicleDefinition>(STANDARD_WAGONS[1]);
  // Several package types (owner, 2026-11-19): compared each in its own vehicle, or mixed in one. The panel edits the active one.
  const [cargos, setCargos] = useState<CargoItemDefinition[]>([STANDARD_PACKAGES[0]]);
  const [activeCargo, setActiveCargo] = useState<number>(0);
  const [cargoMode, setCargoMode] = useState<CargoMode>('compare');
  const cargo = cargos[Math.min(activeCargo, cargos.length - 1)];
  const setCargo = (c: CargoItemDefinition) => setCargos((list) => list.map((x, i) => (i === activeCargo ? withFreeColor(c, i, list) : x)));
  const addCargo = () => {
    const fresh = { ...cargo, id: `custom_${Date.now()}`, name: `${translations[lang].packageN} ${(cargos.length + 1).toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US')}` };
    setCargos((list) => [...list, withFreeColor(fresh, list.length, [...list, fresh])]);
    setActiveCargo(cargos.length);
  };
  const removeCargo = (i: number) => {
    setCargos((list) => list.filter((_, j) => j !== i));
    setActiveCargo((a) => (a > i ? a - 1 : a === i ? Math.max(0, i - 1) : a));
  };
  const mixed = cargoMode === 'mix' && cargos.length > 1;

  // Wall Clearance State
  const [clearance, setClearance] = useState<WallClearance>({
    enabled: false,
    isUniform: true,
    uniformMm: 50,
    frontMm: 50,
    rearMm: 50,
    leftMm: 50,
    rightMm: 50,
    topMm: 50,
  });

  // Alignment State
  const [alignment, setAlignment] = useState<AlignmentStrategy>({
    longitudinal: 'balanced_axles',
    lateral: 'center',
  });

  const [activeScenarioId, setActiveScenarioId] = useState<string>('balanced_axles');

  // Viewport Settings
  const [activeLayer, setActiveLayer] = useState<number>(0);
  const [showVoidSpaces, setShowVoidSpaces] = useState<boolean>(true);
  const [showRails, setShowRails] = useState<boolean>(true);
  const [viewAngle, setViewAngleState] = useState<'perspective' | 'top' | 'side' | 'front'>('perspective');
  const [viewNonce, setViewNonce] = useState(0);
  const setViewAngle = (a: 'perspective' | 'top' | 'side' | 'front') => { setViewAngleState(a); setViewNonce((n) => n + 1); };
  const [activeTab, setActiveTab] = useState<'3d' | '2d'>('3d');

  // Right Panel Tab Navigation (To keep it ultra-compact and avoid endless scrolling)
  const [activeRightTab, setActiveRightTab] = useState<StepId>('vehicle');
  const [showAllCards, setShowAllCards] = useState<boolean>(false);
  const stepperRef = useRef<HTMLDivElement>(null);
  const [visitedSteps, setVisitedSteps] = useState<StepId[]>(['vehicle']);
  const goToStep = (id: StepId) => {
    setActiveRightTab(id);
    setShowAllCards(false);
    setVisitedSteps((v) => (v.includes(id) ? v : [...v, id]));
    // Next / Back sit under the panel: bring the step bar back into view when it has scrolled away (phones).
    if ((stepperRef.current?.getBoundingClientRect().top ?? 0) < 0) {
      stepperRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  };
  const stepIndex = STEPS.indexOf(activeRightTab);
  const stepLabels: Record<StepId, string> = {
    vehicle: t.tabVehicle,
    cargo: t.tabCargo,
    alignment: t.tabAlignment,
    scenarios: t.tabScenarios,
  };
  const numLocale = lang === 'fa' ? 'fa-IR' : 'en-US';

  // 3D Perspective Snapshot Capture: one option in the open 3D view keeps the reader's own camera; otherwise
  // a hidden viewer draws each option in turn, all framed alike, so the report's images compare like for like.
  const captureRef = useRef<(() => string) | null>(null);
  const shotCaptureRef = useRef<(() => string) | null>(null);
  const [snapshots, setSnapshots] = useState<string[]>([]);
  const [shot, setShot] = useState<number | null>(null);

  const handleOpenExportModal = () => {
    setSnapshots([]);
    if (options.length === 1 && activeTab === '3d' && captureRef.current) {
      try {
        setSnapshots([captureRef.current()]);
      } catch (err) {
        console.error('Failed to capture snapshot:', err);
      }
    } else {
      setShot(0);
    }
    setIsExportModalOpen(true);
  };
  useEffect(() => {
    if (shot === null) return;
    // two frames: the hidden viewer rebuilds its scene for this option, then draws it
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        let img = '';
        try { img = shotCaptureRef.current?.() ?? ''; } catch (err) { console.error('Failed to capture snapshot:', err); }
        setSnapshots((list) => Object.assign([...list], { [shot]: img }));
        setShot(shot + 1 < options.length ? shot + 1 : null);
      });
    });
    return () => cancelAnimationFrame(id);
  }, [shot]);

  // Interactive Resizable Splitter
  const [splitPercent, setSplitPercent] = useState<number>(55);
  const isDraggingSplitter = useRef<boolean>(false);

  // Packing Engine: compare packs each package alone (the 3D shows the active one); mix packs them all in one vehicle.
  const comparison = useMemo(
    () => (!mixed && cargos.length > 1 ? cargos.map((c) => packVehicle(vehicle, c, clearance, alignment)) : null),
    [vehicle, cargos, mixed, clearance, alignment]
  );
  const packingResult = useMemo(() => {
    if (mixed) return packMixed(vehicle, cargos, clearance, alignment);
    return comparison?.[Math.min(activeCargo, cargos.length - 1)] ?? packVehicle(vehicle, cargo, clearance, alignment);
  }, [vehicle, cargos, cargo, mixed, comparison, activeCargo, clearance, alignment]);

  // Cases: the steps edit the open case (the live state); the others wait in `cases`. Empty means a single setup.
  const [cases, setCases] = useState<SetupCase[]>([]);
  const [activeCase, setActiveCase] = useState<number>(0);
  const live: SetupCase = { name: cases[activeCase]?.name ?? '', vehicle, cargos, activeCargo, cargoMode, clearance, alignment };
  const loadCase = (c: SetupCase) => {
    setVehicle(c.vehicle); setCargos(c.cargos); setActiveCargo(c.activeCargo); setCargoMode(c.cargoMode); setClearance(c.clearance); setAlignment(c.alignment);
  };
  const vName = (v: VehicleDefinition) => (translations[lang] as any)[v.id] || v.name;
  const addCase = () => {
    const list = cases.length ? cases.map((c, i) => (i === activeCase ? live : c)) : [{ ...live, name: vName(vehicle) }];
    setCases([...list, { ...live, name: `${translations[lang].caseN} ${(list.length + 1).toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US')}` }]);
    setActiveCase(list.length);
  };
  const switchCase = (i: number) => {
    if (i === activeCase || !cases[i]) return;
    setCases(cases.map((c, j) => (j === activeCase ? live : c)));
    loadCase(cases[i]);
    setActiveCase(i);
  };
  const removeCase = (i: number) => {
    const list = cases.map((c, j) => (j === activeCase ? live : c)).filter((_, j) => j !== i);
    const next = i < activeCase ? activeCase - 1 : i === activeCase ? Math.max(0, i - 1) : activeCase;
    if (i === activeCase) loadCase(list[next]);
    setCases(list.length > 1 ? list : []);
    setActiveCase(list.length > 1 ? next : 0);
  };
  const renameCase = (name: string) => setCases(cases.map((c, j) => (j === activeCase ? { ...c, name } : c)));
  // The cases not open are packed once per change to them, not on every render (the side-by-side 3D rebuilds on a new result).
  const otherResults = useMemo(() => cases.map((c, i) => (i === activeCase ? [] : setupResults(c))), [cases, activeCase]);
  const caseRows = cases.length > 1
    ? cases.map((c, i) => {
        const s = i === activeCase ? live : c, r = i === activeCase ? packingResult : otherResults[i][shownIndex(s)];
        const one = s.cargos[Math.min(s.activeCargo, s.cargos.length - 1)];
        return {
          name: c.name, vehicle: vName(s.vehicle), isWagon: s.vehicle.category === 'wagon', result: r,
          load: s.cargoMode === 'mix' && s.cargos.length > 1
            ? translations[lang].mixOf.replace('{n}', s.cargos.length.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US'))
            : (translations[lang] as any)[one.id] || one.name,
        };
      })
    : [];

  // Every loaded vehicle under comparison, in one list: each case, and each package of a case that compares
  // packages. The side-by-side 3D and 2D, step 3's gaps, the print, Word and Excel all read this list.
  const cName = (c: CargoItemDefinition) => (translations[lang] as any)[c.id] || c.name;
  const options: LoadOption[] = (cases.length > 1 ? cases.map((c, i) => (i === activeCase ? live : c)) : [live])
    .flatMap((s, ci) => {
      const open = cases.length < 2 || ci === activeCase;
      const results = open ? (mixed ? [packingResult] : comparison ?? [packingResult]) : otherResults[ci];
      const shown = shownIndex(s);
      return results.map((r, k) => {
        const own = isMixed(s) ? translations[lang].mixOf.replace('{n}', s.cargos.length.toLocaleString(numLocale)) : cName(s.cargos[isMixed(s) ? shown : k]);
        return {
          label: cases.length < 2 ? own : results.length > 1 ? `${cases[ci].name} · ${own}` : cases[ci].name,
          vehicle: s.vehicle,
          ...loadOf(s.cargos, isMixed(s) ? shown : k, r, isMixed(s)),
          result: r,
          clearance: s.clearance,
          active: open && (results.length === 1 || k === shown),
          open: () => {
            if (!open) switchCase(ci);
            if (results.length > 1) setActiveCargo(k);
          },
        };
      });
    })
    .map((o, i) => ({ ...o, label: `${(i + 1).toLocaleString(numLocale)}. ${o.label}` }));
  const openLabel = options.length > 1 ? options.find((o) => o.active)?.label : undefined;

  // Side by side: every option live in its own small 3D (or 2D) view; any can be turned off.
  const [showAll, setShowAll] = useState(false);
  const [hiddenViews, setHiddenViews] = useState<number[]>([]);
  useEffect(() => setHiddenViews([]), [options.length]);
  const grid = showAll && options.length > 1;
  const views = options.map((o, i) => ({ o, i })).filter(({ i }) => !hiddenViews.includes(i));

  // Smart Alternative Scenarios
  const scenarios = useMemo(() => {
    return generateSmartScenarios(vehicle, mixed ? cargos : [cargo], clearance, mixed);
  }, [vehicle, cargos, cargo, mixed, clearance]);

  const handleSelectScenario = (scenario: PackingScenario) => {
    setActiveScenarioId(scenario.id);
    setAlignment(scenario.alignment);
  };

  const handleAutoBalance = () => {
    setActiveScenarioId('balanced_axles');
    setAlignment({
      longitudinal: 'balanced_axles',
      lateral: 'center',
    });
  };

  const handleReset = () => {
    setVehicle(STANDARD_WAGONS[1]);
    setCargos([STANDARD_PACKAGES[0]]);
    setActiveCargo(0);
    setCargoMode('compare');
    setCases([]);
    setActiveCase(0);
    setClearance({
      enabled: false,
      isUniform: true,
      uniformMm: 50,
      frontMm: 50,
      rearMm: 50,
      leftMm: 50,
      rightMm: 50,
      topMm: 50,
    });
    setAlignment({
      longitudinal: 'balanced_axles',
      lateral: 'center',
    });
    setActiveScenarioId('balanced_axles');
    setActiveLayer(0);
    setActiveRightTab('vehicle');
    setVisitedSteps(['vehicle']);
    setShowVoidSpaces(true);
    setViewAngle('perspective');
  };

  const handleSplitterMouseDown = (e: React.MouseEvent) => {
    isDraggingSplitter.current = true;
    e.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingSplitter.current) return;
      const windowWidth = window.innerWidth;
      // the viewport sits on the right in both languages
      const percent = ((windowWidth - e.clientX) / windowWidth) * 100;
      if (percent >= 35 && percent <= 75) {
        setSplitPercent(percent);
      }
    };

    const handleMouseUp = () => {
      isDraggingSplitter.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [lang]);

  const themeClass =
    theme === 'light'
      ? 'bg-slate-100 text-slate-900 selection:bg-sky-600 selection:text-white'
      : theme === 'contrast'
      ? 'bg-black text-yellow-400 font-bold'
      : 'bg-slate-950 text-slate-100';

  const vehicleDisplayName = (t as any)[vehicle.id] || vehicle.name;

  return (
    <div className={`min-h-screen flex flex-col font-sans select-none transition-colors theme-${theme} ${themeClass}`}>
      {/* Top Navbar */}
      <Navbar
        onOpenReport={handleOpenExportModal}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onReset={handleReset}
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
      />

      {/* Main Container */}
      <main
        style={{ '--split': `${splitPercent}%` } as React.CSSProperties}
        className={`flex-1 p-3 sm:p-4 flex flex-col ${lang === 'fa' ? 'xl:flex-row' : 'xl:flex-row-reverse'} gap-3 xl:gap-0 max-w-[2100px] mx-auto w-full relative`}
      >
        {/* Left Section: 3D / 2D Viewport & Visuals */}
        <div className="flex flex-col gap-3 w-full xl:w-[var(--split)] xl:pl-3 min-w-0 xl:min-w-[340px]"
        >
          {/* Mode Tabs */}
          <div className={`${tc.card} p-1.5 rounded-xl flex items-center justify-between transition-colors`}>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveTab('3d')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === '3d'
                    ? tc.activeTab
                    : tc.inactiveTab
                }`}
              >
                <Box className="w-3.5 h-3.5 shrink-0" />
                <span>{t.view3D}</span>
              </button>

              <button
                onClick={() => setActiveTab('2d')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === '2d'
                    ? tc.activeTab
                    : tc.inactiveTab
                }`}
              >
                <Ruler className="w-3.5 h-3.5 shrink-0" />
                <span>{t.view2D}</span>
              </button>

              {options.length > 1 && (
                <button
                  onClick={() => setShowAll(!showAll)}
                  aria-pressed={showAll}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${showAll ? tc.activeTab : tc.inactiveTab}`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.showAllViews} ({options.length.toLocaleString(numLocale)})</span>
                </button>
              )}
            </div>

            <div className={`text-[11px] ${tc.textSecondary} px-2 truncate hidden md:block`}>
              {vehicleDisplayName} ({(vehicle.internalLength / 1000).toFixed(2)}m × {(vehicle.internalWidth / 1000).toFixed(2)}m)
            </div>
          </div>

          {grid && (
            <div className={`${tc.card} p-1.5 rounded-xl flex flex-wrap items-center gap-1.5 text-[11px]`}>
              <button
                onClick={() => setHiddenViews([])}
                className={`px-2 py-1 rounded-lg font-bold ${hiddenViews.length ? tc.inactiveTab : tc.activeTab}`}
              >
                {t.allViews}
              </button>
              {options.map((o, i) => {
                const on = !hiddenViews.includes(i);
                return (
                  <button
                    key={i}
                    aria-pressed={on}
                    // the last view shown stays on
                    onClick={() => setHiddenViews((h) => (on ? (views.length > 1 ? [...h, i] : h) : h.filter((x) => x !== i)))}
                    className={`px-2 py-1 rounded-lg border flex items-center gap-1 max-w-[16rem] ${on ? 'bg-sky-600/20 border-sky-500 font-bold' : `${tc.innerBox} opacity-60`}`}
                  >
                    {on && <Check className="w-3 h-3 shrink-0" />}
                    <span className="truncate">{o.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* 3D Canvas / 2D Schematics Viewport */}
          <div className="w-full">
            {grid ? (
              <div className={`grid gap-2 ${views.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                {views.map(({ o, i }) => (
                  <div key={i} className={`${tc.card} rounded-2xl p-1.5 space-y-1.5 border-2 ${o.active ? '!border-sky-500' : ''}`}>
                    <div className="flex items-center gap-1.5 text-[11px] px-1">
                      <button onClick={o.open} aria-pressed={o.active} title={o.label} className={`flex-1 min-w-0 truncate text-start font-bold ${o.active ? 'text-sky-500' : tc.textPrimary}`}>
                        {o.label}
                      </button>
                      <span className={`shrink-0 font-mono ${tc.textSecondary}`}>
                        {o.result.totalBoxesCount.toLocaleString(numLocale)} · {o.result.volumeUtilizationPercent.toLocaleString(numLocale, { maximumFractionDigits: 1 })}{lang === 'fa' ? '٪' : '%'}
                      </span>
                      <button
                        onClick={() => { o.open(); setShowAll(false); }}
                        aria-label={t.openLarge}
                        title={t.openLarge}
                        className={`shrink-0 p-1 rounded-md ${tc.inactiveTab}`}
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {activeTab === '3d' ? (
                      <SceneViewer
                        compact
                        vehicle={o.vehicle}
                        packingResult={o.result}
                        activeLayer={activeLayer}
                        showVoidSpaces={showVoidSpaces}
                        showRails={showRails}
                        viewAngle={viewAngle}
                        viewNonce={viewNonce}
                        clearance={o.clearance}
                        theme={theme}
                        lang={lang}
                      />
                    ) : (
                      <div className="overflow-y-auto max-h-[420px] p-1">
                        <TechnicalViews vehicle={o.vehicle} packingResult={o.result} theme={theme} lang={lang} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : activeTab === '3d' ? (
              <SceneViewer
                vehicle={vehicle}
                packingResult={packingResult}
                activeLayer={activeLayer}
                showVoidSpaces={showVoidSpaces}
                showRails={showRails}
                viewAngle={viewAngle}
                viewNonce={viewNonce}
                clearance={clearance}
                theme={theme}
                lang={lang}
                onCenterLoad={handleAutoBalance}
                onRegisterCapture={(fn) => {
                  captureRef.current = fn;
                }}
              />
            ) : (
              <div className={`${tc.card} rounded-xl p-4 overflow-y-auto h-[52vh] min-h-[380px] max-h-[580px]`}>
                <TechnicalViews
                  vehicle={vehicle}
                  packingResult={packingResult}
                  theme={theme}
                  lang={lang}
                />
              </div>
            )}
          </div>

          {/* Layer and View Controls */}
          {activeTab === '3d' && (
            <LayerControlPanel
              maxLayers={grid ? Math.max(...views.map(({ o }) => o.result.maxLayers)) : packingResult.maxLayers}
              activeLayer={activeLayer}
              onChangeActiveLayer={setActiveLayer}
              showVoidSpaces={showVoidSpaces}
              onToggleVoidSpaces={() => setShowVoidSpaces(!showVoidSpaces)}
              showRails={showRails}
              onToggleRails={() => setShowRails(!showRails)}
              viewAngle={viewAngle}
              onChangeViewAngle={setViewAngle}
              theme={theme}
              lang={lang}
            />
          )}

          {/* Axle Load & Balance Gauge */}
          <BalanceGaugePanel
            balance={packingResult.balance}
            vehicle={vehicle}
            optionLabel={openLabel}
            onAutoBalance={handleAutoBalance}
            theme={theme}
            lang={lang}
          />
        </div>

        {/* Mouse Resizable Splitter Handle */}
        <div
          onMouseDown={handleSplitterMouseDown}
          className="hidden xl:flex w-2.5 cursor-col-resize items-center justify-center group hover:bg-sky-600/20 transition-colors mx-0.5"
          title={t.dragSplitterTooltip}
        >
          <div className={`w-0.5 h-12 ${theme === 'light' ? 'bg-slate-300' : 'bg-slate-700'} group-hover:bg-sky-500 rounded-full transition-colors`} />
        </div>

        {/* Right Section: Compact Configuration Dashboard */}
        <div className="flex flex-col gap-2.5 w-full xl:w-[calc(100%-var(--split))] xl:pr-3 min-w-0 xl:min-w-[340px]"
        >
          {/* Whole setups side by side: a wagon against a container, an FCL against an LCL mix */}
          <CasesPanel
            rows={caseRows}
            activeIndex={activeCase}
            onAdd={addCase}
            onSwitch={switchCase}
            onRemove={removeCase}
            onRename={renameCase}
            theme={theme}
            lang={lang}
          />

          {/* Key KPI Metrics Card */}
          <MetricsSummaryCard
            result={packingResult}
            optionLabel={openLabel}
            theme={theme}
            lang={lang}
          />

          {/* Step-by-step setup: numbered steps, a check on each step already opened, and Back / Next under the panel */}
          <div ref={stepperRef} className={`${tc.card} rounded-xl p-3 space-y-2 select-none transition-colors border-t-2 !border-t-sky-500 scroll-mt-24`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className={`text-sm min-w-0 ${tc.textPrimary}`}>{t.stepsTitle}</h2>
              <button
                onClick={() => setShowAllCards(!showAllCards)}
                className={`shrink-0 px-2 py-1 rounded-lg text-[11px] border transition-colors ${
                  showAllCards
                    ? 'bg-sky-600/20 text-sky-500 border-sky-500/40 font-bold'
                    : theme === 'light'
                    ? 'bg-slate-100 text-slate-600 border-slate-300 hover:text-slate-900'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
                title={t.continuousViewTooltip}
              >
                {showAllCards ? t.showTabs : t.showAllCards}
              </button>
            </div>
            <Glossary lang={lang} theme={theme} />

            <ol className="grid grid-cols-4">
              {STEPS.map((id, i) => {
                const active = activeRightTab === id && !showAllCards;
                const done = visitedSteps.includes(id) && !active;
                return (
                  <li key={id} className="relative flex">
                    {/* connector to the next step */}
                    {i < STEPS.length - 1 && (
                      <span
                        aria-hidden
                        className={`absolute top-[17px] start-[calc(50%+18px)] end-[calc(-50%+18px)] h-0.5 rounded ${
                          visitedSteps.includes(STEPS[i + 1]) ? 'bg-emerald-500' : theme === 'light' ? 'bg-slate-200' : 'bg-slate-700'
                        }`}
                      />
                    )}
                    <button
                      onClick={() => goToStep(id)}
                      aria-current={active ? 'step' : undefined}
                      className="flex-1 min-w-0 flex flex-col items-center gap-1 py-0.5 rounded-lg group"
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-black border-2 transition-all ${
                          active
                            ? 'bg-sky-600 border-sky-400 text-white ring-4 ring-sky-500/25 scale-110'
                            : done
                            ? 'bg-emerald-500 border-emerald-400 text-white'
                            : theme === 'light'
                            ? 'bg-white border-slate-300 text-slate-500 group-hover:border-sky-400'
                            : 'bg-slate-950 border-slate-600 text-slate-300 group-hover:border-sky-400'
                        }`}
                      >
                        {done ? <Check className="w-4 h-4" strokeWidth={3} /> : (i + 1).toLocaleString(numLocale)}
                      </span>
                      <span
                        className={`text-[11px] leading-tight text-center w-full truncate px-0.5 ${
                          active ? 'text-sky-500 font-bold' : done ? 'text-emerald-500 font-semibold' : tc.textSecondary
                        }`}
                      >
                        {stepLabels[id]}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Panel Contents (Render active tab OR all cards), in step order */}
          {(showAllCards || activeRightTab === 'vehicle') && (
            <VehicleConfigPanel
              vehicle={vehicle}
              onChangeVehicle={setVehicle}
              onCompare={addCase}
              theme={theme}
              lang={lang}
            />
          )}

          {(showAllCards || activeRightTab === 'cargo') && (
            <MultiCargoPanel
              cargos={cargos}
              activeIndex={Math.min(activeCargo, cargos.length - 1)}
              onSelect={setActiveCargo}
              onAdd={addCargo}
              onRemove={removeCargo}
              mode={cargoMode}
              onChangeMode={setCargoMode}
              comparison={comparison}
              mixed={mixed ? packingResult : null}
              isWagon={vehicle.category === 'wagon'}
              theme={theme}
              lang={lang}
            />
          )}

          {(showAllCards || activeRightTab === 'cargo') && (
            <CargoConfigPanel
              cargo={cargo}
              onChangeCargo={setCargo}
              result={mixed && packingResult.perCargo
                ? { totalBoxesCount: packingResult.perCargo[Math.min(activeCargo, cargos.length - 1)].count, totalWeightKg: packingResult.perCargo[Math.min(activeCargo, cargos.length - 1)].weightKg }
                : packingResult}
              theme={theme}
              lang={lang}
            />
          )}

          {(showAllCards || activeRightTab === 'alignment') && (
            <AlignmentAndClearancePanel
              clearance={clearance}
              onChangeClearance={setClearance}
              alignment={alignment}
              onChangeAlignment={setAlignment}
              onAutoBalance={handleAutoBalance}
              gaps={packingResult.gaps}
              options={options}
              theme={theme}
              lang={lang}
            />
          )}

          {(showAllCards || activeRightTab === 'scenarios') && (
            <ScenarioSelectorPanel
              scenarios={scenarios}
              activeScenarioId={activeScenarioId}
              onSelectScenario={handleSelectScenario}
              lang={lang}
              theme={theme}
            />
          )}

          {!showAllCards && (
            <div className="flex items-center justify-between gap-2">
              {stepIndex > 0 ? (
                <button
                  onClick={() => goToStep(STEPS[stepIndex - 1])}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 ${tc.inactiveTab}`}
                >
                  <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                  {t.prevStep}
                </button>
              ) : <span />}
              {stepIndex < STEPS.length - 1 && (
                <button
                  onClick={() => goToStep(STEPS[stepIndex + 1])}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 shadow-md shadow-sky-600/20 flex items-center gap-1.5"
                >
                  {t.nextStep}: {stepLabels[STEPS[stepIndex + 1]]}
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Export Report Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        options={options}
        snapshots={snapshots}
        lang={lang}
        theme={theme}
      />

      {/* The report's 3D images: drawn here, off screen, one option at a time */}
      {shot !== null && options[shot] && (
        <div aria-hidden className="fixed top-0 w-[960px] pointer-events-none" style={{ left: -10000 }}>
          <SceneViewer
            vehicle={options[shot].vehicle}
            packingResult={options[shot].result}
            activeLayer={activeLayer}
            showVoidSpaces={showVoidSpaces}
            showRails={showRails}
            viewAngle={viewAngle}
            viewNonce={viewNonce}
            clearance={options[shot].clearance}
            theme={theme}
            lang={lang}
            onRegisterCapture={(fn) => {
              shotCaptureRef.current = fn;
            }}
          />
        </div>
      )}

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
        onChangeTheme={setTheme}
        graphics={graphics}
        onChangeGraphics={setGraphics}
        textScale={textScale}
        onChangeTextScale={setTextScale}
      />
    </div>
  );
};
