import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase =
  url && anon ? createClient(url, anon, { auth: { persistSession: false } }) : null;

export type PromptRow = {
  id: string;
  name: string;
  body: string;
  updated_at: string;
};

export const PROMPT_SLOT = "default";
