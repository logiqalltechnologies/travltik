const PRESERVE_ACRONYMS = new Set([
  'INR', 'USD', 'EUR', 'AED', 'GBP', 'CAD', 'AUD', 'NZD', 'SGD',
  'T20', 'ICC', 'BCCI', 'UK', 'USA', 'UAE', 'PR', 'VFS', 'IELTS',
  'SOP', 'LOR', 'PTE', 'TOEFL', 'GRE', 'GMAT', 'SAT', 'STEM',
  'RCIC', 'MARA', 'OISC', 'AAT', 'B2B', 'B2C', 'PDF', 'OTP', 'VIP',
  'AC', 'TV', 'ID', 'CV', 'HR', 'IT', 'EU', 'EU/EEA', 'NEET', 'JEE'
]);

const LOWER_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'into',
  'of', 'on', 'or', 'the', 'to', 'via', 'with', 'only'
]);

export function smartFormatSentence(raw: string): string {
  const text = (raw || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';

  const letters = text.replace(/[^a-zA-Z]/g, '');
  const upperLetters = text.replace(/[^A-Z]/g, '');
  const isShoutingCaps =
    letters.length >= 6 && upperLetters.length / letters.length >= 0.65;

  if (!isShoutingCaps) return text;

  const words = text.split(' ');
  return words
    .map((word, idx) => {
      const bare = word.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '');
      const upperBare = bare.toUpperCase();

      // Keep URLs / domains lowercase
      if (/\.(com|org|net|in|co|io|uk|au|ca|de|eu)\b/i.test(word)) {
        return word.toLowerCase();
      }
      // Preserve known acronyms & numeric codes like "9800/-"
      if (PRESERVE_ACRONYMS.has(upperBare) || /\d/.test(word)) {
        return /\d/.test(word) && !PRESERVE_ACRONYMS.has(upperBare)
          ? word.toLowerCase().replace(/^[a-z]/, c => c.toUpperCase())
          : word.toUpperCase();
      }

      const lower = word.toLowerCase();
      if (idx > 0 && LOWER_WORDS.has(lower)) {
        return lower;
      }
      return lower.replace(/[a-z]/, c => c.toUpperCase());
    })
    .join(' ');
}

export interface FormattedClassifiedContent {
  formattedTitle: string;
  lead: string;
  details: Array<{ label: string; value: string }>;
  highlightsHeading: string;
  highlights: string[];
  paragraphs: string[];
}

export function formatClassifiedContent(
  rawDesc: string,
  rawTitle = ''
): FormattedClassifiedContent {
  const formattedTitle = smartFormatSentence(rawTitle || '');
  const normalized = (rawDesc || '')
    .replace(/\r\n/g, '\n')
    .replace(/\s+(DATES\s*:|REGISTRATION FEE\s*:|LOW REGISTRATION FEE\s*:|FEES?\s*:|HIGHLIGHTS\s*:|INCLUDES\s*:|PACKAGE INCLUDES\s*:|ELIGIBILITY\s*:|SALARY\s*:|LOCATION\s*:)/gi, '\n$1')
    .trim();

  const rawLines = normalized
    .split('\n')
    .map(l => l.replace(/^[\s•*\-–—]+/, '').trim())
    .filter(Boolean);

  let lead = '';
  const details: Array<{ label: string; value: string }> = [];
  let highlightsHeading = 'Key Highlights & Inclusions';
  const highlights: string[] = [];
  const paragraphs: string[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];

    // Check explicit "HIGHLIGHTS : item..." line
    const highlightsMatch = line.match(/^(highlights|inclusions|package includes|key benefits|features)\s*:\s*(.*)$/i);
    if (highlightsMatch) {
      highlightsHeading = smartFormatSentence(highlightsMatch[1]);
      if (highlightsMatch[2]?.trim()) {
        highlights.push(smartFormatSentence(highlightsMatch[2]));
      }
      continue;
    }

    // Check Key: Value metadata pairs (short clean keys)
    const kvMatch = line.match(/^([a-zA-Z0-9\s/&-]{2,30}?)\s*:\s*(.+)$/);
    if (kvMatch) {
      const key = kvMatch[1].trim();
      const val = kvMatch[2].trim();
      if (/^(welcoming|welcome|about|overview|note|intro)/i.test(key) || (i === 0 && key.split(/\s+/).length > 3)) {
        lead = lead ? `${lead} ${smartFormatSentence(val)}` : smartFormatSentence(`${key}: ${val}`);
      } else if (
        /date|fee|price|cost|duration|country|location|salary|eligibility|timing|visa|contact|seats|schedule/i.test(key) ||
        key.split(/\s+/).length <= 3
      ) {
        details.push({
          label: smartFormatSentence(key),
          value: smartFormatSentence(val)
        });
      } else {
        highlights.push(smartFormatSentence(line));
      }
      continue;
    }

    // First plain narrative sentence becomes lead if none yet and multiple lines exist
    if (i === 0 && !lead && rawLines.length > 1) {
      lead = smartFormatSentence(line);
      continue;
    }

    // Short bullet-like lines (< 115 chars) when multi-line -> highlights list
    if (rawLines.length > 1 && line.length <= 120) {
      highlights.push(smartFormatSentence(line));
    } else {
      paragraphs.push(smartFormatSentence(line));
    }
  }

  return {
    formattedTitle,
    lead,
    details,
    highlightsHeading,
    highlights,
    paragraphs
  };
}
