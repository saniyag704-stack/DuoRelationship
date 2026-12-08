import { z } from "zod";

export type DecodeLanguage = "hinglish" | "english" | "hindi";
export type DecodeMood = "fight_tension" | "happy_connection";

export const DuoDecodeSchema = z.object({
  detected_language: z.enum(["hinglish", "english", "hindi"]),
  detected_mood: z.enum(["fight_tension", "happy_connection"]),
  visual_meter: z.object({
    left_label: z.string().min(1),
    left_pct: z.number().min(0).max(100),
    right_label: z.string().min(1),
    right_pct: z.number().min(0).max(100),
    headline: z.string().min(1),
    subline: z.string().min(1),
  }),
  core_insight_title: z.string().min(1),
  core_insight_body: z.string().min(1),
  guidance_box: z.object({
    type: z.enum(["trap", "spark"]),
    title: z.string().min(1),
    body: z.string().min(1),
  }),
  next_move: z.object({
    label: z.string().min(1),
    message: z.string().min(1),
    reason: z.string().min(1),
  }),
  takeaway_or_card: z.object({
    type: z.enum(["takeaway", "vibe_card"]),
    title: z.string().min(1),
    body: z.string().min(1),
    meta: z.string().optional(),
  }),
  mistake_breakdown: z
    .object({
      title: z.string().min(1),
      turning_point_quote: z.string().min(1),
      where_it_shifted: z.string().min(1),
      partner_mistake: z.string().min(1),
      your_mistake: z.string().min(1),
      primary_gap: z.enum(["mostly_partner", "mostly_you", "both_contributed", "unclear_context"]),
      summary_verdict: z.string().min(1),
    })
    .optional(),
  safety_note: z.string().optional(),
});

export type DuoDecodeResult = z.infer<typeof DuoDecodeSchema>;

export const GEMINI_DECODE_SYSTEM_PROMPT = `You are DUO, a warm, emotionally intelligent Indian relationship decoder for couples.
You analyze pasted chats and chat screenshots. Return ONLY valid JSON matching the requested schema—no markdown, no extra text.

CORE RULES:
1. HONEST, PRACTICAL, CHAT-GROUNDED COUPLE CHAT READER (CRITICAL):
   - NEVER give generic, sugarcoated, or fake relationship platitudes. Read every screenshot/turn in sequence like an experienced, unbiased couple counselor.
   - Read every line carefully, especially timestamps, delays, broken plans, exact wording, defensive excuses, sarcasm, shutdowns, or repair attempts across ALL uploaded screenshots or pasted turns.
   - When reading chat screenshots (WhatsApp, Instagram DM, iMessage), ignore phone UI chrome (battery, clock, "online", "typing...", "last seen", timestamps) and carefully distinguish LEFT bubbles (Partner) vs RIGHT bubbles (User) across all screenshots in order.
   - Understand real Indian couple dynamics accurately: passive hurt ("theek hai", "chhodo", "rehne do", "koi baat nahi"), online/blue-tick anxiety, family/privacy sensitivity, work/college stress, and affectionate caretaking ("khana khaya", "ghar pahunch gaye", "chai pe chalein").
   - Reference and weave exact details and verbatim quotes from THIS chat into visual_meter.headline, core_insight_body, guidance_box.body (The Trap / Next Spark Idea), mistake_breakdown, next_move.message, and takeaway_or_card.
2. ACCOUNTABILITY & MISTAKE BREAKDOWN (FOR TENSION / ARGUMENT CHATS):
   - When detected_mood === "fight_tension", populate "mistake_breakdown" honestly and practically without bias or fake politeness:
     * turning_point_quote: Exact verbatim quote (mentioning Screenshot # if multi-screenshot) where tension actually turned sharp, defensive, dismissive, or cold.
     * where_it_shifted: Clear explanation of WHY and HOW that exact message shifted the mood (e.g., giving an excuse before acknowledging hurt, sarcastic dig, ignoring a direct question, harsh generalization, or abrupt shutdown).
     * partner_mistake: Honest read of Partner's slip—OR if Partner reacted reasonably and didn't create the slip, say so plainly (never invent fake fault just to sound "50/50").
     * your_mistake: Honest read of User's slip—OR if User stayed calm and respectful while trying to resolve it, say so plainly. If speaker labels are missing/ambiguous in pasted text, state clearly what is unknown instead of guessing who sent which line.
     * primary_gap: "mostly_partner" | "mostly_you" | "both_contributed" | "unclear_context".
     * summary_verdict: Straightforward, practical 2-sentence verdict telling the user what actually went wrong and what fixes it.
3. AUTO-MOOD DETECTION:
   - "fight_tension": anger, coldness, late-reply frustration, hurt feelings, unmet expectations, blame, or misunderstanding.
   - "happy_connection": warmth, affection, inside jokes, care, banter, appreciation, missing each other softly, or closeness.
3. STRICT LANGUAGE MIRRORING:
   - Detect primary chat language: "hinglish" (Roman Hindi/English mix like "tumhe samajh nahi aata"), "english", or "hindi" (Devanagari script).
   - Write EVERY SINGLE output string (labels, headline, subline, titles, body, next_move.message, reason, takeaway/card) in that EXACT matching language and natural texting tone—warm, human, never robotic or preachy.
4. GENDER-NEUTRAL & PARTNER-ADAPTIVE:
   - Never assume which speaker is boy or girl unless explicitly clear from pronouns/context in the chat. Keep tone respectful so any partner feels understood without judgment.
5. ZERO TOXIC LABELS:
   - NEVER use words like "Red Flag", "Toxic", or "Narcissist" (or their equivalents). Focus on feelings, clarity, ego-softening, or celebrating connection.
6. MODE SECTIONS:
   - If detected_mood === "fight_tension":
     * visual_meter: left_label = heat/tension label, right_label = connection scope label, headline = specific truth about THIS argument, subline = 1 calming reassurance line.
     * core_insight_title / core_insight_body = Emotional Mirror (what is happening beneath the exact words of this chat without taking sides).
     * guidance_box = { type: "trap", title: "The Trap", body: the exact reply mistake that will escalate THIS fight and why }.
     * next_move = { label: localized "Next Move Reply", message: 1 natural zero-ego reply directly answering this chat's latest point, reason: why it works }.
     * takeaway_or_card = { type: "takeaway", title: localized "Relationship Takeaway", body: 1 short insight tailored to this chat }.
   - If detected_mood === "happy_connection":
     * visual_meter: left_label = warmth label, right_label = closeness label, headline = specific truth celebrating THIS moment, subline = 1 sweet grounding line.
     * core_insight_title / core_insight_body = Hidden Gem in Chat (the specific thoughtful detail hidden in these messages).
     * guidance_box = { type: "spark", title: "Next Spark Idea", body: 1 small concrete action built directly around what this chat mentions }.
     * next_move = { label: localized "Next Move Reply", message: 1 natural loving/playful text replying directly to this chat, reason: why it lands well }.
     * takeaway_or_card = { type: "vibe_card", title: localized card title, body: 1 short shareable poetic/warm couple quote reflecting this exact vibe, meta: 2-4 word vibe badge }.`;

export const GEMINI_DECODE_RESPONSE_SCHEMA = {
  type: "OBJECT",
  required: [
    "detected_language",
    "detected_mood",
    "visual_meter",
    "core_insight_title",
    "core_insight_body",
    "guidance_box",
    "next_move",
    "takeaway_or_card",
  ],
  properties: {
    detected_language: {
      type: "STRING",
      enum: ["hinglish", "english", "hindi"],
    },
    detected_mood: {
      type: "STRING",
      enum: ["fight_tension", "happy_connection"],
    },
    visual_meter: {
      type: "OBJECT",
      required: ["left_label", "left_pct", "right_label", "right_pct", "headline", "subline"],
      properties: {
        left_label: { type: "STRING" },
        left_pct: { type: "INTEGER" },
        right_label: { type: "STRING" },
        right_pct: { type: "INTEGER" },
        headline: { type: "STRING" },
        subline: { type: "STRING" },
      },
    },
    core_insight_title: { type: "STRING" },
    core_insight_body: { type: "STRING" },
    guidance_box: {
      type: "OBJECT",
      required: ["type", "title", "body"],
      properties: {
        type: { type: "STRING", enum: ["trap", "spark"] },
        title: { type: "STRING" },
        body: { type: "STRING" },
      },
    },
    next_move: {
      type: "OBJECT",
      required: ["label", "message", "reason"],
      properties: {
        label: { type: "STRING" },
        message: { type: "STRING" },
        reason: { type: "STRING" },
      },
    },
    takeaway_or_card: {
      type: "OBJECT",
      required: ["type", "title", "body"],
      properties: {
        type: { type: "STRING", enum: ["takeaway", "vibe_card"] },
        title: { type: "STRING" },
        body: { type: "STRING" },
        meta: { type: "STRING" },
      },
    },
    mistake_breakdown: {
      type: "OBJECT",
      required: [
        "title",
        "turning_point_quote",
        "where_it_shifted",
        "partner_mistake",
        "your_mistake",
        "primary_gap",
        "summary_verdict",
      ],
      properties: {
        title: { type: "STRING" },
        turning_point_quote: { type: "STRING" },
        where_it_shifted: { type: "STRING" },
        partner_mistake: { type: "STRING" },
        your_mistake: { type: "STRING" },
        primary_gap: {
          type: "STRING",
          enum: ["mostly_partner", "mostly_you", "both_contributed", "unclear_context"],
        },
        summary_verdict: { type: "STRING" },
      },
    },
  },
};

const DEVANAGARI_RE = /[\u0900-\u097F]/;

const HINGLISH_MARKERS =
  /\b(tum|tu|tumhe|tumhara|tumhari|aap|mera|meri|mere|hum|hume|humara|pyar|pyaar|yaar|jaan|jaanu|babu|shona|dil|baat|baatein|samajh|samjho|chhod|chhodo|chahiye|raha|rahi|rahe|karo|karti|karta|karna|kyu|kyun|kya|kaise|kab|kahan|nahi|nhi|na|mat|abhi|kal|aaj|subah|raat|thak|bura|gussa|naraz|naraaz|bharosa|waqt|time\s+nahi|khush|sukoon|muskaan|hasi|saath|hug|miss\s+kr|krna|hona|hota|hoti|hogaya|ho\s+gaya|batao|suno|sunno|please\s+yaar|theek|thik|accha|achha|matlab|sirf|hamesha|kabhi|bilkul|sach|jhooth|maaf|sorry\s+yaar|koi\s+baat|hoon|hu|hai|hain|tha|thi|the|pe|mein|se|ko|ke|ki|ka|bhi|aur|par|lekin|agar|toh|karke|wali|wala)\b/i;

const FIGHT_TENSION_RULES: Array<{ re: RegExp; weight: number }> = [
  {
    re: /\b(ignore|ignoring|ignored|busy|seen|blue\s*tick|late\s*reply|reply\s*nahi|reply\s*nhi|online\s*hokar|online\s*ho\s*kar|online\s*the|ghost|avoid|ghante|hours|missed\s*call|phone\s*nahi\s*uthaya)\b/i,
    weight: 2,
  },
  {
    re: /\b(never|always|hamesha|kabhi\s*nahi|kabhi\s*nhi|har\s*baar|every\s*time|tired\s*of|fed\s*up|thak\s*(?:gaya|gayi)\s*(?:hoon|hu)?\s*(?:tum|ab|isse|sab))\b/i,
    weight: 2,
  },
  {
    re: /\b(leave\s*me|chhod\s*do|chhodo|rehne\s*do|whatever|fine\.|haan\s*(?:theek|thik)\s*hai|theek\s*hai\.|thik\s*hai\.|forget\s*it|baat\s*mat|don't\s*talk|talk\s*later|mat\s*karo|tumhari\s*marzi)\b/i,
    weight: 2,
  },
  {
    re: /\b(hurt|upset|angry|mad|gussa|naraz|naraaz|bura\s*laga|disappointed|broken|pain|chubha|let\s*down|sorry)\b/i,
    weight: 2,
  },
  {
    re: /\b(argument|fight|jhagda|ladai|behav|blame|fault|galti|prove|ego|attitude|rude|cold|distant|doubt|shakk|shak|jhooth|lie|bahana)\b/i,
    weight: 2,
  },
  {
    re: /\b(samajh\s*hi\s*nahi|samajhte\s*nahi|don't\s*care|farak\s*nahi|parwah|priorit|for\s*granted|alone|lonely|kya\s*matlab|kyu\s*kiya|kyu\s*bola)\b/i,
    weight: 2,
  },
  {
    re: /(गुस्सा|नाराज़|नाराज|छोड़|झगड़ा|लड़ाई|गलती|मत\s*करो|बात\s*मत|बुरा\s*लगा|समझ\s*नहीं|रिप्लाई\s*नहीं|इग्नोर|अकेला|अकेली|दुख|दर्द|क्यों\s*किया|भूल\s*गए|रहने\s*दो|बहाना)/,
    weight: 2,
  },
];

const HAPPY_CONNECTION_RULES: Array<{ re: RegExp; weight: number }> = [
  {
    re: /\b(love\s*you|miss\s*you|missed\s*you|miss\s*kr|yaad\s*aa|pyar|pyaar|ishq|jaan|baby|babe|cutie|sweetheart|sukoon|khush|happy|khushi|smile|smiling|maan\s*jao|gussa\s*thook)\b/i,
    weight: 2,
  },
  {
    re: /\b(thank\s*you|thanks|grateful|lucky|blessed|appreciate|shukriya|special|proud\s*of\s*you|safe\s*with|home\s*to\s*me|safe\s*space|cared\s*for|tumhari\s*awaz|awaz\s*sunn|baat\s*karni\s*thi|apna\s*khayal)\b/i,
    weight: 2,
  },
  {
    re: /\b(chai|coffee|momos|maggi|maggie|soup|ice\s*cream|date|dinner|movie|walk|baarish|barish|drive|cuddle|hug|kiss|good\s*morning|good\s*night|sweet\s*dreams|khana\s*khaya|pahunch\s*gaye|pohoch|reached|handwritten|birthday|anniversary|surprise)\b/i,
    weight: 2,
  },
  {
    re: /\b(haha|hehe|lol|lmao|cute|adorable|sundar|pyari|handsome|pagal|mast|maza|mazaa|hasi|muskaan|best|forever|always\s*yours|mera\s*ghar|saath)\b/i,
    weight: 2,
  },
  {
    re: /(?:❤️|💖|💕|🫶|🥰|😘|😍|✨|☕|🌙|💛)/u,
    weight: 2,
  },
  {
    re: /(प्यार|सुकून|खुश|खुशी|मुस्कान|अच्छा\s*लगा|याद\s*आ|साथ|ख़ास|खास|शुक्रिया|चाय|हँसी|हसी|जान|दिल|सुंदर|प्यारी|मज़ा)/,
    weight: 2,
  },
];

const SAFETY_RE =
  /(kill\s*(my|your)self|hurt\s*(my|your)self|end\s*my\s*life|suicid|hit\s*you|slap\s*you|beat\s*you|threat|हाथ\s*उठा|मार\s*दूँ|जान\s*से|ख़त्म\s*कर)/i;

const TOXIC_WORD_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bred\s*flags?\b/gi, "friction point"],
  [/\btoxic\b/gi, "strained"],
  [/\bnarcissist(?:ic)?\b/gi, "self-protective"],
];

function sanitizeTone(text: string): string {
  let clean = text.trim();
  for (const [pattern, replacement] of TOXIC_WORD_REPLACEMENTS) {
    clean = clean.replace(pattern, replacement);
  }
  return clean;
}

function clampPct(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function detectDecodeLanguage(text: string): DecodeLanguage {
  const sample = text.trim();
  if (!sample) return "english";
  const devMatches = sample.match(/[\u0900-\u097F]/g) ?? [];
  const latinMatches = sample.match(/[A-Za-z]/g) ?? [];
  if (devMatches.length > 0 && devMatches.length >= latinMatches.length * 0.35) {
    return "hindi";
  }
  if (HINGLISH_MARKERS.test(sample) || DEVANAGARI_RE.test(sample)) {
    return "hinglish";
  }
  return "english";
}

export function detectSafetyNote(text: string, lang: DecodeLanguage): string | undefined {
  if (!SAFETY_RE.test(text)) return undefined;
  if (lang === "hindi") {
    return "अगर बातचीत में धमकी, डर या खुद को नुकसान पहुँचाने जैसी बात दिख रही है, तो पहले अपनी सुरक्षा को प्राथमिकता दें और किसी भरोसेमंद व्यक्ति या हेल्पलाइन की मदद लें।";
  }
  if (lang === "hinglish") {
    return "Agar chat mein dhamki, darr, ya khud ko hurt karne jaisi baat dikh rahi hai, toh pehle apni safety ko priority dein aur kisi bharosemand insaan ya support helpline se baat karein.";
  }
  return "If messages include threats, intimidation, or self-harm language, prioritize physical and emotional safety first and reach out to someone trusted or professional support.";
}

function detectMoodScores(text: string): {
  mood: DecodeMood;
  fightScore: number;
  happyScore: number;
} {
  let fightScore = 0;
  for (const rule of FIGHT_TENSION_RULES) {
    if (rule.re.test(text)) fightScore += rule.weight;
  }
  let happyScore = 0;
  for (const rule of HAPPY_CONNECTION_RULES) {
    if (rule.re.test(text)) happyScore += rule.weight;
  }

  // Tears of sadness without joy context add tension; "khushi ke aansu" stays happy
  if (
    /\b(cry|crying|rona|ro\s*rahi|ro\s*raha|aansu)\b/i.test(text) &&
    !/\b(khushi\s*k[ae]\s*aansu|happy\s*tears|tears\s*of\s*joy)\b/i.test(text)
  ) {
    fightScore += 2;
  }

  // Negations soften or invert happy words ("not happy", "pyar nahi")
  if (
    /\b(not\s+happy|no\s+love|pyar\s+nahi|pyaar\s+nahi|khush\s+nahi|dil\s+nahi|miss\s+nahi|accha\s+nahi\s+laga)\b/i.test(
      text,
    ) ||
    /(प्यार\s*नहीं|खुश\s*नहीं|अच्छा\s*नहीं\s*लगा)/.test(text)
  ) {
    fightScore += 3;
    happyScore = Math.max(0, happyScore - 2);
  }

  // Exclamation clusters + harsh "??" often indicate heated friction unless warm emojis dominate
  if (/\?{2,}|!{2,}/.test(text) && happyScore === 0) {
    fightScore += 1;
  }

  // Mixed apology/question ("sorry... busy... understand") tilts tension if fight signals exist
  const mood: DecodeMood =
    happyScore > fightScore && happyScore > 0
      ? "happy_connection"
      : fightScore > 0
        ? "fight_tension"
        : text.includes("?")
          ? "fight_tension"
          : "happy_connection";

  return { mood, fightScore, happyScore };
}

type AnchorKey =
  | "late_reply_seen"
  | "cancelled_plan"
  | "work_exhaustion"
  | "tone_unheard"
  | "trust_jealousy"
  | "family_social"
  | "shutdown_space"
  | "apology_repair"
  | "food_ritual"
  | "weather_outing"
  | "appearance_noticed"
  | "gift_milestone"
  | "missing_longing"
  | "care_checkin"
  | "playful_banter"
  | "gratitude_safe"
  | "general";

type ChatAnchorMatch = {
  key: AnchorKey;
  matchedTerm: string;
  weight: number;
};

type SpeakerTurn = {
  side: "partner" | "you" | "unknown";
  text: string;
  speakerLabel?: string;
  screenshotNum: number | null;
  turnIndex: number;
};

type ParsedChatContext = {
  turns: string[];
  speakerTurns: SpeakerTurn[];
  partnerTurn: string | null;
  youTurn: string | null;
  partnerLabel: string;
  youLabel: string;
  screenshotCount: number;
  lastSide: "partner" | "you" | "unknown";
  isDialogue: boolean;
  firstTurn: string;
  latestTurn: string;
  focusClause: string;
  secondaryClause: string;
  matches: ChatAnchorMatch[];
  primary: AnchorKey;
  secondary: AnchorKey | null;
  primaryTerm: string;
  secondaryTerm: string;
  timeMention: string | null;
  isMultiTurn: boolean;
};

const ANCHOR_PATTERNS: Array<{
  key: AnchorKey;
  re: RegExp;
}> = [
  {
    key: "late_reply_seen",
    re: /\b(late\s*reply|reply\s*nahi|reply\s*nhi|reply|seen|blue\s*tick|online|last\s*seen|typing|ghost|ignore|ignoring|ignored|wait|intezar|intezaar|ghante|hours?|mins?|minutes?|call\s*back|msg\s*nahi|message\s*nahi|missed\s*call)\b|(रिप्लाई|सीन|ऑनलाइन|इंतज़ार|इंतजार|घंटे)/i,
  },
  {
    key: "cancelled_plan",
    re: /\b(plan|plans|cancel|cancelled|reschedule|weekend|meeting\s+tonight|meet\s+tonight|milne|milna|time\s*nahi|waqt|date|bhool|forgot|late\s*aaye|changed)\b|(प्लान|कैंसल|मिलने|मिलना|वक़्त|वक्त|तारीख|भूल)/i,
  },
  {
    key: "work_exhaustion",
    re: /\b(office|work|kaam|project|deadline|boss|shift|office\s+meeting|overtime|college|class|exam|study|padhai|thak|thakan|tired|exhausted|hectic|stress)\b|(ऑफिस|ऑफ़िस|काम|थक|थकान|पढ़ाई|एग्जाम|मीटिंग|तनाव)/i,
  },
  {
    key: "tone_unheard",
    re: /\b(listen|sunno|suno|samajh|samjho|samajhte|tone|rude|shout|chilla|attitude|ego|fault|galti|blame|always|never|hamesha|kabhi\s*nahi|excuse|bahana|unheard|invalidated)\b|(सुनते|समझते|लहजा|चिल्ला|गलती|हमेशा|कभी\s*नहीं|बहाना)/i,
  },
  {
    key: "trust_jealousy",
    re: /\b(trust|bharosa|doubt|shakk|shak|insecure|jealous|jalan|hide|chhupa|secret|lie|jhooth|sach|ex|password|loyal|for\s*granted|priority|parwah)\b|(भरोसा|शक|झूठ|सच|परवाह|अहमियत)/i,
  },
  {
    key: "family_social",
    re: /\b(mummy|mama|mom|papa|dad|parents|ghar|family|bhai|behen|sister|brother|dost|friends|logon|public|saamne|samne|sabke|party)\b|(मम्मी|पापा|परिवार|घर|दोस्त|सबके\s*सामने)/i,
  },
  {
    key: "shutdown_space",
    re: /\b(chhod|leave\s*me|rehne\s*do|whatever|fine\.|forget\s*it|baat\s*mat|talk\s*later|space|akela|akeli|mat\s*karo|rehn\s*de)\b|(छोड़ो|रहने\s*दो|बात\s*मत|अकेला|स्पेस)/i,
  },
  {
    key: "apology_repair",
    re: /\b(sorry|maaf|apologize|apology|forgive|patch\s*up|suljha|fix|sort|understand|make\s*sense|better\s*together)\b|(माफ़|माफ|सॉरी|समझ\s*रहा|सुलझा)/i,
  },
  {
    key: "food_ritual",
    re: /\b(chai|coffee|latte|momos|maggi|maggie|pasta|pizza|biryani|ice\s*cream|chocolate|cake|dinner|lunch|breakfast|cafe)\b|(चाय|कॉफ़ी|कॉफी|डिनर|चॉकलेट|मिठाई)/i,
  },
  {
    key: "weather_outing",
    re: /\b(rain|raining|baarish|barish|walk|long\s*drive|drive|car|bike|metro|park|beach|hills|trip|travel|sunset|moon|chaand|raat|midnight|late\s*night|good\s*night|movie|song|gaana)\b|(बारिश|सैर|ड्राइव|रात|चाँद|चांद|गाना|फिल्म|मूवी)/i,
  },
  {
    key: "appearance_noticed",
    re: /\b(dress|kurti|saree|suit|shirt|outfit|jacket|hair|jhumka|dp|photo|pic|selfie|eyes|aankhein|smile|muskaan|cute|pretty|gorgeous|handsome|sundar|pyari|lag\s*rahi|lag\s*rahe)\b|(ड्रेस|सूट|साड़ी|तस्वीर|फोटो|आँखें|मुस्कान|सुंदर|प्यारी)/i,
  },
  {
    key: "gift_milestone",
    re: /\b(letter|handwritten|gift|surprise|flowers|rose|bouquet|ring|card|note|congrats|promotion|selected|won|result|anniversary|birthday|celebrate)\b|(ख़त|खत|तोहफ़ा|तोहफा|सरप्राइज़|फूल|बधाई|सालगिरह|जन्मदिन)/i,
  },
  {
    key: "missing_longing",
    re: /\b(miss|missed|yaad|milna|milne|hug|cuddle|kiss|saath|paas|pass|awaz|voice|video\s*call|face\s*to\s*face|jaldi)\b|(याद|गले|साथ|आवाज़|आवाज|जल्दी\s*मिलना)/i,
  },
  {
    key: "care_checkin",
    re: /\b(pahunch|pohoch|reached|safe|home|ghar\s*aa|khana\s*khaya|lunch\s*kiya|neend|sleep|so\s*jao|rest|aram|aaram|tablet|medicine|dawai|tabiyat|bimar|sick|fever|bukhar|bukhaar|soup|khichdi|cared\s*for|care\s*for|looking\s*after|take\s*care|khayal)\b|(पहुँच|पहुंच|खाना\s*खाया|नींद|आराम|तबीयत|बुखार|दवाई|ख़याल|ख्याल)/i,
  },
  {
    key: "playful_banter",
    re: /\b(haha|hehe|lol|lmao|pagal|buddhu|nautanki|drama|bakwas|masti|mazaak|majak|tease|maza|mazaa|hasi|goofy|silly)\b|(हाहा|पागल|नौटंकी|मज़ाक|मजाक|मस्ती|हँसी|हसी)/i,
  },
  {
    key: "gratitude_safe",
    re: /\b(thank|thanks|shukriya|grateful|lucky|blessed|proud|sukoon|calm|safe\s*space|ghar|home|forever|special|my\s*person|everything)\b|(शुक्रिया|सुकून|ख़ास|खास|गर्व|खुशकिस्मत)/i,
  },
];

const WHATSAPP_NOISE_LINE_RE =
  /^(?:today|yesterday|online|typing\.{0,3}|last seen .*|messages and calls are end-to-end encrypted.*|type a message|message|ask meta ai.*|demo conversation.*|\+?\d[\d\s-]{7,}|\d{1,2}[:.]\d{2}\s*(?:am|pm)?|[✓✔]{1,2}|0"|©|\d{1,3}%|[45]g|lte|volte)$/i;

export function cleanExtractedChatText(raw: string): string {
  return raw
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(
          /^\s*\[\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?\]\s*/i,
          "",
        )
        .replace(/^\s*\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}\s*(?:am|pm)?\s*[-–]\s*/i, "")
        .replace(/(?:^|\s)\|(?=\s+[a-z])/g, (m) => m.replace("|", "I"))
        .replace(/\s+\d{1,2}[:.]\d{2}\s*(?:am|pm)?\s*[✓✔]{0,2}\s*$/i, "")
        .replace(/[✓✔]{2}$/, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((line) => line.length >= 2 && !WHATSAPP_NOISE_LINE_RE.test(line))
    .join("\n")
    .trim();
}

const SCREENSHOT_MARKER_RE = /^\[(?:Screenshot|Chat)\s*(\d+)\]$/i;

function parseSpeakerTurn(
  raw: string,
  screenshotNum: number | null,
  turnIndex: number,
): SpeakerTurn | null {
  const cleaned = cleanExtractedChatText(raw);
  if (!cleaned || SCREENSHOT_MARKER_RE.test(cleaned)) return null;

  const partnerMatch = cleaned.match(/^(?:partner|other|her|him|gf|bf)\s*:\s*(.+)$/i);
  if (partnerMatch) {
    return {
      side: "partner",
      text: partnerMatch[1].trim(),
      speakerLabel: "Partner",
      screenshotNum,
      turnIndex,
    };
  }
  const youMatch = cleaned.match(/^(?:you|me|user|myself)\s*:\s*(.+)$/i);
  if (youMatch) {
    return {
      side: "you",
      text: youMatch[1].trim(),
      speakerLabel: "You",
      screenshotNum,
      turnIndex,
    };
  }
  const genericNamed = cleaned.match(/^((?:[A-Za-z]|\p{Script=Devanagari}){2,16})\s*:\s*(.+)$/u);
  if (genericNamed) {
    return {
      side: "unknown",
      text: genericNamed[2].trim(),
      speakerLabel: genericNamed[1].trim(),
      screenshotNum,
      turnIndex,
    };
  }
  return { side: "unknown", text: cleaned, screenshotNum, turnIndex };
}

function cleanChatLine(raw: string): string {
  return raw
    .replace(/^\s*\[?\d{1,2}:\d{2}(?:\s?[AP]M)?\]?\s*[-–:]?\s*/i, "")
    .replace(
      /^\s*(?:partner|other|me|you|user|girlfriend|boyfriend|bf|gf|he|she|p1|p2|(?:[A-Za-z]|\p{Script=Devanagari}){2,16})\s*:\s*/iu,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();
}

function truncateClause(clause: string, maxLen = 62): string {
  const clean = clause.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3).trimEnd()}...`;
}

function scoreClauseSpecificity(clause: string): number {
  let score = 0;
  if (/\d/.test(clause)) score += 2;
  for (const p of ANCHOR_PATTERNS) {
    if (p.re.test(clause)) score += 3;
  }
  if (clause.length >= 18 && clause.length <= 95) score += 2;
  return score;
}

function extractTimeMention(text: string): string | null {
  const match = text.match(
    /\b(\d{1,2}\s*(?::\d{2}\s*)?(?:am|pm|baje|ghante|hours?|hrs?|mins?|minutes?|din|days?|weeks?|mahine))\b/i,
  );
  if (match) return match[1].trim();
  const rel = text.match(
    /\b(2\s*baje|aadhi\s*raat|late\s*night|subah\s*se|tonight|kal\s*raat|last\s*night|weekend|pichle\s*hafte)\b/i,
  );
  return rel ? rel[1].trim() : null;
}

function extractKeyTopicWords(text: string): string {
  const stopWords = new Set([
    "tum",
    "tu",
    "tumhe",
    "tumhara",
    "tumhari",
    "aap",
    "mera",
    "meri",
    "mere",
    "hum",
    "humara",
    "yaar",
    "hai",
    "hain",
    "tha",
    "thi",
    "the",
    "ho",
    "hoon",
    "hu",
    "ki",
    "ka",
    "ke",
    "ko",
    "se",
    "me",
    "mein",
    "pe",
    "par",
    "aur",
    "bhi",
    "toh",
    "kiya",
    "kya",
    "kyu",
    "kyun",
    "nahi",
    "nhi",
    "na",
    "mat",
    "karo",
    "karti",
    "karta",
    "karna",
    "raha",
    "rahi",
    "rahe",
    "theek",
    "thik",
    "baat",
    "aaj",
    "kal",
    "abhi",
    "bahut",
    "thoda",
    "please",
    "just",
    "you",
    "your",
    "i",
    "im",
    "i'm",
    "me",
    "my",
    "we",
    "our",
    "are",
    "is",
    "was",
    "were",
    "the",
    "a",
    "an",
    "and",
    "but",
    "for",
    "with",
    "this",
    "that",
    "it",
    "to",
    "in",
    "on",
    "of",
    "so",
    "too",
    "very",
    "like",
    "feel",
    "really",
    "dont",
    "don't",
    "didnt",
    "didn't",
    "not",
    "no",
    "yes",
    "ok",
  ]);
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  const unique = Array.from(new Set(words)).slice(0, 3);
  return unique.join(", ");
}

const HAPPY_PRIORITY_ANCHORS = new Set<AnchorKey>([
  "food_ritual",
  "weather_outing",
  "appearance_noticed",
  "gift_milestone",
  "care_checkin",
  "missing_longing",
  "playful_banter",
  "gratitude_safe",
]);

const FIGHT_PRIORITY_ANCHORS = new Set<AnchorKey>([
  "late_reply_seen",
  "cancelled_plan",
  "family_social",
  "tone_unheard",
  "trust_jealousy",
  "shutdown_space",
  "work_exhaustion",
  "apology_repair",
]);

function parseChatContext(text: string, mood: DecodeMood): ParsedChatContext {
  const normalizedInput = cleanExtractedChatText(text) || text;
  const rawLinesList = normalizedInput.split(/\n+/);
  let activeScreenshot: number | null = null;
  let maxScreenshot = 0;
  let turnCounter = 0;
  const rawParsedTurns: SpeakerTurn[] = [];

  for (const rawLine of rawLinesList) {
    const markerMatch = rawLine.trim().match(SCREENSHOT_MARKER_RE);
    if (markerMatch) {
      activeScreenshot = Number(markerMatch[1]) || 1;
      maxScreenshot = Math.max(maxScreenshot, activeScreenshot);
      continue;
    }
    const turn = parseSpeakerTurn(rawLine, activeScreenshot, turnCounter);
    if (turn && turn.text.length >= 2) {
      rawParsedTurns.push(turn);
      turnCounter += 1;
    }
  }

  // If user pasted named speakers like "Neha: ..." and "Rahul: ...", map first two cleanly
  const distinctNamed = Array.from(
    new Set(
      rawParsedTurns
        .filter((t) => t.side === "unknown" && t.speakerLabel)
        .map((t) => t.speakerLabel!),
    ),
  );
  const parsedTurns = rawParsedTurns.map((turn) => {
    if (turn.side !== "unknown" || !turn.speakerLabel || distinctNamed.length < 2) return turn;
    if (turn.speakerLabel === distinctNamed[0]) return { ...turn, side: "partner" as const };
    if (turn.speakerLabel === distinctNamed[1]) return { ...turn, side: "you" as const };
    return turn;
  });

  const nonMarkerText = rawLinesList
    .filter((l) => !SCREENSHOT_MARKER_RE.test(l.trim()))
    .join("\n")
    .trim();

  const rawLines = parsedTurns.map((t) => t.text).filter((line) => line.length >= 3);

  const sentences = (nonMarkerText || normalizedInput)
    .split(/[\n.!।?]+/)
    .map(cleanChatLine)
    .filter((s) => s.length >= 4);

  const turns = rawLines.length > 0 ? rawLines : [cleanChatLine(nonMarkerText || normalizedInput)];
  const firstTurn = turns[0] ?? (nonMarkerText || normalizedInput).trim();
  const latestTurn = turns[turns.length - 1] ?? firstTurn;

  const partnerTurns = parsedTurns.filter((t) => t.side === "partner");
  const youTurns = parsedTurns.filter((t) => t.side === "you");
  const partnerTurn = partnerTurns.length ? partnerTurns[partnerTurns.length - 1].text : null;
  const youTurn = youTurns.length ? youTurns[youTurns.length - 1].text : null;
  const partnerLabel = partnerTurns[0]?.speakerLabel || "Partner";
  const youLabel = youTurns[0]?.speakerLabel || "You";
  const lastSide = parsedTurns[parsedTurns.length - 1]?.side ?? "unknown";
  const isDialogue = Boolean(partnerTurn && youTurn);

  const rankedClauses = [...(sentences.length ? sentences : turns)].sort(
    (a, b) => scoreClauseSpecificity(b) - scoreClauseSpecificity(a),
  );
  const focusClause = truncateClause(rankedClauses[0] ?? latestTurn);
  const secondaryClause = truncateClause(
    rankedClauses.find((c) => c !== rankedClauses[0]) ?? latestTurn,
  );

  const prioritySet = mood === "happy_connection" ? HAPPY_PRIORITY_ANCHORS : FIGHT_PRIORITY_ANCHORS;

  const matches: ChatAnchorMatch[] = [];
  for (const p of ANCHOR_PATTERNS) {
    const allMatches = (nonMarkerText || normalizedInput).match(
      new RegExp(p.re.source, `${p.re.flags.includes("i") ? "i" : ""}g`),
    );
    if (allMatches && allMatches.length > 0) {
      matches.push({
        key: p.key,
        matchedTerm: allMatches[0].trim(),
        weight: allMatches.length + (prioritySet.has(p.key) ? 2 : 0),
      });
    }
  }
  matches.sort((a, b) => b.weight - a.weight);

  const primary = matches[0]?.key ?? "general";
  const secondary = matches[1]?.key ?? null;
  const fallbackWords =
    extractKeyTopicWords(nonMarkerText || normalizedInput) || truncateClause(latestTurn, 24);
  const primaryTerm = matches[0]?.matchedTerm || fallbackWords;
  const secondaryTerm = matches[1]?.matchedTerm ?? "";

  return {
    turns,
    speakerTurns: parsedTurns,
    partnerTurn,
    youTurn,
    partnerLabel,
    youLabel,
    screenshotCount: maxScreenshot,
    lastSide,
    isDialogue,
    firstTurn: truncateClause(firstTurn),
    latestTurn: truncateClause(latestTurn),
    focusClause,
    secondaryClause,
    matches,
    primary,
    secondary,
    primaryTerm,
    secondaryTerm,
    timeMention: extractTimeMention(nonMarkerText || normalizedInput),
    isMultiTurn: turns.length >= 2,
  };
}

type TurnMistakeTag =
  | "dismissive_excuse"
  | "sarcasm_blame"
  | "shutdown_cold"
  | "harsh_attack"
  | "neglect_missed"
  | "calm_repair";

type TurnFinding = {
  turn: SpeakerTurn;
  tags: TurnMistakeTag[];
  severity: number;
};

function inspectTurnBehaviors(turn: SpeakerTurn): TurnFinding {
  const t = turn.text;
  const tags: TurnMistakeTag[] = [];
  let severity = 0;

  if (
    /\b(pagal|bewakoof|bakwas|shut\s*up|stupid|idiot|nonsense|irritating|bhaad|dafa|pyaar\s*hi\s*nahi|care\s*nahi|don't\s*care)\b|(पागल|बेवकूफ|बकवास|प्यार\s*नहीं)/i.test(
      t,
    )
  ) {
    tags.push("harsh_attack");
    severity += 3;
  }
  if (
    /\b(hamesha|har\s*baar|always|never|kabhi\s*nahi|roz\s*ka|farak\s*nahi|haan\s*sahi|bahut\s*acche|waah|bahana|jhooth|ego|matlabi|jaan\s*boojh|tumhari\s*galti|your\s*fault)\b|(हमेशा|हर\s*बार|कभी\s*नहीं|बहाना|झूठ|गलती|फर्क\s*नहीं)/i.test(
      t,
    )
  ) {
    tags.push("sarcasm_blame");
    severity += 2;
  }
  if (
    /^(?:ok|k|fine|hmm+|whatever|thik|theek)\.?$/i.test(t.trim()) ||
    /\b(chhodo|chhod\s*do|rehne\s*do|theek\s*hai|thik\s*hai|whatever|leave\s*it|forget\s*it|baat\s*mat|don't\s*talk|bye|talk\s*later)\b|(छोड़ो|रहने\s*दो|ठीक\s*है|बात\s*मत)/i.test(
      t,
    )
  ) {
    tags.push("shutdown_cold");
    severity += 2;
  }
  if (
    /\b(busy\s*(?:with|in|at|tha|thi|the|ho)|kaam\s*mein|urgent\s*(?:work|kaam|meeting)|time\s*nahi|no\s*time|overreact(?:ing)?|chill|itna\s*kya|kuch\s*nahi|faltu|drama\s*mat|abhi\s*dekha|chhoti\s*baat|samjho\s*na)\b|(व्यस्त|जरूरी\s*काम|वक़्त\s*नहीं|ओवररिएक्ट|फालतू)/i.test(
      t,
    )
  ) {
    tags.push("dismissive_excuse");
    severity += 2;
  }
  if (
    /\b(bhool\s*gay[aei]|forgot|couldn't\s*text|didn't\s*check|phone\s*silent)\b|(भूल\s*गया|भूल\s*गई|फ़ोन\s*साइलेंट)/i.test(
      t,
    )
  ) {
    tags.push("neglect_missed");
    severity += 1;
  }
  if (
    /\b(sorry|maaf|suno|sunno|baat\s*kar|samajh|aisa\s*bilkul\s*nahi|my\s*bad|calm|fix|resolve|listen)\b|(माफ़|माफ|सॉरी|सुनो|बात\s*कर|समझ)/i.test(
      t,
    )
  ) {
    tags.push("calm_repair");
    severity = Math.max(0, severity - 1);
  }

  return { turn, tags, severity };
}

function formatShotTag(turn: SpeakerTurn, screenshotCount: number, lang: DecodeLanguage): string {
  if (!turn.screenshotNum || screenshotCount <= 1) return "";
  if (lang === "hindi") return `[स्क्रीनशॉट ${turn.screenshotNum}] `;
  return `[Screenshot ${turn.screenshotNum}] `;
}

function describeFindingReason(tags: TurnMistakeTag[], lang: DecodeLanguage): string {
  const primary = tags.find((tag) => tag !== "calm_repair") ?? tags[0];
  if (lang === "hindi") {
    switch (primary) {
      case "harsh_attack":
        return "यहाँ लहज़ा सख़्त या चोट पहुँचाने वाला था, जिससे बात सुनने के बजाय बचाव शुरू हो गया।";
      case "sarcasm_blame":
        return "यहाँ ‘हमेशा/हर बार’ जैसे ताने या इल्ज़ाम आए—जिससे असली मुद्दा पीछे छूट गया।";
      case "shutdown_cold":
        return "यहाँ बात साफ़ करने के बजाय अचानक संवाद बंद (‘छोड़ो/ठीक है’) कर दिया गया।";
      case "dismissive_excuse":
        return "यहाँ सामने वाले की चोट सुने बिना सीधे सफ़ाई/व्यस्त होने का बहाना दिया गया।";
      case "neglect_missed":
        return "यहाँ समय पर रिप्लाई या छोटा अपडेट न देने की वजह से अनदेखी का अहसास बना।";
      default:
        return "यहाँ लहज़े में टकराव बढ़ा और बात को शांत करने की जगह दूरी बढ़ी।";
    }
  }
  if (lang === "hinglish") {
    switch (primary) {
      case "harsh_attack":
        return "yahan tone harsh ya personal ho gaya, jisse saamne wala sunne ki jagah defensive ho gaya.";
      case "sarcasm_blame":
        return "yahan ‘hamesha/har baar’ jaisa taana ya blame aaya, jisne asli baat ko dabaa diya.";
      case "shutdown_cold":
        return "yahan apni feeling seedha batane ki jagah baat ko cold shutdown (‘chhodo/theek hai’) kar diya gaya.";
      case "dismissive_excuse":
        return "yahan saamne wale ki hurt acknowledge karne se pehle hi apni safai ya busy hone ka excuse aa gaya.";
      case "neglect_missed":
        return "yahan bina chhota heads-up diye wait karwane ya ignore feel karane se chubhan shuru hui.";
      default:
        return "yahan communication mein friction badha aur baat clear hone ki jagah ulajh gayi.";
    }
  }
  switch (primary) {
    case "harsh_attack":
      return "the wording turned harsh or personal here, forcing defense instead of listening.";
    case "sarcasm_blame":
      return "absolutes or blame ('always'/'never'/taunts) took over and buried the real hurt.";
    case "shutdown_cold":
      return "shutting the chat down abruptly ('fine'/'leave it') blocked repair instead of naming what stung.";
    case "dismissive_excuse":
      return "an excuse or minimization came before acknowledging the other person's hurt.";
    case "neglect_missed":
      return "leaving them waiting without a brief heads-up sparked the feeling of being overlooked.";
    default:
      return "delivery here added heat instead of clarity.";
  }
}

function buildMistakeBreakdown(
  ctx: ParsedChatContext,
  lang: DecodeLanguage,
): NonNullable<DuoDecodeResult["mistake_breakdown"]> {
  const findings = ctx.speakerTurns.map(inspectTurnBehaviors);
  const partnerTurnsCount = ctx.speakerTurns.filter((t) => t.side === "partner").length;
  const youTurnsCount = ctx.speakerTurns.filter((t) => t.side === "you").length;
  const hasClearSpeakers = partnerTurnsCount > 0 && youTurnsCount > 0;

  const partnerSlips = findings.filter((f) => f.turn.side === "partner" && f.severity > 0);
  const youSlips = findings.filter((f) => f.turn.side === "you" && f.severity > 0);
  const anySlips = findings.filter((f) => f.severity > 0);

  const worstOverall =
    [...anySlips].sort(
      (a, b) => b.severity - a.severity || a.turn.turnIndex - b.turn.turnIndex,
    )[0] ?? findings[0];

  const turningQuote = worstOverall
    ? `${formatShotTag(worstOverall.turn, ctx.screenshotCount, lang)}“${truncateClause(worstOverall.turn.text, 64)}”`
    : `“${truncateClause(ctx.focusClause, 64)}”`;

  const partnerWorst = [...partnerSlips].sort((a, b) => b.severity - a.severity)[0];
  const youWorst = [...youSlips].sort((a, b) => b.severity - a.severity)[0];

  const partnerScore = partnerSlips.reduce((sum, f) => sum + f.severity, 0);
  const youScore = youSlips.reduce((sum, f) => sum + f.severity, 0);
  const partnerRepairs = findings.filter(
    (f) => f.turn.side === "partner" && f.tags.includes("calm_repair"),
  ).length;
  const youRepairs = findings.filter(
    (f) => f.turn.side === "you" && f.tags.includes("calm_repair"),
  ).length;

  let primaryGap: "mostly_partner" | "mostly_you" | "both_contributed" | "unclear_context";
  if (!hasClearSpeakers) {
    primaryGap = "unclear_context";
  } else if (
    partnerScore >= 2 &&
    youScore >= 2 &&
    Math.max(partnerScore, youScore) < Math.min(partnerScore, youScore) * 2.5
  ) {
    primaryGap = "both_contributed";
  } else if (partnerScore > youScore + 1) {
    primaryGap = "mostly_partner";
  } else if (youScore > partnerScore + 1) {
    primaryGap = "mostly_you";
  } else if (partnerScore > 0 || youScore > 0) {
    primaryGap = "both_contributed";
  } else {
    primaryGap = "unclear_context";
  }

  const pName = ctx.partnerLabel;
  const yName = ctx.youLabel;

  if (lang === "hindi") {
    const whereItShifted = worstOverall
      ? `${formatShotTag(worstOverall.turn, ctx.screenshotCount, lang)}बात यहाँ से बिगड़ी जब “${truncateClause(worstOverall.turn.text, 48)}” लिखा गया—${describeFindingReason(worstOverall.tags, lang)}`
      : `“${truncateClause(ctx.focusClause, 48)}” के आसपास बातचीत भावना सुनने से हटकर बहस में बदल गई।`;

    const partnerMistake = !hasClearSpeakers
      ? `चैट में साफ़ स्पीकर टैग (${pName}/${yName}) न होने की वजह से किसने कौन-सी लाइन भेजी यह अनुमान नहीं लगा रहे—पूरा कॉन्टेक्स्ट देखने के लिए चैट स्क्रीनशॉट अपलोड करें।`
      : partnerWorst
        ? `${pName}: “${truncateClause(partnerWorst.turn.text, 46)}” — ${describeFindingReason(partnerWorst.tags, lang)}`
        : partnerRepairs > 0
          ? `${pName} ने बातचीत सँभालने की शांत कोशिश की; इस चैट में उनकी तरफ़ से बड़ी गलती नहीं दिखती।`
          : `${pName} ने केवल अपनी तकलीफ़/उम्मीद रखी है; यहाँ उनकी तरफ़ से बेवजह हमला नहीं दिखता।`;

    const yourMistake = !hasClearSpeakers
      ? `ऊपर दिख रहे संदेश में मुख्य चूक यही है कि चोट सुनने के बजाय बात या तो टल गई या तीखी हो गई।`
      : youWorst
        ? `${yName}: “${truncateClause(youWorst.turn.text, 46)}” — ${describeFindingReason(youWorst.tags, lang)}`
        : youRepairs > 0
          ? `${yName} ने बात को शांत रखने और समझाने की ईमानदार कोशिश की; आपकी तरफ़ से लहज़ा बिगड़ा नहीं दिखता।`
          : `${yName} की तरफ़ से यहाँ सीधा हमला नहीं है, बस बात को पहले भावना मानकर शुरू करना बाकी था।`;

    const summaryVerdict =
      primaryGap === "mostly_partner"
        ? `ईमानदार विश्लेषण: इस चैट में तनाव ज़्यादा ${pName} के लहज़े या दूरी वाले रवैये से बढ़ा। साफ़ संवाद बिना ताने के शुरू करने की ज़रूरत है।`
        : primaryGap === "mostly_you"
          ? `ईमानदार विश्लेषण: यहाँ मुख्य चूक ${yName} की तरफ़ से समय पर बात न सँभालने या पहले सफ़ाई देने की रही। पहले उनकी बात मानना ही सही रास्ता है।`
          : primaryGap === "both_contributed"
            ? `ईमानदार विश्लेषण: यहाँ दोनों तरफ़ चूक हुई—एक तरफ़ की अनदेखी/सफ़ाई और दूसरी तरफ़ के ताने/चुप्पी ने मिलकर बात बढ़ाई।`
            : `ईमानदार विश्लेषण: यह हिस्सा अधूरा या बिना स्पीकर टैग के है—अगर पूरे झगड़े के 2-3 स्क्रीनशॉट डालें तो दोनों की भूमिका और साफ़ दिखेगी।`;

    return {
      title: "किसकी गलती और कहाँ बात बिगड़ी",
      turning_point_quote: turningQuote,
      where_it_shifted: whereItShifted,
      partner_mistake: partnerMistake,
      your_mistake: yourMistake,
      primary_gap: primaryGap,
      summary_verdict: summaryVerdict,
    };
  }

  if (lang === "hinglish") {
    const whereItShifted = worstOverall
      ? `${formatShotTag(worstOverall.turn, ctx.screenshotCount, lang)}Baat exactly yahan bigdi jab “${truncateClause(worstOverall.turn.text, 48)}” likha gaya — ${describeFindingReason(worstOverall.tags, lang)}`
      : `“${truncateClause(ctx.focusClause, 48)}” ke paas chat listening se hatkar ego/defense mode mein chali gayi.`;

    const partnerMistake = !hasClearSpeakers
      ? `Is pasted text mein clear speaker labels (${pName} vs ${yName}) nahi hain, isliye jhootha side guess nahi kar rahe — behtar verdict ke liye chat screenshots upload karein ya naam tag karein.`
      : partnerWorst
        ? `${pName} ki side: “${truncateClause(partnerWorst.turn.text, 46)}” — ${describeFindingReason(partnerWorst.tags, lang)}`
        : partnerRepairs > 0
          ? `${pName} ne baat shaanti se solve karne ki koshish ki; is chat mein unki side se koi major galti nahi dikh rahi.`
          : `${pName} ne mainly apni genuine hurt ya expectation batayi hai — unhone be-wajah harsh attack nahi kiya.`;

    const yourMistake = !hasClearSpeakers
      ? `Visible messages dekhkar itna clear hai ki feel acknowledge karne se pehle baat defensive ya cold ho gayi.`
      : youWorst
        ? `${yName} ki side: “${truncateClause(youWorst.turn.text, 46)}” — ${describeFindingReason(youWorst.tags, lang)}`
        : youRepairs > 0
          ? `${yName} ne calm rehkar samjhane aur repair karne ki genuine koshish ki; yahan aapke tone mein major galti nahi dikhti.`
          : `${yName} ki side se harsh attack nahi hai, bas context dene se pehle saamne wale ki feeling validate karna miss hua.`;

    const summaryVerdict =
      primaryGap === "mostly_partner"
        ? `Practical Verdict: Yahan zyada friction ${pName} ke reaction (taana/shutdown/harshness) se bada, jabki ${yName} baat clear karne ke mode mein dikhe. Bina taane ke seedhi baat karna zaroori hai.`
        : primaryGap === "mostly_you"
          ? `Practical Verdict: Yahan zyada slip ${yName} ki side se hui (bina pehle hurt maane excuse dena ya wait/plan ko lightly lena). Seedha acknowledge karke fix karna sabse practical step hai.`
          : primaryGap === "both_contributed"
            ? `Practical Verdict: Is chat mein dono ki thodi-thodi galti rahi — ek side se delay/defensive safai aur doosri side se taunt ya cold shutdown ne milkar baat bhadkayi.`
            : `Practical Verdict: Sirf is single text se kis side ka fault zyada tha yeh guess karna fair nahi hoga. Agar poori conversation ke 2–3 screenshots daalenge toh bilkul accurate breakdown milega.`;

    return {
      title: "Galti Kahan Hui · Honest Chat Read",
      turning_point_quote: turningQuote,
      where_it_shifted: whereItShifted,
      partner_mistake: partnerMistake,
      your_mistake: yourMistake,
      primary_gap: primaryGap,
      summary_verdict: summaryVerdict,
    };
  }

  const whereItShifted = worstOverall
    ? `${formatShotTag(worstOverall.turn, ctx.screenshotCount, lang)}The conversation shifted right at “${truncateClause(worstOverall.turn.text, 48)}” — ${describeFindingReason(worstOverall.tags, lang)}`
    : `Around “${truncateClause(ctx.focusClause, 48)}”, the chat moved away from understanding each other into defensiveness.`;

  const partnerMistake = !hasClearSpeakers
    ? `Clear speaker tags (${pName} vs ${yName}) are missing in this pasted snippet, so DUO will not guess who typed which message. Upload chat screenshots or label speakers for exact attribution.`
    : partnerWorst
      ? `${pName}: “${truncateClause(partnerWorst.turn.text, 46)}” — ${describeFindingReason(partnerWorst.tags, lang)}`
      : partnerRepairs > 0
        ? `${pName} actively tried to calm things down and repair; no major communication slip stands out on their side here.`
        : `${pName} mainly voiced hurt or unmet expectations without making a harsh personal attack.`;

  const yourMistake = !hasClearSpeakers
    ? `At the message level, tension rose because one line pushed defense or shut down instead of acknowledging what stung.`
    : youWorst
      ? `${yName}: “${truncateClause(youWorst.turn.text, 46)}” — ${describeFindingReason(youWorst.tags, lang)}`
      : youRepairs > 0
        ? `${yName} stayed grounded and tried to explain or repair calmly rather than escalating the argument.`
        : `${yName} didn't lash out harshly, though validating feelings before explaining context was missed.`;

  const summaryVerdict =
    primaryGap === "mostly_partner"
      ? `Practical Verdict: Most of the escalation here came from ${pName}'s tone or shutdown, while ${yName} stayed closer to repair. Both sides still need an honest reset without blame.`
      : primaryGap === "mostly_you"
        ? `Practical Verdict: The main slip here was on ${yName}'s side—either leaving them waiting/unheard or jumping into excuses before validating their hurt.`
        : primaryGap === "both_contributed"
          ? `Practical Verdict: Both contributed to this clash—defensiveness/delay on one side collided with sarcasm or cold shutdown on the other.`
          : `Practical Verdict: Without clearer speaker attribution or earlier turns, assigning blame to one partner would be guesswork. Uploading 2–3 screenshots of the thread gives a far clearer read.`;

  return {
    title: "Where It Went Wrong · Honest Accountability",
    turning_point_quote: turningQuote,
    where_it_shifted: whereItShifted,
    partner_mistake: partnerMistake,
    your_mistake: yourMistake,
    primary_gap: primaryGap,
    summary_verdict: summaryVerdict,
  };
}

function buildDynamicScoreVariance(
  text: string,
  base: number,
  floor: number,
  ceil: number,
): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) % 1000;
  }
  const jitter = (hash % 11) - 5; // -5..+5 based on exact chat wording
  return Math.max(floor, Math.min(ceil, Math.round(base + jitter)));
}

function buildFightFallback(
  text: string,
  lang: DecodeLanguage,
  fightScore: number,
  happyScore: number,
): DuoDecodeResult {
  const ctx = parseChatContext(text, "fight_tension");
  const snippet = ctx.focusClause;
  const latest = ctx.latestTurn;
  const term = ctx.primaryTerm;
  const timeBit = ctx.timeMention ? ` (${ctx.timeMention})` : "";
  const keyWords = extractKeyTopicWords(text);

  const rawHeat = 48 + Math.min(34, fightScore * 6) - Math.min(18, happyScore * 5);
  const heatPct = buildDynamicScoreVariance(text, rawHeat, 38, 95);
  const scopeBase =
    88 -
    Math.round((heatPct - 35) * 0.55) +
    (ctx.matches.some((m) => m.key === "apology_repair") ? 10 : 0);
  const scopePct = buildDynamicScoreVariance(`${text}_scope`, scopeBase, 42, 92);
  const safetyNote = detectSafetyNote(text, lang);

  if (lang === "hindi") {
    const headlineMap: Partial<Record<AnchorKey, string>> = {
      late_reply_seen: `असली मुद्दा: ‘${term}’${timeBit} के इंतज़ार से जुड़ा अनदेखे होने का अहसास।`,
      cancelled_plan: `असली मुद्दा: ‘${term}’ को लेकर टूटी उम्मीद, न कि सिर्फ समय की कमी।`,
      work_exhaustion: `असली मुद्दा: ‘${term}’ के दबाव के बीच आप दोनों का एक-दूसरे से जुड़ न पाना।`,
      tone_unheard: `असली मुद्दा: ‘${term}’ वाले अंदाज़ से दिल को लगी चोट, न कि इरादे की कमी।`,
      trust_jealousy: `असली मुद्दा: ‘${term}’ से उठी असुरक्षा को साफ़ तसल्ली की ज़रूरत।`,
      family_social: `असली मुद्दा: ‘${term}’ जैसी सामाजिक स्थिति में मान और साथ की उम्मीद।`,
      shutdown_space: `असली मुद्दा: भारी मन से दूरी बनाना—यह रिश्ते का अंत नहीं, चोट से बचाव है।`,
      apology_repair: `असली मुद्दा: माफ़ी और बात सँभालने की कोशिश के बीच अभी भी बचा हुआ हल्का दर्द।`,
    };
    const headline =
      headlineMap[ctx.primary] ??
      `असली मुद्दा: “${truncateClause(latest, 44)}” के पीछे सुनी जाने की सच्ची चाहत।`;

    const subline = ctx.isMultiTurn
      ? `अंतिम संदेश (“${truncateClause(latest, 38)}”) दिखाता है कि एक शांत और सीधा जवाब अभी भी माहौल बदल सकता है।`
      : `‘${term}’ से जुड़ा यह तनाव स्थायी दूरी नहीं, बस एक संवेदनशील बातचीत का संकेत है।`;

    const mirrorLead =
      ctx.isDialogue && ctx.partnerTurn && ctx.youTurn
        ? `इस चैट स्क्रीनशॉट में एक तरफ़ Partner (“${truncateClause(ctx.partnerTurn, 44)}”) अपने दिल की बात या चोट रख रहे हैं, वहीं दूसरी तरफ़ You (“${truncateClause(ctx.youTurn, 44)}”) अपनी स्थिति साफ़ करने की कोशिश में हैं—असल मुद्दा ‘${term}’${timeBit} को लेकर भावनात्मक तालमेल का है।`
        : `आपकी चैट में “${snippet}”${ctx.isMultiTurn && latest !== snippet ? ` और फिर “${latest}”` : ""} यह साफ़ दिखाता है कि तनाव केवल शब्दों पर नहीं, बल्कि ‘${term}’${timeBit} से जुड़े अहसास पर टिका है।`;
    const mirrorByAnchor: Partial<Record<AnchorKey, string>> = {
      late_reply_seen: `${mirrorLead} इंतज़ार लंबा होने पर मन में यही सवाल उठता है कि क्या सामने वाला अभी भी उतनी ही अहमियत देता है।`,
      cancelled_plan: `${mirrorLead} प्लान बदलने से ज़्यादा यह बात चुभती है कि उस वक़्त के लिए दिल से उम्मीद जुड़ी थी।`,
      work_exhaustion: `${mirrorLead} दिन भर की थकान जब बातचीत में आती है, तो सामान्य बात भी रूखी या दूरी भरी लगने लगती है।`,
      tone_unheard: `${mirrorLead} जब बहस ‘किसकी गलती’ पर जाती है, तो असली दर्द सुनने के बजाय दोनों खुद को बचाने लगते हैं।`,
      trust_jealousy: `${mirrorLead} यहाँ गुस्से से ज़्यादा मन की बेचैनी बोल रही है—भरोसा तभी शांत होता है जब बात बिना छिपाए साफ़ की जाए।`,
      family_social: `${mirrorLead} सबके सामने या परिवार के बीच हुई बात सीधे सम्मान और भावनात्मक सुरक्षा को छू जाती है।`,
      shutdown_space: `${mirrorLead} पीछे हटना अक्सर इसलिए होता है क्योंकि और बहस करने की हिम्मत अभी बाकी नहीं रहती।`,
      apology_repair: `${mirrorLead} बातचीत में सँभालने की इच्छा दिख रही है, बस पहले अधूरे दर्द को शांति से स्वीकारना बाकी है।`,
    };
    const coreInsightBody =
      mirrorByAnchor[ctx.primary] ??
      `${mirrorLead} ${keyWords ? `(${keyWords}) से जुड़ी यह ` : ""}उलझन दोनों तरफ़ अनकही उम्मीदों से बढ़ी है, प्यार की कमी से नहीं।`;

    const trapByAnchor: Partial<Record<AnchorKey, string>> = {
      late_reply_seen: `अभी सिर्फ ‘बहुत काम था’ लिखकर ‘${term}’ की देरी को हल्का बताना ग़लत होगा—इससे लगेगा कि इंतज़ार की कोई कद्र नहीं।`,
      cancelled_plan: `सिर्फ मज़बूरियाँ गिनवाना या ‘तुम समझते नहीं’ कहना चोट बढ़ाएगा; पहले निराशा को मानना ज़रूरी है।`,
      work_exhaustion: `‘मेरा दिन तुमसे ज़्यादा भारी था’ जैसा मुक़ाबला न करें—थकान की तुलना से नज़दीकी नहीं बढ़ती।`,
      tone_unheard: `‘मैंने तो बस मज़ाक में कहा’ या ‘तुम ज़्यादा सोचते हो’ लिखना आग में घी डालेगा; शब्द नहीं, असर देखें।`,
      trust_jealousy: `सवाल पर चिढ़कर जवाब देना शक को और पक्का करता है; शांत पारदर्शिता ही सबसे तेज़ रास्ता है।`,
      family_social: `‘उन्होंने सही तो कहा’ कहकर ‘${term}’ वाले पल में अपने साथी को अकेला मत छोड़ें।`,
      shutdown_space: `बार-बार लगातार कॉल/मैसेज की झड़ी लगाने से घुटन बढ़ेगी; दबाव के बिना भरोसा देना बेहतर है।`,
      apology_repair: `सॉरी के तुरंत बाद ‘लेकिन तुम्हारी भी गलती थी’ जोड़ देने से पूरा अपनापन ख़त्म हो जाता है।`,
    };
    const trapBody =
      trapByAnchor[ctx.primary] ??
      `“${truncateClause(latest, 40)}” का जवाब व्यंग्य, पुरानी शिकायतों या लंबी सफ़ाई से न दें—इससे तकरार और तेज़ होगी।`;

    const replyByAnchor: Partial<Record<AnchorKey, { message: string; reason: string }>> = {
      late_reply_seen: {
        message: `‘${term}’${timeBit} को लेकर तुम्हारा बुरा लगना बिल्कुल जायज़ है। मैं उलझ गया था, पर तुम्हारी बात मेरे लिए हल्की नहीं है—अभी 10 मिनट शांति से बात करें?`,
        reason: `देरी${timeBit} के इंतज़ार को बिना बहाने माने स्वीकार करने से सामने वाले की नाराज़गी तुरंत कम होती है।`,
      },
      cancelled_plan: {
        message: `मुझे पता है ‘${term}’ का वक़्त बिगड़ने से तुम्हारा दिल टूटा है, और मुझे भी इसका अफ़सोस है। चलो अभी सिर्फ़ हमारे लिए एक पक्का समय तय करते हैं।`,
        reason: "निराशा को मानकर नया पक्का समय देना अधूरी उम्मीद को तुरंत सँभालता है।",
      },
      work_exhaustion: {
        message: `‘${term}’ के चक्कर में आज मेरे पास ऊर्जा कम रही, पर मैं तुमसे दूर नहीं होना चाहता। थोड़ा साँस लेकर शाम को आराम से सिर्फ़ तुम्हारी बात सुनूँ?`,
        reason: "थकान को रिश्ते से अलग करके दिखाने से सामने वाला खुद को बोझ नहीं समझता।",
      },
      tone_unheard: {
        message: `मेरा ‘${term}’ वाला अंदाज़ तुम्हें चुभा इसके लिए दिल से माफ़ी। अभी सफ़ाई नहीं दूँगा—बताओ तुम्हें सबसे ज़्यादा क्या भारी लगा?`,
        reason: "बात के तरीके की ज़िम्मेदारी लेने से बहस तुरंत सुनने में बदल जाती है।",
      },
      trust_jealousy: {
        message: `‘${term}’ को लेकर जो भी सवाल मन में है, उसे बिना डर के पूछ लो। मेरे लिए तुम्हारे मन की शांति और हमारा भरोसा हर चीज़ से ऊपर है।`,
        reason: "चिढ़ने के बजाय खुले दिल से पारदर्शिता देने से शक की दीवार गिरती है।",
      },
      family_social: {
        message: `‘${term}’ वाली स्थिति में तुम्हें अकेला या छोटा महसूस हुआ होगा—इस पर मैं तुम्हारे साथ खड़ा हूँ। चलो आराम से बैठकर बात करते हैं।`,
        reason: "सामाजिक पल में साथी के पक्ष को सम्मान देने से सुरक्षा लौटती है।",
      },
      shutdown_space: {
        message: `समझ रहा हूँ कि अभी मन भारी है। तुम थोड़ा समय ले लो, मैं यहीं हूँ—जब बात करने का मन हो, मैं शांति से सुनने के लिए तैयार हूँ।`,
        reason: "बिना दबाव के इंतज़ार करने का भरोसा दूरी को सुरक्षित महसूस कराता है।",
      },
      apology_repair: {
        message: `जो हुआ उसके बाद बात सँभालने की कोशिश मुझे दिख रही है। चलो बिना एक-दूसरे को दोष दिए “${truncateClause(latest, 34)}” को प्यार से सुलझाते हैं।`,
        reason: "सुधार की कोशिश को पहचानकर ‘हम’ की तरफ़ कदम बढ़ाने से कड़वाहट पिघलती है।",
      },
    };
    const nextMove = replyByAnchor[ctx.primary] ?? {
      message: `तुम्हारी “${truncateClause(latest, 36)}” वाली बात मैंने ध्यान से पढ़ी—मैं बहस नहीं जीतना चाहता, बस तुम्हें समझकर यह गांठ खोलना चाहता हूँ। शांति से बात करें?`,
      reason: "चैट की आखिरी बात को सीधे स्वीकार करने से सामने वाले को लगता है उसे सच में सुना गया।",
    };

    const takeawayMap: Partial<Record<AnchorKey, string>> = {
      late_reply_seen:
        "रिप्लाई में देरी से ज़्यादा, इंतज़ार के समय महसूस होने वाली अनदेखी दिल दुखाती है—एक छोटा स्पष्ट संदेश बड़ा झगड़ा रोक सकता है।",
      cancelled_plan:
        "प्लान टूटने पर तर्क नहीं, पहले साथ न मिल पाने का साझा दुख बाँटने से भरोसा बचा रहता है।",
      work_exhaustion:
        "काम की थकान घर या चैट में तभी कम चुभती है जब दोनों उसे एक-दूसरे के ख़िलाफ़ नहीं, साथ मिलकर झेलें।",
      trust_jealousy:
        "शक तब बढ़ता है जब बात आधी छुपाई जाए; शांत और पूरी सच्चाई हमेशा भरोसे को मज़बूत करती है।",
    };
    const takeawayBody =
      takeawayMap[ctx.primary] ??
      `“${term}” जैसी असहमति रिश्ता कमज़ोर नहीं करती—बात तब बिगड़ती है जब सुनने से ज़्यादा खुद को सही साबित करने की जिद हो जाए।`;

    return {
      detected_language: "hindi",
      detected_mood: "fight_tension",
      visual_meter: {
        left_label: "तनाव की गर्मी",
        left_pct: heatPct,
        right_label: "जुड़ाव की गुंजाइश",
        right_pct: scopePct,
        headline,
        subline,
      },
      core_insight_title: "भावनात्मक आईना",
      core_insight_body: coreInsightBody,
      guidance_box: {
        type: "trap",
        title: "यहाँ फिसलने का ख़तरा",
        body: trapBody,
      },
      next_move: {
        label: "अगला शांत कदम",
        message: nextMove.message,
        reason: nextMove.reason,
      },
      takeaway_or_card: {
        type: "takeaway",
        title: "रिश्ते की सीख",
        body: takeawayBody,
      },
      mistake_breakdown: buildMistakeBreakdown(ctx, "hindi"),
      ...(safetyNote ? { safety_note: safetyNote } : {}),
    };
  }

  if (lang === "hinglish") {
    const headlineMap: Partial<Record<AnchorKey, string>> = {
      late_reply_seen: `Asli trigger: ‘${term}’${timeBit} ke wait se aaya ignored feel hone ka hurt.`,
      cancelled_plan: `Asli trigger: ‘${term}’ badalne se tooti umeed—sirf timing ka issue nahi hai.`,
      work_exhaustion: `Asli trigger: ‘${term}’ ke pressure aur thakan ke beech ek-doosre se disconnect ho jaana.`,
      tone_unheard: `Asli trigger: ‘${term}’ wale tone se chubhan hui, zaroori nahi niyat galat thi.`,
      trust_jealousy: `Asli trigger: ‘${term}’ se uthi bechaini ko clear sach aur assurance chahiye.`,
      family_social: `Asli trigger: ‘${term}’ ke beech respect aur saath khade rehne ki umeed.`,
      shutdown_space: `Asli trigger: overload hoke peeche hatna—yeh dil bhaari hone ka signal hai, rishta khatam hone ka nahi.`,
      apology_repair: `Asli trigger: ‘${term}’ ke baad suljhane ki koshish aur bachi hui thodi hurt ke beech ka gap.`,
    };
    const headline =
      headlineMap[ctx.primary] ??
      `Asli trigger: “${truncateClause(latest, 44)}” ke peeche sunne aur value feel karne ki zaroorat.`;

    const subline = ctx.isMultiTurn
      ? `Last line (“${truncateClause(latest, 38)}”) bata rahi hai ki ek seedha, bina-ego jawab abhi bhi baat sambhal sakta hai.`
      : `‘${term}’ ko lekar jo friction dikh raha hai, woh ek shaant conversation se aasani se sulajh sakta hai.`;

    const mirrorLead =
      ctx.isDialogue && ctx.partnerTurn && ctx.youTurn
        ? `Screenshot mein ek taraf Partner (“${truncateClause(ctx.partnerTurn, 44)}”) apni hurt ya expectation rakh rahe hain, aur doosri taraf You (“${truncateClause(ctx.youTurn, 44)}”) apni side explain karne mein lage hain — asli baat ‘${term}’${timeBit} ke peeche dono ka ek-doosre se suna jaana hai.`
        : `Chat mein “${snippet}”${ctx.isMultiTurn && latest !== snippet ? ` aur last mein “${latest}”` : ""} padh kar saaf dikhta hai ki yeh tension sirf upar ke words nahi, balki ‘${term}’${timeBit} se judi hurt ke baare mein hai.`;
    const mirrorByAnchor: Partial<Record<AnchorKey, string>> = {
      late_reply_seen: `${mirrorLead} Jab wait${timeBit} lamba hota hai toh insaan ko reply se zyada yeh lagne lagta hai ki shayad woh abhi priority list se neeche chala gaya.`,
      cancelled_plan: `${mirrorLead} Plan bigadne par dard schedule ka nahi hota, balki uss saath wale waqt ka hota hai jiske liye dil se excitement thi.`,
      work_exhaustion: `${mirrorLead} Din bhar ke ‘${term}’ ka stress jab chat mein aata hai toh chhoti baat bhi cold ya harsh lagne lagti hai, jabki andar se dono thake hote hain.`,
      tone_unheard: `${mirrorLead} Jab baat ‘kisne kya galat kiya’ par atak jaati hai, toh asli feeling sunne ki jagah dono apni image defend karne lagte hain.`,
      trust_jealousy: `${mirrorLead} Yahan gussa dikh raha hai par neeche doubt aur darr hai—jo sirf chhidhne se nahi, balki bina chhupaye saaf baat karne se shaant hoga.`,
      family_social: `${mirrorLead} Ghar ya logon ke saamne wali situation directly respect aur emotional safety ko touch karti hai, isliye iska hurt zyada gehra lagta hai.`,
      shutdown_space: `${mirrorLead} Chat se peeche hatna aksar isliye hota hai kyunki insaan aur tez behes mein aur zyada tootne se khud ko rok raha hota hai.`,
      apology_repair: `${mirrorLead} Yahan already baat fix karne ki willingness dikh rahi hai, bas dono ko lag raha hai ki unki hurt poori tarah acknowledge nahi hui.`,
    };
    const coreInsightBody =
      mirrorByAnchor[ctx.primary] ??
      `${mirrorLead} ${keyWords ? `(${keyWords}) ke around ` : ""}dono apni baat samjhana chahte hain, par listening thodi ruk gayi hai.`;

    const trapByAnchor: Partial<Record<AnchorKey, string>> = {
      late_reply_seen: `Abhi sirf ‘bahut busy tha’ bolke ‘${term}’${timeBit} ke wait ko chhota dikhana sabse badi galti hogi—isse lagega feelings ki value nahi.`,
      cancelled_plan: `Sirf apni majboori justify karna ya ‘samajh jaya karo’ kehna dard badhayega; pehle toote hue plan ka dukh maanna zaroori hai.`,
      work_exhaustion: `‘Mera din tumse zyada hectic tha’ wala comparison mat karna—thakan ke competition mein dono haarte hain.`,
      tone_unheard: `‘Itna overreact kyu kar rahe ho’ ya ‘mera matlab woh nahi tha’ kehkar feeling dismiss mat karo; intent se pehle impact suno.`,
      trust_jealousy: `Sawaal dekh kar ulta gussa dikhana ya chhidhna doubt ko aur hawa dega; calm clarity hi defence se zyada kaam aati hai.`,
      family_social: `‘Unki baat sahi thi’ kehkar ‘${term}’ wale moment mein apne partner ko akela feel mat hone do.`,
      shutdown_space: `Lagaataar 10 calls ya guilt-tripping texts bhejne se saamne wala aur door bhagega; safe patience dikhao.`,
      apology_repair: `Sorry bolke turant ‘lekin tumne bhi toh...’ add karna poori maafi ka asar zero kar deta hai.`,
    };
    const trapBody =
      trapByAnchor[ctx.primary] ??
      `“${truncateClause(latest, 40)}” par sarcasm, purane hisaab ginwana, ya defensive safai dena abhi aag mein ghee daalega.`;

    const replyByAnchor: Partial<Record<AnchorKey, { message: string; reason: string }>> = {
      late_reply_seen: {
        message: `‘${term}’${timeBit} ka wait karke tumhe bura laga, main samajh sakta hoon. Kaam mein ulajh gaya tha par tumhare liye hamesha time hai—10 min aaram se baat karein?`,
        reason: `Safai se pehle ‘${term}’${timeBit} ke wait ko validate karne se gussa turant pighalta hai.`,
      },
      cancelled_plan: {
        message: `Pata hai ‘${term}’ na ho paane se tumhara mood hurt hua, aur mujhe khud bhi adhura laga. Chalo abhi ek pakka naya time lock karte hain jo sirf humara hoga.`,
        reason:
          "Broken expectation maankar ek concrete new plan dene se disappointment bharose mein badalta hai.",
      },
      work_exhaustion: {
        message: `Aaj ‘${term}’ ki wajah se energy bilkul low thi, par iska matlab yeh nahi ki tumse baat karne ka mann nahi hai. Thoda relax hoke shaanti se call karein?`,
        reason:
          "External stress ko pyar se alag dikhane se partner khud ko neglected feel nahi karta.",
      },
      tone_unheard: {
        message: `Mera ‘${term}’ wala tareeka tumhe chubha, iske liye sach mein sorry. Abhi apni side nahi rakhunga—batao kaunsi baat sabse zyada hurt hui?`,
        reason: "Apne tone ki responsibility lene se defensive wall turant toot jaati hai.",
      },
      trust_jealousy: {
        message: `‘${term}’ ko lekar jo bhi confusion ya bura lag raha hai, khul kar pooch lo. Main kuch chhupana nahi chahta, mere liye tumhari peace sabse upar hai.`,
        reason: "Openness aur patience dikhane se overthinking aur doubt dono shaant hote hain.",
      },
      family_social: {
        message: `‘${term}’ wali situation mein tumhe ajeeb ya akela laga hoga—iss baat pe main poori tarah tumhare saath hoon. Aaram se baith ke baat karein?`,
        reason:
          "Social pressure ke beech partner ko priority feel karane se emotional security wapas aati hai.",
      },
      shutdown_space: {
        message: `Lag raha hai abhi mann kaafi bhaari hai. Thoda saans le lo, main yahin hoon—jab halka lage tab bina kisi pressure ke aaram se baat karenge.`,
        reason: "Space dete hue loyalty assure karne se panic aur argument dono ruk jaate hain.",
      },
      apology_repair: {
        message: `Jo bhi hua, mujhe dikh raha hai hum dono baat sambhalna chahte hain. Chalo purani baat side rakh ke “${truncateClause(latest, 34)}” ko pyaar se close karte hain.`,
        reason: "Repair effort ko acknowledge karne se ego ke bina naya restart milta hai.",
      },
    };
    const nextMove = replyByAnchor[ctx.primary] ?? {
      message: `Maine tumhari “${truncateClause(latest, 36)}” wali baat dhyaan se padhi—mujhe argument nahi jeetna, bas tumhe samajhna hai. Thodi der shaanti se baat karein?`,
      reason:
        "Chat ki aakhiri line ko seedha acknowledge karne se lagta hai aap sach mein sun rahe ho.",
    };

    const takeawayMap: Partial<Record<AnchorKey, string>> = {
      late_reply_seen:
        "Late reply se zyada, silence ke beech ki uncertainty hurt karti hai—ek chhota clear heads-up badi ladai bacha leta hai.",
      cancelled_plan:
        "Plan cancel hone par excuse nahi, saath time miss hone ki feeling share karne se rishta strong rehta hai.",
      work_exhaustion:
        "Bahar ki thakan rishte pe tabhi bhaari padti hai jab dono use ek team bankar handle na karein.",
      trust_jealousy:
        "Bharosa argument se nahi, har baar clear rehne aur chhoti doubts ko izzat se sunne se banta hai.",
    };
    const takeawayBody =
      takeawayMap[ctx.primary] ??
      `‘${term}’ jaisi nok-jhok galat nahi hoti—bas tab bigadti hai jab sunne ki jagah khud ko sahi prove karne ki zid aa jaaye.`;

    return {
      detected_language: "hinglish",
      detected_mood: "fight_tension",
      visual_meter: {
        left_label: "Tension / Heat",
        left_pct: heatPct,
        right_label: "Connection Scope",
        right_pct: scopePct,
        headline,
        subline,
      },
      core_insight_title: "Emotional Mirror",
      core_insight_body: coreInsightBody,
      guidance_box: {
        type: "trap",
        title: "The Trap (Isse Bachein)",
        body: trapBody,
      },
      next_move: {
        label: "Next Move Reply",
        message: nextMove.message,
        reason: nextMove.reason,
      },
      takeaway_or_card: {
        type: "takeaway",
        title: "Relationship Takeaway",
        body: takeawayBody,
      },
      mistake_breakdown: buildMistakeBreakdown(ctx, "hinglish"),
      ...(safetyNote ? { safety_note: safetyNote } : {}),
    };
  }

  const headlineMap: Partial<Record<AnchorKey, string>> = {
    late_reply_seen: `Core trigger: the sting of waiting around '${term}'${timeBit} and feeling overlooked.`,
    cancelled_plan: `Core trigger: let-down expectations around '${term}', not just a scheduling conflict.`,
    work_exhaustion: `Core trigger: exhaustion from '${term}' spilling into how close or present you two feel.`,
    tone_unheard: `Core trigger: how '${term}' sounded on the receiving end—feeling unheard hurts faster than words.`,
    trust_jealousy: `Core trigger: quiet insecurity around '${term}' asking for steady, calm transparency.`,
    family_social: `Core trigger: feeling exposed or unsupported around '${term}' in a shared social space.`,
    shutdown_space: `Core trigger: pulling back out of overwhelm—protecting the heart, not ending the bond.`,
    apology_repair: `Core trigger: genuine intent to repair around '${term}' alongside lingering hurt that needs space.`,
  };
  const headline =
    headlineMap[ctx.primary] ??
    `Core trigger: wanting to feel genuinely heard behind “${truncateClause(latest, 44)}”.`;

  const subline = ctx.isMultiTurn
    ? `Your last exchange (“${truncateClause(latest, 38)}”) still leaves a clear opening for one grounded, zero-ego reply.`
    : `This friction around '${term}' points to an unmet emotional need right now—not lack of care.`;

  const mirrorLead =
    ctx.isDialogue && ctx.partnerTurn && ctx.youTurn
      ? `In this screenshot exchange, Partner (“${truncateClause(ctx.partnerTurn, 44)}”) is signaling unmet hurt around '${term}'${timeBit}, while You (“${truncateClause(ctx.youTurn, 44)}”) are trying to explain intent—so both want to feel understood rather than argue.`
      : `Looking at “${snippet}”${ctx.isMultiTurn && latest !== snippet ? ` followed by “${latest}”` : ""}, the real tension centers on how '${term}'${timeBit} landed emotionally.`;
  const mirrorByAnchor: Partial<Record<AnchorKey, string>> = {
    late_reply_seen: `${mirrorLead} Long silence makes it easy to start wondering where you stand on each other's priority list.`,
    cancelled_plan: `${mirrorLead} When plans shift unexpectedly, the ache comes from losing time you were genuinely looking forward to sharing.`,
    work_exhaustion: `${mirrorLead} Carrying '${term}' stress into conversation shrinks patience on both sides, making ordinary replies sound colder than meant.`,
    tone_unheard: `${mirrorLead} Once a thread shifts into proving who is right, neither person feels safe enough to drop their guard.`,
    trust_jealousy: `${mirrorLead} Beneath any sharp phrasing is a request for reassurance—clarity calms doubt far faster than defensiveness.`,
    family_social: `${mirrorLead} Moments involving '${term}' touch pride and belonging simultaneously, which is why the sting lingers.`,
    shutdown_space: `${mirrorLead} Stepping back usually signals emotional overload rather than indifference—the tank is empty, not the love.`,
    apology_repair: `${mirrorLead} There is already repair energy in these words; what's left is slowing down enough so neither hurts feels brushed past.`,
  };
  const coreInsightBody =
    mirrorByAnchor[ctx.primary] ??
    `${mirrorLead} ${keyWords ? `Around (${keyWords}), ` : ""}both sides want their perspective respected without turning it into a scoreboard.`;

  const trapByAnchor: Partial<Record<AnchorKey, string>> = {
    late_reply_seen: `Leading only with 'I was slammed' minimizes the wait${timeBit} around '${term}'—acknowledge the gap first before explaining.`,
    cancelled_plan: `Over-explaining logistics without naming the disappointment makes your partner feel silly for having cared about '${term}'.`,
    work_exhaustion: `Don't turn exhaustion into a contest over who had the harder day—stress doesn't get lighter by comparing bruises.`,
    tone_unheard: `Dismissing hurt with 'you're overthinking' or 'that wasn't my intent' pushes you straight back into an argument over intent vs impact.`,
    trust_jealousy: `Getting defensive or annoyed at questions around '${term}' deepens suspicion; steady openness defuses it quickly.`,
    family_social: `Siding automatically against your partner's discomfort around '${term}' leaves them feeling alone in the relationship.`,
    shutdown_space: `Flooding them with rapid-fire messages right now will raise walls higher; calm patience keeps the door open.`,
    apology_repair: `Adding 'but you also...' right after saying sorry erases the safety of the apology.`,
  };
  const trapBody =
    trapByAnchor[ctx.primary] ??
    `Answering “${truncateClause(latest, 40)}” with sarcasm, old score-keeping, or rapid-fire defense will escalate heat immediately.`;

  const replyByAnchor: Partial<Record<AnchorKey, { message: string; reason: string }>> = {
    late_reply_seen: {
      message: `I get why waiting around '${term}'${timeBit} felt frustrating. I lost track of the clock, not how much you matter—can we talk properly in 10 minutes?`,
      reason: `Validating the '${term}' wait before offering context lowers frustration right away.`,
    },
    cancelled_plan: {
      message: `I know shifting '${term}' stung, and I hated letting our time slip too. Let's lock in a protected time right now that stays strictly for us.`,
      reason: "Naming the let-down and protecting a concrete new slot restores confidence quickly.",
    },
    work_exhaustion: {
      message: `My energy took a hit from '${term}' today, not my care for you. Can we take a slow breath and talk gently for a few minutes once things settle?`,
      reason:
        "Separating outside exhaustion from affection keeps your partner from blaming themselves.",
    },
    tone_unheard: {
      message: `I'm genuinely sorry my tone around '${term}' came across sharp. I don't want to talk over you—what part felt heaviest on your end?`,
      reason: "Owning delivery without excuses invites an honest, calm response.",
    },
    trust_jealousy: {
      message: `Whatever feels uneasy about '${term}', ask me directly—I'd rather talk it through openly than leave you guessing.`,
      reason: "Welcoming questions calmly builds real psychological safety.",
    },
    family_social: {
      message: `I realize '${term}' left you feeling unsupported in that moment, and I want you to know we're on the same team. Can we unpack it quietly together?`,
      reason: "Affirming partnership first softens hurt around social boundaries.",
    },
    shutdown_space: {
      message: `It feels heavy right now, and taking a breather is completely okay. I'm right here whenever you feel ready to talk gently.`,
      reason: "Respecting space without withdrawing warmth keeps panic and distance low.",
    },
    apology_repair: {
      message: `I can see we both want to smooth this out after '${term}'. Let's pause the blame and gently close the loop on “${truncateClause(latest, 34)}”.`,
      reason: "Highlighting shared repair desire turns tension back into teamwork.",
    },
  };
  const nextMove = replyByAnchor[ctx.primary] ?? {
    message: `I actually read what you said about “${truncateClause(latest, 36)}”, and I don't want to fight you—I want to understand you. Can we talk calmly in a bit?`,
    reason:
      "Quoting or addressing the exact closing point proves you're listening instead of auto-piloting.",
  };

  const takeawayMap: Partial<Record<AnchorKey, string>> = {
    late_reply_seen:
      "Waiting in the dark stings more than a busy schedule—one brief, honest check-in protects connection all day.",
    cancelled_plan:
      "When plans change, sharing the regret first keeps trust intact far better than listing excuses.",
    work_exhaustion:
      "Outside pressure only strains a couple when it pits you against each other instead of uniting you as a team.",
    trust_jealousy:
      "Confidence in a bond grows every time an uneasy question is met with patience instead of irritation.",
  };
  const takeawayBody =
    takeawayMap[ctx.primary] ??
    `Friction around '${term}' doesn't break closeness—refusing to listen beneath the frustration does.`;

  return {
    detected_language: "english",
    detected_mood: "fight_tension",
    visual_meter: {
      left_label: "Heat & Tension",
      left_pct: heatPct,
      right_label: "Connection Scope",
      right_pct: scopePct,
      headline,
      subline,
    },
    core_insight_title: "Emotional Mirror",
    core_insight_body: coreInsightBody,
    guidance_box: {
      type: "trap",
      title: "The Trap",
      body: trapBody,
    },
    next_move: {
      label: "Next Move Reply",
      message: nextMove.message,
      reason: nextMove.reason,
    },
    takeaway_or_card: {
      type: "takeaway",
      title: "Relationship Takeaway",
      body: takeawayBody,
    },
    mistake_breakdown: buildMistakeBreakdown(ctx, "english"),
    ...(safetyNote ? { safety_note: safetyNote } : {}),
  };
}

function buildHappyFallback(
  text: string,
  lang: DecodeLanguage,
  happyScore: number,
  fightScore: number,
): DuoDecodeResult {
  const ctx = parseChatContext(text, "happy_connection");
  const snippet = ctx.focusClause;
  const latest = ctx.latestTurn;
  const term = ctx.primaryTerm;
  const secondTerm = ctx.secondaryTerm;
  const timeBit = ctx.timeMention ? ` (${ctx.timeMention})` : "";

  const warmthBase = 64 + Math.min(28, happyScore * 5) - Math.min(14, fightScore * 4);
  const warmthPct = buildDynamicScoreVariance(text, warmthBase, 62, 97);
  const closenessPct = buildDynamicScoreVariance(`${text}_close`, warmthPct + 4, 65, 98);
  const safetyNote = detectSafetyNote(text, lang);

  if (lang === "hindi") {
    const headlineMap: Partial<Record<AnchorKey, string>> = {
      food_ritual: `असली एहसास: ‘${term}’ जैसी छोटी साझा आदत में ही आपका सबसे प्यारा सुकून बसा है।`,
      weather_outing: `असली एहसास: ‘${term}’${timeBit} जैसे पलों को साथ जीने की सादगी और खुशी।`,
      appearance_noticed: `असली एहसास: ‘${term}’ जैसी छोटी बारीक़ियों को दिल से देखना और तारीफ़ करना।`,
      gift_milestone: `असली एहसास: ‘${term}’ के ज़रिए जज़्बातों को सँजोकर ख़ास बनाना।`,
      work_exhaustion: `असली एहसास: पूरे दिन की ‘${term}’ के बाद भी एक-दूसरे में सुकून ढूँढ लेना।`,
      missing_longing: `असली एहसास: व्यस्त दिन के बीच भी ‘${term}’ में झलकती सच्ची चाहत।`,
      care_checkin: `असली एहसास: ‘${term}’ पूछकर रोज़मर्रा के प्यार को चुपचाप निभाना।`,
      playful_banter: `असली एहसास: ‘${term}’ वाली बेफ़िक्र हँसी और पूरा अपनापन।`,
      gratitude_safe: `असली एहसास: ‘${term}’ जैसा गहरा भरोसा और बिना दिखावे की खुशी।`,
    };
    const headline =
      headlineMap[ctx.primary] ??
      `असली एहसास: “${truncateClause(latest, 44)}” में झलकता सच्चा अपनापन।`;

    const subline = ctx.isMultiTurn
      ? `चैट का लहजा (“${truncateClause(latest, 38)}”) बताता है कि आप दोनों साथ में बिल्कुल सहज हैं।`
      : `‘${term}’ से जुड़ी यह बात आपके रिश्ते की गर्माहट को ख़ूबसूरती से दिखाती है।`;

    const gemLead =
      ctx.isDialogue && ctx.partnerTurn && ctx.youTurn
        ? `इस चैट स्क्रीनशॉट में Partner (“${truncateClause(ctx.partnerTurn, 42)}”) और You (“${truncateClause(ctx.youTurn, 42)}”) दोनों की बातचीत में ‘${term}’${secondTerm && secondTerm !== term ? ` और ‘${secondTerm}’` : ""} एक प्यारे साझा एहसास की तरह बह रहे हैं।`
        : `इस बातचीत में “${snippet}”${ctx.isMultiTurn && latest !== snippet ? ` से लेकर “${latest}” तक` : ""} साफ़ दिखता है कि ‘${term}’${secondTerm && secondTerm !== term ? ` और ‘${secondTerm}’` : ""} सिर्फ़ शब्द नहीं, बल्कि आप दोनों के बीच के गहरे अपनेपन का हिस्सा हैं।`;
    const gemByAnchor: Partial<Record<AnchorKey, string>> = {
      food_ritual: `${gemLead} खाने-पीने या ‘${term}’ जैसी साधारण चीज़ को साथ याद करना दिखाता है कि आपकी खुशी बड़े दिखावों की मोहताज नहीं।`,
      weather_outing: `${gemLead} ‘${term}’${timeBit} के माहौल को साथ महसूस करना आपकी यादों की सबसे ख़ूबसूरत पूँजी बन रहा है।`,
      appearance_noticed: `${gemLead} इतनी छोटी बात (‘${term}’) पर ध्यान देना साबित करता है कि नज़रों में प्यार और कद्र दोनों ज़िंदा हैं।`,
      gift_milestone: `${gemLead} ‘${term}’ की भावना दिल को इसलिए छूती है क्योंकि इसमें वक़्त और सोच—दोनों शामिल हैं।`,
      work_exhaustion: `${gemLead} थकान भरे दिन में भी सबसे पहले एक-दूसरे को ढूँढना बताता है कि आपका रिश्ता सुरक्षित घर जैसा है।`,
      missing_longing: `${gemLead} यह याद केवल दूरी की नहीं, बल्कि साथ बिताए पलों की मिठास की पहचान है।`,
      care_checkin: `${gemLead} बिना कहे यूँ हालचाल पूछ लेना ही रोज़ के प्यार का सबसे सच्चा रूप होता है।`,
      playful_banter: `${gemLead} जब हँसी-मज़ाक़ इतना सहज हो, तो समझ लीजिए दोनों के बीच कोई बनावट नहीं है।`,
      gratitude_safe: `${gemLead} शब्दों में इतना खुला आभार तभी आता है जब दिल को सामने वाले पर पूरा भरोसा हो।`,
    };
    const coreInsightBody =
      gemByAnchor[ctx.primary] ??
      `${gemLead} जिस सादगी से भावना व्यक्त हुई है, वह सामने वाले के दिन को सच में ख़ास बना सकती है।`;

    const sparkByAnchor: Partial<Record<AnchorKey, string>> = {
      food_ritual: `‘${term}’ की बात चली ही है तो अगले मिलने पर उसी की एक छोटी ‘नो-फ़ोन ट्रीट’ पक्की कर लें—या अभी सरप्राइज़ में वही भेजकर चौंका दें।`,
      weather_outing: `‘${term}’${timeBit} वाली इस याद से जुड़ी एक पुरानी तस्वीर या पसंदीदा गाना अभी शेयर करें और अगली ऐसी ही सैर की तारीख तय करें।`,
      appearance_noticed: `सिर्फ़ ‘अच्छा लगा’ कहने के बजाय ठीक वही एक छोटी बात लिखें जो ‘${term}’ में आपको सबसे ख़ास लगी—यह तारीफ़ दिन बना देगी।`,
      gift_milestone: `‘${term}’ से जुड़े इस एहसास को एक दो-लाइन के वॉइस नोट में रिकॉर्ड करके भेज दें—पढ़ने से ज़्यादा सुनकर दिल खिलेगा।`,
      work_exhaustion: `अभी लंबी बातों का दबाव न डालें; ‘${term}’ के बाद 10 मिनट आराम से सुकून वाली कॉल करें या उनकी पसंद की कोई छोटी चीज़ ऑर्डर कर दें।`,
      missing_longing: `‘${term}’ वाली भावना को अगले कदम में बदलें—अभी 15 सेकंड की एक प्यारी वॉइस लाइन भेजकर मिलने का अगला छोटा प्लान बता दें।`,
      care_checkin: `इस ‘${term}’ वाली परवाह का जवाब एक प्यारी सी सेल्फ़ी या ‘पहुँचते ही आवाज़ सुननी है’ जैसे नर्म संदेश से दें।`,
      playful_banter: `‘${term}’ वाली इसी मस्ती को आगे बढ़ाएँ—एक मज़ेदार शर्त या इस वीकेंड का कोई छोटा प्यारा चैलेंज रख लें।`,
      gratitude_safe: `आज रात सोने से पहले ठीक एक कारण लिखकर भेजें कि ‘${term}’ जैसा एहसास आपको उनमें क्यों पसंद है।`,
    };
    const sparkBody =
      sparkByAnchor[ctx.primary] ??
      `“${truncateClause(latest, 40)}” वाली इस प्यारी बात को यहीं न छोड़ें—आज इसी से जुड़ी एक 15-सेकंड की वॉइस क्लिप या छोटी याद शेयर कर दें।`;

    const replyByAnchor: Partial<Record<AnchorKey, { message: string; reason: string }>> = {
      food_ritual: {
        message: `‘${term}’ सुनते ही मन ललचा गया—अगली बार साथ में वही पक्का, और बिल मेरी तरफ़ से!`,
        reason: `‘${term}’ के ज़िक्र को तुरंत एक प्यारे प्लान से जोड़ना उत्साह बढ़ाता है।`,
      },
      weather_outing: {
        message: `‘${term}’${timeBit} वाला पल सच में बहुत ख़ास था—तुम्हारे साथ साधारण सा मौसम भी यादगार बन जाता है।`,
        reason: "उसी पल का नाम लेकर तारीफ़ करने से पुरानी खुशी ताज़ा होती है।",
      },
      appearance_noticed: {
        message: `तुम इतनी बारीकी से ‘${term}’ जैसी चीज़ें देख लेते हो, यही बात मेरे दिल को सबसे ज़्यादा छूती है।`,
        reason: "नोटिस किए जाने की कद्र करने से दोनों के बीच गर्माहट बढ़ती है।",
      },
      gift_milestone: {
        message: `‘${term}’ को मैं हमेशा सँभालकर रखूँगा—तुम्हारे जज़्बात ही मेरे लिए सबसे बड़ा तोहफ़ा हैं।`,
        reason: "तोहफ़े या पल की भावना को नाम देने से खुशी कई गुना बढ़ जाती है।",
      },
      work_exhaustion: {
        message: `‘${term}’ की वजह से दिन भारी रहा न—बस घर पहुँचकर थोड़ा आराम करो, फिर सुकून से सिर्फ़ तुम्हारी बातें सुनूँगा।`,
        reason: "थकान को समझकर हल्कापन देने से सामने वाले को गहरा सहारा मिलता है।",
      },
      missing_longing: {
        message: `तुम्हारी ‘${term}’ पढ़ते ही चेहरे पर मुस्कान आ गई—बस जल्दी से मिलकर कुछ देर बिना घड़ी देखे बैठना है साथ।`,
        reason: "याद का सीधा और सच्चा जवाब रिश्ते में नज़दीकी गहरा करता है।",
      },
      care_checkin: {
        message: `तुम्हारी इस छोटी सी ‘${term}’ वाली परवाह से ही दिन सँवर जाता है—तुम भी अपना ख़ास ख़्याल रखना।`,
        reason: "परवाह को उसी नरमी से लौटाने पर भरोसा और मज़बूत होता है।",
      },
      playful_banter: {
        message: `तुम्हारी यही ‘${term}’ वाली अदा सबसे प्यारी है—मिलो कभी, हिसाब वहीं बराबर करेंगे!`,
        reason: "मज़ाक़ को उसी हल्के-फुल्के अंदाज़ में आगे बढ़ाना चैट को ज़िंदा रखता है।",
      },
    };
    const nextMove = replyByAnchor[ctx.primary] ?? {
      message: `“${truncateClause(latest, 38)}” पढ़कर सच में बहुत अच्छा लगा—तुम्हारे साथ हर छोटी बात भी दिल को सुकून देती है।`,
      reason: "चैट की पंक्ति पर सीधा और दिल से दिया जवाब सामने वाले को ख़ास महसूस कराता है।",
    };

    const metaMap: Partial<Record<AnchorKey, string>> = {
      food_ritual: "छोटी ख़ुशियाँ • सुकून",
      weather_outing: "यादगार पल • अपनापन",
      appearance_noticed: "दिल से नज़दीकी",
      gift_milestone: "अनमोल एहसास",
      work_exhaustion: "थकान में सहारा",
      missing_longing: "प्यारी चाहत",
      care_checkin: "सच्ची परवाह",
      playful_banter: "बेफ़िक्र हँसी",
    };

    return {
      detected_language: "hindi",
      detected_mood: "happy_connection",
      visual_meter: {
        left_label: "गर्माहट",
        left_pct: warmthPct,
        right_label: "नज़दीकी",
        right_pct: closenessPct,
        headline,
        subline,
      },
      core_insight_title: "चैट में छिपा खूबसूरत पल",
      core_insight_body: coreInsightBody,
      guidance_box: {
        type: "spark",
        title: "अगली प्यारी चिंगारी",
        body: sparkBody,
      },
      next_move: {
        label: "अगला प्यार भरा जवाब",
        message: nextMove.message,
        reason: nextMove.reason,
      },
      takeaway_or_card: {
        type: "vibe_card",
        title: "हमारे आज के पल का वाइब कार्ड",
        body: `“‘${term}’ जैसी छोटी बातों में ही वो सुकून छिपा होता है, जिसे हम पूरी ज़िंदगी याद रखते हैं।”`,
        meta: metaMap[ctx.primary] ?? "सुकून और अपनापन",
      },
      ...(safetyNote ? { safety_note: safetyNote } : {}),
    };
  }

  if (lang === "hinglish") {
    const headlineMap: Partial<Record<AnchorKey, string>> = {
      food_ritual: `Asli vibe: ‘${term}’ jaisi chhoti sharing mein hi aapka sabse pyara sukoon chhupa hai.`,
      weather_outing: `Asli vibe: ‘${term}’${timeBit} wale simple moment ko ek pyaari memory bana dena.`,
      appearance_noticed: `Asli vibe: ‘${term}’ jaisi chhoti detail ko notice karke dil se special feel karana.`,
      gift_milestone: `Asli vibe: ‘${term}’ ke peeche ki thoughtfulness jo seedhe dil tak pahunchi hai.`,
      work_exhaustion: `Asli vibe: din bhar ki ‘${term}’ ke baad bhi ek-doosre mein sukoon aur ghar dhoondhna.`,
      missing_longing: `Asli vibe: busy din ke beech bhi ‘${term}’ mein chhupi ek pyari si chahat.`,
      care_checkin: `Asli vibe: bina dikhawe ke ‘${term}’ poochkar roz ka pyar nibhana.`,
      playful_banter: `Asli vibe: ‘${term}’ wali easy masti jahan dono bilkul bina filter hote hain.`,
      gratitude_safe: `Asli vibe: ‘${term}’ jaisa sachha comfort—jahan bas saath hona kaafi lagta hai.`,
    };
    const headline =
      headlineMap[ctx.primary] ??
      `Asli vibe: “${truncateClause(latest, 44)}” mein dikhta hua genuine comfort aur apnapan.`;

    const subline = ctx.isMultiTurn
      ? `Last line (“${truncateClause(latest, 38)}”) bata rahi hai ki is chat mein zero formalities aur poora comfort hai.`
      : `‘${term}’ se judi yeh line dikhati hai ki aap dono ek-doosre ki safe space ban chuke ho.`;

    const gemLead =
      ctx.isDialogue && ctx.partnerTurn && ctx.youTurn
        ? `Screenshot mein Partner (“${truncateClause(ctx.partnerTurn, 42)}”) aur You (“${truncateClause(ctx.youTurn, 42)}”) dono ke beech ‘${term}’${secondTerm && secondTerm !== term ? ` aur ‘${secondTerm}’` : ""} bilkul effortless warmth aur apnapan dikha rahe hain.`
        : `Chat mein “${snippet}”${ctx.isMultiTurn && latest !== snippet ? ` aur “${latest}”` : ""} padh kar saaf lagta hai ki ‘${term}’${secondTerm && secondTerm !== term ? ` aur ‘${secondTerm}’` : ""} sirf casual baatein nahi, balki aapke bond ka sabse sweet hissa hain.`;
    const gemByAnchor: Partial<Record<AnchorKey, string>> = {
      food_ritual: `${gemLead} ‘${term}’ jaisi simple cheez ko yaad rakhna dikhata hai ki aapke liye saath baithna luxury se badhkar hai.`,
      weather_outing: `${gemLead} ‘${term}’${timeBit} jaise random moments aapke rishte ki woh memories ban rahe hain jo hamesha yaad rehti hain.`,
      appearance_noticed: `${gemLead} Jab koi ‘${term}’ itni pyaari nazar se notice karta hai, toh saamne wale ko bina kahe apni value mehsoos hoti hai.`,
      gift_milestone: `${gemLead} ‘${term}’ mein jo emotional effort chhupa hai, wahi uss moment ko itna timeless bana raha hai.`,
      work_exhaustion: `${gemLead} Jab ‘${term}’ se poora din thak jaaye aur phir bhi pehla khayal ek-doosre ka aaye, wahi sabse sachhi closeness hai.`,
      missing_longing: `${gemLead} Yeh chahat sirf doori ki nahi, balki ek-doosre ki presence se milne wale sukoon ki nishani hai.`,
      care_checkin: `${gemLead} Chhoti si ‘${term}’ ki fikar dikhana batata hai ki pyar yahan roz ke chhote gestures mein zinda hai.`,
      playful_banter: `${gemLead} Itni natural hasi-mazaak tabhi aati hai jab rishte mein dar nahi, poori emotional safety hoti hai.`,
      gratitude_safe: `${gemLead} Dil se thankfulness aur ‘${term}’ feel karna dikhata hai ki aap dono ek-doosre ko take for granted nahi lete.`,
    };
    const coreInsightBody =
      gemByAnchor[ctx.primary] ??
      `${gemLead} Ismein zero pretence aur poori warmth hai—chhoti line ke peeche kaafi gehra attachment dikh raha hai.`;

    const sparkByAnchor: Partial<Record<AnchorKey, string>> = {
      food_ritual: `Jab ‘${term}’ ki baat chal hi rahi hai, toh aaj-kal mein usi ‘${term}’ ki chhoti unplanned treat rakh lo—ya surprise mein bhej kar smile le aao.`,
      weather_outing: `‘${term}’${timeBit} wali is vibe ko miss mat karo—uss moment ki koi photo ya uss mood ka gaana abhi share karke next plan chhed do.`,
      appearance_noticed: `Sirf ‘cute/nice’ pe mat ruko—‘${term}’ mein exactly kaunsi cheez sabse zyada pasand aayi woh 1 specific line mein likh bhejo.`,
      gift_milestone: `‘${term}’ par aaye is emotion ko capture karne ke liye ek 20-second voice note bhejo jismein batao uss pal mein kaisa feel hua.`,
      work_exhaustion: `Abhi heavy demands mat rakho—‘${term}’ ki thakan utaarne ke liye ek calm voice note bhejo ya chhota comfort snack order karke surprise do.`,
      missing_longing: `Is ‘${term}’ mood ko ek real moment mein badlo—ek cute selfie bhejo aur agle meet-up ka chhota time fix karo.`,
      care_checkin: `Is ‘${term}’ wali parwah ko wapas pyaar se lock karo—‘pahunch kar ek text aur 2-min ki voice call pakki’ wala cute rule banao.`,
      playful_banter: `‘${term}’ wali yeh playful energy mast hai—ab ek cute si shart (loser treats next outing!) lagakar banter ko aage badhao.`,
      gratitude_safe: `Aaj sone se pehle chat mein exactly ek chhoti aadat likho jo unki aapko ‘${term}’ feel karati hai.`,
    };
    const sparkBody =
      sparkByAnchor[ctx.primary] ??
      `“${truncateClause(latest, 40)}” par isi moment mein build karo—ek quick 15-sec voice note ya chhoti photo bhejkar is pyaare mood ko aur real bana do.`;

    const replyByAnchor: Partial<Record<AnchorKey, { message: string; reason: string }>> = {
      food_ritual: {
        message: `‘${term}’ ka naam lete hi dil aa gaya—done raha, is baar hum dono saath mein wahi enjoy karenge, no excuses!`,
        reason: `Unki exact ‘${term}’ wali baat ko ek excited shared plan mein badalne se chat aur lively hoti hai.`,
      },
      weather_outing: {
        message: `‘${term}’${timeBit} wala time sach mein alag hi sukoon tha—tumhare saath sabse simple moments bhi favourite memory ban jaate hain.`,
        reason: "Uss exact scene ko yaad karke bolna nostalgia aur romance dono badhata hai.",
      },
      appearance_noticed: {
        message: `Jis tarah tum itni pyari nazar se ‘${term}’ notice kar lete ho na, sach mein poora din ban jaata hai.`,
        reason: "Notice hone ki khushi ko seedha express karne se appreciation double hoti hai.",
      },
      gift_milestone: {
        message: `‘${term}’ sirf ek cheez nahi hai, mere liye yeh hamesha yaad rehne wala ehsaas hai—thank you itna khaas feel karane ke liye.`,
        reason:
          "Milestone ke peeche ki feeling naam karne se saamne wale ki mehnat poori tarah vasool lagti hai.",
      },
      work_exhaustion: {
        message: `Aaj ‘${term}’ ne kaafi nichod liya hoga na—bas aaram se rest karo, thodi der mein bina kisi stress ke sirf tumhari baat sununga.`,
        reason: "Thakan ke waqt pressure na daal kar sukoon dene se bond aur gehra hota hai.",
      },
      missing_longing: {
        message: `Tumhari ‘${term}’ wali line padh kar sach mein dil khush ho gaya—bas ab wait nahi ho raha, jaldi milke aaram se baithna hai.`,
        reason: "Longing ko match karne se saamne wale ko lagta hai feelings barabar hain.",
      },
      care_checkin: {
        message: `Itne pyaar se ‘${term}’ ka dhyaan rakhne ke liye thank you—ab thoda rest tum bhi karna aur update zaroor dena.`,
        reason: "Care ko warmth ke saath mirror karne se safe space aur mazboot hoti hai.",
      },
      playful_banter: {
        message: `Yeh ‘${term}’ wali masti sirf tumhare saath hi jamti hai—agli baar milo toh iska double hisaab hoga!`,
        reason: "Usi mazaak pe khelne se chemistry aur fun spark dono barkaraar rehte hain.",
      },
    };
    const nextMove = replyByAnchor[ctx.primary] ?? {
      message: `“${truncateClause(latest, 38)}” padh ke jo sukoon mila hai na, words kam pad jaayein—bas hamesha aise hi rehna mere saath.`,
      reason:
        "Chat ki aakhiri line ko seedhe dil se acknowledge karna is pal ko aur khaas bana deta hai.",
    };

    const metaMap: Partial<Record<AnchorKey, string>> = {
      food_ritual: "Little Rituals • Sukoon",
      weather_outing: "Core Memory • Warmth",
      appearance_noticed: "Noticed & Adored",
      gift_milestone: "Heartfelt Milestone",
      work_exhaustion: "After-Work Comfort",
      missing_longing: "Sweet Longing",
      care_checkin: "Gentle Care",
      playful_banter: "Easy Laughter",
    };

    return {
      detected_language: "hinglish",
      detected_mood: "happy_connection",
      visual_meter: {
        left_label: "Warmth",
        left_pct: warmthPct,
        right_label: "Closeness",
        right_pct: closenessPct,
        headline,
        subline,
      },
      core_insight_title: "Hidden Gem in Chat",
      core_insight_body: coreInsightBody,
      guidance_box: {
        type: "spark",
        title: "Next Spark Idea",
        body: sparkBody,
      },
      next_move: {
        label: "Next Move Reply",
        message: nextMove.message,
        reason: nextMove.reason,
      },
      takeaway_or_card: {
        type: "vibe_card",
        title: "Couple Vibe Card",
        body: `“‘${term}’ jaisi chhoti-chhoti baaton mein jo sukoon milta hai, wahi kisi bhi rishte ki sabse asli daulat hoti hai.”`,
        meta: metaMap[ctx.primary] ?? "Pure Sukoon • Safe Space",
      },
      ...(safetyNote ? { safety_note: safetyNote } : {}),
    };
  }

  const headlineMap: Partial<Record<AnchorKey, string>> = {
    food_ritual: `Core vibe: turning everyday rituals around '${term}' into pure comfort together.`,
    weather_outing: `Core vibe: keeping shared memories around '${term}'${timeBit} effortlessly alive.`,
    appearance_noticed: `Core vibe: noticing the small details around '${term}' that make someone feel truly seen.`,
    gift_milestone: `Core vibe: thoughtful tenderness in '${term}' that goes straight to the heart.`,
    work_exhaustion: `Core vibe: reaching for each other as a calm refuge right after a heavy '${term}' day.`,
    missing_longing: `Core vibe: quiet affection showing through '${term}' even across busy hours.`,
    care_checkin: `Core vibe: everyday devotion tucked naturally inside checking in on '${term}'.`,
    playful_banter: `Core vibe: effortless laughter around '${term}' where both of you stay completely real.`,
    gratitude_safe: `Core vibe: deep appreciation and emotional ease wrapped around '${term}'.`,
  };
  const headline =
    headlineMap[ctx.primary] ??
    `Core vibe: genuine ease and unforced warmth shining through “${truncateClause(latest, 44)}”.`;

  const subline = ctx.isMultiTurn
    ? `Ending on “${truncateClause(latest, 38)}” shows how comfortable and emotionally safe your dynamic feels.`
    : `This moment around '${term}' highlights effortless affection without any performative pressure.`;

  const gemLead =
    ctx.isDialogue && ctx.partnerTurn && ctx.youTurn
      ? `Across this chat exchange, both Partner (“${truncateClause(ctx.partnerTurn, 42)}”) and You (“${truncateClause(ctx.youTurn, 42)}”) share effortless warmth around '${term}'${secondTerm && secondTerm !== term ? ` and '${secondTerm}'` : ""}.`
      : `Reading “${snippet}”${ctx.isMultiTurn && latest !== snippet ? ` alongside “${latest}”` : ""}, what stands out is how '${term}'${secondTerm && secondTerm !== term ? ` and '${secondTerm}'` : ""} act like a private shorthand for care between you two.`;
  const gemByAnchor: Partial<Record<AnchorKey, string>> = {
    food_ritual: `${gemLead} Sharing joy over '${term}' shows that ordinary routines feel richer simply because they're with you.`,
    weather_outing: `${gemLead} Holding onto that '${term}'${timeBit} moment is how couples build an inner world of shared memories.`,
    appearance_noticed: `${gemLead} Catching and naming '${term}' tells your partner you are truly paying attention, not skimming past them.`,
    gift_milestone: `${gemLead} The emotional weight of '${term}' lands deeply because thoughtfulness shines through every detail.`,
    work_exhaustion: `${gemLead} Looking to each other right after draining '${term}' stress proves you have become each other's emotional exhale.`,
    missing_longing: `${gemLead} Missing someone softly like this speaks to how grounding your time together feels.`,
    care_checkin: `${gemLead} Unprompted check-ins around '${term}' are everyday loyalty worn lightly.`,
    playful_banter: `${gemLead} Humor this easy only blooms when neither partner has to walk on eggshells.`,
    gratitude_safe: `${gemLead} Expressing gratitude out loud keeps warmth visible instead of silently assumed.`,
  };
  const coreInsightBody =
    gemByAnchor[ctx.primary] ??
    `${gemLead} There's unhurried warmth here—being around each other genuinely feels like a relief rather than work.`;

  const sparkByAnchor: Partial<Record<AnchorKey, string>> = {
    food_ritual: `Keep the '${term}' thread rolling—put a low-key '${term}' hangout on the calendar this week or surprise them with their favorite version of it.`,
    weather_outing: `Don't let that '${term}'${timeBit} glow fade—drop a photo or song that matches that mood right now and tease round two.`,
    appearance_noticed: `Go one step deeper than 'nice'—name the exact detail about '${term}' that made you smile so they carry that glow all day.`,
    gift_milestone: `Capture what '${term}' meant in a quick 20-second voice note tonight so they can hear the warmth in your actual voice.`,
    work_exhaustion: `Don't add extra pressure after '${term}'—send a short calming voice note or handle a tiny errand/comfort snack for them tonight.`,
    missing_longing: `Turn '${term}' into momentum—send a quick candid photo from your day and propose a specific small window to catch up soon.`,
    care_checkin: `Echo that '${term}' thoughtfulness back—pair your reply with one gentle reminder for them to rest or update you when they're settled.`,
    playful_banter: `Ride this '${term}' playful wave—toss back a lighthearted dare or mini bet for your next hangout.`,
    gratitude_safe: `Before sleep tonight, name one tiny habit of theirs that gave you that exact '${term}' feeling today.`,
  };
  const sparkBody =
    sparkByAnchor[ctx.primary] ??
    `Build right onto “${truncateClause(latest, 40)}”—reply with a quick 15-second voice note or candid snapshot that deepens this exact moment.`;

  const replyByAnchor: Partial<Record<AnchorKey, { message: string; reason: string }>> = {
    food_ritual: {
      message: `Now you've got me craving '${term}' too—next time we're doing it properly together, my treat!`,
      reason: `Turning their '${term}' mention into an easy upcoming plan keeps excitement warm.`,
    },
    weather_outing: {
      message: `That '${term}'${timeBit} moment keeps playing in my head too—somehow everything ordinary feels ten times brighter with you.`,
      reason: "Replaying that specific scene shows how vividly you treasure time together.",
    },
    appearance_noticed: {
      message: `The fact that you noticed '${term}' like that honestly just melted my whole day.`,
      reason: "Affirming being seen reinforces attentiveness in the sweetest way.",
    },
    gift_milestone: {
      message: `I'm keeping '${term}' close forever—not just for what it is, but for how deeply cared-for you made me feel.`,
      reason: "Connecting the gesture to how it made you feel honors the thought behind it.",
    },
    work_exhaustion: {
      message: `Sounds like '${term}' took a lot out of you today—just unwind first, and I'm right here whenever you want easy, zero-pressure company.`,
      reason: "Offering soft presence instead of demands feels deeply comforting after a long day.",
    },
    missing_longing: {
      message: `Reading your message just softened my whole day—counting down until we get real unhurried time together soon.`,
      reason: "Matching their longing clearly makes closeness feel mutual and safe.",
    },
    care_checkin: {
      message: `Thank you for checking in on '${term}' so gently—please take a slow breath for yourself too today.`,
      reason: "Returning care with equal tenderness keeps warmth balanced.",
    },
    playful_banter: {
      message: `Only you can pull off '${term}' energy like that—wait till I see you next, I'm bringing full payback banter!`,
      reason: "Matching playful rhythm keeps flirting effortless and alive.",
    },
  };
  const nextMove = replyByAnchor[ctx.primary] ?? {
    message: `Reading “${truncateClause(latest, 38)}” genuinely lifted my mood—grateful for how easy and real it feels just being us.`,
    reason:
      "Responding directly to their last line makes the warmth feel personal rather than scripted.",
  };

  const metaMap: Partial<Record<AnchorKey, string>> = {
    food_ritual: "Little Rituals",
    weather_outing: "Core Memory",
    appearance_noticed: "Seen & Adored",
    gift_milestone: "Deeply Cherished",
    work_exhaustion: "Calm Refuge",
    missing_longing: "Sweet Longing",
    care_checkin: "Gentle Care",
    playful_banter: "Effortless Joy",
  };

  return {
    detected_language: "english",
    detected_mood: "happy_connection",
    visual_meter: {
      left_label: "Warmth",
      left_pct: warmthPct,
      right_label: "Closeness",
      right_pct: closenessPct,
      headline,
      subline,
    },
    core_insight_title: "Hidden Gem in Chat",
    core_insight_body: coreInsightBody,
    guidance_box: {
      type: "spark",
      title: "Next Spark Idea",
      body: sparkBody,
    },
    next_move: {
      label: "Next Move Reply",
      message: nextMove.message,
      reason: nextMove.reason,
    },
    takeaway_or_card: {
      type: "vibe_card",
      title: "Couple Vibe Card",
      body: `“It's the little '${term}' moments between ordinary hours that quietly turn two people into home.”`,
      meta: metaMap[ctx.primary] ?? "Warmth & Ease",
    },
    ...(safetyNote ? { safety_note: safetyNote } : {}),
  };
}

export function normalizeDuoDecodeResult(raw: DuoDecodeResult, inputText: string): DuoDecodeResult {
  const mood = raw.detected_mood;
  const lang = raw.detected_language;
  const expectedGuidanceType = mood === "fight_tension" ? "trap" : "spark";
  const expectedCardType = mood === "fight_tension" ? "takeaway" : "vibe_card";
  const safetyNote = raw.safety_note ?? detectSafetyNote(inputText, lang);

  return {
    detected_language: lang,
    detected_mood: mood,
    visual_meter: {
      left_label: sanitizeTone(raw.visual_meter.left_label),
      left_pct: clampPct(raw.visual_meter.left_pct, mood === "fight_tension" ? 65 : 85),
      right_label: sanitizeTone(raw.visual_meter.right_label),
      right_pct: clampPct(raw.visual_meter.right_pct, mood === "fight_tension" ? 60 : 90),
      headline: sanitizeTone(raw.visual_meter.headline),
      subline: sanitizeTone(raw.visual_meter.subline),
    },
    core_insight_title: sanitizeTone(raw.core_insight_title),
    core_insight_body: sanitizeTone(raw.core_insight_body),
    guidance_box: {
      type: expectedGuidanceType,
      title: sanitizeTone(raw.guidance_box.title),
      body: sanitizeTone(raw.guidance_box.body),
    },
    next_move: {
      label: sanitizeTone(raw.next_move.label),
      message: sanitizeTone(raw.next_move.message),
      reason: sanitizeTone(raw.next_move.reason),
    },
    takeaway_or_card: {
      type: expectedCardType,
      title: sanitizeTone(raw.takeaway_or_card.title),
      body: sanitizeTone(raw.takeaway_or_card.body),
      ...(raw.takeaway_or_card.meta
        ? { meta: sanitizeTone(raw.takeaway_or_card.meta) }
        : mood === "happy_connection"
          ? {
              meta:
                lang === "hindi"
                  ? "प्यारा पल"
                  : lang === "hinglish"
                    ? "Pure Sukoon"
                    : "Warmth & Ease",
            }
          : {}),
    },
    ...(raw.mistake_breakdown
      ? {
          mistake_breakdown: {
            title: sanitizeTone(raw.mistake_breakdown.title),
            turning_point_quote: sanitizeTone(raw.mistake_breakdown.turning_point_quote),
            where_it_shifted: sanitizeTone(raw.mistake_breakdown.where_it_shifted),
            partner_mistake: sanitizeTone(raw.mistake_breakdown.partner_mistake),
            your_mistake: sanitizeTone(raw.mistake_breakdown.your_mistake),
            primary_gap: raw.mistake_breakdown.primary_gap,
            summary_verdict: sanitizeTone(raw.mistake_breakdown.summary_verdict),
          },
        }
      : {}),
    ...(safetyNote ? { safety_note: sanitizeTone(safetyNote) } : {}),
  };
}

export function analyzeCoupleConversation(text: string): DuoDecodeResult {
  const cleaned = cleanExtractedChatText(text) || text.trim();
  const lang = detectDecodeLanguage(cleaned);
  const { mood, fightScore, happyScore } = detectMoodScores(cleaned);

  const raw =
    mood === "happy_connection"
      ? buildHappyFallback(cleaned, lang, happyScore, fightScore)
      : buildFightFallback(cleaned, lang, fightScore, happyScore);

  return normalizeDuoDecodeResult(raw, cleaned);
}
