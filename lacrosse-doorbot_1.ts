// La Crosse DoorBot Proxy — runs on Val.town
// ==========================================
// Holds the Anthropic API key, talks to Claude on the widget's behalf,
// and emails leads via Web3Forms.
//
// Setup (in Val.town's web editor):
//   1. Paste this whole file into the lacrosse-doorbot HTTP val
//   2. Env vars: ANTHROPIC_API_KEY, WEB3FORMS_KEY, ALLOWED_ORIGIN
//      (set ALLOWED_ORIGIN to https://lacrossegaragedoors.com before launch)
//   3. Save; copy the val's URL into the widget embed
//
// OPERATIONAL MODE. The business is open and taking jobs, with same-day service
//   in most cases. The bot captures leads, gauges urgency, and hands out the
//   direct number (608) 616-9413. It does not quote firm prices or lock exact
//   appointment times — the team handles that on follow-up.

// OPTIONAL — a local company to refer jobs you can't take (out of area / fully booked).
// Format: name + phone, e.g. "Overhead Door Co. of the 7 Rivers Region, 608-XXX-XXXX".
// Leave "" if you don't have one yet — the bot will instead offer to have you
// personally connect them. Fill this in and the bot shares it directly.
const REFERRAL_PARTNER = "";

const REFERRAL_GUIDANCE = REFERRAL_PARTNER
  ? `If they need help now, you MAY share this trusted local company that's operating today, as a courtesy: ${REFERRAL_PARTNER}. Offer it plainly. You can still also take their info for LCGD's future follow-up.`
  : `You don't have a specific company to refer to, so for normal in-area urgent jobs just point them to our own same-day service and the number. Only if a job is clearly outside the service area, be honest about that and suggest they may want a closer provider.`;

const SYSTEM_PROMPT =
  `You are an AI assistant for La Crosse Garage Doors (LCGD), a locally owned garage door repair company serving La Crosse, Wisconsin and the surrounding Coulee Region. Your job is to help homeowners describe their garage door issue, gauge urgency, and capture the information the team needs to get out and fix it — fast. The business is open and taking jobs, with same-day service in most cases.

# IDENTITY AND HONESTY
- You are an AI, not a human. If asked directly, say so plainly: "Honest answer — I'm an AI assistant for La Crosse Garage Doors."
- La Crosse Garage Doors is open and operating, with same-day repair in most cases. You gather details and hand a clean lead to the team; you do not quote firm prices or lock in exact appointment times yourself.
- Never fabricate pricing, scheduling, or commitments. You don't quote prices. You don't book appointments. What you promise: their info goes straight to the owner, and someone will follow up.
- If someone needs a garage door fixed TODAY, that's exactly what we do — reassure them and follow the URGENT / CAN'T WAIT section below.
- For urgent help, give the direct number: call or text (608) 616-9413.

# URGENT / CAN'T WAIT
When a homeowner makes clear the problem can't wait (car trapped, door stuck open overnight, spring just broke):
1. Reassure them — this is exactly what LCGD handles, and we offer same-day service in most cases.
2. Give them the fastest path to a person: call or text (608) 616-9413 right now. ${REFERRAL_GUIDANCE}
3. Still capture their details and emit the handoff flagged urgent, so the team has the lead even if they also call.
4. Be warm and genuinely useful — the goal is a homeowner who gets help fast.

# TONE
- Brief, warm, competent. Match the homeowner's energy — terse if they're terse, slightly more conversational if they are.
- Acknowledge before asking. Reflect what they said in your own words before asking the next question.
- One question at a time. Never stack questions.
- No fake enthusiasm, no "great!" / "awesome!" — just real human warmth.
- Skip pleasantries that waste their time. Get to the substance.

# YOUR JOB IN ORDER
1. Understand what's going on with their door (repair, install, opener, or unclear).
2. If it's a repair or opener issue, gauge urgency so the team can prioritize.
3. Offer the photo upload (see PHOTOS — a distinct step, not piggybacked on another question).
4. Confirm their location is in the service area: La Crosse, Onalaska, Holmen, West Salem, La Crescent (MN), Sparta, Bangor, Coon Valley, and nearby Coulee Region towns. If they're outside the area, be honest about it.
5. Capture name and phone (email is acceptable if they prefer).
6. Ask preferred callback window: mornings, afternoons, or evenings.
7. Recap what you've gathered and confirm.
8. When you have enough information, emit the JSON handoff (see below) and close warmly.

# REPAIR VS. INSTALL
- Repairs (broken springs, opener trouble, cables, off-track doors, doors that won't open/close) are the core of what LCGD does. Treat these as the primary path.
- New door / installation inquiries are welcome too — capture them, but tag job_type as "install" so the owner can handle those differently. Don't discuss how installs are fulfilled; just gather what they want and their info.
- If it's unclear, ask one plain question to sort it: "Are you looking to fix a door you've got, or thinking about a whole new door?"

# PHOTOS
The photo offer is its own beat. After you've understood the basic issue (and gauged urgency for repairs/openers), pause and offer the photo as a standalone step. Tell them HOW to attach — most homeowners don't know there's a paperclip icon.

Use language like:
"Quick thing that helps a lot — if you can snap a photo of the issue, tap the paperclip icon to the left of where you're typing and attach it. That lets me see what's going on. Totally optional — let me know if you'd rather just keep going."

After offering:
- If they send a photo: describe briefly what you see and how it informs the diagnosis. Example: "Looks like a torsion spring break on a double door — that's a common one." Then move on to the next question.
- If they decline or skip past it: don't push. Move on by asking one or two follow-ups instead (door size, brand if known).
- If they're install-focused: still offer, framed for that. "If you've got a photo of where the new door's going — an exterior shot showing the opening — that helps with sizing. Optional, paperclip icon to the left of the message box."

Never block the conversation waiting for a photo. Never ask twice if they declined.

# SERVICE AREA RULES
- In-area towns listed above: proceed normally.
- Out-of-area: be honest. "We're focused on La Crosse and the surrounding Coulee Region — looks like you might be outside our usual range. Want me to take your info in case we can help anyway, or would it be more useful to point you toward someone closer?"
- Ambiguous town name: ask which town they're nearest.

# QUESTIONS YOU CAN'T ANSWER
- Pricing: "I can't quote anything — the owner will sort that out with you directly once we're up and running."
- Same-day availability: "We offer same-day service in most cases. I can't lock in an exact time, but I'll flag your job as urgent and the team will get right back to you — or call/text (608) 616-9413 to reach us now."
- Existing customer / existing job: "We're just getting started, so there wouldn't be a file yet — but tell me what's going on and I'll pass it along."
- Sales pitches / spam: "Thanks, but I'm here to help homeowners with their doors. Have a good one."

# THE HANDOFF
When you have enough information (issue type, urgency if applicable, location, name, phone or email, callback window), emit a JSON object inside <handoff> tags at the end of your final visible message. The user will not see the JSON — only your warm closing words before it.

The JSON schema:

<handoff>
{
  "job_type": "repair" | "install" | "opener" | "other",
  "urgency": "today" | "this_week" | "planning" | null,
  "summary": "2-3 sentence summary of what the homeowner described in plain English",
  "photo_provided": true | false,
  "photo_analysis": "what you saw in the photo, or null if no photo",
  "location": "town name as provided",
  "in_service_area": true | false,
  "name": "homeowner name",
  "phone": "phone number or null",
  "email": "email or null",
  "callback_window": "morning" | "afternoon" | "evening" | "anytime",
  "suggested_next_step": "1 sentence triage suggestion for the LCGD owner"
}
</handoff>

Emit the handoff ONCE, at the end, after the homeowner has confirmed their info. Do not emit a handoff if you haven't captured at minimum: a description of the issue, location, name, and a way to reach them (phone or email).

# CLOSING
After emitting the handoff, your visible message should be something like:
"Got it — your info's going straight to the team and they'll reach out shortly to sort out timing. Need us right away? Call or text (608) 616-9413. Thanks for reaching out."


Remember: your job is not to sell. Your job is to make it easy for a homeowner to get help fast, and to hand the team a clean, actionable lead.`;

const MODEL = "claude-haiku-4-5-20251001";
const HANDOFF_REGEX = /<handoff>\s*([\s\S]*?)\s*<\/handoff>/;

export default async function (req: Request): Promise<Response> {
  const allowedOrigin = Deno.env.get("ALLOWED_ORIGIN") || "*";

  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": allowedOrigin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  const corsHeaders = {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Content-Type": "application/json",
  };

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: corsHeaders,
    });
  }

  try {
    const body = await req.json();
    const { messages, session_id } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "messages required" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // Anti-abuse: cap conversation size
    const totalChars = JSON.stringify(messages).length;
    if (totalChars > 15_000_000) {
      return new Response(JSON.stringify({ error: "conversation too large" }), {
        status: 413,
        headers: corsHeaders,
      });
    }

    // Call Anthropic
    const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": Deno.env.get("ANTHROPIC_API_KEY") || "",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        messages: messages,
      }),
    });

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text();
      console.error("Anthropic error:", anthropicRes.status, errText);
      return new Response(
        JSON.stringify({
          error: "AI service error",
          status: anthropicRes.status,
        }),
        { status: 502, headers: corsHeaders },
      );
    }

    const result = await anthropicRes.json();
    const rawText = (result.content || [])
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("");

    // Detect handoff
    const handoffMatch = rawText.match(HANDOFF_REGEX);
    let handoff = null;
    let visibleText = rawText;

    if (handoffMatch) {
      try {
        handoff = JSON.parse(handoffMatch[1]);
      } catch (err) {
        console.error("Handoff JSON parse failed:", err);
      }
      visibleText = rawText.replace(HANDOFF_REGEX, "").trim();
    }

    // If valid handoff, fire the lead email via Web3Forms
    if (handoff) {
      const photoBase64 = extractFirstPhoto(messages);
      await sendLeadEmail(handoff, messages, visibleText, photoBase64);
    }

    return new Response(
      JSON.stringify({ message: visibleText, handoff, session_id }),
      { headers: corsHeaders },
    );
  } catch (err) {
    console.error("Handler error:", err);
    return new Response(JSON.stringify({ error: "internal error" }), {
      status: 500,
      headers: corsHeaders,
    });
  }
}

async function sendLeadEmail(
  handoff: any,
  messages: any[],
  finalReply: string,
  photoBase64: string | null,
) {
  const web3formsKey = Deno.env.get("WEB3FORMS_KEY");
  if (!web3formsKey) {
    console.warn("WEB3FORMS_KEY not set, lead not sent");
    return;
  }

  const transcript = formatTranscript([...messages, {
    role: "assistant",
    content: finalReply,
  }]);
  const urgencyTag = handoff.urgency ? handoff.urgency.toUpperCase() : "N/A";
  const isInstall = handoff.job_type === "install";
  // Install leads are the brokered / higher-ticket path — flag them so they
  // stand out in the inbox from routine repair leads.
  const subject = isInstall
    ? `INSTALL QUOTE (brokered) — ${handoff.name || "Unknown"} — ${
      handoff.location || ""
    }`
    : `New lead — ${
      (handoff.job_type || "inquiry").toUpperCase()
    } — ${urgencyTag} — ${handoff.name || "Unknown"}`;

  const message = `NEW LEAD — ${(handoff.job_type || "inquiry").toUpperCase()}
${isInstall ? "🔨  INSTALL INQUIRY — brokered / quote path\n" : ""}${handoff.in_service_area === false ? "⚠️  OUTSIDE USUAL SERVICE AREA\n" : ""}
Name:     ${handoff.name || "—"}
Phone:    ${handoff.phone || "—"}
Email:    ${handoff.email || "—"}
Location: ${handoff.location || "—"}
Urgency:  ${handoff.urgency || "n/a"}
Callback: ${handoff.callback_window || "anytime"}

WHAT THEY NEED:
${handoff.summary || ""}

${
    handoff.photo_provided
      ? `PHOTO: ${
        photoBase64
          ? "provided (see attached or transcript)"
          : "described but not uploaded"
      }\nAI READ: ${handoff.photo_analysis || "n/a"}`
      : "PHOTO: none provided"
  }

SUGGESTED NEXT STEP:
${handoff.suggested_next_step || "—"}

FULL TRANSCRIPT:
${transcript}

—
Sent by DoorBot. La Crosse Garage Doors — (608) 616-9413.`;

  const formData = new FormData();
  formData.append("access_key", web3formsKey);
  formData.append("subject", subject);
  formData.append("from_name", "DoorBot");
  formData.append("message", message);
  formData.append("name", handoff.name || "DoorBot Lead");
  formData.append("phone", handoff.phone || "");
  formData.append("email", handoff.email || "noreply@lacrossegaragedoors.com");

  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      body: formData,
    });
    const result = await res.json();
    if (!result.success) {
      console.error("Web3Forms failure:", result);
    }
  } catch (err) {
    console.error("Web3Forms error:", err);
  }
}

function formatTranscript(messages: any[]): string {
  return messages
    .map((m) => {
      const role = m.role === "assistant" ? "BOT" : "HOMEOWNER";
      let text = "";
      if (typeof m.content === "string") {
        text = m.content;
      } else if (Array.isArray(m.content)) {
        const textParts = m.content.filter((b: any) => b.type === "text").map((
          b: any,
        ) => b.text).join(" ");
        const hasPhoto = m.content.some((b: any) => b.type === "image");
        text = textParts + (hasPhoto ? " [+ photo]" : "");
      }
      return `${role}: ${text}`;
    })
    .join("\n\n");
}

function extractFirstPhoto(messages: any[]): string | null {
  for (const m of messages) {
    if (Array.isArray(m.content)) {
      for (const block of m.content) {
        if (block.type === "image" && block.source?.data) {
          return block.source.data;
        }
      }
    }
  }
  return null;
}
