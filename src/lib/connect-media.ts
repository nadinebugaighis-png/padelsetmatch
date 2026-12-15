import { z } from "zod";

export const CONNECT_PHOTO_BUCKET = "connect-photos";
export const connectPhotoPath = z.string().regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp)$/).nullable().optional();

export function ownedConnectPhoto(path: string, userId: string) {
  return connectPhotoPath.safeParse(path).success && path.startsWith(`${userId}/`);
}
