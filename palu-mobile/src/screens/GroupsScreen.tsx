import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import * as groupsApi from '../api/groups.api';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import type { GroupListItem } from '../types/group';
import { getApiErrorMessage } from '../utils/apiError';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Groups'>;

export function GroupsScreen({ navigation }: Props) {
  const [groups, setGroups] = useState<GroupListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await groupsApi.fetchMyGroups();
      setGroups(data);
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
          onPress={() => navigation.navigate('CreateGroup')}
        >
          <Text style={styles.actionLabel}>Create group</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.actionBtnSecondary, pressed && styles.pressed]}
          onPress={() => navigation.navigate('JoinGroup', {})}
        >
          <Text style={styles.actionLabelSecondary}>Join with code</Text>
        </Pressable>
      </View>

      {error ? <Text style={styles.err}>{error}</Text> : null}

      {loading ? (
        <ActivityIndicator style={styles.center} color={colors.primary} />
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>No groups yet. Create one or join with an invite code.</Text>
          }
          contentContainerStyle={groups.length === 0 ? styles.emptyWrap : styles.listPad}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => navigation.navigate('GroupDetail', { groupId: item.id })}
            >
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardMeta}>
                {item.my_role === 'organizer' ? 'Organizer' : 'Member'} · {item.member_count}{' '}
                {item.member_count === 1 ? 'member' : 'members'}
              </Text>
              <Text style={styles.cardHint}>{item.payout_schedule} · min {item.min_contribution}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionBtnSecondary: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionLabel: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  actionLabelSecondary: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  pressed: {
    opacity: 0.88,
  },
  err: {
    color: colors.error,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  center: {
    marginTop: spacing.xl,
  },
  listPad: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyWrap: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  empty: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPressed: {
    opacity: 0.92,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  cardMeta: {
    marginTop: 4,
    fontSize: 14,
    color: colors.textSecondary,
  },
  cardHint: {
    marginTop: 6,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
