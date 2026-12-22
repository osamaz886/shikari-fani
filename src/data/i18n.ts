import type { Dialect, SolveMode, SubjectId, TabId } from '../types';

export interface SubjectInfo {
  id: SubjectId;
  label: Record<Dialect, string>;
  english: string;
}

export const SUBJECTS: SubjectInfo[] = [
  {
    id: 'general',
    label: { sorani: 'هەموو بابەتەکان', badini: 'هەمی بابەت' },
    english: 'All Subjects',
  },
  {
    id: 'math',
    label: { sorani: 'بیرکاری', badini: 'بیرکاری' },
    english: 'Math',
  },
  {
    id: 'physics',
    label: { sorani: 'فیزیا', badini: 'فیزیا' },
    english: 'Physics',
  },
  {
    id: 'chemistry',
    label: { sorani: 'کیمیا', badini: 'کیمیا' },
    english: 'Chemistry',
  },
];

export const SUBJECT_MAP: Record<SubjectId, SubjectInfo> = Object.fromEntries(
  SUBJECTS.map((s) => [s.id, s]),
) as Record<SubjectId, SubjectInfo>;

export interface UICopy {
  brand: string;
  nav: Record<TabId, string>;
  mobileTitle: Record<TabId, string>;
  newQuestion: string;
  newSolve: string;
  install: string;
  history: string;
  searchHistory: string;
  noHistory: string;
  noResults: string;
  lightMode: string;
  darkMode: string;
  modes: Record<SolveMode, { label: string; hint: string }>;
  solverKicker: string;
  solverHeading: string;
  solverSubheading: string;
  uploadPdf: string;
  uploadPdfSub: string;
  dropPdfHere: string;
  quickSamples: string;
  placeholderOnline: string;
  placeholderOffline: string;
  symbols: string;
  pdfButton: string;
  imageLabel: string;
  cameraLabel: string;
  sendLabel: string;
  stopLabel: string;
  offlineShort: string;
  offlineBanner: string;
  offlineSolveError: string;
  pdfActiveBanner: string;
  pdfDetach: string;
  pdfActions: Array<{ id: string; label: string; prompt: string }>;
  analyzing: string;
  retry: string;
  copy: string;
  copied: string;
  save: string;
  saved: string;
  byBook: string;
  similarQuestion: string;
  solutionLabel: string;
  methodLabel: string;
  finalAnswerLabel: string;
  questionByImage: string;
  questionByPdf: string;
  followUpPdf: string;
  deleteChat: string;
  deleteQuestion: string;
  deleteQuestionTitle: string;
  deleteQuestionConfirm: string;
  close: string;
  updateReady: string;
  updateNow: string;
  // Tricks
  tricksKicker: (count: number) => string;
  tricksTitle: string;
  tricksDesc: string;
  tricksSearch: string;
  allChapters: string;
  tricksEmptyTitle: string;
  tricksEmptyDesc: string;
  showExample: string;
  hideExample: string;
  tryInSolver: string;
  exampleLabel: string;
  answerLabel: string;
  // Quiz
  quizKicker: (count: number) => string;
  quizTitle: string;
  quizNewAI: string;
  quizGenerating: string;
  quizOfflineNote: string;
  statAnswered: string;
  statAccuracy: string;
  statStreak: string;
  statBest: string;
  quizMixed: string;
  quizCorrect: string;
  quizWrong: (letter: string) => string;
  quizMoreInSolver: string;
  quizAgain: string;
  quizNext: string;
  // Saved
  savedKicker: string;
  savedTitle: string;
  savedSolutionsTab: string;
  savedTricksTab: string;
  savedSearch: string;
  savedEmptySolTitle: string;
  savedEmptySolDesc: string;
  goToSolver: string;
  savedEmptyTrickTitle: string;
  savedEmptyTrickDesc: string;
  openTricks: string;
  // Settings
  settingsKicker: string;
  settingsTitle: string;
  appearanceTitle: string;
  themeLabel: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  dialectLabel: string;
  dialectDesc: string;
  fontSizeLabel: string;
  fontSizeDesc: string;
  fontNormal: string;
  fontLarge: string;
  defaultModeLabel: string;
  defaultModeDesc: string;
  defaultSubjectLabel: string;
  defaultSubjectDesc: string;
  timerLabel: string;
  timerDesc: string;
  offlineDataTitle: string;
  onlineStatus: string;
  offlineStatus: string;
  offlineTricksRow: string;
  offlineQuizRow: string;
  savedChatsRow: string;
  savedMarksRow: string;
  clearHistory: string;
  clearHistoryConfirm: string;
  confirmYes: string;
  cancel: string;
  resetQuiz: string;
  resetQuizConfirm: string;
  no: string;
  aboutTitle: string;
  aboutBody: string;
  // Share
  shareTitle: string;
  shareDesc: string;
  shareButton: string;
  sharePreparing: string;
  shareCopyPost: string;
  shareCopied: string;
  shareDownloadImg: string;
  shareFacebook: string;
  shareHint: string;
  // Errors
  pdfWrongType: string;
  pdfTooLarge: string;
  pdfReadError: string;
}

export const UI_COPY: Record<Dialect, UICopy> = {
  sorani: {
    brand: 'زیرەک',
    nav: {
      solver: 'شیکار',
      tricks: 'ڕابەر',
      quiz: 'تاقیکردنەوە',
      saved: 'پاشەکەوت',
      settings: 'ڕێکخستن',
    },
    mobileTitle: {
      solver: 'زیرەک',
      tricks: 'ڕابەر',
      quiz: 'تاقیکردنەوەی وزاری',
      saved: 'پاشەکەوتکراوەکان',
      settings: 'ڕێکخستنەکان',
    },
    newQuestion: 'پرسیاری نوێ',
    newSolve: 'شیکاری نوێ',
    install: 'دامەزراندن',
    history: 'مێژووی گفتوگۆکان',
    searchHistory: 'گەڕان لە مێژوو...',
    noHistory: 'هێشتا هیچ گفتوگۆیەک نییە.',
    noResults: 'هیچ ئەنجامێک نەدۆزرایەوە.',
    lightMode: 'دۆخی ڕۆشن',
    darkMode: 'دۆخی تاریک',
    modes: {
      fani: { label: 'خێرا', hint: 'کورتترین ڕێگای شیکار' },
      wazari: { label: 'وزاری', hint: 'ستایلی وزاری بە ڕوونکردنەوەی هەموو ژمارە و پیتێک' },
      detailed: { label: 'وردەکاری', hint: 'هەموو ژمارە، پیت و هەنگاوێک بە وردی ڕوون دەکرێتەوە' },
    },
    solverKicker: 'مامۆستای زیرەکی تۆ',
    solverHeading: 'هەر پرسیارێکت هەیە بینێرە',
    solverSubheading:
      'خۆی دەزانێت پرسیارەکە چ بابەتێکە، شیکاری دەکات و دەڵێت بۆچی.',
    uploadPdf: 'بارکردنی پەڕگەی PDF',
    uploadPdfSub: 'پرسیاری وزاری، مەلزەمە، یان کتێب (PDF گەورە بێت، لاپەڕە هەڵدەبژێریت)',
    dropPdfHere: 'پەڕگەی PDF یان وێنە لێرە دابنێ',
    quickSamples: 'نموونەی خێرا',
    placeholderOnline: 'پرسیارەکەت بنووسە یان لەسەر PDF ـەکە بپرسە...',
    placeholderOffline: 'بێ ئینتەرنێت — بۆ شیکاری نوێ پەیوەندی پێویستە',
    symbols: 'هێماکان',
    pdfButton: 'PDF',
    imageLabel: 'هەڵبژاردنی وێنەی پرسیار',
    cameraLabel: 'وێنەگرتن بە کامێرا',
    sendLabel: 'ناردنی پرسیار',
    stopLabel: 'ڕاگرتنی شیکار',
    offlineShort: 'بێ هێڵ',
    offlineBanner: 'بێ ئینتەرنێت — فەنەکان و پاشەکەوتکراوەکان بەردەستن.',
    offlineSolveError: 'بۆ شیکارکردنی پرسیار یان PDF پەیوەندی ئینتەرنێت پێویستە.',
    pdfActiveBanner: 'پەڕگەی چالاک بۆ پرسیاری بەدوای یەکدا',
    pdfDetach: 'لابردن',
    pdfActions: [
      {
        id: 'solve-all',
        label: 'شیکارکردنی پرسیارەکان',
        prompt: 'هەموو پرسیارەکانی ناو ئەم PDF ـە بە ڕێکوپێکی و بە کورتترین ڕێگای فەنی شی بکەوە.',
      },
      {
        id: 'summary',
        label: 'پوختەی گرنگ',
        prompt: 'پوختەیەکی زۆر ڕوون و خێرای هەموو بابەت و خاڵە گرنگەکانی ناو ئەم PDF ـەم بۆ بکە.',
      },
      {
        id: 'rules',
        label: 'یاسا و خاڵە سەرەکییەکان',
        prompt: 'هەموو یاسا، پێناسە و فەنە گرنگەکانی ناو ئەم PDF ـە بە لیستی ڕێک دەربهێنە.',
      },
      {
        id: 'wazari',
        label: 'پرسیاری وزاری لێی',
        prompt: 'بەپێی ئەم PDF ـە، ٥ پرسیاری هەڵبژاردنی گرنگ بە ستایلی وزاری دروست بکە لەگەڵ وەڵامی کۆتایی.',
      },
    ],
    analyzing: 'لە کاتی شیکارکردندایە...',
    retry: 'دووبارە هەوڵدانەوە',
    copy: 'کۆپی',
    copied: 'کۆپی کرا',
    save: 'پاشەکەوت',
    saved: 'پاشەکەوتکرا',
    byBook: 'بە ڕێگای کتێب',
    similarQuestion: 'پرسیاری هاوشێوە',
    solutionLabel: 'شیکار',
    methodLabel: 'فەن',
    finalAnswerLabel: 'وەڵامی کۆتایی',
    questionByImage: 'پرسیار بە وێنە',
    questionByPdf: 'شیکارکردنی پەڕگەی PDF',
    followUpPdf: 'پرسیاری زیاتر لەسەر ئەم PDF ـە بنووسە یان فەرمانێک هەڵبژێرە.',
    deleteChat: 'سڕینەوەی گفتوگۆ',
    deleteQuestion: 'سڕینەوەی پرسیار',
    deleteQuestionTitle: 'دڵنیایت لە سڕینەوە؟',
    deleteQuestionConfirm: 'دەتەوێت ئەم پرسیارە و وەڵامەکەی بە یەکجاری بسڕیتەوە؟',
    close: 'داخستن',
    updateReady: 'وەشانی نوێی ئەپەکە ئامادەیە',
    updateNow: 'نوێکردنەوە',
    tricksKicker: (count) => `کتێبخانەی بێ ئینتەرنێت · ${count} فەنی بیرکاری`,
    tricksTitle: 'فەنە خێراکانی بیرکاری پۆلی ١٢',
    tricksDesc:
      'کورتترین یاسا و ڕێگاکانی شیکار بۆ هەر شەش بەندەکەی پۆلی ١٢ی زانستی. هەر کاتێک بتەوێت بەبێ ئینتەرنێت بیانخوێنەرەوە.',
    tricksSearch: 'گەڕان (نموونە: لۆپیتال، ڕەگ، ln)...',
    allChapters: 'هەموو بەندەکان',
    tricksEmptyTitle: 'هیچ فەنێک لەگەڵ گەڕانەکەت نەگونجا',
    tricksEmptyDesc: 'وشەیەکی تر تاقی بکەرەوە یان فلتەرەکە بگەڕێنەرەوە سەر هەموو بەندەکان.',
    showExample: 'بینینی نموونە',
    hideExample: 'شاردنەوەی نموونە',
    tryInSolver: 'نموونەی تر لە شیکار',
    exampleLabel: 'نموونە:',
    answerLabel: 'وەڵام',
    quizKicker: (count) => `ڕاهێنانی وزاری · ${count} پرسیاری بیرکاری بێ ئینتەرنێت`,
    quizTitle: 'تاقیکردنەوەی خێرای هەڵبژاردن',
    quizNewAI: 'پرسیاری نوێ بۆ ئەم بابەتە',
    quizGenerating: 'دروستکردنی پرسیار...',
    quizOfflineNote: 'بۆ دروستکردنی پرسیاری فیزیا و کیمیا پەیوەندی ئینتەرنێت پێویستە.',
    statAnswered: 'وەڵامدراوەکان',
    statAccuracy: 'ڕێژەی دروستی',
    statStreak: 'ڕیزبەندی ئێستا',
    statBest: 'باشترین ڕیزبەند',
    quizMixed: 'تێکەڵ (هەموو)',
    quizCorrect: 'وەڵامەکەت ڕاستە',
    quizWrong: (letter) => `هەڵە بوو — وەڵامی ڕاست ${letter} ـە`,
    quizMoreInSolver: 'ڕوونکردنەوەی زیاتر لە شیکار',
    quizAgain: 'دووبارە',
    quizNext: 'پرسیاری دواتر',
    savedKicker: 'ئەرشیفی تایبەتی تۆ · بەردەست بەبێ ئینتەرنێت',
    savedTitle: 'پاشەکەوتکراوەکان',
    savedSolutionsTab: 'شیکارەکان',
    savedTricksTab: 'فەنەکان',
    savedSearch: 'گەڕان لە پاشەکەوتکراوەکان...',
    savedEmptySolTitle: 'هێشتا هیچ شیکارێکت پاشەکەوت نەکردووە',
    savedEmptySolDesc:
      'کاتێک لە بەشی شیکار پرسیارێک دەنێریت، کرتە لە دوگمەی «پاشەکەوت» بکە بۆ ئەوەی پێش تاقیکردنەوە بە ئاسانی بیبینیتەوە.',
    goToSolver: 'بڕۆ بۆ شیکار',
    savedEmptyTrickTitle: 'هیچ فەنێکت نیشانە نەکردووە',
    savedEmptyTrickDesc:
      'لە ڕابەردا ئەو یاسا گرنگانە نیشانە بکە کە دەتەوێت شەوی تاقیکردنەوە بە خێرایی چاویان پێدا بخشێنیتەوە.',
    openTricks: 'کردنەوەی ڕابەر',
    settingsKicker: 'ئەپی زیرەک',
    settingsTitle: 'ڕێکخستنەکان و دامەزراندن',
    appearanceTitle: 'ڕووکار، زاراوە و شێوازی خوێندن',
    themeLabel: 'ڕەنگی ئەپ',
    themeSystem: 'سیستەم',
    themeLight: 'ڕۆشن',
    themeDark: 'تاریک',
    dialectLabel: 'زاراوەی ئەپ و شیکار',
    dialectDesc: 'لە نێوان سۆرانی و بادینی هەڵبژێرە',
    fontSizeLabel: 'قەبارەی نووسین',
    fontSizeDesc: 'بۆ خوێندنەوەی ئاسانتر لە شەودا',
    fontNormal: 'ئاسایی',
    fontLarge: 'گەورە',
    defaultModeLabel: 'شێوازی بنەڕەتی شیکار',
    defaultModeDesc: 'لە کاتی کردنەوەی پرسیاری نوێدا هەڵدەبژێردرێت',
    defaultSubjectLabel: 'بابەتی بنەڕەتی',
    defaultSubjectDesc: 'لە کاتی دەستپێکی شیکاردا بە ئۆتۆماتیکی دیاری دەکرێت',
    timerLabel: 'کاتژمێری تاقیکردنەوە',
    timerDesc: 'پیشاندانی کاتی خایەنراو بۆ هەر پرسیارێک',
    offlineDataTitle: 'دۆخی بێ ئینتەرنێت و داتا',
    onlineStatus: 'پەیوەستە',
    offlineStatus: 'بێ هێڵ',
    offlineTricksRow: 'فەنە ئامادەکراوەکان (ئۆفلاین)',
    offlineQuizRow: 'بانکی پرسیاری بیرکاری (ئۆفلاین)',
    savedChatsRow: 'گفتوگۆ پاشەکەوتکراوەکان',
    savedMarksRow: 'شیکار و فەنە نیشانەکراوەکان',
    clearHistory: 'سڕینەوەی مێژووی گفتوگۆکان',
    clearHistoryConfirm: 'دڵنیایت لە سڕینەوەی هەموو گفتوگۆکان؟ (شیکارە پاشەکەوتکراوەکان دەمێننەوە)',
    confirmYes: 'بەڵێ، بیسڕەوە',
    cancel: 'پاشگەزبوونەوە',
    resetQuiz: 'سفرکردنەوەی ئاماری تاقیکردنەوە',
    resetQuizConfirm: 'ئامارەکانی تاقیکردنەوە سفر بکرێنەوە؟',
    no: 'نەخێر',
    aboutTitle: 'دەربارەی زیرەک',
    aboutBody:
      'تایبەتە بە بیرکاری، فیزیا و کیمیا، بە سۆرانی و بادینی. وێنە یان PDF بنێرە و بە سێ جۆر شیکاری وەربگرە: خێرا، وزاری و وردەکاری.',
    shareTitle: 'بڵاوکردنەوە و شێرکردنی زیرەک',
    shareDesc: 'دەق و وێنەکە پێکەوە بنێرە بۆ فیسبووک، تێلێگرام، واتسئەپ و تۆڕەکانی تر.',
    shareButton: 'شێرکردن PWA',
    sharePreparing: 'ئامادەکردنی وێنە...',
    shareCopyPost: 'کۆپیکردنی دەق',
    shareCopied: 'دەق کۆپی کرا',
    shareDownloadImg: 'داگرتنی وێنە',
    shareFacebook: 'بڵاوکردنەوە لە فیسبووک',
    shareHint: 'دەتوانیت دەقەکە بگۆڕیت، پاشان دوگمەی شێرکردن دابگریت.',
    pdfWrongType: 'تکایە تەنها پەڕگەی PDF هەڵبژێرە.',
    pdfTooLarge: 'قەبارەی PDF زۆر گەورەیە. تکایە پەڕگەیەکی بچووکتر لە ٣ مێگابایت هەڵبژێرە.',
    pdfReadError: 'خوێندنەوەی پەڕگەی PDF سەرکەوتوو نەبوو.',
  },
  badini: {
    brand: 'زیرەک',
    nav: {
      solver: 'شیکار',
      tricks: 'ڕێبەر',
      quiz: 'ئەزموون',
      saved: 'هەلگرتی',
      settings: 'ڕێکخستن',
    },
    mobileTitle: {
      solver: 'زیرەک',
      tricks: 'ڕێبەر',
      quiz: 'ئەزموونا وەزاری',
      saved: 'پاشەکەوتکری',
      settings: 'ڕێکخستن',
    },
    newQuestion: 'پرسیارا نوو',
    newSolve: 'شیکارا نوو',
    install: 'دامەزراندن',
    history: 'دیرووکا گەنگەشان',
    searchHistory: 'لێگەڕیان د دیرووکێ دا...',
    noHistory: 'هێشتا چ گەنگەشە نینن.',
    noResults: 'چ ئەنجام نەهاتنە دیتن.',
    lightMode: 'دۆخێ ڕۆهن',
    darkMode: 'دۆخێ تاری',
    modes: {
      fani: { label: 'بلەز', hint: 'کورتترین ڕێکا شیکارێ' },
      wazari: { label: 'وەزاری', hint: 'ستایلێ وەزاری ب ڕۆهنکرنا هەمی ژمارە و پیتان' },
      detailed: { label: 'ب وردی', hint: 'هەمی ژمارە، پیت و گاڤەک ب وردی دهێتە ڕۆهنکرن' },
    },
    solverKicker: 'مامۆستایێ تە یێ زیرەک',
    solverHeading: 'پرسیارێ بنڤیسە یان PDF باربکە',
    solverSubheading:
      'ئەو ب خۆ دزانیت پرسیار چ بابەتە، شیکار دکەت و دبێژیت بۆچی.',
    uploadPdf: 'بارکرنا پەڕگەیا PDF',
    uploadPdfSub: 'پرسیارێن وەزاری، مەلزەمە، یان پەرتووک (PDF مەزن بیت، لاپەران هەلدبژێری)',
    dropPdfHere: 'پەڕگەیا PDF یان وێنەی ل ڤێرە دانێ',
    quickSamples: 'نموونەیێن بلەز',
    placeholderOnline: 'پرسیارا خۆ بنڤیسە یان ل سەر PDF بپرسە...',
    placeholderOffline: 'بێ ئینتەرنێت — بۆ شیکارا نوو هێل پێدڤیە',
    symbols: 'هێما',
    pdfButton: 'PDF',
    imageLabel: 'هەلبژارتنا وێنەیێ پرسیارێ',
    cameraLabel: 'وێنەگرتن ب کامێرایێ',
    sendLabel: 'هنارتنا پرسیارێ',
    stopLabel: 'ڕاگرتنا شیکارێ',
    offlineShort: 'بێ هێل',
    offlineBanner: 'بێ ئینتەرنێت — ڕێکێن بلەز و هەلگرتی د بەردەستن.',
    offlineSolveError: 'بۆ شیکارکرنا پرسیارێ یان PDF هێلا ئینتەرنێتێ پێدڤیە.',
    pdfActiveBanner: 'پەڕگەیا چالاک بۆ پرسیارێن ل دویڤ ئێک',
    pdfDetach: 'لادان',
    pdfActions: [
      {
        id: 'solve-all',
        label: 'شیکارکرنا هەمی پرسیاران',
        prompt: 'هەمی پرسیارێن د ناڤ ڤێ PDF دا ب ڕێکوپێکی و ب کورتترین ڕێکا بلەز شیکار بکە.',
      },
      {
        id: 'summary',
        label: 'پوختەیا گرنگ',
        prompt: 'پوختەیەکا گەلەک ڕۆهن و بلەز یا هەمی بابەت و خالێن گرنگ یێن ناڤ ڤێ PDF بۆ من چێکە.',
      },
      {
        id: 'rules',
        label: 'یاسا و خالێن سەرەکی',
        prompt: 'هەمی یاسا، پێناسە و فێڵێن گرنگ یێن د ناڤ ڤێ PDF دا ب لیستەکا ڕێکوپێک دەربێخە.',
      },
      {
        id: 'wazari',
        label: 'پرسیارێن وەزاری ژێ',
        prompt: 'ل دویڤ ڤێ PDF، ٥ پرسیارێن هەلبژارتنێ یێن گرنگ ب ستایلێ وەزاری دروست بکە دگەل بەرسڤا دووماهیکێ.',
      },
    ],
    analyzing: 'د دەمێ شیکارکرنێ دایە...',
    retry: 'دووبارە هەولبدە',
    copy: 'کۆپی',
    copied: 'هاتە کۆپیکرن',
    save: 'هەلگرتن',
    saved: 'هاتە هەلگرتن',
    byBook: 'ب ڕێکا پەرتووکێ',
    similarQuestion: 'پرسیارا وەکی ڤێ',
    solutionLabel: 'شیکار',
    methodLabel: 'ڕێکا شیکارێ',
    finalAnswerLabel: 'بەرسڤا دووماهیکێ',
    questionByImage: 'پرسیار ب وێنە',
    questionByPdf: 'شیکارکرنا پەڕگەیا PDF',
    followUpPdf: 'پرسیارەکا دی ل سەر ڤێ PDF بنڤیسە یان فەرمانەکێ هەلبژێرە.',
    deleteChat: 'ژێبرنا گەنگەشێ',
    deleteQuestion: 'ژێبرنا پرسیارێ',
    deleteQuestionTitle: 'پشتڕاستی ژ ژێبرنێ؟',
    deleteQuestionConfirm: 'دتەوێت ڤێ پرسیارێ و بەرسڤا وێ ب ئێکجاری ژێببەی؟',
    close: 'گرتن',
    updateReady: 'وەشانێ نوو یێ ئەپێ بەرهەڤە',
    updateNow: 'نووکرن',
    tricksKicker: (count) => `پەرتووکخانا بێ ئینتەرنێت · ${count} ڕێکێن بیرکاریێ`,
    tricksTitle: 'ڕێکێن بلەز یێن بیرکاریا پۆلا ١٢',
    tricksDesc:
      'کورتترین یاسا و ڕێکێن شیکارێ بۆ هەر شەش بەندێن پۆلا ١٢ زانستی. هەر دەمێ تە بڤێت بێ ئینتەرنێت بخوینە.',
    tricksSearch: 'لێگەڕیان (نموونە: لۆپیتال، ڕەگ، ln)...',
    allChapters: 'هەمی بەند',
    tricksEmptyTitle: 'چ ڕێک دگەل لێگەڕیانا تە نەگونجان',
    tricksEmptyDesc: 'پەیڤەکا دی تاقی بکە یان فلتەری بزڤڕینە سەر هەمی بەندان.',
    showExample: 'دیتنا نموونەیێ',
    hideExample: 'ڤەشارتنا نموونەیێ',
    tryInSolver: 'نموونەیەکا دی د شیکارێ دا',
    exampleLabel: 'نموونە:',
    answerLabel: 'بەرسڤ',
    quizKicker: (count) => `ڕاهێنانا وەزاری · ${count} پرسیارێن بیرکاریێ بێ ئینتەرنێت`,
    quizTitle: 'ئەزموونا بلەز یا هەلبژارتنێ',
    quizNewAI: 'پرسیارا نوو بۆ ڤی بابەتی',
    quizGenerating: 'چێکرنا پرسیارێ...',
    quizOfflineNote: 'بۆ چێکرنا پرسیارێن فیزیا و کیمیا هێلا ئینتەرنێتێ پێدڤیە.',
    statAnswered: 'بەرسڤدای',
    statAccuracy: 'ڕێژەیا دروستیێ',
    statStreak: 'ڕێزبەندا نها',
    statBest: 'باشترین ڕێزبەند',
    quizMixed: 'تێکەل (هەمی)',
    quizCorrect: 'بەرسڤا تە دروستە',
    quizWrong: (letter) => `شاش بوو — بەرسڤا دروست ${letter} یە`,
    quizMoreInSolver: 'ڕۆهنکرنا زێدەتر د شیکارێ دا',
    quizAgain: 'دووبارە',
    quizNext: 'پرسیارا دی',
    savedKicker: 'ئەرشیڤێ تە یێ تایبەت · بەردەست بێ ئینتەرنێت',
    savedTitle: 'پاشەکەوتکری',
    savedSolutionsTab: 'شیکار',
    savedTricksTab: 'ڕێکێن بلەز',
    savedSearch: 'لێگەڕیان د ناڤ هەلگرتیان دا...',
    savedEmptySolTitle: 'هێشتا تە چ شیکار هەلنەگرتینە',
    savedEmptySolDesc:
      'دەمێ د بەشێ شیکارێ دا پرسیارەکێ ددەی، دوگمەیا «هەلگرتن» داگرە دا بەری ئەزموونێ ب ساناهی ببینی.',
    goToSolver: 'هەڕە بۆ شیکارێ',
    savedEmptyTrickTitle: 'تە چ ڕێک نیشان نەکرینە',
    savedEmptyTrickDesc:
      'د پەرتووکخانا ڕێکێن بلەز دا وان یاسایێن گرنگ نیشان بکە یێن تە دڤێت شەڤا ئەزموونێ ب بلەز بخوینی.',
    openTricks: 'ڤەکرنا ڕێکێن بلەز',
    settingsKicker: 'ئەپا زیرەک',
    settingsTitle: 'ڕێکخستن و دامەزراندن',
    appearanceTitle: 'ڕووکار، زاراوە و شێوازێ خاندنێ',
    themeLabel: 'ڕەنگێ ئەپێ',
    themeSystem: 'سیستەم',
    themeLight: 'ڕۆهن',
    themeDark: 'تاری',
    dialectLabel: 'زاراوەیێ ئەپێ و شیکارێ',
    dialectDesc: 'د ناڤبەرا بادینی و سۆرانی دا هەلبژێرە',
    fontSizeLabel: 'قەبارەیێ نڤیسینێ',
    fontSizeDesc: 'بۆ خاندنا ب ساناهیتەر د شەڤێ دا',
    fontNormal: 'ئاسایی',
    fontLarge: 'مەزن',
    defaultModeLabel: 'شێوازێ بنەڕەتی یێ شیکارێ',
    defaultModeDesc: 'ل دەمێ ڤەکرنا پرسیارەکا نوو دهێتە هەلبژارتن',
    defaultSubjectLabel: 'بابەتێ بنەڕەتی',
    defaultSubjectDesc: 'ل دەستپێکا شیکارێ ب ئۆتۆماتیکی دهێتە دیارکرن',
    timerLabel: 'دەمژمێرا ئەزموونێ',
    timerDesc: 'نیشاندانا دەمێ چوویی بۆ هەر پرسیارەکێ',
    offlineDataTitle: 'دۆخێ بێ ئینتەرنێت و داتا',
    onlineStatus: 'گرێدایە',
    offlineStatus: 'بێ هێل',
    offlineTricksRow: 'ڕێکێن ئامادەکری (ئۆفلاین)',
    offlineQuizRow: 'بانکا پرسیارێن بیرکاریێ (ئۆفلاین)',
    savedChatsRow: 'گەنگەشێن هەلگرتی',
    savedMarksRow: 'شیکار و ڕێکێن نیشانکری',
    clearHistory: 'ژێبرنا دیرووکا گەنگەشان',
    clearHistoryConfirm: 'پشتڕاستی ژ ژێبرنا هەمی گەنگەشان؟ (شیکارێن هەلگرتی دێ مینن)',
    confirmYes: 'بەلێ، ژێبە',
    cancel: 'پاشڤەچوون',
    resetQuiz: 'سفرکرنا ئامارێن ئەزموونێ',
    resetQuizConfirm: 'ئامارێن ئەزموونێ بهێنە سفرکرن؟',
    no: 'نەخێر',
    aboutTitle: 'دەربارەی زیرەک',
    aboutBody:
      'تایبەتە ب بیرکاری، فیزیا و کیمیا، ب سۆرانی و بادینی. وێنە یان PDF بهنێرە و ب سێ جۆران شیکارێ وەربگرە: بلەز، وەزاری و ب وردی.',
    shareTitle: 'بەلاڤکرن و شێرکرنا زیرەک',
    shareDesc: 'دەق و وێنەی پێکڤە بهنێرە بۆ فیسبووک، تێلێگرام، واتسئەپ و تۆڕێن دی.',
    shareButton: 'شێرکردن PWA',
    sharePreparing: 'ئامادەکرنا وێنەی...',
    shareCopyPost: 'کۆپیکرنا دەقی',
    shareCopied: 'دەق هاتە کۆپیکرن',
    shareDownloadImg: 'داگرتنا وێنەی',
    shareFacebook: 'بەلاڤکرن ل فیسبووکێ',
    shareHint: 'دشێی دەقی بگوهۆڕی، پاش دوگمەیا شێرکرنێ داگری.',
    pdfWrongType: 'هیڤیە بتنێ پەڕگەیا PDF هەلبژێرە.',
    pdfTooLarge: 'قەبارەیێ PDF گەلەک مەزنە. هیڤیە پەڕگەیەکا بچووکتر ژ ٣ مێگابایت هەلبژێرە.',
    pdfReadError: 'خاندنا پەڕگەیا PDF سەرکەفتی نەبوو.',
  },
};

export interface SubjectStarter {
  subject: SubjectId;
  label: Record<Dialect, string>;
  math?: string;
  query: Record<Dialect, string>;
}

export const SUBJECT_STARTERS: SubjectStarter[] = [
  {
    subject: 'math',
    label: { sorani: 'شیکاری سنوور بە لۆپیتال', badini: 'شیکارکرنا سنووری ب لۆپیتال' },
    math: '$\\lim_{x \\to 0} \\frac{\\sin(3x) - 3x}{x^3}$',
    query: {
      sorani: 'ئەم سنوورە بە خێراترین فەن شی بکەوە: lim (x->0) (sin(3x) - 3x) / x^3',
      badini: 'ڤی سنووری ب بلەزترین ڕێک شیکار بکە: lim (x->0) (sin(3x) - 3x) / x^3',
    },
  },
  {
    subject: 'physics',
    label: { sorani: 'پرسیاری هێز و تاودان', badini: 'پرسیارا هێز و لەزکرنێ' },
    math: '$F = m \\cdot a$',
    query: {
      sorani: 'تەنێک بارستایی 4 kg ـە و هێزێکی 20 N کاری لێ دەکات لەگەڵ لێکخشانی 4 N. تاودانەکەی بە کورتی بدۆزەرەوە.',
      badini: 'تەنەک بارستایی یا وی 4 kg یە و هێزەکا 20 N کار ل سەر دکەت دگەل لێکخشانا 4 N. تاودانا وی ب کورتی ببینە.',
    },
  },
  {
    subject: 'chemistry',
    label: { sorani: 'هاوسەنگکردن و pHی گیراوە', badini: 'هاوسەنگی و pH یا گیراوێ' },
    math: '$\\text{pH} = -\\log[\\text{H}^+]$',
    query: {
      sorani: 'بە خێراترین ڕێگا pHی گیراوەی HCl کە خەستییەکەی 0.001 M بێت بدۆزەرەوە و pOHەکەشی دیاری بکە.',
      badini: 'ب بلەزترین ڕێک pH یا گیراوێ HCl کو خەستی یا وێ 0.001 M بیت ببینە و pOH یا وێ ژی دیار بکە.',
    },
  },
  {
    subject: 'biology',
    label: { sorani: 'جیاوازی میتۆسس و میۆسس', badini: 'جوداهیا میتۆسس و میۆسس' },
    query: {
      sorani: 'جیاوازی سەرەکی نێوان دابەشبوونی میتۆسس و میۆسس لە خشتە یان خاڵی کورتی وزاری ڕوون بکەرەوە.',
      badini: 'جوداهیا سەرەکی د ناڤبەرا دابەشبوونا میتۆسس و میۆسس ب خالێن کورتێن وەزاری ڕۆهن بکە.',
    },
  },
  {
    subject: 'kurdish',
    label: { sorani: 'جیاکردنەوەی کار و بکەر', badini: 'جوداکرنا کار و بکەری' },
    query: {
      sorani: 'یاسا و فەنێکی خێرا بڵێ بۆ جیاکردنەوەی جێناوی لکاو و بکەر لە ڕستەی کوردیدا بۆ تاقیکردنەوەی وزاری.',
      badini: 'یاسا و ڕێکەکا بلەز بێژە بۆ جوداکرنا جێناڤێن لکاو و بکەری د ڕستەیا کوردی دا بۆ ئەزموونا وەزاری.',
    },
  },
  {
    subject: 'english',
    label: { sorani: 'ڕێزمانی If Conditional', badini: 'ڕێزمانا If Conditional' },
    math: 'If + Past → would + V₁',
    query: {
      sorani: 'جیاوازی جۆرەکانی First و Second و Third Conditional بە کورتی و بە نموونەی وزاری شی بکەوە.',
      badini: 'جوداهیا جۆرێن First و Second و Third Conditional ب کورتی و نموونەیێن وەزاری شیکار بکە.',
    },
  },
  {
    subject: 'arabic',
    label: { sorani: 'یاساکانی الإعراب بە کورتی', badini: 'یاسایێن الإعراب ب کورتی' },
    query: {
      sorani: 'بە شێوەیەکی کورت و وزاری جیاوازی نێوان الفاعل و المفعول به و المضاف إليه ڕوون بکەرەوە.',
      badini: 'ب شێوەیەکێ کورت و وەزاری جوداهیا د ناڤبەرا الفاعل و المفعول به و المضاف إليه ڕۆهن بکە.',
    },
  },
  {
    subject: 'religion',
    label: { sorani: 'حوکمی تەجوید و ئایەتەکان', badini: 'حکمێن تەجویدێ و ئایەتان' },
    query: {
      sorani: 'بە شێوەیەکی کورت و وزاری یاساکانی النون الساكنة والتنوين (الإظهار، الإدغام، الإقلاب، الإخفاء) لەگەڵ نموونەی قورئانی ڕوون بکەرەوە.',
      badini: 'ب شێوەیەکێ کورت و وەزاری یاسایێن النون الساكنة والتنوين (الإظهار، الإدغام، الإقلاب، الإخفاء) دگەل نموونەیێن قورئانی ڕۆهن بکە.',
    },
  },
];
