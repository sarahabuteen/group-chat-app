// The limits the database enforces (supabase/migrations), for the forms.
export const CHANNEL_NAME_MAX = 40;
export const TOPIC_MAX = 250;

// A channel's name as it's stored: lowercase letters, digits and hyphens,
// starting with a letter or digit. Spaces become hyphens as you type.
export const toChannelName = (input: string) =>
  input
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/^-+/, "")
    .replace(/-{2,}/g, "-")
    .slice(0, CHANNEL_NAME_MAX);

// What the database says when a club already has a channel of that name.
export const isNameTaken = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "23505";
