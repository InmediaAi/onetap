import "server-only";
import { createServerSupabase, isAuthConfigured } from "@/lib/supabase/ssr-server";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * Server-authoritative video quota. Reserve ONE video before generating; refund
 * if the provider call fails afterward.
 *
 * - Auth NOT configured → { skip:true } so zero-config mock dev keeps working.
 * - Auth configured but no user → { needAuth:true } → the route returns 401
 *   (sign-in required). Closes the bypass where a logged-out direct API call
 *   would otherwise skip the limit.
 * - Authenticated → consume_video() → { ok } / { ok:false } (limit reached).
 *
 * After the video_reservations migration, consume_video() also returns
 * reservation_id. Refunds then go through refund_video_reservation() with the
 * service role. Until that migration is applied, refunds still use the legacy
 * refund_video() RPC so a failed generation does not strand quota.
 */

export type ReserveResult =
  | { skip: true }
  | { needAuth: true }
  | { ok: true; source: string; reservationId: string | null }
  | { ok: false };

export async function reserveVideo(): Promise<ReserveResult> {
  if (!isAuthConfigured()) return { skip: true };
  const sb = await createServerSupabase();
  if (!sb) return { skip: true };
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { needAuth: true }; // auth configured + logged out → block

  const { data, error } = await sb.rpc("consume_video");
  if (error) return { skip: true }; // RPC missing / DB error → fail open in dev
  if (data?.ok) {
    const reservationId =
      typeof data.reservation_id === "string" ? data.reservation_id : null;
    return { ok: true, source: data.source as string, reservationId };
  }
  return { ok: false };
}

/** Mark a successful generation so the reserved unit cannot be refunded. */
export async function completeVideoReservation(
  reservationId: string | null,
): Promise<void> {
  if (!reservationId) return;
  try {
    const svc = createServiceClient();
    if (!svc) return;
    await svc.rpc("complete_video_reservation", {
      p_reservation_id: reservationId,
    });
  } catch {
    // best-effort; a reserved row that was actually consumed can be reconciled
  }
}

/**
 * Restore quota for a failed generation. Prefers the recorded reservation
 * (service role, idempotent). Falls back to refund_video() only while that
 * RPC is still granted and no reservation id was issued.
 */
export async function refundVideo(
  source: string,
  reservationId: string | null = null,
): Promise<void> {
  try {
    if (reservationId) {
      const svc = createServiceClient();
      if (!svc) return;
      await svc.rpc("refund_video_reservation", {
        p_reservation_id: reservationId,
      });
      return;
    }

    const sb = await createServerSupabase();
    if (!sb) return;
    await sb.rpc("refund_video", { p_source: source });
  } catch {
    // best-effort; a stray reserved unit self-corrects on the next period reset
  }
}
