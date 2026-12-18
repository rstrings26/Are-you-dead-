// Notification wording. {n} is what the reader calls the other person, {b} the message.
export const LANGS = ['roman', 'ur', 'en'];

const T = {
  remind: {
    roman: ['Zinda ho?', 'Ghar walon ko intezar hai. Bas ek tap.'],
    ur: ['زندہ ہو؟', 'گھر والوں کو انتظار ہے۔ بس ایک ٹیپ۔'],
    en: ['Still alive?', 'Your family is waiting. Just one tap.']
  },
  late: {
    roman: ['Time ho gaya, zinda ho?', 'Abhi tap karein, warna ghar walon ko khabar jayegi.'],
    ur: ['وقت ہو گیا، زندہ ہو؟', 'ابھی ٹیپ کریں، ورنہ گھر والوں کو خبر جائے گی۔'],
    en: ["Time's up. Still alive?", 'Tap now, or your family will be told.']
  },
  missed: {
    roman: ['{n} ne aaj tap nahi kiya', 'Shayad phone band ho. Ek dafa call kar ke pooch lein.'],
    ur: ['{n} نے آج ٹیپ نہیں کیا', 'شاید فون بند ہو۔ ایک دفعہ کال کر کے پوچھ لیں۔'],
    en: ["{n} hasn't tapped today", 'Their phone may be off. Please call and check on them.']
  },
  test: {
    roman: ['Test: {n} ne tap nahi kiya', 'Yeh sirf test hai. Asal alert aisa dikhega.'],
    ur: ['ٹیسٹ: {n} نے ٹیپ نہیں کیا', 'یہ صرف ٹیسٹ ہے۔ اصل الرٹ ایسا دکھے گا۔'],
    en: ["Test: {n} hasn't tapped", 'This is only a test. A real alert looks like this.']
  },
  back: {
    roman: ['{n} ne tap kar diya', 'Sab theek hai.'],
    ur: ['{n} نے ٹیپ کر دیا', 'سب ٹھیک ہے۔'],
    en: ['{n} just tapped', 'All is well.']
  },
  fine: {
    roman: ['{n} theek hain', 'Ghar mein kisi ki baat ho gayi hai.'],
    ur: ['{n} ٹھیک ہیں', 'گھر میں کسی کی بات ہو گئی ہے۔'],
    en: ['{n} is okay', 'Someone in the family has spoken to them.']
  },
  yaad: {
    roman: ['{n} ko aap ki yaad aayi', 'Aap bhi bata dein.'],
    ur: ['{n} کو آپ کی یاد آئی', 'آپ بھی بتا دیں۔'],
    en: ['{n} is thinking of you', 'Let them know you are too.']
  },
  ask: {
    roman: ['{n} ne kuch poocha hai', '{b}'],
    ur: ['{n} نے کچھ پوچھا ہے', '{b}'],
    en: ['{n} just asked you something', '{b}']
  },
  text: { roman: ['{n}', '{b}'], ur: ['{n}', '{b}'], en: ['{n}', '{b}'] },
  joined: {
    roman: ['{n} aa gaye', 'Ab aap dono ek doosre ki khabar rakh sakte hain.'],
    ur: ['{n} آ گئے', 'اب آپ دونوں ایک دوسرے کی خبر رکھ سکتے ہیں۔'],
    en: ['{n} has joined', 'You can now look out for each other.']
  },
  arrive: {
    roman: ['Ghar pohnch gaye?', 'Ek tap kar dein, warna 10 minute mein khabar jayegi.'],
    ur: ['گھر پہنچ گئے؟', 'ایک ٹیپ کر دیں، ورنہ 10 منٹ میں خبر جائے گی۔'],
    en: ['Home yet?', 'Tap once, or your family will be told in 10 minutes.']
  },
  astray: {
    roman: ['{n} abhi ghar nahi pohnche', 'Ek dafa call kar ke pooch lein.'],
    ur: ['{n} ابھی گھر نہیں پہنچے', 'ایک دفعہ کال کر کے پوچھ لیں۔'],
    en: ["{n} hasn't confirmed reaching home", 'Please call and check on them.']
  },
  home: {
    roman: ['{n} ghar pohnch gaye', 'Khair se.'],
    ur: ['{n} گھر پہنچ گئے', 'خیر سے۔'],
    en: ['{n} is home', 'Safe and sound.']
  }
};
const TAP = { roman: 'Haan, zinda hoon', ur: 'ہاں، زندہ ہوں', en: "Yes, I'm alive" };
const REPLY = { roman: 'Jawab likhein', ur: 'جواب لکھیں', en: 'Reply' };

export function note(key, lang, { n = '', b = '', from = '' } = {}) {
  const fill = s => s.replace('{n}', () => lang === 'ur' ? `\u2068${n}\u2069` : n).replace('{b}', () => [...b].slice(0, 160).join(''));
  const [title, body] = T[key][lang].map(fill);
  const self = ['remind', 'late'].includes(key);
  const chat = ['yaad', 'ask', 'text', 'joined'].includes(key);
  const alert = ['missed', 'test', 'astray'].includes(key);
  return {
    title, body, kind: key, lang, dir: lang === 'ur' ? 'rtl' : 'ltr',
    tag: self ? 'checkin' : chat ? key + from : 'care' + from,
    url: self ? '/#home' : key === 'arrive' ? '/#safar' : chat ? '/#chat/' + from : alert ? '/#alert/' + from : '/#family',
    actions: self ? [{ action: 'tap', title: TAP[lang] }] : chat && key !== 'joined' ? [{ action: 'open', title: REPLY[lang] }] : []
  };
}
