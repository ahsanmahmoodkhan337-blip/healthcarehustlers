import { db } from './supabase';
import type { Profile } from './auth';

export type Batch = {
  id: number;
  course_id: number;
  name: string;
  schedule: string;
  drive_folder_id: string | null;
  meeting_link: string | null;
  meeting_time: string | null;
  meeting_title: string | null;
  meeting_posted_at: string | null;
  tutor_id: string | null;
  courses: { name: string };
};

export async function tutorBatches(me: Profile): Promise<Batch[]> {
  let q = db().from('batches').select('id, course_id, name, schedule, drive_folder_id, meeting_link, meeting_time, meeting_title, meeting_posted_at, tutor_id, courses(name)').eq('active', true).order('id');
  if (me.role !== 'admin') q = q.eq('tutor_id', me.id);
  const { data } = await q;
  return (data as any) || [];
}

/** Can this tutor see a question? Admins see all; tutors see their batches and their courses' recorded questions. */
export async function canSeeQuestion(me: Profile, q: { course_id: number; batch_id: number | null }) {
  if (me.role === 'admin') return true;
  const batches = await tutorBatches(me);
  if (q.batch_id) return batches.some((b) => b.id === q.batch_id);
  return batches.some((b) => b.course_id === q.course_id);
}
