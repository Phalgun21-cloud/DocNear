import { lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { UIProvider } from './contexts/UIContext';
import { isConfigured } from './lib/env';
import { AdaptiveLayout, AppLayout, ConfigMissing, ErrorBoundary, GuestOnly, HomeGate, NotFound, RequireRole, RequireAuth } from './components/layout/Layout';
import { PublicLayout } from './components/layout/PublicLayout';
import { AuthLayout } from './pages/auth/AuthShell';

const Landing = lazy(() => import('./pages/Landing'));
const Help = lazy(() => import('./pages/Help'));
const Privacy = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Terms })));
const FindDoctors = lazy(() => import('./pages/FindDoctors'));
const DoctorDetails = lazy(() => import('./pages/DoctorDetails'));
const Login = lazy(() => import('./pages/auth/Login'));
const SignupChooser = lazy(() => import('./pages/auth/Signup').then((m) => ({ default: m.SignupChooser })));
const PatientSignup = lazy(() => import('./pages/auth/Signup').then((m) => ({ default: m.PatientSignup })));
const DoctorSignup = lazy(() => import('./pages/auth/Signup').then((m) => ({ default: m.DoctorSignup })));
const ForgotPassword = lazy(() => import('./pages/auth/PasswordReset').then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('./pages/auth/PasswordReset').then((m) => ({ default: m.ResetPassword })));
const PatientDashboard = lazy(() => import('./pages/patient/PatientDashboard'));
const PatientAppointments = lazy(() => import('./pages/patient/PatientAppointments'));
const PatientProfile = lazy(() => import('./pages/patient/PatientProfile'));
const DoctorDashboard = lazy(() => import('./pages/doctor/DoctorDashboard'));
const DoctorAppointments = lazy(() => import('./pages/doctor/DoctorAppointments'));
const DoctorSchedule = lazy(() => import('./pages/doctor/DoctorSchedule'));
const DoctorProfile = lazy(() => import('./pages/doctor/DoctorProfile'));

export default function App() {
  if (!isConfigured) return <ConfigMissing />;

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <UIProvider>
          <ToastProvider>
            <AuthProvider>
              <Routes>
                {/* Focused, chrome-free screens */}
                <Route element={<AuthLayout />}>
                  <Route path="reset-password" element={<ResetPassword />} />
                  <Route element={<GuestOnly />}>
                    <Route path="login" element={<Login />} />
                    <Route path="signup" element={<SignupChooser />} />
                    <Route path="signup/patient" element={<PatientSignup />} />
                    <Route path="signup/doctor" element={<DoctorSignup />} />
                    <Route path="forgot-password" element={<ForgotPassword />} />
                  </Route>
                </Route>

                {/* Public marketing site */}
                <Route element={<PublicLayout contained={false} />}>
                  <Route
                    index
                    element={
                      <HomeGate>
                        <Landing />
                      </HomeGate>
                    }
                  />
                </Route>
                <Route element={<PublicLayout />}>
                  <Route path="help" element={<Help />} />
                  <Route path="privacy" element={<Privacy />} />
                  <Route path="terms" element={<Terms />} />
                </Route>

                {/* Public for guests, inside the app shell when signed in */}
                <Route element={<AdaptiveLayout />}>
                  <Route path="*" element={<NotFound />} />
                </Route>

                {/* Application shell */}
                <Route element={<AppLayout />}>
                  {/* The directory is for members: explain, sign up, then search */}
                  <Route element={<RequireAuth />}>
                    <Route path="doctors" element={<FindDoctors />} />
                    <Route path="doctors/:doctorId" element={<DoctorDetails />} />
                  </Route>

                  <Route path="patient" element={<RequireRole role="patient" />}>
                    <Route index element={<PatientDashboard />} />
                    <Route path="appointments" element={<PatientAppointments />} />
                    <Route path="profile" element={<PatientProfile />} />
                  </Route>

                  <Route path="doctor" element={<RequireRole role="doctor" />}>
                    <Route index element={<DoctorDashboard />} />
                    <Route path="appointments" element={<DoctorAppointments />} />
                    <Route path="schedule" element={<DoctorSchedule />} />
                    <Route path="profile" element={<DoctorProfile />} />
                  </Route>

                  {/* Legacy URLs from the first version of the app */}
                  <Route path="patient/login" element={<Navigate to="/login" replace />} />
                  <Route path="doctor/login" element={<Navigate to="/login" replace />} />
                  <Route path="patient/signup" element={<Navigate to="/signup/patient" replace />} />
                  <Route path="doctor/signup" element={<Navigate to="/signup/doctor" replace />} />
                  <Route path="patient/dashboard" element={<Navigate to="/patient" replace />} />
                  <Route path="doctor/dashboard" element={<Navigate to="/doctor" replace />} />
                </Route>
              </Routes>
            </AuthProvider>
          </ToastProvider>
        </UIProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
