import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import * as groupsApi from '../api/groups.api';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { TextField } from '../components/ui/TextField';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { getApiErrorMessage } from '../utils/apiError';

type Props = NativeStackScreenProps<AppStackParamList, 'JoinGroup'>;

export function JoinGroupScreen({ navigation, route }: Props) {
  const [code, setCode] = useState(route.params?.code ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.code) {
      setCode(route.params.code);
    }
  }, [route.params?.code]);

  async function onJoin() {
    setError(null);
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length < 4) {
      setError('Enter the invite code from the organizer.');
      return;
    }
    setBusy(true);
    try {
      const detail = await groupsApi.joinGroupByCode(trimmed);
      navigation.replace('GroupDetail', { groupId: detail.group.id });
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text style={styles.lead}>
        Ask the organizer for the invite code, or open an invite link on this device. Codes are not
        case-sensitive.
      </Text>
      <TextField
        label="Invite code"
        autoCapitalize="characters"
        autoCorrect={false}
        value={code}
        onChangeText={setCode}
      />
      {error ? <Text style={styles.err}>{error}</Text> : null}
      <Button loading={busy} onPress={() => void onJoin()}>
        Join group
      </Button>
      <View style={styles.hint}>
        <Text style={styles.hintText}>
          Invite links look like palu://join/CODE or a web URL ending in /join/CODE when the server
          sets PUBLIC_WEB_JOIN_BASE.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  err: {
    color: colors.error,
    marginBottom: spacing.md,
  },
  hint: {
    marginTop: spacing.lg,
  },
  hintText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
