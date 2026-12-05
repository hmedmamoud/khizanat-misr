export const config = {
  runtime: 'edge',
};

const DIRECT_NODES = [
  'https://ia601000.us.archive.org/22/items/khizanat-misr-egyptology-v1',
  'https://ia801000.us.archive.org/22/items/khizanat-misr-egyptology-v1',
  'https://archive.org/download/khizanat-misr-egyptology-v1',
];

// Strict allowlist of the 41 legally verified public-domain / open-access books
const ALLOWED_BOOKS = {
  'sh-17': 'الأدب المصري القديم ج1 - سليم حسن.pdf',
  'sh-18': 'الأدب المصري القديم ج2 - سليم حسن.pdf',
  'lang-drioton': 'Drioton - ASAE 40 (1940).pdf',
  'lang-letters-dead': 'Gardiner & Sethe - Egyptian Letters to the Dead.pdf',
  'lang-late-stories': 'Gardiner - Late-Egyptian Stories.pdf',
  'lang-gardiner': 'Gardiner - Egyptian Grammar.pdf',
  'lang-gutbub': 'Gutbub - BIFAO 52.pdf',
  'lang-moller': 'Moller - Hieratische Palaographie I.pdf',
  'lang-signlist': 'Gardiner - Sign List.pdf',
  'lang-westcar': 'Papyrus Westcar.pdf',
  'lang-two-brothers': 'حكاية الأخوين - النص الهيراطيقي والهيروغليفي.pdf',
  'lang-demotic-isac': 'Janet Johnson - Demotic Grammar SAOC 45.pdf',
  'lang-wb-dict': 'Worterbuch der agyptischen Sprache - Vol I.pdf',
  'lang-sobhy': 'قواعد اللغة المصرية - جورجي صبحي.pdf',
  'lang-zekry': 'مفتاح اللغة المصرية القديمة - أنطون زكري.pdf',
  'arch-sphinx': 'أبو الهول - سليم حسن.pdf',
  'sh-01': 'موسوعة مصر القديمة ج1 - سليم حسن.pdf',
  'sh-02': 'موسوعة مصر القديمة ج2 - سليم حسن.pdf',
  'sh-03': 'موسوعة مصر القديمة ج3 - سليم حسن.pdf',
  'sh-04': 'موسوعة مصر القديمة ج4 - سليم حسن.pdf',
  'sh-05': 'موسوعة مصر القديمة ج5 - سليم حسن.pdf',
  'sh-06': 'موسوعة مصر القديمة ج6 - سليم حسن.pdf',
  'sh-07': 'موسوعة مصر القديمة ج7 - سليم حسن.pdf',
  'sh-08': 'موسوعة مصر القديمة ج8 - سليم حسن.pdf',
  'sh-09': 'موسوعة مصر القديمة ج9 - سليم حسن.pdf',
  'sh-12': 'موسوعة مصر القديمة ج12 - سليم حسن.pdf',
  'sh-14': 'موسوعة مصر القديمة ج14 - سليم حسن.pdf',
  'sh-15': 'موسوعة مصر القديمة ج15 - سليم حسن.pdf',
  'sh-16': 'موسوعة مصر القديمة ج16 - سليم حسن.pdf',
  'hist-akhenaten': 'إخناتون - د عبد المنعم أبو بكر 1961.pdf',
  'hist-medicine': 'الطب والتحنيط في عهد الفراعنة - تعريب أنطون زكري.pdf',
  'hist-fakhry': 'مصر الفرعونية - د أحمد فخري.pdf',
  'rel-horus-edfu': 'Blackman & Fairman - Myth of Horus at Edfu.pdf',
  'rel-steindorff-1923': 'ديانة قدماء المصريين 1923 - إشتيندورف تعريب سليم حسن.pdf',
  'gr-herakles': 'Euripides Herakles - Wilamowitz 1889.pdf',
  'isl-atlas': 'أطلس الفنون الزخرفية والتصاوير الإسلامية - زكي محمد حسن.pdf',
  'isl-ibn-hisham': 'السيرة النبوية لابن هشام.pdf',
  'isl-ottoman': 'تاريخ الدولة العلية العثمانية - محمد فريد بك.pdf',
  'isl-mohamed-ali-1939': 'مسجد محمد علي باشا بالقلعة 1939 - محمود أحمد.pdf',
  'cop-diehl': 'شخصيات بيزنطية - شارل ديل.pdf',
  'mod-treaty-1936': 'معاهدة 1936 بين مصر وبريطانيا.pdf',
};

export default async function handler(request) {
  const { searchParams } = new URL(request.url);
  const id = (searchParams.get('id') || '').trim();

  if (!id || !ALLOWED_BOOKS[id]) {
    return new Response('Book not found or not available for direct download.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const filePart = `${encodeURIComponent(id)}.pdf`;
  let upstream = null;
  let lastStatus = 0;

  for (const base of DIRECT_NODES) {
    try {
      const res = await fetch(`${base}/${filePart}`, {
        redirect: 'follow',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'application/pdf,*/*;q=0.8',
        },
      });
      lastStatus = res.status;
      if (res.ok && res.body) {
        upstream = res;
        break;
      }
    } catch {
      // try next node
    }
  }

  if (!upstream) {
    // Graceful fallback: direct redirect to fastest storage node (never show a 502 error!)
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${DIRECT_NODES[0]}/${filePart}`,
        'X-Download-Mode': `redirect-fallback-${lastStatus}`,
      },
    });
  }

  const niceName = ALLOWED_BOOKS[id];
  const encodedName = encodeURIComponent(niceName);
  const headers = new Headers();
  headers.set('Content-Type', 'application/pdf');
  headers.set(
    'Content-Disposition',
    `attachment; filename="${id}.pdf"; filename*=UTF-8''${encodedName}`
  );
  headers.set('Cache-Control', 'public, max-age=86400');
  headers.set('Accept-Ranges', 'bytes');
  headers.set('X-Download-Mode', 'edge-stream');

  const contentLength = upstream.headers.get('content-length');
  if (contentLength) {
    headers.set('Content-Length', contentLength);
  }

  return new Response(upstream.body, {
    status: 200,
    headers,
  });
}
