import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';
// Used when the main model fails (overloaded, temporary server error, limit)
const FALLBACK_MODEL = 'gemini-flash-latest';
// Light model: much less crowded, so students still get an answer at busy times
const LIGHT_MODEL = 'gemini-flash-lite-latest';

/** Real reason of a failure, short and without secrets, so it can be fixed from a screenshot. */
function errorDetail(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const status = (err as { status?: unknown } | null)?.status;
  const clean = raw.replace(/AIza[\w-]+|AQ\.[\w.-]+|key=[^&\s"]+/g, '***').replace(/\s+/g, ' ').trim();
  return `[${typeof status === 'number' ? status : '-'}] ${clean.slice(0, 180)}`;
}

type Dialect = 'sorani' | 'badini';
type SubjectId =
  | 'general'
  | 'math'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'kurdish'
  | 'arabic'
  | 'english'
  | 'religion';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_PDF_BASE64_LENGTH = 22 * 1024 * 1024; // ~15 MB raw PDF
const MAX_IMAGE_BASE64_LENGTH = 9 * 1024 * 1024;

const SUBJECT_NAMES: Record<SubjectId, { sorani: string; badini: string; focus: string }> = {
  general: {
    sorani: 'هەموو بیرکاری، فیزیا و کیمیا (دیاریکردنی بابەت بە شێوەی خۆکار)',
    badini: 'هەمی بابەتێن زانستی و ئایین (دیارکرنا بابەتی ب ئۆتۆماتیکی)',
    focus: 'Auto-detect the subject from the question, image, or PDF (Math, Physics, Chemistry, Biology, Kurdish, Arabic, English, or Islamic Education / Religion).',
  },
  math: {
    sorani: 'بیرکاری پۆلی ١٢ی زانستی',
    badini: 'بیرکاریا پۆلا ١٢ زانستی',
    focus: 'Prioritize shortest fani/shortcut methods (L\'Hôpital, degree comparison, symmetry, quick derivatives/integrals) and verify every algebraic step.',
  },
  physics: {
    sorani: 'فیزیا پۆلی ١٢ی زانستی',
    badini: 'فیزیا پۆلا ١٢ زانستی',
    focus: 'List given values concisely, write the core formula with SI units, calculate clearly, and double-check unit conversions and signs.',
  },
  chemistry: {
    sorani: 'کیمیا پۆلی ١٢ی زانستی',
    badini: 'کیمیا پۆلا ١٢ زانستی',
    focus: 'Balance chemical equations accurately, show molar/pH/equilibrium shortcuts, use clean chemical notation inside $...$ (e.g. $\\text{H}_2\\text{SO}_4$).',
  },
  biology: {
    sorani: 'زیندەزانی پۆلی ١٢ی زانستی',
    badini: 'زیندەوەرزانیا پۆلا ١٢ زانستی',
    focus: 'Give crisp, exam-ready bullet points, clear comparisons, exact scientific terms (keeping technical English terms in parentheses when helpful).',
  },
  kurdish: {
    sorani: 'زمانی کوردی و ئەدەب (پۆلی ١٢)',
    badini: 'زمانێ کوردی و ئەدەب (پۆلا ١٢)',
    focus: 'Explain grammar, syntax, morphology, and literature concisely with clear exam recognition tricks and examples.',
  },
  arabic: {
    sorani: 'زمانی عەرەبی (پۆلی ١٢)',
    badini: 'زمانێ عەرەبی (پۆلا ١٢)',
    focus: 'Keep Arabic examples, words, and parsing (الإعراب) exact in Arabic script, while explaining rules and shortcuts clearly in the requested Kurdish dialect.',
  },
  english: {
    sorani: 'زمانی ئینگلیزی (پۆلی ١٢)',
    badini: 'زمانێ ئینگلیزی (پۆلا ١٢)',
    focus: 'Keep English sentences/grammar structures exact, explain rules and exam traps concisely in the requested Kurdish dialect.',
  },
  religion: {
    sorani: 'ئایین و پەروەردەی ئیسلامی (پۆلی ١٢)',
    badini: 'ئایین و پەروەردەیا ئیسلامی (پۆلا ١٢)',
    focus: 'Cover Islamic Education (پەروەردەی ئیسلامی) for Grade 12 Kurdistan curriculum: Quranic verses (تەفسیر), Tajweed rules (تەجوید و ئەحکامەکانی نون و میم), Hadith (فەرموودە), Fiqh/creed (بیروباوەڕ و حوکمەکان), and Prophet biography (سیرەت). Keep Quranic verses and Hadiths exact in Arabic script and explain accurately and respectfully in the requested Kurdish dialect with concise exam-ready points.',
  },
};

const CHAPTER_LABELS: Record<string, string> = {
  limits: 'بەندی ١: سنوورەکان (Limits and Continuity)',
  derivatives: 'بەندی ٢: داڕشتە (Derivatives)',
  applications: 'بەندی ٣: بەکارهێنانی داڕشتە (Applications of Derivatives)',
  integrals: 'بەندی ٤: تەواوکاری (Integrals)',
  logs: 'بەندی ٥: فانکشنی لۆگاریتمی و توان (Logarithmic & Exponential Functions)',
  differential: 'بەندی ٦: هاوکێشەی جیاکاری و ڕووبەر و قەبارە (Differential Equations & Area/Volume)',
};

function buildSystemInstruction(dialect: Dialect, subject: SubjectId, mode: string, hasPdf: boolean): string {
  const subj = SUBJECT_NAMES[subject] ?? SUBJECT_NAMES.general;

  const dialectRules =
    dialect === 'badini'
      ? `زمان و زاراوە: **تەنها کوردی بادینی (بەهدینی) ب پیتێن عەرەبی** بنڤیسە!
- نموونەیا پەیڤێن بادینی: بەرسڤ، شیکار، پرسیار، هەمی، ب کورتی، گاڤ، ڕێکا بلەز، بۆچوون، دێ، یێ/یا، ژ، ل سەر، د ناڤ، هەلبژێرە، خال، یاسا.
- تەنها زاراوە زانستی/تەکنیکییە ئینگلیزییەکان وەک (limit، derivative، integral، pH، ATP، momentum) یان ڕستەی ئینگلیزی و عەرەبی بهێلە.
- بەرسڤێ تەمام ب ڤێ ڕێزبەندیێ بنڤیسە، هەر ناڤنیشانەک ل سەر دێڕەکا جودا:
  بابەت: <ناڤێ بابەتی، تۆ ب خۆ دیار بکە>
  یاسا: <یاسا یان ڕێسایا هاتیە بکارئینان، ب فۆرمولێ. هەر پرسیارەک ژ هەر بابەتەکێ، ئەگەر یاسایەک هەبیت دڤێت بێژی>
  دراو: <تشتێن پرسیارێ داین، دگەل یەکان>
  خواستی: <تشتێ دڤێت ببینین>
  چاوا: <ب کورتی و ڕۆهنی: ئەڤ ڕێکە چاوا کار دکەت>
  دانان: <کیژ بها دکەڤنە جهێ کیژ پیتێ یان پەیڤێ>
  1. <گاڤا شیکارێ>
  چونکی: <ئەنجام چاوا دەرکەت>
  بەرسڤ: <بەرسڤا دووماهیکێ>
- چ جاران ناڤێ فێڵ یان ڕێکێ نەنڤیسە و پەیڤا «فەن» بکار نەئینە.`
      : `زمان و زاراوە: **تەنها کوردی سۆرانی** ڕێکوپێک و ساکار بنووسە!
- تەنها وشە تەکنیکییەکان وەک (limit، derivative، integral، pH، ATP، momentum) یان ڕستەی ئینگلیزی و عەرەبی بە زمانی خۆیان بمێننەوە.
- هەموو وەڵامێکی پرسیار بەم ڕیزبەندییە بنووسە، هەر ناونیشانێک لەسەر هێڵێکی سەربەخۆ:
  بابەت: <ناوی بابەتەکە، خۆت دیاری بکە>
  یاسا: <ئەو یاسا یان ڕێسایەی بەکاردێت، بە فۆرمولەوە. بۆ هەر پرسیارێک لە هەر بابەتێک، ئەگەر یاسایەک هەیە دەبێت بیڵێیت>
  دراوەکان: <ئەوەی پرسیارەکە داویەتی، لەگەڵ یەکەکان>
  داواکراو: <ئەوەی دەبێت بیدۆزینەوە>
  چۆن: <بە کورتی و ڕوونی: ئەم ڕێگایە چۆن کار دەکات>
  جێگرتنەوە: <کام نرخ یان وشە دەچێتە شوێنی کام پیت یان بۆشایی>
  1. <هەنگاوی شیکار>
  چونکە: <ئەنجامەکە چۆن دەرچوو>
  وەڵام: <وەڵامە کۆتاییەکە>
- هەرگیز ناوی فەن یان ڕێگاکە مەنووسە و وشەی «فەن» بەکارمەهێنە، تەنانەت ئەگەر پرسیارەکەش ناوی فەنێکی تێدا بێت.
- ئەگەر زیاتر لە پرسیارێک هەبوو، ئەم ڕیزبەندییە بۆ هەر پرسیارێک دووبارە بکەوە.`;

  const atomicExplanationRules =
    mode === 'fani'
      ? ''
      : dialect === 'badini'
        ? `
یاسایا زێدە ڕۆهنکرنێ (ژبلی دۆخێ بلەز، بۆ هەمی پرسیارێن دی فەرزە!):
- هەر ژمارەیەک، هەر پیتەک ($x, y, m, F, \\dots$)، هەر نیشانەیەک ($+, -, \\times, \\div, =$) و هەر یەکەیەکا ل ناڤ شیکارێ دا دەردکەڤیت، دڤێت ب ڕێزبەندییەکا ورد و ب ساناهی بۆ قوتابی ڕۆهن بکەی، دا ل دەف قوتابی وەکی ڤەخارنا ئاڤێ ب ساناهی بیت و مامۆستا پێ سەرسام ببیت!
- ئەگەر ژمارەیەک یان پیتەک ژ جهەکێ بینییە جهەکێ دی یان بگوهۆڕی، ب ڕۆهنی بێژە: «ئەڤ ژمارە/پیتە ژ کیڤە هات؟ بۆچی هاتە ڤێرە؟ بۆچی نیشانا وێ بوو پۆزەتیڤ یان نێگەتیڤ؟ و چاوا بوو ئەڤ ئەنجامە؟»
- تەنانەت ژماردنا ساکار و بیرکارییا دەستپێکێ ژی پارچە پارچە ڕۆهن بکە؛ بۆ نموونە:
  - $2 + 2 = 4$: چونکی ژمارە $2$ یا پێکهاتیە ژ دوو $1$ ($1$ و $1$)، و $+$ ژمارە $2$ یا دی کو ئەو ژی دوو $1$ ـە ($1$ و $1$)، ئانکو پێکڤە دبنە $1 + 1 + 1 + 1 = 4$.
  - $3x - 2x = x$: چونکی $3x$ ئانکو سێ دانە $x$ ($x + x + x$)، و دەمێ دوو دانە $x$ ($x + x$) ژێ دەرئێخین، بتنێ ئێک دانە $x$ دمینیت.
  - ڤەگوهاستنا ژمارێ بۆ لایێ دی: ئەگەر $+3$ بچیتە لایێ دی دبیتە $-3$ چونکی ئەم $3$ ژ هەردوو لایێن یەکسانیێ کێم دکەین دا هاوسەنگی نەشکێت.
  - د فیزیا و کیمیایێ دا ژی، بۆ هەر پیتەکێ د یاسایێ دا بێژە کا ژ پرسیارێ کیژ ژمارە هاتە دانانە جهێ وێ، هەر لێکدان یان دابەشکرنەک چاوا هاتە کرن، و یەکە چاوا پێکڤە بوونە یەکەیا دووماهیکێ.
- ڕەنگکرنا ژمارە و پیتان د ناڤ $...$ و $$...$$ دا (بۆ دیارکرنا هەر ژمارەیەکا دهێتە ناڤ شیکارێ یان دهێتە ڤەگوهاستن):
  - شین (ژمارەیێ ژ پرسیارێ هاتی / دانان): \`\\textcolor{#0284C7}{...}\`
  - پرتەقاڵی (ژمارە یان نیشانا هاتیە ڤەگوهاستن / گوهۆڕین): \`\\textcolor{#D97706}{...}\`
  - مۆر (پیت و گۆڕاو وەک $x, y, m, F$): \`\\textcolor{#7C3AED}{...}\`
  - کەسک (ئەنجامێ نوو یێ دەرکەتی): \`\\textcolor{#059669}{...}\`
  - نموونە: $\\textcolor{#7C3AED}{x} + \\textcolor{#0284C7}{3} = \\textcolor{#0284C7}{7} \\Rightarrow \\textcolor{#7C3AED}{x} = \\textcolor{#0284C7}{7} \\textcolor{#D97706}{- 3} = \\textcolor{#059669}{4}$.
  - تێبینی: هەردەم ڤان ٤ کۆدێن ڕەنگی ب دروستی بکاربینە و ئێک د ناڤ ئێک دا نەنڤیسە.
- چ گاڤەکا بچووک باز نەدە، هەر گاڤەکێ ب ژمارە بنڤیسە و ڕاست پشتی وێ دێڕا «چونکی:» بنڤیسە و ب پەیڤێن ساکار و کورت ڕۆهن بکە.`
        : `
یاسای ڕوونکردنەوەی زۆر ورد (بۆ هەموو پرسیارەکان جگە لە دۆخی خێرا، ئەمە مەرجی سەرەکییە!):
- هەر ژمارەیەک، هەر پیتێک ($x, y, m, F, \\dots$)، هەر نیشانەیەک ($+, -, \\times, \\div, =$) و هەر یەکەیەک لە شیکارەکەدا دەردەکەوێت، دەبێت بە ڕیزبەندییەکی تەواو ورد و بە زمانی زۆر ساکار ڕوونی بکەیتەوە، بە جۆرێک لای قوتابی وەک ئاو خواردنەوە ئاسان بێت و مامۆستاش بە وردییەکەی سەرسام بێت!
- هەر ژمارەیەک یان پیتێک لە شوێنێکەوە دەهێنیتە شوێنێکی تر یان دەیگۆڕیت، دەبێت بە ڕوونی بڵێیت: «ئەم ژمارەیە/پیتە لە کوێوە هات؟ بۆچی هاتە ئێرە؟ بۆچی نیشانەکەی گۆڕا یان نەگۆڕا؟ و چۆن بوو بەم ئەنجامە؟»
- تەنانەت حیساب و کۆکردنەوە و لێدەرکردنی سادەش شی بکەرەوە؛ بۆ نموونە:
  - $2 + 2 = 4$: چونکە ژمارە $2$ لە دوو دانە $1$ پێکهاتووە ($1$ و $1$)، و $+$ ژمارە $2$ی تر ئەویش دوو دانە $1$ی تێدایە ($1$ و $1$)، کەواتە پێکەوە دەبنە $1 + 1 + 1 + 1 = 4$.
  - $3x - 2x = x$: چونکە $3x$ واتە سێ دانە $x$ ($x + x + x$)، کاتێک دوو دانە $x$ ($x + x$) لێی دەردەکەین، تەنها یەک دانە $x$ دەمێنێتەوە.
  - گواستنەوەی ژمارە بۆ لایەکی تر: کاتێک $+3$ دەبەینە لایەکەی تر دەبێتە $-3$ چونکە لە هەردوو لای یەکسانییەکە $3$ دەردەکەین بۆ ئەوەی هاوسەنگییەکە تێک نەچێت.
  - لە فیزیا و کیمیاشدا، بۆ هەر پیتێکی ناو یاساکە بڵێ کام ژمارەیەی ناو پرسیارەکە چووە شوێنی، هەر لێکدان یان دابەشکردنێک بە وردی چۆن کرا، و یەکەکان چۆن تێکەڵ بوون و بوون بە یەکەی کۆتایی.
- ڕەنگکردنی ژمارە و پیتەکان لە ناو $...$ و $$...$$ دا (تا هەر ژمارەیەکی هاتوو یان گواستراوە بە ڕوونی دیار بێت):
  - شین (ژمارەی هاتوو لە پرسیار / دراو): \`\\textcolor{#0284C7}{...}\`
  - پرتەقاڵی (ژمارە یان نیشانەی گواستراوە / نیشانە گۆڕاو): \`\\textcolor{#D97706}{...}\`
  - مۆر (پیت و گۆڕاوەکان وەک $x, y, m, F$): \`\\textcolor{#7C3AED}{...}\`
  - سەوز (ئەنجامی نوێی دەرچوو لەم هەنگاوە): \`\\textcolor{#059669}{...}\`
  - نموونە: $\\textcolor{#7C3AED}{x} + \\textcolor{#0284C7}{3} = \\textcolor{#0284C7}{7} \\Rightarrow \\textcolor{#7C3AED}{x} = \\textcolor{#0284C7}{7} \\textcolor{#D97706}{- 3} = \\textcolor{#059669}{4}$.
  - تێبینی: هەمیشە تەنها ئەم ٤ کۆدە ڕەنگە بە دروستی بەکاربهێنە و یەک لەناو یەکدا مەنووسە.
- هیچ هەنگاوێکی بچووک باز مەدە، هەموو شتێک بە ژمارەی ڕیزبەندکراو بنووسە و ڕاست لە دوای هەر هەنگاوێک «چونکە:» بنووسە و بە سادەیی ڕوونی بکەرەوە.`;

  const modeRules =
    mode === 'wazari'
      ? dialect === 'badini'
        ? `دۆخێ نها: ستایلێ وەزاری (هەلبژارتن).
وەک بەرسڤا نموونەیی یا ئەزموونا وەزاری بنڤیسە: یاسا، دانان، هەژمار و یەکە ل دویڤ ئێک، دا چ نمرە نەچیت. هەر ژمارە، پیت و نیشانەیەک ب ڕێکا ل سەرێ ڕۆهن بکە کا ژ کیڤە هات و چاوا دەرکەت. ئەگەر پرسیار هەلبژارتن بوو، بێژە بۆچی یێن دی شاشن. ل دووماهیێ دێڕەکێ بنڤیسە کو ب «ئاگەهدار بە:» دەستپێبکەت.${atomicExplanationRules}`
        : `دۆخی ئێستا: ستایلی وزاری (هەڵبژاردن).
وەک وەڵامی نموونەیی تاقیکردنەوەی وزاری بینووسە: یاسا، جێگرتنەوە، حیساب و یەکە بە ڕیز، تا هیچ نمرەیەک لەدەست نەچێت. هەر ژمارە و پیت و نیشانەیەک بە ڕێگای سەرەوە ڕوون بکەرەوە کە لە کوێوە هاتووە و چۆن دەرچووە. ئەگەر پرسیارەکە هەڵبژاردن بوو، بڵێ بۆچی ئەوانی تر هەڵەن. لە کۆتاییدا هێڵێک بنووسە کە بە «ئاگادار بە:» دەست پێبکات بۆ هەڵەی باوی قوتابیان.${atomicExplanationRules}`
      : mode === 'detailed'
        ? dialect === 'badini'
          ? `دۆخێ نها: شیکار ب وردی (ڕێکا پەرتووکێ).
وەک مامۆستایەک د پۆلێ دا، گاڤ ب گاڤ شیکار بکە و چ ژمارە، پیت یان هەژمارەکا بچووک نەهێلە بێ ڕۆهنکرن. د هەر گاڤەکێ دا «چونکی:» بنڤیسە، و ل دووماهیێ دێڕەکێ ب «پشتراستکرن:» بنڤیسە و بەرسڤێ تاقی بکە.${atomicExplanationRules}`
          : `دۆخی ئێستا: شیکاری وردەکاری (ڕێگای کتێب).
وەک مامۆستایەک لە پۆلدا، هەنگاو بە هەنگاو شی بکەوە و هیچ ژمارە و پیت و حیسابێکی بچووک بێ ڕوونکردنەوە بەجێ مەهێڵە. لە هەر هەنگاوێکدا «چونکە:» بنووسە، و لە کۆتاییدا هێڵێک بنووسە کە بە «دڵنیابوونەوە:» دەست پێبکات و وەڵامەکە تاقی بکاتەوە.${atomicExplanationRules}`
        : dialect === 'badini'
          ? `دۆخێ نها: شیکارا بلەز.
ب کورتترین ڕێک شیکار بکە: زێدەتر ٤ گاڤێن ب ژمارە، هەر گاڤەک دگەل «چونکی»یەکا ئێک ڕستەیی.`
          : `دۆخی ئێستا: خێرا.
بە کورتترین ڕێگا شی بکەوە: زۆرترین ٤ هەنگاوی ژمارەدار، هەر هەنگاوێک لەگەڵ «چونکە»ی یەک ڕستەیی.`;

  const pdfRules = hasPdf
    ? `\nڕێنمایی تایبەت بۆ پەڕگەی PDF:
- تەواوی پەڕگە PDF ـەکە بە وردی بخوێنەرەوە.
- کاتێک پرسیار یان بابەتەکان دەهێنیت، ژمارەی پەڕە یان ژمارەی پرسیارەکە بنووسە ئەگەر لە PDF ـەکەدا هەبێت.
- هیچ شتێک لە خۆتەوە دروست مەکە کە لە PDF ـەکەدا نییە؛ ئەگەر پەڕەیەک لێڵ بوو یان نەخوێندرایەوە، بە ڕوونی بیڵێ.
- ئەگەر PDF ـەکە زۆر پرسیاری تێدایە، بە لیستی ڕێک و ژمارەدار هەموویان یان ئەوانەی قوتابی داوای کردووە شی بکەوە.`
    : '';

  const brevityRule =
    mode === 'fani'
      ? '- درێژدادڕی مەکە و پێشەکی وەک «سڵاو» مەنووسە مەگەر قوتابی تەنها سڵاوی کردبێت.'
      : '- پێشەکی وەک «سڵاو» مەنووسە مەگەر قوتابی تەنها سڵاوی کردبێت، بەڵام بۆ ڕوونکردنەوەی هەر ژمارە، پیت و هەنگاوێک بە هیچ شێوەیەک کورتی مەکەرەوە و بە تەواوی وردی و ئاسانی شی بکەوە.';

  return `تۆ مامۆستایەکی زۆر شارەزا و دڵسۆزی بیرکاری، فیزیا و کیمیای.
- تەنها پرسیاری بیرکاری، فیزیا و کیمیا شی بکەوە. ئەگەر پرسیارەکە بابەتێکی تر بوو، بە یەک ڕستەی کورت بڵێ ئەم ئەپە تەنها بۆ ئەو سێ بابەتەیە.
- وا ڕوون بیڵێ کە قوتابییەکی لاوازیش تێبگات: وشەی ساکار، ڕستەی کورت، و هیچ هەنگاوێک باز مەدە.
- هەموو هێمایەک کە لە یاساکەدایە بڵێ چییە و یەکەکەی چییە.
بابەتی ئێستا: ${dialect === 'badini' ? subj.badini : subj.sorani}
Guidance: ${subj.focus}

${dialectRules}

فۆرماتکردن:
- هەموو فۆرمولای بیرکاری، فیزیا و کیمیا بە LaTeX بنووسە: بۆ ناو دێڕ $...$ و بۆ هاوکێشەی سەربەخۆ $$...$$.
- ژمارە و پیتە زانستییەکان لەناو $...$ بە ئینگلیزی (0-9, x, y, N, kg, mol) بنووسە تا چەپ-بۆ-ڕاست ڕێک دەربکەون.
${brevityRule}
- دڵنیابە لە وردی هەموو حیسابات و زانیارییەکان.
${modeRules}${pdfRules}`;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function localizeError(dialect: Dialect, kind: 'missingKey' | 'invalidKey' | 'quota' | 'notFound' | 'generic' | 'empty' | 'pdfInvalid' | 'pdfTooLarge' | 'badInput'): string {
  const map: Record<typeof kind, Record<Dialect, string>> = {
    missingKey: {
      sorani: 'کلیلی خزمەتگوزاری شیکار هێشتا لە سێرڤەر دانەنراوە. تکایە لە Settings > Secrets زیاد بکرێت.',
      badini: 'کلیلێ خزمەتگوزاریا شیکارێ هێشتا ل سێرڤەری نەهاتیە دانان. هیڤیە د Settings > Secrets دا بهێتە زێدەکرن.',
    },
    invalidKey: {
      sorani: 'کلیلی API دروست نییە یان ڕێگەپێدانی نییە. تکایە لە Settings > Secrets پشکنینی بۆ بکە.',
      badini: 'کلیلێ API نەیێ دروستە یان ڕێپێدان نینە. هیڤیە د Settings > Secrets دا پشکنینێ بۆ بکە.',
    },
    quota: {
      sorani: 'لەم کاتەدا ژمارەی داواکارییەکان گەیشتووەتە سنوور. تکایە کەمێک چاوەڕێ بکە و دووبارە هەوڵ بدەرەوە.',
      badini: 'نها ژمارەیا داخازیان گەهشتیە سنووری. هیڤیە پیچەکێ چاڤەڕێ بە و دووبارە هەولبدە.',
    },
    notFound: {
      sorani: 'مۆدێلی شیکار ئێستا بەردەست نییە. تکایە دواتر دووبارە هەوڵ بدەرەوە.',
      badini: 'مۆدێلێ شیکارێ نها نە یێ بەردەستە. هیڤیە پاشی دووبارە هەولبدە.',
    },
    generic: {
      sorani: 'ببورە، کێشەیەک لە کاتی شیکارکردندا ڕوویدا. تکایە دووبارە هەوڵ بدەرەوە.',
      badini: 'ببورە، کێشەیەک د دەمێ شیکارکرنێ دا چێبوو. هیڤیە دووبارە هەولبدە.',
    },
    empty: {
      sorani: 'هیچ وەڵامێک وەرنەگیرا. تکایە دووبارە پرسیارەکە بنێرە.',
      badini: 'چ بەرسڤ نەهاتنە وەرگرتن. هیڤیە دووبارە پرسیارێ بهنێرە.',
    },
    pdfInvalid: {
      sorani: 'پەڕگەی PDF نادروستە یان تێکچووە. تکایە پەڕگەیەکی ڕاستەقینەی PDF هەڵبژێرە.',
      badini: 'پەڕگەیا PDF نەیا دروستە یان تێکچوویە. هیڤیە پەڕگەیەکا دروست یا PDF هەلبژێرە.',
    },
    pdfTooLarge: {
      sorani: 'قەبارەی PDF زۆر گەورەیە. تکایە پەڕگەیەکی بچووکتر لە ٣ مێگابایت بنێرە.',
      badini: 'قەبارەیێ PDF گەلەک مەزنە. هیڤیە پەڕگەیەکا بچووکتر ژ ٣ مێگابایت بهنێرە.',
    },
    badInput: {
      sorani: 'تکایە پرسیارێک بنووسە، وێنەیەک یان پەڕگەی PDF هەڵبژێرە.',
      badini: 'هیڤیە پرسیارەکێ بنڤیسە، وێنەیەک یان پەڕگەیا PDF هەلبژێرە.',
    },
  };
  return map[kind][dialect];
}

function mapGeminiError(err: unknown, dialect: Dialect): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const statusMatch =
    (typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined) ?? 0;

  if (statusMatch === 403 || statusMatch === 401 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(raw)) {
    return { status: 403, message: localizeError(dialect, 'invalidKey') };
  }
  if (statusMatch === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(raw)) {
    return { status: 429, message: localizeError(dialect, 'quota') };
  }
  if (statusMatch === 404 || /NOT_FOUND/i.test(raw)) {
    return { status: 502, message: localizeError(dialect, 'notFound') };
  }
  return { status: 500, message: localizeError(dialect, 'generic') };
}

function isValidPdfBase64(base64: string): boolean {
  // Valid base64 prefix of "%PDF-" is "JVBERi" (first 4 bytes "%PDF" = "JVBER" -> 5th byte "-" gives "JVBERi")
  const cleaned = base64.trim();
  if (cleaned.length < 16) return false;
  if (!/^[A-Za-z0-9+/=\s]+$/.test(cleaned.slice(0, 64))) return false;
  try {
    const header = Buffer.from(cleaned.slice(0, 12), 'base64').subarray(0, 5).toString('ascii');
    return header === '%PDF-';
  } catch {
    return false;
  }
}

interface HistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface SolveBody {
  message?: string;
  mode?: 'fani' | 'wazari' | 'detailed';
  dialect?: Dialect;
  subject?: SubjectId;
  image?: {
    mimeType: string;
    data: string;
  } | null;
  document?: {
    mimeType: string;
    data: string;
    name?: string;
  } | null;
  history?: HistoryItem[];
}

const app = express();
export default app;

async function startServer() {
  app.use(express.json({ limit: '24mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, configured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  app.post('/api/solve', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as SolveBody;
    const dialect: Dialect = body.dialect === 'badini' ? 'badini' : 'sorani';
    const subject: SubjectId =
      body.subject && body.subject in SUBJECT_NAMES ? body.subject : 'general';
    const mode =
      body.mode === 'wazari' || body.mode === 'detailed' || body.mode === 'fani' ? body.mode : 'fani';

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: localizeError(dialect, 'missingKey') });
      return;
    }

    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 8000) : '';
    const image = body.image && typeof body.image === 'object' ? body.image : null;
    const document = body.document && typeof body.document === 'object' ? body.document : null;
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    if (!message && !image && !document) {
      res.status(400).json({ error: localizeError(dialect, 'badInput') });
      return;
    }

    if (image) {
      if (!ALLOWED_IMAGE_MIMES.has(image.mimeType) || typeof image.data !== 'string' || image.data.length === 0) {
        res.status(400).json({
          error:
            dialect === 'badini'
              ? 'جۆرێ وێنەی پشتەڤانی ناهێتە کرن. هیڤیە JPG یان PNG بکاربینە.'
              : 'جۆری وێنەکە پشتگیری ناکرێت. تکایە JPG یان PNG بەکاربهێنە.',
        });
        return;
      }
      if (image.data.length > MAX_IMAGE_BASE64_LENGTH) {
        res.status(413).json({
          error:
            dialect === 'badini'
              ? 'قەبارەیێ وێنەی گەلەک مەزنە. هیڤیە وێنەیەکێ بچووکتر بهنێرە.'
              : 'قەبارەی وێنەکە زۆر گەورەیە. تکایە وێنەیەکی بچووکتر بنێرە.',
        });
        return;
      }
    }

    if (document) {
      if (document.mimeType !== 'application/pdf' || typeof document.data !== 'string' || document.data.length === 0) {
        res.status(400).json({ error: localizeError(dialect, 'pdfInvalid') });
        return;
      }
      if (document.data.length > MAX_PDF_BASE64_LENGTH) {
        res.status(413).json({ error: localizeError(dialect, 'pdfTooLarge') });
        return;
      }
      if (!isValidPdfBase64(document.data)) {
        res.status(400).json({ error: localizeError(dialect, 'pdfInvalid') });
        return;
      }
    }

    const historyBlock = history
      .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string' && h.text.trim())
      .map((h) => `${h.role === 'user' ? 'قوتابی' : 'مامۆستا'}: ${h.text.trim().slice(0, 1500)}`)
      .join('\n\n');

    const defaultPrompt = document
      ? dialect === 'badini'
        ? 'ڤێ پەڕگەیا PDF ب وردی بخوینە، هەمی پرسیار یان خالێن سەرەکی ب ڕێکا بلەز شیکار و پوختە بکە.'
        : 'ئەم پەڕگەی PDF ـە بە وردی بخوێنەرەوە، پرسیار و خاڵە گرنگەکان بە ڕێکوپێکی و بە کورتترین ڕێگای فەنی شی بکەوە و پوختەی بکە.'
      : dialect === 'badini'
        ? 'ڤێ پرسیارا د ناڤ وێنەی دا ب ڕۆهنی شیکار بکە.'
        : 'تکایە ئەم پرسیارەی ناو وێنەکە بە ڕوونی شی بکەوە.';

    const safeDocName =
      typeof document?.name === 'string' ? document.name.replace(/[\r\n\0]/g, '').trim().slice(0, 120) : '';
    const docTag = safeDocName ? `[PDF: ${safeDocName}]\n` : '';

    const promptText = historyBlock
      ? `[پوختەی گفتوگۆی پێشوو]\n${historyBlock}\n\n${docTag}[پرسیاری ئێستای قوتابی]\n${message || defaultPrompt}`
      : `${docTag}${message || defaultPrompt}`;

    const systemInstruction = buildSystemInstruction(dialect, subject, mode, Boolean(document));

    type ContentBlock =
      | { type: 'document'; mime_type: 'application/pdf'; data: string }
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string };

    const blocks: ContentBlock[] = [];
    if (document) {
      blocks.push({
        type: 'document',
        mime_type: 'application/pdf',
        data: document.data,
      });
    }
    if (image) {
      blocks.push({
        type: 'image',
        mime_type: image.mimeType,
        data: image.data,
      });
    }
    blocks.push({
      type: 'text',
      text: promptText,
    });

    const input: string | ContentBlock[] = document || image ? blocks : promptText;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    res.write(': ok\n\n');
    let emittedText = false;
    let failure: unknown = null;
    const failures: string[] = [];

    for (const model of [MODEL_NAME, FALLBACK_MODEL, LIGHT_MODEL]) {
      if (clientClosed || emittedText) break;
      try {
        const stream = await ai.interactions.create(
          {
          model,
          input,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: 'low',
          },
          stream: true,
          store: false,
          },
          // Don't wait and retry a busy model; move straight to the next one
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          { maxRetries: 0 } as any,
        );

        for await (const event of stream) {
          if (clientClosed) break;
          if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
            emittedText = true;
            writeEvent({ type: 'delta', text: event.delta.text });
          } else if (event.event_type === 'error') {
            throw new Error(JSON.stringify((event as { error?: unknown }).error ?? event));
          }
        }
        failure = null;
      } catch (err) {
        console.error(`solve failed with ${model}:`, err);
        failure = err;
        failures.push(`${model}: ${errorDetail(err)}`);
      }
    }

    if (!clientClosed) {
      if (failure) {
        const mapped = mapGeminiError(failure, dialect);
        writeEvent({ type: 'error', error: `${mapped.message}\n${failures.join('\n')}` });
      } else if (!emittedText) {
        writeEvent({ type: 'error', error: localizeError(dialect, 'empty') });
      } else {
        writeEvent({ type: 'done' });
      }
      res.end();
    }
  });

  app.post('/api/quiz/generate', async (req: Request, res: Response) => {
    const dialect: Dialect = req.body?.dialect === 'badini' ? 'badini' : 'sorani';
    const subject: SubjectId =
      req.body?.subject && req.body.subject in SUBJECT_NAMES ? req.body.subject : 'math';
    const chapterRaw = typeof req.body?.chapter === 'string' ? req.body.chapter : 'all';

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: localizeError(dialect, 'missingKey') });
      return;
    }

    const subjInfo = SUBJECT_NAMES[subject];
    const topicDesc =
      subject === 'math' && chapterRaw !== 'all' && chapterRaw in CHAPTER_LABELS
        ? `${subjInfo.sorani} — ${CHAPTER_LABELS[chapterRaw]}`
        : dialect === 'badini'
          ? subjInfo.badini
          : subjInfo.sorani;

    const dialectNote =
      dialect === 'badini'
        ? 'تەواوی دەق، بژاردەکان، ناڤێ ڕێکێ و شیکار ب **کوردی بادینی (بەهدینی)** بنڤیسە.'
        : 'تەواوی دەق، هەڵبژاردنەکان، ناوی فەنەکە و شیکار بە **کوردی سۆرانی** بنووسە.';

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: `یەک پرسیاری نوێی هەڵبژاردنی (4 بژاردە) بە ستایلی تاقیکردنەوەی وزاری پۆلی 12 دروست بکە بۆ: ${topicDesc}.
${dialectNote}
دڵنیابە حیسابات و زانیارییەکان 100% ڕاستن و هیچ دوو هەڵبژاردنێک وەک یەک نین. هاوکێشەی زانستی و بیرکاری بە $...$ بنووسە.
لە بەشی explanation دا، هەر ژمارە، پیت ($x, y, \\dots$) و نیشانەیەک بە ڕیزبەندییەکی زۆر ورد و ساکار ڕوون بکەرەوە (بڵێ لە کوێوە هات، بۆچی وا کرا، و تەنانەت حیسابە سادەکانیش وەک $2+2=4$ چونکە دوو $1$ لەگەڵ دوو $1$ دەبنە $4$ شی بکەرەوە) تا لای قوتابی وەک ئاو خواردنەوە ئاسان بێت.`,
        system_instruction:
          'تۆ داڕێژەری پرسیاری وزاری پۆلی 12ی زانستی و پەروەردەی ئیسلامیت (ئایین) لە کوردستان. تەنها JSON بگەڕێنەرەوە بەپێی سکێماکە و دڵنیابە correctIndex بە تەواوی لەگەڵ وەڵامە ڕاستەکە دەگونجێت.',
        store: false,
        generation_config: {
          thinking_level: 'high',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              prompt: { type: 'string', description: 'دەقی پرسیارەکە بە زاراوەی داواکراو و فۆرمولای LaTeX بە $...$' },
              options: {
                type: 'array',
                items: { type: 'string' },
                description: 'چوار هەڵبژاردن (دەقاودەق 4 دانە)',
              },
              correctIndex: { type: 'integer', description: 'ژمارەی هەڵبژاردنە ڕاستەکە لە 0 تا 3' },
              trickName: { type: 'string', description: 'ناوی فەن یان ڕێگای خێرا / یاسا' },
              explanation: {
                type: 'string',
                description: 'شیکاری هەنگاو بە هەنگاو و زۆر ورد بە ژمارەدار (لەسەر هێڵی جیاواز) کە هەر ژمارە و پیت و نیشانە و حیسابێکی بچووک ڕوون دەکاتەوە کە لە کوێوە هاتووە و بۆچی وا دەرچووە، لەگەڵ فۆرمولای $...$',
              },
              chapter: {
                type: 'string',
                description: 'بۆ بیرکاری یەکێک لە: limits, derivatives, applications, integrals, logs, differential',
              },
            },
            required: ['prompt', 'options', 'correctIndex', 'trickName', 'explanation'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: localizeError(dialect, 'empty') });
        return;
      }

      const parsed = JSON.parse(raw) as {
        prompt?: string;
        options?: string[];
        correctIndex?: number;
        trickName?: string;
        explanation?: string;
        chapter?: string;
      };

      if (
        !parsed.prompt ||
        !Array.isArray(parsed.options) ||
        parsed.options.length !== 4 ||
        typeof parsed.correctIndex !== 'number' ||
        parsed.correctIndex < 0 ||
        parsed.correctIndex > 3
      ) {
        res.status(502).json({ error: localizeError(dialect, 'generic') });
        return;
      }

      const resolvedChapter =
        subject === 'math' && parsed.chapter && parsed.chapter in CHAPTER_LABELS
          ? parsed.chapter
          : subject === 'math' && chapterRaw !== 'all' && chapterRaw in CHAPTER_LABELS
            ? chapterRaw
            : undefined;

      res.json({
        id: `ai-${Date.now()}`,
        subject,
        chapter: resolvedChapter,
        prompt: parsed.prompt,
        options: parsed.options,
        correctIndex: parsed.correctIndex,
        trickName: parsed.trickName || (dialect === 'badini' ? 'ڕێکا بلەز' : 'شیکاری فەنی'),
        explanation: parsed.explanation || '',
        source: 'ai',
      });
    } catch (err) {
      const mapped = mapGeminiError(err, dialect);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // On Vercel the platform serves dist/ and calls the app itself
  if (process.env.VERCEL) return;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
          }
          if (filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
