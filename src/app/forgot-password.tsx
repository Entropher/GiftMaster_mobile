import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { KeyRound } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthCard, ErrorBox, PasswordInput } from '@/components/auth-layout';
import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { FieldError, FieldLabel, Input } from '@/components/ui';
import { resetPassword, sendPasswordReset } from '@/lib/auth';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/theme-provider';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_RE = /^\d{6,10}$/; // Supabase's email code length is set in the dashboard (6 by default)

type Errors = { email?: string; code?: string; password?: string };

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  // The sign-in screen passes along whatever email was already typed there.
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Set once the code has been emailed: switches to the "enter code + new password" step.
  const [sentTo, setSentTo] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: sendPasswordReset,
    onSuccess: (_data, sentEmail) => {
      setSentTo(sentEmail);
      setErrorMessage(null);
      toast({ title: 'Email sent', description: 'Check your inbox for the reset code.' });
    },
    onError: (err) => {
      const msg = err.message || 'Could not send the email. Please try again.';
      setErrorMessage(msg);
      toast({ title: 'Email not sent', description: msg, variant: 'destructive' });
    },
  });

  const reset = useMutation({
    mutationFn: resetPassword,
    // Saving the password signs the user in, and the router switches to the signed-in screens.
    onSuccess: () => toast({ title: 'Password updated', description: 'You are now signed in.' }),
    onError: (err) => {
      const msg = err.message || 'Could not reset your password. Please try again.';
      setErrorMessage(msg);
      toast({ title: 'Reset failed', description: msg, variant: 'destructive' });
    },
  });

  const submitEmail = () => {
    const next: Errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = 'Please enter a valid email address';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setErrorMessage(null);
    send.mutate(email.trim());
  };

  const submitReset = () => {
    if (!sentTo) return;
    const next: Errors = {};
    if (!CODE_RE.test(code.trim())) next.code = 'Enter the code from the email';
    if (password.length < 8) next.password = 'Password must be at least 8 characters';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setErrorMessage(null);
    reset.mutate({ email: sentTo, code: code.trim(), password });
  };

  if (!sentTo) {
    return (
      <AuthCard title="Reset your password" description="Enter your account's email and we'll send you a reset code">
        {errorMessage ? <ErrorBox testID="text-forgot-error">{errorMessage}</ErrorBox> : null}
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
            onSubmitEditing={submitEmail}
            testID="input-email"
          />
          <FieldError message={errors.email} />
        </View>
        <Button label="Send reset code" loading={send.isPending} onPress={submitEmail} testID="button-send-reset" />
      </AuthCard>
    );
  }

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
          <KeyRound size={28} color={colors.primary} />
        </View>
      }
      description={
        <>
          If an account exists for{' '}
          <Text style={{ fontSize: 14, fontWeight: '500' }} testID="text-reset-email">
            {sentTo}
          </Text>
          , we sent it a reset code. Enter it below with your new password.
        </>
      }>
      {errorMessage ? <ErrorBox testID="text-reset-error">{errorMessage}</ErrorBox> : null}
      <View>
        <FieldLabel>Reset code</FieldLabel>
        <Input
          value={code}
          onChangeText={setCode}
          placeholder="123456"
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={10}
          testID="input-reset-code"
        />
        <FieldError message={errors.code} />
      </View>
      <View>
        <FieldLabel>New password</FieldLabel>
        <PasswordInput
          value={password}
          onChangeText={setPassword}
          placeholder="At least 8 characters"
          newPassword
          onSubmitEditing={submitReset}
        />
        <FieldError message={errors.password} />
      </View>

      <Button label="Set new password" loading={reset.isPending} onPress={submitReset} testID="button-submit-reset" />
      <Button
        variant="outline"
        label="Send a new code"
        loading={send.isPending}
        onPress={() => send.mutate(sentTo)}
        testID="button-resend-reset"
      />
      <Text
        style={{ fontSize: 14, color: colors.primary, fontWeight: '500', textAlign: 'center' }}
        onPress={() => {
          setSentTo(null);
          setCode('');
          setErrorMessage(null);
        }}
        testID="link-change-email">
        Use a different email
      </Text>
    </AuthCard>
  );
}
