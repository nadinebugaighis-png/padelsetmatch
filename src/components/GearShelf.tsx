import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { SmallFirstPhoto } from "@/components/SmallFirstPhoto";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTr } from "@/lib/i18n";
import { photoRetrySrc, photoSrc } from "@/lib/photo-src";
import { renewPhotoPass } from "@/lib/photo-pass";
import { ExternalLink, Loader2, Plus, X } from "lucide-react";
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export type GearItem = {
  id: string;
  profile_id: string;
  kind: string;
  title: string;
  brand: string | null;
  note: string | null;
  image_url: string | null;
  link_url: string | null;
  sort_order: number;
};

export const GEAR_KINDS = ["racket", "shoes", "bag", "balls", "apparel", "other"] as const;
export const GEAR_EMOJI: Record<string, string> = {
  racket: "🎾",
  shoes: "👟",
  bag: "🎒",
  balls: "🟡",
  apparel: "👕",
  other: "✨",
};

const MAX_ITEMS = 12;

/** Kit thumbnail: a small cached copy instead of the full-size original. */
function GearThumb({ url, kind, alt, fallback }: {
  url: string;
  kind: string;
  alt: string;
  fallback?: ReactNode;
}) {
  const base = photoSrc(url, 240) ?? url;
  const [src, setSrc] = useState(base);
  const [failed, setFailed] = useState(false);
  const attempts = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    setSrc(base);
    setFailed(false);
    attempts.current = 0;
    return () => clearTimeout(timer.current);
  }, [base]);

  if (failed) {
    return <>{fallback ?? <span className="text-2xl">{GEAR_EMOJI[kind] ?? "✨"}</span>}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      className="w-full h-full object-cover pointer-events-none"
      onError={() => {
        const attempt = ++attempts.current;
        if (!photoRetrySrc(base, attempt)) {
          setFailed(true);
          return;
        }
        clearTimeout(timer.current);
        // A refused thumbnail gets a new viewing pass before it is asked for again.
        void renewPhotoPass().then(() => {
          const retry = photoRetrySrc(base, attempt);
          if (retry) timer.current = setTimeout(() => setSrc(retry), attempt * 500);
        });
      }}
    />
  );
}

function useGear(profileId: string | undefined) {
  return useQuery({
    queryKey: ["profile-gear", profileId],
    enabled: !!profileId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profile_gear")
        .select("id, profile_id, kind, title, brand, note, image_url, link_url, sort_order")
        .eq("profile_id", profileId!)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as GearItem[];
    },
  });
}

function kindLabel(kind: string, tr: ReturnType<typeof useTr>) {
  switch (kind) {
    case "racket": return tr("Racket", "Pala", "Raquette");
    case "shoes": return tr("Shoes", "Zapatillas", "Chaussures");
    case "bag": return tr("Bag", "Paletero", "Sac");
    case "balls": return tr("Balls", "Bolas", "Balles");
    case "apparel": return tr("Apparel", "Ropa", "Tenue");
    default: return tr("Other", "Otro", "Autre");
  }
}

/** Read-only kit shelf shown on a player's card. */
export function GearShelf({ profileId, title }: { profileId: string; title?: string }) {
  const tr = useTr();
  const q = useGear(profileId);
  const items = q.data ?? [];
  if (!items.length) return null;

  return (
    <div>
      <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--ink)]/78 mb-2">
        {title ?? tr("My kit", "Mi equipo", "Mon matériel")}
      </div>
      <div className="flex gap-2.5 overflow-x-auto -mx-1 px-1 pb-1 snap-x">
        {items.map((it) => {
          const inner = (
            <>
              <div className="w-full aspect-square overflow-hidden rounded-[6px] bg-[var(--paper-2)] flex items-center justify-center">
                {it.image_url ? (
                  <GearThumb url={it.image_url} kind={it.kind} alt={it.title} />
                ) : (
                  <span className="text-2xl">{GEAR_EMOJI[it.kind] ?? "✨"}</span>
                )}
              </div>
              <div className="mt-1.5 text-[11px] font-semibold leading-tight text-[var(--ink)] line-clamp-2">
                {it.title}
              </div>
              {it.brand && (
                <div className="text-[10px] text-[var(--ink)]/78 truncate">{it.brand}</div>
              )}
              {it.link_url && (
                <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[var(--ink)] font-semibold">
                  <ExternalLink className="w-3 h-3" />
                  {tr("View", "Ver", "Voir")}
                </span>
              )}
            </>
          );
          const cls =
            "snap-start shrink-0 w-[104px] bg-white p-1.5 pb-2 rounded-[8px] shadow-[0_6px_18px_-10px_rgba(15,62,46,0.4)] border border-[var(--ink)]/16 text-left";
          return it.link_url ? (
            <a key={it.id} href={it.link_url} target="_blank" rel="noopener noreferrer nofollow" className={cls}>
              {inner}
            </a>
          ) : (
            <div key={it.id} className={cls}>{inner}</div>
          );
        })}
      </div>
    </div>
  );
}

/** Editable kit shelf for the signed-in player's own profile. */
export function GearEditor({ profileId }: { profileId: string }) {
  const tr = useTr();
  const qc = useQueryClient();
  const q = useGear(profileId);
  const items = useMemo(() => q.data ?? [], [q.data]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<string>("racket");
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [link, setLink] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileId = useId();
  const [order, setOrder] = useState<GearItem[]>(items);
  useEffect(() => { setOrder(items); }, [items]);
  const sensors = useSensors(
    // Whole card is the handle: a tap edits, a mouse drag or a touch hold reorders,
    // and a quick swipe still scrolls the row.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
  );

  const reset = () => {
    setKind("racket"); setTitle(""); setBrand(""); setLink(""); setImage(null);
    setEditingId(null); setOpen(false);
  };

  const startEdit = (it: GearItem) => {
    setEditingId(it.id);
    setKind(it.kind);
    setTitle(it.title);
    setBrand(it.brand ?? "");
    setLink(it.link_url ?? "");
    setImage(it.image_url);
    setOpen(true);
  };


  const upload = async (file: File) => {
    setUploading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error(tr("Please sign in again", "Inicia sesión de nuevo", "Reconnecte-toi"));
      const photo = await shrinkPhoto(file, { maxSide: 1200, minBytes: 1024 * 1024, name: "gear.jpg" });
      const ext = photo.type === "image/jpeg" ? "jpg" : (file.name.split(".").pop() ?? "jpg").toLowerCase();
      const path = `${u.user.id}/gear-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("padel-photos").upload(path, photo, { upsert: true, contentType: photo.type });
      if (error) throw error;
      const { data: signed, error: sErr } = await supabase.storage
        .from("padel-photos")
        .createSignedUrl(path, 60 * 60 * 24 * 365);
      if (sErr || !signed) throw sErr ?? new Error("Could not sign URL");
      setImage(signed.signedUrl);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Upload failed", "Error al subir", "Échec du téléversement"));
    } finally {
      setUploading(false);
    }
  };

  const save = useMutation({
    mutationFn: async () => {
      const name = title.trim();
      if (!name) throw new Error(tr("Add a name", "Añade un nombre", "Ajoute un nom"));
      let url = link.trim();
      if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
      const payload = {
        kind,
        title: name.slice(0, 60),
        brand: brand.trim() ? brand.trim().slice(0, 40) : null,
        link_url: url ? url.slice(0, 500) : null,
        image_url: image,
      };
      if (editingId) {
        const { error } = await supabase.from("profile_gear").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("profile_gear")
          .insert({ ...payload, profile_id: profileId, sort_order: items.length });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      const wasEdit = !!editingId;
      qc.invalidateQueries({ queryKey: ["profile-gear", profileId] });
      if (wasEdit || items.length + 1 >= MAX_ITEMS) {
        reset();
      } else {
        // Keep the form open so several items can be added in a row.
        setKind("racket"); setTitle(""); setBrand(""); setLink(""); setImage(null);
        setEditingId(null);
      }
      toast.success(
        wasEdit
          ? tr("Updated", "Actualizado", "Mis à jour")
          : tr("Added to your kit", "Añadido a tu equipo", "Ajouté à ton matériel"),
      );
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : tr("Could not save", "No se pudo guardar", "Échec")),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("profile_gear").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, id) => {
      if (editingId === id) reset();
      qc.invalidateQueries({ queryKey: ["profile-gear", profileId] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : tr("Could not delete", "No se pudo borrar", "Échec")),
  });

  const reorder = useMutation({
    mutationFn: async (ordered: GearItem[]) => {
      await Promise.all(
        ordered.map((it, i) =>
          supabase.from("profile_gear").update({ sort_order: i }).eq("id", it.id).then(({ error }) => {
            if (error) throw error;
          }),
        ),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile-gear", profileId] }),
    onError: (e) => {
      setOrder(items);
      toast.error(e instanceof Error ? e.message : tr("Could not reorder", "No se pudo reordenar", "Échec"));
    },
  });

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = order.findIndex((i) => i.id === active.id);
    const to = order.findIndex((i) => i.id === over.id);
    if (from < 0 || to < 0) return;
    const next = arrayMove(order, from, to);
    setOrder(next);
    reorder.mutate(next);
  };

  return (
    <div className="space-y-3">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={order.map((i) => i.id)} strategy={horizontalListSortingStrategy}>
          <div className="flex gap-3 overflow-x-auto -mx-1.5 px-1.5 pt-1.5 pb-1 touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {order.map((it) => (
              <SortableGearCard
                key={it.id}
                item={it}
                editing={editingId === it.id}
                onEdit={() => startEdit(it)}
                editLabel={`${tr("Edit", "Editar", "Modifier")} ${it.title}`}
                kindText={kindLabel(it.kind, tr)}
              />
            ))}
            {!open && items.length < MAX_ITEMS && (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="shrink-0 w-[112px] text-left active:scale-[0.98] transition-transform"
              >
                <span className="w-full aspect-square rounded-xl border border-dashed border-[var(--ink)]/25 flex flex-col items-center justify-center gap-1 text-[var(--ink)]/78">
                  <Plus className="w-5 h-5" strokeWidth={1.5} />
                  <span className="text-[12px]">{tr("Add", "Añadir", "Ajouter")}</span>
                </span>
              </button>
            )}
          </div>
        </SortableContext>
      </DndContext>
      {order.length > 1 && (
        <p className="text-[11px] text-[var(--ink)]/72">
          {tr("Tap to edit · hold to reorder", "Toca para editar · mantén para reordenar", "Touche pour modifier · maintiens pour réordonner")}
        </p>
      )}

      {!open ? (
        items.length >= MAX_ITEMS ? (
          <p className="text-xs text-[var(--ink)]/78">
            {tr(
              `Kit is full (${MAX_ITEMS} items). Remove one to add something new.`,
              `Equipo completo (${MAX_ITEMS} objetos). Quita uno para añadir otro.`,
              `Matériel complet (${MAX_ITEMS} objets). Retire-en un pour en ajouter.`,
            )}
          </p>
        ) : null
      ) : (
        <div className="rounded-2xl border border-[var(--ink)]/18 bg-[var(--card)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-serif text-[18px] text-[var(--ink)]">
              {editingId ? tr("Edit item", "Editar objeto", "Modifier l'objet") : tr("New item", "Nuevo objeto", "Nouvel objet")}
            </div>
            <button type="button" onClick={reset} aria-label={tr("Close", "Cerrar", "Fermer")}>
              <X className="w-4 h-4 text-[var(--ink)]/82" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GEAR_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`px-2.5 h-8 rounded-full text-[12px] border transition ${
                  kind === k
                    ? "bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]"
                    : "bg-[var(--card)] border-[var(--ink)]/20 text-[var(--ink)]/84"
                }`}
              >
                {kindLabel(k, tr)}
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <label
              htmlFor={fileId}
              className="shrink-0 w-[76px] h-[76px] rounded-[8px] border border-dashed border-[var(--ink)]/30 bg-white flex items-center justify-center overflow-hidden cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[var(--ink)]/82" />
              ) : image ? (
                <SmallFirstPhoto url={image} w={240} className="w-full h-full object-cover" />
              ) : (
                <span className="text-[10px] text-[var(--ink)]/78 text-center px-1">
                  {tr("Photo", "Foto", "Photo")}
                </span>
              )}
            </label>
            <input
              id={fileId}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
            <div className="flex-1 space-y-2">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tr("Name (e.g. Bullpadel Vertex)", "Nombre (p. ej. Bullpadel Vertex)", "Nom (ex. Bullpadel Vertex)")}
                className="w-full h-9 px-2.5 rounded-md border border-[var(--ink)]/20 bg-white text-sm"
              />
              <input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder={tr("Brand (optional)", "Marca (opcional)", "Marque (optionnel)")}
                className="w-full h-9 px-2.5 rounded-md border border-[var(--ink)]/20 bg-white text-sm"
              />
            </div>
          </div>

          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder={tr("Link (optional)", "Enlace (opcional)", "Lien (optionnel)")}
            className="w-full h-9 px-2.5 rounded-md border border-[var(--ink)]/20 bg-white text-sm"
          />

          <button
            type="button"
            onClick={() => save.mutate()}
            disabled={save.isPending || uploading}
            className="w-full h-11 rounded-full bg-[var(--ink)] text-[var(--paper)] text-[11px] uppercase tracking-[0.2em] disabled:opacity-60"
          >
            {save.isPending
              ? tr("Saving…", "Guardando…", "Enregistrement…")
              : editingId
                ? tr("Save changes", "Guardar cambios", "Enregistrer")
                : tr("Save item", "Guardar objeto", "Enregistrer")}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={() => remove.mutate(editingId)}
              disabled={remove.isPending}
              className="w-full h-10 text-[var(--destructive)] text-[11px] uppercase tracking-[0.2em] disabled:opacity-60"
            >
              {remove.isPending
                ? tr("Deleting…", "Eliminando…", "Suppression…")
                : tr("Delete item", "Eliminar objeto", "Supprimer l'objet")}
            </button>
          )}

        </div>
      )}
    </div>
  );
}

function SortableGearCard({
  item,
  editing,
  onEdit,
  editLabel,
  kindText,
}: {
  item: GearItem;
  editing: boolean;
  onEdit: () => void;
  editLabel: string;
  kindText: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <button
      type="button"
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onEdit}
      aria-label={editLabel}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 30 : undefined, WebkitTouchCallout: "none" }}
      className={`shrink-0 w-[112px] text-left select-none ${isDragging ? "opacity-90 scale-[1.04]" : "active:scale-[0.98]"} transition-transform`}
    >
      <span className={`block w-full aspect-square overflow-hidden rounded-xl bg-[var(--paper-2)] ${editing ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--paper)]" : ""}`}>
        {item.image_url ? (
          <GearThumb
            url={item.image_url}
            kind={item.kind}
            alt=""
            fallback={<span className="w-full h-full flex items-center justify-center text-serif italic text-[15px] text-[var(--ink)]/72">{kindText}</span>}
          />
        ) : (
          <span className="w-full h-full flex items-center justify-center text-serif italic text-[15px] text-[var(--ink)]/72">{kindText}</span>
        )}
      </span>
      <span className="mt-2 block text-[13px] leading-tight text-[var(--ink)] line-clamp-2">{item.title}</span>
      {item.brand && <span className="block text-[11px] text-[var(--ink)]/76 truncate">{item.brand}</span>}
    </button>
  );
}
