import { createContext, useContext, useEffect, useMemo, useState } from "react";

const translations = {
  "en": {},
  "hi": {
    "WORKSPACE":"कार्यस्थान","Overview":"अवलोकन","Transactions":"लेन-देन","Budgets":"बजट","Reports":"रिपोर्ट","Savings goals":"बचत लक्ष्य",
    "Make every rupee count.":"हर रुपये का सही उपयोग करें।","Small steps today build stronger financial habits tomorrow.":"आज के छोटे कदम कल बेहतर वित्तीय आदतें बनाते हैं।","Log out":"लॉग आउट",
    "PERSONAL FINANCE":"व्यक्तिगत वित्त","Your financial snapshot":"आपकी वित्तीय स्थिति","＋ Add transaction":"＋ लेन-देन जोड़ें","Good to see you,":"आपसे मिलकर अच्छा लगा,","Here’s what’s happening with your money.":"आपके पैसों का हाल यहाँ देखें।",
    "Your financial summary":"आपका वित्तीय सारांश","Total balance":"कुल शेष राशि","Monthly income":"मासिक आय","Monthly expenses":"मासिक खर्च","Net income minus expenses":"कुल आय में से खर्च घटाकर","No previous-month data":"पिछले महीने का डेटा उपलब्ध नहीं","vs. last month":"पिछले महीने की तुलना में","Loading…":"लोड हो रहा है…","Summary unavailable":"सारांश उपलब्ध नहीं",
    "Spending overview":"खर्च का विवरण","Your spending activity at a glance":"आपके खर्च की एक झलक","This month⌄":"इस महीने⌄","Last 4 weeks":"पिछले 4 सप्ताह","Expense transactions · INR":"खर्च के लेन-देन · INR","No weekly spending data is available yet.":"अभी साप्ताहिक खर्च का डेटा उपलब्ध नहीं है।",
    "Reports & analytics":"रिपोर्ट और विश्लेषण","Monthly cash flow and expense categories from your saved transactions":"आपके लेन-देन के आधार पर मासिक नकदी प्रवाह और खर्च की श्रेणियाँ","Preparing report…":"रिपोर्ट तैयार हो रही है…","Download full CSV":"पूरी CSV डाउनलोड करें","Income":"आय","Expenses":"खर्च","This month's expense breakdown":"इस महीने के खर्च का विवरण","No expense categories recorded this month yet.":"इस महीने खर्च की कोई श्रेणी दर्ज नहीं है।",
    "Balance, monthly totals and weekly spending are calculated from your saved transactions.":"शेष राशि, मासिक कुल और साप्ताहिक खर्च आपके सहेजे गए लेन-देन से निकाले जाते हैं।",
    "Transactions":"लेन-देन","Your income and expense records":"आपकी आय और खर्च का रिकॉर्ड","Search transactions":"लेन-देन खोजें","Search title or description":"शीर्षक या विवरण खोजें","Filter transactions by type":"लेन-देन के प्रकार से फ़िल्टर करें","All transactions":"सभी लेन-देन","Expenses":"खर्च","Retry":"फिर कोशिश करें","Edit transaction":"लेन-देन संपादित करें","Add a transaction":"लेन-देन जोड़ें","Fields marked with * are required":"* से चिह्नित फ़ील्ड भरना आवश्यक है","Type *":"प्रकार *","Expense":"खर्च","Amount (₹) *":"राशि (₹) *","Title *":"शीर्षक *","e.g. Monthly stipend":"जैसे मासिक वजीफा","Category":"श्रेणी","Uncategorised":"बिना श्रेणी","Date *":"तारीख *","Payment method":"भुगतान का तरीका","UPI, cash, card...":"UPI, नकद, कार्ड...","Description":"विवरण","Add an optional note":"वैकल्पिक टिप्पणी जोड़ें","Cancel":"रद्द करें","Saving…":"सहेजा जा रहा है…","Save changes":"बदलाव सहेजें","Save transaction":"लेन-देन सहेजें","Loading transactions…":"लेन-देन लोड हो रहे हैं…","No matching transactions":"कोई मेल खाता लेन-देन नहीं","No transactions yet":"अभी कोई लेन-देन नहीं","Try changing your search or filter.":"अपनी खोज या फ़िल्टर बदलकर देखें।","Add your first income or expense to start tracking your money.":"पैसों का हिसाब रखने के लिए अपनी पहली आय या खर्च जोड़ें।","Add your first transaction":"अपना पहला लेन-देन जोड़ें","Delete":"हटाएँ","Deleting…":"हटाया जा रहा है…","Edit":"संपादित करें",
    "Your budgets":"आपके बजट","Live spending against your saved limits":"आपकी तय सीमा के मुकाबले मौजूदा खर्च","＋ Add budget":"＋ बजट जोड़ें","Edit budget":"बजट संपादित करें","Create a budget":"बजट बनाएँ","Track total or category-specific expenses":"कुल या श्रेणी के अनुसार खर्च ट्रैक करें","Budget name *":"बजट का नाम *","e.g. Monthly essentials":"जैसे मासिक ज़रूरतें","Limit (₹) *":"सीमा (₹) *","Expense category":"खर्च की श्रेणी","All expense categories":"खर्च की सभी श्रेणियाँ","Start date *":"शुरू होने की तारीख *","End date *":"समाप्ति की तारीख *","Create budget":"बजट बनाएँ","Loading budgets…":"बजट लोड हो रहे हैं…","No budgets yet":"अभी कोई बजट नहीं","Create a spending limit to start tracking your expenses.":"खर्च ट्रैक करने के लिए खर्च सीमा बनाएँ।","Create your first budget":"अपना पहला बजट बनाएँ","spent":"खर्च","used":"इस्तेमाल","Remaining ":"बाकी ","Over by ":"से अधिक",
    "Savings goals":"बचत लक्ष्य","Turn your plans into measurable progress":"अपने लक्ष्यों को मापने योग्य प्रगति में बदलें","＋ Add goal":"＋ लक्ष्य जोड़ें","Edit savings goal":"बचत लक्ष्य संपादित करें","Create a savings goal":"बचत लक्ष्य बनाएँ","Set a target and track what you have saved":"लक्ष्य तय करें और बचत ट्रैक करें","Goal name *":"लक्ष्य का नाम *","Target amount (₹) *":"लक्ष्य राशि (₹) *","Current saved total (₹)":"अभी तक की बचत (₹)","Already saved (₹)":"पहले से बचत (₹)","Add a contribution below to increase this total.":"राशि बढ़ाने के लिए नीचे योगदान जोड़ें।","Target date":"लक्ष्य की तारीख","Create goal":"लक्ष्य बनाएँ","Loading savings goals…":"बचत लक्ष्य लोड हो रहे हैं…","No savings goals yet":"अभी कोई बचत लक्ष्य नहीं","Create a goal to see your savings progress here.":"बचत की प्रगति देखने के लिए लक्ष्य बनाएँ।","Create your first goal":"अपना पहला लक्ष्य बनाएँ","Target date: ":"लक्ष्य की तारीख: ","No target date":"कोई लक्ष्य तारीख नहीं","saved":"बचत","complete":"पूरा","Goal reached":"लक्ष्य पूरा हुआ","remaining":"बाकी","＋ Add contribution":"＋ योगदान जोड़ें","Hide history":"इतिहास छिपाएँ","View history":"इतिहास देखें","Deposit amount (₹)":"जमा राशि (₹)","Note (optional)":"टिप्पणी (वैकल्पिक)","e.g. Monthly savings":"जैसे मासिक बचत","Adding…":"जोड़ा जा रहा है…","Save contribution":"योगदान सहेजें","Contribution history":"योगदान का इतिहास","Loading history…":"इतिहास लोड हो रहा है…","Savings deposit":"बचत जमा","No deposits recorded yet.":"अभी कोई जमा दर्ज नहीं है।",
    "English":"अंग्रेज़ी","Hindi":"हिन्दी","Language":"भाषा","Open navigation menu":"नेविगेशन मेन्यू खोलें","Close navigation menu":"नेविगेशन मेन्यू बंद करें"
  }
};

const LanguageContext = createContext(null);
export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem("expenseiq_language") === "hi" ? "hi" : "en"; }
    catch { return "en"; }
  });
  useEffect(() => {
    try { localStorage.setItem("expenseiq_language", language); } catch { /* storage may be unavailable */ }
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (value) => translations[language]?.[value] || value
  }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
