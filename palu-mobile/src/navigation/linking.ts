import * as Linking from 'expo-linking';

/** Prefixes for universal / app links; join routing is handled manually so it works before login. */
export const linkingPrefixes = [Linking.createURL('/'), 'palu://'];
