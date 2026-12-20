import { useCallback } from 'react';
import { useSetValueCallback, useStore, useValue } from 'tinybase/ui-react';

import type { SupportedLocale } from '../config/locales';
import { detectLocale } from '../config/locales';
import { DEFAULT_THEME, type ThemeName, applyTheme } from '../config/themes';
import type { SpeechLanguage } from '../hooks/speechVoices';
import {
  type MixerChannel,
  cueOffsetBeatsSchema,
  hasSeenWelcomeSchema,
  hideEmptyTabsSchema,
  localeSchema,
  lyricsZoomSchema,
  parseMixer,
  sheetMusicZoomSchema,
  showMidiEventLogPanelSchema,
  showDrawingToolsSchema,
  themeSchema,
  ttsVoiceSchema,
} from '../schemas';

/**
 * Hook to get the current locale
 */
export function useGetLocale(): SupportedLocale {
  const locale = useValue('locale');
  const result = localeSchema.safeParse(locale);
  return result.success ? (result.data as SupportedLocale) : detectLocale();
}

/**
 * Hook to set the locale
 */
export function useSetLocale() {
  return useSetValueCallback('locale', (locale: SupportedLocale) => locale, []);
}

/**
 * Hook to get the current theme
 */
export function useGetTheme(): ThemeName {
  const theme = useValue('theme');
  const result = themeSchema.safeParse(theme);
  return result.success ? (result.data as ThemeName) : DEFAULT_THEME;
}

/**
 * Hook to set the theme
 */
export function useSetTheme() {
  return useSetValueCallback(
    'theme',
    (theme: ThemeName) => {
      applyTheme(theme);
      return theme;
    },
    [],
  );
}

/**
 * Hook to get the active setlist ID
 */
export function useGetActiveSetlist(): string | undefined {
  const activeSetlistId = useValue('activeSetlistId');
  return typeof activeSetlistId === 'string' ? activeSetlistId : undefined;
}

/**
 * Hook to activate a setlist
 */
export function useActivateSetlist(onSuccess?: () => void) {
  return useSetValueCallback(
    'activeSetlistId',
    (id: string) => {
      onSuccess?.();
      return id;
    },
    [onSuccess],
  );
}

/**
 * Hook to get whether the user has seen the welcome modal
 */
export function useHasSeenWelcome(): boolean {
  const hasSeenWelcome = useValue('hasSeenWelcome');
  const result = hasSeenWelcomeSchema.safeParse(hasSeenWelcome);
  return result.success ? result.data : false;
}

/**
 * Hook to set whether the user has seen the welcome modal
 */
export function useSetHasSeenWelcome() {
  return useSetValueCallback('hasSeenWelcome', (value: boolean) => value, []);
}

/**
 * Hook to get the volume (0-100) of a mixer channel
 */
export function useGetMixerVolume(channel: MixerChannel): number {
  return parseMixer(useValue('mixer'))[channel];
}

/**
 * Hook to set the volume (0-100) of a mixer channel
 */
export function useSetMixerVolume(channel: MixerChannel) {
  const store = useStore();

  return useCallback(
    (volume: number) =>
      store?.setValue(
        'mixer',
        JSON.stringify({ ...parseMixer(store.getValue('mixer')), [channel]: volume }),
      ),
    [channel, store],
  );
}

/**
 * Hook to get how many beats a cue is played earlier (0 to -8)
 */
export function useGetCueOffsetBeats(): number {
  const offset = useValue('cueOffsetBeats');
  const result = cueOffsetBeatsSchema.safeParse(offset);
  return result.success ? result.data : 0;
}

/**
 * Hook to set how many beats a cue is played earlier
 */
export function useSetCueOffsetBeats() {
  return useSetValueCallback('cueOffsetBeats', (offset: number) => offset, []);
}

const ttsVoiceKeys = { en: 'ttsVoiceEn', nl: 'ttsVoiceNl' } as const;

/**
 * Hook to get the URI of the text-to-speech voice selected for a language
 */
export function useGetTtsVoice(language: SpeechLanguage): string | undefined {
  const voice = useValue(ttsVoiceKeys[language]);
  const result = ttsVoiceSchema.safeParse(voice);
  return result.success ? result.data : undefined;
}

/**
 * Hook to set the text-to-speech voice for a language, an empty value clears the selection
 */
export function useSetTtsVoice(language: SpeechLanguage) {
  const store = useStore();
  return useCallback(
    (voiceURI: string) => {
      if (voiceURI) {
        store?.setValue(ttsVoiceKeys[language], voiceURI);
      } else {
        store?.delValue(ttsVoiceKeys[language]);
      }
    },
    [language, store],
  );
}

/**
 * Hook to get whether empty song detail tabs are hidden
 */
export function useGetHideEmptyTabs(): boolean {
  const hide = useValue('hideEmptyTabs');
  const result = hideEmptyTabsSchema.safeParse(hide);
  return result.success ? result.data : false;
}

/**
 * Hook to set whether empty song detail tabs are hidden
 */
export function useSetHideEmptyTabs() {
  return useSetValueCallback('hideEmptyTabs', (hide: boolean) => hide, []);
}

/**
 * Hook to get whether drawing tools are shown
 */
export function useGetShowDrawingTools(): boolean {
  const show = useValue('showDrawingTools');
  const result = showDrawingToolsSchema.safeParse(show);
  return result.success ? result.data : true;
}

/**
 * Hook to set whether drawing tools are shown
 */
export function useSetShowDrawingTools() {
  return useSetValueCallback('showDrawingTools', (show: boolean) => show, []);
}

/**
 * Hook to get the lyrics zoom ratio
 */
export function useGetLyricsZoom(): number {
  const zoom = useValue('lyricsZoom');
  const result = lyricsZoomSchema.safeParse(zoom);
  return result.success ? result.data : 1;
}

/**
 * Hook to set the lyrics zoom ratio
 */
export function useSetLyricsZoom() {
  return useSetValueCallback('lyricsZoom', (zoom: number) => zoom, []);
}

/**
 * Hook to get the sheet music zoom ratio
 */
export function useGetSheetMusicZoom(): number {
  const zoom = useValue('sheetMusicZoom');
  const result = sheetMusicZoomSchema.safeParse(zoom);
  return result.success ? result.data : 1;
}

/**
 * Hook to set the sheet music zoom ratio
 */
export function useSetSheetMusicZoom() {
  return useSetValueCallback('sheetMusicZoom', (zoom: number) => zoom, []);
}

/**
 * Hook to get whether MIDI event log panel is open
 */
export function useGetShowMidiEventLogPanel(): boolean {
  const show = useValue('showMidiEventLogPanel');
  const result = showMidiEventLogPanelSchema.safeParse(show);
  return result.success ? result.data : false;
}

/**
 * Hook to set whether MIDI event log panel is open
 */
export function useSetShowMidiEventLogPanel() {
  return useSetValueCallback('showMidiEventLogPanel', (show: boolean) => show, []);
}
