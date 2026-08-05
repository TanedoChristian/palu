import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { apiClient } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

type HealthResponse = { ok: boolean };

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { user, signOut, isBusy } = useAuth();
  const [health, setHealth] = useState<'loading' | 'ok' | 'error'>('loading');

  const loadHealth = useCallback(async () => {
    setHealth('loading');
    try {
      const { data } = await apiClient.get<HealthResponse>('/api/v1/health');
      setHealth(data.ok ? 'ok' : 'error');
    } catch {
      setHealth('error');
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  if (!user) {
    return null;
  }

  return (
    <Screen>
      <View style={styles.card}>
        <Text style={styles.greeting}>Hello, {user.first_name}</Text>
        <Text style={styles.meta}>@{user.username}</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{user.email}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Phone</Text>
          <Text style={styles.value}>{user.phone}</Text>
        </View>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.statusTitle}>API health</Text>
        <Text style={styles.statusText}>
          {health === 'loading' && 'Checking…'}
          {health === 'ok' && 'Connected — Palu API is reachable.'}
          {health === 'error' && 'Could not reach the API. Check EXPO_PUBLIC_API_URL and that the server is running.'}
        </Text>
        <Button variant="ghost" onPress={loadHealth} disabled={health === 'loading'}>
          Retry
        </Button>
      </View>

      <View style={styles.groupActions}>
        <Button onPress={() => navigation.navigate('Groups')}>My groups</Button>
        <View style={styles.actionGap} />
        <Button variant="ghost" onPress={() => navigation.navigate('JoinGroup', {})}>
          Join with invite code
        </Button>
      </View>

      <View style={styles.spacer} />

      <Button loading={isBusy} onPress={() => void signOut()}>
        Sign out
      </Button>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: 4,
  },
  meta: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  row: {
    marginTop: spacing.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 16,
    color: colors.text,
    marginTop: 2,
  },
  statusCard: {
    marginTop: spacing.lg,
    backgroundColor: colors.overlay,
    borderRadius: 12,
    padding: spacing.md,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: spacing.xs,
  },
  statusText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  groupActions: {
    marginTop: spacing.lg,
  },
  actionGap: {
    height: spacing.sm,
  },
  spacer: {
    flexGrow: 1,
    minHeight: spacing.xl,
  },
});
