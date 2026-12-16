import { supabase } from "@/integrations/supabase/client";

export const COMMUNITY_LOGO_BUCKET = "community-logos";
export const COMMUNITY_LOGO_MAX_BYTES = 5 * 1024 * 1024;
const LOGO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export type CommunityLogoFileError = "type" | "size";

export function communityLogoFileError(file: Pick<File, "type" | "size">): CommunityLogoFileError | null {
  if (!LOGO_TYPES.has(file.type)) return "type";
  if (file.size > COMMUNITY_LOGO_MAX_BYTES) return "size";
  return null;
}

/** Uploaded logo paths stay inside the signed-in player's own private folder. */
export function isCommunityLogoPathForUser(path: string, userId: string): boolean {
  return new RegExp(`^${userId}/[a-f0-9-]+\\.(?:jpe?g|png|webp)$`).test(path);
}

/** Resize without cropping and keep transparency in PNG and WebP artwork. */
export async function prepareCommunityLogo(file: File): Promise<File> {
  const problem = communityLogoFileError(file);
  if (problem === "type") throw new Error("Choose a JPG, PNG or WebP logo.");
  if (problem === "size") throw new Error("Choose a logo smaller than 5 MB.");

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("This image could not be opened. Try another logo file."));
      img.src = objectUrl;
    });
    const scale = Math.min(1, 512 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare the logo. Try another image.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, file.type, file.type === "image/png" ? undefined : 0.9));
    if (!blob || blob.size > COMMUNITY_LOGO_MAX_BYTES) throw new Error("Could not prepare the logo. Try a smaller image.");
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    return new File([blob], `community-logo.${extension}`, { type: file.type });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Upload immutable artwork; the community row is registered separately. */
export async function uploadCommunityLogo(file: File): Promise<string> {
  const { data, error: authError } = await supabase.auth.getUser();
  if (authError || !data.user) throw new Error("Please sign in again before adding a logo.");
  const logo = await prepareCommunityLogo(file);
  const extension = logo.type === "image/png" ? "png" : logo.type === "image/webp" ? "webp" : "jpg";
  const path = `${data.user.id}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(COMMUNITY_LOGO_BUCKET).upload(path, logo, {
    contentType: logo.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function removeCommunityLogoFile(path: string): Promise<void> {
  await supabase.storage.from(COMMUNITY_LOGO_BUCKET).remove([path]).catch(() => undefined);
}
