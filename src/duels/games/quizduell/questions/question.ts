export type Answers = readonly [string, string, string, string];

export interface Question {
  de: string;
  en: string;
  /** The first answer is the right one. The engine shuffles them. */
  answers: { de: Answers; en: Answers };
}

/** `en` answers can be left out when they are the same words. */
export function q(de: string, en: string, answers: Answers, english: Answers = answers): Question {
  return { de, en, answers: { de: answers, en: english } };
}
