// Every word in the app: [Roman Urdu, Urdu, English]. {n} is a person, {t} a time.
const W = {
  wTitle: ['Roz ek tap. Ghar walon ko tasalli.', 'روز ایک ٹیپ۔ گھر والوں کو تسلی۔', 'One tap a day. Peace of mind at home.'],
  wSub: ['Tap miss hua to unhein khabar mil jayegi.', 'ٹیپ رہ گیا تو انہیں خبر مل جائے گی۔', 'Miss it, and they will be told.'],
  start: ['Shuru karein', 'شروع کریں', 'Get started'],
  haveCode: ['Mere paas code hai', 'میرے پاس کوڈ ہے', 'I have a code'],
  language: ['Zubaan', 'زبان', 'Language'],

  codeTitle: ['Code likhein', 'کوڈ لکھیں', 'Enter your code'],
  codeSub: ['Invite ka code, ya apne doosre phone ka code.', 'دعوت کا کوڈ، یا اپنے دوسرے فون کا کوڈ۔', 'An invite code, or the code from your other phone.'],
  code: ['Code', 'کوڈ', 'Code'],
  next: ['Aage', 'آگے', 'Continue'],

  setupTitle: ['Apne baare mein batayein', 'اپنے بارے میں بتائیں', 'About you'],
  invitedBy: ['{n} ne aap ko bulaya hai', '{n} نے آپ کو بلایا ہے', '{n} invited you'],
  yourName: ['Aap ka naam', 'آپ کا نام', 'Your name'],
  yourPhone: ['Phone number (zaroori nahi)', 'فون نمبر (ضروری نہیں)', 'Phone number (optional)'],
  phoneWhy: ['Sirf ghar walon ko dikhega, taake woh call kar sakein.', 'صرف گھر والوں کو دکھے گا، تاکہ وہ کال کر سکیں۔', 'Only your family sees it, so they can call you.'],
  callThem: ['Aap {n} ko kya kehte hain?', 'آپ {n} کو کیا کہتے ہیں؟', 'What do you call {n}?'],
  byWhen: ['Roz kis time tak tap karna hai?', 'روز کس وقت تک ٹیپ کرنا ہے؟', 'Tap by what time each day?'],
  watchOnly: ['Mujhe sirf ghar walon ki khabar rakhni hai', 'مجھے صرف گھر والوں کی خبر رکھنی ہے', 'I only want to look out for others'],

  inviteTitle: ['Kis ko khabar karein?', 'کس کو خبر کریں؟', 'Who should we tell?'],
  inviteSub: ['Unhein sirf ek dafa link jayega. Phir sari baatein yahin, isi app mein.', 'انہیں صرف ایک دفعہ لنک جائے گا۔ پھر ساری باتیں یہیں، اسی ایپ میں۔', 'Send them one link, once. After that, everything happens right here.'],
  theyAre: ['Aap unhein kya kehte hain?', 'آپ انہیں کیا کہتے ہیں؟', 'What do you call them?'],
  eg: ['Ammi', 'امی', 'Mum'],
  makeLink: ['Link banayein', 'لنک بنائیں', 'Make a link'],
  laterBtn: ['Baad mein', 'بعد میں', 'Later'],
  linkReady: ['{n} ke liye link tayyar hai', '{n} کے لیے لنک تیار ہے', 'The link for {n} is ready'],
  linkSub: ['Ek hi dafa chalega, 7 din tak.', 'ایک ہی دفعہ چلے گا، 7 دن تک۔', 'Works once, for 7 days.'],
  share: ['Link bhejein', 'لنک بھیجیں', 'Send link'],
  copy: ['Copy karein', 'کاپی کریں', 'Copy'],
  copied: ['Copy ho gaya', 'کاپی ہو گیا', 'Copied'],
  shareText: ['{n} aap ko Zinda Ho? par bula rahe hain. Roz ek tap, aur ghar walon ko tasalli.', '{n} آپ کو زندہ ہو؟ پر بلا رہے ہیں۔ روز ایک ٹیپ، اور گھر والوں کو تسلی۔', '{n} wants you on Zinda Ho? One tap a day, and family knows you are okay.'],

  tabHome: ['Aaj', 'آج', 'Today'],
  tabFamily: ['Ghar wale', 'گھر والے', 'Family'],
  tabTrip: ['Safar', 'سفر', 'Travel'],
  days: ['{t} din', '{t} دن', '{t} days'],
  day: ['1 din', '1 دن', '1 day'],
  okay: ['Main theek hoon', 'میں ٹھیک ہوں', "I'm okay"],
  editSay: ['Message badlein', 'پیغام بدلیں', 'Change message'],
  sayTitle: ['Apna message likhein', 'اپنا پیغام لکھیں', 'Write your message'],
  saySub: ['Yeh button par aur tap ke baad ghar walon ko dikhega.', 'یہ بٹن پر اور ٹیپ کے بعد گھر والوں کو دکھے گا۔', 'It shows on your button, and to your family once you tap.'],
  sayIdeas: ['Main theek hoon|Sab khairiyat hai|Ghar par hoon|Kaam par hoon', 'میں ٹھیک ہوں|سب خیریت ہے|گھر پر ہوں|کام پر ہوں', "I'm okay|All good here|I'm at home|I'm at work"],
  waits: ['{n} ko intezar hai.', '{n} کو انتظار ہے۔', '{n} is waiting.'],
  relieved: ['{n} ko tasalli ho gayi.', '{n} کو تسلی ہو گئی۔', '{n} can relax now.'],
  worried: ['{n} ko fikar ho rahi hai.', '{n} کو فکر ہو رہی ہے۔', '{n} is getting worried.'],
  waitsNone: ['Bas ek tap.', 'بس ایک ٹیپ۔', 'Just one tap.'],
  relievedNone: ['Aaj ka kaam ho gaya.', 'آج کا کام ہو گیا۔', 'Done for today.'],
  worriedNone: ['Time guzar gaya.', 'وقت گزر گیا۔', 'You missed your time.'],
  tapBy: ['{t} tak tap karein', '{t} تک ٹیپ کریں', 'Tap by {t}'],
  tapAny: ['Jab dil chahe tap karein', 'جب دل چاہے ٹیپ کریں', 'Tap whenever you like'],
  tappedAt: ['{t} par tap hua', '{t} پر ٹیپ ہوا', 'Tapped {t}'],
  toldIn: ['{t} minute mein ghar walon ko khabar jayegi', '{t} منٹ میں گھر والوں کو خبر جائے گی', 'Your family will be told in {t} min'],
  told: ['Ghar walon ko khabar mil chuki hai', 'گھر والوں کو خبر مل چکی ہے', 'Your family has been told'],
  noOneTold: ['Abhi koi nahi jisay khabar ho. Kisi ko bulayein.', 'ابھی کوئی نہیں جسے خبر ہو۔ کسی کو بلائیں۔', 'There is no one to tell yet. Invite someone.'],
  testLeft: ['Test: {t} second baaki, tap na karein', 'ٹیسٹ: {t} سیکنڈ باقی، ٹیپ نہ کریں', "Test: {t} seconds left, don't tap"],
  already: ['Aaj ka tap ho chuka hai', 'آج کا ٹیپ ہو چکا ہے', "You've already tapped today"],
  today: ['Aaj {t}', 'آج {t}', 'today {t}'],
  tomorrow: ['Kal {t}', 'کل {t}', 'tomorrow {t}'],
  yesterday: ['Kal {t}', 'کل {t}', 'yesterday {t}'],

  hintPush: ['Notifications on karein, taake yaad dilaya ja sake.', 'نوٹیفکیشن آن کریں، تاکہ یاد دلایا جا سکے۔', 'Turn on notifications so we can remind you.'],
  hintInstall: ['App ko home screen par rakh lein.', 'ایپ کو ہوم اسکرین پر رکھ لیں۔', 'Keep the app on your home screen.'],
  hintFamily: ['Abhi koi nahi jisay khabar ho.', 'ابھی کوئی نہیں جسے خبر ہو۔', 'There is no one to tell yet.'],
  turnOn: ['On karein', 'آن کریں', 'Turn on'],
  add: ['Add karein', 'شامل کریں', 'Add'],
  invite: ['Bulayein', 'بلائیں', 'Invite'],
  close: ['Band karein', 'بند کریں', 'Close'],
  pushOn: ['Notifications on ho gaye', 'نوٹیفکیشن آن ہو گئے', 'Notifications are on'],
  pushBlocked: ['Notifications band hain. Phone ki settings mein is site ko ijazat dein.', 'نوٹیفکیشن بند ہیں۔ فون کی سیٹنگز میں اس سائٹ کو اجازت دیں۔', 'Notifications are blocked. Allow them for this site in your phone settings.'],
  pushNo: ['Is browser mein notifications nahi chalte.', 'اس براؤزر میں نوٹیفکیشن نہیں چلتے۔', "This browser can't show notifications."],

  inviteMore: ['Kisi aur ko bulayein', 'کسی اور کو بلائیں', 'Invite someone'],
  familyNone: ['Abhi yahan koi nahi. Kisi apne ko bulayein, phir aap dono ek doosre ki khabar rakh sakte hain.', 'ابھی یہاں کوئی نہیں۔ کسی اپنے کو بلائیں، پھر آپ دونوں ایک دوسرے کی خبر رکھ سکتے ہیں۔', 'No one here yet. Invite someone close, and you can look out for each other.'],
  pushOff: ['In ke notifications band hain, alert sirf app kholne par dikhega: {n}', 'ان کے نوٹیفکیشن بند ہیں، الرٹ صرف ایپ کھولنے پر دکھے گا: {n}', 'Notifications are off for: {n}. They will see an alert only when they open the app.'],
  okayAt: ['Theek hain, {t}', 'ٹھیک ہیں، {t}', 'Okay, {t}'],
  lastAt: ['Aakhri tap: {t}', 'آخری ٹیپ: {t}', 'Last tap: {t}'],
  never: ['Abhi tak tap nahi kiya', 'ابھی تک ٹیپ نہیں کیا', 'No tap yet'],
  watching: ['Sirf khabar rakh rahe hain', 'صرف خبر رکھ رہے ہیں', 'Looking out for you'],
  silent: ['Aaj tap nahi kiya', 'آج ٹیپ نہیں کیا', "Hasn't tapped today"],
  silentTest: ['Test alert', 'ٹیسٹ الرٹ', 'Test alert'],
  notHome: ['Abhi ghar nahi pohnche', 'ابھی گھر نہیں پہنچے', 'Not home yet'],
  onTrip: ['Safar mein, {t} tak', 'سفر میں، {t} تک', 'Travelling, home by {t}'],
  look: ['Dekhein', 'دیکھیں', 'View'],
  you: ['Aap: {t}', 'آپ: {t}', 'You: {t}'],

  yaadBtn: ['Yaad aayi', 'یاد آئی', 'Miss you'],
  yaadMsg: ['Aap ki yaad aa rahi hai', 'آپ کی یاد آ رہی ہے', 'Thinking of you'],
  askOkay: ['Theek ho?', 'ٹھیک ہو؟', 'You okay?'],
  askFood: ['Khana khaya?', 'کھانا کھایا؟', 'Eaten yet?'],
  write: ['Kuch likhein', 'کچھ لکھیں', 'Write something'],
  send: ['Bhejein', 'بھیجیں', 'Send'],
  back: ['Wapis', 'واپس', 'Back'],
  chatNone: ['Pehla paigham bhejein.', 'پہلا پیغام بھیجیں۔', 'Send the first message.'],
  removeP: ['{n} ko hata dein', '{n} کو ہٹا دیں', 'Remove {n}'],
  removeSure: ['{n} ko hata dein? Aap dono ki chat mit jayegi, aur koi alert nahi jayega.', '{n} کو ہٹا دیں؟ آپ دونوں کی چیٹ مٹ جائے گی، اور کوئی الرٹ نہیں جائے گا۔', 'Remove {n}? Your chat will be deleted, and neither of you will get alerts.'],
  remove: ['Hata dein', 'ہٹا دیں', 'Remove'],

  tripQ: ['Kab tak ghar pohnchna hai?', 'کب تک گھر پہنچنا ہے؟', 'When will you be home?'],
  tripSub: ['Us time tak tap na hua to ghar walon ko khabar jayegi.', 'اس وقت تک ٹیپ نہ ہوا تو گھر والوں کو خبر جائے گی۔', "If you don't tap by then, your family will be told."],
  tripOn: ['Khair se jayein.', 'خیر سے جائیں۔', 'Have a safe trip.'],
  tripLate: ['Ghar pohnch gaye?', 'گھر پہنچ گئے؟', 'Home yet?'],
  tripLateSub: ['Ek tap kar dein, warna ghar walon ko khabar jayegi.', 'ایک ٹیپ کر دیں، ورنہ گھر والوں کو خبر جائے گی۔', 'Tap below, or your family will be told.'],
  tripGo: ['Safar shuru', 'سفر شروع', 'Start trip'],
  tripDone: ['Ghar pohnch gaye', 'گھر پہنچ گئے', "I'm home"],
  tripThanks: ['Ghar walon ko bata diya', 'گھر والوں کو بتا دیا', 'Your family knows you are home'],
  shareLoc: ['Meri location saath rakhein', 'میری لوکیشن ساتھ رکھیں', 'Keep my location with this trip'],
  locWhy: ['Ghar walon ko sirf tab dikhegi jab aap time par na pohnchein. App khuli ho to hi update hoti hai.', 'گھر والوں کو صرف تب دکھے گی جب آپ وقت پر نہ پہنچیں۔ ایپ کھلی ہو تو ہی اپڈیٹ ہوتی ہے۔', 'Family sees it only if you are late. It updates only while the app is open.'],
  locNo: ['Location nahi mili. Safar us ke baghair chal raha hai.', 'لوکیشن نہیں ملی۔ سفر اس کے بغیر چل رہا ہے۔', "Couldn't get your location. The trip continues without it."],
  less: ['30 minute kam', '30 منٹ کم', '30 minutes earlier'],
  more: ['30 minute zyada', '30 منٹ زیادہ', '30 minutes later'],

  alertMiss: ['{n} ne aaj tap nahi kiya.', '{n} نے آج ٹیپ نہیں کیا۔', "{n} hasn't tapped today."],
  alertTrip: ['{n} abhi ghar nahi pohnche.', '{n} ابھی گھر نہیں پہنچے۔', "{n} isn't home yet."],
  alertTest: ['Yeh test hai. {n} theek hain.', 'یہ ٹیسٹ ہے۔ {n} ٹھیک ہیں۔', 'This is a test. {n} is fine.'],
  alertSub: ['Shayad phone band ho. Ek dafa call kar ke pooch lein.', 'شاید فون بند ہو۔ ایک دفعہ کال کر کے پوچھ لیں۔', 'Their phone may be off. Please call and check on them.'],
  lastTap: ['Aakhri tap', 'آخری ٹیپ', 'Last tap'],
  dueWas: ['Time tha', 'وقت تھا', 'Was due'],
  lastPlace: ['Aakhri location', 'آخری لوکیشن', 'Last location'],
  map: ['Map kholein', 'نقشہ کھولیں', 'Open map'],
  call: ['{n} ko call karein', '{n} کو کال کریں', 'Call {n}'],
  askNow: ['{n} se poochein', '{n} سے پوچھیں', 'Message {n}'],
  spoke: ['Baat ho gayi, sab theek hai', 'بات ہو گئی، سب ٹھیک ہے', "We've spoken, all is well"],
  helpline: ['Koi khatra ho to 15 ya 1122 par call karein.', 'کوئی خطرہ ہو تو 15 یا 1122 پر کال کریں۔', 'In danger? Call 15 or 1122.'],

  settings: ['Settings', 'سیٹنگز', 'Settings'],
  save: ['Save karein', 'محفوظ کریں', 'Save'],
  saved: ['Save ho gaya', 'محفوظ ہو گیا', 'Saved'],
  notifs: ['Notifications', 'نوٹیفکیشن', 'Notifications'],
  isOn: ['On', 'آن', 'On'],
  test: ['2 minute ka test', '2 منٹ کا ٹیسٹ', 'Two-minute test'],
  testSub: ['Tap na karein, aur dekhein ke ghar walon ko alert kaise jata hai.', 'ٹیپ نہ کریں، اور دیکھیں کہ گھر والوں کو الرٹ کیسے جاتا ہے۔', "Don't tap, and see the alert your family gets."],
  testStart: ['Test shuru', 'ٹیسٹ شروع', 'Start test'],
  alone: ['Pehle kisi ko bulayein', 'پہلے کسی کو بلائیں', 'Invite someone first'],
  install: ['Home screen par rakhein', 'ہوم اسکرین پر رکھیں', 'Add to Home Screen'],
  ios1: ['Neeche Share ka button dabayein', 'نیچے شیئر کا بٹن دبائیں', 'Tap the Share button'],
  ios2: ['"Add to Home Screen" chunein', '"Add to Home Screen" چنیں', 'Choose "Add to Home Screen"'],
  ios3: ['Naye icon se app kholein aur yeh code likhein:', 'نئے آئیکن سے ایپ کھولیں اور یہ کوڈ لکھیں:', 'Open the app from its new icon and enter this code:'],
  menu1: ['Browser ka menu kholein', 'براؤزر کا مینو کھولیں', 'Open the browser menu'],
  menu2: ['"Install app" ya "Add to Home screen" chunein', '"Install app" یا "Add to Home screen" چنیں', 'Choose "Install app" or "Add to Home screen"'],
  move: ['Doosre phone par kholein', 'دوسرے فون پر کھولیں', 'Open on another phone'],
  moveSub: ['Doosre phone par "Mere paas code hai" dabayein aur yeh likhein. 10 minute tak chalega. Kisi ko na dein.', 'دوسرے فون پر "میرے پاس کوڈ ہے" دبائیں اور یہ لکھیں۔ 10 منٹ تک چلے گا۔ کسی کو نہ دیں۔', 'On the other phone choose "I have a code" and enter this. It lasts 10 minutes. Don\'t share it.'],
  del: ['Account mita dein', 'اکاؤنٹ مٹا دیں', 'Delete account'],
  delSure: ['Account mita dein? Aap ka naam, chat aur streak hamesha ke liye mit jayenge, aur ghar walon ko koi alert nahi jayega.', 'اکاؤنٹ مٹا دیں؟ آپ کا نام، چیٹ اور سلسلہ ہمیشہ کے لیے مٹ جائیں گے، اور گھر والوں کو کوئی الرٹ نہیں جائے گا۔', 'Delete your account? Your name, chats and streak are gone for good, and your family will get no alerts.'],
  cancel: ['Rehne dein', 'رہنے دیں', 'Cancel'],
  notice: ['Zinda Ho? emergency service nahi hai.', 'زندہ ہو؟ ایمرجنسی سروس نہیں ہے۔', 'Zinda Ho? is not an emergency service.'],

  eNet: ['Internet nahi mil raha. Dobara koshish karein.', 'انٹرنیٹ نہیں مل رہا۔ دوبارہ کوشش کریں۔', 'No internet. Please try again.'],
  eTap: ['Internet nahi hai, tap abhi nahi pohncha. Net aate hi bhej denge, app khuli rakhein.', 'انٹرنیٹ نہیں ہے، ٹیپ ابھی نہیں پہنچا۔ نیٹ آتے ہی بھیج دیں گے، ایپ کھلی رکھیں۔', "No internet, so your tap hasn't gone through. Keep the app open and we'll send it."],
  e_code: ['Yeh code nahi chal raha. Naya mangwa lein.', 'یہ کوڈ نہیں چل رہا۔ نیا منگوا لیں۔', "That code doesn't work. Ask for a new one."],
  e_slow: ['Thora aahista. Ek minute baad koshish karein.', 'تھوڑا آہستہ۔ ایک منٹ بعد کوشش کریں۔', 'Slow down a little. Try again in a minute.'],
  e_text: ['Yahan kuch likhein', 'یہاں کچھ لکھیں', 'Please write something here'],
  e_phone: ['Phone number theek nahi lag raha', 'فون نمبر ٹھیک نہیں لگ رہا', "That phone number doesn't look right"],
  e_time: ['Yeh time nahi chalega', 'یہ وقت نہیں چلے گا', "That time won't work"],
  e_server: ['Kuch masla ho gaya. Dobara koshish karein.', 'کچھ مسئلہ ہو گیا۔ دوبارہ کوشش کریں۔', 'Something went wrong. Please try again.']
};

export const LANGS = { roman: 'Roman Urdu', ur: 'اردو', en: 'English' };
const order = Object.keys(LANGS);
const guess = /^ur/i.test(navigator.language) ? 'ur' : /^en-(US|GB|CA|AU)/i.test(navigator.language) ? 'en' : 'roman';
export let lang = LANGS[localStorage.lang] ? localStorage.lang : guess;

export function t(key, vars = {}) {
  const s = W[key]?.[order.indexOf(lang)] ?? key;
  // In Urdu, names and times are isolated so English ones don't shuffle the sentence.
  return s.replace(/\{(\w)\}/g, (_, k) => lang === 'ur' ? `\u2068${vars[k] ?? ''}\u2069` : vars[k] ?? '');
}
export function setLang(l) {
  if (LANGS[l]) lang = localStorage.lang = l;
  const root = document.documentElement;
  root.lang = lang === 'roman' ? 'ur-Latn' : lang;
  root.dir = lang === 'ur' ? 'rtl' : 'ltr';
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll('[data-tl]')) e.setAttribute('aria-label', t(e.dataset.tl));
  for (const e of document.querySelectorAll('[data-tp]')) e.placeholder = t(e.dataset.tp);
  for (const e of document.querySelectorAll('[data-lang]')) e.setAttribute('aria-pressed', e.dataset.lang === lang);
}

const locale = () => lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-US';
export const clock = ts => new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit', hour12: true }).format(ts).replace(/^.*$/, s => lang === 'ur' ? `\u2066${s}\u2069` : s);
export const minutes = m => clock(new Date(2026, 0, 1, Math.floor(m / 60), m % 60));
export function when(ts) {
  const day = d => new Date(d).setHours(0, 0, 0, 0), gap = Math.round((day(ts) - day(Date.now())) / 86400000);
  const key = { 0: 'today', 1: 'tomorrow', '-1': 'yesterday' }[gap];
  if (key) return t(key, { t: clock(ts) });
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(ts) + ', ' + clock(ts);
}
