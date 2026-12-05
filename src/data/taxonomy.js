export const DEPARTMENTS = [
  {
    id: 'lang',
    code: '01',
    name: 'اللغة المصرية والخطوط القديمة',
    shortName: 'اللغة والخطوط',
    totalInFullLibrary: 31,
    totalSizeMB: 1705,
    accent: 'from-amber-700 to-yellow-600',
    description: 'هيروغليفي، هيراطيقي، ديموطيقي، نصوص وأدب مصري قديم، ومعاجم كلاسيكية.',
  },
  {
    id: 'arch',
    code: '02',
    name: 'آثار وعمارة وفنون مصر القديمة',
    shortName: 'الآثار والعمارة',
    totalInFullLibrary: 36,
    totalSizeMB: 1979,
    accent: 'from-stone-700 to-amber-700',
    description: 'أبو الهول، الأهرامات، المعابد، المقابر، والعمارة والفنون المصرية القديمة.',
  },
  {
    id: 'history',
    code: '03',
    name: 'تاريخ وحضارة مصر القديمة',
    shortName: 'التاريخ والحضارة',
    totalInFullLibrary: 50,
    totalSizeMB: 1441,
    accent: 'from-slate-800 to-blue-900',
    description: 'موسوعة مصر القديمة لسليم حسن، أحمد فخري، الطب والتحنيط، وعصر العمارنة.',
  },
  {
    id: 'religion',
    code: '04',
    name: 'الديانة والأساطير المصرية القديمة',
    shortName: 'الديانة والأساطير',
    totalInFullLibrary: 19,
    totalSizeMB: 811,
    accent: 'from-indigo-900 to-purple-900',
    description: 'ديانة قدماء المصريين (طبعة 1923 النادرة) ونصوص وأساطير معبد إدفو.',
  },
  {
    id: 'greco-roman',
    code: '05',
    name: 'الآثار والتاريخ اليوناني والروماني',
    shortName: 'اليوناني والروماني',
    totalInFullLibrary: 16,
    totalSizeMB: 786,
    accent: 'from-cyan-900 to-teal-800',
    description: 'الإسكندر الأكبر وعصر البطالمة وحجر رشيد والأدب الكلاسيكي القديم.',
  },
  {
    id: 'islamic',
    code: '06',
    name: 'الآثار والفنون والتاريخ الإسلامي',
    shortName: 'الآثار الإسلامية',
    totalInFullLibrary: 21,
    totalSizeMB: 428,
    accent: 'from-emerald-900 to-teal-700',
    description: 'أطلس الفنون الإسلامية، مسجد محمد علي بالقلعة (1939)، والتاريخ الإسلامي.',
  },
  {
    id: 'coptic',
    code: '07',
    name: 'الآثار والتاريخ القبطي والبيزنطي',
    shortName: 'القبطي والبيزنطي',
    totalInFullLibrary: 6,
    totalSizeMB: 120,
    accent: 'from-rose-950 to-amber-900',
    description: 'التاريخ البيزنطي والقبطي وشخصيات الإمبراطورية البيزنطية في مصر.',
  },
  {
    id: 'near-east',
    code: '08',
    name: 'الشرق الأدنى القديم ومصر الحديثة',
    shortName: 'الشرق الأدنى والحديث',
    totalInFullLibrary: 20,
    totalSizeMB: 304,
    accent: 'from-zinc-800 to-stone-700',
    description: 'الوثائق الرسمية التاريخية وتاريخ مصر الحديث (مثل معاهدة 1936 الأصلية).',
  },
];

export const ERAS = [
  { id: 'all', name: 'جميع العصور', span: 'كل الحقب' },
  { id: 'old-kingdom', name: 'ما قبل الأسرات والدولة القديمة', span: '3200 – 2181 ق.م' },
  { id: 'middle-kingdom', name: 'الدولة الوسطى', span: '2055 – 1650 ق.م' },
  { id: 'new-kingdom', name: 'الدولة الحديثة', span: '1550 – 1069 ق.م' },
  { id: 'pharaonic-all', name: 'مصر القديمة (شامل)', span: '3200 – 332 ق.م' },
  { id: 'greco-roman', name: 'اليوناني والروماني', span: '332 ق.م – 395 م' },
  { id: 'coptic', name: 'العصر القبطي والبيزنطي', span: '395 – 641 م' },
  { id: 'islamic', name: 'العصر الإسلامي', span: '641 – 1805 م' },
  { id: 'modern', name: 'التاريخ الحديث', span: '1805 – المعاصر' },
];

export const RIGHTS_META = {
  public_domain: {
    label: 'ملكية عامة 100% — متاح بالكامل',
    shortLabel: 'ملكية عامة',
    canPublicRead: true,
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    description:
      'عمل كلاسيكي موثّق سقطت حقوقه المالية بالكامل (ملكية عامة)؛ متاح للقراءة المباشرة والتحميل المجاني بأمان تام.',
  },
  open_access: {
    label: 'وصول مفتوح رسمي (Open Access)',
    shortLabel: 'وصول مفتوح رسمي',
    canPublicRead: true,
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
    description:
      'مرجع أكاديمي منشور مجاناً ورسمياً بنظام الوصول المفتوح من مؤسسات دولية (جامعة شيكاغو ISAC / المعهد الفرنسي IFAO).',
  },
  catalog_only: {
    label: 'بطاقة فهرسة وتوثيق (حقوق محفوظة)',
    shortLabel: 'فهرسة وتوثيق',
    canPublicRead: false,
    badgeClass:
      'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    description:
      'مرجع معاصر محمي بحقوق النشر؛ تعرض «خزانة مصر» بطاقته الببليوجرافية الكاملة والتوثيق الأكاديمي الجاهز ورابط الوصول للنسخة الرسمية دون استضافة ملف PDF.',
  },
  thesis_catalog: {
    label: 'رسالة علمية / دراسة أكاديمية (فهرسة وتوثيق)',
    shortLabel: 'رسالة / فهرسة',
    canPublicRead: false,
    badgeClass:
      'bg-violet-50 text-violet-900 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/70',
    description:
      'رسالة ماجستير أو دكتوراه أو دراسة أكاديمية موثّقة في الفهرس؛ تُعرض بياناتها والتوثيق الأكاديمي لحين موافقة الباحث على إتاحة النص الكامل.',
  },
};

export const BOOK_TYPES = {
  book: 'كتاب',
  encyclopedia: 'موسوعة',
  reference: 'مرجع / وثيقة',
  dictionary: 'معجم / قاموس',
  thesis: 'دراسة أكاديمية',
};

export const LANGUAGE_LABELS = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  es: 'Español',
};

export const CURATED_PATHS = [
  {
    id: 'path-salim-hassan',
    title: 'مسار موسوعة مصر القديمة — د. سليم حسن',
    subtitle: 'رحلة زمنية متصلة من فجر الأسرات وأبو الهول حتى عصر أخناتون ورمسيس الثاني والإسكندر',
    level: 'مبتدئ إلى متقدم',
    bookIds: ['sh-01', 'arch-sphinx', 'sh-05', 'sh-06', 'sh-14'],
  },
  {
    id: 'path-hieroglyphs-safe',
    title: 'مسار تعلّم اللغة المصرية القديمة والخطوط',
    subtitle: 'من مفتاح أنطون زكري وجورجي صبحي إلى جاردنر وقاموس برلين وديموطيقي جامعة شيكاغو',
    level: 'أكاديمي متخصص',
    bookIds: ['lang-zekry', 'lang-sobhy', 'lang-gardiner', 'lang-wb-dict', 'lang-demotic-isac'],
  },
  {
    id: 'path-rare-editions',
    title: 'كنوز الطبعات النادرة والوثائق الأصلية (1889–1939)',
    subtitle: 'أندر الكتب والوثائق الكلاسيكية المصوّرة في المكتبة بحالتها التاريخية الأصلية',
    level: 'نوادر ومقتنيات',
    bookIds: ['rel-steindorff-1923', 'isl-mohamed-ali-1939', 'mod-treaty-1936', 'gr-herakles', 'isl-atlas'],
  },
];
