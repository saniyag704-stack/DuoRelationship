import { DailyHabit, CoupleVibeCard } from "@/types";

export const DAILY_HABITS_POOL: Omit<DailyHabit, "id" | "completed" | "dateKey" | "completedAt">[] = [
  {
    title: "The 10-Second Voice Tone Shift",
    category: "attunement",
    actionPrompt: "Send a 10-second voice note instead of a text today. Let them hear the warmth in your voice rather than guessing your inflection.",
    psychologicalWhy: "Text messaging strips 80% of human prosody (tone, pacing, warmth), frequently triggering micro-anxieties or misinterpreted coldness.",
    estimatedMinutes: 1,
  },
  {
    title: "Unsolicited Micro-Appreciation",
    category: "appreciation",
    actionPrompt: "Acknowledge one invisible thing your partner handled recently (e.g., ordering groceries, calming a situation, or simply being resilient).",
    psychologicalWhy: "Dr. John Gottman's research shows thriving relationships maintain a 5:1 ratio of positive-to-negative interactions during conflict, built on daily appreciation reserves.",
    estimatedMinutes: 2,
  },
  {
    title: "Curiosity Over Assumption",
    category: "vulnerability",
    actionPrompt: "Ask: 'What felt like the heaviest part of your day today?' and just listen for 2 minutes without attempting to fix it.",
    psychologicalWhy: "Attachment theory emphasizes 'emotional containment' — feeling heard without premature problem-solving creates neurobiological safety.",
    estimatedMinutes: 3,
  },
  {
    title: "The Evening Transition Anchor",
    category: "attunement",
    actionPrompt: "Before diving into dinner or screen time, share a 6-second hug or hold hands quietly for 3 deep breaths.",
    psychologicalWhy: "A 6-second physical embrace stimulates oxytocin release and downregulates the sympathetic nervous system after workday stress.",
    estimatedMinutes: 1,
  },
  {
    title: "The Low-Stakes Vulnerability Bid",
    category: "playfulness",
    actionPrompt: "Share a random thought or funny memory from your week with zero expectation of an immediate reply: 'Thinking about that silly moment in Bombay...'",
    psychologicalWhy: "Dr. Gottman's 'emotional bids' are tiny invitations to connect. Bids made without pressure build emotional bank accounts effortlessly.",
    estimatedMinutes: 2,
  },
];

export const COUPLE_VIBE_ARCHETYPES: CoupleVibeCard[] = [
  {
    id: "calm-anchor-passionate-storm",
    archetype: "The Calm Anchor & The Passionate Storm",
    tagline: "Grounding depth meets vibrant emotional courage",
    partnerOneRole: "The Calm Anchor (Grounded, Steady, Deep Thinker)",
    partnerTwoRole: "The Passionate Storm (Expressive, Catalytic, Heart-led)",
    superpower: "De-escalating heated moments into grounded mutual empathy within 10 minutes",
    growthEdge: "Giving each other 15 minutes of quiet decompression before discussing complex logistics",
    harmonyScore: 92,
    unlockedAt: new Date().toISOString(),
    colorGradient: "from-amber-700/30 via-rose-900/40 to-obsidian-950",
    quote: "One holds the center, while the other breathes fire and wonder into life.",
    confidentialChatCount: 14,
  },
  {
    id: "silent-guardian-radiant-sun",
    archetype: "The Silent Guardian & The Radiant Sun",
    tagline: "Quiet loyalty meets infectious emotional warmth",
    partnerOneRole: "The Silent Guardian (Acts of Service, Observant)",
    partnerTwoRole: "The Radiant Sun (Words of Affirmation, Spontaneous Joy)",
    superpower: "Turning high-pressure weeks into a sanctuary of understated teamwork",
    growthEdge: "Articulating unspoken expectations before they turn into silent fatigue",
    harmonyScore: 89,
    unlockedAt: new Date().toISOString(),
    colorGradient: "from-rose-800/30 via-gold-900/40 to-obsidian-950",
    quote: "Where quiet devotion meets boundless emotional sunshine.",
    confidentialChatCount: 8,
  },
  {
    id: "twin-strategists-soulmates",
    archetype: "The Dual Visionaries",
    tagline: "Intellectual banter rooted in deep emotional security",
    partnerOneRole: "The Strategic Architect (Analytical, Thoughtful)",
    partnerTwoRole: "The Intuitive Seer (Perceptive, Empathetic Visionary)",
    superpower: "Solving relationship bottlenecks with radical transparency and deep mutual respect",
    growthEdge: "Remembering to transition from intellectual problem-solving into gentle bodily affection",
    harmonyScore: 95,
    unlockedAt: new Date().toISOString(),
    colorGradient: "from-gold-600/30 via-obsidian-850 to-rose-950",
    quote: "A partnership of sharp minds and unconditionally tender hearts.",
    confidentialChatCount: 22,
  },
];

export const SAMPLE_CHATS = [
  {
    id: "chat-sample-angry-hinglish",
    label: "🔥 Angry Mode: Cancelled Weekend / Friends vs Me",
    mode: "angry_fight" as const,
    language: "hinglish",
    rawText: `Partner: "Tumne phir se weekend plan cancel kar diya na? 'Achha thik hai, koi baat nahi', jaao apne doston ke saath hi party karo. Mera toh waise bhi koi scene nahi hai tumhari life mein."
You: "Yaar unhone bohot pehle plan banaya tha! Tum har baar drama kyu create karti ho?"`,
    subtext: "'Jaao apne doston ke saath' means: 'I felt so discarded when our plans got bumped. I am exhausted of feeling like your second choice behind everyone else.'",
  },
  {
    id: "chat-sample-dry-reply",
    label: "🤔 Overthinking: The 1-Word 'K / Hmm / Thik Hai' Freeze",
    mode: "overthinking_dry" as const,
    language: "hinglish",
    rawText: `You: "Hey baby, kaisa tha din? Main soch raha tha aaj dinner pe kahi bahar chalein saath mein ❤️"
Partner: "k"
You: "Kuch hua hai kya? Sab theek?"
Partner: "haan sab thik hai. mujhe kaam hai abhi."`,
    subtext: "'k / sab thik hai' means: 'Something hurt me earlier and I am silently testing whether you will notice my quiet withdrawal or simply ignore it.'",
  },
  {
    id: "chat-sample-misunderstanding",
    label: "💔 Misunderstanding: Innocent Comment Taken as Criticism",
    mode: "misunderstanding" as const,
    language: "hinglish",
    rawText: `You: "Aise kapde pehen ke jaa rahe ho kya function mein? Thoda simple nahi lag raha?"
Partner: "Matlab tumhe hamesha mere dressing sense mein kami hi dikhti hai na? Theek hai, main jaa hi nahi rahi function mein, tum akele jao."
You: "Arrey main bas normal puch raha tha, itna hyper kyu ho rahi ho?!"`,
    subtext: "A casual query triggered a deep core wound of: 'You are embarrassed of me, and you don't find me attractive or adequate.'",
  },
  {
    id: "chat-sample-chores-load",
    label: "🧹 Friction: Unequal Mental Load & Chores",
    mode: "angry_fight" as const,
    language: "hinglish",
    rawText: `Partner: "Main subah se akele hi poora ghar aur grocery sambhal rahi hoon. Tum bas sofe pe baith ke reels scroll kar rahe ho. Main tumhari maid nahi hoon!"
You: "Main din bhar office mein thak ke aaya hoon! 10 minute aaram bhi nahi kar sakta kya?"`,
    subtext: "'Main tumhari maid nahi hoon' means: 'I am drowning under the invisible mental load. I don't just want physical help; I need to feel like you care about my exhaustion.'",
  },
  {
    id: "chat-sample-jealousy",
    label: "👀 Overthinking: Midnight Online Activity / Insecurity",
    mode: "overthinking_dry" as const,
    language: "hinglish",
    rawText: `Partner: "Tum kal raat 2 AM tak WhatsApp pe online kisse baat kar rahe the? Mujhse toh bola tha 12 baje neend aa rahi hai."
You: "Arrey college ke group mein friends meme bhej rahe the! Ab kya main group chats bhi na dekhu? Tumhara shak badhta hi jaa raha hai."`,
    subtext: "'Online kisse baat kar rahe the' means: 'My anxious attachment was triggered by the mismatch in your words. I am terrified of losing your emotional exclusivity.'",
  },
  {
    id: "chat-sample-vibe-flirt",
    label: "✨ Vibe Check: Soft Mid-Day Connection Check",
    mode: "just_vibe" as const,
    language: "hinglish",
    rawText: `Partner: "Bohot hectic day hai office mein aaj... mann hi nahi lag raha kaam mein bilkul 🥱"
You: "Mera bhi yahi haal hai, bas 6 PM hone ka wait kar raha hoon."
Partner: "Phir shaam ko kya program hai hamara? Ya phir se phone mein lage rahoge?"`,
    subtext: "'Phir se phone mein lage rahoge?' is an affectionate bid for undivided attention and romance after an exhausting workday.",
  },
];

type LocalizedHabitTranslation = {
  title: string;
  actionPrompt: string;
  psychologicalWhy: string;
};

const HABIT_TRANSLATIONS: Record<
  string,
  Record<"hinglish" | "hi", LocalizedHabitTranslation>
> = {
  "The 10-Second Voice Tone Shift": {
    hinglish: {
      title: "10-Second Pyaar Bhari Voice Note",
      actionPrompt:
        "Aaj text bhejne ke bajay ek 10-second ki pyaar bhari voice note bhejo. Unhe aapki aawaz mein apnapan aur warmth sunai degi, confusion nahi hoga 🤍",
      psychologicalWhy:
        "Text messages mein aawaz ka pyaar aur tone chhup jaata hai, jisse partner ko aksar rukhapan lag sakta hai — ek chhoti voice note dil ko turant sukoon deti hai.",
    },
    hi: {
      title: "10 सेकंड का प्यार भरा वॉइस नोट",
      actionPrompt:
        "आज टेक्स्ट मैसेज की जगह 10 सेकंड का एक प्यार भरा वॉइस नोट भेजें। शब्दों की जगह आपकी आवाज़ की मिठास उनके दिल को सुकून देगी 🤍",
      psychologicalWhy:
        "लिखे हुए टेक्स्ट में आवाज़ का स्नेह और भाव गायब हो जाते हैं, जिससे ग़लतफ़हमी होती है — छोटी सी आवाज़ रिश्ते में तुरंत अपनापन लाती है।",
    },
  },
  "Unsolicited Micro-Appreciation": {
    hinglish: {
      title: "Chhoti Si Dil Se Tareef",
      actionPrompt:
        "Partner ki kisi ek chhoti si mehnat ka shukriya bolo jo woh roz chup-chaap aapke liye karte hain — chahe woh ghar sambhalna ho ya aapko shant rakhna 💛",
      psychologicalWhy:
        "Dr. Gottman ki research kehti hai ki khushhaal couples har negative pal ke badle 5 positive pyaar bhare pal banate hain — chhoti tareef dil bhar deti hai.",
    },
    hi: {
      title: "बिना कहे दिल से तारीफ़",
      actionPrompt:
        "अपने साथी के किसी ऐसे छोटे काम की तारीफ़ करें जो वे चुपचाप रोज़ करते हैं — चाहे दिन भर की थकान के बाद मुस्कुराना हो या आपकी फ़िक्र करना 💛",
      psychologicalWhy:
        "रिश्तों की शोध कहती है कि खुशहाल जोड़ियाँ रोज़ छोटी-छोटी सकारात्मक बातों से प्यार का भरोसा मज़बूत करती हैं — सच्ची तारीफ़ मन को जोड़ती है।",
    },
  },
  "Curiosity Over Assumption": {
    hinglish: {
      title: "Sawaal Pyaar Se, Guess Nahi",
      actionPrompt:
        "Aaj unse pyaar se poochho: 'Aaj tumhare din ka sabse heavy ya thakaane wala hissa kya tha?' — aur bina advice diye bas 2 minute dil se suno 🫂",
      psychologicalWhy:
        "Bina beech mein toke ya solution diye sunna partner ko sabse zyada safe aur samjha hua mehsoos karata hai.",
    },
    hi: {
      title: "अंदाज़ा नहीं, प्यार से पूछना",
      actionPrompt:
        "आज उनसे प्यार से पूछें: 'आज तुम्हारे दिन का सबसे थकाने वाला पल क्या था?' — और बिना कोई सलाह दिए बस 2 मिनट पूरे मन से सुनें 🫂",
      psychologicalWhy:
        "बिना टोके और बिना तुरंत समाधान दिए सुनना साथी को सबसे ज़्यादा सुरक्षित और समझा हुआ महसूस कराता है।",
    },
  },
  "The Evening Transition Anchor": {
    hinglish: {
      title: "Shaam Ka 6-Second Pyaar Bhara Hug",
      actionPrompt:
        "Dinner ya phone mein lagne se pehle, bas 6 second ka ek pyaara hug do ya 3 gehri saanson tak unka haath pyaar se thaamo 🤍",
      psychologicalWhy:
        "6-second ka warm hug ya haath thaamna din bhar ka stress kam karta hai aur dimaag mein pyaar aur sukoon ke hormones badhata hai.",
    },
    hi: {
      title: "शाम का 6 सेकंड का सुकून भरा गले लगना",
      actionPrompt:
        "रात के काम या फ़ोन देखने से पहले, बस 6 सेकंड के लिए प्यार से गले लगें या 3 गहरी साँसों तक उनका हाथ थामे रहें 🤍",
      psychologicalWhy:
        "6 सेकंड का स्नेह भरा स्पर्श दिन भर का तनाव घटाता है और मन में सुरक्षा व प्यार के भाव तुरंत जगाता है।",
    },
  },
  "The Low-Stakes Vulnerability Bid": {
    hinglish: {
      title: "Bina Expectation Pyaara Khayal",
      actionPrompt:
        "Unhe bina kisi pressure ke ek sweet random yaad ya khayal bhejo: 'Abhi tumhari yaad aayi aur hamara woh funny moment yaad aa gaya ✨'",
      psychologicalWhy:
        "Bina kisi demand ke bheja gaya chhota sa pyaar bhara message rishte mein playfulness aur apnapan zinda rakhta hai.",
    },
    hi: {
      title: "बिना उम्मीद का प्यारा संदेश",
      actionPrompt:
        "बिना किसी शिकायत या तुरंत जवाब की उम्मीद के एक प्यारी बात भेजें: 'अभी अचानक तुम्हारा और हमारी उस हँसी का ख़्याल आ गया ✨'",
      psychologicalWhy:
        "बिना दबाव के भेजा गया छोटा सा स्नेह भरा संदेश रिश्ते में ताज़गी और अपनापन बनाए रखता है।",
    },
  },
};

export function getLocalizedHabit(
  habit: Omit<DailyHabit, "id" | "completed" | "dateKey" | "completedAt">,
  lang: "en" | "hi" | "hinglish"
) {
  if (lang === "en") {
    return {
      title: habit.title,
      actionPrompt: habit.actionPrompt,
      psychologicalWhy: habit.psychologicalWhy,
      categoryLabel: habit.category,
    };
  }

  const entry = HABIT_TRANSLATIONS[habit.title]?.[lang];
  const categoryMap: Record<string, Record<"hinglish" | "hi", string>> = {
    attunement: { hinglish: "Apnapan", hi: "अपनापन" },
    appreciation: { hinglish: "Tareef & Pyaar", hi: "तारीफ़ और प्यार" },
    vulnerability: { hinglish: "Dil Ki Baat", hi: "दिल की बात" },
    playfulness: { hinglish: "Masti & Pyaar", hi: "हँसी-ख़ुशी" },
    boundary: { hinglish: "Samajh", hi: "समझ" },
  };

  return {
    title: entry?.title ?? habit.title,
    actionPrompt: entry?.actionPrompt ?? habit.actionPrompt,
    psychologicalWhy: entry?.psychologicalWhy ?? habit.psychologicalWhy,
    categoryLabel: categoryMap[habit.category]?.[lang] ?? habit.category,
  };
}
