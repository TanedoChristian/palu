import {
  createNavigationContainerRef,
  DefaultTheme,
  NavigationContainer,
  type Theme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAuth } from '../auth/AuthContext';
import { CreateGroupScreen } from '../screens/CreateGroupScreen';
import { GroupDetailScreen } from '../screens/GroupDetailScreen';
import { GroupsScreen } from '../screens/GroupsScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { JoinGroupScreen } from '../screens/JoinGroupScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { colors } from '../theme/colors';
import { linkingPrefixes } from './linking';
import type { AppStackParamList, AuthStackParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();

export const appNavigationRef = createNavigationContainerRef<AppStackParamList>();

const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    primary: colors.primary,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.primary,
  },
};

function parseJoinCodeFromUrl(url: string | null): string | null {
  if (!url) return null;
  const match = url.match(/join\/([^/?#]+)/i);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export function RootNavigator() {
  const { user, isReady } = useAuth();
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(null);
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    function handleUrl(url: string | null) {
      const code = parseJoinCodeFromUrl(url);
      if (!code) return;
      if (userRef.current && appNavigationRef.isReady()) {
        appNavigationRef.navigate('JoinGroup', { code });
      } else {
        setPendingJoinCode(code);
      }
    }

    void Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener('url', (e) => handleUrl(e.url));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!user || !pendingJoinCode) return;
    const t = setTimeout(() => {
      if (appNavigationRef.isReady()) {
        appNavigationRef.navigate('JoinGroup', { code: pendingJoinCode });
        setPendingJoinCode(null);
      }
    }, 150);
    return () => clearTimeout(t);
  }, [user, pendingJoinCode]);

  if (!isReady) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer
      ref={appNavigationRef}
      linking={{ prefixes: linkingPrefixes }}
      theme={navTheme}
    >
      {user ? (
        <AppStack.Navigator
          key="app"
          initialRouteName="Home"
          screenOptions={{
            headerStyle: { backgroundColor: colors.primary },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '600' },
          }}
        >
          <AppStack.Screen name="Home" component={HomeScreen} options={{ title: 'Palu' }} />
          <AppStack.Screen name="Groups" component={GroupsScreen} options={{ title: 'Groups' }} />
          <AppStack.Screen
            name="CreateGroup"
            component={CreateGroupScreen}
            options={{ title: 'New group' }}
          />
          <AppStack.Screen
            name="GroupDetail"
            component={GroupDetailScreen}
            options={{ title: 'Group' }}
          />
          <AppStack.Screen
            name="JoinGroup"
            component={JoinGroupScreen}
            options={{ title: 'Join with code' }}
          />
        </AppStack.Navigator>
      ) : (
        <AuthStack.Navigator
          key="auth"
          screenOptions={{
            headerStyle: { backgroundColor: colors.primary },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '600' },
            headerShadowVisible: false,
          }}
        >
          <AuthStack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign in' }} />
          <AuthStack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: 'Create account' }}
          />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
