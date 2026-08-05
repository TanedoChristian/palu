/**
 * Use the native ExpoClipboard entry instead of `expo-clipboard` barrel (`Clipboard.js`),
 * which pulls in `ClipboardPasteButton` and can fail Metro resolution on Android (SDK 54).
 */
import ExpoClipboard from 'expo-clipboard/build/ExpoClipboard';

export async function copyTextToClipboard(text: string): Promise<void> {
  if (typeof ExpoClipboard.setStringAsync !== 'function') {
    throw new Error('Clipboard is not available on this platform');
  }
  await ExpoClipboard.setStringAsync(text);
}
