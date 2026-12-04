export type UserType = 'patient' | 'doctor';

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rejected';

export type Gender = 'male' | 'female' | 'other';

export interface Specialization {
  id: string;
  name: string;
  description: string | null;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  user_type: UserType;
  created_at: string;
  updated_at: string;
}

export interface Doctor {
  id: string;
  specialization_id: string | null;
  qualification: string | null;
  bio: string | null;
  experience_years: number;
  consultation_fee: number;
  is_available: boolean;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
  slot_duration_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface Patient {
  id: string;
  date_of_birth: string | null;
  gender: Gender | null;
  blood_group: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

/** Row of the public `doctor_directory` view. */
export interface DirectoryDoctor {
  id: string;
  full_name: string;
  specialization_id: string | null;
  specialization: string | null;
  qualification: string | null;
  bio: string | null;
  experience_years: number;
  consultation_fee: number;
  is_available: boolean;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
  slot_duration_minutes: number;
  avg_rating: number;
  review_count: number;
  created_at: string;
}

export interface DoctorReview {
  id: string;
  doctor_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer_name: string;
}

export interface Schedule {
  id: string;
  doctor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface Slot {
  slot_time: string;
  is_available: boolean;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  status: AppointmentStatus;
  symptoms: string | null;
  doctor_notes: string | null;
  cancel_reason: string | null;
  cancelled_by: UserType | null;
  otp_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface PatientAppointment extends Appointment {
  doctors: (Pick<Doctor, 'id' | 'address' | 'city' | 'timezone' | 'consultation_fee'> & Partial<Pick<Doctor, 'latitude' | 'longitude'>> & {
    profiles: Pick<Profile, 'full_name' | 'phone'> | null;
    specializations: Pick<Specialization, 'name'> | null;
  }) | null;
  appointment_otps: { otp: string } | null;
  reviews: { id: string; rating: number } | null;
}

export interface DoctorAppointment extends Appointment {
  patients: (Pick<Patient, 'date_of_birth' | 'gender' | 'blood_group'> & {
    profiles: Pick<Profile, 'full_name' | 'phone' | 'email'> | null;
  }) | null;
}

export interface AppUser {
  id: string;
  email: string;
  userType: UserType;
  profile: Profile;
  doctor: Doctor | null;
  patient: Patient | null;
}
