import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AuthCard, ErrorBox, PasswordInput } from '@/components/auth-layout';
import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { FieldError, FieldLabel, Input } from '@/components/ui';
import { ApiError, AUTH_USER_KEY, queryClient } from '@/lib/api';
import { resendActivation, signIn } from '@/lib/auth';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/theme-provider';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const login = useMutation({
    mutationFn: (data: { email: string; password: string }) => signIn(data.email, data.password),
    onSuccess: (user) => {
      // Setting the user flips the router to the signed-in screens.
      queryClient.setQueryData(AUTH_USER_KEY, user);
      toast({ title: 'Welcome back!', description: `Signed in as ${user.email}` });
    },
    onError: (err) => {
      const msg = err.message || 'Invalid email or password';
      setErrorMessage(msg);
      // 403 + needsVerification: the account exists but the email isn't activated yet.
      if (err instanceof ApiError && err.data?.needsVerification) {
        setUnverifiedEmail(typeof err.data.email === 'string' ? err.data.email : email);
      } else {
        setUnverifiedEmail(null);
      }
      toast({ title: 'Sign in failed', description: msg, variant: 'destructive' });
    },
  });

  const resend = useMutation({
    mutationFn: resendActivation,
    onSuccess: () => toast({ title: 'Email sent', description: 'A new activation link has been sent to your inbox.' }),
    onError: () => toast({ title: 'Failed to resend', description: 'Please try again shortly.', variant: 'destructive' }),
  });

  const submit = () => {
    const errors: typeof fieldErrors = {};
    if (!EMAIL_RE.test(email.trim())) errors.email = 'Please enter a valid email address';
    if (!password) errors.password = 'Password is required';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setErrorMessage(null);
    setUnverifiedEmail(null);
    login.mutate({ email: email.trim(), password });
  };

  return (
    <AuthCard title="Welcome back" description="Sign in to continue finding the perfect gifts">
      {errorMessage ? (
        <ErrorBox testID="text-login-error">
          <Text style={{ color: colors.destructive, fontSize: 14 }}>{errorMessage}</Text>
          {unverifiedEmail ? (
            <Pressable
              onPress={() => resend.mutate(unverifiedEmail)}
              disabled={resend.isPending}
              style={{ marginTop: 4 }}
              testID="button-resend-verification">
              <Text style={{ color: colors.destructive, fontSize: 14, fontWeight: '500', textDecorationLine: 'underline' }}>
                {resend.isPending ? 'Sending…' : 'Resend activation email'}
              </Text>
            </Pressable>
          ) : null}
        </ErrorBox>
      ) : null}

      <View>
        <FieldLabel>Email</FieldLabel>
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          testID="input-email"
        />
        <FieldError message={fieldErrors.email} />
      </View>
      <View>
        <FieldLabel>Password</FieldLabel>
        <PasswordInput value={password} onChangeText={setPassword} onSubmitEditing={submit} />
        <FieldError message={fieldErrors.password} />
        <Text
          style={{ fontSize: 14, color: colors.primary, fontWeight: '500', alignSelf: 'flex-end', marginTop: 8 }}
          onPress={() => router.push({ pathname: '/forgot-password', params: { email: email.trim() } })}
          testID="link-forgot-password">
          Forgot password?
        </Text>
      </View>

      <Button label="Sign in" loading={login.isPending} onPress={submit} testID="button-submit-login" />

      <Text style={{ fontSize: 14, color: colors.mutedForeground, textAlign: 'center' }}>
        Don&apos;t have an account?{' '}
        <Text
          style={{ fontSize: 14, color: colors.primary, fontWeight: '500' }}
          onPress={() => router.replace('/register')}
          testID="link-register">
          Create one
        </Text>
      </Text>
    </AuthCard>
  );
}
