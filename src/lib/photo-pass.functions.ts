import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { issuePhotoPass } from "./photo-pass.server";

// Only a signed-in player can obtain the pass that unlocks player photos.
export const getPhotoPass = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => issuePhotoPass(context.userId));
