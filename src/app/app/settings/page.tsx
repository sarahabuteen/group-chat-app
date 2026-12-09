import { ProfileSettings } from "@/components/chat/profile-settings";

// The chat loads its data in the browser, so there's nothing for Next.js to
// validate for instant navigation until that data is there.
export const instant = false;

export default function SettingsPage() {
  return <ProfileSettings />;
}
