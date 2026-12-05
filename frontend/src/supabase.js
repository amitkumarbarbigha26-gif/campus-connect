import { createClient } from '@supabase/supabase-js';

const projectUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
const client = projectUrl && publishableKey ? createClient(projectUrl, publishableKey) : null;

export async function listUserIds() {
  if (!client) {
    throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env to load profile IDs.');
  }

  const { data, error } = await client.from('users').select('id').order('id');
  if (error) throw new Error(error.message);
  return (data || []).map((user) => String(user.id || '')).filter(Boolean);
}
