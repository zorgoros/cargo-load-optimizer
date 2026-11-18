import { Box, Ruler } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TechnicalViews } from './components/2d/TechnicalViews';
import { SceneViewer } from './components/3d/SceneViewer';
import { Navbar } from './components/layout/Navbar';
import { ExportModal } from './components/modals/ExportModal';
import { AppTheme, GraphicsQuality, SettingsModal } from './components/modals/SettingsModal';
import { AlignmentAndClearancePanel } from './components/panels/AlignmentAndClearancePanel';
import { BalanceGaugePanel } from './components/panels/BalanceGaugePanel';
import { CargoConfigPanel } from './components/panels/CargoConfigPanel';
import { LayerControlPanel } from './components/panels/LayerControlPanel';
import { MetricsSummaryCard } from './components/panels/MetricsSummaryCard';
import { ScenarioSelectorPanel } from './components/panels/ScenarioSelectorPanel';
import { VehicleConfigPanel } from './components/panels/VehicleConfigPanel';
import { packVehicle } from './engine/packer';
import { generateSmartScenarios, PackingScenario } from './engine/scenarios';
import { Language, translations } from './i18n/translations';
import { STANDARD_PACKAGES } from './presets/packages';
import { STANDARD_WAGONS } from './presets/wagons';
import { getThemeClasses } from './styles/themeClasses';
import {
  AlignmentStrategy,
  CargoItemDefinition,
  VehicleDefinition,
  WallClearance,
} from './types/cargo';

// The language and theme a reader chose in mostahub.com's display settings (same origin), if any. English and dark otherwise.
const sitePrefs = (() => {
  try { return JSON.parse(localStorage.getItem('mostahub-display') || '{}'); } catch { return {}; }
})();

export const App: React.FC = () => {
  const [lang, setLang] = useState<Language>(sitePrefs.lang === 'fa' ? 'fa' : 'en');
  const [theme, setTheme] = useState<AppTheme>(sitePrefs.theme === 'light' ? 'light' : 'dark');
  const [graphics, setGraphics] = useState<GraphicsQuality>('high');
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
  const [cargo, setCargo] = useState<CargoItemDefinition>(STANDARD_PACKAGES[0]);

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
  const [viewAngle, setViewAngle] = useState<'perspective' | 'top' | 'side' | 'front'>('perspective');
  const [activeTab, setActiveTab] = useState<'3d' | '2d'>('3d');

  // Right Panel Tab Navigation (To keep it ultra-compact and avoid endless scrolling)
  const [activeRightTab, setActiveRightTab] = useState<'scenarios' | 'alignment' | 'vehicle' | 'cargo'>('scenarios');
  const [showAllCards, setShowAllCards] = useState<boolean>(false);

  // 3D Perspective Snapshot Capture
  const captureRef = useRef<(() => string) | null>(null);
  const [snapshot3D, setSnapshot3D] = useState<string>('');

  const handleOpenExportModal = () => {
    if (captureRef.current) {
      try {
        const imgUrl = captureRef.current();
        setSnapshot3D(imgUrl);
      } catch (err) {
        console.error('Failed to capture snapshot:', err);
      }
    }
    setIsExportModalOpen(true);
  };

  // Interactive Resizable Splitter
  const [splitPercent, setSplitPercent] = useState<number>(55);
  const isDraggingSplitter = useRef<boolean>(false);

  // Packing Engine
  const packingResult = useMemo(() => {
    return packVehicle(vehicle, cargo, clearance, alignment);
  }, [vehicle, cargo, clearance, alignment]);

  // Smart Alternative Scenarios
  const scenarios = useMemo(() => {
    return generateSmartScenarios(vehicle, cargo, clearance);
  }, [vehicle, cargo, clearance]);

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
    setCargo(STANDARD_PACKAGES[0]);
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
      const percent = lang === 'fa' 
        ? ((windowWidth - e.clientX) / windowWidth) * 100 
        : (e.clientX / windowWidth) * 100;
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
    <div className={`min-h-screen flex flex-col font-sans select-none transition-colors ${themeClass}`}>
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
      <main className="flex-1 p-3 sm:p-5 flex flex-col xl:flex-row gap-0 max-w-[2100px] mx-auto w-full relative">
        {/* Left Section: 3D / 2D Viewport & Visuals */}
        <div
          style={{ width: `${splitPercent}%` }}
          className="flex flex-col gap-3 pr-0 xl:pr-3 min-w-[340px]"
        >
          {/* Mode Tabs */}
          <div className={`${tc.card} p-1.5 rounded-xl flex items-center justify-between transition-colors`}>
            <div className="flex items-center gap-2">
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
            </div>

            <div className={`text-[11px] ${tc.textSecondary} px-2 truncate hidden md:block`}>
              {vehicleDisplayName} ({(vehicle.internalLength / 1000).toFixed(2)}m × {(vehicle.internalWidth / 1000).toFixed(2)}m)
            </div>
          </div>

          {/* 3D Canvas / 2D Schematics Viewport */}
          <div className="w-full">
            {activeTab === '3d' ? (
              <SceneViewer
                vehicle={vehicle}
                packingResult={packingResult}
                activeLayer={activeLayer}
                showVoidSpaces={showVoidSpaces}
                showRails={showRails}
                viewAngle={viewAngle}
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
              maxLayers={packingResult.maxLayers}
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
        <div
          style={{ width: `${100 - splitPercent}%` }}
          className="flex flex-col gap-2.5 pl-0 xl:pl-3 overflow-y-auto min-w-[340px]"
        >
          {/* Key KPI Metrics Card */}
          <MetricsSummaryCard
            result={packingResult}
            theme={theme}
            lang={lang}
          />

          {/* Compact Tab Switcher for Right Column */}
          <div className={`${tc.card} rounded-xl p-1 flex items-center justify-between text-xs select-none transition-colors`}>
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <button
                onClick={() => setActiveRightTab('scenarios')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all truncate ${
                  activeRightTab === 'scenarios' && !showAllCards
                    ? tc.activeTab
                    : tc.inactiveTab
                }`}
              >
                {t.tabScenarios}
              </button>

              <button
                onClick={() => setActiveRightTab('alignment')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all truncate ${
                  activeRightTab === 'alignment' && !showAllCards
                    ? tc.activeTab
                    : tc.inactiveTab
                }`}
              >
                {t.tabAlignment}
              </button>

              <button
                onClick={() => setActiveRightTab('vehicle')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all truncate ${
                  activeRightTab === 'vehicle' && !showAllCards
                    ? tc.activeTab
                    : tc.inactiveTab
                }`}
              >
                {t.tabVehicle}
              </button>

              <button
                onClick={() => setActiveRightTab('cargo')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all truncate ${
                  activeRightTab === 'cargo' && !showAllCards
                    ? tc.activeTab
                    : tc.inactiveTab
                }`}
              >
                {t.tabCargo}
              </button>
            </div>

            <button
              onClick={() => setShowAllCards(!showAllCards)}
              className={`mr-1 px-2 py-1 rounded text-[10px] border transition-colors ${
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

          {/* Panel Contents (Render active tab OR all cards) */}
          {(showAllCards || activeRightTab === 'scenarios') && (
            <ScenarioSelectorPanel
              scenarios={scenarios}
              activeScenarioId={activeScenarioId}
              onSelectScenario={handleSelectScenario}
              lang={lang}
              theme={theme}
            />
          )}

          {(showAllCards || activeRightTab === 'alignment') && (
            <AlignmentAndClearancePanel
              clearance={clearance}
              onChangeClearance={setClearance}
              alignment={alignment}
              onChangeAlignment={setAlignment}
              onAutoBalance={handleAutoBalance}
              theme={theme}
              lang={lang}
            />
          )}

          {(showAllCards || activeRightTab === 'vehicle') && (
            <VehicleConfigPanel
              vehicle={vehicle}
              onChangeVehicle={setVehicle}
              theme={theme}
              lang={lang}
            />
          )}

          {(showAllCards || activeRightTab === 'cargo') && (
            <CargoConfigPanel
              cargo={cargo}
              onChangeCargo={setCargo}
              theme={theme}
              lang={lang}
            />
          )}
        </div>
      </main>

      {/* Export Report Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        vehicle={vehicle}
        cargo={cargo}
        result={packingResult}
        lang={lang}
        snapshot3D={snapshot3D}
        theme={theme}
      />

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
      />
    </div>
  );
};
