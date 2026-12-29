const MAX_BODY_BYTES = 8192;
const MIN_SUBMISSION_TIME_MS = 2500;

function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function onRequestPost({ request, env }) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonResponse({ error: "Send the note as JSON." }, 415);
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: "The note is too large." }, 413);
  }

  let payload;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return jsonResponse({ error: "The note is too large." }, 413);
    }
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "The request could not be read." }, 400);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return jsonResponse({ error: "The request could not be read." }, 400);
  }

  // Quietly accept filled honeypots so basic bots don't learn the field was checked.
  if (typeof payload.website === "string" && payload.website.trim()) {
    return jsonResponse({ ok: true });
  }

  const startedAt = Number(payload.formStartedAt);
  if (!Number.isFinite(startedAt) || Date.now() - startedAt < MIN_SUBMISSION_TIME_MS) {
    return jsonResponse({ error: "Please take a moment, then try sending your note again." }, 400);
  }

  if (typeof payload.name !== "string" || typeof payload.message !== "string") {
    return jsonResponse({ error: "Add your name and a message before sending." }, 400);
  }

  const cleanName = payload.name
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const cleanMessage = payload.message
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();

  if (!cleanName || cleanName.length > 80 || !cleanMessage || cleanMessage.length > 2000) {
    return jsonResponse({ error: "Check your name and message length, then try again." }, 400);
  }

  const { RESEND_API_KEY, RESEND_FROM_EMAIL, MESSAGE_RECIPIENT_EMAIL } = env;
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL || !MESSAGE_RECIPIENT_EMAIL) {
    console.error("Message email configuration is incomplete.");
    return jsonResponse({ error: "Messages are temporarily unavailable. Please try again later." }, 503);
  }

  const text = `A new anonymous message\n\nFrom: ${cleanName}\n\nMessage:\n${cleanMessage}`;

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: [MESSAGE_RECIPIENT_EMAIL],
        subject: "New anonymous message",
        text,
      }),
    });

    if (!resendResponse.ok) {
      console.error("Resend rejected a message email with status", resendResponse.status);
      return jsonResponse({ error: "Your note could not be delivered. Please try again." }, 502);
    }

    return jsonResponse({ ok: true });
  } catch (error) {
    console.error("Resend request failed:", error instanceof Error ? error.message : "unknown error");
    return jsonResponse({ error: "Your note could not be delivered. Please try again." }, 502);
  }
}
