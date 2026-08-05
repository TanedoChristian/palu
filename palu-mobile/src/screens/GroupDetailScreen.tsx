import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import * as groupsApi from '../api/groups.api';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import type { GroupDetailResponse, GroupMemberPublic } from '../types/group';
import { getApiErrorMessage } from '../utils/apiError';
import { copyTextToClipboard } from '../utils/clipboard';

type Props = NativeStackScreenProps<AppStackParamList, 'GroupDetail'>;

export function GroupDetailScreen({ route }: Props) {
  const { groupId } = route.params;
  const [detail, setDetail] = useState<GroupDetailResponse | null>(null);
  const [members, setMembers] = useState<GroupMemberPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [d, m] = await Promise.all([
        groupsApi.fetchGroupDetail(groupId),
        groupsApi.fetchGroupMembers(groupId),
      ]);
      setDetail(d);
      setMembers(m);
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  async function copyCode(c: string) {
    await copyTextToClipboard(c);
    Alert.alert('Copied', 'Invite code copied to clipboard.');
  }

  function buildShareMessage(inv: { code: string; join_url: string | null }): string {
    const lines = [`Join my Palu savings group. Invite code: ${inv.code}`];
    if (inv.join_url) lines.push(inv.join_url);
    lines.push(`Open in app: palu://join/${inv.code}`);
    return lines.join('\n');
  }

  async function shareInvite(inv: { code: string; join_url: string | null }) {
    try {
      await Share.share({ message: buildShareMessage(inv) });
    } catch {
      /* user dismissed */
    }
  }

  function confirmRotate() {
    Alert.alert(
      'Rotate invite code?',
      'The old code and link will stop working for new members.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Rotate',
          style: 'destructive',
          onPress: () => void doRotate(),
        },
      ],
    );
  }

  async function doRotate() {
    setRotating(true);
    try {
      await groupsApi.rotateInviteCode(groupId);
      await load();
    } catch (e) {
      Alert.alert('Could not rotate', getApiErrorMessage(e));
    } finally {
      setRotating(false);
    }
  }

  if (loading && !detail) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error && !detail) {
    return (
      <Screen scroll={false}>
        <Text style={styles.err}>{error}</Text>
        <Button onPress={() => void load()}>Retry</Button>
      </Screen>
    );
  }

  if (!detail) return null;

  const g = detail.group;

  return (
    <Screen>
      <Text style={styles.title}>{g.name}</Text>
      <Text style={styles.sub}>
        You are {detail.my_role === 'organizer' ? 'the organizer' : 'a member'} · {detail.member_count}{' '}
        {detail.member_count === 1 ? 'member' : 'members'}
      </Text>

      <View style={styles.card}>
        <DetailRow label="Payout" value={g.payout_schedule} />
        <DetailRow label="Anchor date" value={g.schedule_anchor_date} />
        <DetailRow label="Min contribution" value={g.min_contribution} />
        <DetailRow label="Mode" value={g.contribution_mode} />
        {g.fixed_contribution ? (
          <DetailRow label="Fixed amount" value={g.fixed_contribution} />
        ) : null}
      </View>

      {detail.my_role === 'organizer' && detail.invite ? (
        <View style={styles.inviteCard}>
          <Text style={styles.inviteTitle}>Invite & link</Text>
          <Text style={styles.code}>{detail.invite.code}</Text>
          {detail.invite.join_url ? (
            <Text style={styles.url}>{detail.invite.join_url}</Text>
          ) : (
            <Text style={styles.muted}>
              Set PUBLIC_WEB_JOIN_BASE on the API for web share links. App link: palu://join/
              {detail.invite.code}
            </Text>
          )}
          <View style={styles.inviteRow}>
            <Button onPress={() => void copyCode(detail.invite!.code)}>Copy code</Button>
          </View>
          <View style={styles.inviteRow}>
            <Button variant="ghost" onPress={() => void shareInvite(detail.invite!)}>
              Share invite
            </Button>
          </View>
          <Button loading={rotating} variant="ghost" onPress={confirmRotate}>
            Rotate code
          </Button>
        </View>
      ) : null}

      <Text style={styles.membersTitle}>Members</Text>
      {members.map((item) => (
        <View key={item.user_id} style={styles.memberRow}>
          <Text style={styles.memberName}>
            {item.first_name} {item.last_name}
          </Text>
          <Text style={styles.memberMeta}>
            @{item.username} · {item.role}
          </Text>
        </View>
      ))}

      {error ? <Text style={styles.warn}>{error}</Text> : null}
    </Screen>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: spacing.md,
  },
  sub: {
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  detailRow: {
    marginBottom: spacing.sm,
  },
  rowLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  rowValue: {
    fontSize: 16,
    color: colors.text,
    marginTop: 2,
  },
  inviteCard: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  inviteTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: spacing.sm,
  },
  code: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 2,
    color: colors.primaryDark,
    marginBottom: spacing.xs,
  },
  url: {
    fontSize: 14,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  muted: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    lineHeight: 18,
  },
  inviteRow: {
    marginBottom: spacing.sm,
  },
  membersTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: spacing.sm,
  },
  memberRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  memberMeta: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  err: {
    color: colors.error,
    marginBottom: spacing.md,
  },
  warn: {
    color: colors.error,
    marginTop: spacing.md,
  },
});
