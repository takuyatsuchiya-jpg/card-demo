import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    'Supabase の環境変数が未設定です。.env に VITE_SUPABASE_URL と VITE_SUPABASE_PUBLISHABLE_KEY を記載してください。'
  );
}

export const supabase = createClient(url, key);
export const TABLE = 'cards';
