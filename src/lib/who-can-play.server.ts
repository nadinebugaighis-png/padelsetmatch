import { firstCallDay, firstCallQuiet, firstCallRecipients, trustedToday, type PlaySlot } from "./who-can-play";

type Call = { profileId: string; date: string; slot: PlaySlot; areaKey: string; today?: string | undefined; hour?: number | undefined };

/**
 * Tells the community that a player is free today or tomorrow. Membership uses
 * the same area rules as the feed; the database applies the caps, blocks and
 * alert preferences. Returns how many players were told.
 */
export async function announceFirstCall(call: Call): Promise<number> {
  const day = firstCallDay(call.date, trustedToday(call.today, new Date()));
  if (!day) return 0;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const players: Array<{ id: string; locations: unknown }> = [];
  let after: string | null = null;
  for (;;) {
    let q = supabaseAdmin
      .from("profiles")
      .select("id, locations")
      .eq("is_seed", false)
      .is("suspended_at", null)
      .not("user_id", "is", null)
      .order("id", { ascending: true })
      .limit(1000);
    if (after) q = q.gt("id", after);
    const { data, error } = await q;
    if (error) throw error;
    const rows = (data ?? []) as Array<{ id: string; locations: unknown }>;
    players.push(...rows);
    if (rows.length === 0) break;
    after = rows[rows.length - 1]!.id;
  }

  const recipients = firstCallRecipients(players, call.areaKey, call.profileId);
  if (recipients.length === 0) return 0;
  const { data, error } = await supabaseAdmin.rpc("announce_play_checkin", {
    _profile_id: call.profileId,
    _play_date: call.date,
    _slot: call.slot,
    _area_key: call.areaKey,
    _day_word: day,
    _quiet: firstCallQuiet(call.hour),
    _recipients: recipients,
  });
  if (error) throw error;
  return typeof data === "number" ? data : 0;
}
