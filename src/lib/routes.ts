import type { AppUser } from '../types';

export function homePathFor(user: Pick<AppUser, 'userType'> | null): string {
  if (!user) return '/';
  return user.userType === 'doctor' ? '/doctor' : '/patient';
}

/** Only allow same-site relative redirects (prevents open redirects via ?next=). */
export function safeNext(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null;
  return next;
}

/**
 * Where to send a user after signing in or signing up: the requested page when
 * it is safe and allowed for their role (their own portal or the public
 * directory), otherwise their dashboard.
 */
export function postAuthTarget(user: Pick<AppUser, 'userType'>, next: string | null | undefined): string {
  const target = safeNext(next);
  if (target) {
    const path = target.split(/[?#]/)[0];
    const ownPortal = path === `/${user.userType}` || path.startsWith(`/${user.userType}/`);
    const publicDirectory = path === '/doctors' || path.startsWith('/doctors/');
    if (ownPortal || publicDirectory) return target;
  }
  return homePathFor(user);
}
