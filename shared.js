// תוכן משותף, כלים, ובניית תיק ההצמדה (משמש גם את דף הסטודנט וגם את דף המנחה)
const API = 'https://pqwcxwzswjkqcmqxbcwe.supabase.co/functions/v1/hatzmada';
async function api(body) {
  const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({ error: 'שגיאת תקשורת' }));
  if (!r.ok || d.error) throw new Error(d.error || 'שגיאה');
  return d;
}

const DAYS = [
  { date: '2027-01-03', name: 'ראשון', short: 'א׳', label: '3.1' },
  { date: '2027-01-04', name: 'שני', short: 'ב׳', label: '4.1' },
  { date: '2027-01-05', name: 'שלישי', short: 'ג׳', label: '5.1' },
  { date: '2027-01-06', name: 'רביעי', short: 'ד׳', label: '6.1' },
  { date: '2027-01-07', name: 'חמישי', short: 'ה׳', label: '7.1' },
  { date: '2027-01-08', name: 'שישי', short: 'ו׳', label: '8.1' },
];
const dayOf = d => DAYS.find(x => x.date === d) || { name: d, label: d, short: '' };

// מצב השיעור בפועל
const STATUS = [
  ['as_planned', 'התקיים כמתוכנן'],
  ['changed', 'התקיים עם שינוי'],
  ['cancelled', 'בוטל'],
  ['observed', 'צפיתי במקום ללמד'],
];
const statusLabel = s => (STATUS.find(x => x[0] === s) || [, ''])[1];
const isTaught = l => l.data.status === 'as_planned' || l.data.status === 'changed';

// רפלקציה קצרה על כל שיעור
const LESSON_QS = [
  ['went_well', 'מה הצליח בשיעור, ולמה לדעתך?'],
  ['goals', 'האם הושגו מטרות השיעור? על מה אני מבסס/ת את זה?'],
  ['next', 'מה אשמור ומה אשנה בשיעור הבא בכיתה הזו?'],
  ['feedback', 'משוב שקיבלתי על השיעור (מהמורה המאמן/ת, מעמית/ה או מהמנחה) ומה אני לוקח/ת ממנו'],
];

// שאלות הרפלקציה היומית, מתוך דף הסיכום היומי של המכללה. עונים על 2.
const DAY_QS = [
  'בחר/י אירוע מיום ההתנסות שלתפיסתך נחווה כמשמעותי ללומדים (אפשר להתייחס לכלל הלומדים או לפרטים בקבוצה). מדוע לדעתך היה משמעותי?',
  'בחר/י אירוע מיום ההתנסות שנחווה כמשמעותי עבורך, וציין/י מדוע.',
  'תאר/י דילמה שהתמודדת איתה בשיעור. כיצד פתרת אותה? ציין/י דרך נוספת להתמודדות.',
  'האם התחדש לך דבר על עצמך במהלך היום? נסה/י להגדיר אותו.',
  'האם הושגו מטרות השיעור שהצבת? נמק/י.',
  'האם היו דברים שנהנית מהם במיוחד במהלך ההוראה? אם כן, מדוע?',
  'מה למדת מהמשוב שקיבלת מחברי הקבוצה, מהמורה המאמן/ת או מהמנחה להוראה?',
  'מה למדת על עצמך כמורה?',
  'מה למדת על עצמך כאיש/אשת צוות?',
  'איזו עצה היית נותן/ת לסטודנט/ית עמית/ה שיחליף/תחליף אותך בהוראה בכיתה שלימדת?',
  'כיצד תוכל/י להקל על עצמך בתכנון ובהיערכות לקראת יום ההוראה הבא?',
  'ציין/י נקודת דמיון ונקודת שוני בין מה שלמדנו בתיאוריה במתודיקה לבין מה שפגשת בבית הספר.',
];

// פעילויות נוספות ביום (מתוך "מה יהפוך את ההצמדה למשמעותית")
const ACTIVITIES = [
  'צפייה בעמיתים', 'צפייה בשיעור עיוני או בשעת חינוך', 'צפייה במורה חנ"ג נוסף/ת', 'הוראה בצמד',
  'פעילות בהפסקה', 'יום ספורט או אירוע בית ספרי', 'ישיבת צוות', 'שיחה עם תלמיד/ה',
  'שיחה עם מורה, מחנך/ת או בעל/ת תפקיד', 'התנסות בהערכה', 'יוזמה שלי',
];

// דפי הצפייה של המכללה (תשפ"ו). statements = היגדים עם "הבע/י דעתך" + "דוגמה"; open = שאלות פתוחות.
const OBS_SHEETS = [
  { id: 'general', title: 'דף צפייה כללי, לא ממוקד', open: [
    ['liked', 'דברים שאהבתי: 3 נקודות משמעותיות וחיוביות בשיעור'],
    ['asked', 'שאלות שרציתי לשאול: 2-3 משימות, שאלות או התנהגויות מורה שרציתי להבין, ומה ענה/תה המלמד/ת כשבדקתי'],
  ] },
  { id: 'strength', title: 'נקודת החוזק בשיעור', open: [
    ['strength', 'מה הייתה נקודת החוזק בשיעור, ומדוע?'],
    ['use', 'כיצד אפשר לנצל את נקודת החוזק הזו במצבים נוספים?'],
  ] },
  { id: 'rules', title: 'חוקים ונהלים', statements: [
    'הגדרה ברורה של החוקים והנהלים', 'שימוש קבוע בסימנים מוסכמים', 'שמירה עקבית על החוקים והנהלים לאורך השיעור',
    'מידת התרומה של השמירה על החוקים למהלך השיעור',
  ] },
  { id: 'progress1', title: 'רלוונטיות והדרגה בשיעור (1)', statements: [
    'רלוונטיות החלק המכין לנושא השיעור', 'ההדרגה בחלק העיקרי', 'תרגילי עזר ותרגילי הכנה שהיו בשיעור',
    'תרומת ההדרגה לפעילות בחלק המסיים של השיעור',
  ] },
  { id: 'progress2', title: 'רלוונטיות והדרגה בשיעור (2): תיווך התוצר המצופה', open: [
    ['cues', 'רשמו 3 דגשים שניתנו בשיעור ותרמו לתהליך למידה מתמשך להשגת התוצר המצופה'],
    ['questions', 'רשמו 3 שאלות שהופנו ללומדים. האם תרמו להשגת התוצר המצופה? כיצד?'],
    ['tasks', 'הסבירו כיצד המשימות הובילו באופן מתפתח להשגת התוצר המצופה (אפשר לבחור רצף של שתי משימות)'],
  ] },
  { id: 'org', title: 'ארגון הלומדים', statements: [
    'תרומת ארגון הלומדים לבטיחות ולמרחב פעולה חופשי', 'תרומת ארגון הלומדים לשמירה על המשמעת',
    'תרומת ארגון הלומדים לניצול יעיל של זמן הלמידה: מעברים מהירים ויעילים',
  ] },
  { id: 'equipment', title: 'ארגון הציוד', statements: [
    'תרומת ארגון הציוד להספק בהוראה: מעברים מהירים ויעילים', 'תרומת ארגון הציוד לבטיחות ולמרחב פעולה חופשי',
    'תרומת ארגון הציוד וגיוונו להגברת העניין והמוטיבציה',
  ] },
  { id: 'learners', title: 'התנהגות הלומדים', statements: [
    'מידת הקשב והערנות', 'מידת העניין, ההשתתפות והמוטיבציה', 'תחושת ההנאה אצל הלומדים',
  ] },
  { id: 'teacher', title: 'התנהגות המורה', statements: [
    'ניידות המורה במהלך השיעור', 'גיוון עוצמת הקול', 'התלהבות ודרבון', 'יכולת האלתור כמענה למצבים לא מתוכננים',
  ] },
  { id: 'explain', title: 'תדרוך מילולי (הסבר) ושילוב שאלות', statements: [
    'ההסבר מותאם לגיל הלומדים', 'הסבר ממוקד ותמציתי', 'שימוש במונחים מקצועיים',
    'שילוב שאלות שמעודדות הבנה ובודקות הפנמה לאורך השיעור',
  ] },
  { id: 'demo', title: 'הדגמה', statements: [
    'תרומת ההדגמה לתהליך הלמידה', 'איכות ההדגמה: מדויקת, נכונה, מרשימה', 'מיקום המדגים: האם כל התלמידים ראו?',
    'שילוב תלמידים כמדגימים, וכיצד ליווה המורה את ההדגמה',
  ] },
  { id: 'feedback', title: 'המשוב', note: 'משוב לימודי = על הביצוע ("תיישר את רגל הדחיפה"). משוב התנהגותי = על ההתנהלות ("טור א׳ החזיר את הציוד מהר ומסודר. יופי").', statements: [
    'מתן משובים לימודיים ליחיד', 'מתן משובים לימודיים לקבוצה', 'מתן משובים התנהגותיים ליחיד', 'מתן משובים התנהגותיים לקבוצה',
  ] },
  { id: 'feedback2', title: 'המשוב: תדרוך מתקן וחיזוקים', quotes: true, note: 'צטטו משובים שניתנו בשיעור (משוב לא מילולי: תארו אותו), סווגו כל אחד, וציינו מה הייתה ההתנהגות בעקבותיו.' },
];
const QUOTE_DIMS = [
  ['formative', ['מעצב', 'מסכם']], ['verbal', ['מילולי', 'בלתי מילולי']], ['specific', ['כללי', 'ספציפי']],
  ['target', ['ליחיד', 'לרבים']], ['tone', ['חיובי', 'שלילי']], ['type', ['חברתי', 'לימודי']],
];
const sheetOf = id => OBS_SHEETS.find(s => s.id === id) || OBS_SHEETS[0];

const OBS_TYPES = [
  ['peer', 'סטודנט/ית עמית/ה'], ['mentor', 'המורה המאמן/ת שלי'], ['teacher', 'מורה אחר/ת בבית הספר'], ['other', 'שיעור עיוני, שעת חינוך או אחר'],
];

const DEFAULT_SUMMARY_QS = [
  'איך הגעתי להצמדה, ואיך אני יוצא/ת ממנה? מה השתנה בי כמורה במהלך השבוע?',
  'החוזקות שלי כמורה: שתיים-שלוש חוזקות שגיליתי, עם דוגמה מהשטח לכל אחת.',
  'האתגר המשמעותי של השבוע: מה הוא היה, איך התמודדתי ומה למדתי ממנו.',
  'מה למדתי מהמורה המאמן/ת, מהעמיתים ומבית הספר כארגון?',
  'החיבור בין מה שלמדנו במכללה לבין מה שפגשתי בשטח: דוגמה אחת שבה התיאוריה עזרה לי, ואחת שבה השטח לימד אותי משהו חדש.',
  'המטרות המקצועיות שלי להמשך הדרך (שתיים-שלוש), ומה הצעד הראשון לכל אחת.',
  'משפט אחד שמסכם בשבילי את ההצמדה.',
];
const UNIT_QS = [
  ['flow', 'איך התפתחה היחידה משיעור לשיעור? מה בניתי על מה?'],
  ['learners', 'מה הלומדים השיגו ביחידה, ואיך ראיתי את זה?'],
  ['change', 'מה הייתי מחזק/ת או משנה בתכנון היחידה אם הייתי מלמד/ת אותה שוב?'],
];
const OBS_LEARN_Q = 'מה למדתי מתהליך הצפייה ומתן המשובים על עצמי ועל ההוראה?';

// ---------- כלים ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
const filled = v => v != null && String(v).trim() !== '';
const fmtTime = iso => iso ? new Date(iso).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

function organize(b) {
  const E = b.entries || [];
  const lessons = E.filter(e => e.kind === 'lesson').sort((x, y) => (x.data.date + String(x.data.n).padStart(2, '0')).localeCompare(y.data.date + String(y.data.n).padStart(2, '0')));
  const days = {}; E.filter(e => e.kind === 'day').forEach(e => days[e.key] = e);
  const obs = E.filter(e => e.kind === 'obs').sort((x, y) => (x.data.date || '').localeCompare(y.data.date || ''));
  const units = (E.find(e => e.kind === 'units') || { data: { list: [] } }).data.list || [];
  const summary = (E.find(e => e.kind === 'summary') || { data: {} }).data;
  const comments = {}; (b.comments || []).forEach(c => comments[c.key] = c.data.text);
  return { lessons, days, obs, units, summary, comments, received: b.received || [] };
}
const lessonReflected = l => l.data.status === 'cancelled' || l.data.status === 'observed' ? filled(l.data.reason) || filled(l.data.instead) : LESSON_QS.slice(0, 3).every(([k]) => filled((l.data.refl || {})[k]));
const dayHasContent = d => filled(d.data.hours) || filled(d.data.title) || filled(d.data.tomorrow) || (d.data.activities || []).length > 0 || (d.data.answers || []).some(a => a && filled(a.a));
const dayDone = d => !!d && (d.data.answers || []).filter(a => a && filled(a.q) && filled(a.a)).length >= 2;

// ---------- תיק ההצמדה ----------
function renderPortfolio(b, opts = {}) {
  const st = b.student, o = organize(b);
  const qs = (b.summary_qs && b.summary_qs.length) ? b.summary_qs : DEFAULT_SUMMARY_QS;
  const commentBox = (key) => opts.commentable
    ? `<div class="mcomment no-print-empty"><label>הערה של מורן</label><textarea data-ckey="${esc(key)}" rows="2" placeholder=" ">${esc(o.comments[key] || '')}</textarea></div>`
    : (o.comments[key] ? `<div class="mcomment"><b>הערה של מורן:</b> ${nl(o.comments[key])}</div>` : '');
  const taught = o.lessons.filter(isTaught).length;
  const activeDays = DAYS.filter(d => o.lessons.some(l => l.data.date === d.date) || o.days[d.date]);
  let h = `<section class="pf-cover">
    <div class="pf-kicker">תיק הצמדה · שנה ג׳ · חינוך גופני · המכללה האקדמית בווינגייט</div>
    <h1>${esc(st.name)}</h1>
    <div class="pf-meta">${esc(st.school)} · מורה מאמן/ת: ${esc(st.mentor || '')} · שבוע ההצמדה 3.1-8.1.2027 · מנחה: מורן</div>
    <div class="pf-stats"><span><b>${taught}</b> שיעורים שלימדתי</span><span><b>${o.obs.length}</b> צפיות</span><span><b>${o.units.length}</b> יחידות הוראה</span>
    <span><b>${DAYS.reduce((s, d) => s + (+((o.days[d.date] || {}).data?.hours) || 0), 0)}</b> שעות בבית הספר</span></div>
    ${st.submitted_at ? `<div class="pf-sub">הוגש ב-${fmtTime(st.submitted_at)}</div>` : ''}
    ${commentBox('general')}
  </section>`;

  // תכנון מול ביצוע
  h += `<section><h2>1. תכנון מול ביצוע</h2><div class="tblwrap"><table class="pvb"><thead><tr><th>שיעור</th>${DAYS.map(d => `<th>${d.short} ${d.label}</th>`).join('')}</tr></thead><tbody>`;
  const ns = [...new Set(o.lessons.map(l => l.data.n))].sort((a, b) => a - b);
  for (const n of ns) {
    h += `<tr><th>${n}</th>` + DAYS.map(d => {
      const ls = o.lessons.filter(l => l.data.date === d.date && l.data.n === n);
      return `<td>${ls.map(l => `<div class="pvb-cell st-${l.data.status || 'none'}"><div><b>תכנון:</b> ${esc(l.data.cls)} ${esc(l.data.topic || '')}</div><div><b>ביצוע:</b> ${l.data.status ? esc(l.data.status === 'changed' ? (l.data.actual || statusLabel(l.data.status)) : statusLabel(l.data.status)) : '<span class="muted">לא מולא</span>'}</div>${filled(l.data.reason) ? `<div class="muted">סיבה: ${esc(l.data.reason)}</div>` : ''}</div>`).join('')}</td>`;
    }).join('') + '</tr>';
  }
  h += `</tbody></table></div></section>`;

  // יחידות הוראה
  h += `<section><h2>2. יחידות הוראה</h2>`;
  if (!o.units.length) h += `<p class="muted">עוד לא הוגדרו יחידות הוראה.</p>`;
  o.units.forEach((u, i) => {
    const ul = o.lessons.filter(l => l.data.unit === u.id);
    h += `<div class="card"><h3>יחידה ${i + 1}: ${esc(u.name)}</h3><div class="meta">${esc(u.cls || '')}${u.goal ? ' · מטרה: ' + esc(u.goal) : ''}</div>
      ${ul.length ? `<ol class="unit-lessons">${ul.map(l => `<li>${dayOf(l.data.date).name} ${dayOf(l.data.date).label}, שיעור ${l.data.n}, ${esc(l.data.cls)}: ${esc(l.data.topic || '')} ${l.data.plan ? `<a href="${esc(l.data.plan.url)}" target="_blank">מערך השיעור</a>` : ''}</li>`).join('')}</ol>` : ''}
      ${u.plan ? `<p><a href="${esc(u.plan.url)}" target="_blank">דף תכנון היחידה: ${esc(u.plan.name)}</a></p>` : ''}
      ${UNIT_QS.map(([k, q]) => filled((u.refl || {})[k]) ? `<div class="qa"><div class="q">${esc(q)}</div><div class="a">${nl(u.refl[k])}</div></div>` : '').join('')}
    </div>`;
  });
  h += commentBox('units') + `</section>`;

  // יומן ההצמדה
  h += `<section><h2>3. יומן ההצמדה: שיעורים, רפלקציות וסיכומי יום</h2>`;
  for (const d of activeDays) {
    const ls = o.lessons.filter(l => l.data.date === d.date), day = o.days[d.date];
    h += `<div class="pf-day"><h3>יום ${d.name} · ${d.label}.2027</h3>`;
    for (const l of ls) {
      const r = l.data.refl || {};
      h += `<div class="card lesson"><div class="lhead"><b>שיעור ${l.data.n}</b> ${esc([l.data.time, l.data.cls, l.data.teacher, (l.data.partners || []).length ? 'עם ' + l.data.partners.join(', ') : ''].filter(x => filled(x)).join(' · '))}<span class="pill st-${l.data.status || 'none'}">${esc(statusLabel(l.data.status) || 'לא מולא')}</span></div>
        ${filled(l.data.topic) ? `<div><b>נושא:</b> ${esc(l.data.topic)}</div>` : ''}
        ${l.data.status === 'changed' && filled(l.data.actual) ? `<div><b>מה התקיים בפועל:</b> ${esc(l.data.actual)}</div>` : ''}
        ${filled(l.data.reason) ? `<div><b>סיבה לשינוי:</b> ${esc(l.data.reason)}</div>` : ''}
        ${filled(l.data.instead) ? `<div><b>מה עשיתי במקום:</b> ${esc(l.data.instead)}</div>` : ''}
        ${l.data.plan ? `<div><a href="${esc(l.data.plan.url)}" target="_blank">מערך השיעור: ${esc(l.data.plan.name)}</a></div>` : ''}
        ${l.data.feel ? `<div><b>איך הרגשתי בשיעור:</b> ${'●'.repeat(l.data.feel)}${'○'.repeat(5 - l.data.feel)}</div>` : ''}
        ${LESSON_QS.map(([k, q]) => filled(r[k]) ? `<div class="qa"><div class="q">${esc(q)}</div><div class="a">${nl(r[k])}</div></div>` : '').join('')}
      </div>`;
    }
    if (day && dayHasContent(day)) {
      const dd = day.data;
      h += `<div class="card daysum"><h4>סיכום היום${filled(dd.title) ? ': ' + esc(dd.title) : ''}</h4>
        ${dd.hours ? `<div><b>שעות בבית הספר:</b> ${esc(dd.hours)}</div>` : ''}
        ${(dd.activities || []).length ? `<div><b>מה עוד עשיתי היום:</b> ${esc(dd.activities.join(' · '))}${filled(dd.activities_note) ? ' · ' + esc(dd.activities_note) : ''}</div>` : ''}
        ${(dd.answers || []).filter(a => a && filled(a.a)).map(a => `<div class="qa"><div class="q">${esc(a.q)}</div><div class="a">${nl(a.a)}</div></div>`).join('')}
        ${filled(dd.tomorrow) ? `<div class="qa"><div class="q">הנקודה שאני לוקח/ת איתי ליום הבא</div><div class="a">${nl(dd.tomorrow)}</div></div>` : ''}
      </div>`;
    }
    h += commentBox(d.date) + `</div>`;
  }
  h += `</section>`;

  // צפיות
  h += `<section><h2>4. דפי צפייה</h2><div class="tblwrap"><table class="obs-tbl"><thead><tr><th>תאריך</th><th>במי צפיתי</th><th>כיתה</th><th>נושא השיעור</th><th>הנושא שצפיתי בו</th><th>שיחת משוב</th></tr></thead><tbody>
    ${o.obs.map(x => `<tr><td>${dayOf(x.data.date).label}</td><td>${esc(x.data.observed || '')}</td><td>${esc(x.data.cls || '')}</td><td>${esc(x.data.topic || '')}</td><td>${esc(sheetOf(x.data.sheet).title)}</td><td>${x.data.talk ? '+' : '-'}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">עוד אין צפיות</td></tr>'}
    </tbody></table></div>`;
  o.obs.forEach(x => h += obsCard(x.data));
  if (filled(o.summary.obs_learn)) h += `<div class="card"><div class="qa"><div class="q">${esc(OBS_LEARN_Q)}</div><div class="a">${nl(o.summary.obs_learn)}</div></div></div>`;
  h += commentBox('obs') + `</section>`;

  // משובים שקיבלתי
  h += `<section><h2>5. משובים שקיבלתי מעמיתים</h2>`;
  h += o.received.length ? o.received.map(x => obsCard(x.data, x.observer)).join('') : `<p class="muted">כאן יופיעו דפי צפייה שעמיתים מילאו על השיעורים שלך.</p>`;
  h += `</section>`;

  // סיכום הצמדה
  h += `<section><h2>6. סיכום ההצמדה</h2><div class="card">${qs.map((q, i) => filled((o.summary.answers || [])[i]) ? `<div class="qa"><div class="q">${esc(q)}</div><div class="a">${nl(o.summary.answers[i])}</div></div>` : '').join('') || '<p class="muted">עוד לא נכתב.</p>'}</div>${commentBox('summary')}</section>`;
  return h;
}

function obsCard(d, observer) {
  const s = sheetOf(d.sheet);
  let h = `<div class="card obs"><div class="lhead"><b>${esc(s.title)}</b> · ${esc([observer ? 'צפה/תה: ' + observer : '', dayOf(d.date).name + ' ' + dayOf(d.date).label, observer ? '' : d.observed, d.cls, d.topic].filter(x => filled(x)).join(' · '))}</div>`;
  if (s.statements) h += `<table class="stmt"><thead><tr><th>ההיגד</th><th>דעתי</th><th>דוגמה</th></tr></thead><tbody>${s.statements.map((t, i) => { const v = (d.st || [])[i] || {}; return `<tr><td>${esc(t)}</td><td>${nl(v.op)}</td><td>${nl(v.ex)}</td></tr>`; }).join('')}</tbody></table>`;
  if (s.open) h += s.open.map(([k, q]) => filled((d.open || {})[k]) ? `<div class="qa"><div class="q">${esc(q)}</div><div class="a">${nl(d.open[k])}</div></div>` : '').join('');
  if (s.quotes) h += `<table class="stmt"><thead><tr><th>המשוב</th><th>סיווג</th><th>ההתנהגות בעקבותיו</th></tr></thead><tbody>${(d.quotes || []).filter(q => q && filled(q.text)).map(q => `<tr><td>${esc(q.text)}</td><td>${QUOTE_DIMS.map(([k]) => esc(q[k] || '')).filter(Boolean).join(' · ')}</td><td>${esc(q.after || '')}</td></tr>`).join('')}</tbody></table>`;
  if (filled(d.summary)) h += `<div class="qa"><div class="q">סיכום הצפייה</div><div class="a">${nl(d.summary)}</div></div>`;
  if (filled(d.to_peer)) h += `<div class="qa"><div class="q">המשוב שנתתי למלמד/ת</div><div class="a">${nl(d.to_peer)}</div></div>`;
  h += `<div class="muted">שיחת משוב עם המלמד/ת: ${d.talk ? 'התקיימה' : 'לא צוין'}</div></div>`;
  return h;
}
