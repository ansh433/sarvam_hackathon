import type { LanguageCode } from "./languages.ts";

type Voices = { customers: string[]; maa: string };

/** Bulbul speakers who are native in each language. */
export const VOICES: Record<LanguageCode, Voices> = {
  "hi-IN": {
    customers: ["kabir_hi_conversational", "ritu_hi_social_lively", "rahul_hi_conversational"],
    maa: "roopa_hi_conversational",
  },
  "pa-IN": { customers: ["anand_pa_conversation", "harpreet_pa_narration"], maa: "harpreet_pa_narration" },
  "ta-IN": { customers: ["arun_ta_customer", "nila_ta_customer"], maa: "meenakshi_ta_narration" },
  "te-IN": { customers: ["srinath_te_customer", "bindu_te_customer"], maa: "pooja_te_conversation" },
  "kn-IN": { customers: ["chetan_kn_conversation", "sahana_kn_customer"], maa: "chaitra_kn_conversation" },
  "ml-IN": { customers: ["sreejith_ml_customer", "anagha_ml_companion"], maa: "nimisha_ml_companion" },
  "mr-IN": { customers: ["nilesh_mr_conversation", "ishita_mr_conversational"], maa: "ishita_mr_conversational" },
  "gu-IN": { customers: ["bhavik_gu_conversation", "pooja_gu_customer"], maa: "pooja_gu_conversational" },
  "bn-IN": { customers: ["arnab_bn_conversation", "roopa_bn_conversational"], maa: "roopa_bn_conversational" },
  "od-IN": { customers: ["ashis_or_customer", "ipsita_or_customer"], maa: "subhashree_or_customer" },
};
