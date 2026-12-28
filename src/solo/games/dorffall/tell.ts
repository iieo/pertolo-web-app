import type { Locale } from '../../types';
import { CRIMES, PEOPLE, PLACES, WITNESSES } from './cast';
import type { Claim } from './engine';
import type { Case } from './generate';

const HOURS = {
  de: ['sechs', 'sieben', 'acht', 'neun', 'zehn'],
  en: ['six', 'seven', 'eight', 'nine', 'ten'],
};
const NUMBERS = {
  de: [
    'keine',
    'genau eine Person',
    'genau zwei',
    'genau drei',
    'genau vier',
    'genau fünf',
    'genau sechs',
  ],
  en: [
    'none',
    'exactly one',
    'exactly two',
    'exactly three',
    'exactly four',
    'exactly five',
    'exactly six',
  ],
};

/** Every sentence starts with the hour or keeps it at the end, both sound natural in both languages. */
const WAYS: Record<
  Locale,
  Record<Exclude<Claim['kind'], 'count' | 'seen' | 'trace'>, readonly string[]>
> = {
  de: {
    at: ['{When} war ich {at}.', 'Ich war {when} {at}.', '{When}? Da war ich {at}.'],
    with: [
      '{When} war ich {at}, und {who} war auch dort.',
      'Ich war {when} {at}, zusammen mit {who}.',
      '{When} habe ich mit {who} geplaudert. Das war {at}.',
    ],
    together: [
      '{When} war ich mit {who} zusammen. Wo, ist ja wohl unsere Sache.',
      '{Who} und ich, wir waren {when} am selben Ort.',
      '{When} stand {who} direkt neben mir. Fragen Sie nur.',
    ],
    alone: [
      '{When} war ich {at}, und zwar ganz allein.',
      'Ich war {when} {at}. Von den anderen war niemand da.',
      '{When} hatte ich meine Ruhe: Ich war allein {at}.',
    ],
    without: [
      '{When} war ich {at}. {Who} war jedenfalls nicht dort.',
      'Ich war {when} {at}, aber von {who} keine Spur.',
      '{When} war ich {at} und habe auf {who} gewartet. Vergeblich.',
    ],
    never: [
      '{At} war ich den ganzen Abend nicht.',
      'Ich war an diesem Abend kein einziges Mal {at}.',
      '{At}? Da hat mich an dem Abend niemand gesehen, ich war nämlich nicht dort.',
    ],
  },
  en: {
    at: ['{When}, I was {at}.', 'I was {at} {when}.', '{When}? I was {at}.'],
    with: [
      '{When}, I was {at}, and {who} was there too.',
      'I was {at} {when}, together with {who}.',
      '{When}, I had a chat with {who}. That was {at}.',
    ],
    together: [
      '{When}, I was with {who}. Where? That is our own business.',
      '{Who} and I were in the same place {when}.',
      '{When}, {who} was standing right next to me. Just ask.',
    ],
    alone: [
      '{When}, I was {at}, all by myself.',
      'I was {at} {when}. None of the others were there.',
      '{When}, I had some peace and quiet: I was alone {at}.',
    ],
    without: [
      '{When}, I was {at}. {Who} was definitely not there.',
      'I was {at} {when}, but there was no sign of {who}.',
      '{When}, I was {at} waiting for {who}. In vain.',
    ],
    never: [
      'I was not {at} at all that evening.',
      'I was not {at} a single time that evening.',
      '{At}? I was not there at any of those hours.',
    ],
  },
};

const CLUES: Record<Locale, Record<'none' | 'count' | 'seen' | 'trace', readonly string[]>> = {
  de: {
    none: [
      '{Witness} schwört: {When} war {at} niemand von den Verdächtigen.',
      '{When} war {at} keiner der Verdächtigen. Das sagt {witness}.',
    ],
    count: [
      '{Witness} hat {when} {at} {count} von den Verdächtigen gezählt.',
      '{When} war{n} {at} {count} von den Verdächtigen. Das weiß {witness}.',
    ],
    seen: [
      '{Witness} hat {who} {when} {at} gesehen.',
      '{When} war {who} {at}. Das hat {witness} beobachtet.',
    ],
    trace: ['{trace}. Wer es war, muss an diesem Abend auch {at} gewesen sein.'],
  },
  en: {
    none: [
      '{Witness} swears: {when}, none of the suspects were {at}.',
      '{When}, there was no suspect {at}. That is what {witness} says.',
    ],
    count: [
      '{Witness} counted {count} of the suspects {at} {when}.',
      '{When}, {count} of the suspects {were} {at}. {Witness} is sure of it.',
    ],
    seen: ['{Witness} saw {who} {at} {when}.', '{When}, {who} was {at}. {Witness} noticed.'],
    trace: ['{trace}. Whoever did it must have been {at} at some point that evening.'],
  },
};

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function fill(pattern: string, values: Record<string, string>): string {
  return pattern.replace(/\{(\w+)\}/g, (_, key: string) => {
    const small = key.charAt(0).toLowerCase() + key.slice(1);
    const value = values[small] ?? '';
    return key === small ? value : capital(value);
  });
}

/** What a finished case needs to be told. Written cases bring their own sentences. */
export type Told = Pick<Case, 'cast' | 'scenes' | 'from' | 'tone'>;

export const hourName = (from: number, hour: number, locale: Locale): string =>
  HOURS[locale][from + hour - 6]!;
export const atHour = (from: number, hour: number, locale: Locale): string =>
  `${locale === 'de' ? 'um' : 'at'} ${hourName(from, hour, locale)}`;

export function claimText(claim: Claim, index: number, it: Told, locale: Locale): string {
  const turn = it.tone + index * 7;
  const place = 'place' in claim ? PLACES[it.scenes[claim.place]!]! : null;
  const witnesses = WITNESSES[locale];
  const values: Record<string, string> = {
    when: 'hour' in claim ? atHour(it.from, claim.hour, locale) : '',
    at: place?.at[locale] ?? '',
    who: 'who' in claim ? PEOPLE[it.cast[claim.who]!]!.name : '',
    witness: witnesses[turn % witnesses.length]!,
    trace: place?.trace[locale] ?? '',
  };
  let patterns: readonly string[];
  if (claim.by !== null) patterns = WAYS[locale][claim.kind];
  else if (claim.kind === 'count') {
    patterns = CLUES[locale][claim.count === 0 ? 'none' : 'count'];
    values.count = NUMBERS[locale][claim.count]!;
    values.n = claim.count === 1 ? '' : 'en';
    values.were = claim.count === 1 ? 'was' : 'were';
  } else patterns = CLUES[locale][claim.kind];
  return fill(patterns[Math.floor(turn / 5) % patterns.length]!, values);
}

/** One harmless remark per person: about the job, or about a place they mention. */
export function remarkText(by: number, claims: readonly Claim[], it: Told, locale: Locale): string {
  const turn = Math.floor(it.tone / 11) + by * 5;
  const placed = claims.filter(
    (claim) => claim.by === by && ['at', 'with', 'without', 'alone'].includes(claim.kind),
  );
  const about = placed.at(-1);
  if (turn % 3 === 0 && about && 'place' in about) {
    const { remarks } = PLACES[it.scenes[about.place]!]!;
    return remarks[locale][turn % remarks[locale].length]!;
  }
  const { quips } = PEOPLE[it.cast[by]!]!;
  return quips[locale][turn % quips[locale].length]!;
}

export function crimeText(
  it: Case,
  locale: Locale,
): { title: string; what: string; confession: string } {
  const crime = CRIMES[it.crime]!;
  return {
    title: crime.title[locale],
    what: fill(crime.what[locale].replace('{when}', '{When}'), {
      when: atHour(it.from, it.hour, locale),
      at: PLACES[it.scenes[it.place]!]!.at[locale],
    }),
    confession: crime.confession[locale],
  };
}
