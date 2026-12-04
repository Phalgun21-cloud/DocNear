import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { AppUser, Doctor, Patient, Profile, UserType } from '../types';

export interface PatientSignupData {
  user_type: 'patient';
  full_name: string;
  phone?: string;
  date_of_birth?: string;
  gender?: string;
}

export interface DoctorSignupData {
  user_type: 'doctor';
  full_name: string;
  phone?: string;
  specialization_id: string;
  qualification?: string;
  experience_years: string;
  consultation_fee: string;
  address?: string;
  city?: string;
  timezone: string;
}

export type SignupData = PatientSignupData | DoctorSignupData;

interface AuthContextValue {
  user: AppUser | null;
  session: Session | null;
  loading: boolean;
  /** Returns `needsConfirmation: true` when the project requires e-mail confirmation. */
  signUp: (email: string, password: string, data: SignupData) => Promise<{ needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<AppUser>;
  signOut: () => Promise<void>;
  /** True after the user deliberately signed out (guards send them home, not to login). */
  signedOut: boolean;
  refreshUser: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchAppUser(userId: string, email: string): Promise<AppUser | null> {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle<Profile>();
  if (error) throw error;
  if (!profile) return null;

  let doctor: Doctor | null = null;
  let patient: Patient | null = null;

  if (profile.user_type === 'doctor') {
    const { data, error: e } = await supabase.from('doctors').select('*').eq('id', userId).maybeSingle<Doctor>();
    if (e) throw e;
    doctor = data;
  } else {
    const { data, error: e } = await supabase.from('patients').select('*').eq('id', userId).maybeSingle<Patient>();
    if (e) throw e;
    patient = data;
  }

  return {
    id: userId,
    email: profile.email || email,
    userType: profile.user_type as UserType,
    profile,
    doctor,
    patient,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const loadedFor = useRef<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);

  const load = useCallback(async (s: Session | null) => {
    if (!s?.user) {
      loadedFor.current = null;
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const appUser = await fetchAppUser(s.user.id, s.user.email ?? '');
      loadedFor.current = s.user.id;
      setUser(appUser);
    } catch (err) {
      console.error('Failed to load profile', err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Never await Supabase calls inside this callback (it can deadlock the
      // auth client); defer the profile fetch to the next tick instead.
      if (event === 'TOKEN_REFRESHED' && s?.user?.id === loadedFor.current) return;
      if (event === 'USER_UPDATED' && s?.user?.id === loadedFor.current) return;
      setTimeout(() => void load(s), 0);
    });
    return () => data.subscription.unsubscribe();
  }, [load]);

  const signUp = useCallback<AuthContextValue['signUp']>(async (email, password, data) => {
    const { data: result, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data,
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) throw error;
    // With "Confirm email" enabled Supabase returns a user without a session.
    // An obfuscated user with no identities means the e-mail is already taken.
    if (result.user && result.user.identities && result.user.identities.length === 0) {
      throw new Error('An account with this email already exists. Try signing in instead.');
    }
    if (!result.session) return { needsConfirmation: true };
    setSignedOut(false);
    setLoading(true);
    await load(result.session);
    return { needsConfirmation: false };
  }, [load]);

  const signIn = useCallback<AuthContextValue['signIn']>(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw error;
    const appUser = await fetchAppUser(data.user.id, data.user.email ?? '');
    if (!appUser) {
      await supabase.auth.signOut();
      throw new Error('Your account profile could not be found. Please contact support.');
    }
    loadedFor.current = appUser.id;
    setSignedOut(false);
    setSession(data.session);
    setUser(appUser);
    setLoading(false);
    return appUser;
  }, []);

  const signOut = useCallback(async () => {
    setSignedOut(true);
    await supabase.auth.signOut();
    loadedFor.current = null;
    setUser(null);
    setSession(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await load(data.session);
  }, [load]);

  const sendPasswordReset = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, session, loading, signUp, signIn, signOut, signedOut, refreshUser, sendPasswordReset, updatePassword }),
    [user, session, loading, signUp, signIn, signOut, signedOut, refreshUser, sendPasswordReset, updatePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
