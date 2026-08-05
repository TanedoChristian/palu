import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { TextField } from '../components/ui/TextField';
import type { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { signIn, isBusy, lastError, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit() {
    clearError();
    setFormError(null);
    const e = email.trim();
    if (!e || !password) {
      setFormError('Email and password are required.');
      return;
    }
    try {
      await signIn({ email: e, password });
    } catch {
      /* error surfaced via lastError */
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in with your email and password.</Text>
      </View>

      <TextField
        label="Email"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (formError) setFormError(null);
          clearError();
        }}
        error={undefined}
      />
      <TextField
        label="Password"
        secureTextEntry
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          if (formError) setFormError(null);
          clearError();
        }}
        error={undefined}
      />

      {(formError || lastError) && (
        <Text style={styles.banner}>{formError ?? lastError}</Text>
      )}

      <Button loading={isBusy} onPress={onSubmit}>
        Sign in
      </Button>

      <View style={styles.footer}>
        <Text style={styles.muted}>No account yet?</Text>
        <Pressable
          onPress={() => navigation.navigate('Register')}
          hitSlop={8}
          accessibilityRole="link"
          style={styles.linkPressable}
        >
          <Text style={styles.link}>Create one</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  banner: {
    color: colors.error,
    marginBottom: spacing.md,
    fontSize: 14,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  muted: {
    color: colors.textSecondary,
    fontSize: 15,
  },
  linkPressable: {
    marginLeft: 6,
  },
  link: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '600',
  },
});
