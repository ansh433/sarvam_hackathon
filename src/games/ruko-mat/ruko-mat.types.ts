export type SurpriseWord = {
  word: string;
  /** Other ways it can be written down, such as in Hindi letters. */
  alsoWritten: string[];
};

export type RukoTopic = { topic: string; topicHindi: string; surpriseWords: SurpriseWord[] };

export type RukoTopicView = { topic: string; topicHindi: string; words: string[] };

/** Worked out from the recording by the server. Phones never send this themselves. */
export type RukoMove = {
  spokeMs: number;
  longestPauseMs: number;
  didFinish: boolean;
  /** Null when Saaras couldn't be asked. */
  wordsUsed: string[] | null;
  isDailyLimitReached: boolean;
  wordsPerMinute: number | null;
};

/** There is no right answer to reveal: the players' own numbers are the result. */
export type RukoAnswer = null;
