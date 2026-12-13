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
      /\b(tum|tumhe|tumhara|tumhari|mujhe|mujhse|mujse|tujhe|tujhse|tujse|mera|meri|mere|kyun|kyu|kya|nahi|nahin|nhi|haan|han|hai|hain|ho|hoon|hun|tha|thi|the|kar|karo|karte|karti|karta|krte|krti|krta|rahe|rahi|raha|rha|rhi|rhe|batao|bata|bataunga|bataungi|poochna|poochho|puchho|pyar|pyaar|dil|bura|yaar|yrr|yr|abhi|mat|bhi|kaise|kaisi|samjho|samajh|maaf|suno|sunte|sunta|sunti|baat|aak|ek|baar|bar|mai|mein|main|please|jaan|baby|chalo|milte|milenge|naraz|gussa|bhool|theek|acha|accha|achha|kuch|aisa|waisa|karun|karunga|karungi|jo|sab|sach|bharosa|yakeen|shakk|lagta|lagti|laga|gaya|gayi|gaye|diya|liya|mila|chahta|chahti|chahte|sakta|sakti|hoga|hogi|honge|ko|se|ke|ka|ki|pe|toh|aur|lekin|magar|kyunki|isliye|baba|waqt|din|raat|shaam|subah|kal|aaj|ghar|kaam|dost|mummy|papa|chhupayi|chhupaya)\b/gi,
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
      Hinglish: "Abhi Bhi Pyaar?",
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
      Hinglish: "Bharosa & Sachai",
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

type ReasonKind =
  | "family_health"
  | "work_study"
  | "tired"
  | "tech_commute"
  | "friends"
  | "protect_feelings"
  | "other"
  | null;
type ActionKind = "call" | "meet" | "schedule" | "listen" | "general" | null;

type UserPsychSignals = {
  validatesEmotion: boolean;
  takesOwnership: boolean;
  givesReassurance: boolean;
  proposesAction: boolean;
  givesExplanation: boolean;
  reasonKind: ReasonKind;
  actionKind: ActionKind;
  minimizesOrAvoids: boolean;
  isDefensiveOrBlaming: boolean;
  doubtsPartnersLove: boolean;
  asksWhyNotListening: boolean;
  isWarmOpener: boolean;
  isQuestion: boolean;
  wordCount: number;
};

function isQuestionFromUser(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.endsWith("?")) return true;
  if (
    /^(what|why|how|when|where|which|who|do you|are you|will you|can we|can i|should i|tell me|batao|kya|kyun|kyu|kaise|kab|kaha|kahan|kaun|tumhe kya|aapko kya|क्या|क्यों|कैसे|कब|कहाँ|कौन|बताओ)/i.test(
      trimmed,
    )
  ) {
    return true;
  }
  return /\b(kyu|kyun|kaise|kab|kaha|kahan|kya hua|kya chahiye|kya karun|why don't|why do|why are|do you still|will you|what happened|what should)\b|क्यों|कैसे|कब|कहाँ|क्या हुआ|क्या चाहिए|क्या करूँ/i.test(
    trimmed,
  );
}

function analyzeUserPsychology(userMessage: string): UserPsychSignals {
  const lower = userMessage.toLowerCase();
  const wordCount = userMessage.trim().split(/\s+/).filter(Boolean).length;

  const doubtsPartnersLove =
    /\b(you don't love|you do not love|don't care|do not care|stopped loving|never loved)\b|\b(pyar hi n?hi|pyaar hi n?hi|pyar nahi|pyaar nahi|pyar nhi|pyaar nhi|parwah nahi|parwah nhi|badal gaye|badal gayi|badal gaya|farq nahi|fark nhi)\b|प्यार नहीं|प्यार ही नहीं|परवाह नहीं|बदल गए/i.test(
      lower,
    );

  const asksWhyNotListening =
    /\b(don't listen|never listen|won't listen|hear me out|listen to me|not listening)\b|(?:meri baat|ek baar|aak bar).*(?:sun|samajh)|(?:kyu|kyun).*(?:nahi|nahin|nhi).*(?:sun|samajh)|(?:nahi|nahin|nhi)\s*(?:sunte|sunta|sunti|samajhte)|मेरी बात.*नहीं सुन|सुनते क्यों नहीं|एक बार सुन/i.test(
      lower,
    );

  const validatesEmotion =
    /\b(i hear you|i understand|understand you|makes? sense|you're right|you are right|valid|fair enough|hurt you|let you down|upset|disappointed|lonely|ignored|feeling)\b|\b(samajh|samajhta|samajhti|bura laga|hurt hua|sahi keh|sahi bol|naraz|udaas|akela|gussa|darr|galat laga|feel kar|jaayaz)\b|समझ|बुरा लगा|दुख|नाराज़|उदास|अकेला|जायज़|ठेस/i.test(
      lower,
    );

  const takesOwnership =
    /\b(sorry|apologize|apology|my fault|my bad|i messed up|messed up|forgot|slip|slipped|oversight|should have|shouldn't have|won't happen)\b|\b(sorry|maaf|maafi|galti|bhool|kasoor|zimmedari|galat tha|galat thi|sharminda|nahi karna chahiye|dobara nahi|agli baar)\b|माफ़|माफ़ी|गलती|भूल|कसूर|ज़िम्मेदारी|शर्मिंदा|दोबारा नहीं/i.test(
      lower,
    );

  const givesReassurance =
    !doubtsPartnersLove &&
    /\b(love you|care about you|matter to me|important to me|miss you|missed you|choose you|priority|here for you|value you|heart|always|forever|precious|special|mean so much|mean everything|only you|trust me)\b|\b(pyar karta|pyar karti|pyaar karta|pyaar karti|pyar hai|pyaar hai|important|khaas|zaroori|dil|saath|parwah|jaan|baby|babu|shona|priority|sirf tum|hamesha|duniya|bharosa|yakeen|yaad aa|miss kar|acche ho|achhe ho|pyaare|chahta hoon|chahti hoon|kabhi nahi chhod)\b|प्यार करता|प्यार करती|प्यार है|ख़ास|ज़रूरी|दिल|साथ|परवाह|अहम|भरोसा|यकीन|हमेशा|सिर्फ़ तुम|याद आ/i.test(
      lower,
    );

  const actionKind: ActionKind =
    /\b(call|video|facetime|ring|phone pe)\b|\b(call kar|baat kar|phone kar)\b|कॉल|फ़ोन पर बात/i.test(
      lower,
    )
      ? "call"
      : /\b(meet|coffee|dinner|lunch|walk|date|hang out|ice cream)\b|\b(mil|milte|milne|chalte|chai|coffee|dinner|ghoomne)\b|मिल|कॉफ़ी|डिनर|चाय|घूमने/i.test(
            lower,
          )
        ? "meet"
        : /\b(tomorrow|tonight|today|evening|morning|weekend|at \d|promise|from now on|next time|lock)\b|\b(kal|aaj|raat|shaam|subah|baje|abhi|pakka|vaada|promise|next time|agli baar)\b|कल|आज|रात|शाम|सुबह|बजे|अभी|पक्का|वादा/i.test(
              lower,
            )
          ? "schedule"
          : /\b(listen|tell me|open up|hear you|all ears)\b|\b(sunao|batao|bolo|sun raha|sun rahi|poori baat)\b|बताओ|बोलो|सुन रहा|सुन रही/i.test(
                lower,
              )
            ? "listen"
            : /\b(fix|make it up|talk|explain)\b|\b(theek|sambhal|manao|maan jao|baat karte)\b|ठीक|सँभाल|मान जाओ/i.test(
                  lower,
                )
              ? "general"
              : null;

  const proposesAction = actionKind !== null;

  const reasonKind: ReasonKind =
    /\b(family|mom|dad|mother|father|sister|brother|sick|unwell|hospital|doctor|health|emergency)\b|\b(ghar|family|mummy|papa|maa|behen|bhai|tabiyat|bimaar|hospital|doctor|emergency|dawai)\b|परिवार|घर|मम्मी|पापा|माँ|तबीयत|बीमार|अस्पताल|डॉक्टर/i.test(
      lower,
    )
      ? "family_health"
      : /\b(work|office|boss|meeting|client|deadline|college|class|exam|study|assignment|shift)\b|\b(kaam|office|boss|meeting|college|class|exam|padhai|shift)\b|काम|ऑफ़िस|बॉस|मीटिंग|कॉलेज|परीक्षा|पढ़ाई/i.test(
            lower,
          )
        ? "work_study"
        : /\b(asleep|slept|tired|exhausted|sleepy)\b|\b(so gaya|so gayi|neend|thak|thakan)\b|सो गया|नींद|थक/i.test(
              lower,
            )
          ? "tired"
          : /\b(traffic|drive|driving|stuck|late|phone died|battery|charge|network|signal|silent)\b|\b(traffic|drive|bike|car|stuck|phase|fas|phone|battery|charge|network|silent|late ho)\b|ट्रैफ़िक|फ़ोन|बैटरी|नेटवर्क|लेट हो/i.test(
                lower,
              )
            ? "tech_commute"
            : /\b(friend|friends)\b|\b(dost|doston|yaar ke saath)\b|दोस्त/i.test(lower)
              ? "friends"
              : /(?:didn't want to hurt|not hurt|protect you|scared to upset)|(?:hurt nahi|bura na lage|darr tha|naraz na ho)/i.test(
                    lower,
                  )
                ? "protect_feelings"
                : /\b(because|reason|had to)\b|\b(kyunki|isliye|wajah|majboori)\b|क्योंकि|इसलिए|वजह|मजबूरी/i.test(
                      lower,
                    )
                  ? "other"
                  : null;

  const givesExplanation = reasonKind !== null;

  const minimizesOrAvoids =
    /\b(forget it|leave it|move on|chill|relax|calm down|no big deal|not a big deal|nothing happened|later|whatever|stop thinking)\b|\b(chhodo|chhod na|bhool jao|itni si baat|chhoti baat|kuch nahi|relax|chill|socho mat|chalta hai|hota rehta|baad mein|koi baat nahi|tension mat|faltu mein)\b|छोड़ो|भूल जाओ|इतनी सी बात|छोटी बात|कुछ नहीं|टेंशन मत/i.test(
      lower,
    );

  const isDefensiveOrBlaming =
    /\b(you always|you never|overreacting|too sensitive|stop nagging|drama|not my fault|your fault|leave me alone|shut up|blame)\b|\b(tum hamesha|tum kabhi|drama|natak|overreact|galti tumhari|tumhari galti|bakwas|faltu|dimag kharab|chup kar|chup raho|chup ho jao|chale jao|door jao|bhaad|marzi|pagal|shakk karti|shakk karte)\b|तुम हमेशा|ड्रामा|नाटक|चुप रहो|चुप कर|बकवास|तुम्हारी गलती|पागल|शक करती/i.test(
      lower,
    );

  const isWarmOpener =
    wordCount <= 5 &&
    !isDefensiveOrBlaming &&
    !minimizesOrAvoids &&
    /\b(hi|hey|hello|heyy|suno|sun|oye|kaisi ho|kaise ho|kya kar rahe|good morning|good night|jaan|baby)\b|सुनो|कैसे हो|कैसी हो/i.test(
      lower,
    );

  return {
    validatesEmotion,
    takesOwnership,
    givesReassurance,
    proposesAction,
    givesExplanation,
    reasonKind,
    actionKind,
    minimizesOrAvoids,
    isDefensiveOrBlaming,
    doubtsPartnersLove,
    asksWhyNotListening,
    isWarmOpener,
    isQuestion: isQuestionFromUser(userMessage),
    wordCount,
  };
}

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

function reasonNoun(kind: ReasonKind, lang: SimLanguage): string {
  switch (kind) {
    case "family_health":
      return pick(lang, ["family", "ghar/family", "परिवार"]);
    case "work_study":
      return pick(lang, ["work/studies", "kaam/padhai", "काम/पढ़ाई"]);
    case "tired":
      return pick(lang, ["being exhausted", "thakan/neend", "थकान/नींद"]);
    case "tech_commute":
      return pick(lang, ["that delay", "phone/traffic", "उस देरी"]);
    case "friends":
      return pick(lang, ["your friends", "doston", "दोस्तों"]);
    default:
      return pick(lang, ["what came up", "jo situation aayi", "जो हालात बने"]);
  }
}

function buildSuggestedAnswers(
  topic: TopicKey,
  lang: SimLanguage,
  partnerQuestion: string,
  mood: PartnerMood = "hurt",
  lastUserSignals?: UserPsychSignals,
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

  // If the user just got defensive or minimized, suggest a psychology-backed repair reset first
  if (lastUserSignals?.isDefensiveOrBlaming || lastUserSignals?.minimizesOrAvoids) {
    return [
      {
        id: "repair-reset",
        label: pick(lang, [
          "De-escalate & Repair",
          "Galti Maano & Shant Karo",
          "नाराज़गी शांत करें",
        ]),
        text: pick(lang, [
          "Wait — I didn't mean to brush off how you feel 😔 You're right, it wasn't a small thing to you. I'm listening properly now 🤍",
          "Ruko yaar — mera matlab tumhari feeling chhoti dikhana nahi tha 😔 Tum sahi ho, tumhe hurt hua aur woh matter karta hai. Ab pyaar se sun raha hoon 🤍",
          "रुको — मेरा इरादा तुम्हारी भावना को छोटा दिखाना नहीं था 😔 तुम सही हो, तुम्हें दुख हुआ और यह मेरे लिए मायने रखता है। अब मैं ध्यान से सुन रहा हूँ 🤍",
        ]),
      },
      {
        id: "validate-heart",
        label: pick(lang, [
          "Validate Without Excuses",
          "Bina Bahane Ke Samjho",
          "बिना बहाने समझना",
        ]),
        text: pick(lang, [
          "Let me pause and say sorry first 🥺 Your feelings are completely valid — tell me what hurt most so we fix it together 🫂",
          "Pehle dil se sorry bolna chahta hoon 🥺 Tumhara bura lagna bilkul sahi hai — batao sabse zyada kya chubha, milkar theek karte hain 🫂",
          "पहले दिल से माफ़ी माँगना चाहता हूँ 🥺 तुम्हारा बुरा लगना बिल्कुल जायज़ है — बताओ सबसे ज़्यादा क्या चुभा, साथ मिलकर ठीक करते हैं 🫂",
        ]),
      },
      {
        id: "gentle-reset",
        label: pick(lang, ["Calm Reset Together", "Pyaar Se Shuru Karo", "प्यार से नई शुरुआत"]),
        text: pick(lang, [
          "I love you more than any argument 💛 Give me two calm minutes to hear your side properly ❤️",
          "Mere liye tum kisi bhi argument se badhkar ho 💛 Ek baar pyaar se batao, main poori tarah tumhari taraf hoon ❤️",
          "मेरे लिए तुम किसी भी बहस से बढ़कर हो 💛 एक बार प्यार से बताओ, मैं पूरी तरह तुम्हारी सुनने को तैयार हूँ ❤️",
        ]),
      },
    ];
  }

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
      {
        id: "reassure",
        label: pick(lang, ["Reassure With Warmth", "Dil Se Yakeen Dilaana", "दिल से भरोसा देना"]),
        text: pick(lang, [
          "Nobody comes above you 💛 I hate that you felt ignored — let me make up for those missed texts tonight ✨",
          "Mere liye tumse badhkar koi nahi hai 💛 Tumhe ignore feel karwane ka bilkul irada nahi tha — aaj shaam pyaar se baat karein? ✨",
          "मेरे लिए तुमसे बढ़कर कोई नहीं है 💛 तुम्हें अनदेखा महसूस कराने का इरादा नहीं था — आज शाम सुकून से बात करें? ✨",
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
      {
        id: "clarity",
        label: pick(lang, [
          "Promise Openness",
          "Khuli Kitab Ban ke Rehna",
          "पूरी पारदर्शिता का वादा",
        ]),
        text: pick(lang, [
          "No more half-truths between us ❤️ Even when something is awkward, I'll come straight to you first 🤍",
          "Aage se humare beech kabhi koi baat adhoori nahi rahegi ❤️ Chahe baat mushkil ho, sabse pehle seedhe tumhe bataunga 🤍",
          "आगे से हमारे बीच कभी कोई बात छुपी नहीं रहेगी ❤️ बात कितनी भी मुश्किल हो, सबसे पहले सीधे तुम्हें बताऊँगा 🤍",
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
      {
        id: "gesture",
        label: pick(lang, [
          "Plan A Sweet Surprise",
          "Pyaara Surprise Plan",
          "प्यारा सरप्राइज़ प्लान",
        ]),
        text: pick(lang, [
          "I'm already putting a reminder for every milestone — and tonight, your favorite food and my undivided attention are yours 🥂💛",
          "Abse humara har special din hamesha yaad rahega — aur aaj shaam tumhari favorite treat aur poora waqt sirf tumhare liye 💛",
          "अब से हमारा हर ख़ास दिन हमेशा याद रहेगा — और आज शाम तुम्हारी पसंद और पूरा वक़्त सिर्फ़ तुम्हारे नाम 💛",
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
        {
          id: "safe-space",
          label: pick(lang, ["Soften & Move Closer", "Pyaar Se Kareeb Aana", "प्यार से पास आना"]),
          text: pick(lang, [
            "I never want silence between us ✨ Tell me one thing that would make your heart smile right now 🫶",
            "Main humare beech kabhi doori nahi chahta ✨ Batao abhi kis baat se tumhare chehre par smile aayegi? 🫶",
            "मैं हमारे बीच कभी दूरी नहीं चाहता ✨ बताओ अभी किस बात से तुम्हारे चेहरे पर मुस्कान आएगी? 🫶",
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
      {
        id: "gentle-hold",
        label: pick(lang, ["Warm Silence & Presence", "Saath Rehkar Sunna", "साथ रहकर सुनना"]),
        text: pick(lang, [
          "Take your time, I won't interrupt 🤍 Whenever you're ready, your feelings are completely safe with me 🫶",
          "Aaram se bolo, main bilkul beech mein nahi tokunga 🤍 Tumhare dil ki har baat mere paas safe hai 🫶",
          "आराम से बताओ, मैं बिल्कुल बीच में नहीं टोकूँगा 🤍 तुम्हारे दिल की हर बात मेरे पास सुरक्षित है 🫶",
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
  lastUserMessage?: string,
): PartnerQuestionGuidance {
  const language = detectSimLanguage(lastUserMessage || partnerMessage, pref);
  const topic = detectTopic(partnerMessage, fallbackTopic);
  const meta = TOPIC_FEELING_MAP[topic];
  const userSignals = lastUserMessage ? analyzeUserPsychology(lastUserMessage) : undefined;

  let partnerFeeling = pick(language, meta.feeling);
  let clearAnswerGuide = pick(language, meta.guide);
  let coachingTip = pick(language, meta.tip);

  // Couple-psychology contextual coaching based on what the user actually wrote in the chat
  if (userSignals) {
    if (userSignals.isDefensiveOrBlaming) {
      partnerFeeling = pick(language, [
        "Psychologically, blaming back triggers fight-or-flight: your partner feels attacked instead of heard, so they shut down further.",
        "Couple psychology ke hisaab se palat kar ilzaam lagane se partner ko lagta hai ki aap unka dard samajhne ke bajay fight kar rahe ho.",
        "कपल साइकोलॉजी के अनुसार पलटकर दोष देने से साथी को लगता है कि आप उनका दर्द समझने के बजाय लड़ रहे हैं।",
      ]);
      clearAnswerGuide = pick(language, [
        "Use a Gottman repair attempt: drop the defense immediately, validate one thing they felt, and restart calmly.",
        "Turant Gottman repair karo: blame/defense roko, unki ek feeling validate karo, aur pyaar se baat dobara shuru karo.",
        "तुरंत सुधार (repair) करें: बचाव रोकें, उनकी एक भावना को स्वीकारें, और शांत होकर दोबारा बात शुरू करें।",
      ]);
    } else if (userSignals.minimizesOrAvoids) {
      partnerFeeling = pick(language, [
        "Brushing it off ('no big deal / forget it') makes a partner feel emotionally invisible — small moments carry big attachment meaning.",
        "'Chhodo na / itni si baat' kehne se partner ko lagta hai ki unki feelings ki value nahi hai — chhoti baatein hi bharosa banati hain.",
        "'छोड़ो / इतनी सी बात' कहने से साथी को लगता है कि उनकी भावनाओं की कद्र नहीं है — छोटी बातें ही रिश्ता मज़बूत बनाती हैं।",
      ]);
      clearAnswerGuide = pick(language, [
        "Acknowledge that even if it seemed small to you, their hurt is real to them — then offer genuine care.",
        "Yeh maano ki bhale hi baat aapke liye chhoti thi, unka hurt real hai — phir dil se apnapan dikhao.",
        "यह मानें कि भले बात आपके लिए छोटी थी, उनका दुख असली है — फिर दिल से अपनापन दिखाएँ।",
      ]);
    } else if (
      userSignals.givesExplanation &&
      !userSignals.validatesEmotion &&
      !userSignals.takesOwnership
    ) {
      partnerFeeling = pick(language, [
        "Sharing a reason without validating their feelings first often lands like an excuse to a hurt partner.",
        "Pehle unka hurt maane bina sirf wajah batana partner ko bahana lag sakta hai — unhe pehle dil ka sukoon chahiye.",
        "पहले उनका दुख माने बिना सिर्फ़ कारण बताना साथी को बहाना लग सकता है — उन्हें पहले भावनात्मक सुकून चाहिए।",
      ]);
      clearAnswerGuide = pick(language, [
        "Lead with 1 line of empathy ('I know this hurt you'), keep your reason brief, and end with reassurance.",
        "Pehle 1 line pyaar aur samajh ki bolo ('mujhe pata hai tumhe bura laga'), phir apna reason aur ek pakka step jodo.",
        "पहले 1 लाइन सहानुभूति की कहें ('मुझे पता है तुम्हें बुरा लगा'), फिर अपना कारण और एक पक्का कदम जोड़ें।",
      ]);
    } else if (
      userSignals.proposesAction &&
      !userSignals.validatesEmotion &&
      !userSignals.givesReassurance
    ) {
      clearAnswerGuide = pick(language, [
        "Your practical step is great! Add one warm sentence about why they matter so the solution feels loving, not transactional.",
        "Aapka plan accha hai! Bas uske saath ek pyaar bhari line jodo taaki baat sirf formality nahi, dil se lage.",
        "आपका प्लान अच्छा है! बस उसके साथ एक स्नेह भरी लाइन जोड़ें ताकि बात सिर्फ़ औपचारिकता न लगे।",
      ]);
    } else if (mood === "softening" || mood === "connected") {
      coachingTip = pick(language, [
        "Their guard is coming down — stay gentle, warm, and consistent so emotional safety locks in.",
        "Partner ka gussa pighal raha hai — ab pyaar aur consistency banaye rakho taaki bharosa poori tarah jud jaaye.",
        "साथी की नाराज़गी पिघल रही है — अब प्यार और निरंतरता बनाए रखें ताकि भरोसा पूरी तरह जुड़ जाए।",
      ]);
    }
  }

  return {
    language,
    topic,
    partnerFeeling,
    clearAnswerGuide,
    coachingTip,
    answers: buildSuggestedAnswers(topic, language, partnerMessage, mood, userSignals),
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
  if (fresh) return fresh;
  // Cycle deterministically based on history length rather than repeating only the last string
  return candidates[used.length % candidates.length];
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

function categoryOpenDialogueCandidates(
  topic: TopicKey,
  lang: SimLanguage,
  userMessage: string,
): string[] {
  const snippet = userMessage.trim().replace(/\s+/g, " ").slice(0, 42);
  const quoted = snippet ? `"${snippet}${userMessage.trim().length > 42 ? "…" : ""}"` : "";

  switch (topic) {
    case "plans":
      return [
        pick(lang, [
          `I hear what you're saying (${quoted}), and I don't want to stay mad — just tell me honestly, when can we actually spend uninterrupted time together? 🥺`,
          `Tumhari baat suni (${quoted}), main bas yeh jaanna chahti hoon — agli baar jab plan banega toh cancel nahi hoga na? Exact time batao na 💛`,
          `तुम्हारी बात सुनी (${quoted}), मैं बस इतना जानना चाहता/चाहती हूँ — अगली बार जब मिलने का प्लान बनेगा तो पक्का रहेगा न? साफ़ समय बताओ 💛`,
        ]),
        pick(lang, [
          "I wasn't even angry about the plan itself — I just look forward to seeing you all week. Help me feel like our time together still excites you 🤍",
          "Baat sirf ek outing ki nahi thi yaar — main poore hafte tumse milne ka wait karti hoon. Bas itna batao tumhe bhi mujhse milna utna hi accha lagta hai na? 🥺",
          "बात सिर्फ़ बाहर जाने की नहीं थी — मैं पूरे दिल से तुमसे मिलने का इंतज़ार करता/करती हूँ। बस यह एहसास दिलाओ कि तुम भी मुझसे मिलने के लिए उतने ही उत्सुक हो 🥺",
        ]),
      ];
    case "replies":
      return [
        pick(lang, [
          `Okay, hearing ${quoted} makes me pause — I just hate seeing you online and feeling invisible. Can you tell me what really happened, and drop a quick text next time? 🥺`,
          `Chalo tumhari baat (${quoted}) samajh rahi hoon — bas jab tum online dikhte ho aur reply nahi aata toh dil ghabra jaata hai. Aage se ek chhota 'baad mein call karunga' bhej doge na? 💛`,
          `तुम्हारी बात (${quoted}) सुनकर मन थोड़ा हल्का हुआ — बस ऑनलाइन देखकर जवाब न मिले तो मन बेचैन हो जाता है। आगे से व्यस्त होने पर एक छोटा सा संदेश दे दोगे न? 💛`,
        ]),
        pick(lang, [
          "I don't expect instant texts 24/7 — just a tiny heads-up when you're busy so I'm not left guessing. Can we do that? 🤍",
          "Mujhe 24 ghante chat nahi chahiye — bas jab busy ho toh ek line bata diya karo taaki main overthink na karun 🤍",
          "मुझे हर पल चैट नहीं चाहिए — बस व्यस्त होने पर एक छोटा सा संदेश दे दिया करो ताकि मन में उलझन न रहे 🤍",
        ]),
      ];
    case "trust":
      return [
        pick(lang, [
          `I'm listening (${quoted}) — when it comes to trust, half-answers scare me more than the truth. Tell me everything openly so my heart can relax 🤍`,
          `Main sun rahi hoon (${quoted}) — bharose ke maamle mein adhoori baat aur darr badhati hai. Jo bhi sach hai poora saaf batao, main shanti se sunungi 🫂`,
          `मैं सुन रहा/रही हूँ (${quoted}) — भरोसे की बात हो तो आधी बात और डर बढ़ाती है। जो सच है खुलकर बताओ, मैं शांति से सुनूँगा/सुनूँगी 🫂`,
        ]),
        pick(lang, [
          "You don't have to be perfect with me — just never hide things. What stopped you from telling me directly in the first place? 😔",
          "Tumhe perfect banne ki zaroorat nahi — bas mujhse kuch chhupao mat. Sach batao, pehle batane mein kis baat ka darr laga? 😔",
          "तुम्हें परफ़ेक्ट बनने की ज़रूरत नहीं — बस मुझसे कुछ मत छुपाओ। सच बताओ, पहले साफ़ बताने में किस बात की झिझक थी? 😔",
        ]),
      ];
    case "forgotten_date":
      return [
        pick(lang, [
          `I hear you (${quoted}) — it wasn't about gifts, I just wanted to feel remembered on our special day. How can we turn tonight around together? 🥺`,
          `Baat samjhi (${quoted}) — mujhe koi mehenga gift nahi chahiye tha, bas itna ki humara khaas din tumhe yaad rahe. Aaj humare liye kuch pyaara plan karoge? 💛`,
          `बात समझी (${quoted}) — मुझे कोई तोहफ़ा नहीं चाहिए था, बस इतना कि हमारा ख़ास दिन तुम्हें याद रहे। आज हमारे लिए कुछ प्यारा प्लान करोगे? 💛`,
        ]),
        pick(lang, [
          "Days get busy, I know… I just never want 'us' to slip to the bottom of your mind. Tell me one memory of us you still smile about 🤍",
          "Maana life busy hoti hai… bas darr lagta hai ki kahin humari yaadein peeche na reh jayein. Batao humara kaunsa moment tumhe sabse zyada yaad aata hai? 🤍",
          "माना ज़िंदगी व्यस्त है… बस डर लगता है कि कहीं हमारी यादें पीछे न छूट जाएँ। बताओ हमारा कौन सा पल तुम्हें सबसे ज़्यादा मुस्कुराहट देता है? 🤍",
        ]),
      ];
    case "listening":
      return [
        pick(lang, [
          `Thank you for saying ${quoted} calmly — I'm listening too. Let's slow down and share one feeling at a time without interrupting 🫂`,
          `Accha laga tumne ${quoted} shanti se kaha — ab main bhi bina react kiye sun raha hoon. Ek-ek karke dil ki baat rakhein? 🤍`,
          `अच्छा लगा तुमने ${quoted} शांति से कहा — अब मैं भी बिना बहस सुन रहा/रही हूँ। एक-एक करके आराम से दिल की बात रखें? 🤍`,
        ]),
        pick(lang, [
          "I don't want us to talk past each other anymore. What do you feel I've been missing when you try to explain your side? 💛",
          "Ab ek doosre ke upar bolna band karte hain. Sach batao, tumhe kya lagta hai main tumhari kis baat ko samajh nahi pa raha hoon? 💛",
          "अब एक-दूसरे को टोकना बंद करते हैं। सच बताओ, तुम्हें क्या लगता है मैं तुम्हारी किस भावना को समझ नहीं पा रहा हूँ? 💛",
        ]),
      ];
    case "reassurance":
      return [
        pick(lang, [
          `Hearing ${quoted} helps, I just need to feel it clearly — tell me in simple words, why do you still choose me? 💛`,
          `Tumhari baat (${quoted}) sun kar accha laga, bas dil ko poora yakeen chahiye — seedhe alfaazon mein batao, tumhare liye mera hona kya maayne rakhta hai? 🤍`,
          `तुम्हारी बात (${quoted}) सुनकर अच्छा लगा, बस मन को पूरा यकीन चाहिए — साफ़ शब्दों में बताओ, तुम्हारे लिए मेरा साथ क्या मायने रखता है? 🤍`,
        ]),
        pick(lang, [
          "Sometimes reassurance isn't about big speeches — just knowing I'm still the person you want at the end of a hard day. Am I? 🥺",
          "Kabhi-kabhi bade vaadon ki nahi, bas is ehsaas ki zaroorat hoti hai ki thake hue din ke baad bhi tum mujhe hi dhoondhte ho… aisa hai na? 🥺",
          "कभी-कभी बड़े वादों की नहीं, बस इस एहसास की ज़रूरत होती है कि थके दिन के बाद भी तुम मुझे ही याद करते हो… ऐसा है न? 🥺",
        ]),
      ];
    default:
      return [
        pick(lang, [
          `I'm really hearing you (${quoted}) — let's not stay stuck in tension. Tell me what you need from me right now so we feel close again 🤍`,
          `Main tumhari baat (${quoted}) dil se sun raha hoon — humein door nahi hona hai. Batao abhi kya karne se hum dono ko sukoon milega? 💛`,
          `मैं तुम्हारी बात (${quoted}) पूरे दिल से सुन रहा/रही हूँ — हमें दूरी नहीं बढ़ानी है। बताओ अभी क्या करने से मन को सुकून मिलेगा? 💛`,
        ]),
        pick(lang, [
          "We're on the same side even when things feel messy 🫂 Share your honest thoughts — I'm right here listening without judgment 💛",
          "Thodi uljhan hai par hum ek hi team mein hain 🫂 Jo dil mein chal raha hai khulkar bolo, main bina judge kiye sun raha hoon 💛",
          "थोड़ी उलझन है पर हम एक ही टीम में हैं 🫂 जो दिल में है खुलकर कहो, मैं बिना किसी शिकायत के सुन रहा/रही हूँ 💛",
        ]),
      ];
  }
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
  const sig = analyzeUserPsychology(userMessage);

  // 1. User feels unloved / doubts partner's love
  if (sig.doubtsPartnersLove && !sig.isDefensiveOrBlaming) {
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
    const clampedWarmth = Math.min(100, Math.max(warmth, 38) + 8);
    const nextMood = moodFromWarmth(clampedWarmth);
    const partnerReply = pickUnused(candidates, [...usedPartnerReplies, lastPartnerMessage]);
    return {
      partnerReply,
      nextMood,
      nextWarmth: clampedWarmth,
      nextTopic: "reassurance",
      guidance: getGuidanceForPartnerMessage(
        partnerReply,
        lang,
        "reassurance",
        nextMood,
        userMessage,
      ),
      nudge: pick(lang, [
        "Your partner heard your hurt and reassured their love — now share your feelings openly.",
        "Partner ne aapka hurt sun kar pyaar se bharosa diya — ab aap bhi apni baat saaf aur pyaar se rakho.",
        "साथी ने आपका दुख समझकर प्यार से भरोसा दिया है — अब आप भी अपने दिल की बात साफ़ कहें।",
      ]),
    };
  }

  // 2. User feels unheard ("tum meri baat kyu nhi sunte ho")
  if (sig.asksWhyNotListening && !sig.isDefensiveOrBlaming) {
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
      guidance: getGuidanceForPartnerMessage(
        partnerReply,
        lang,
        "listening",
        nextMood,
        userMessage,
      ),
      nudge: pick(lang, [
        "They paused and opened the floor for you — explain your heart calmly now.",
        "Partner ne sunne ke liye dil khola hai — ab apni baat shanti aur pyaar se rakho.",
        "साथी ने आपकी बात सुनने के लिए मन खोला है — अब अपनी भावना शांति और प्यार से रखें।",
      ]),
    };
  }

  // 3. Family or health emergency mentioned — high empathy response tailored to category
  if (sig.reasonKind === "family_health" && !sig.isDefensiveOrBlaming) {
    const candidates = [
      pick(lang, [
        "Oh no, I didn't know it was about family/health 🥺 How is everyone doing right now? Everything else can wait — I'm right here with you 🫂🤍",
        "Arey yaar, mujhe nahi pata tha ghar ya tabiyat ki baat thi 🥺 Ab sab kaise hain? Baaki sab baad mein — main tumhare saath hoon 🫂🤍",
        "अरे, मुझे नहीं पता था परिवार या तबीयत की वजह थी 🥺 अब सब कैसे हैं? बाक़ी सब बाद में — मैं तुम्हारे साथ हूँ 🫂🤍",
      ]),
      pick(lang, [
        "Thank you for telling me the real reason 🤍 Family comes first, always. Just text me a tiny update when you get a minute so I don't worry 💛",
        "Accha kiya sach bata diya 🤍 Family sabse pehle hoti hai. Bas jab thoda free ho toh ek chhota message kar dena taaki mujhe chinta na ho 💛",
        "अच्छा किया सच बता दिया 🤍 परिवार सबसे पहले होता है। बस फ़ुर्सत मिलते ही एक छोटा सा संदेश दे देना ताकि चिंता न रहे 💛",
      ]),
    ];
    const clampedWarmth = Math.min(100, warmth + 24);
    const nextMood = moodFromWarmth(clampedWarmth);
    const partnerReply = pickUnused(candidates, [...usedPartnerReplies, lastPartnerMessage]);
    return {
      partnerReply,
      nextMood,
      nextWarmth: clampedWarmth,
      nextTopic: activeTopic,
      guidance: getGuidanceForPartnerMessage(
        partnerReply,
        lang,
        activeTopic,
        nextMood,
        userMessage,
      ),
      nudge: pick(lang, [
        "Sharing family/health context softened the mood immediately — check in warmly.",
        "Ghar/tabiyat ki sachai batane se partner turant samajh gaya — ab pyaar se baat aage badhao.",
        "परिवार/तबीयत की सच्चाई बताने से साथी तुरंत समझ गया — अब प्यार से बात आगे बढ़ाएँ।",
      ]),
    };
  }

  // 4. User explains a work/study/tired/tech/friends reason
  if (sig.givesExplanation && !sig.isDefensiveOrBlaming && !sig.isQuestion) {
    const what = reasonNoun(sig.reasonKind, lang);
    const topicSuffix =
      topic === "plans"
        ? sig.proposesAction
          ? pick(lang, [
              "Thank you for rescheduling clearly — next time just tell me earlier, okay? 💛",
              "Naya plan fix karne ke liye thank you — bas agli baar pehle bata dena, okay? 💛",
              "नया समय तय करने के लिए शुक्रिया — बस अगली बार पहले बता देना, ठीक है? 💛",
            ])
          : pick(lang, [
              "Next time just tell me early, and let's lock in a new time to meet? 💛",
              "Agli baar pehle bata dena, aur ab naya milne ka time fix karoge? 💛",
              "अगली बार पहले बता देना, और अब मिलने का नया समय पक्का करोगे? 💛",
            ])
        : topic === "replies"
          ? pick(lang, [
              "Next time just drop a 5-sec 'caught up, calling later' text so I don't overthink? 💛",
              "Agli baar bas ek 5-second ka 'kaam mein hoon' text daal dena? 💛",
              "अगली बार बस 5 सेकंड में 'व्यस्त हूँ' लिख देना ताकि मन बेचैन न हो? 💛",
            ])
          : pick(lang, [
              "Thank you for being honest with me — it really helps me understand 🤍",
              "Sach batane ke liye thank you — ab baat kaafi clear lag rahi hai 🤍",
              "सच्चाई बताने के लिए शुक्रिया — अब बात काफ़ी साफ़ लग रही है 🤍",
            ]);

    const candidates =
      sig.reasonKind === "protect_feelings"
        ? [
            pick(lang, [
              "I hear you didn't want to hurt me, but hiding things ends up hurting even more 😔 Next time trust me with the truth — I can handle it if we talk gently 🤍",
              "Samajhti hoon tum mujhe hurt nahi karna chahte the, par baat chhupane se aur zyada dard hota hai 😔 Aage se seedha sach bol dena — main pyaar se samjhungi 🤍",
              "समझती/समझता हूँ कि तुम मुझे दुख नहीं देना चाहते थे, पर बात छुपाने से ज़्यादा ठेस लगती है 😔 आगे से सच सीधे बता देना — हम प्यार से सँभाल लेंगे 🤍",
            ]),
          ]
        : sig.reasonKind === "other"
          ? [
              pick(lang, [
                `Thank you for explaining what happened 🤍 I wasn't trying to give you a hard time — I just missed you 🥺 ${topicSuffix}`,
                `Accha laga tumne poori wajah batai 🤍 Main ladaai nahi chahti — bas hurt ho gayi thi 🥺 ${topicSuffix}`,
                `अच्छा लगा तुमने पूरी वजह बताई 🤍 मैं झगड़ा नहीं चाहता/चाहती — बस मन आहत हो गया था 🥺 ${topicSuffix}`,
              ]),
            ]
          : [
              pick(lang, [
                `I get that ${what} got in the way 🤍 I wasn't mad at ${what} — I just missed you 🥺 ${topicSuffix}`,
                `Samajh sakta hoon ${what} ki wajah se problem hui 🤍 Mujhe ${what} se shikayat nahi — bas tumhari yaad aa rahi thi 🥺 ${topicSuffix}`,
                `समझ सकता हूँ ${what} की वजह से उलझन हुई 🤍 मुझे ${what} से शिकायत नहीं — बस तुम्हारी याद आ रही थी 🥺 ${topicSuffix}`,
              ]),
              pick(lang, [
                `Okay, knowing it was ${what} helps a lot 🫂 Just remember to share things with me instead of leaving me guessing 💛`,
                `Accha, ab samajh aaya ki ${what} chal raha tha 🫂 Bas aage se pehle bata diya karo taaki main galat na sochun 💛`,
                `अच्छा, अब समझ आया कि ${what} की वजह थी 🫂 बस आगे से पहले बता दिया करो ताकि मन में ग़लतफ़हमी न आए 💛`,
              ]),
            ];
    const delta = sig.validatesEmotion || sig.takesOwnership || sig.givesReassurance ? 22 : 14;
    const clampedWarmth = Math.min(100, warmth + delta);
    const nextMood = moodFromWarmth(clampedWarmth);
    const partnerReply = pickUnused(candidates, [...usedPartnerReplies, lastPartnerMessage]);
    return {
      partnerReply,
      nextMood,
      nextWarmth: clampedWarmth,
      nextTopic: activeTopic,
      guidance: getGuidanceForPartnerMessage(
        partnerReply,
        lang,
        activeTopic,
        nextMood,
        userMessage,
      ),
      nudge: pick(lang, [
        "Sharing the real reason helped — add a line validating their feelings to make them feel even closer.",
        "Sach batane se kaafi fark pada — ab thoda pyaar aur unki feeling ki kadar jodo.",
        "सच्चा कारण बताने से बात काफ़ी सुधरी — अब थोड़ा स्नेह और उनकी भावना की कद्र जोड़ें।",
      ]),
    };
  }

  // 5. User asks a genuine question (unless they are minimizing/dismissing the issue)
  if (sig.isQuestion && !sig.isDefensiveOrBlaming && !sig.minimizesOrAvoids) {
    let candidates: string[];

    if (
      /\b(hurt|bura|upset|angry|gussa|feel|kyu|kyun)\b|लगा|नाराज़|दुख|चोट|ठेस|क्यों/i.test(lower)
    ) {
      candidates = [
        pick(lang, [
          `Honestly, it hurt ${contextSnippet} because I felt alone waiting 😔 I just want to feel like my heart matters to you — thank you for asking 🤍`,
          `Sach bolun toh ${contextSnippet} bura isliye laga kyunki akela feel hua 🥺 Bas itna ehsaas chahiye ki mere dil ki value hai — tumhara poochna accha laga 🤍`,
          `सच कहूँ तो ${contextSnippet} दुख इसलिए हुआ क्योंकि अकेलापन लगा 🥺 बस यह एहसास चाहिए था कि मेरे दिल की कद्र है — तुम्हारा पूछना अच्छा लगा 🤍`,
        ]),
        pick(lang, [
          "It wasn't just one moment — I missed feeling like a priority 💔 Talking calmly like this already makes me feel safer 🫂",
          "Baat ek pal ki nahi, bas laga main pehle jaisi priority nahi raha 💔 Par tumhara pyaar se poochna dil ko sukoon de gaya 🫂",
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
          "Just knowing I'm on your mind — even a 10-second check-in text makes me feel loved ✨💛",
          "Bas itna ki busy dino mein bhi tumhe mera khayal rahe — tumhara ek chhota sa text bhi dil khush kar deta hai ✨💛",
          "बस इतना कि व्यस्त दिनों में भी तुम्हें मेरा ख़्याल रहे — तुम्हारा एक छोटा संदेश भी दिल खुश कर देता है ✨💛",
        ]),
      ];
    } else if (
      /\b(okay|forgive|maaf|theek|meet|call|time|mil|maan|coffee|dinner)\b|माफ़|मिल|कॉल|मान/i.test(
        lower,
      )
    ) {
      candidates = [
        pick(lang, [
          "I'm softening already 💛 Knowing you want to fix this changes everything — let's talk tonight, just us 🫶✨",
          "Ab gussa pighal raha hai yaar 💛 Tumhari parwah dekh kar accha laga — aaj aaram se baat karte hain, sirf hum dono 🫶✨",
          "अब नाराज़गी पिघल रही है 💛 तुम्हारी परवाह देखकर अच्छा लगा — आज आराम से बात करते हैं, सिर्फ़ हम दोनों 🫶✨",
        ]),
      ];
    } else {
      candidates = categoryOpenDialogueCandidates(activeTopic, lang, userMessage);
    }

    const nextWarmth = Math.min(100, warmth + 16);
    const nextMood = moodFromWarmth(nextWarmth);
    const partnerReply = pickUnused(candidates, [...usedPartnerReplies, lastPartnerMessage]);
    return {
      partnerReply,
      nextMood,
      nextWarmth,
      nextTopic: activeTopic,
      guidance: getGuidanceForPartnerMessage(
        partnerReply,
        lang,
        activeTopic,
        nextMood,
        userMessage,
      ),
      nudge: pick(lang, [
        "Great move — asking with care helped your partner open up from the heart.",
        "Bohot accha — pyaar se poochhne par unhone apne dil ki asli feeling bata di.",
        "बहुत बढ़िया — प्यार से पूछने पर उन्होंने अपने दिल की असली भावना साफ़ बता दी।",
      ]),
    };
  }

  // 6. Score psychological signals for warmth progression
  let delta = 0;
  if (sig.validatesEmotion) delta += 18;
  if (sig.takesOwnership) delta += 18;
  if (sig.givesReassurance) delta += 18;
  if (sig.proposesAction) delta += 14;
  if (sig.isWarmOpener) delta += 6;
  if (sig.minimizesOrAvoids) delta -= 12;
  if (sig.isDefensiveOrBlaming) delta -= 22;

  const isBareColdReply =
    sig.wordCount <= 2 &&
    !sig.validatesEmotion &&
    !sig.takesOwnership &&
    !sig.givesReassurance &&
    !sig.proposesAction &&
    !sig.isWarmOpener;
  if (isBareColdReply) delta -= 10;

  if (delta === 0 && !sig.isDefensiveOrBlaming && !sig.minimizesOrAvoids && !isBareColdReply) {
    delta += 7; // Honest conversational effort
  }

  const nextWarmth = Math.max(8, Math.min(100, warmth + delta));
  const nextMood = moodFromWarmth(nextWarmth);

  let candidates: string[] = [];

  if (sig.isDefensiveOrBlaming) {
    candidates = [
      pick(lang, [
        `Turning it back on me ${contextSnippet} hurts even more 😔 I don't want to fight — I just want to feel heard by you 💔`,
        `Meri feeling samajhne ke bajay blame daalna aur hurt karta hai 😔 Main ladna nahi chahta — bas chahta hoon tum dil se samjho 💔`,
        `मेरी भावना समझने के बजाय दोष देना और दुख देता है 😔 मैं लड़ना नहीं चाहता — बस चाहता हूँ तुम दिल से समझो 💔`,
      ]),
      pick(lang, [
        "Getting defensive makes me pull away 🥺 Please pause for a second and hear why I'm hurting 🤍",
        "Aise gussa ya defense dikhate ho toh dil toot jaata hai 🥺 Ek pal ruk kar samjho na bura kyun laga 🤍",
        "ऐसे गुस्सा या बचाव करने से दिल टूट जाता है 🥺 एक पल रुककर समझो न मुझे दुख क्यों हुआ 🤍",
      ]),
    ];
  } else if (sig.minimizesOrAvoids) {
    candidates = [
      pick(lang, [
        `Saying "it's no big deal" hurts when it mattered to me ${contextSnippet} 😔 Please don't brush my feelings aside — just hear me for a minute 🤍`,
        `Jab tum "chhodo na / itni si baat" bolte ho toh lagta hai meri feeling ki koi value hi nahi 😔 Mere liye yeh chhoti baat nahi thi yaar 🤍`,
        `जब तुम "छोड़ो / इतनी सी बात" कहते हो तो लगता है मेरी भावना की कोई कद्र ही नहीं 😔 मेरे लिए यह छोटी बात नहीं थी 🤍`,
      ]),
      pick(lang, [
        "I wish I could just forget it like that, but my heart is still sore 🥺 Acknowledge my hurt first, then we can move forward 💛",
        "Kaash main bhi aise hi bhool jaati, par dil abhi bhi dukha hai 🥺 Ek baar pyaar se samjho toh sahi 💛",
        "काश मैं भी ऐसे ही भूल पाता/पाती, पर दिल अभी भी दुखा है 🥺 एक बार प्यार से समझो तो सही 💛",
      ]),
    ];
  } else if (isBareColdReply) {
    candidates = [
      pick(lang, [
        "One or two words feels cold right now 😔 Give me a real reply from your heart — do you care? 🥺",
        "Itne chhote reply se aur doori lagti hai 😔 Please dil se ek poora aur pyaar bhara jawab do 🥺",
        "इतने छोटे जवाब से और दूरी लगती है 😔 कृपया दिल से एक पूरा और प्यार भरा जवाब दो 🥺",
      ]),
      pick(lang, [
        "I opened my heart and got two words back 💔 Tell me clearly what you're actually feeling?",
        "Maine itne dil se baat rakhi aur tumne bas itna sa likha 💔 Apne dil ki baat saaf batao na?",
        "मैंने इतने दिल से कहा और तुमने बस दो शब्द लिखे 💔 अपने दिल की बात साफ़ बताओ न?",
      ]),
    ];
  } else if (sig.isWarmOpener) {
    candidates = [
      pick(lang, [
        `Hey 🤍 I'm glad you're talking to me softly. I was just feeling hurt ${contextSnippet} — tell me what's on your mind 🥺`,
        `Haan sun rahi hoon 🤍 Accha laga tum pyaar se baat shuru kar rahe ho. Bas ${contextSnippet} dil thoda hurt tha — bolo kya kehna hai 🥺`,
        `हाँ सुन रहा/रही हूँ 🤍 अच्छा लगा तुम प्यार से बात कर रहे हो। बस ${contextSnippet} मन थोड़ा आहत था — कहो क्या कहना है 🥺`,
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
        "Owning it with love means everything 🤍 I feel safe with you again — let's move forward together 🫶✨",
        "Bina ego ke itna pyaar se samajhna bohot badi baat hai 🤍 Ab dil ko sukoon mila — aao pyaar se aage badhein 🫶✨",
        "बिना अहं के तुम्हारा इतना प्यार से समझना बहुत मायने रखता है 🤍 अब मन को सुकून मिला — चलो प्यार से आगे बढ़ें 🫶✨",
      ]),
    ];
  } else if (
    (sig.validatesEmotion || sig.takesOwnership || sig.givesReassurance) &&
    sig.proposesAction
  ) {
    const actionAck =
      sig.actionKind === "call"
        ? pick(lang, [
            "Hearing your voice on a call right now will actually calm my heart 💛",
            "Abhi call pe tumhari awaaz sun kar sach mein dil shant ho jayega 💛",
            "अभी कॉल पर तुम्हारी आवाज़ सुनकर सच में मन शांत हो जाएगा 💛",
          ])
        : sig.actionKind === "meet"
          ? pick(lang, [
              "Spending real time together like that sounds so comforting 🫶",
              "Saath milkar baat karne ka plan sun kar dil ko sukoon mila 🫶",
              "साथ मिलकर बात करने का विचार सुनकर मन को सुकून मिला 🫶",
            ])
          : pick(lang, [
              "Having a clear time and commitment from you makes me feel valued again 💛",
              "Tumhara clear time aur vaada dekh kar bharosa wapas aa raha hai 💛",
              "तुम्हारा पक्का समय और वादा देखकर भरोसा वापस लौट रहा है 💛",
            ]);
    candidates = [
      pick(lang, [
        `Thank you for truly understanding me 🤍 ${actionAck} I'm ready to move past this together 🫂✨`,
        `Dil se samajhne ke liye thank you 🤍 ${actionAck} Chalo ab pyaar se aage badhein 🫂✨`,
        `दिल से समझने के लिए शुक्रिया 🤍 ${actionAck} चलो अब प्यार से आगे बढ़ें 🫂✨`,
      ]),
    ];
  } else if (sig.validatesEmotion || sig.takesOwnership || sig.givesReassurance) {
    candidates = [
      pick(lang, [
        `Thank you for hearing my heart 🤍 I'm softening already — tell me clearly, how will we handle ${contextSnippet} from now on? 🫶`,
        `Accha laga tumne meri feeling samjhi 🤍 Gussa kam ho raha hai — bas ek clear baat batao, aage ${contextSnippet} kaise sambhalenge? 🫶`,
        `अच्छा लगा तुमने मेरी भावना समझी 🤍 नाराज़गी कम हो रही है — बस एक साफ़ बात बताओ, आगे इसे कैसे सँभालेंगे? 🫶`,
      ]),
      pick(lang, [
        "That helps me breathe easier 🫂 I love you too — just give me one clear step or time so my heart can fully relax 💛",
        "Yeh sun kar thoda sukoon mila 🫂 Mujhe bhi tumse pyaar hai — bas ek pakka step ya time bata do taaki dil poora shant ho 💛",
        "यह सुनकर थोड़ा सुकून मिला 🫂 मुझे भी तुमसे प्यार है — बस एक पक्का कदम या समय बता दो ताकि मन पूरा शांत हो 💛",
      ]),
    ];
  } else if (sig.proposesAction) {
    candidates =
      sig.actionKind === "listen"
        ? [
            pick(lang, [
              "Thank you for pausing and actually letting me speak 🤍 I just wanted you to hear how lonely it felt without arguing back 🫂",
              "Shanti se sunne ke liye thank you 🤍 Mujhe ladai nahi karni thi — bas apni feeling bina toke batani thi 🫂",
              "शांति से सुनने के लिए शुक्रिया 🤍 मुझे बहस नहीं करनी थी — बस बिना टोके अपने दिल की बात रखनी थी 🫂",
            ]),
          ]
        : sig.actionKind === "call"
          ? [
              pick(lang, [
                "Wanting to call right now actually softens me a bit 💛 Just tell me honestly why you went quiet earlier too 🥺",
                "Abhi call karne ka poochhna accha laga 💛 Bas call pe pyaar se yeh bhi batana ki pehle reply kyun nahi aaya 🥺",
                "अभी कॉल करने की बात सुनकर मन थोड़ा शांत हुआ 💛 बस प्यार से यह भी बताना कि पहले जवाब क्यों नहीं आया 🥺",
              ]),
            ]
          : [
              pick(lang, [
                `A plan like that helps, thank you 🤍 Just tell me honestly — do you also see why I felt hurt ${contextSnippet}? 🥺`,
                `Plan batane ke liye thank you 🤍 Par ek chhoti si baat — kya tum samajhte ho mujhe ${contextSnippet} kitna bura laga? 🥺`,
                `प्लान बताने के लिए शुक्रिया 🤍 पर क्या तुम समझते हो कि मुझे कितना अकेला और बुरा लगा? 🥺`,
              ]),
              pick(lang, [
                "I appreciate you wanting to fix things 💛 Pair it with a little warmth about how you feel about us, and I'm all yours ✨",
                "Accha laga tum theek karna chahte ho 💛 Bas thoda apne pyaar ka ehsaas bhi dikhao toh dil poora pighal jaaye ✨",
                "अच्छा लगा तुम सब ठीक करना चाहते हो 💛 बस थोड़ा अपने प्यार का एहसास भी जताओ तो मन पूरा मान जाए ✨",
              ]),
            ];
  } else {
    // Rich, category-aware conversational responses that reference what the user actually wrote
    candidates = categoryOpenDialogueCandidates(activeTopic, lang, userMessage);
  }

  const partnerReply = pickUnused(candidates, [...usedPartnerReplies, lastPartnerMessage]);

  let nudge = pick(lang, [
    "Keep leading with empathy and a clear next step — you're building emotional safety.",
    "Pyaar aur saaf baat rakho — aap sahi direction mein ja rahe ho.",
    "प्यार और साफ़ बात बनाए रखें — आप सही दिशा में जा रहे हैं।",
  ]);
  if (sig.isDefensiveOrBlaming) {
    nudge = pick(lang, [
      "Gottman insight: defensiveness escalates conflict. Validate their hurt first, then share your side.",
      "Couple psychology tip: blame ya defense se partner aur hurt ho gaya. Pehle unke dil ki baat maano.",
      "कपल साइकोलॉजी टिप: सफ़ाई या दोष देने से साथी और आहत हो गया। पहले उनकी भावना स्वीकारें।",
    ]);
  } else if (sig.minimizesOrAvoids) {
    nudge = pick(lang, [
      "Avoid minimizing ('no big deal'). What feels small to one partner can feel huge to the other's heart.",
      "'Chhodo/itni si baat' bolne se partner ko lagta hai unka dard maayne nahi rakhta — pehle unki feeling validate karo.",
      "'छोड़ो/इतनी सी बात' कहने से साथी को लगता है उनका दर्द मायने नहीं रखता — पहले उनकी भावना स्वीकारें।",
    ]);
  } else if (isBareColdReply) {
    nudge = pick(lang, [
      "Short replies feel distant during conflict — offer one full, warm sentence.",
      "Chhote reply se distance lagta hai — dil se ek poora clear jawab do.",
      "छोटे जवाब से दूरी लगती है — दिल से एक पूरा और साफ़ जवाब दें।",
    ]);
  } else if (nextWarmth >= 75) {
    nudge = pick(lang, [
      "Beautiful repair! Your partner feels heard, valued, and emotionally safe.",
      "Bohot pyaara repair! Partner ko lag raha hai ki aap unhe dil se samajhte aur pyaar karte ho.",
      "बहुत सुंदर सुधार! साथी को महसूस हो रहा है कि आप उन्हें दिल से समझते और प्यार करते हैं।",
    ]);
  } else if (turnCount >= 1 && (sig.validatesEmotion || sig.givesReassurance)) {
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
    guidance: getGuidanceForPartnerMessage(partnerReply, lang, activeTopic, nextMood, userMessage),
    nudge,
  };
}
