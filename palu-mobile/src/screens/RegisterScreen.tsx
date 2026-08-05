import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import * as authApi from '../api/auth.api';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { TextField } from '../components/ui/TextField';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { getApiErrorMessage } from '../utils/apiError';
import { normalizePhoneInput } from '../utils/phone';

type Step = 'phone' | 'details';

export function RegisterScreen() {
  const { signUp, isBusy, lastError, clearError } = useAuth();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function onSendCode() {
    clearError();
    setLocalError(null);
    const normalized = normalizePhoneInput(phone);
    if (normalized.length < 8) {
      setLocalError('Enter a valid phone number (E.164, e.g. +15551234567).');
      return;
    }
    setSendingOtp(true);
    try {
      await authApi.sendOtp({ phone: normalized, purpose: 'register' });
      setPhone(normalized);
      setStep('details');
    } catch (e) {
      setLocalError(getApiErrorMessage(e));
    } finally {
      setSendingOtp(false);
    }
  }

  async function onRegister() {
    clearError();
    setLocalError(null);
    if (!/^[0-9]{6}$/.test(smsCode.trim())) {
      setLocalError('SMS code must be 6 digits.');
      return;
    }
    if (username.trim().length < 2) {
      setLocalError('Username must be at least 2 characters.');
      return;
    }
    if (!email.includes('@')) {
      setLocalError('Enter a valid email.');
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setLocalError('First and last name are required.');
      return;
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters.');
      return;
    }
    try {
      await signUp({
        username: username.trim(),
        email: email.trim(),
        phone,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        password,
        smsCode: smsCode.trim(),
      });
    } catch {
      /* surfaced via lastError */
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Join Palu</Text>
        <Text style={styles.subtitle}>
          {step === 'phone'
            ? 'We will text a 6-digit code to verify your phone. In dev with SMS dry-run, check the API terminal for the code.'
            : 'Complete your profile to finish registration.'}
        </Text>
      </View>

      {step === 'phone' ? (
        <>
          <TextField
            label="Phone (E.164)"
            placeholder="+15551234567"
            autoCapitalize="none"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
          {(localError || lastError) && (
            <Text style={styles.banner}>{localError ?? lastError}</Text>
          )}
          <Button loading={sendingOtp} onPress={onSendCode}>
            Send verification code
          </Button>
        </>
      ) : (
        <>
          <Text style={styles.phoneLine}>
            Phone: <Text style={styles.phoneStrong}>{phone}</Text>
          </Text>
          <TextField
            label="SMS code"
            placeholder="123456"
            keyboardType="number-pad"
            maxLength={6}
            value={smsCode}
            onChangeText={setSmsCode}
          />
          <TextField label="Username" autoCapitalize="none" value={username} onChangeText={setUsername} />
          <TextField
            label="Email"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextField label="First name" value={firstName} onChangeText={setFirstName} />
          <TextField label="Last name" value={lastName} onChangeText={setLastName} />
          <TextField
            label="Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          {(localError || lastError) && (
            <Text style={styles.banner}>{localError ?? lastError}</Text>
          )}
          <Button loading={isBusy} onPress={onRegister}>
            Create account
          </Button>
          <Button
            variant="ghost"
            disabled={isBusy || sendingOtp}
            onPress={() => {
              setStep('phone');
              setLocalError(null);
              clearError();
            }}
            style={styles.back}
          >
            Use a different phone
          </Button>
        </>
      )}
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
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  banner: {
    color: colors.error,
    marginBottom: spacing.md,
    fontSize: 14,
  },
  phoneLine: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  phoneStrong: {
    color: colors.text,
    fontWeight: '600',
  },
  back: {
    marginTop: spacing.md,
  },
});
