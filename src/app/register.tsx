import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthCard, ErrorBox, PasswordInput } from '@/components/auth-layout';
import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { FieldError, FieldLabel, Input } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/theme-provider';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = { firstName?: string; lastName?: string; email?: string; password?: string };

export default function RegisterScreen() {
  const { colors } = useTheme();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  // The server answers 202 and emails an activation link; the user signs in after activating.
  const register = useMutation({
    mutationFn: (data: { email: string; password: string; firstName: string; lastName?: string }) =>
      apiRequest<{ message: string; email: string }>('POST', '/api/auth/register', data),
    onSuccess: (data) => setPendingEmail(data.email),
    onError: (err) => {
      const msg = err.message || 'Something went wrong. Please try again.';
      setErrorMessage(msg);
      toast({ title: 'Registration failed', description: msg, variant: 'destructive' });
    },
  });

  const resend = useMutation({
    mutationFn: (address: string) => apiRequest('POST', '/api/auth/resend-activation', { email: address }),
    onSuccess: () => toast({ title: 'Email sent', description: 'A new activation link has been sent to your inbox.' }),
    onError: () => toast({ title: 'Failed to resend', description: 'Please try again shortly.', variant: 'destructive' }),
  });

  // Same rules as the server's registerSchema.
  const submit = () => {
    const next: Errors = {};
    if (!firstName.trim()) next.firstName = 'First name is required';
    else if (firstName.length > 60) next.firstName = 'First name is too long';
    if (lastName.length > 60) next.lastName = 'Last name is too long';
    if (!EMAIL_RE.test(email.trim())) next.email = 'Please enter a valid email address';
    if (password.length < 8) next.password = 'Password must be at least 8 characters';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setErrorMessage(null);
    register.mutate({
      email: email.trim(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim() || undefined,
    });
  };

  if (pendingEmail) {
    return (
      <AuthCard
        title="Check your email"
        header={
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: 'rgba(251,106,125,0.1)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Mail size={28} color={colors.primary} />
          </View>
        }
        description={
          <>
            We sent an activation link to{' '}
            <Text style={{ fontSize: 14, fontWeight: '500' }} testID="text-pending-email">
              {pendingEmail}
            </Text>
          </>
        }>
        <Text style={{ fontSize: 14, color: colors.mutedForeground, textAlign: 'center' }}>
          Click the link in the email to activate your account, then come back here and sign in. The link expires in 24
          hours.
        </Text>
        <Text style={{ fontSize: 14, color: colors.mutedForeground, textAlign: 'center' }}>Didn&apos;t receive it?</Text>
        <Button
          variant="outline"
          label="Resend activation email"
          loading={resend.isPending}
          onPress={() => resend.mutate(pendingEmail)}
          testID="button-resend-email"
        />
        <Button label="Back to sign in" onPress={() => router.replace('/login')} testID="link-back-to-login" />
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Create your account" description="Start finding personalized gift ideas in seconds">
      {errorMessage ? <ErrorBox testID="text-register-error">{errorMessage}</ErrorBox> : null}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <FieldLabel>First name</FieldLabel>
          <Input
            value={firstName}
            onChangeText={setFirstName}
            placeholder="Jane"
            autoComplete="given-name"
            textContentType="givenName"
            testID="input-first-name"
          />
          <FieldError message={errors.firstName} />
        </View>
        <View style={{ flex: 1 }}>
          <FieldLabel>Last name</FieldLabel>
          <Input
            value={lastName}
            onChangeText={setLastName}
            placeholder="Doe"
            autoComplete="family-name"
            textContentType="familyName"
            testID="input-last-name"
          />
          <FieldError message={errors.lastName} />
        </View>
      </View>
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
        <FieldError message={errors.email} />
      </View>
      <View>
        <FieldLabel>Password</FieldLabel>
        <PasswordInput
          value={password}
          onChangeText={setPassword}
          placeholder="At least 8 characters"
          newPassword
          onSubmitEditing={submit}
        />
        <FieldError message={errors.password} />
      </View>

      <Button label="Create account" loading={register.isPending} onPress={submit} testID="button-submit-register" />

      <Text style={{ fontSize: 14, color: colors.mutedForeground, textAlign: 'center' }}>
        Already have an account?{' '}
        <Text
          style={{ fontSize: 14, color: colors.primary, fontWeight: '500' }}
          onPress={() => router.replace('/login')}
          testID="link-login">
          Sign in
        </Text>
      </Text>
    </AuthCard>
  );
}
