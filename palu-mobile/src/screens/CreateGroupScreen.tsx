import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import * as groupsApi from '../api/groups.api';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { TextField } from '../components/ui/TextField';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import type { ContributionMode, PayoutSchedule } from '../types/group';
import { getApiErrorMessage } from '../utils/apiError';

type Props = NativeStackScreenProps<AppStackParamList, 'CreateGroup'>;

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
      accessibilityRole="button"
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function CreateGroupScreen({ navigation }: Props) {
  const [name, setName] = useState('');
  const [payoutSchedule, setPayoutSchedule] = useState<PayoutSchedule>('monthly');
  const [scheduleAnchorDate, setScheduleAnchorDate] = useState(todayISO);
  const [minContribution, setMinContribution] = useState('25');
  const [contributionMode, setContributionMode] = useState<ContributionMode>('flex');
  const [fixedContribution, setFixedContribution] = useState('');
  const [startsOn, setStartsOn] = useState('');
  const [endsOn, setEndsOn] = useState('');
  const [interestPct, setInterestPct] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    const min = Number(minContribution);
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    if (!Number.isFinite(min) || min <= 0) {
      setError('Minimum contribution must be a positive number.');
      return;
    }
    let fixed: number | null = null;
    if (contributionMode === 'fixed') {
      fixed = Number(fixedContribution);
      if (!Number.isFinite(fixed) || fixed <= 0) {
        setError('Fixed contribution amount is required when mode is Fixed.');
        return;
      }
    }
    let defaultLoanInterestAnnualPct: number | null = null;
    if (interestPct.trim()) {
      const p = Number(interestPct);
      if (!Number.isFinite(p) || p < 0 || p > 100) {
        setError('Interest % must be between 0 and 100.');
        return;
      }
      defaultLoanInterestAnnualPct = p;
    }

    setSubmitting(true);
    try {
      const detail = await groupsApi.createGroup({
        name: name.trim(),
        payoutSchedule,
        scheduleAnchorDate,
        minContribution: min,
        contributionMode,
        fixedContribution: contributionMode === 'fixed' ? fixed : null,
        startsOn: startsOn.trim() || null,
        endsOn: endsOn.trim() || null,
        defaultLoanInterestAnnualPct,
      });
      navigation.replace('GroupDetail', { groupId: detail.group.id });
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Text style={styles.lead}>
        Set the savings rules for your group. Members join with the invite code you will receive
        after creation.
      </Text>

      <TextField label="Group name" value={name} onChangeText={setName} />

      <Text style={styles.fieldLabel}>Payout schedule</Text>
      <View style={styles.row}>
        <Chip
          label="Monthly"
          selected={payoutSchedule === 'monthly'}
          onPress={() => setPayoutSchedule('monthly')}
        />
        <Chip
          label="Biweekly"
          selected={payoutSchedule === 'biweekly'}
          onPress={() => setPayoutSchedule('biweekly')}
        />
      </View>

      <TextField
        label="Schedule anchor date"
        placeholder="YYYY-MM-DD"
        value={scheduleAnchorDate}
        onChangeText={setScheduleAnchorDate}
        autoCapitalize="none"
      />

      <TextField
        label="Minimum contribution"
        keyboardType="decimal-pad"
        value={minContribution}
        onChangeText={setMinContribution}
      />

      <Text style={styles.fieldLabel}>Contribution mode</Text>
      <View style={styles.row}>
        <Chip
          label="Flexible"
          selected={contributionMode === 'flex'}
          onPress={() => setContributionMode('flex')}
        />
        <Chip
          label="Fixed"
          selected={contributionMode === 'fixed'}
          onPress={() => setContributionMode('fixed')}
        />
      </View>

      {contributionMode === 'fixed' ? (
        <TextField
          label="Fixed contribution amount"
          keyboardType="decimal-pad"
          value={fixedContribution}
          onChangeText={setFixedContribution}
        />
      ) : null}

      <TextField
        label="Starts on (optional)"
        placeholder="YYYY-MM-DD"
        value={startsOn}
        onChangeText={setStartsOn}
        autoCapitalize="none"
      />
      <TextField
        label="Ends on (optional)"
        placeholder="YYYY-MM-DD"
        value={endsOn}
        onChangeText={setEndsOn}
        autoCapitalize="none"
      />
      <TextField
        label="Default loan interest % annual (optional)"
        keyboardType="decimal-pad"
        value={interestPct}
        onChangeText={setInterestPct}
      />

      {error ? <Text style={styles.err}>{error}</Text> : null}

      <Button loading={submitting} onPress={() => void onSubmit()}>
        Create group
      </Button>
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
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  chip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: '#E3F2FD',
  },
  chipText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.primaryDark,
  },
  err: {
    color: colors.error,
    marginBottom: spacing.md,
  },
});
