type NamedVoice = { name: string; lang: string };

const femaleNames = /\b(?:layla|leila|laila|salma|mariam|maryam|amira|hoda|farah|rana|noura|nora|fatima|sara|zariyah|female)\b/i;
const maleNames = /\b(?:hassan|hamdan|maged|omar|male)\b/i;

export function preferredLebaneseVoice<T extends NamedVoice>(voices: T[]): T | null {
  const arabicVoices = voices.filter((voice) => /^ar(?:-|$)/i.test(voice.lang));
  if (!arabicVoices.length) return null;
  return [...arabicVoices].sort((a, b) => score(b) - score(a))[0];
}

function score(voice: NamedVoice): number {
  const name = voice.name.replace(/([a-z])([A-Z])/g, "$1 $2");
  return (femaleNames.test(name) ? 100 : 0)
    + (/^ar-LB$/i.test(voice.lang) ? 40 : 0)
    + (/layla|leila|laila/i.test(name) ? 20 : 0)
    - (maleNames.test(name) ? 100 : 0);
}
