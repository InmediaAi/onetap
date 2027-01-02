import { NextResponse } from "next/server";
import { getVideoProvider } from "@/lib/ai";
import { logGeneration, imageRefOf } from "@/lib/ai/logGeneration";
import { reserveVideo, refundVideo, completeVideoReservation } from "@/lib/billing/consume";
import { composePrompt } from "@/lib/ai/prompts";
import { getPrompts } from "@/lib/ai/getPrompts";
import { persistLook } from "@/lib/storage/looks";
import { createServerSupabase } from "@/lib/supabase/ssr-server";
import { sendLookReadyEmailToUser } from "@/lib/external/email";
import { lookUrl } from "@/lib/data/links";
import { enforceRateLimit, LIMITS } from "@/lib/security/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 300;

async function currentUserId(): Promise<string | null> {
  try {
    const sb = await createServerSupabase();
    if (!sb) return null;
    const { data } = await sb.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

/** 360 Spin - generate360(). Body: { image, prompt?, productId? }. Metered. */
export async function POST(req: Request) {
  const startedAt = Date.now();
  let body: {
    image?: string;
    prompt?: string;
    productId?: string;
    campaign?: string;
  } = {};
  let reserved: string | null = null;
  let reservationId: string | null = null;
  try {
    body = await req.json();
    const { image, prompt, productId, campaign } = body;
    if (!image) {
      return NextResponse.json({ error: "image is required" }, { status: 400 });
    }

    // Rate limit before reserving quota / calling the paid provider.
    const uidForLimit = await currentUserId();
    const limited = await enforceRateLimit(req, { ...LIMITS.generateVideo, id: uidForLimit });
    if (limited) return limited;

    // Reserve one video against the user's quota before the paid call.
    const r = await reserveVideo();
    if ("needAuth" in r) {
      return NextResponse.json(
        { error: "Sign in required", code: "SIGN_IN_REQUIRED" },
        { status: 401 },
      );
    }
    if ("ok" in r && r.ok === false) {
      return NextResponse.json(
        { error: "Video limit reached", code: "LIMIT_REACHED" },
        { status: 402 },
      );
    }
    if ("ok" in r && r.ok) {
      reserved = r.source;
      reservationId = r.reservationId;
    }

    // The 360° spin scene (admin-editable; default unless the caller sent one),
    // wrapped with the identity-lock prompt to preserve the user's face.
    const { videoIdentity, spinScene } = await getPrompts();
    const scene = prompt?.trim() || spinScene;
    const finalPrompt = composePrompt(videoIdentity, scene);

    const provider = getVideoProvider();
    const result = await provider.generate360({ image, prompt: finalPrompt });

    const userId = await currentUserId();
    const saved = await persistLook({
      kind: "spin",
      source: result.videoUrl,
      userId,
      productId,
      inputRef: imageRefOf(image),
      posterSource: result.posterUrl ?? image,
      campaign,
    });

    await completeVideoReservation(reservationId);

    await logGeneration({
      kind: "spin",
      provider: result.provider,
      model: result.model,
      prompt: result.prompt,
      productId,
      imageRef: imageRefOf(image),
      status: "ok",
      durationMs: Date.now() - startedAt,
    });

    // Video look ready → email the user its shareable URL (non-blocking; no-op
    // when Resend/email unconfigured). Only for a real, persisted /look/[id].
    if (userId && saved.persisted) {
      await sendLookReadyEmailToUser(userId, {
        lookUrl: lookUrl(saved.id),
        posterUrl: saved.posterUrl ?? undefined,
        kindLabel: "360° video",
      });
    }

    return NextResponse.json({
      ...result,
      videoUrl: saved.url,
      posterUrl: saved.posterUrl ?? result.posterUrl,
      lookId: saved.id,
    });
  } catch (err) {
    if (reserved) await refundVideo(reserved, reservationId); // generation failed → give it back
    const message = err instanceof Error ? err.message : "Generation failed";
    await logGeneration({
      kind: "spin",
      productId: body?.productId,
      imageRef: imageRefOf(body?.image),
      status: "error",
      durationMs: Date.now() - startedAt,
      error: message,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
