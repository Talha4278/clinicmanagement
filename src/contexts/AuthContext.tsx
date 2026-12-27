import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Staff, ClinicTenant, ClinicSignUpData, ActiveSession } from '../lib/types';
import {
  getActiveClinic,
  setActiveClinic,
  registerNewClinic,
  loadStaffForUser,
  removeLegacyStoredCredentials,
  syncClinicFromDatabase,
  CLINIC_TENANT_EVENT,
} from '../lib/tenancy';
import {
  registerSession,
  heartbeatSession,
  terminateSession,
  terminateOtherSessions,
  endCurrentSession,
  getActiveSessions,
  listenForSessionTermination,
  SESSION_UPDATED_EVENT,
} from '../lib/sessionManager';
import { seedDemoData, cleanLegacyDemoData } from '../lib/demoData';
import { purgeClinicDemoData } from '../lib/clinicStorage';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  staff: Staff | null;
  activeClinic: ClinicTenant;
  activeSessions: ActiveSession[];
  terminatedNotice: string | null;
  loading: boolean;
  clearTerminatedNotice: () => void;
  terminateSessionById: (sessionId: string) => void;
  terminateAllOtherSessions: () => void;
  signIn: (
    email: string,
    password: string,
    forceTerminateOldest?: boolean
  ) => Promise<{
    error: string | null;
    sessionExceeded?: boolean;
    activeCount?: number;
    maxSessions?: number;
  }>;
  registerClinic: (data: ClinicSignUpData) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  switchClinicTenant: (clinicId: string) => void;
  signInAsDemo: (role?: 'admin' | 'doctor' | 'receptionist') => void;
  signOut: () => Promise<void>;
  refreshClinicStatus: () => Promise<ClinicTenant | null>;
}

const UNLINKED_ACCOUNT_MESSAGE =
  'This login is not linked to an active clinic account. Please ask your clinic administrator or contact support.';

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_STAFF_MAP: Record<string, Staff> = {
  doctor: {
    id: 'staff-demo-doc',
    user_id: 'user-demo-doc',
    clinic_id: 'clinic-dentivista-01',
    name: 'Dr. Sarah Tariq',
    role: 'doctor',
    email: 'sarah@dentivista.com',
    phone: '+92 300 5551234',
    specialization: 'Dental Surgeon & Implantologist',
    active: true,
    created_at: new Date().toISOString(),
  },
  admin: {
    id: 'staff-demo-admin',
    user_id: 'user-demo-admin',
    clinic_id: 'clinic-dentivista-01',
    name: 'Clinic Administrator',
    role: 'admin',
    email: 'admin@dentivista.com',
    phone: '+92 300 1112233',
    specialization: 'Operations & Management',
    active: true,
    created_at: new Date().toISOString(),
  },
  receptionist: {
    id: 'staff-demo-rec',
    user_id: 'user-demo-rec',
    clinic_id: 'clinic-dentivista-01',
    name: 'Ayesha Khan',
    role: 'receptionist',
    email: 'reception@dentivista.com',
    phone: '+92 300 4445566',
    specialization: 'Front Desk & Patient Care',
    active: true,
    created_at: new Date().toISOString(),
  },
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [activeClinic, setActiveClinicState] = useState<ClinicTenant>(getActiveClinic);
  const [activeSessions, setActiveSessionsState] = useState<ActiveSession[]>([]);
  const [terminatedNotice, setTerminatedNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchStaff(currentUser: User): Promise<{ staff: Staff; clinic: ClinicTenant } | null> {
    const staffData = await loadStaffForUser(currentUser);
    if (!staffData?.active || !staffData.clinic_id) {
      setStaff(null);
      setTerminatedNotice(UNLINKED_ACCOUNT_MESSAGE);
      await supabase.auth.signOut();
      return null;
    }

    const clinic = (await syncClinicFromDatabase(staffData.clinic_id)) || setActiveClinic(staffData.clinic_id);
    setActiveClinicState(clinic);
    setStaff(staffData);
    return { staff: staffData, clinic };
  }

  function refreshSessions() {
    const list = getActiveSessions(activeClinic?.id);
    setActiveSessionsState(list);
  }

  useEffect(() => {
    // 1. Initial clinic status sync from database
    const initialClinic = getActiveClinic();
    syncClinicFromDatabase(initialClinic.id).then((synced) => {
      if (synced) {
        setActiveClinicState(synced);
      }
    });

    // 2. Realtime subscription: instantly react when clinic status is changed in Supabase dashboard
    const realtimeChannel = supabase
      .channel('realtime_clinics_status_listener')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'clinics',
        },
        async (payload) => {
          const updatedRow = payload.new as any;
          if (updatedRow?.id) {
            const currentActive = getActiveClinic();
            if (updatedRow.id === currentActive.id || updatedRow.slug === currentActive.slug) {
              const synced = await syncClinicFromDatabase(updatedRow.id);
              if (synced) {
                setActiveClinicState(synced);
              }
            }
          }
        }
      )
      .subscribe();

    // 3. Listen to clinic tenant change events
    function handleTenantChange(e: Event) {
      const ce = e as CustomEvent<ClinicTenant>;
      const newClinic = ce.detail || getActiveClinic();
      setActiveClinicState(newClinic);
      setActiveSessionsState(getActiveSessions(newClinic.id));
    }

    // 4. Listen to session updates
    function handleSessionsUpdated() {
      refreshSessions();
    }

    window.addEventListener(CLINIC_TENANT_EVENT, handleTenantChange);
    window.addEventListener(SESSION_UPDATED_EVENT, handleSessionsUpdated);

    // 3. Listen to remote session termination (broadcast or local)
    const cleanupTerminationListener = listenForSessionTermination((reason) => {
      setTerminatedNotice(reason || 'Your session was terminated from another browser or device.');
      localStorage.removeItem('dentivista_demo_role');
      setUser(null);
      setStaff(null);
      setSession(null);
    });

    // 4. Handle tab unload
    const handleBeforeUnload = () => {
      endCurrentSession();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    // Check if user entered via landing page "Sign In" or "Sign Up" links
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const isExplicitSignIn = urlParams?.get('mode') === 'signin';
    const isExplicitSignUp = urlParams?.get('mode') === 'signup';

    if (isExplicitSignIn || isExplicitSignUp) {
      // Clear demo role so landing page "Sign In" doesn't trap the user in demo mode
      localStorage.removeItem('dentivista_demo_role');
    }

    removeLegacyStoredCredentials();

    // Safety guard: ensure loading state is NEVER stuck indefinitely
    let authSettled = false;
    const safetyTimer = setTimeout(() => {
      if (!authSettled) {
        console.warn('Auth state resolution safety timeout reached (1500ms); releasing loading screen to prevent UI hang.');
        authSettled = true;
        setLoading(false);
      }
    }, 1500);

    const markAuthSettled = () => {
      if (!authSettled) {
        authSettled = true;
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    };

    // 1. Initial session restore check for demo user (bypassed if explicit sign-in/sign-up)
    const demoRole = !isExplicitSignIn && !isExplicitSignUp ? localStorage.getItem('dentivista_demo_role') : null;
    if (demoRole && DEMO_STAFF_MAP[demoRole]) {
      const demoStaff = DEMO_STAFF_MAP[demoRole];
      const demoUser = {
        id: demoStaff.user_id!,
        email: demoStaff.email,
        app_metadata: {},
        user_metadata: {},
        aud: 'authenticated',
        created_at: new Date().toISOString(),
      } as User;

      setStaff(demoStaff);
      setUser(demoUser);

      // Register session for demo user
      registerSession({
        clinicId: activeClinic.id,
        userId: demoStaff.user_id!,
        userEmail: demoStaff.email,
        userName: demoStaff.name,
        role: demoStaff.role,
        forceTerminateOldest: true,
      });

      refreshSessions();
      markAuthSettled();
    }

    // 2. Supabase Auth session restoration with timeout and automatic error recovery
    async function initSupabaseSession() {
      try {
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise<{ data: { session: null }; error: Error }>((resolve) =>
          setTimeout(() => resolve({ data: { session: null }, error: new Error('Session fetch timed out') }), 1200)
        );

        const result = await Promise.race([sessionPromise, timeoutPromise]);
        const activeSession = result?.data?.session ?? null;

        if (result?.error) {
          console.warn('Supabase getSession notice:', result.error.message);
          // If refresh token is expired or corrupted, automatically clear stale Supabase key so user never has to clear cache manually
          const msg = (result.error.message || '').toLowerCase();
          if (msg.includes('refresh') || msg.includes('token') || msg.includes('jwt') || msg.includes('invalid')) {
            try {
              Object.keys(localStorage).forEach((key) => {
                if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
                  localStorage.removeItem(key);
                }
              });
            } catch {}
          }
        }

        if (activeSession) {
          setSession(activeSession);
          setUser(activeSession.user ?? null);
          if (activeSession.user) {
            try {
              await Promise.race([
                fetchStaff(activeSession.user).then((account) => {
                  // Closing or reloading the tab ends the device session, so start it again
                  if (!account || heartbeatSession()) return;
                  registerSession({
                    clinicId: account.clinic.id,
                    userId: activeSession.user.id,
                    userEmail: account.staff.email,
                    userName: account.staff.name,
                    role: account.staff.role,
                    forceTerminateOldest: true,
                  });
                }),
                new Promise((resolve) => setTimeout(resolve, 1200)),
              ]);
            } catch (staffErr) {
              console.warn('fetchStaff error during session init:', staffErr);
            }
          }
        }
      } catch (err) {
        console.warn('Supabase session restoration notice:', err);
      } finally {
        markAuthSettled();
      }
    }

    initSupabaseSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        try {
          await Promise.race([
            fetchStaff(session.user),
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ]);
        } catch (staffErr) {
          console.warn('fetchStaff error after auth change:', staffErr);
        }
      } else if (!localStorage.getItem('dentivista_demo_role')) {
        setStaff(null);
      }
      markAuthSettled();
    });

    return () => {
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
      supabase.removeChannel(realtimeChannel);
      window.removeEventListener(CLINIC_TENANT_EVENT, handleTenantChange);
      window.removeEventListener(SESSION_UPDATED_EVENT, handleSessionsUpdated);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      cleanupTerminationListener();
    };
  }, []);

  // Heartbeat loop for active sessions (every 15s)
  useEffect(() => {
    if (!user) return;

    refreshSessions();
    const interval = setInterval(async () => {
      const isAlive = heartbeatSession();
      if (!isAlive && !localStorage.getItem('dentivista_demo_role')) {
        // Current session was removed / invalidated externally
        setTerminatedNotice('Your session has ended because another device signed in or session limit was exceeded.');
        signOut();
        return;
      }

      // Check if clinic was deactivated/suspended in database
      const dbClinic = await syncClinicFromDatabase(activeClinic.id);
      if (dbClinic) {
        setActiveClinicState(dbClinic);
      }
      const currentStatus = dbClinic?.status || getActiveClinic().status;
      if (currentStatus === 'suspended') {
        setTerminatedNotice('Your clinic membership access has been suspended/deactivated. Please contact sales on WhatsApp (+44 7446 957161) or at admin@buraqdev.com to reactivate access.');
      }

      refreshSessions();
    }, 15000);

    return () => clearInterval(interval);
  }, [user, activeClinic.id]);

  async function registerClinic(
    data: ClinicSignUpData
  ): Promise<{ error: string | null; needsEmailConfirmation?: boolean }> {
    const result = await registerNewClinic(data);
    if (result.error) return { error: result.error };
    if (!result.user || !result.staff) {
      return { error: null, needsEmailConfirmation: result.needsEmailConfirmation };
    }

    const clinicId = result.staff.clinic_id!;
    const clinic = (await syncClinicFromDatabase(clinicId)) || setActiveClinic(clinicId);

    localStorage.removeItem('dentivista_demo_role');
    cleanLegacyDemoData();
    purgeClinicDemoData(clinic.id);

    registerSession({
      clinicId: clinic.id,
      userId: result.user.id,
      userEmail: result.staff.email,
      userName: result.staff.name,
      role: result.staff.role,
      forceTerminateOldest: true,
    });

    setUser(result.user);
    setStaff(result.staff);
    setActiveClinicState(clinic);
    refreshSessions();
    return { error: null };
  }

  function switchClinicTenant(clinicId: string) {
    const updated = setActiveClinic(clinicId);
    setActiveClinicState(updated);
    if (!localStorage.getItem('dentivista_demo_role')) {
      cleanLegacyDemoData();
      purgeClinicDemoData(updated.id);
    }
    refreshSessions();
  }

  async function signIn(
    email: string,
    password: string,
    forceTerminateOldest: boolean = false
  ): Promise<{
    error: string | null;
    sessionExceeded?: boolean;
    activeCount?: number;
    maxSessions?: number;
  }> {
    const { data: authData, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };

    // Register active session for Supabase user
    if (authData.user) {
      let account: Awaited<ReturnType<typeof fetchStaff>>;
      try {
        account = await fetchStaff(authData.user);
      } catch (staffErr) {
        console.warn('fetchStaff error during sign in:', staffErr);
        await supabase.auth.signOut();
        return { error: 'Could not load your clinic account. Please try again.' };
      }
      if (!account) return { error: UNLINKED_ACCOUNT_MESSAGE };
      const targetClinic = account.clinic;

      if (targetClinic.status === 'suspended') {
        await supabase.auth.signOut();
        return {
          error: 'Your clinic membership access is currently suspended/deactivated. Please contact sales on WhatsApp (+44 7446 957161) or at admin@buraqdev.com to reactivate access.',
        };
      }

      if (targetClinic.status === 'trial' && targetClinic.trial_ends_at && new Date() > new Date(targetClinic.trial_ends_at)) {
        return {
          error: 'Your free trial has expired. Please contact sales on WhatsApp (+44 7446 957161) or at admin@buraqdev.com to activate full membership access.',
        };
      }

      const sessionResult = registerSession({
        clinicId: targetClinic.id,
        userId: authData.user.id,
        userEmail: authData.user.email || email,
        userName: account.staff.name,
        role: account.staff.role,
        forceTerminateOldest,
      });

      if (!sessionResult.success) {
        await supabase.auth.signOut();
        return {
          error: sessionResult.error || 'Concurrent session limit reached.',
          sessionExceeded: true,
          activeCount: sessionResult.activeCount,
          maxSessions: sessionResult.maxSessions,
        };
      }

      localStorage.removeItem('dentivista_demo_role');
      cleanLegacyDemoData();
      purgeClinicDemoData(targetClinic.id);
      setUser(authData.user);
      refreshSessions();
      return { error: null };
    }

    return { error: null };
  }

  function signInAsDemo(role: 'admin' | 'doctor' | 'receptionist' = 'doctor') {
    seedDemoData(true);
    const demoStaff = DEMO_STAFF_MAP[role] || DEMO_STAFF_MAP.doctor;
    localStorage.setItem('dentivista_demo_role', role);
    setStaff(demoStaff);
    const demoUser = {
      id: demoStaff.user_id!,
      email: demoStaff.email,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: new Date().toISOString(),
    } as User;
    setUser(demoUser);

    registerSession({
      clinicId: activeClinic.id,
      userId: demoStaff.user_id!,
      userEmail: demoStaff.email,
      userName: demoStaff.name,
      role: demoStaff.role,
      forceTerminateOldest: true,
    });

    refreshSessions();
    setLoading(false);
  }

  async function signOut() {
    endCurrentSession();
    localStorage.removeItem('dentivista_demo_role');
    localStorage.removeItem('clinsyst_active_clinic_id');
    localStorage.removeItem('clinsyst_clinic_settings');
    setUser(null);
    setStaff(null);
    setSession(null);
    refreshSessions();
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
  }

  function terminateSessionById(sessionId: string) {
    terminateSession(sessionId, 'Terminated by clinic administrator.');
    refreshSessions();
  }

  function terminateAllOtherSessions() {
    terminateOtherSessions(activeClinic.id);
    refreshSessions();
  }

  function clearTerminatedNotice() {
    setTerminatedNotice(null);
  }

  async function refreshClinicStatus(): Promise<ClinicTenant | null> {
    const synced = await syncClinicFromDatabase(activeClinic.id);
    if (synced) {
      setActiveClinicState(synced);
    }
    return synced;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        staff,
        activeClinic,
        activeSessions,
        terminatedNotice,
        loading,
        clearTerminatedNotice,
        terminateSessionById,
        terminateAllOtherSessions,
        signIn,
        registerClinic,
        switchClinicTenant,
        signInAsDemo,
        signOut,
        refreshClinicStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
