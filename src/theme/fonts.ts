import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono/500Medium';
import { IBMPlexMono_600SemiBold } from '@expo-google-fonts/ibm-plex-mono/600SemiBold';
import { IBMPlexSans_400Regular } from '@expo-google-fonts/ibm-plex-sans/400Regular';
import { IBMPlexSans_500Medium } from '@expo-google-fonts/ibm-plex-sans/500Medium';
import { IBMPlexSans_600SemiBold } from '@expo-google-fonts/ibm-plex-sans/600SemiBold';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';

import { fontFamilies } from './typography';

type FontFamily = (typeof fontFamilies)[keyof typeof fontFamilies];

// Only the weights the typography tokens use (the package barrel would bundle all of them).
// Typed on the token names: a family without a file, or a file without a family, fails typecheck.
export const fontMap: Record<FontFamily, number> = {
  [fontFamilies.dmSansSemiBold]: DMSans_600SemiBold,
  [fontFamilies.dmSansBold]: DMSans_700Bold,
  [fontFamilies.plexSansRegular]: IBMPlexSans_400Regular,
  [fontFamilies.plexSansMedium]: IBMPlexSans_500Medium,
  [fontFamilies.plexSansSemiBold]: IBMPlexSans_600SemiBold,
  [fontFamilies.plexMonoMedium]: IBMPlexMono_500Medium,
  [fontFamilies.plexMonoSemiBold]: IBMPlexMono_600SemiBold,
};

// Safety net: if loading hangs, show the app with the system font instead of a blank screen.
export const FONT_TIMEOUT_MS = 3000;

// True when the app can render: fonts loaded, load failed, or load took too long.
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts(fontMap);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), FONT_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  return loaded || error !== null || timedOut;
}
