const technologyTerms = /\b(?:ai|api|app|apps|apple|asus|battery|bluetooth|camera|charging|chip|components?|computers?|computechs|cpu|dell|desktops?|devices?|displays?|driver|gaming|graphics|gpu|headsets?|hp|internet|keyboards?|latops?|laptops?|lenovo|macbooks?|memory|monitors?|mouse|network|nvidia|pc|processor|ram|router|screens?|software|ssd|storage|tablets?|tech|technology|thinkpad|usb|wifi|wi-fi|windows|workstation)\b|\b[a-z]{1,2}\d{2,4}[a-z]?\b|كمبيوتر|كومبيوتر|لابتوب|لاب توب|حاسوب|مكتبي|تقني|تكنولوجيا|معالج|ذاكر|رام|تخزين|كرت|شاش|ألعاب|العاب|كمبيوتركس|كمبيوتكس|بطاري|طابع|واي فاي|انترنت/i;
const creativeRequests = /\b(?:joke|poem|song|lyrics|fiction|story|recipe|horoscope|weather|politics|election)\b|نكتة|قصيدة|أغنية|اغنية|طقس|سياسة|وصفة/i;
const followUp = /^(?:and |what about |how about |is it |does it |which one |how much |why |compare them|tell me more|وماذا|طيب|هل|كم |لماذا|قارن|اشرح أكثر)/i;

export function isTechnologyQuestion(question: string, previousUserQuestions: string[] = []): boolean {
  const text = question.normalize("NFKC").trim();
  if (!text || creativeRequests.test(text)) return false;
  if (technologyTerms.test(text)) return true;
  return previousUserQuestions.some((previous) => technologyTerms.test(previous)) && followUp.test(text);
}

export function isGreeting(question: string): boolean {
  return /^(?:hi|hello|hey|good (?:morning|afternoon|evening)|مرحبا|مرحباً|اهلا|أهلا|السلام عليكم)[!؟?.،\s]*$/i.test(question.normalize("NFKC").trim());
}

export function isInventoryQuestion(question: string): boolean {
  return /\b(?:what (?:do you|have you) (?:have|got)|show me|do you have|have you got|what is (?:available|in stock)|what's (?:available|in stock))\b|\b(?:i need|i want|i'm looking for)\s+(?:(?:a|an|the|laptop|latop)\s+)*[a-z]{1,2}\d{2,4}[a-z]?\b|(?:شو|ماذا|ما) (?:عندكم|لديكم)|(?:عندكم|لديكم) (?:شو|ماذا|ما)|اعرض|ورجيني/i.test(question);
}

export function catalogSearchTerm(question: string): string | null {
  const normalized = question.normalize("NFKC").toLowerCase();
  const model = normalized.match(/\b[a-z]{1,2}\d{2,4}[a-z]?\b/i)?.[0];
  if (model) return model;
  const brand = normalized.match(/\b(?:asus|acer|apple|dell|hp|lenovo|msi|samsung|thinkpad|vivobook|macbook|latitude|inspiron|elitebook)\b/i)?.[0];
  if (brand) return brand;
  if (/\bgaming\b|ألعاب|العاب/i.test(normalized) && /\b(?:laptops?|notebooks?)\b|لابتوب|لاب توب/i.test(normalized)) return "gaming";
  if (/\b(?:latop|laptop|notebook|macbook)\b|لابتوب|لاب توب/i.test(normalized)) return "laptop";
  if (/\b(?:desktop|workstation|pc|computer)\b|كمبيوتر|كومبيوتر|مكتبي/i.test(normalized)) return "desktop";
  if (/\b(?:monitor|display|screen)\b|شاش/i.test(normalized)) return "monitor";
  if (/\b(?:graphics|gpu|nvidia)\b|كرت شاش/i.test(normalized)) return "graphics";
  if (/\b(?:printer|3d print)\b|طابع/i.test(normalized)) return "printer";
  return null;
}

export function wantsStoreProducts(question: string): boolean {
  return isInventoryQuestion(question) || /\b(?:buy|shop|recommend|suggest|find|which|best|price|cost|stock|available|budget|under|below|compare|looking for)\b|how much is (?:it|this)|رشح|اقترح|أفضل|افضل|سعر|أسعار|اسعار|متوفر|اشتري|شراء|قارن|ميزاني/i.test(question);
}
