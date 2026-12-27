import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type AppLanguage = 'en' | 'bn';

const translations: Record<string, string> = {
  "Home": "হোম",
  "Overview": "সারসংক্ষেপ",
  "Stores": "স্টোরসমূহ",
  "Products": "পণ্যসমূহ",
  "Supply": "সরবরাহ",
  "Payments": "পেমেন্ট",
  "Correction Requests": "সংশোধনের অনুরোধ",
  "Direct Sales": "সরাসরি বিক্রয়",
  "Reports": "রিপোর্ট",
  "Settings": "সেটিংস",
  "History": "ইতিহাস",
  "Corrections": "সংশোধন",
  "Alerts": "নোটিফিকেশন",
  "Profile": "প্রোফাইল",
  "Sign Out": "সাইন আউট",
  "Admin Console": "অ্যাডমিন প্যানেল",
  "GypCraft Admin": "GypCraft অ্যাডমিন",
  "Appearance": "চেহারা",
  "Light mode": "লাইট মোড",
  "Dark mode": "ডার্ক মোড",
  "App Lock": "অ্যাপ লক",
  "App Lock is On": "অ্যাপ লক চালু আছে",
  "App Lock is Off": "অ্যাপ লক বন্ধ আছে",
  "Enable App Lock": "অ্যাপ লক চালু করুন",
  "Disable App Lock": "অ্যাপ লক বন্ধ করুন",
  "Change PIN": "পিন পরিবর্তন",
  "Current PIN": "বর্তমান পিন",
  "New PIN": "নতুন পিন",
  "New 6-digit PIN": "নতুন ৬ সংখ্যার পিন",
  "Confirm new PIN": "নতুন পিন নিশ্চিত করুন",
  "Admin account": "অ্যাডমিন অ্যাকাউন্ট",
  "Signed in as": "লগইন করা হয়েছে",
  "Access role": "অ্যাক্সেসের ধরন",
  "Language": "ভাষা",
  "App language": "অ্যাপের ভাষা",
  "English": "English",
  "Bangla": "বাংলা",
  "বাংলা": "বাংলা",
  "English (United States)": "English",
  "Quick actions": "দ্রুত কাজ",
  "Store metrics": "স্টোরের পরিসংখ্যান",
  "Store Profile": "স্টোর প্রোফাইল",
  "Store Name": "স্টোরের নাম",
  "Owner Name": "মালিকের নাম",
  "Phone Number": "ফোন নম্বর",
  "Store Address": "স্টোরের ঠিকানা",
  "Save Profile": "প্রোফাইল সংরক্ষণ",
  "Payment Arrangement": "পেমেন্টের নিয়ম",
  "Managed by GypCraft": "GypCraft দ্বারা পরিচালিত",
  "Outstanding due:": "বকেয়া:",
  "Advance balance:": "অগ্রিম ব্যালেন্স:",
  "6-Digit App PIN": "৬ সংখ্যার অ্যাপ পিন",
  "Active": "সক্রিয়",
  "Off": "বন্ধ",
  "Set 6-Digit PIN": "৬ সংখ্যার পিন সেট করুন",
  "Confirm PIN": "পিন নিশ্চিত করুন",
  "Update PIN": "পিন আপডেট",
  "Enable 6-Digit PIN": "৬ সংখ্যার পিন চালু",
  "Lock App Now": "এখনই অ্যাপ লক করুন",
  "Disable PIN": "পিন বন্ধ করুন",
  "Install App": "অ্যাপ ইনস্টল",
  "Reset Demo Sample Data": "ডেমো ডেটা রিসেট",
  "Exit Demo Preview": "ডেমো থেকে বের হন",
  "Quick Shop": "দ্রুত কেনাকাটা",
  "Sell": "বিক্রি",
  "Record Sale": "বিক্রয় রেকর্ড",
  "Damage": "ক্ষতি",
  "Record Damage": "ক্ষতি রেকর্ড",
  "Request Correction": "সংশোধনের অনুরোধ করুন",
  "Pending": "অপেক্ষমাণ",
  "Approved": "অনুমোদিত",
  "Rejected": "প্রত্যাখ্যাত",
  "Reason": "কারণ",
  "Submit Request": "অনুরোধ জমা দিন",
  "Cancel": "বাতিল",
  "Save": "সংরক্ষণ",
  "Close": "বন্ধ",
  "Search": "খুঁজুন",
  "Date": "তারিখ",
  "Status": "অবস্থা",
  "Quantity": "পরিমাণ",
  "Product": "পণ্য",
  "Store": "স্টোর",
  "Total": "মোট",
  "Amount": "পরিমাণ",
  "Price": "দাম",
  "Unit Price": "একক মূল্য",
  "Current Stock": "বর্তমান স্টক",
  "Available Stock": "মজুত আছে",
  "No records found.": "কোনো তথ্য পাওয়া যায়নি।",
  "No notifications yet.": "এখনো কোনো নোটিফিকেশন নেই।",
  "No history found.": "কোনো ইতিহাস পাওয়া যায়নি।",
  "Walk-in customer": "সরাসরি ক্রেতা",
  "Delivery or receipt note": "ডেলিভারি বা রসিদের নোট",
  "Payment reference": "পেমেন্ট রেফারেন্স",
  "Note (optional)": "নোট (ঐচ্ছিক)",
  "Payment note": "পেমেন্ট নোট",
  "Search payment history": "পেমেন্টের ইতিহাস খুঁজুন",
  "Search store owners": "স্টোর মালিক খুঁজুন",
  "Search store name, owner, email or phone": "স্টোরের নাম, মালিক, ইমেইল বা ফোন দিয়ে খুঁজুন",
  "No registered stores": "কোনো নিবন্ধিত স্টোর নেই",
  "No products in catalog": "ক্যাটালগে কোনো পণ্য নেই",
  "Confirm New Supply": "নতুন সরবরাহ নিশ্চিত করুন",
  "Supply Management": "সরবরাহ ব্যবস্থাপনা",
  "Confirm Supply": "সরবরাহ নিশ্চিত করুন",
  "Supply History": "সরবরাহের ইতিহাস",
  "Store Inventory": "স্টোরের মজুত",
  "Restock Orders": "পুনরায় মজুতের অর্ডার",
  "Deduct from catalog stock": "ক্যাটালগের স্টক থেকে বাদ দিন",
  "Quantity (Units)": "পরিমাণ (একক)",
  "Total Value": "মোট মূল্য",
  "No supply entries recorded yet.": "এখনো কোনো সরবরাহ রেকর্ড নেই।",
  "No store inventory records yet.": "এখনো কোনো স্টোরের মজুত রেকর্ড নেই।",
  "No WhatsApp restock requests logged yet.": "এখনো কোনো WhatsApp রিস্টক অনুরোধ নেই।",
  "Draft": "খসড়া",
  "Confirmed": "নিশ্চিত",
  "Dispatched": "পাঠানো হয়েছে",
  "Cancelled": "বাতিল",
  "Date & time": "তারিখ ও সময়",
  "Customer": "ক্রেতা",
  "Method": "পদ্ধতি",
  "Reference": "রেফারেন্স",
  "Review note": "পর্যালোচনার নোট",
  "Approve": "অনুমোদন",
  "Reject": "প্রত্যাখ্যান",
  "Add review note…": "পর্যালোচনার নোট লিখুন…",
  "Enter your password": "পাসওয়ার্ড লিখুন",
  "Your full name": "আপনার পুরো নাম",
  "At least 6 characters": "কমপক্ষে ৬টি অক্ষর",
  "Enter a valid phone number.": "সঠিক ফোন নম্বর লিখুন।",
  "Store name must be at least 2 characters.": "স্টোরের নাম কমপক্ষে ২ অক্ষরের হতে হবে।",
  "Enter your store address.": "স্টোরের ঠিকানা লিখুন।",
  "Order message prepared. Please send it on WhatsApp.": "অর্ডারের বার্তা তৈরি হয়েছে। WhatsApp-এ পাঠান।",
  "Online": "অনলাইন",
  "Offline": "অফলাইন",
  "You are offline. Changes may not sync until you reconnect.": "আপনি অফলাইনে আছেন। ইন্টারনেটে যুক্ত হলে পরিবর্তন সিঙ্ক হবে।",
  "Install this app": "এই অ্যাপ ইনস্টল করুন",
  "Update available": "আপডেট পাওয়া যাচ্ছে",
  "Refresh": "রিফ্রেশ",
  "Loading…": "লোড হচ্ছে…",
  "Loading": "লোড হচ্ছে",
  "Retry": "আবার চেষ্টা করুন",
  "Back": "ফিরে যান",
  "Next": "পরবর্তী",
  "Previous": "আগের",
  "Confirm": "নিশ্চিত করুন",
  "Delete": "মুছুন",
  "Edit": "সম্পাদনা",
  "View": "দেখুন",
  "Details": "বিস্তারিত",
  "All": "সব",
  "Today": "আজ",
  "This month": "এই মাস",
  "Total Sales": "মোট বিক্রি",
  "Total Stock": "মোট স্টক",
  "Total Sold": "মোট বিক্রি হয়েছে",
  "Total Damaged": "মোট ক্ষতি",
  "Due": "বকেয়া",
  "Advance": "অগ্রিম",
  "Verifying GypCraft Admin access…": "GypCraft অ্যাডমিন অ্যাক্সেস যাচাই হচ্ছে…",
  "Review mistaken sale, damage, supply and payment entries from store owners.": "স্টোর মালিকদের ভুল বিক্রি, ক্ষতি, সরবরাহ ও পেমেন্টের অনুরোধ পর্যালোচনা করুন।",
  "Loading requests…": "অনুরোধ লোড হচ্ছে…",
  "No correction requests found.": "কোনো সংশোধনের অনুরোধ নেই।",
  "Due impact": "বকেয়ার প্রভাব",
  "Submitted": "জমা দেওয়া হয়েছে",
  "Owner's reason": "মালিকের কারণ",
  "Admin note (required when rejecting)": "অ্যাডমিন নোট (প্রত্যাখ্যান করলে আবশ্যক)",
  "Tracked separately from store wholesale using Customer Selling Price": "স্টোরের পাইকারি বিক্রির বাইরে ক্রেতার বিক্রয়মূল্যে আলাদাভাবে হিসাব করা হয়",
  "Direct Customer Sales": "সরাসরি ক্রেতার বিক্রি",
  "Units Sold:": "বিক্রিত একক:",
  "Direct Revenue:": "সরাসরি আয়:",
  "Firestore rule required for /directSales": "/directSales-এর জন্য Firestore Rule প্রয়োজন",
  "Update your live shared Firestore rules with the": "আপনার লাইভ Firestore Rules আপডেট করুন",
  "block below so direct customer sales save cleanly with stock tracking and validation.": "নিচের ব্লক দিয়ে, যাতে সরাসরি বিক্রি স্টক ট্র্যাকিং ও যাচাইসহ সংরক্ষিত হয়।",
  "Record Direct Sale": "সরাসরি বিক্রি রেকর্ড করুন",
  "Product (Customer Price applied automatically)": "পণ্য (ক্রেতার মূল্য স্বয়ংক্রিয়ভাবে প্রযোজ্য)",
  "Note: This product is currently hidden from the Store Owner App.": "নোট: এই পণ্যটি বর্তমানে স্টোর মালিকের অ্যাপে দেখা যায় না।",
  "Quantity (1–100,000)": "পরিমাণ (১–১০০,০০০)",
  "Enter a whole number from 1 to 100,000.": "১ থেকে ১০০,০০০-এর মধ্যে পূর্ণ সংখ্যা লিখুন।",
  "Payment Method": "পেমেন্ট পদ্ধতি",
  "Customer Name (optional)": "ক্রেতার নাম (ঐচ্ছিক)",
  "Phone Number (optional)": "ফোন নম্বর (ঐচ্ছিক)",
  "Use 6–24 digits, spaces, +, -, or parentheses.": "৬–২৪টি সংখ্যা, স্পেস, +, - বা বন্ধনী ব্যবহার করুন।",
  "Order Note (optional)": "অর্ডার নোট (ঐচ্ছিক)",
  "Deduct sold quantity from catalog available stock": "বিক্রিত পরিমাণ ক্যাটালগের মজুত থেকে বাদ দিন",
  "Direct Sales History": "সরাসরি বিক্রির ইতিহাস",
  "Stock": "স্টক",
  "Qty": "পরিমাণ",
  "Remove": "সরান",
  "Remove direct sale?": "সরাসরি বিক্রির রেকর্ড সরাবেন?",
  "Shared live ledger across all GypCraft stores": "সব GypCraft স্টোরের সম্মিলিত লাইভ হিসাব",
  "Business Overview": "ব্যবসার সারসংক্ষেপ",
  "Refresh Data": "ডেটা রিফ্রেশ",
  "Total Stores": "মোট স্টোর",
  "View stores": "স্টোর দেখুন",
  "Total Products": "মোট পণ্য",
  "Supplied Value": "সরবরাহের মূল্য",
  "Outstanding Due": "মোট বকেয়া",
  "Store wholesale sales, direct customer sales, and payments received (BDT)": "স্টোরের পাইকারি বিক্রি, সরাসরি ক্রেতার বিক্রি ও প্রাপ্ত পেমেন্ট (BDT)",
  "Store Wholesale Sales": "স্টোরের পাইকারি বিক্রি",
  "Payments Received": "প্রাপ্ত পেমেন্ট",
  "Best Selling Products": "সবচেয়ে বেশি বিক্রি হওয়া পণ্য",
  "Ranked by total units sold": "মোট বিক্রির পরিমাণ অনুযায়ী সাজানো",
  "Full report": "সম্পূর্ণ রিপোর্ট",
  "No sales recorded yet.": "এখনো কোনো বিক্রি রেকর্ড হয়নি।",
  "Lowest Moving Products": "কম বিক্রি হওয়া পণ্য",
  "Products with fewest units sold": "সবচেয়ে কম বিক্রি হওয়া পণ্য",
  "Manage catalog": "ক্যাটালগ পরিচালনা",
  "Add products to track movement.": "বিক্রির হিসাব রাখতে পণ্য যোগ করুন।",
  "Recent Store Transactions": "সাম্প্রতিক স্টোর লেনদেন",
  "Payments & Due": "পেমেন্ট ও বকেয়া",
  "Loading transactions from Firestore…": "Firestore থেকে লেনদেন লোড হচ্ছে…",
  "No store transactions recorded yet. Supply products to a store to begin.": "এখনো কোনো স্টোর লেনদেন নেই। শুরু করতে স্টোরে পণ্য সরবরাহ করুন।",
  "Type": "ধরন",
  "Item": "আইটেম",
  "Duplicate-protected offline payments & due balance ledger": "ডুপ্লিকেট প্রতিরোধসহ অফলাইন পেমেন্ট ও বকেয়ার হিসাব",
  "Collected:": "সংগ্রহ:",
  "Total Due:": "মোট বকেয়া:",
  "Record Offline Payment": "অফলাইন পেমেন্ট রেকর্ড করুন",
  "Store Account": "স্টোর অ্যাকাউন্ট",
  "Payment Received (৳)": "প্রাপ্ত পেমেন্ট (৳)",
  "Current Due:": "বর্তমান বকেয়া:",
  "Applied to Due:": "বকেয়ায় সমন্বয়:",
  "Remaining Due:": "অবশিষ্ট বকেয়া:",
  "Added to Advance:": "অগ্রিমে যোগ হয়েছে:",
  "Apply Adjustment": "সমন্বয় প্রয়োগ",
  "Store Balances": "স্টোরের ব্যালেন্স",
  "Paid": "পরিশোধিত",
  "Advance Credit": "অগ্রিম জমা",
  "No stores found.": "কোনো স্টোর পাওয়া যায়নি।",
  "Payment History": "পেমেন্টের ইতিহাস",
  "Method / Ref": "পদ্ধতি / রেফারেন্স",
  "Prev Due": "আগের বকেয়া",
  "Remaining": "অবশিষ্ট",
  "No payments recorded yet.": "এখনো কোনো পেমেন্ট রেকর্ড নেই।",
  "Editable wholesale and customer selling prices (BDT)": "পাইকারি ও ক্রেতার বিক্রয়মূল্য সম্পাদনা করুন (BDT)",
  "Product Catalog": "পণ্যের ক্যাটালগ",
  "Add Product": "পণ্য যোগ করুন",
  "Category": "ক্যাটাগরি",
  "Wholesale": "পাইকারি",
  "Available Qty": "মজুত পরিমাণ",
  "Actions": "অ্যাকশন",
  "Product Name": "পণ্যের নাম",
  "Available Quantity": "মজুত পরিমাণ",
  "Wholesale Price (৳)": "পাইকারি মূল্য (৳)",
  "Customer Selling Price (৳)": "ক্রেতার বিক্রয়মূল্য (৳)",
  "Product Photo": "পণ্যের ছবি",
  "Use existing asset…": "আগের ছবি ব্যবহার করুন…",
  "Available in Store Owner App": "স্টোর মালিকের অ্যাপে দেখানো হবে",
  "Sort order": "সাজানোর ক্রম",
  "Remove product?": "পণ্যটি সরাবেন?",
  "from the catalog. Past transactions will remain intact.": "ক্যাটালগ থেকে। আগের লেনদেন অপরিবর্তিত থাকবে।",
  "Loading your store…": "আপনার স্টোর লোড হচ্ছে…",
  "Account Disabled": "অ্যাকাউন্ট বন্ধ",
  "Your store account has been disabled. Please contact GypCraft Admin.": "আপনার স্টোর অ্যাকাউন্ট বন্ধ করা হয়েছে। GypCraft অ্যাডমিনের সঙ্গে যোগাযোগ করুন।",
  "Restock Order": "পুনরায় স্টক অর্ডার",
  "Restock": "স্টক পূরণ",
  "Demo Mode — Sample preview data only": "ডেমো মোড — শুধু নমুনা ডেটা",
  "Sign in": "লগইন",
  "Ask GypCraft Admin to review a mistaken sale, damage, supply or payment entry.": "ভুল বিক্রি, ক্ষতি, সরবরাহ বা পেমেন্টের তথ্য পর্যালোচনার জন্য GypCraft অ্যাডমিনকে অনুরোধ করুন।",
  "Correction requests are available after signing in.": "লগইন করার পর সংশোধনের অনুরোধ করা যাবে।",
  "New Request": "নতুন অনুরোধ",
  "Choose a transaction to correct": "যে লেনদেনটি সংশোধন করতে চান তা বেছে নিন",
  "Select transaction": "লেনদেন নির্বাচন করুন",
  "Explain what was entered incorrectly": "কী ভুল হয়েছে তা লিখুন",
  "Request History": "অনুরোধের ইতিহাস",
  "No correction requests yet.": "এখনো কোনো সংশোধনের অনুরোধ নেই।",
  "Sell Products": "পণ্য বিক্রি",
  "Record wholesale sale": "পাইকারি বিক্রি রেকর্ড করুন",
  "Damaged": "ক্ষতিগ্রস্ত",
  "Report Damaged": "ক্ষতির রিপোর্ট",
  "Log broken stock": "ক্ষতিগ্রস্ত স্টক রেকর্ড করুন",
  "Order via WhatsApp": "WhatsApp-এ অর্ডার করুন",
  "Products Sold": "বিক্রিত পণ্য",
  "Damaged Units": "ক্ষতিগ্রস্ত একক",
  "Not charged as sale": "বিক্রি হিসেবে গণ্য নয়",
  "Updated by GypCraft": "GypCraft আপডেট করেছে",
  "All 11": "সব ১১টি",
  "products": "পণ্য",
  "Once GypCraft supplies stock and you record your first sale, top performers will appear here.": "GypCraft স্টক সরবরাহ করার পর প্রথম বিক্রি রেকর্ড করলে এখানে সেরা পণ্য দেখা যাবে।",
  "Recent Transactions": "সাম্প্রতিক লেনদেন",
  "Immutable store ledger": "পরিবর্তন-অযোগ্য স্টোর হিসাব",
  "View all": "সব দেখুন",
  "No transactions yet": "এখনো কোনো লেনদেন নেই",
  "Supplies, sales, damaged reports, and confirmed payments will appear here permanently.": "সরবরাহ, বিক্রি, ক্ষতির রিপোর্ট ও নিশ্চিত পেমেন্ট এখানে স্থায়ীভাবে দেখা যাবে।",
  "Transaction History": "লেনদেনের ইতিহাস",
  "Permanent, read-only financial and stock ledger": "স্থায়ী, শুধু-পড়ার আর্থিক ও স্টক হিসাব",
  "Confirmed Payments": "নিশ্চিত পেমেন্ট",
  "No matching transactions": "মিল আছে এমন কোনো লেনদেন নেই",
  "Try changing the transaction type or date filter.": "লেনদেনের ধরন বা তারিখের ফিল্টার পরিবর্তন করে দেখুন।",
  "No confirmed payments yet": "এখনো কোনো নিশ্চিত পেমেন্ট নেই",
  "Confirmed bKash, bank, or cash payments from GypCraft will appear here.": "GypCraft থেকে নিশ্চিত bKash, ব্যাংক বা নগদ পেমেন্ট এখানে দেখা যাবে।",
  "Notifications": "নোটিফিকেশন",
  "Enable Alerts": "নোটিফিকেশন চালু করুন",
  "Mark all read": "সব পড়া হয়েছে হিসেবে চিহ্নিত করুন",
  "No notifications yet": "এখনো কোনো নোটিফিকেশন নেই",
  "New": "নতুন",
  "Product Catalogue": "পণ্যের তালিকা",
  "11 wholesale items · Store prices": "১১টি পাইকারি পণ্য · স্টোর মূল্য",
  "wholesale each": "প্রতি পাইকারি একক",
  "Sup": "সরবরাহ",
  "Supplied": "সরবরাহ হয়েছে",
  "Sold": "বিক্রি হয়েছে",
  "Dmg": "ক্ষতি",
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
