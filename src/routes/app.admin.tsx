import { createFileRoute, redirect } from "@tanstack/react-router";
import { askConfirm } from "@/lib/confirm";
import { SmallFirstPhoto } from "@/components/SmallFirstPhoto";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAdminStats, getAdminTopSharers, adminResolveReport, adminClearProfilePhoto, adminSetSuspended, getAdminHealth, adminAckAlert, adminGetReportedContent, adminDeleteContent, adminModerationFeed } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState } from "react";
import { LeaguePollResults } from "@/components/LeaguePoll";

export const Route = createFileRoute("/app/admin")({
  head: () => ({ meta: [{ title: "Community administration \u00b7 PadelSetMatch" }, { name: "description", content: "Manage PadelSetMatch members, reports and community safety." }, { property: "og:title", content: "Community administration \u00b7 PadelSetMatch" }, { property: "og:description", content: "Manage PadelSetMatch members, reports and community safety." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  beforeLoad: async () => {
    // The /app parent already checked the sign-in; a network blip here must not
    // send the admin to the sign-in page.
    const { data, error } = await supabase.rpc("is_current_user_admin");

    if (error || data !== true) throw redirect({ to: "/app" });
  },
  component: AdminPage,
});

type Tab = "overview" | "reports" | "moderate" | "members" | "feedback" | "health";

function AdminPage() {
  const qc = useQueryClient();
  const fetchStats = useServerFn(getAdminStats);
  const resolveReport = useServerFn(adminResolveReport);
  const clearPhoto = useServerFn(adminClearProfilePhoto);
  const setSuspended = useServerFn(adminSetSuspended);
  const q = useQuery({ queryKey: ["admin-stats"], queryFn: () => fetchStats() });
  const [tab, setTab] = useState<Tab>("overview");
  const [memberSearch, setMemberSearch] = useState("");

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin-stats"] });
  const resolveM = useMutation({
    mutationFn: (vars: { reportId: string; status: "resolved" | "dismissed" }) =>
      resolveReport({ data: vars }),
    onSuccess: () => { toast.success("Report updated"); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const clearPhotoM = useMutation({
    mutationFn: (profileId: string) => clearPhoto({ data: { profileId } }),
    onSuccess: () => { toast.success("Photo removed"); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const suspendM = useMutation({
    mutationFn: (vars: { profileId: string; suspend: boolean } | { userId: string; suspend: boolean }) => setSuspended({ data: vars }),
    onSuccess: (_, v) => { toast.success(v.suspend ? "User suspended" : "User reinstated"); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  if (q.isLoading) return <div className="p-6 text-[var(--ink)]/80">Loading…</div>;
  if (q.error || !q.data) return <div className="p-6 text-[var(--ink)]/80">Could not load admin data.</div>;

  const { counts, allSignups, recentFeedback, recentReports } = q.data;
  const needle = memberSearch.trim().toLowerCase();
  const matchesSearch = (u: { first_name: string | null; email: string | null; zone: string | null }) =>
    !needle ||
    (u.first_name ?? "").toLowerCase().includes(needle) ||
    (u.email ?? "").toLowerCase().includes(needle) ||
    (u.zone ?? "").toLowerCase().includes(needle);
  const incomplete = allSignups.filter((u) => !u.profile_completed && matchesSearch(u));
  const completed = allSignups.filter((u) => u.profile_completed && matchesSearch(u));
  const pendingReports = recentReports.filter((r) => r.status === "pending");
  const handledReports = recentReports.filter((r) => r.status !== "pending");

  return (
    <div className="max-w-3xl mx-auto p-5 space-y-6">
      {/* Header */}
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-[var(--grass)] font-semibold">Creator dashboard</div>
          <h1 className="text-display text-3xl tracking-tight mt-0.5">Admin</h1>
        </div>
        {pendingReports.length > 0 && (
          <button
            onClick={() => setTab("reports")}
            className="text-xs px-2.5 py-1 rounded-full bg-red-500/20 text-red-200 border border-red-400/30"
          >
            {pendingReports.length} pending
          </button>
        )}
      </header>

      {/* Key stats, hero row */}
      <section className="grid grid-cols-3 gap-2">
        <BigStat label="Members" value={counts.users} accent />
        <BigStat label="Matches" value={counts.matches} />
        <BigStat label="Reports" value={counts.reports} danger={counts.reports > 0} />
      </section>
      <section className="grid grid-cols-2 gap-2">
        <MiniStat label="Total signups" value={counts.signups} />
        <MiniStat label="Incomplete profiles" value={counts.incomplete} warn={counts.incomplete > 0} />
      </section>

      {/* Tab switcher */}
      <nav className="flex gap-1 p-1 rounded-full bg-[var(--ink)]/8 border border-[var(--ink)]/16">
        {([
          ["overview", "Overview"],
          ["reports", `Reports${pendingReports.length ? ` · ${pendingReports.length}` : ""}`],
          ["moderate", "Moderate"],
          ["members", "Members"],
          ["feedback", "Feedback"],
          ["health", "Health"],
        ] as [Tab, string][]).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 text-[11px] font-semibold py-1.5 rounded-full transition ${
              tab === id ? "bg-[var(--grass)] text-[var(--ink)]" : "text-[var(--ink)]/80 hover:text-[var(--ink)]"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="space-y-4">
          <Card title="At a glance">
            <ul className="text-sm text-[var(--ink)]/90 space-y-1.5">
              <li>· <b>{completed.length}</b> completed profiles visible in the Home grid</li>
              <li>· <b>{incomplete.length}</b> users signed up but haven't finished onboarding</li>
              <li>· <b>{counts.matches}</b> matches created to date</li>
              <li>· <b>{pendingReports.length}</b> reports waiting on you</li>
              <li>· <b>{recentFeedback.length}</b> recent feedback messages</li>
            </ul>
          </Card>
          <TopSharersCard />
          <LeaguePollResults />
          {pendingReports.length > 0 && (
            <Card title="Needs attention" tone="danger">
              <p className="text-sm text-[var(--ink)]/88 mb-2">You have {pendingReports.length} pending report{pendingReports.length === 1 ? "" : "s"} to review.</p>
              <button onClick={() => setTab("reports")} className="text-xs px-3 py-1.5 rounded-full bg-[var(--grass)] text-[var(--ink)] font-semibold">
                Review reports →
              </button>
            </Card>
          )}
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-4">
          <Card title={`Pending (${pendingReports.length})`} tone={pendingReports.length ? "danger" : "default"}>
            <div className="space-y-3">
              {pendingReports.length === 0 && <p className="text-sm text-[var(--ink)]/82">All clear. 🎉</p>}
              {pendingReports.map((r) => (
                <div key={r.id} className="rounded-xl bg-[var(--ink)]/5 border border-[var(--ink)]/16 p-3 space-y-2">
                  <div className="flex items-start gap-3">
                    {r.reported_photo_url ? (
                      <SmallFirstPhoto url={r.reported_photo_url} w={240} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-[var(--ink)]/10 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm leading-snug">
                        <span className="font-semibold">{r.reporter_name ?? "someone"}</span>
                        <span className="text-[var(--ink)]/82"> reported </span>
                        <span className="font-semibold">{r.reported_name ?? "user"}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {r.category === "photo" && (
                          <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-300">photo</span>
                        )}
                        {r.reported_suspended && (
                          <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300">suspended</span>
                        )}
                        <span className="text-[10px] text-[var(--ink)]/76">{new Date(r.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-sm text-[var(--ink)]/90 mt-2 whitespace-pre-wrap bg-[var(--ink)]/40 rounded-md px-2 py-1.5 border border-[var(--ink)]/5">{r.reason}</p>
                      <ReportedContent reason={r.reason} />

                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {r.reported_photo_url && (
                      <button
                        disabled={clearPhotoM.isPending}
                        onClick={async () => { if (await askConfirm(`Remove ${r.reported_name ?? "user"}'s photo?`)) clearPhotoM.mutate(r.reported_profile_id); }}
                        className="text-xs px-2.5 py-1 rounded-full bg-red-500/20 text-red-200 hover:bg-red-500/30"
                      >Remove photo</button>
                    )}
                    {!r.reported_suspended ? (
                      <button
                        disabled={suspendM.isPending}
                        onClick={async () => { if (await askConfirm(`Suspend ${r.reported_name ?? "user"}?`)) suspendM.mutate({ profileId: r.reported_profile_id, suspend: true }); }}
                        className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                      >Suspend</button>
                    ) : (
                      <button
                        disabled={suspendM.isPending}
                        onClick={() => suspendM.mutate({ profileId: r.reported_profile_id, suspend: false })}
                        className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                      >Reinstate</button>
                    )}
                    <button
                      disabled={resolveM.isPending}
                      onClick={() => resolveM.mutate({ reportId: r.id, status: "resolved" })}
                      className="text-xs px-2.5 py-1 rounded-full bg-[var(--grass)] text-[var(--ink)] font-semibold hover:brightness-95"
                    >Resolve</button>
                    <button
                      disabled={resolveM.isPending}
                      onClick={() => resolveM.mutate({ reportId: r.id, status: "dismissed" })}
                      className="text-xs px-2.5 py-1 rounded-full bg-[var(--ink)]/10 text-[var(--ink)]/80 hover:bg-[var(--ink)]/20"
                    >Dismiss</button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {handledReports.length > 0 && (
            <Card title={`Handled (${handledReports.length})`}>
              <div className="space-y-1.5">
                {handledReports.map((r) => (
                  <div key={r.id} className="text-xs text-[var(--ink)]/76 rounded-md px-2 py-1.5 bg-[var(--ink)]/5">
                    <span className={`inline-block text-[9px] uppercase tracking-widest mr-1.5 px-1.5 py-0.5 rounded-full ${r.status === "resolved" ? "bg-emerald-500/20 text-emerald-300" : "bg-[var(--ink)]/10 text-[var(--ink)]/82"}`}>{r.status}</span>
                    {r.reporter_name} → {r.reported_name}: {r.reason}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {tab === "members" && (
        <div className="space-y-4">
          <input
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            placeholder="Search name, email or zone…"
            className="w-full text-sm rounded-full px-4 py-2 bg-[var(--ink)]/5 border border-[var(--ink)]/22 outline-none focus:border-[var(--grass)]"
          />

          {incomplete.length > 0 && (
            <Card title={`Incomplete (${incomplete.length})`} tone="warn">
              <p className="text-xs text-[var(--ink)]/82 mb-2">Signed up but never finished onboarding, not visible in the Home grid.</p>
              <div className="space-y-1.5">
                {incomplete.map((u) => {
                  const stalled = u.onboarding_stage === "lite";
                  const daysAgo = Math.floor((Date.now() - new Date(u.signed_up_at).getTime()) / 86400000);
                  return (
                  <div key={u.user_id} className="rounded-lg bg-amber-500/5 border border-amber-500/25 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm">
                          {u.first_name ? <span className="font-semibold">{u.first_name}</span> : <span className="text-[var(--ink)]/76 italic">no name</span>}
                          <span className="text-[var(--ink)]/70"> · </span>
                          <span className="text-[var(--ink)]/80 truncate">{u.email ?? "(no email)"}</span>
                        </div>
                        <div className="text-xs text-[var(--ink)]/78">
                          {daysAgo === 0 ? "today" : `${daysAgo}d ago`}
                          {!u.email_confirmed && <span className="ml-2 text-amber-400">email unconfirmed</span>}
                        </div>
                      </div>
                      <span className="text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 shrink-0">
                        {stalled ? "stalled" : "no profile"}
                      </span>
                    </div>
                  </div>
                  );
                })}
              </div>
            </Card>
          )}

          <Card title={`Members (${completed.length})`}>
            <div className="space-y-1.5">
              {completed.length === 0 && <p className="text-sm text-[var(--ink)]/82">No members yet.</p>}
              {completed.map((u) => (
                <div key={u.user_id} className="rounded-lg bg-[var(--ink)]/5 border border-[var(--ink)]/16 px-3 py-2">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">
                        <span className="font-semibold">{u.first_name}</span>
                        {u.age ? <span className="text-[var(--ink)]/82">, {u.age}</span> : null}
                        <span className="text-[var(--ink)]/70"> · </span>
                        <span className="text-[var(--ink)]/80">{u.zone ?? "·"}</span>
                      </div>
                      <div className="text-xs text-[var(--ink)]/76 truncate">{u.email}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {u.suspended && (
                        <span className="text-[9px] uppercase tracking-widest text-destructive font-semibold">suspended</span>
                      )}
                      <button
                        type="button"
                        aria-label={`${u.suspended ? "Reinstate" : "Suspend"} ${u.first_name ?? u.email ?? "member"}`}
                        disabled={suspendM.isPending}
                        onClick={async () => {
                          if (u.suspended || await askConfirm(`Suspend ${u.first_name ?? u.email ?? "this member"}? They will be hidden from the player directory.`)) {
                            suspendM.mutate({ userId: u.user_id, suspend: !u.suspended });
                          }
                        }}
                        className="min-h-9 px-3 rounded-full border border-[var(--ink)]/22 text-xs font-semibold text-[var(--ink)] bg-background disabled:opacity-50"
                      >{u.suspended ? "Reinstate" : "Suspend"}</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "feedback" && (
        <Card title={`Recent feedback (${recentFeedback.length})`}>
          <div className="space-y-2">
            {recentFeedback.length === 0 && <p className="text-sm text-[var(--ink)]/82">No feedback yet.</p>}
            {recentFeedback.map((f) => (
              <div key={f.id} className="rounded-lg bg-[var(--ink)]/5 border border-[var(--ink)]/16 p-3">
                <div className="text-sm text-[var(--grass)]">
                  {f.rating ? `${"★".repeat(f.rating)}${"☆".repeat(Math.max(0, 5 - f.rating))}` : <span className="text-[var(--ink)]/70">no rating</span>}
                </div>
                <div className="text-sm text-[var(--ink)]/90 whitespace-pre-wrap mt-1">{f.message}</div>
                <div className="text-xs text-[var(--ink)]/76 mt-1.5">{new Date(f.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "moderate" && <ModerateTab />}

      {tab === "health" && <HealthTab />}
    </div>
  );
}

type ModFeed = {
  posts: Array<{ id: string; created_at: string; title: string; body: string; author_profile_id: string; author_name: string | null }>;
  comments: Array<{ id: string; created_at: string; body: string; author_profile_id: string; author_name: string | null }>;
  photos: Array<{ id: string; created_at: string; first_name: string | null; photo_url: string | null; zone: string | null }>;
  gear: Array<{ id: string; created_at: string; title: string; kind: string; note: string | null; image_url: string | null; profile_id: string; author_name: string | null }>;
};

/** Proactive moderation: browse newest content + photos and remove anything inappropriate. */
function ModerateTab() {
  const fetchFeed = useServerFn(adminModerationFeed);
  const removeContent = useServerFn(adminDeleteContent);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-moderation"], queryFn: () => fetchFeed() });
  const [sub, setSub] = useState<"photos" | "gear" | "posts" | "comments">("photos");

  const del = useMutation({
    mutationFn: (v: { kind: "post" | "comment" | "gear" | "photo"; contentId: string }) =>
      removeContent({ data: v }),
    onSuccess: () => {
      toast.success("Removed");
      qc.invalidateQueries({ queryKey: ["admin-moderation"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const RemoveBtn = ({ kind, id, label }: { kind: "post" | "comment" | "gear" | "photo"; id: string; label: string }) => (
    <button
      type="button"
      disabled={del.isPending}
      onClick={async () => { if (await askConfirm(`${label}?`)) del.mutate({ kind, contentId: id }); }}
      className="shrink-0 text-xs px-2.5 py-1 rounded-full bg-red-500/20 text-red-500 hover:bg-red-500/30"
    >
      Remove
    </button>
  );

  if (q.isLoading) return <div className="p-2 text-sm text-[var(--ink)]/80">Loading…</div>;
  if (q.error || !q.data) return <div className="p-2 text-sm text-[var(--ink)]/80">Could not load content.</div>;
  const f = q.data as ModFeed;

  return (
    <div className="space-y-4">
      <nav className="flex gap-1 p-1 rounded-full bg-[var(--ink)]/8 border border-[var(--ink)]/16">
        {([
          ["photos", `Photos · ${f.photos.length}`],
          ["gear", `Kit · ${f.gear.length}`],
          ["posts", `Posts · ${f.posts.length}`],
          ["comments", `Comments · ${f.comments.length}`],
        ] as [typeof sub, string][]).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setSub(id)}
            className={`flex-1 text-[11px] font-semibold py-1.5 rounded-full transition ${
              sub === id ? "bg-[var(--grass)] text-[var(--ink)]" : "text-[var(--ink)]/80 hover:text-[var(--ink)]"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {sub === "photos" && (
        <Card title="Newest profile photos">
          <div className="grid grid-cols-3 gap-2">
            {f.photos.map((p) => (
              <div key={p.id} className="rounded-xl overflow-hidden border border-[var(--ink)]/16 bg-[var(--ink)]/5">
                <SmallFirstPhoto url={p.photo_url ?? ""} w={480} alt={p.first_name ?? "member"} className="w-full aspect-square object-cover" loading="lazy" />
                <div className="p-1.5 space-y-1">
                  <div className="text-[11px] font-semibold truncate">{p.first_name ?? "·"}</div>
                  <RemoveBtn kind="photo" id={p.id} label={`Remove ${p.first_name ?? "this"} photo`} />
                </div>
              </div>
            ))}
            {f.photos.length === 0 && <p className="text-sm text-[var(--ink)]/82">No photos.</p>}
          </div>
        </Card>
      )}

      {sub === "gear" && (
        <Card title="Newest kit items">
          <div className="grid grid-cols-3 gap-2">
            {f.gear.map((g) => (
              <div key={g.id} className="rounded-xl overflow-hidden border border-[var(--ink)]/16 bg-[var(--ink)]/5">
                {g.image_url
                  ? <SmallFirstPhoto url={g.image_url} w={240} alt={g.title} className="w-full aspect-square object-cover" loading="lazy" />
                  : <div className="w-full aspect-square grid place-items-center text-[10px] text-[var(--ink)]/70">no photo</div>}
                <div className="p-1.5 space-y-1">
                  <div className="text-[11px] font-semibold truncate">{g.title}</div>
                  <div className="text-[10px] text-[var(--ink)]/78 truncate">{g.author_name ?? "·"}</div>
                  <RemoveBtn kind="gear" id={g.id} label={`Remove kit item "${g.title}"`} />
                </div>
              </div>
            ))}
            {f.gear.length === 0 && <p className="text-sm text-[var(--ink)]/82">No kit items.</p>}
          </div>
        </Card>
      )}

      {sub === "posts" && (
        <Card title="Newest Connect posts">
          <div className="space-y-2">
            {f.posts.map((p) => (
              <div key={p.id} className="rounded-lg border border-[var(--ink)]/16 bg-[var(--ink)]/5 p-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-widest text-[var(--ink)]/76">
                    {p.author_name ?? "unknown"} · {new Date(p.created_at).toLocaleString()}
                  </div>
                  <div className="text-sm font-semibold truncate">{p.title}</div>
                  <p className="text-sm text-[var(--ink)]/88 whitespace-pre-wrap">{p.body}</p>
                </div>
                <RemoveBtn kind="post" id={p.id} label="Remove this post" />
              </div>
            ))}
            {f.posts.length === 0 && <p className="text-sm text-[var(--ink)]/82">No posts.</p>}
          </div>
        </Card>
      )}

      {sub === "comments" && (
        <Card title="Newest comments">
          <div className="space-y-2">
            {f.comments.map((c) => (
              <div key={c.id} className="rounded-lg border border-[var(--ink)]/16 bg-[var(--ink)]/5 p-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-widest text-[var(--ink)]/76">
                    {c.author_name ?? "unknown"} · {new Date(c.created_at).toLocaleString()}
                  </div>
                  <p className="text-sm text-[var(--ink)]/90 whitespace-pre-wrap">{c.body}</p>
                </div>
                <RemoveBtn kind="comment" id={c.id} label="Remove this comment" />
              </div>
            ))}
            {f.comments.length === 0 && <p className="text-sm text-[var(--ink)]/82">No comments.</p>}
          </div>
        </Card>
      )}
    </div>
  );
}

/** Reported content viewer + remover. Reports embed "[post:<uuid>] reason". */
function ReportedContent({ reason }: { reason: string }) {
  const match = reason.match(/^\[(post|comment|message):([0-9a-f-]{36})\]/i);
  const fetchContent = useServerFn(adminGetReportedContent);
  const removeContent = useServerFn(adminDeleteContent);
  const [shown, setShown] = useState(false);
  const [removed, setRemoved] = useState(false);

  const kind = match?.[1] as "post" | "comment" | "message" | undefined;
  const contentId = match?.[2];

  const q = useQuery({
    queryKey: ["admin-reported-content", contentId],
    queryFn: () => fetchContent({ data: { kind: kind!, contentId: contentId! } }),
    enabled: shown && !!kind && !!contentId,
  });

  const del = useMutation({
    mutationFn: () => removeContent({ data: { kind: kind!, contentId: contentId! } }),
    onSuccess: () => { setRemoved(true); toast.success("Content removed"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  if (!kind || !contentId) return null;

  return (
    <div className="mt-2">
      {!shown ? (
        <button onClick={() => setShown(true)} className="text-xs px-2.5 py-1 rounded-full bg-[var(--ink)]/10 text-[var(--ink)]/84 hover:bg-[var(--ink)]/20">
          View reported {kind}
        </button>
      ) : (
        <div className="rounded-lg border border-[var(--ink)]/22 bg-[var(--ink)]/5 p-2.5 space-y-2">
          {q.isLoading && <p className="text-xs text-[var(--ink)]/82">Loading…</p>}
          {q.data && !q.data.exists && <p className="text-xs text-[var(--ink)]/82">Already deleted.</p>}
          {q.data?.exists && (
            <>
              <div className="text-[10px] uppercase tracking-widest text-[var(--ink)]/76">
                {kind} · {q.data.author_name ?? "unknown"} · {q.data.created_at ? new Date(q.data.created_at).toLocaleString() : ""}
              </div>
              <p className="text-sm whitespace-pre-wrap text-[var(--ink)]/90">{q.data.body}</p>
              {removed ? (
                <span className="text-xs text-emerald-500">Removed ✓</span>
              ) : (
                <button
                  disabled={del.isPending}
                  onClick={async () => { if (await askConfirm(`Remove this ${kind}?`)) del.mutate(); }}
                  className="text-xs px-2.5 py-1 rounded-full bg-red-500/20 text-red-300 hover:bg-red-500/30"
                >Remove {kind}</button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}


function HealthTab() {
  const fetchHealth = useServerFn(getAdminHealth);
  const ackAlert = useServerFn(adminAckAlert);
  const q = useQuery({ queryKey: ["admin-health"], queryFn: () => fetchHealth() });
  const [openId, setOpenId] = useState<string | null>(null);

  if (q.isLoading) return <div className="p-2 text-sm text-[var(--ink)]/80">Loading…</div>;
  if (q.error || !q.data) return <div className="p-2 text-sm text-[var(--ink)]/80">Could not load health data.</div>;
  const h = q.data;

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-3 gap-2">
        <BigStat label="Crash-free" value={`${h.crashFreeRate}%`} accent />
        <BigStat label="Crashes 7d" value={h.crashCount} />
        <BigStat label="Sessions 7d" value={h.sessions} />
      </section>

      {h.alerts.length > 0 && (
        <Card title={`Alerts (${h.alerts.length})`} tone="danger">
          <div className="space-y-2">
            {h.alerts.map((a: (typeof h.alerts)[number]) => (
              <div key={a.id} className="rounded-lg bg-red-500/10 border border-red-400/25 p-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--ink)] truncate">{a.title}</div>
                  {a.body && <div className="text-sm text-[var(--ink)]/88 mt-0.5">{a.body}</div>}
                  <div className="text-[11px] text-[var(--ink)]/76 mt-1">{new Date(a.created_at).toLocaleString()}</div>
                </div>
                <button
                  type="button"
                  className="shrink-0 text-[11px] uppercase tracking-widest text-[var(--ink)]/82 hover:text-[var(--ink)]"
                  onClick={async () => { await ackAlert({ data: { alertId: a.id } }); await q.refetch(); }}
                >
                  Dismiss
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title={`Recent crashes & errors (${h.recent.length})`} tone={h.crashCount > 0 ? "danger" : "default"}>
        {h.recent.length === 0 && <p className="text-sm text-[var(--ink)]/82">Nothing reported. 🎉</p>}
        <div className="space-y-2">
          {h.recent.map((c: (typeof h.recent)[number]) => (
            <div key={c.id} className="rounded-lg bg-[var(--ink)]/5 border border-[var(--ink)]/16 p-3">
              <button className="w-full text-left" onClick={() => setOpenId(openId === c.id ? null : c.id)}>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${c.kind === "crash" ? "bg-red-500/20 text-red-600" : "bg-amber-500/20 text-amber-700"}`}>
                    {c.kind}
                  </span>
                  <span className="text-sm font-semibold text-[var(--ink)] truncate">{c.name}</span>
                </div>
                <div className="text-sm text-[var(--ink)]/88 mt-1 line-clamp-2">{c.message}</div>
                <div className="text-[11px] text-[var(--ink)]/76 mt-1.5">
                  {new Date(c.created_at).toLocaleString()} · {c.platform ?? "web"} · v{c.app_version ?? "?"} · {c.route ?? "/"}
                </div>
              </button>
              {openId === c.id && c.stack && (
                <pre className="mt-2 text-[10px] leading-relaxed overflow-x-auto bg-[var(--ink)]/8 rounded p-2 text-[var(--ink)]/88 whitespace-pre-wrap">{c.stack}</pre>
              )}
            </div>
          ))}
        </div>
      </Card>

      <div className="grid sm:grid-cols-2 gap-3">
        <Card title="Top screens (7d)"><TallyList rows={h.topScreens} /></Card>
        <Card title="Top actions (7d)"><TallyList rows={h.topEvents} /></Card>
        <Card title="Top crash signatures"><TallyList rows={h.topCrashes} /></Card>
        <Card title="Platforms"><TallyList rows={h.byPlatform} /></Card>
      </div>
    </div>
  );
}

function TallyList({ rows }: { rows: Array<{ name: string; count: number }> }) {
  if (rows.length === 0) return <p className="text-sm text-[var(--ink)]/82">No data yet.</p>;
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.name} className="flex items-center justify-between gap-3 text-sm">
          <span className="text-[var(--ink)]/90 truncate">{r.name}</span>
          <span className="text-[var(--ink)]/82 tabular-nums">{r.count}</span>
        </li>
      ))}
    </ul>
  );
}


function TopSharersCard() {
  const fetchSharers = useServerFn(getAdminTopSharers);
  const q = useQuery({ queryKey: ["admin-top-sharers"], queryFn: () => fetchSharers() });
  const rows = q.data ?? [];
  return (
    <Card title="Players who shared the app">
      {q.isLoading ? (
        <p className="text-sm text-[var(--ink)]/82">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-[var(--ink)]/82">No shares yet. Players appear here after they use "Invite friends".</p>
      ) : (
        <ul className="divide-y divide-[var(--ink)]/16">
          {rows.map((r) => (
            <li key={r.profile_id} className="flex items-center justify-between gap-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {r.photo_url ? (
                  <SmallFirstPhoto url={r.photo_url} w={240} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-[var(--ink)]/10 inline-flex items-center justify-center text-xs font-semibold shrink-0">
                    {(r.first_name ?? "?").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--ink)] truncate">{r.first_name ?? "Player"}</div>
                  <div className="text-[11px] text-[var(--ink)]/82">
                    Last shared {new Date(r.last_shared_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                  </div>
                </div>
              </div>
              <span className="text-sm font-semibold text-[var(--ink)] shrink-0">
                {r.shares} {r.shares === 1 ? "share" : "shares"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Card({ title, children, tone = "default" }: { title: string; children: React.ReactNode; tone?: "default" | "danger" | "warn" }) {
  const border =
    tone === "danger" ? "border-red-400/30" :
    tone === "warn" ? "border-amber-400/30" :
    "border-[var(--ink)]/16";
  return (
    <div className={`rounded-2xl bg-[var(--ink)]/5 border ${border} p-4`}>
      <h2 className="text-display text-base tracking-tight mb-3 text-[var(--ink)]">{title}</h2>
      {children}
    </div>
  );
}

function BigStat({ label, value, accent, danger }: { label: string; value: number | string; accent?: boolean; danger?: boolean }) {
  const bg = danger ? "bg-red-500/15 border-red-400/30" : accent ? "bg-[var(--grass)]/15 border-[var(--grass)]/40" : "bg-[var(--ink)]/5 border-[var(--ink)]/16";
  const valColor = danger ? "text-red-200" : accent ? "text-[var(--grass)]" : "text-[var(--ink)]";
  return (
    <div className={`rounded-2xl border ${bg} p-3 text-center`}>
      <div className={`text-display text-3xl tracking-tight ${valColor}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-widest text-[var(--ink)]/82 mt-0.5">{label}</div>
    </div>
  );
}

function MiniStat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className={`rounded-xl border ${warn ? "border-amber-400/25 bg-amber-500/5" : "border-[var(--ink)]/16 bg-[var(--ink)]/5"} px-3 py-2 flex items-center justify-between`}>
      <span className="text-xs text-[var(--ink)]/80">{label}</span>
      <span className={`text-lg text-display ${warn ? "text-amber-300" : "text-[var(--ink)]"}`}>{value}</span>
    </div>
  );
}
