export type SimLanguage = "English" | "Hinglish" | "Hindi";
export type SimLanguagePreference = "auto" | SimLanguage;
export type PartnerMood = "hurt" | "guarded" | "softening" | "connected";

export type TopicKey =
  | "plans"
  | "replies"
  | "reassurance"
  | "trust"
  | "forgotten_date"
  | "listening"
  | "space"
  | "effort"
  | "general";

export type SuggestedAnswer = {
  id: string;
  label: string;
  text: string;
};

export type PartnerQuestionGuidance = {
  language: SimLanguage;
  topic: TopicKey;
  partnerFeeling: string;
  clearAnswerGuide: string;
  coachingTip: string;
  answers: SuggestedAnswer[];
};

export type SimScenario = {
  id: string;
  topic: TopicKey;
  title: Record<SimLanguage, string>;
  openingQuestion: Record<SimLanguage, string>;
  initialMood: PartnerMood;
  initialWarmth: number;
};

export type SimChatMessage = {
  from: "bot" | "me";
  text: string;
};

export type SimTurnInput = {
  userMessage: string;
  lastPartnerMessage: string;
  history?: SimChatMessage[];
  topic: TopicKey;
  mood: PartnerMood;
  warmth: number;
  turnCount: number;
  languagePref: SimLanguagePreference;
  usedPartnerReplies: string[];
};

export type SimTurnResult = {
  partnerReply: string;
  nextMood: PartnerMood;
  nextWarmth: number;
  nextTopic: TopicKey;
  guidance: PartnerQuestionGuidance;
  nudge: string;
};

type Localized = [english: string, hinglish: string, hindi: string];

function pick(lang: SimLanguage, [en, hiEn, hi]: Localized): string {
  return lang === "Hindi" ? hi : lang === "Hinglish" ? hiEn : en;
}

export function detectSimLanguage(text: string, pref: SimLanguagePreference = "auto"): SimLanguage {
  if (pref !== "auto") return pref;
  if (/[\u0900-\u097f]/.test(text)) return "Hindi";
  const hinglishHits =
    text.match(
      /\b(tum|tumhe|tumhara|tumhari|mujhe|mujhse|mujse|tujhe|tujhse|tujse|mera|meri|mere|kyun|kyu|kya|nahi|nahin|nhi|haan|han|hai|ho|hoon|hun|kar|karo|karte|karti|karta|krte|krti|krta|rahe|rahi|raha|batao|bata|pyar|pyaar|dil|bura|yaar|yrr|yr|abhi|mat|bhi|kaise|kaisi|samjho|samajh|maaf|suno|sunte|sunta|sunti|baat|aak|ek|baar|bar|mai|mein|please|jaan|baby)\b/gi,
    )?.length ?? 0;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (hinglishHits >= 2 || (words <= 6 && hinglishHits >= 1)) return "Hinglish";
  return "English";
}

export function detectTopic(text: string, fallback: TopicKey = "general"): TopicKey {
  if (
    /\b(love me|still love|changed|bored of me|just a habit)\b|\b(pyar kam|pyaar kam|aadat ban)\b|प्यार कम|आदत बन/i.test(
      text,
    )
  ) {
    return "reassurance";
  }
  if (
    /\b(cancel|cancelled|canceled|last minute|plans?|reschedule)\b|\b(plan cancel|milne ka plan)\b|प्लान|कैंसल/i.test(
      text,
    )
  ) {
    return "plans";
  }
  if (
    /\b(reply|seen|left on read|online for|ghost|didn't text|didnt text)\b|\b(seen karke|reply na|online the)\b|जवाब नहीं दिया|ऑनलाइन/i.test(
      text,
    )
  ) {
    return "replies";
  }
  if (
    /\b(trust|hide|hiding|phone|password|secret|lie|lying|cheating|jealous|who was)\b|\b(bharosa|shakk|chhupa|jhooth|kaun tha|kaun thi)\b|भरोसा|शक|छुपा|झूठ/i.test(
      text,
    )
  ) {
    return "trust";
  }
  if (
    /\b(forgot|birthday|anniversary|special day|important day)\b|\b(bhool|birthday|anniversary|yaad nahi)\b|भूल|जन्मदिन|सालगिरह/i.test(
      text,
    )
  ) {
    return "forgotten_date";
  }
  if (
    /\b(listen|hear me|cut me off|defensive)\b|\b(baat kyun nahi sun|sunte nahi)\b|नहीं सुन|बहस करने/i.test(
      text,
    )
  ) {
    return "listening";
  }
  if (/\b(space|pulling away|distant|alone)\b|\b(door ja|space chahiye)\b|दूरी|स्पेस/i.test(text)) {
    return "space";
  }
  if (
    /\b(effort|only one|take me for granted|afterthought)\b|\b(sirf main|priority nahi)\b|अहमियत|कोशिश|प्राथमिकता/i.test(
      text,
    )
  ) {
    return "effort";
  }
  if (
    /\b(care|matter|feelings|miss me)\b|\b(pyar|pyaar|parwah|zaroori|yaad)\b|प्यार|परवाह/i.test(
      text,
    )
  ) {
    return "reassurance";
  }
  return fallback;
}

export const SIM_SCENARIOS: SimScenario[] = [
  {
    id: "plans",
    topic: "plans",
    title: {
      English: "Cancelled Plans",
      Hinglish: "Plans Cancel",
      Hindi: "प्लान कैंसल होना",
    },
    openingQuestion: {
      English:
        "Why do you always cancel plans last minute? I feel like I'm not a priority anymore 😔",
      Hinglish:
        "Tum hamesha last minute pe plans cancel kyun kar dete ho? Lagta hai main priority hi nahi hoon 😔",
      Hindi:
        "तुम हमेशा आख़िरी समय पर प्लान क्यों कैंसल कर देते हो? लगता है मेरी कोई अहमियत ही नहीं है 😔",
    },
    initialMood: "hurt",
    initialWarmth: 24,
  },
  {
    id: "replies",
    topic: "replies",
    title: {
      English: "Late Replies",
      Hinglish: "Late Reply",
      Hindi: "देर से जवाब",
    },
    openingQuestion: {
      English:
        "You were online for hours and didn't reply to me. Why does everyone else get your time except me? 🥺",
      Hinglish:
        "Tum ghanto online the par mera message seen karke chhod diya. Sabke liye time hai, bas mere liye nahi? 🥺",
      Hindi:
        "तुम घंटों ऑनलाइन थे पर मेरे मैसेज का जवाब नहीं दिया। सबके लिए वक़्त है, बस मेरे लिए क्यों नहीं? 🥺",
    },
    initialMood: "hurt",
    initialWarmth: 26,
  },
  {
    id: "reassurance",
    topic: "reassurance",
    title: {
      English: "Do You Still Love Me?",
      Hinglish: "Do You Still Care?",
      Hindi: "क्या अब भी प्यार है?",
    },
    openingQuestion: {
      English:
        "Be honest — do you still feel the same about us, or am I just a habit to you now? 💔",
      Hinglish:
        "Sach batao, kya tumhe ab bhi humse utna hi pyaar hai, ya main bas ek aadat ban kar reh gayi hoon? 💔",
      Hindi:
        "सच बताओ, क्या तुम्हें अब भी मुझसे उतना ही प्यार है, या मैं बस एक आदत बनकर रह गया/गई हूँ? 💔",
    },
    initialMood: "guarded",
    initialWarmth: 32,
  },
  {
    id: "trust",
    topic: "trust",
    title: {
      English: "Trust & Clarity",
      Hinglish: "Trust & Honesty",
      Hindi: "भरोसा और स्पष्टता",
    },
    openingQuestion: {
      English: "Why did you hide that from me? How do I trust fully when things aren't clear? 😔",
      Hinglish:
        "Tumne yeh baat mujhse kyun chhupayi? Jab baatein clear nahi hongi toh bharosa kaise karun? 😔",
      Hindi:
        "तुमने यह बात मुझसे क्यों छुपाई? जब बातें साफ़ नहीं होंगी तो दिल से भरोसा कैसे करूँ? 😔",
    },
    initialMood: "hurt",
    initialWarmth: 22,
  },
  {
    id: "forgotten_date",
    topic: "forgotten_date",
    title: {
      English: "Forgotten Special Day",
      Hinglish: "Special Day Bhoolna",
      Hindi: "खास दिन भूल जाना",
    },
    openingQuestion: {
      English:
        "You completely forgot today was special for us. Do these moments not matter anymore? 🥺",
      Hinglish:
        "Tumhe yaad bhi nahi raha aaj humare liye kitna special din tha. Kya yeh sab ab matter nahi karta? 🥺",
      Hindi:
        "तुम्हें याद भी नहीं रहा आज हमारे लिए कितना ख़ास दिन था। क्या ये पल अब मायने नहीं रखते? 🥺",
    },
    initialMood: "hurt",
    initialWarmth: 25,
  },
  {
    id: "listening",
    topic: "listening",
    title: {
      English: "Feeling Unheard",
      Hinglish: "Baat Na Sunna",
      Hindi: "दिल की बात न सुनना",
    },
    openingQuestion: {
      English:
        "Every time I share how I feel, you get defensive. Why can't you just listen to my heart once? 💔",
      Hinglish:
        "Jab bhi main apni feeling batati hoon, tum argue karne lagte ho. Ek baar pyaar se sun kyun nahi sakte? 💔",
      Hindi:
        "जब भी मैं अपने दिल की बात कहता/कहती हूँ, तुम बहस करने लगते हो। एक बार प्यार से सुन क्यों नहीं सकते? 💔",
    },
    initialMood: "guarded",
    initialWarmth: 30,
  },
];

const TOPIC_FEELING_MAP: Record<
  TopicKey,
  { feeling: Localized; guide: Localized; tip: Localized }
> = {
  plans: {
    feeling: [
      "Underneath the frustration, your partner feels let down and worries they are at the bottom of your priority list.",
      "Gusse ke peeche unka dil dukha hai — unhe lag raha hai ki woh tumhari priority list mein sabse peeche hain aur unke wait ki kadar nahi hui.",
      "गुस्से के पीछे उनका दिल दुखा है — उन्हें लग रहा है कि वे आपकी प्राथमिकता में पीछे हैं और उनके इंतज़ार की कद्र नहीं हुई।",
    ],
    guide: [
      "Answer clearly in 3 parts: (1) validate their disappointment, (2) give the honest reason briefly without making it an excuse, (3) commit to a specific rescheduled time.",
      "Seedha aur clear 3 cheezein bolo: (1) maano ki unhe bura laga, (2) bina bahane ke sach batao, (3) milne ka exact naya time fix karo.",
      "सीधा और स्पष्ट 3 बातें कहें: (1) उनकी निराशा को स्वीकारें, (2) बिना बहाने के सच्चा कारण बताएँ, (3) मिलने का पक्का नया समय तय करें।",
    ],
    tip: [
      "Acknowledge their disappointment first — a clear new time shows love in action.",
      "Pehle unka hurt samjho, phir exact naya time do — action se trust wapas aata hai.",
      "पहले उनका दुख समझें, फिर मिलने का पक्का समय दें — कर्म से भरोसा लौटता है।",
    ],
  },
  replies: {
    feeling: [
      "Being left waiting while you seemed online hurts because it feels like emotional distance or being brushed aside.",
      "Online dikhne ke baad reply na milne se unhe lagta hai ki aap unhe ignore kar rahe ho aur unki baat aapke liye zaroori nahi.",
      "ऑनलाइन दिखने के बाद जवाब न मिलने से उन्हें लगता है कि आप उन्हें अनदेखा कर रहे हैं और उनकी भावनाएँ ज़रूरी नहीं हैं।",
    ],
    guide: [
      "Don't say 'I was just busy.' Answer clearly why the reply slipped, reassure them they matter, and promise a quick heads-up next time.",
      "'Main busy tha' keh kar mat taalo. Clearly batao kya hua tha, bharosa do ki woh important hain, aur aage ek chhota text drop karne ka vaada karo.",
      "सिर्फ़ 'व्यस्त था' कहकर न टालें। साफ़ बताएँ कि क्या हुआ, उन्हें भरोसा दें कि वे आपके लिए ख़ास हैं, और आगे छोटा सा संदेश देने का वादा करें।",
    ],
    tip: [
      "Reassure them of their place in your heart, then explain the gap simply.",
      "Unhe reassure karo ki woh tumhare liye important hain, tab explanation sunne ka dil karega.",
      "उन्हें एहसास दिलाएँ कि वे आपके लिए ख़ास हैं, तभी वे आपकी बात प्यार से सुनेंगे।",
    ],
  },
  reassurance: {
    feeling: [
      "This question comes from vulnerability and longing — they miss feeling chosen, cherished, and emotionally close to you.",
      "Yeh sawaal dar aur pyaar dono se aaya hai — woh chahte hain ki aap khulkar batao ki woh ab bhi aapke dil ke sabse kareeb hain.",
      "यह सवाल डर और गहरे लगाव से निकला है — वे चाहते हैं कि आप साफ़ शब्दों में जताएँ कि वे आज भी आपके दिल के सबसे क़रीब हैं।",
    ],
    guide: [
      "Give an unmistakable 'Yes' first. Name one specific thing you love or value about them, and ask how you can make them feel more loved today.",
      "Pehle bilkul clear 'Haan' aur apni feeling bolo. Koi ek khaas baat batao jo aapko unmein pyaari lagti hai, aur poochho aaj unhe kya accha lagega.",
      "सबसे पहले साफ़ शब्दों में 'हाँ' और अपना प्यार जताएँ। उनकी कोई एक ख़ास बात बताएँ जो आपको पसंद है, और पूछें कि आज उन्हें कैसे अच्छा लगेगा।",
    ],
    tip: [
      "Never answer a love question vaguely. Warmth + specific appreciation melts doubt.",
      "Pyaar ke sawaal ka jawab kabhi vague mat do — dil ki baat saaf aur pyaar se kaho.",
      "प्यार से जुड़े सवाल का जवाब गोल-मोल न दें — दिल की बात साफ़ और स्नेह से कहें।",
    ],
  },
  trust: {
    feeling: [
      "When something feels hidden, a partner's heart feels unsafe and anxious — they need transparent truth more than perfection.",
      "Jab kuch chhupa lagta hai toh dil insecure aur restless ho jaata hai — unhe perfection nahi, poori sachai aur transparency chahiye.",
      "जब कुछ छुपा लगता है तो मन असुरक्षित और बेचैन हो जाता है — उन्हें परफ़ेक्शन नहीं, पूरी सच्चाई और पारदर्शिता चाहिए।",
    ],
    guide: [
      "Answer directly with the full truth, own why hiding it was wrong, and ask what transparency would help them feel safe again.",
      "Bina ghumaye poora sach saaf batao, maano ki chhupana galat tha, aur poochho ki bharosa wapas laane ke liye kya help karega.",
      "बिना बात घुमाए पूरा सच साफ़ बताएँ, मानें कि छुपाना ग़लत था, और पूछें कि भरोसा लौटाने के लिए आप क्या कर सकते हैं।",
    ],
    tip: [
      "Honesty without defensiveness is the fastest way to rebuild emotional safety.",
      "Bina ladaai ke sach bolna aur unke dar ko samajhna hi bharosa wapas laata hai.",
      "बिना बचाव किए सच स्वीकारना और उनके डर को समझना ही भरोसा वापस लाता है।",
    ],
  },
  forgotten_date: {
    feeling: [
      "Forgetting a special milestone makes a partner feel invisible and unappreciated, as if your shared story wasn't on your mind.",
      "Khaas din bhoolne par partner ko lagta hai ki aapke liye aap dono ki yaadein aur saath utna khaas nahi raha.",
      "ख़ास दिन भूलने पर साथी को लगता है कि आपके लिए आप दोनों की यादें और साथ उतने ख़ास नहीं रहे।",
    ],
    guide: [
      "Own forgetting without blaming stress, celebrate what the day means to you right now, and plan something thoughtful immediately.",
      "Kaam ya stress ka bahana mat banao — seedha sorry bolo, batao yeh din aur woh kitne khaas hain, aur abhi ek pyaara plan banao.",
      "तनाव या काम का बहाना न बनाएँ — दिल से माफ़ी माँगें, बताएँ कि वे कितने ख़ास हैं, और अभी एक प्यारा प्लान तय करें।",
    ],
    tip: [
      "Own the miss warmly and turn today into a genuine moment of appreciation.",
      "Galti dil se maano aur aaj hi unhe special feel karane ka chhota sa plan rakho.",
      "गलती दिल से स्वीकारें और आज ही उन्हें ख़ास महसूस कराने की पहल करें।",
    ],
  },
  listening: {
    feeling: [
      "Your partner isn't trying to win a fight — they feel lonely inside the conversation and just want their feelings heard without being corrected.",
      "Woh fight jeetna nahi chahte — unhe bas akela lag raha hai aur woh chahte hain ki aap bina defend kiye ek baar unka dil sun lo.",
      "वे बहस जीतना नहीं चाहते — उन्हें बस अकेलापन लग रहा है और वे चाहते हैं कि आप बिना सफाई दिए एक बार उनके दिल की बात सुन लें।",
    ],
    guide: [
      "Pause your defense completely. Reflect back what they feel, invite them to share everything, and promise to listen first.",
      "Apni safai abhi side rakho. Pehle unke dil ki baat dohrao aur pyaar se kaho: 'Main sun raha hoon, sab batao.'",
      "अपनी सफ़ाई अभी एक तरफ़ रखें। पहले उनकी भावना को समझकर दोहराएँ और प्यार से कहें: 'मैं पूरे दिल से सुन रहा/रही हूँ, बताओ।' ",
    ],
    tip: [
      "Listening without interrupting is one of the deepest forms of love.",
      "Bina toke aur bina defend kiye sunna pyaar ka sabse bada saboot hota hai.",
      "बिना टोके और बिना बहस किए सुनना प्यार का सबसे गहरा एहसास होता है।",
    ],
  },
  space: {
    feeling: [
      "When one partner pulls back, the other fears they are losing the bond or did something wrong.",
      "Jab ek partner chup ya door hota hai toh doosre ko darr lagta hai ki kahin rishta kamzor toh nahi pad raha.",
      "जब एक साथी चुप या दूर होता है तो दूसरे को डर लगता है कि कहीं रिश्ता कमज़ोर तो नहीं पड़ रहा।",
    ],
    guide: [
      "Clarify gently that needing a breather doesn't mean loving them less, and give an exact time you'll come back to talk.",
      "Pyaar se clear karo ki thoda waqt lene ka matlab door jaana nahi hai, aur wapas baat karne ka exact time batao.",
      "प्यार से साफ़ करें कि थोड़ा वक़्त लेने का मतलब दूर जाना नहीं है, और दोबारा बात करने का पक्का समय बताएँ।",
    ],
    tip: [
      "Pair honesty about your bandwidth with clear reassurance of your love.",
      "Apni thakaan ya space ki zaroorat ke saath apne pyaar ka bharosa zaroor do.",
      "अपनी थकान या स्पेस की ज़रूरत के साथ अपने प्यार का भरोसा ज़रूर दें।",
    ],
  },
  effort: {
    feeling: [
      "They feel exhausted from carrying the emotional weight alone and want to know you are truly in this partnership with them.",
      "Unhe lag raha hai ki rishta sambhaalne ki saari mehnat sirf wahi kar rahe hain — woh aapse barabar ka pyaar aur saath chahte hain.",
      "उन्हें लग रहा है कि रिश्ता निभाने की सारी कोशिश सिर्फ़ वही कर रहे हैं — वे आपसे बराबर का प्यार और साथ चाहते हैं।",
    ],
    guide: [
      "Thank them for speaking up instead of staying silent, acknowledge where you fell short, and name one real action you'll take starting today.",
      "Unki feeling ko maano, shukriya kaho ki unhone dil ki baat boli, aur ek real action batao jo aap aaj se karoge.",
      "उनकी भावना स्वीकारें, शुक्रिया कहें कि उन्होंने दिल की बात कही, और एक ठोस कदम बताएँ जो आप आज से उठाएँगे।",
    ],
    tip: [
      "Validation plus one concrete action beats ten vague promises.",
      "Dil se maanna aur ek pakka step lena das khokhle vaadon se behtar hai.",
      "दिल से स्वीकारना और एक पक्का कदम उठाना दस खोखले वादों से बेहतर है।",
    ],
  },
  general: {
    feeling: [
      "Behind most couple questions is a simple emotional need: to feel heard, valued, safe, and loved clearly.",
      "Couple ke har sawaal ke peeche ek hi dil ki chaah hoti hai — suna jaana, samjha jaana, aur mehsoos karna ki woh aapke liye khaas hain.",
      "कपल के हर सवाल के पीछे एक ही दिली चाह होती है — सुने जाना, समझे जाना, और यह महसूस करना कि वे आपके लिए सबसे ख़ास हैं।",
    ],
    guide: [
      "Answer the actual question directly, speak from genuine affection, and avoid brushing their feelings aside.",
      "Sawaal ko taalo mat — seedhe dil se, pyaar aur sachai ke saath clear jawab do.",
      "सवाल को टालें नहीं — सीधे दिल से, प्यार और सच्चाई के साथ साफ़ जवाब दें।",
    ],
    tip: [
      "Lead with empathy, answer clearly, and speak like two people on the same team.",
      "Pehle pyaar aur samajh dikhao, phir saaf baat kaho — aap dono ek hi team mein ho.",
      "पहले प्यार और समझ दिखाएँ, फिर साफ़ बात कहें — आप दोनों एक ही टीम में हैं।",
    ],
  },
};

function buildSuggestedAnswers(
  topic: TopicKey,
  lang: SimLanguage,
  partnerQuestion: string,
  mood: PartnerMood = "hurt",
): SuggestedAnswer[] {
  if (mood === "connected") {
    return [
      {
        id: "warm-close",
        label: pick(lang, ["Deepen Connection", "Pyaar & Apnapan", "प्यार और अपनापन"]),
        text: pick(lang, [
          "Thank you for sharing your heart with me 🤍 Never carry hurt alone — I love you and I'm always right here 🫂",
          "Thank you dil ki baat khulkar batane ke liye 🤍 Jab bhi hurt ho seedha bata dena, main hamesha tumhare saath hoon 🫂",
          "दिल की बात खुलकर बताने के लिए शुक्रिया 🤍 कभी अकेला मत समझना, मैं हमेशा तुम्हारे साथ हूँ 🫂",
        ]),
      },
      {
        id: "plan-together",
        label: pick(lang, ["Keep the Promise", "Saath Time Bitana", "साथ वक़्त बिताना"]),
        text: pick(lang, [
          "Tonight is just for us — phones away, just talking and feeling close again 💛✨",
          "Aaj shaam sirf humare naam — no distractions, bas hum dono aur humara pyaar 💛✨",
          "आज की शाम सिर्फ़ हमारे नाम — सिर्फ़ हम दोनों और हमारा अपनापन 💛✨",
        ]),
      },
    ];
  }

  const qLower = partnerQuestion.toLowerCase();

  if (topic === "reassurance" || /love me|care|matter|pyar|pyaar|परवाह|प्यार/i.test(qLower)) {
    return [
      {
        id: "heartfelt",
        label: pick(lang, ["Heartfelt & Reassuring", "Dil Se & Reassuring", "दिल से और भरोसे भरा"]),
        text: pick(lang, [
          "I truly love you — you're never just a habit to me 🤍 Sorry for making you doubt it. I choose you, always ❤️",
          "Haan yaar, main tumse sach mein bohot pyaar karta/karti hoon 🤍 Sorry meri wajah se doubt aaya — tum meri duniya ho ❤️",
          "हाँ, मैं तुमसे सच में बहुत प्यार करता/करती हूँ 🤍 माफ़ करना मेरी वजह से शक आया — तुम मेरे लिए सबसे ख़ास हो ❤️",
        ]),
      },
      {
        id: "honest",
        label: pick(lang, ["Honest & Vulnerable", "Sachai & Pyaar", "सच्चाई और अपनापन"]),
        text: pick(lang, [
          "My feelings haven't faded at all 🥺 Tell me what you miss most right now — I want to bring that warmth back 💛",
          "Mera pyaar bilkul kam nahi hua hai 🥺 Batao abhi tumhe kya miss ho raha hai? Main sab wapas laana chahta hoon 💛",
          "मेरा प्यार बिल्कुल कम नहीं हुआ है 🥺 बताओ तुम्हें क्या खल रहा है? मैं वही अपनापन वापस लाना चाहता हूँ 💛",
        ]),
      },
      {
        id: "action",
        label: pick(lang, ["Warm & Clear Plan", "Pyaar & Clear Plan", "स्नेह और पक्का वादा"]),
        text: pick(lang, [
          "You mean the world to me 🫶 Let's put phones away tonight and spend real time together so you feel how deeply I care ✨",
          "Tum mere liye bohot important ho 🫶 Aaj raat phone side rakh ke sirf hum dono baat karte hain ✨",
          "तुम मेरे लिए बहुत मायने रखते/रखती हो 🫶 आज रात फ़ोन अलग रखकर हम दोनों सुकून से साथ वक़्त बिताते हैं ✨",
        ]),
      },
    ];
  }

  if (topic === "plans") {
    return [
      {
        id: "heartfelt",
        label: pick(lang, [
          "Acknowledge & Re-plan",
          "Hurt Maano & Naya Plan",
          "दिल से माफ़ी और नया प्लान",
        ]),
        text: pick(lang, [
          "You're right to be upset — I'm really sorry for cancelling 😔 You matter so much to me. Tomorrow 7 PM, locked in? 💛",
          "Tumhara gussa sahi hai yaar, sorry plan cancel karne ke liye 😔 Tum mere liye priority ho — kal shaam 7 baje pakka milein? 💛",
          "तुम्हारा नाराज़ होना जायज़ है, माफ़ करना प्लान तोड़ने के लिए 😔 तुम मेरी प्राथमिकता हो — कल शाम 7 बजे पक्का मिलें? 💛",
        ]),
      },
      {
        id: "honest",
        label: pick(lang, ["Honest & Accountable", "Sachai & Zimmedari", "सच्चा और ज़िम्मेदार"]),
        text: pick(lang, [
          "I'm sorry for breaking my word 🥺 Your time is precious to me — I won't promise a plan unless I'm 100% sure 🤍",
          "Plan tootne ke liye dil se sorry 🥺 Tumhara waqt mere liye keemti hai — aage se bina 100% sure hue promise nahi karunga 🤍",
          "प्लान टूटने के लिए दिल से माफ़ी 🥺 तुम्हारा वक़्त क़ीमती है — आगे से पक्का होने पर ही वादा करूँगा 🤍",
        ]),
      },
      {
        id: "warm",
        label: pick(lang, ["Warm Care Right Now", "Abhi Pyaar Se Manao", "अभी प्यार से मनाना"]),
        text: pick(lang, [
          "You're my favorite part of every day 🫶 Let me call you in 10 mins and plan something special just for us ✨",
          "Tum mere din ka sabse pyaara hissa ho 🫶 10 minute mein call karta hoon aur humare liye kuch special plan karte hain ✨",
          "तुम मेरे दिन का सबसे प्यारा हिस्सा हो 🫶 10 मिनट में कॉल करता/करती हूँ और हमारे लिए कुछ ख़ास प्लान करते हैं ✨",
        ]),
      },
    ];
  }

  if (topic === "replies") {
    return [
      {
        id: "heartfelt",
        label: pick(lang, ["Warm & Clear Answer", "Pyaar & Clear Jawab", "प्यार और साफ़ जवाब"]),
        text: pick(lang, [
          "I get why that hurt 🥺 My chat stayed open while I got stuck — wasn't ignoring you at all. Can I call you right now? 💛",
          "Samajh sakta hoon online dekh kar reply na milna bura laga 🥺 Ignore nahi kar raha tha, kaam mein fas gaya tha — abhi call karun? 💛",
          "समझ सकता हूँ ऑनलाइन देखकर जवाब न मिलना बुरा लगा 🥺 अनदेखा नहीं कर रहा था — क्या अभी कॉल करूँ? 💛",
        ]),
      },
      {
        id: "promise",
        label: pick(lang, ["Clear Boundary & Care", "Bharosa & Promise", "भरोसा और वादा"]),
        text: pick(lang, [
          "You never deserve to feel left on seen 🤍 Next time I'm swamped, I'll drop a quick 'calling you at 9' text first 🫶",
          "Tumhe wait karwana galat tha 🤍 Agli baar busy hounga toh pehle chhota message bhej dunga ki kab call karunga 🫶",
          "तुम्हें इंतज़ार कराना ग़लत था 🤍 अगली बार व्यस्त होने पर पहले छोटा सा संदेश ज़रूर भेजूँगा 🫶",
        ]),
      },
    ];
  }

  if (topic === "trust") {
    return [
      {
        id: "truth",
        label: pick(lang, [
          "Full Truth & Ownership",
          "Poora Sach & Maafi",
          "पूरा सच और ज़िम्मेदारी",
        ]),
        text: pick(lang, [
          "You deserve full honesty 🤍 I panicked about upsetting you and hid it — that was my mistake. Ask me anything, I'll be 100% open 🫂",
          "Tumhe poora sach jaanne ka haq hai 🤍 Dar gaya tha tum hurt hogi isliye chhupaya, meri galti thi. Jo poochna hai poochho, sab clear bataunga 🫂",
          "तुम्हें पूरा सच जानने का हक़ है 🤍 डर से छुपाया, यह मेरी गलती थी। जो पूछना है पूछो, सब साफ़ बताऊँगा 🫂",
        ]),
      },
      {
        id: "safety",
        label: pick(lang, ["Rebuild Emotional Safety", "Bharosa Wapas Laana", "भरोसा लौटाना"]),
        text: pick(lang, [
          "I care about us too much for secrets 💛 Tell me what you need from me right now to feel completely safe again 🫶",
          "Mujhe humara rishta bohot pyaara hai 💛 Batao abhi dil se safe feel karne ke liye mujhse kya clarity chahiye? 🫶",
          "मेरे लिए हमारा रिश्ता बहुत अनमोल है 💛 बताओ अभी मन को सुकून और भरोसा देने के लिए क्या साफ़ जवाब चाहिए? 🫶",
        ]),
      },
    ];
  }

  if (topic === "forgotten_date") {
    return [
      {
        id: "heartfelt",
        label: pick(lang, [
          "Own It & Celebrate Now",
          "Galti Maano & Special Banao",
          "माफ़ी और आज को ख़ास बनाना",
        ]),
        text: pick(lang, [
          "I messed up and I'm truly sorry 🥺 You and our memories mean everything to me — let me make tonight all about us 💛✨",
          "Bahut badi galti hui, koi bahana nahi 🥺 Tum aur humari yaadein sabse khaas hain — aaj ki shaam sirf humare naam 💛✨",
          "मुझसे बड़ी भूल हुई, कोई बहाना नहीं 🥺 तुम और हमारी यादें सबसे अनमोल हैं — आज की शाम सिर्फ़ हमारे नाम 💛✨",
        ]),
      },
      {
        id: "loving",
        label: pick(lang, ["Deep Appreciation", "Dil Se Ehsaas", "दिल से अपनापन"]),
        text: pick(lang, [
          "Hate seeing you upset on our special day 💔 Thank you for loving us so deeply — you deserve to feel celebrated today 🫶",
          "Humare special din par tumhe udaas dekhna hurt karta hai 💔 Thank you itna yaad rakhne ke liye — aaj tumhe special feel karaunga 🫶",
          "हमारे ख़ास दिन पर तुम्हें उदास देखकर दुख होता है 💔 इतना प्यार रखने के लिए शुक्रिया — आज तुम्हें ख़ास महसूस कराऊँगा 🫶",
        ]),
      },
    ];
  }

  if (topic === "listening") {
    const partnerIsInvitingToShare =
      /sun raha|sun rahi|sununga|apni poori baat|tell me|listening|full attention|बोलो|सुन रहा|सुन रही/i.test(
        qLower,
      );
    if (partnerIsInvitingToShare) {
      return [
        {
          id: "share-heart",
          label: pick(lang, ["Share Gently & Clearly", "Dil Se Baat Rakho", "दिल से बात रखना"]),
          text: pick(lang, [
            "Thank you for listening calmly 🤍 I love you and never meant to hurt you — I just needed us to talk as a team 🫂",
            "Thank you shanti se sunne ke liye 🤍 Main tumse bohot pyaar karta hoon, hurt karne ka intention nahi tha — bas bina gusse ke saath samajhna tha 🫂",
            "शांति से सुनने के लिए शुक्रिया 🤍 मैं तुमसे बहुत प्यार करता हूँ, दुख पहुँचाना इरादा नहीं था — बस प्यार से बात करनी थी 🫂",
          ]),
        },
        {
          id: "reconnect",
          label: pick(lang, ["Repair & Reconnect", "Pyaar Se Repair", "प्यार से सुधार"]),
          text: pick(lang, [
            "Hearing you say sorry means so much 💛 Let's leave the fight behind — I'm right here with you ❤️",
            "Tumhara itna samajhna bohot badi baat hai 💛 Chalo ladai chhodte hain — main hamesha tumhare saath hoon ❤️",
            "तुम्हारा इतना समझना बहुत मायने रखता है 💛 चलो नाराज़गी छोड़ते हैं — मैं हमेशा तुम्हारे साथ हूँ ❤️",
          ]),
        },
      ];
    }

    return [
      {
        id: "listen",
        label: pick(lang, ["Drop Defense & Listen", "Bina Lade Sunna", "बिना बहस सुनना"]),
        text: pick(lang, [
          "You're right — I reacted instead of listening 😔 Ego aside now, tell me everything. I'm right here to hear you 🫂",
          "Tum sahi keh rahi ho — main react kar gaya 😔 Ab koi argument nahi, jo dil mein hai sab bolo — main pyaar se sun raha hoon 🫂",
          "तुम सही कह रहे हो — मैं बहस कर बैठा 😔 अब कोई बहस नहीं, दिल की हर बात कहो — मैं पूरे मन से सुन रहा हूँ 🫂",
        ]),
      },
      {
        id: "empathy",
        label: pick(lang, ["Validate Their Heart", "Unki Feeling Samjho", "दिल की बात समझना"]),
        text: pick(lang, [
          "I care about us more than winning any fight 💛 What hurt you the most? Let's take it gently together 🤍",
          "Mujhe fight jeetni nahi, tumhe samajhna hai 💛 Sabse zyada kis baat se dil dukha? Aao pyaar se baat karein 🤍",
          "मुझे बहस जीतनी नहीं, तुम्हें समझना है 💛 सबसे ज़्यादा किस बात से दिल दुखा? चलो प्यार से बात करते हैं 🤍",
        ]),
      },
    ];
  }

  return [
    {
      id: "heartfelt",
      label: pick(lang, ["Heartfelt & Clear", "Dil Se & Clear", "दिल से और साफ़"]),
      text: pick(lang, [
        "I hear how much this hurt you, and I'm truly sorry 🥺 You're never alone in this — let's fix it gently together 🫂💛",
        "Samajh sakta hoon isse tumhe kitni chot lagi, dil se sorry 🥺 Tum iss rishte mein kabhi akele nahi ho — saath mein theek karte hain 🫂💛",
        "समझ सकता हूँ इससे तुम्हें कितनी ठेस लगी, दिल से माफ़ी 🥺 तुम इस रिश्ते में कभी अकेले नहीं हो — साथ मिलकर सुलझाते हैं 🫂💛",
      ]),
    },
    {
      id: "honest",
      label: pick(lang, ["Direct & Loving", "Seedha & Pyaar Bhara", "सीधा और स्नेह भरा"]),
      text: pick(lang, [
        "No excuses — it was on me, and my love for you hasn't changed 🤍 Tell me what would bring peace to your heart right now 🫶",
        "Koi bahana nahi — galti meri thi, par tumhare liye pyaar kam nahi hua 🤍 Batao abhi dil ko sukoon kis baat se milega? 🫶",
        "कोई बहाना नहीं — गलती मेरी थी, पर तुम्हारे लिए प्यार कम नहीं हुआ 🤍 बताओ अभी मन को सुकून किस बात से मिलेगा? 🫶",
      ]),
    },
    {
      id: "step",
      label: pick(lang, ["Gentle Next Step", "Aage Ka Saath", "आगे का साथ"]),
      text: pick(lang, [
        "Our love matters way more than pride ❤️ I'm right here with you — let's talk softly without rushing ✨",
        "Humara pyaar ego se bohot bada hai ❤️ Main tumhare saath hoon — aaram se pyaar se baat karte hain ✨",
        "हमारा प्यार अहं से बहुत बड़ा है ❤️ मैं तुम्हारे साथ हूँ — आराम से और प्यार से बात करते हैं ✨",
      ]),
    },
  ];
}

export function getGuidanceForPartnerMessage(
  partnerMessage: string,
  pref: SimLanguagePreference = "auto",
  fallbackTopic: TopicKey = "general",
  mood: PartnerMood = "hurt",
): PartnerQuestionGuidance {
  const language = detectSimLanguage(partnerMessage, pref);
  const topic = detectTopic(partnerMessage, fallbackTopic);
  const meta = TOPIC_FEELING_MAP[topic];
  return {
    language,
    topic,
    partnerFeeling: pick(language, meta.feeling),
    clearAnswerGuide: pick(language, meta.guide),
    coachingTip: pick(language, meta.tip),
    answers: buildSuggestedAnswers(topic, language, partnerMessage, mood),
  };
}

function moodFromWarmth(warmth: number): PartnerMood {
  if (warmth >= 75) return "connected";
  if (warmth >= 52) return "softening";
  if (warmth >= 30) return "guarded";
  return "hurt";
}

function pickUnused(candidates: string[], used: string[]): string {
  const fresh = candidates.find((c) => !used.includes(c));
  return fresh ?? candidates[candidates.length - 1];
}

function isQuestionFromUser(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.endsWith("?")) return true;
  if (
    /^(what|why|how|when|do you|are you|will you|can we|tell me|batao|kya|kyun|kyu|kaise|kab|tumhe kya|aapko kya|क्या|क्यों|कैसे|कब|बताओ)/i.test(
      trimmed,
    )
  ) {
    return true;
  }
  // Catch mid-sentence questions common in casual Hinglish/Hindi/English (e.g. "tum meri baat kyu nhi sunte ho")
  return /\b(kyu|kyun|kaise|kab|kaha|kahan|kya hua|kya chahiye|why don't|why do|why are|do you still|will you)\b|क्यों|कैसे|कब|कहाँ|क्या हुआ/i.test(
    trimmed,
  );
}

function topicContextPhrase(topic: TopicKey, lang: SimLanguage): string {
  const phrases: Record<TopicKey, Localized> = {
    plans: [
      "when plans get cancelled",
      "jab plans cancel hote hain",
      "जब मिलने का प्लान कैंसल होता है",
    ],
    replies: ["when replies feel delayed", "jab reply nahi aata", "जब जवाब देर से आता है"],
    reassurance: [
      "when I start missing how close we used to feel",
      "jab mujhe humari closeness ki kami mehsoos hoti hai",
      "जब मुझे हमारे अपनेपन की कमी महसूस होती है",
    ],
    trust: [
      "when things feel hidden between us",
      "jab baatein clear nahi hotin",
      "जब बातें साफ़ नहीं होतीं",
    ],
    forgotten_date: [
      "when our special day gets missed",
      "jab humara khaas din bhool jaate ho",
      "जब हमारा ख़ास दिन छूट जाता है",
    ],
    listening: [
      "when it feels like my heart isn't being heard",
      "jab lagta hai meri baat suni nahi ja rahi",
      "जब लगता है मेरी बात सुनी नहीं जा रही",
    ],
    space: [
      "when there's sudden silence between us",
      "jab achanak doori aa jaati hai",
      "जब अचानक दूरी आ जाती है",
    ],
    effort: [
      "when it feels one-sided",
      "jab lagta hai saari koshish meri taraf se hai",
      "जब लगता है सारी कोशिश एक ही तरफ़ से है",
    ],
    general: [
      "when something hurts between us",
      "jab humare beech kuch bura lagta hai",
      "जब हमारे बीच कोई बात चुभती है",
    ],
  };
  return pick(lang, phrases[topic]);
}

export function evaluateUserTurn(input: SimTurnInput): SimTurnResult {
  const {
    userMessage,
    lastPartnerMessage,
    history = [],
    topic,
    warmth,
    turnCount,
    languagePref,
    usedPartnerReplies,
  } = input;
  const recentContextText = history
    .slice(-4)
    .map((m) => m.text)
    .join(" ");
  const lang = detectSimLanguage(userMessage, languagePref);
  const activeTopic = detectTopic(userMessage, topic);
  const contextSnippet = topicContextPhrase(topic, lang);
  const lower = userMessage.toLowerCase();

  const doubtsPartnersLove =
    /\b(you don't love|you do not love|don't care|do not care|stopped loving|never loved)\b|\b(pyar hi n?hi|pyaar hi n?hi|pyar nahi|pyaar nahi|pyar nhi|pyaar nhi|parwah nahi|parwah nhi|badal gaye|badal gayi|badal gaya|farq nahi|fark nhi)\b|प्यार नहीं|प्यार ही नहीं|परवाह नहीं|बदल गए/i.test(
      lower,
    );
  const asksWhyNotListening =
    /\b(don't listen|never listen|won't listen|hear me out|listen to me|not listening)\b|(?:meri baat|ek baar|aak bar).*(?:sun|samajh)|(?:kyu|kyun).*(?:nahi|nahin|nhi).*(?:sun|samajh)|(?:nahi|nahin|nhi)\s*(?:sunte|sunta|sunti|samajhte)|मेरी बात.*नहीं सुन|सुनते क्यों नहीं|एक बार सुन/i.test(
      lower,
    );
  const sharesRealReason =
    /\b(work|office|boss|meeting|exam|study|family|sick|unwell|tired|traffic|stuck|phone died|network)\b|\b(kaam|office|tabiyat|bimaar|thak|family|ghar|majboori|padhai|exam|stuck|network|battery|busy tha|busy thi)\b|काम|तबीयत|परिवार|मजबूरी|पढ़ाई|थक/i.test(
      lower,
    );
  const acknowledgesFeeling =
    /\b(sorry|apologize|i hear you|i understand|make sense|makes sense|you're right|you are right|my fault|i messed up|hurt you|let you down|upset|disappointed)\b|\b(sorry|maaf|galti|samajh|bura laga|hurt|sahi keh|sahi bol|galat tha|galat thi)\b|माफ़|माफ़ी|गलती|समझ|बुरा लगा|दुख/i.test(
      lower,
    );
  const showsLoveOrCare =
    !doubtsPartnersLove &&
    /\b(love you|care about you|matter to me|important to me|miss you|choose you|priority|here for you|value you|heart|us)\b|\b(pyar karta|pyar karti|pyaar karta|pyaar karti|important|khaas|zaroori|dil|saath|parwah|jaan|priority|sirf tum)\b|प्यार करता|प्यार करती|ख़ास|ज़रूरी|दिल|साथ|परवाह|अहम/i.test(
      lower,
    );
  const givesClearPlan =
    /\b(tomorrow|tonight|today|evening|morning|call you|meet|at \d|promise|from now on|truth is|honestly|because|let's talk|listen)\b|\b(kal|aaj|raat|shaam|baje|call|mil|pakka|sach|sun|bata)\b|कल|आज|रात|शाम|बजे|कॉल|मिल|पक्का|सच|सुन/i.test(
      lower,
    );
  const isDefensiveOrBlaming =
    /\b(you always|you never|overreacting|too sensitive|chill|calm down|stop nagging|drama|not my fault|whatever|your fault|leave me alone|shut up)\b|\b(tum hamesha|drama|overreact|galti tumhari|bakwas|chup|jao|mera kya kasoor)\b|तुम हमेशा|ड्रामा|चुप|बकवास|तुम्हारी गलती/i.test(
      lower,
    );
  const isTooShort =
    userMessage.trim().split(/\s+/).filter(Boolean).length <= 3 &&
    !acknowledgesFeeling &&
    !showsLoveOrCare &&
    !doubtsPartnersLove &&
    !asksWhyNotListening;
  const userAskedQuestion = isQuestionFromUser(userMessage);

  // 1. User feels unloved / doubts partner's love (e.g. "yrr tum mujse pyar hi nhi karte ho")
  if (doubtsPartnersLove && !isDefensiveOrBlaming) {
    const candidates = [
      pick(lang, [
        `Not true at all 🥺 I really love you ❤️ Getting upset ${contextSnippet} only happens because I want time with you — you're still my everything 🤍`,
        `Aisa bilkul nahi hai yaar 🥺 Main tumse sach mein bohot pyaar karta/karti hoon ❤️ Gussa sirf isliye aaya kyunki ${contextSnippet} mujhe tumhara saath chahiye hota hai — tum abhi bhi meri jaan ho 🤍`,
        `ऐसा बिल्कुल नहीं है यार 🥺 मैं तुमसे सच में बहुत प्यार करता/करती हूँ ❤️ नाराज़गी सिर्फ़ इसलिए हुई क्योंकि ${contextSnippet} मुझे तुम्हारा साथ चाहिए — तुम आज भी मेरे लिए सबसे ख़ास हो 🤍`,
      ]),
      pick(lang, [
        `Please never doubt my love 🫂 Even when I'm hurt, it's only because I care so much about us 💛 Tell me what's making you feel unloved?`,
        `Kabhi mat sochna main pyaar nahi karta/karti 🫂 Gussa bhi sirf apnapan aur parwah se aata hai 💛 Batao abhi dil mein kya chal raha hai?`,
        `कभी मत सोचना कि प्यार कम है 🫂 नाराज़गी भी सिर्फ़ अपनापन और परवाह से आती है 💛 बताओ अभी दिल में क्या चल रहा है?`,
      ]),
    ];
    const nextWarmth = Math.max(warmth, 38) + 8;
    const clampedWarmth = Math.min(100, nextWarmth);
    const nextMood = moodFromWarmth(clampedWarmth);
    const partnerReply = pickUnused(candidates, [...usedPartnerReplies, lastPartnerMessage]);
    return {
      partnerReply,
      nextMood,
      nextWarmth: clampedWarmth,
      nextTopic: "reassurance",
      guidance: getGuidanceForPartnerMessage(partnerReply, lang, "reassurance", nextMood),
      nudge: pick(lang, [
        "Your partner heard your hurt and reassured their love — now share your feelings openly.",
        "Partner ne aapka hurt sun kar pyaar se bharosa diya — ab aap bhi apni baat saaf aur pyaar se rakho.",
        "साथी ने आपका दुख समझकर प्यार से भरोसा दिया है — अब आप भी अपने दिल की बात साफ़ कहें।",
      ]),
    };
  }

  // 2. User feels unheard ("tum aak bar mai meri baat kyu nhi sunte ho" / "why don't you listen")
  if (asksWhyNotListening && !isDefensiveOrBlaming) {
    const hadPriorComplaint = /pyar|pyaar|love|hurt|gussa|angry|cancel|plan/i.test(
      recentContextText,
    );
    const candidates = [
      pick(lang, [
        hadPriorComplaint
          ? "You're right, I reacted before listening 😔 Sorry for that 🤍 I'm calm now — tell me everything, I'm right here listening 🫂"
          : "I'm sorry — I rushed to react instead of listening first 😔 Tell me your whole side now, I'm all ears 🤍",
        hadPriorComplaint
          ? "Tum sahi keh rahe ho yaar… galti meri thi, sunne se pehle react kar gaya 😔 Sorry 🤍 Ab main bilkul shant hoon — ek baar mein sab bolo, main dil se sun raha hoon 🫂"
          : "Sorry yaar… kabhi-kabhi dil dukhne pe main jaldi react kar deta hoon 😔 Ab bolo dil mein kya hai, main poore dil se sun raha hoon 🤍",
        hadPriorComplaint
          ? "तुम सही कह रहे हो… सुनने से पहले बोल पड़ा, उसके लिए माफ़ी 😔 अब मैं बिल्कुल शांत हूँ — अपनी पूरी बात कहो, मैं पूरे दिल से सुन रहा हूँ 🫂"
          : "माफ़ करना… कभी-कभी भावनाओं में जल्दी बोल देता हूँ 😔 अब बताओ दिल में क्या है, मैं प्यार से सुन रहा हूँ 🤍",
      ]),
      pick(lang, [
        "I won't interrupt anymore 🫶 Your feelings matter just as much as mine — tell me everything 💛",
        "Ab beech mein bilkul nahi bolunga 🫶 Tumhari feelings utni hi zaroori hain — khulkar apni baat batao 💛",
        "अब बीच में नहीं बोलूँगा 🫶 तुम्हारी भावनाएँ उतनी ही ज़रूरी हैं — खुलकर अपनी बात कहो 💛",
      ]),
    ];
    const clampedWarmth = Math.min(100, warmth + 14);
    const nextMood = moodFromWarmth(clampedWarmth);
    const partnerReply = pickUnused(candidates, [...usedPartnerReplies, lastPartnerMessage]);
    return {
      partnerReply,
      nextMood,
      nextWarmth: clampedWarmth,
      nextTopic: "listening",
      guidance: getGuidanceForPartnerMessage(partnerReply, lang, "listening", nextMood),
      nudge: pick(lang, [
        "They paused and opened the floor for you — explain your heart calmly now.",
        "Partner ne sunne ke liye dil khola hai — ab apni baat shanti aur pyaar se rakho.",
        "साथी ने आपकी बात सुनने के लिए मन खोला है — अब अपनी भावना शांति और प्यार से रखें।",
      ]),
    };
  }

  // 3. User explains a real-life reason (work, family, unwell, stuck, etc.)
  if (sharesRealReason && !isDefensiveOrBlaming && !userAskedQuestion) {
    const candidates = [
      pick(lang, [
        `I get that you were genuinely stuck 🤍 I wasn't mad at your work — I just missed you 🥺 Next time drop a 5-sec text so I don't worry? 💛`,
        `Samajh gaya yaar tum sach mein phase hue the 🤍 Mujhe tumhare kaam se problem nahi — bas tumhari yaad aa rahi thi 🥺 Agli baar ek chhota text kar dena? 💛`,
        `समझ गया कि तुम सच में उलझे हुए थे 🤍 तुम्हारे काम से शिकायत नहीं — बस तुम्हारी याद आ रही थी 🥺 अगली बार एक छोटा सा संदेश दे देना? 💛`,
      ]),
    ];
    const clampedWarmth = Math.min(
      100,
      warmth + (acknowledgesFeeling || showsLoveOrCare ? 22 : 14),
    );
    const nextMood = moodFromWarmth(clampedWarmth);
    const partnerReply = pickUnused(candidates, [...usedPartnerReplies, lastPartnerMessage]);
    return {
      partnerReply,
      nextMood,
      nextWarmth: clampedWarmth,
      nextTopic: activeTopic,
      guidance: getGuidanceForPartnerMessage(partnerReply, lang, activeTopic, nextMood),
      nudge: pick(lang, [
        "Sharing the real reason helped — add a warm reassurance to close the distance.",
        "Sach batane se kaafi fark pada — ab thoda pyaar aur bharosa jodo.",
        "सच्चा कारण बताने से बात काफ़ी सुधरी — अब थोड़ा स्नेह और भरोसा जोड़ें।",
      ]),
    };
  }

  // 4. If the user asks any other question, answer it directly & clearly from couple feelings!
  if (userAskedQuestion && !isDefensiveOrBlaming) {
    let candidates: string[];

    if (/\b(hurt|bura|upset|angry|gussa|feel)\b|लगा|नाराज़|दुख|चोट|ठेस/i.test(lower)) {
      candidates = [
        pick(lang, [
          "Honestly, it hurt because I felt alone waiting on you 😔 I just want to feel like my heart matters to you — thank you for asking 🤍",
          "Sach bolun toh bura isliye laga kyunki akela wait kar raha tha 🥺 Bas itna feel karna tha ki mere dil ki value hai — tumhara poochna accha laga 🤍",
          "सच कहूँ तो दुख इसलिए हुआ क्योंकि अकेला इंतज़ार कर रहा था 🥺 बस यह एहसास चाहिए था कि मेरे दिल की कद्र है — तुम्हारा पूछना अच्छा लगा 🤍",
        ]),
        pick(lang, [
          "It wasn't just one moment — I just missed feeling like a priority 💔 Talking honestly like this already makes me feel safer 🫂",
          "Baat ek moment ki nahi, bas laga main pehle jaisi priority nahi raha 💔 Par tumhara pyaar se poochna dil ko sukoon de gaya 🫂",
          "बात एक पल की नहीं, बस लगा पहले जैसी प्राथमिकता नहीं रहा 💔 पर तुम्हारा प्यार से पूछना मन को सुकून दे गया 🫂",
        ]),
      ];
    } else if (/\b(need|want|chahiye|help|fix|kya kar|what can i)\b|चाहिए|करूँ/i.test(lower)) {
      candidates = [
        pick(lang, [
          "Just honesty, a warm hug 🫂, and one real promise we keep 💛 Stay close even when things get busy 🤍",
          "Abhi bas sachai, thoda sa pyaar 🫂, aur ek pakka vaada chahiye 💛 Busy dino mein bhi saath rehna 🤍",
          "अभी बस सच्चाई, थोड़ा अपनापन 🫂, और एक पक्का वादा चाहिए 💛 व्यस्त दिनों में भी साथ बने रहना 🤍",
        ]),
        pick(lang, [
          "Just knowing I'm on your mind — even a 10-second check-in text from you makes me feel loved ✨💛",
          "Bas itna ki busy dino mein bhi tumhe mera khayal rahe — tumhara ek chhota sa text bhi dil khush kar deta hai ✨💛",
          "बस इतना कि व्यस्त दिनों में भी तुम्हें मेरा ख़्याल रहे — तुम्हारा एक छोटा संदेश भी दिल खुश कर देता है ✨💛",
        ]),
      ];
    } else if (/\b(okay|forgive|maaf|theek|meet|call|time|mil)\b|माफ़|मिल|कॉल/i.test(lower)) {
      candidates = [
        pick(lang, [
          "I'm softening already 💛 Knowing you care changes everything — let's talk tonight, just us 🫶✨",
          "Ab gussa pighal raha hai yaar 💛 Tumhari parwah dekh kar accha laga — aaj raat aaram se baat karte hain, sirf hum dono 🫶✨",
          "अब नाराज़गी पिघल रही है 💛 तुम्हारी परवाह देखकर अच्छा लगा — आज रात आराम से बात करते हैं, सिर्फ़ हम दोनों 🫶✨",
        ]),
      ];
    } else {
      candidates = [
        pick(lang, [
          "Honestly? I felt left out and scared we were drifting 😔 If you're here with love, I want to fix this together 🫂💛",
          "Dil se bolun toh thoda ignored feel hua aur darr laga ki hum door ho rahe hain 😔 Par agar tum saath ho, toh milkar theek karte hain 🫂💛",
          "दिल से कहूँ तो थोड़ा अनदेखा लगा और दूरी का डर लगा 😔 पर अगर तुम साथ हो, तो मिलकर सब ठीक करते हैं 🫂💛",
        ]),
      ];
    }

    const nextWarmth = Math.min(100, warmth + 16);
    const nextMood = moodFromWarmth(nextWarmth);
    const partnerReply = pickUnused(candidates, usedPartnerReplies);
    return {
      partnerReply,
      nextMood,
      nextWarmth,
      nextTopic: activeTopic,
      guidance: getGuidanceForPartnerMessage(partnerReply, lang, activeTopic, nextMood),
      nudge: pick(lang, [
        "Great move — asking with care helped your partner open up from the heart.",
        "Bohot accha — pyaar se poochhne par unhone apne dil ki asli feeling bata di.",
        "बहुत बढ़िया — प्यार से पूछने पर उन्होंने अपने दिल की असली भावना साफ़ बता दी।",
      ]),
    };
  }

  let delta = 0;
  if (acknowledgesFeeling) delta += 20;
  if (showsLoveOrCare) delta += 18;
  if (givesClearPlan) delta += 15;
  if (isDefensiveOrBlaming) delta -= 20;
  if (isTooShort) delta -= 10;
  if (!acknowledgesFeeling && !showsLoveOrCare && !isDefensiveOrBlaming && !isTooShort) {
    delta += 4;
  }

  const nextWarmth = Math.max(8, Math.min(100, warmth + delta));
  const nextMood = moodFromWarmth(nextWarmth);

  let candidates: string[] = [];

  if (isDefensiveOrBlaming) {
    candidates = [
      pick(lang, [
        "Turning it back on me hurts even more 😔 I don't want to fight — I just want to feel heard by you 💔",
        "Meri feeling samajhne ke bajay blame daalna aur hurt karta hai 😔 Main ladna nahi chahta — bas chahta hoon tum dil se samjho 💔",
        "मेरी भावना समझने के बजाय दोष देना और दुख देता है 😔 मैं लड़ना नहीं चाहता — बस चाहता हूँ तुम दिल से समझो 💔",
      ]),
      pick(lang, [
        "Brushing my feelings off makes me pull away 🥺 Please pause and hear why I'm hurting 🤍",
        "Aise baat taal dete ho toh dil toot jaata hai 🥺 Ek pal ruk kar samjho na bura kyun laga 🤍",
        "ऐसे बात टालने से दिल टूट जाता है 🥺 एक पल रुककर समझो न मुझे दुख क्यों हुआ 🤍",
      ]),
    ];
  } else if (isTooShort) {
    candidates = [
      pick(lang, [
        "Two words feels cold right now 😔 Give me a real answer from your heart — do you care? 🥺",
        "Itne chhote reply se distance lagta hai 😔 Please dil se ek clear jawab do — kya tumhe parwah hai? 🥺",
        "इतने छोटे जवाब से दूरी लगती है 😔 कृपया दिल से एक साफ़ जवाब दो — क्या तुम्हें परवाह है? 🥺",
      ]),
      pick(lang, [
        "I opened my heart and got two words back 💔 Tell me clearly what you're feeling?",
        "Maine itne dil se bola aur tumne bas itna sa likha 💔 Apne dil ki baat saaf batao na?",
        "मैंने इतने दिल से कहा और तुमने बस दो शब्द लिखे 💔 अपने दिल की बात साफ़ बताओ न?",
      ]),
    ];
  } else if (nextWarmth >= 75) {
    candidates = [
      pick(lang, [
        "Thank you for saying that so warmly… my anger just melted 🥹💛 I love you too — we're a team 🫂❤️",
        "Itne pyaar aur sachai se bolne ke liye thank you… saara gussa pighal gaya 🥹💛 Love you too — hum saath hain 🫂❤️",
        "इतने प्यार और सच्चाई से कहने के लिए शुक्रिया… सारी नाराज़गी पिघल गई 🥹💛 मैं भी तुमसे प्यार करता/करती हूँ 🫂❤️",
      ]),
      pick(lang, [
        "Owning it without excuses means everything 🤍 I feel safe with you again — let's move forward with love 🫶✨",
        "Bina bahane ke itna samajhna bohot badi baat hai 🤍 Ab dil ko sukoon mila — aao pyaar se aage badhein 🫶✨",
        "बिना बहाने के तुम्हारा इतना समझना बहुत मायने रखता है 🤍 अब मन को सुकून मिला — चलो प्यार से आगे बढ़ें 🫶✨",
      ]),
    ];
  } else if (acknowledgesFeeling && showsLoveOrCare && !givesClearPlan) {
    candidates = [
      pick(lang, [
        "Hearing you care really softens me 💛 Just tell me clearly — what will we do differently next time? 🫶",
        "Tumhara itna pyaar aur samajh dil ko accha laga 💛 Bas ek clear baat batao — agli baar kaise handle karenge? 🫶",
        "तुम्हारा इतना प्यार और समझ दिल को अच्छा लगा 💛 बस एक साफ़ बात बताओ — अगली बार हम इसे कैसे सँभालेंगे? 🫶",
      ]),
      pick(lang, [
        "I love you too 🤍 Just give me a clear time to talk or meet so my heart can relax ✨",
        "Mujhe bhi tumse pyaar hai 🤍 Bas milne ya baat karne ka clear time bata do taaki dil shant rahe ✨",
        "मुझे भी तुमसे प्यार है 🤍 बस बात करने या मिलने का साफ़ समय बता दो ताकि मन शांत रहे ✨",
      ]),
    ];
  } else if (acknowledgesFeeling || showsLoveOrCare) {
    candidates = [
      pick(lang, [
        "Thank you for actually hearing me 🤍 I'm still a little hurt — am I still a real priority when life gets busy? 🥺",
        "Accha laga tumne baat taali nahi aur meri feeling suni 🤍 Dil thoda hurt zaroor hai — busy hone par bhi main priority rahunga na? 🥺",
        "अच्छा लगा तुमने बात टाली नहीं और मेरी भावना सुनी 🤍 व्यस्त होने पर भी मैं तुम्हारी प्राथमिकता रहूँगा न? 🥺",
      ]),
      pick(lang, [
        "That helps me breathe easier 🫂 I just missed feeling close to you — let's keep talking softly like this 💛",
        "Yeh sun kar thoda sukoon mila 🫂 Bas tumhara closeness miss ho raha tha — aise hi pyaar se baat karte rahein 💛",
        "यह सुनकर थोड़ा सुकून मिला 🫂 बस हमारा अपनापन याद आ रहा था — ऐसे ही प्यार से बात करते रहें 💛",
      ]),
    ];
  } else if (givesClearPlan) {
    candidates = [
      pick(lang, [
        "A clear plan helps, thank you 🤍 Do you also see why that made me feel a bit lonely? 🥺",
        "Clear jawab ke liye thank you 🤍 Par kya tum samajhte ho mujhe kitna akela feel hua? 🥺",
        "साफ़ जवाब के लिए शुक्रिया 🤍 पर क्या तुम समझते हो मुझे कितना अकेला लगा? 🥺",
      ]),
    ];
  } else {
    candidates = [
      pick(lang, [
        "I hear you, but it still feels vague 🥺 Give me an honest answer from your heart — what do we mean to you? 💛",
        "Baat suni, par jawab thoda adhoora lag raha hai 🥺 Dil se saaf batao — main aur humara rishta kya maayne rakhta hai? 💛",
        "बात सुनी, पर जवाब थोड़ा अधूरा लगा 🥺 दिल से साफ़ बताओ — हमारा रिश्ता तुम्हारे लिए क्या मायने रखता है? 💛",
      ]),
      pick(lang, [
        "No formal replies — I want your real feelings 🤍 Why did things feel off, and how do we fix it? 🫂",
        "Formality wala jawab nahi, tumhare dil ki asli feeling sunni hai 🤍 Aao sach mein baat karte hain 🫂",
        "औपचारिक जवाब नहीं, तुम्हारे दिल की असली भावना सुननी है 🤍 चलो सच में बात करते हैं 🫂",
      ]),
    ];
  }

  // Fallback check if lastPartnerMessage matches the chosen reply
  const partnerReply = pickUnused(candidates, [...usedPartnerReplies, lastPartnerMessage]);

  let nudge = pick(lang, [
    "Keep leading with warmth and a clear answer — you're building trust.",
    "Pyaar aur saaf baat rakho — aap sahi direction mein ja rahe ho.",
    "प्यार और साफ़ बात बनाए रखें — आप सही दिशा में जा रहे हैं।",
  ]);
  if (isDefensiveOrBlaming) {
    nudge = pick(lang, [
      "Careful: defensiveness made your partner pull back. Acknowledge their hurt first.",
      "Dhyan do: defense ya blame se partner aur hurt ho gaya. Pehle unke dil ki baat maano.",
      "ध्यान दें: सफ़ाई या दोष देने से साथी और आहत हो गया। पहले उनकी भावना स्वीकारें।",
    ]);
  } else if (isTooShort) {
    nudge = pick(lang, [
      "Short replies feel cold in couple conflicts — give a clear, loving sentence.",
      "Chhote reply se distance lagta hai — dil se ek poora clear jawab do.",
      "छोटे जवाब से दूरी लगती है — दिल से एक पूरा और साफ़ जवाब दें।",
    ]);
  } else if (nextWarmth >= 75) {
    nudge = pick(lang, [
      "Beautiful repair! Your partner feels heard, valued, and emotionally safe.",
      "Bohot pyaara repair! Partner ko lag raha hai ki aap unhe dil se samajhte aur pyaar karte ho.",
      "बहुत सुंदर सुधार! साथी को महसूस हो रहा है कि आप उन्हें दिल से समझते और प्यार करते हैं।",
    ]);
  } else if (turnCount >= 1 && acknowledgesFeeling && showsLoveOrCare) {
    nudge = pick(lang, [
      "Warmth is rising — add one concrete, clear promise to lock in reassurance.",
      "Pyaar wapas aa raha hai — ab ek clear aur pakka step batao taaki poora bharosa bane.",
      "प्यार और भरोसा लौट रहा है — अब एक साफ़ और पक्का कदम बताएँ।",
    ]);
  }

  return {
    partnerReply,
    nextMood,
    nextWarmth,
    nextTopic: activeTopic,
    guidance: getGuidanceForPartnerMessage(partnerReply, lang, activeTopic, nextMood),
    nudge,
  };
}
