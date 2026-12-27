import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type AppLanguage = 'en' | 'bn';

const translations: Record<string, string> = {
  'Home':'হোম','Overview':'সারসংক্ষেপ','Stores':'স্টোরসমূহ','Products':'পণ্যসমূহ','Supply':'সরবরাহ','Payments':'পেমেন্ট','Correction Requests':'সংশোধনের অনুরোধ','Direct Sales':'সরাসরি বিক্রয়','Reports':'রিপোর্ট','Settings':'সেটিংস','History':'ইতিহাস','Corrections':'সংশোধন','Alerts':'নোটিফিকেশন','Profile':'প্রোফাইল',
  'Sign Out':'সাইন আউট','Admin Console':'অ্যাডমিন প্যানেল','GypCraft Admin':'GypCraft অ্যাডমিন','Appearance':'চেহারা','Light mode':'লাইট মোড','Dark mode':'ডার্ক মোড','App Lock':'অ্যাপ লক','App Lock is On':'অ্যাপ লক চালু আছে','App Lock is Off':'অ্যাপ লক বন্ধ আছে','Enable App Lock':'অ্যাপ লক চালু করুন','Disable App Lock':'অ্যাপ লক বন্ধ করুন','Change PIN':'পিন পরিবর্তন','Current PIN':'বর্তমান পিন','New PIN':'নতুন পিন','New 6-digit PIN':'নতুন ৬ সংখ্যার পিন','Confirm new PIN':'নতুন পিন নিশ্চিত করুন','Admin account':'অ্যাডমিন অ্যাকাউন্ট','Signed in as':'লগইন করা হয়েছে','Access role':'অ্যাক্সেসের ধরন',
  'Language':'ভাষা','App language':'অ্যাপের ভাষা','English':'English','Bangla':'বাংলা','বাংলা':'বাংলা','English (United States)':'English',
  'Quick actions':'দ্রুত কাজ','Store metrics':'স্টোরের পরিসংখ্যান','Store Profile':'স্টোর প্রোফাইল','Store Name':'স্টোরের নাম','Owner Name':'মালিকের নাম','Phone Number':'ফোন নম্বর','Store Address':'স্টোরের ঠিকানা','Save Profile':'প্রোফাইল সংরক্ষণ','Payment Arrangement':'পেমেন্টের নিয়ম','Managed by GypCraft':'GypCraft দ্বারা পরিচালিত','Outstanding due:':'বকেয়া:','Advance balance:':'অগ্রিম ব্যালেন্স:',
  '6-Digit App PIN':'৬ সংখ্যার অ্যাপ পিন','Active':'সক্রিয়','Off':'বন্ধ','Set 6-Digit PIN':'৬ সংখ্যার পিন সেট করুন','Confirm PIN':'পিন নিশ্চিত করুন','Update PIN':'পিন আপডেট','Enable 6-Digit PIN':'৬ সংখ্যার পিন চালু','Lock App Now':'এখনই অ্যাপ লক করুন','Disable PIN':'পিন বন্ধ করুন','Install App':'অ্যাপ ইনস্টল','Reset Demo Sample Data':'ডেমো ডেটা রিসেট','Exit Demo Preview':'ডেমো থেকে বের হন',
  'Quick Shop':'দ্রুত কেনাকাটা','Sell':'বিক্রি','Record Sale':'বিক্রয় রেকর্ড','Damage':'ক্ষতি','Record Damage':'ক্ষতি রেকর্ড','Request Correction':'সংশোধনের অনুরোধ করুন','Pending':'অপেক্ষমাণ','Approved':'অনুমোদিত','Rejected':'প্রত্যাখ্যাত','Reason':'কারণ','Submit Request':'অনুরোধ জমা দিন','Cancel':'বাতিল','Save':'সংরক্ষণ','Close':'বন্ধ','Search':'খুঁজুন','Date':'তারিখ','Status':'অবস্থা','Quantity':'পরিমাণ','Product':'পণ্য','Store':'স্টোর','Total':'মোট','Amount':'পরিমাণ','Price':'দাম','Unit Price':'একক মূল্য','Current Stock':'বর্তমান স্টক','Available Stock':'মজুত আছে','No records found.':'কোনো তথ্য পাওয়া যায়নি।','No notifications yet.':'এখনো কোনো নোটিফিকেশন নেই।','No history found.':'কোনো ইতিহাস পাওয়া যায়নি।',
  'Walk-in customer':'সরাসরি ক্রেতা','Delivery or receipt note':'ডেলিভারি বা রসিদের নোট','Payment reference':'পেমেন্ট রেফারেন্স','Note (optional)':'নোট (ঐচ্ছিক)','Payment note':'পেমেন্ট নোট','Search payment history':'পেমেন্টের ইতিহাস খুঁজুন','Search store owners':'স্টোর মালিক খুঁজুন','Search store name, owner, email or phone':'স্টোরের নাম, মালিক, ইমেইল বা ফোন দিয়ে খুঁজুন','No registered stores':'কোনো নিবন্ধিত স্টোর নেই','No products in catalog':'ক্যাটালগে কোনো পণ্য নেই','Confirm New Supply':'নতুন সরবরাহ নিশ্চিত করুন','Supply Management':'সরবরাহ ব্যবস্থাপনা','Confirm Supply':'সরবরাহ নিশ্চিত করুন','Supply History':'সরবরাহের ইতিহাস','Store Inventory':'স্টোরের মজুত','Restock Orders':'পুনরায় মজুতের অর্ডার','Deduct from catalog stock':'ক্যাটালগের স্টক থেকে বাদ দিন','Quantity (Units)':'পরিমাণ (একক)','Total Value':'মোট মূল্য','No supply entries recorded yet.':'এখনো কোনো সরবরাহ রেকর্ড নেই।',
  'No store inventory records yet.':'এখনো কোনো স্টোরের মজুত রেকর্ড নেই।','No WhatsApp restock requests logged yet.':'এখনো কোনো WhatsApp রিস্টক অনুরোধ নেই।','Draft':'খসড়া','Confirmed':'নিশ্চিত','Dispatched':'পাঠানো হয়েছে','Cancelled':'বাতিল','Date & time':'তারিখ ও সময়','Customer':'ক্রেতা','Method':'পদ্ধতি','Reference':'রেফারেন্স','Review note':'পর্যালোচনার নোট','Approve':'অনুমোদন','Reject':'প্রত্যাখ্যান','Add review note…':'পর্যালোচনার নোট লিখুন…',
  'Enter your password':'পাসওয়ার্ড লিখুন','Your full name':'আপনার পুরো নাম','At least 6 characters':'কমপক্ষে ৬টি অক্ষর','Enter a valid phone number.':'সঠিক ফোন নম্বর লিখুন।','Store name must be at least 2 characters.':'স্টোরের নাম কমপক্ষে ২ অক্ষরের হতে হবে।','Enter your store address.':'স্টোরের ঠিকানা লিখুন।','Save Profile':'প্রোফাইল সংরক্ষণ','Order message prepared. Please send it on WhatsApp.':'অর্ডারের বার্তা তৈরি হয়েছে। WhatsApp-এ পাঠান।',
  'Online':'অনলাইন','Offline':'অফলাইন','You are offline. Changes may not sync until you reconnect.':'আপনি অফলাইনে আছেন। ইন্টারনেটে যুক্ত হলে পরিবর্তন সিঙ্ক হবে।','Install this app':'এই অ্যাপ ইনস্টল করুন','Update available':'আপডেট পাওয়া যাচ্ছে','Refresh':'রিফ্রেশ','Loading…':'লোড হচ্ছে…','Loading':'লোড হচ্ছে','Retry':'আবার চেষ্টা করুন','Back':'ফিরে যান','Next':'পরবর্তী','Previous':'আগের','Confirm':'নিশ্চিত করুন','Delete':'মুছুন','Edit':'সম্পাদনা','View':'দেখুন','Details':'বিস্তারিত','All':'সব','Today':'আজ','This month':'এই মাস','Total Sales':'মোট বিক্রি','Total Stock':'মোট স্টক','Total Sold':'মোট বিক্রি হয়েছে','Total Damaged':'মোট ক্ষতি','Due':'বকেয়া','Advance':'অগ্রিম'
};

const LanguageContext = createContext<{language:AppLanguage;setLanguage:(language:AppLanguage)=>void}>({language:'en',setLanguage:()=>{}});
const textNodeOriginals = new WeakMap<Text,string>();
const attrOriginals = new WeakMap<Element,Record<string,string>>();

function translateDom(root: ParentNode, language: AppLanguage) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  nodes.forEach(node => {
    const original = textNodeOriginals.get(node) ?? node.nodeValue ?? '';
    textNodeOriginals.set(node, original);
    const trimmed = original.trim();
    if (!trimmed) return;
    const translated = language === 'bn' ? (translations[trimmed] ?? trimmed) : original;
    if (node.nodeValue !== translated) node.nodeValue = translated;
  });
  if (root instanceof Element || root instanceof Document) {
    const elements = root instanceof Element ? [root, ...Array.from(root.querySelectorAll('*'))] : Array.from(root.querySelectorAll('*'));
    elements.forEach(el => {
      const attrs = ['placeholder','aria-label','title'];
      const saved = attrOriginals.get(el) ?? {};
      attrs.forEach(attr => {
        const current = el.getAttribute(attr);
        if (current === null) return;
        if (!(attr in saved)) saved[attr] = current;
        const original = saved[attr];
        const next = language === 'bn' ? (translations[original] ?? original) : original;
        if (current !== next) el.setAttribute(attr,next);
      });
      attrOriginals.set(el,saved);
    });
  }
}

export function LanguageProvider({children}:{children:ReactNode}) {
  const [language,setLanguageState] = useState<AppLanguage>(() => {
    try { return localStorage.getItem('gypcraft-language') === 'bn' ? 'bn' : 'en'; } catch { return 'en'; }
  });
  const setLanguage = (next:AppLanguage) => {
    setLanguageState(next);
    try { localStorage.setItem('gypcraft-language',next); } catch { /* local preference only */ }
  };
  useEffect(() => {
    let scheduled = false;
    const apply = () => { scheduled = false; translateDom(document.body,language); };
    apply();
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(apply);
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});
    return () => observer.disconnect();
  },[language]);
  const value = useMemo(()=>({language,setLanguage}),[language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage(){ return useContext(LanguageContext); }
export function LanguageSelector(){
  const {language,setLanguage}=useLanguage();
  return <section className="max-w-2xl rounded-2xl border border-[#E5DDD0] bg-white p-5 sm:p-6 space-y-3">
    <div><h2 className="text-base font-semibold text-[#1A241E]">{language==='bn'?'ভাষা':'Language'}</h2><p className="text-sm text-[#5A665F]">{language==='bn'?'অ্যাপের ভাষা নির্বাচন করুন':'Choose your app language'}</p></div>
    <div className="grid grid-cols-2 gap-3">
      <button type="button" aria-pressed={language==='en'} onClick={()=>setLanguage('en')} className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-semibold ${language==='en'?'border-[#1B4332] bg-[#E8F0EC] text-[#1B4332]':'border-[#E5DDD0] bg-[#FAF7F2] text-[#5A665F]'}`}>English</button>
      <button type="button" aria-pressed={language==='bn'} onClick={()=>setLanguage('bn')} className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-semibold ${language==='bn'?'border-[#1B4332] bg-[#E8F0EC] text-[#1B4332]':'border-[#E5DDD0] bg-[#FAF7F2] text-[#5A665F]'}`}>বাংলা</button>
    </div>
  </section>;
}
