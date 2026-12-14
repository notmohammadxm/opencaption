export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  speechRecognition: 'candidate' | 'unverified';
  textTranslation: 'candidate' | 'unverified';
  localSpeech: 'system-dependent' | 'unverified';
}

// UI coverage metadata only; full ASR + MT + offline TTS support is not yet validated.
const names: Array<[string, string, string]> = [
  ['en','English','English'],['es','Spanish','Español'],['fr','French','Français'],['de','German','Deutsch'],
  ['pt-BR','Portuguese (Brazil)','Português (Brasil)'],['ja','Japanese','日本語'],['ko','Korean','한국어'],['zh','Chinese (Simplified)','简体中文'],
  ['zh-TW','Chinese (Traditional)','繁體中文'],['hi','Hindi','हिन्दी'],['ar','Arabic','العربية'],['ar-EG','Arabic (Egyptian)','العربية المصرية'],['it','Italian','Italiano'],
  ['nl','Dutch','Nederlands'],['tr','Turkish','Türkçe'],['vi','Vietnamese','Tiếng Việt'],['pl','Polish','Polski'],
  ['fa','Persian','فارسی'],['af','Afrikaans','Afrikaans'],['ak','Akan','Akan'],['sq','Albanian','Shqip'],
  ['am','Amharic','አማርኛ'],['hy','Armenian','Հայերեն'],['az','Azerbaijani','Azərbaycan'],['eu','Basque','Euskara'],
  ['be','Belarusian','Беларуская'],['bn','Bengali','বাংলা'],['bg','Bulgarian','Български'],['my','Burmese','မြန်မာ'],
  ['ca','Catalan','Català'],['hr','Croatian','Hrvatski'],['cs','Czech','Čeština'],['da','Danish','Dansk'],
  ['et','Estonian','Eesti'],['fil','Filipino','Filipino'],['fi','Finnish','Suomi'],['gl','Galician','Galego'],
  ['ka','Georgian','ქართული'],['el','Greek','Ελληνικά'],['gu','Gujarati','ગુજરાતી'],['ha','Hausa','Hausa'],
  ['he','Hebrew','עברית'],['hu','Hungarian','Magyar'],['is','Icelandic','Íslenska'],['id','Indonesian','Bahasa Indonesia'],
  ['jv','Javanese','Basa Jawa'],['kn','Kannada','ಕನ್ನಡ'],['kk','Kazakh','Қазақша'],['km','Khmer','ខ្មែរ'],
  ['rw','Kinyarwanda','Ikinyarwanda'],['lo','Lao','ລາວ'],['lv','Latvian','Latviešu'],['lt','Lithuanian','Lietuvių'],
  ['mk','Macedonian','Македонски'],['ms','Malay','Bahasa Melayu'],['ml','Malayalam','മലയാളം'],['mr','Marathi','मराठी'],
  ['mn','Mongolian','Монгол'],['ne','Nepali','नेपाली'],['no','Norwegian','Norsk'],['pt-PT','Portuguese (Portugal)','Português (Portugal)'],['pa','Punjabi','ਪੰਜਾਬੀ'],
  ['ro','Romanian','Română'],['ru','Russian','Русский'],['sr','Serbian','Српски'],['sd','Sindhi','سنڌي'],
  ['si','Sinhala','සිංහල'],['sk','Slovak','Slovenčina'],['sl','Slovenian','Slovenščina'],['su','Sundanese','Basa Sunda'],
  ['sw','Swahili','Kiswahili'],['sv','Swedish','Svenska'],['ta','Tamil','தமிழ்'],['te','Telugu','తెలుగు'],
  ['th','Thai','ไทย'],['uk','Ukrainian','Українська'],['ur','Urdu','اردو'],['uz','Uzbek','Oʻzbek'],['zu','Zulu','isiZulu'],
];

export const LANGUAGES: LanguageOption[] = names.map(([code, name, nativeName]) => ({
  code, name, nativeName, speechRecognition: 'unverified',
  textTranslation: 'candidate', localSpeech: 'system-dependent',
}));