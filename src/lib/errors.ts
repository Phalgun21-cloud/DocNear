/** Turns Supabase / network errors into messages that are safe to show users. */
export function friendlyError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!error) return fallback;

  const raw =
    typeof error === 'string'
      ? error
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';

  const msg = raw.toLowerCase();

  if (msg.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (msg.includes('email not confirmed')) return 'Please confirm your email address first. Check your inbox for the link.';
  if (msg.includes('user already registered') || msg.includes('already been registered'))
    return 'An account with this email already exists. Try signing in instead.';
  if (msg.includes('password should be') || msg.includes('weak password'))
    return 'Please choose a stronger password (at least 8 characters).';
  if (msg.includes('rate limit') || code === 'over_email_send_rate_limit')
    return 'Too many attempts. Please wait a minute and try again.';
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('network request failed'))
    return 'Cannot reach the server. Check your internet connection.';
  if (msg.includes('jwt expired')) return 'Your session expired. Please sign in again.';

  // Our database functions raise user-facing messages with these codes.
  if (['P0001', 'P0002', '22001', '22023', '42501', '28000'].includes(code) && raw) return raw;

  if (code === '23505') return 'That record already exists.';
  if (code === '23514') return 'Some of the values you entered are not valid.';

  // Auth errors are already human readable.
  if (typeof error === 'object' && error !== null && 'name' in error && String((error as { name: unknown }).name).startsWith('Auth') && raw) {
    return raw;
  }

  return fallback;
}
