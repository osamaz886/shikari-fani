import { Atom, BookA, Calculator, Dna, FlaskConical, Languages, PenTool } from 'lucide-react';
import type { Dialect } from '../types';

type Both = Record<Dialect, string>;

export type GuideSubject = 'math' | 'physics' | 'chemistry' | 'biology' | 'english' | 'arabic' | 'kurdish';

/** Only subjects that need solving or practice, not memorisation. */
export const GUIDE_SUBJECTS: Array<{ id: GuideSubject; label: Both; Icon: typeof Atom; tone: string }> = [
  { id: 'math', label: { sorani: 'بیرکاری', badini: 'بیرکاری' }, Icon: Calculator, tone: 'bg-[#4F46E5]' },
  { id: 'physics', label: { sorani: 'فیزیا', badini: 'فیزیا' }, Icon: Atom, tone: 'bg-[#0369A1]' },
  { id: 'chemistry', label: { sorani: 'کیمیا', badini: 'کیمیا' }, Icon: FlaskConical, tone: 'bg-[#D97706]' },
  { id: 'biology', label: { sorani: 'بۆماوەزانی', badini: 'بۆماوەزانی' }, Icon: Dna, tone: 'bg-[#0B8A64]' },
  { id: 'english', label: { sorani: 'ئینگلیزی', badini: 'ئینگلیزی' }, Icon: Languages, tone: 'bg-[#DB2777]' },
  { id: 'arabic', label: { sorani: 'عەرەبی', badini: 'عەرەبی' }, Icon: BookA, tone: 'bg-[#7C3AED]' },
  { id: 'kurdish', label: { sorani: 'کوردی', badini: 'کوردی' }, Icon: PenTool, tone: 'bg-[#B91C1C]' },
];

export interface GuideRule {
  subject: GuideSubject;
  title: Both;
  rule: string;
  how: Both;
  example: string;
  steps: Both[];
}

const b = (sorani: string, badini: string): Both => ({ sorani, badini });

export const GUIDE_RULES: GuideRule[] = [
  {
    subject: 'physics',
    title: b('یاسای دووەمی نیوتن', 'یاسایا دووێ یا نیوتنی'),
    rule: '$$F = ma$$',
    how: b('هێزە کۆکراوەکە بدۆزەوە، پاشان بارستە و تاودان دابنێ.', 'هێزا کۆم ببینە، پاشی بارستە و لەزدان دانە.'),
    example: '$m = 4\\,kg,\\; a = 3\\,m/s^2,\\; F = ?$',
    steps: [b('جێگرتنەوە: $F = 4 \\times 3$', 'دانان: $F = 4 \\times 3$'), b('ئەنجام: $F = 12\\,N$', 'ئەنجام: $F = 12\\,N$')],
  },
  {
    subject: 'physics',
    title: b('یاسای ئۆم', 'یاسایا ئۆمی'),
    rule: '$$V = IR$$',
    how: b('دوو بڕ دیارن، سێیەمیان بە دابەشکردن یان لێکدان دەردەچێت.', 'دوو بڕ دیارن، یێ سێیێ ب دابەشکرن یان لێکدانێ دەردکەڤیت.'),
    example: '$V = 12\\,V,\\; R = 4\\,\\Omega,\\; I = ?$',
    steps: [b('جێگرتنەوە: $I = \\frac{V}{R} = \\frac{12}{4}$', 'دانان: $I = \\frac{V}{R} = \\frac{12}{4}$'), b('ئەنجام: $I = 3\\,A$', 'ئەنجام: $I = 3\\,A$')],
  },
  {
    subject: 'chemistry',
    title: b('ژمارەی مۆل', 'ژمارا مۆلان'),
    rule: '$$n = \\frac{m}{M}$$',
    how: b('بارستە دابەشی بارستەی مۆلی بکە.', 'بارستەیێ لسەر بارستەیا مۆلی دابەش بکە.'),
    example: '$m = 36\\,g,\\; M(\\text{H}_2\\text{O}) = 18\\,g/mol$',
    steps: [b('جێگرتنەوە: $n = \\frac{36}{18}$', 'دانان: $n = \\frac{36}{18}$'), b('ئەنجام: $n = 2\\,mol$', 'ئەنجام: $n = 2\\,mol$')],
  },
  {
    subject: 'chemistry',
    title: b('pH ی ترشی بەهێز', 'pH یا ترشێ بهێز'),
    rule: '$$pH = -\\log[H^+]$$',
    how: b('ئەگەر $[H^+] = 10^{-n}$ بوو، ئەوا $pH = n$.', 'ئەگەر $[H^+] = 10^{-n}$ بوو، $pH = n$.'),
    example: '$[H^+] = 10^{-3}\\,M$',
    steps: [b('جێگرتنەوە: $pH = -\\log 10^{-3}$', 'دانان: $pH = -\\log 10^{-3}$'), b('ئەنجام: $pH = 3$', 'ئەنجام: $pH = 3$')],
  },
  {
    subject: 'biology',
    title: b('تێکەڵکردنی تاک سیفەت', 'تێکەلکرنا ئێک سیفەت'),
    rule: '$$Aa \\times Aa \\rightarrow 1AA : 2Aa : 1aa$$',
    how: b('هەر دایک و باوکێک یەک ئەلیل دەدات؛ خشتەی پانێت دروست بکە.', 'هەر دایک و بابەک ئێک ئەلیل ددەت؛ خشتەیا پانێت چێکە.'),
    example: '$Aa \\times Aa,\\; P(aa) = ?$',
    steps: [b('چوار ئەگەر: $AA, Aa, Aa, aa$', 'چار ئەگەر: $AA, Aa, Aa, aa$'), b('ئەنجام: $\\frac{1}{4} = 25\\%$', 'ئەنجام: $\\frac{1}{4} = 25\\%$')],
  },
  {
    subject: 'english',
    title: b('ڕستەی مەرجی جۆری دووەم', 'ڕستەیا مەرجی جۆرێ دووێ'),
    rule: '**If + past simple, would + verb**',
    how: b('بۆ بارودۆخی خەیاڵی لە ئێستادا.', 'بۆ حالەتێ خەیالی د دەمێ نها دا.'),
    example: 'If I ___ (have) money, I would buy a car.',
    steps: [b('لای if دەبێت past simple بێت.', 'لایێ if دڤێت past simple بیت.'), b('وەڵام: had', 'بەرسڤ: had')],
  },
  {
    subject: 'english',
    title: b('گۆڕین بۆ Passive', 'گوهۆڕین بۆ Passive'),
    rule: '**object + be + past participle**',
    how: b('بەرکار دەبێتە سەرەتای ڕستە و be بەپێی کاتەکە دەگۆڕێت.', 'بەرکار دبیتە دەستپێکا ڕستەیێ و be ل دویڤ دەمی دهێتە گوهۆڕین.'),
    example: 'They built the school.',
    steps: [b('بەرکار: the school، کاتەکە ڕابردووە: was', 'بەرکار: the school، دەم بۆریە: was'), b('وەڵام: The school was built.', 'بەرسڤ: The school was built.')],
  },
  {
    subject: 'arabic',
    title: b('کان و خوشکەکانی', 'کان و خویشکێن وێ'),
    rule: '**كانَ: ترفعُ الاسمَ وتنصبُ الخبرَ**',
    how: b('ناوی کان مەرفووعە و خەبەرەکەی مەنسووبە.', 'ناڤێ کان مەرفووعە و خەبەرێ وێ مەنسووبە.'),
    example: 'كانَ الجوُّ (جميل)',
    steps: [b('الجوُّ: اسم کان، مەرفووع.', 'الجوُّ: اسم کان، مەرفووع.'), b('وەڵام: جميلاً', 'بەرسڤ: جميلاً')],
  },
  {
    subject: 'kurdish',
    title: b('دۆزینەوەی بکەر', 'دیتنا بکەری'),
    rule: '**کێ؟ / چی؟ + کردار**',
    how: b('لە کردارەکە بپرسە «کێ کردی؟»، وەڵامەکە بکەرە.', 'ژ کاری بپرسە «کێ کر؟»، بەرسڤ بکەرە.'),
    example: 'ئازاد نامەکەی نووسی.',
    steps: [b('کێ نووسی؟ ئازاد.', 'کێ نڤیسی؟ ئازاد.'), b('وەڵام: بکەر = ئازاد', 'بەرسڤ: بکەر = ئازاد')],
  },
];

/** Badini titles and "when to use" text for the math rules in curriculum.ts */
export const MATH_BADINI: Record<string, [string, string]> = {
  'lim-lhopital': ['لۆپیتال بۆ شێوازێ نەدیار', 'دەمێ دانانا ڕاستەوخۆ $\\frac{0}{0}$ یان $\\frac{\\infty}{\\infty}$ بدەت.'],
  'lim-infinity-degree': ['بەراوردکرنا مەزنترین توان ل بێدوماهیێ', 'دەمێ $x \\to \\pm\\infty$ بیت، تنێ بەرێ خۆ بدە مەزنترین توانی.'],
  'lim-trig-ratio': ['ڕێژەیا هاوکۆلکێن سێگۆشەیی', 'ل نێزیک $x=0$ تنێ هاوکۆلکێن $\\sin$ و $\\tan$ وەربگرە.'],
  'lim-euler': ['سنوورێ ژمارا ئۆیلەری $e$', 'دەمێ شێواز $1^\\infty$ بیت.'],
  'der-sqrt': ['داتاشینا ڕەگێ دووجای', 'دەمێ فەنکشن ل ناڤ ڕەگی بیت.'],
  'der-implicit': ['داتاشینا فەنکشنێ ڤەشارتی', 'دەمێ $y$ ب تنێ نەهاتبیتە نڤیسین.'],
  'der-inverse-x': ['داتاشینا کەرتا هێلی', 'دەمێ سەر و بن هەردوو ژ پلا ئێک بن.'],
  'app-inflection-cubic': ['خالا وەرچەرخانا فەنکشنا پلا سێ', 'بۆ دیتنا خالا وەرچەرخانێ.'],
  'app-normal-slope': ['لێژاهیا لێکەفت و ستوونی', 'دەمێ هاوکێشا لێکەفتی یان ستوونی دڤێت.'],
  'app-parabola-vertex': ['سەرێ قەوسێ', 'بۆ دیتنا مەزنترین یان بچووکترین بها.'],
  'int-symmetry': ['هاوڕێکی د تەواوکاریێ دا', 'دەمێ سنوور ژ $-a$ هەتا $a$ بن.'],
  'int-uprime-u': ['داتاشی ل سەر فەنکشنێ', 'دەمێ سەر داتاشیا بنی بیت.'],
  'int-linear-sub': ['تەواوکاریا ناڤەرۆکا هێلی', 'دەمێ ناڤ کەڤانێ $ax+b$ بیت.'],
  'log-der': ['داتاشینا لۆگاریتمێ', 'دەمێ $\\ln$ ێ فەنکشنەکێ هەبیت.'],
  'exp-der-int': ['داتاشین و تەواوکاریا $e^{ax}$', 'دەمێ توان هێلی بیت.'],
  'diff-growth': ['گەشە و کێمبوونا تواندار', 'دەمێ $\\frac{dy}{dt}=ky$ بیت.'],
  'vol-disk': ['قەبارا زڤڕاندنێ', 'دەمێ ڕووبەرەک ل دۆر تەوەرێ $x$ بزڤڕیت.'],
  'area-between': ['ڕووبەرێ ناڤبەرا دوو کەڤانان', 'دەمێ دوو فەنکشن ڕووبەرەکێ دگرن.'],
};
