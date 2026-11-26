import { db } from './supabase';

export type Enrolment = {
  id: number;
  course_id: number;
  batch_id: number | null;
  kind: 'recorded' | 'live';
  status: string;
  courses: { id: number; slug: string; name: string; recorded_folder_id: string | null; last_synced_at: string | null };
  batches: { id: number; name: string; schedule: string; drive_folder_id: string | null; last_synced_at: string | null; meeting_link: string | null; meeting_time: string | null; meeting_title: string | null; meeting_posted_at: string | null; tutor_id: string | null } | null;
};

export async function myEnrolments(userId: string): Promise<Enrolment[]> {
  const { data } = await db()
    .from('enrollments')
    .select('id, course_id, batch_id, kind, status, courses(id, slug, name, recorded_folder_id, last_synced_at), batches(id, name, schedule, drive_folder_id, last_synced_at, meeting_link, meeting_time, meeting_title, meeting_posted_at, tutor_id)')
    .eq('user_id', userId)
    .eq('status', 'active');
  return (data as any) || [];
}
