import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { decodeLocation } from "./types";

type ConnectAuthor = { first_name: string | null; photo_url: string | null; city: string | null };
type AuthorRow = { id: string; first_name: string | null; photo_url: string | null; zone: string | null; locations: string[] | null };

function commentAuthor(row: AuthorRow): ConnectAuthor {
  const city = (row.locations ?? []).map((location) => decodeLocation(location).city).find(Boolean) || row.zone?.trim() || null;
  return { first_name: row.first_name, photo_url: row.photo_url, city };
}

const CATEGORIES = ["traveling", "selling", "looking_to_play", "looking_for_coach", "question", "news", "other"] as const;

export type ConnectCategory = (typeof CATEGORIES)[number];

export type ConnectPost = {
  id: string;
  author_profile_id: string | null;
  category: ConnectCategory;
  city: string | null;
  title: string;
  body: string;
  created_at: string;
  expires_at: string | null;
  author: ConnectAuthor | null;
  comment_count: number;
  latest_comments: ConnectComment[];
};

export type ConnectComment = {
  id: string;
  post_id: string;
  author_profile_id: string | null;
  body: string;
  created_at: string;
  author: ConnectAuthor | null;
};

async function myProfileId(supabase: any, userId: string): Promise<string> {
  const { data } = await supabase.from("profiles").select("id").eq("user_id", userId).maybeSingle();
  const id = (data as { id: string } | null)?.id;
  if (!id) throw new Error("No profile");
  return id;
}

export const listConnectPosts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ city: z.string().optional().nullable(), category: z.enum(CATEGORIES).optional().nullable() }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("connect_posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (data.city && data.city.trim()) q = q.ilike("city", `%${data.city.trim()}%`);
    if (data.category) q = q.eq("category", data.category);
    const { data: rows, error } = await q;
    if (error) throw error;
    const posts = (rows ?? []) as unknown as Array<Omit<ConnectPost, "author" | "comment_count" | "latest_comments">>;
    const postIds = posts.map((p) => p.id);
    const { data: comments, error: commentsError } = postIds.length
        ? await context.supabase
            .from("connect_comments")
            .select("*")
            .in("post_id", postIds)
            .order("created_at", { ascending: false })
            .limit(300)
        : { data: [], error: null };
    if (commentsError) throw commentsError;
    const authorIds = Array.from(new Set([
      ...posts.map((p) => p.author_profile_id),
      ...(comments ?? []).map((c) => c.author_profile_id),
    ].filter(Boolean))) as string[];
    const { data: authors, error: authorsError } = authorIds.length
      ? await context.supabase.from("profiles").select("id, first_name, photo_url, zone, locations").in("id", authorIds)
      : { data: [], error: null };
    if (authorsError) throw authorsError;
    const authorMap = new Map(
      ((authors ?? []) as AuthorRow[]).map((a) => [a.id, commentAuthor(a)]),
    );
    const countMap = new Map<string, number>();
    const latestMap = new Map<string, ConnectComment[]>();
    ((comments ?? []) as Array<Omit<ConnectComment, "author">>).forEach((c) => {
      countMap.set(c.post_id, (countMap.get(c.post_id) ?? 0) + 1);
      const commentAuthor = c.author_profile_id ? authorMap.get(c.author_profile_id) ?? null : null;
      const list = latestMap.get(c.post_id) ?? [];
      if (list.length < 2) {
        latestMap.set(c.post_id, [
          ...list,
          { ...c, author: commentAuthor } as ConnectComment,
        ]);
      }
    });
    return posts.map<ConnectPost>((p) => {
      const author = p.author_profile_id ? authorMap.get(p.author_profile_id) ?? null : null;
      return {
        ...p,
        author,
        comment_count: countMap.get(p.id) ?? 0,
        latest_comments: (latestMap.get(p.id) ?? []).reverse(),
      };
    });
  });

export const createConnectPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      category: z.enum(CATEGORIES),
      city: z.string().max(80).optional().nullable(),
      title: z.string().min(3).max(120),
      body: z.string().min(3).max(2000),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const myId = await myProfileId(context.supabase, context.userId);
    const { data: row, error } = await context.supabase
      .from("connect_posts")
      .insert({
        author_profile_id: myId,
        category: data.category,
        city: data.city?.trim() || null,
        title: data.title.trim(),
        body: data.body.trim(),
      })
      .select("id")
      .single();
    if (error) throw error;
    return { id: (row as { id: string }).id };
  });

export const deleteConnectPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("connect_posts").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const updateConnectPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      category: z.enum(CATEGORIES),
      city: z.string().max(80).optional().nullable(),
      title: z.string().min(3).max(120),
      body: z.string().min(3).max(2000),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("connect_posts")
      .update({
        category: data.category,
        city: data.city?.trim() || null,
        title: data.title.trim(),
        body: data.body.trim(),
      })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const listConnectComments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ postId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("connect_comments")
      .select("*")
      .eq("post_id", data.postId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    const comments = (rows ?? []) as unknown as Array<Omit<ConnectComment, "author">>;
    const ids = Array.from(new Set(comments.map((c) => c.author_profile_id).filter(Boolean))) as string[];
    const { data: authors, error: authorsError } = ids.length
      ? await context.supabase.from("profiles").select("id, first_name, photo_url, zone, locations").in("id", ids)
      : { data: [], error: null };
    if (authorsError) throw authorsError;
    const map = new Map(
      ((authors ?? []) as AuthorRow[]).map((a) => [a.id, commentAuthor(a)]),
    );
    return comments.map<ConnectComment>((c) => ({
      ...c,
      author: c.author_profile_id ? map.get(c.author_profile_id) ?? null : null,
    }));
  });

export const addConnectComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ postId: z.string().uuid(), body: z.string().min(1).max(1000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const myId = await myProfileId(context.supabase, context.userId);
    const { error } = await context.supabase.from("connect_comments").insert({
      post_id: data.postId,
      author_profile_id: myId,
      body: data.body.trim(),
    });
    if (error) throw error;
    return { ok: true };
  });

export const updateConnectComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), body: z.string().min(1).max(1000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("connect_comments").update({ body: data.body.trim() }).eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const deleteConnectComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("connect_comments").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const getConnectLatest = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    let myPid: string | null = null;
    try { myPid = await myProfileId(context.supabase, context.userId); } catch { myPid = null; }
    const [{ data: posts }, { data: comments }, { data: me }] = await Promise.all([
      context.supabase
        .from("connect_posts")
        .select("created_at,author_profile_id")
        .order("created_at", { ascending: false })
        .limit(5),
      context.supabase
        .from("connect_comments")
        .select("created_at,author_profile_id")
        .order("created_at", { ascending: false })
        .limit(5),
      context.supabase.from("profiles").select("connect_seen_at").eq("user_id", context.userId).maybeSingle(),
    ]);
    const notMine = <T extends { author_profile_id: string | null }>(rows: T[]) =>
      rows.filter((r) => !myPid || r.author_profile_id !== myPid);
    const latestPost = notMine(((posts ?? []) as Array<{ created_at: string; author_profile_id: string }>))[0]?.created_at ?? null;
    const latestComment = notMine(((comments ?? []) as Array<{ created_at: string; author_profile_id: string }>))[0]?.created_at ?? null;
    const latest = [latestPost, latestComment].filter(Boolean).sort().slice(-1)[0] ?? null;
    const seenAt = ((me as { connect_seen_at: string | null } | null)?.connect_seen_at) ?? null;
    return { latest: latest as string | null, seenAt };
  });

export const markConnectSeen = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const seenAt = new Date().toISOString();
    await context.supabase.from("profiles").update({ connect_seen_at: seenAt }).eq("user_id", context.userId);
    return { seenAt };
  });

