import { AppTheme } from '../components/modals/SettingsModal';

export function getThemeClasses(theme: AppTheme) {
  if (theme === 'light') {
    return {
      card: 'bg-white border border-slate-200 shadow-sm text-slate-800',
      cardHeader: 'border-b border-slate-100 text-slate-900',
      innerBox: 'bg-slate-50 border border-slate-200 text-slate-700',
      input: 'bg-white border border-slate-300 text-slate-900 focus:border-sky-500 focus:ring-1 focus:ring-sky-500',
      inputDisabled: 'bg-slate-100 text-slate-500 border-slate-200',
      select: 'bg-white border border-slate-300 text-slate-900 focus:border-sky-500',
      textPrimary: 'text-slate-900 font-bold',
      textSecondary: 'text-slate-500',
      textMuted: 'text-slate-400',
      activeTab: 'bg-sky-600 text-white font-bold shadow-sm',
      inactiveTab: 'text-slate-600 hover:text-slate-900 hover:bg-slate-100',
      divider: 'border-slate-200',
      sliderTrack: 'bg-slate-200',
    };
  }

  if (theme === 'contrast') {
    return {
      card: 'bg-black border-2 border-yellow-400 shadow-none text-yellow-300',
      cardHeader: 'border-b-2 border-yellow-400 text-yellow-400 font-black',
      innerBox: 'bg-black border border-yellow-400 text-yellow-300',
      input: 'bg-black border-2 border-yellow-400 text-yellow-300 focus:outline-none',
      inputDisabled: 'bg-neutral-900 text-neutral-500 border-neutral-700',
      select: 'bg-black border-2 border-yellow-400 text-yellow-300',
      textPrimary: 'text-yellow-400 font-black',
      textSecondary: 'text-yellow-200',
      textMuted: 'text-yellow-500',
      activeTab: 'bg-yellow-400 text-black font-black',
      inactiveTab: 'text-yellow-400 border border-yellow-400 hover:bg-yellow-950',
      divider: 'border-yellow-400',
      sliderTrack: 'bg-neutral-800',
    };
  }

  // Dark (default)
  return {
    card: 'bg-slate-900/90 border border-slate-800 shadow-md text-slate-200',
    cardHeader: 'border-b border-slate-800 text-slate-100',
    innerBox: 'bg-slate-950 border border-slate-800 text-slate-300',
    input: 'bg-slate-950 border border-slate-700 text-slate-100 focus:border-sky-500',
    inputDisabled: 'bg-slate-900 text-slate-500 border-slate-800',
    select: 'bg-slate-950 border border-slate-700 text-slate-100 focus:border-sky-500',
    textPrimary: 'text-slate-100 font-bold',
    textSecondary: 'text-slate-400',
    textMuted: 'text-slate-500',
    activeTab: 'bg-sky-600 text-white font-bold shadow-sm',
    inactiveTab: 'text-slate-400 hover:text-white hover:bg-slate-800',
    divider: 'border-slate-800',
    sliderTrack: 'bg-slate-950',
  };
}
