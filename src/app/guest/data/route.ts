import { buildGuestData } from "@/lib/guest/build";

// The guest data: the sample clubs with everything the guest may not see
// already removed. Nothing here touches the database, and it's the same
// for every visitor.
export function GET() {
  return Response.json(buildGuestData(), {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=86400" },
  });
}
