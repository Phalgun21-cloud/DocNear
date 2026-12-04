import { Link, useParams } from 'react-router-dom';
import { ChevronRight, UserX } from 'lucide-react';
import { useDoctorProfile } from '../hooks/useDoctorProfile';
import { usePageTitle } from '../hooks/usePageTitle';
import { ButtonLink, Card, CardHeader, EmptyState, PageLoader } from '../components/ui';
import { BookingPanel } from '../components/doctor/BookingPanel';
import { DoctorDetailsSections, DoctorFacts, DoctorHeader } from '../components/doctor/DoctorProfileView';

export default function DoctorDetails() {
  const { doctorId = '' } = useParams();
  const { doctor, schedules, reviews, loading, notFound } = useDoctorProfile(doctorId);
  usePageTitle(doctor ? `Dr. ${doctor.full_name}` : 'Doctor profile');

  if (loading) return <PageLoader />;
  if (notFound || !doctor) {
    return (
      <Card>
        <EmptyState
          icon={<UserX className="h-5 w-5" />}
          title="Doctor not found"
          description="This profile doesn't exist or has been removed."
          action={
            <ButtonLink to="/doctors" variant="secondary">
              Browse doctors
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  return (
    <div>
      <nav className="mb-4 flex items-center gap-1 text-[13px] text-muted" aria-label="Breadcrumb">
        <Link to="/doctors" className="hover:text-fg">
          Doctors
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate text-fg">Dr. {doctor.full_name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <DoctorHeader doctor={doctor} />
            <div className="mt-5">
              <DoctorFacts doctor={doctor} />
            </div>
          </Card>
          <Card className="p-5">
            <DoctorDetailsSections doctor={doctor} schedules={schedules} reviews={reviews} />
          </Card>
        </div>

        <div className="min-w-0">
          <Card className="lg:sticky lg:top-20">
            <CardHeader title="Book an appointment" description="Choose a date and an open time slot." />
            <div className="p-5">
              <BookingPanel doctor={doctor} schedules={schedules} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
