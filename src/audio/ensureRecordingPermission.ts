import { Alert, Linking } from 'react-native';

/**
 * Request mic access before arming a recording. On deny, show an alert with
 * Open Settings and return false (caller must not create a memo or start capture).
 */
export async function ensureRecordingPermission(
  requestPermission: () => Promise<boolean>
): Promise<boolean> {
  const granted = await requestPermission();
  if (granted) {
    return true;
  }
  Alert.alert(
    'Microphone access needed',
    'Allow microphone access to record audio.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Open Settings',
        onPress: () => {
          void Linking.openSettings();
        },
      },
    ]
  );
  return false;
}
