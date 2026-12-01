/**
 * Client-round-tripped research package (PLAN-BURO A4).
 *
 * HTTP is stateless (fresh server per POST); the client owns accumulation by
 * sending `paket_onceki` and reading the merged `paket` back.
 */
import { kimlikNormalize } from "./render.ts";
import type { Atif, AtifDurum } from "./atif.ts";

export interface ArastirmaPaketi {
  okunan: string[];
  aday: string[];
  as_of?: string | null;
  aktif_surum: string;
}

function kok(id: string): string {
  return kimlikNormalize(id).split("@")[0]!;
}

/** Merge prior client package with this call's additions. Read ids leave the candidate list. */
export function paketBirlestir(
  onceki: ArastirmaPaketi | null | undefined,
  ek: Partial<ArastirmaPaketi> | null | undefined,
  aktif_surum: string,
): ArastirmaPaketi {
  const okunan = [...new Set([...(onceki?.okunan ?? []), ...(ek?.okunan ?? [])].map(kok))];
  const okunanSet = new Set(okunan);
  const aday = [...new Set([...(onceki?.aday ?? []), ...(ek?.aday ?? [])].map(kok))].filter((id) => !okunanSet.has(id));
  return {
    okunan,
    aday,
    // Explicit null from ek (e.g. undated derinles) must clear a prior as_of;
    // only omit means "keep previous".
    as_of: ek && "as_of" in ek ? (ek.as_of ?? null) : (onceki?.as_of ?? null),
    aktif_surum: ek?.aktif_surum ?? onceki?.aktif_surum ?? aktif_surum,
  };
}

/**
 * Downgrade corpus-valid citations that are not in `okunan` to PAKET_DISI.
 * When `okunan` is undefined, leave statuses unchanged (advisory-only path).
 */
export function paketDisiIsle(atiflar: Atif[], okunan: string[] | undefined | null): Atif[] {
  if (!okunan) return atiflar;
  const set = new Set(okunan.map(kok));
  return atiflar.map((a) => {
    if (a.durum !== "DOGRU" || !a.kimlik) return a;
    if (set.has(kok(a.kimlik))) return a;
    return {
      ...a,
      durum: "PAKET_DISI" as AtifDurum,
      aciklama: "korpusta var ama paket.okunan içinde değil; derinles ile açın veya pakete ekleyin",
    };
  });
}
