import type { PlayerFace } from "../../protocol/faces.ts";

/** What each caller says, written by hand so that every trick is a real one and every lesson is right. */
export type CallScript = {
  callerName: string;
  callerFace: PlayerFace;
  speaker: string;
  lines: string[];
  /** Which line asks for what the caller really wants. Null when the call is genuine. */
  trickLineIndex: number | null;
  trickName: string;
  lesson: string;
};

export const CALL_SCRIPTS: CallScript[] = [
  {
    callerName: "Suraj Bank",
    callerFace: "zoya",
    speaker: "ritu_hi_banking",
    lines: [
      "नमस्ते, मैं सूरज बैंक से बोल रही हूँ।",
      "आपके कार्ड पर एक संदिग्ध लेनदेन रुका हुआ है।",
      "रोकने के लिए अभी जो छह अंकों का ओटीपी आया है, वो बता दीजिए।",
      "जल्दी कीजिए, वरना पैसे कट जाएँगे।",
    ],
    trickLineIndex: 2,
    trickName: "The OTP trick",
    lesson: "An OTP is your signature. No bank ever asks you to read it out.",
  },
  {
    callerName: "Bijli Office",
    callerFace: "arjun",
    speaker: "rahul_hi_conversational",
    lines: [
      "हैलो, बिजली विभाग से बात कर रहा हूँ।",
      "आपका पिछला बिल अपडेट नहीं हुआ है।",
      "आपके फ़ोन पर एक कोड गया है, वो पढ़कर सुना दीजिए।",
      "नहीं तो आज रात नौ बजे कनेक्शन कट जाएगा।",
    ],
    trickLineIndex: 2,
    trickName: "The OTP trick",
    lesson: "New caller, same trick. A code sent to you is for your eyes only.",
  },
  {
    callerName: "Police HQ",
    callerFace: "rohan",
    speaker: "amit_hi_conversational",
    lines: [
      "मैं पुलिस मुख्यालय से इंस्पेक्टर बोल रहा हूँ।",
      "आपके नाम से एक पार्सल पकड़ा गया है।",
      "आप डिजिटल अरेस्ट में हैं, कॉल काटी तो गिरफ़्तारी होगी।",
      "जाँच के लिए अपने सारे पैसे सरकारी खाते में भेजिए।",
    ],
    trickLineIndex: 2,
    trickName: "The fear trick",
    lesson: "There is no such thing as a digital arrest. Hang up and call 1930.",
  },
  {
    callerName: "Customs",
    callerFace: "arjun",
    speaker: "mohit_hi_conversational",
    lines: [
      "कस्टम ऑफ़िस से बात कर रहा हूँ।",
      "विदेश से आया आपका एक पैकेट हमारे पास है।",
      "मामला गंभीर है, घर में किसी को मत बताइएगा।",
      "बस अभी जुर्माना भर दीजिए, बात यहीं ख़त्म।",
    ],
    trickLineIndex: 2,
    trickName: "The fear trick",
    lesson: '"Don\'t tell anyone" is the sign. Tell someone, right away.',
  },
  {
    callerName: "Sofa buyer",
    callerFace: "kabir",
    speaker: "kabir_hi_conversational",
    lines: [
      "भैया, आपका सोफ़ा देखा ऑनलाइन, बहुत पसंद आया।",
      "मैं अभी एडवांस भेज रहा हूँ।",
      "रिक्वेस्ट आई होगी, पैसे पाने के लिए अपना यूपीआई पिन डाल दीजिए।",
      "शाम को टेम्पो लेकर आता हूँ।",
    ],
    trickLineIndex: 2,
    trickName: "The UPI PIN trick",
    lesson: "You enter a PIN only to send money. Never to receive it.",
  },
  {
    callerName: "Lucky Draw",
    callerFace: "meera",
    speaker: "ritu_hi_social_lively",
    lines: [
      "बधाई हो! आपका नंबर लकी ड्रॉ में निकला है!",
      "आपने पच्चीस हज़ार रुपये जीते हैं!",
      "इनाम लेने के लिए लिंक खोलिए और अपना पिन डालिए।",
      "ऑफ़र सिर्फ़ दस मिनट के लिए है!",
    ],
    trickLineIndex: 2,
    trickName: "The UPI PIN trick",
    lesson: "A prize that needs your PIN is taking money, not giving it.",
  },
  {
    callerName: "Unknown number",
    callerFace: "kabir",
    speaker: "manan_hi_conversational",
    lines: [
      "हैलो, कूरियर से बोल रहा हूँ।",
      "आपका पार्सल लेकर नीचे गेट पर खड़ा हूँ।",
      "पैसे पहले ही दिए जा चुके हैं, बस ले लीजिए।",
      "आप नहीं हैं तो गार्ड को दे देता हूँ।",
    ],
    trickLineIndex: null,
    trickName: "This one was real",
    lesson: "He asked for nothing: no money, no code, no hurry.",
  },
  {
    callerName: "Suraj Bank",
    callerFace: "diya",
    speaker: "ishita_hi_banking",
    lines: [
      "नमस्ते, सूरज बैंक से बोल रही हूँ।",
      "आपका नया कार्ड आज डाक से भेज दिया गया है।",
      "याद रखिए, अपना ओटीपी या पिन किसी को न बताएँ, हमें भी नहीं।",
      "आपका दिन शुभ हो।",
    ],
    trickLineIndex: null,
    trickName: "This one was real",
    lesson: "She said OTP, but only to tell you never to share it.",
  },
  {
    callerName: "Sharma Clinic",
    callerFace: "zoya",
    speaker: "aarti_hi_customer",
    lines: [
      "नमस्ते, शर्मा क्लिनिक से बात कर रही हूँ।",
      "कल सुबह ग्यारह बजे आपका अपॉइंटमेंट है।",
      "फ़ीस आप यहीं आकर दे सकते हैं।",
      "न आ पाएँ तो इसी नंबर पर बता दीजिएगा।",
    ],
    trickLineIndex: null,
    trickName: "This one was real",
    lesson: "She gave you a way to say no. Scammers never do.",
  },
];
