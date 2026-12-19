import { LanguageCode, ModuleId } from '../types/calculator';

export interface Translations {
  appName: string;
  subtitle: string;
  developer: string;
  version: string;
  navGroups: {
    calculators: string;
    advancedMath: string;
    utilities: string;
    system: string;
  };
  modules: Record<ModuleId, string>;
  common: {
    calculate: string;
    clear: string;
    reset: string;
    copy: string;
    copied: string;
    paste: string;
    delete: string;
    pin: string;
    unpin: string;
    reuse: string;
    search: string;
    result: string;
    exactResult: string;
    numericalApprox: string;
    steps: string;
    verify: string;
    error: string;
    noHistory: string;
    allCategories: string;
    favorites: string;
    recent: string;
    swap: string;
    insertToCalc: string;
    addRow: string;
    close: string;
    exportJson: string;
    share: string;
  };
  keypad: {
    shiftActive: string;
    alphaActive: string;
    secondActive: string;
    hypActive: string;
    memory: string;
    ans: string;
  };
  settings: {
    title: string;
    appearance: string;
    themeLabel: string;
    themeDark: string;
    themeLight: string;
    themeSystem: string;
    displaySkin: string;
    language: string;
    mathBehavior: string;
    calculatorMode: string;
    scientificMode: string;
    normalMode: string;
    scientificShort: string;
    normalShort: string;
    defaultAngle: string;
    decimalPrecision: string;
    numberFormat: string;
    thousandsSep: string;
    fractionPrefer: string;
    feedback: string;
    buttonSound: string;
    hapticFeedback: string;
    hapticDesc: string;
    hapticStrength: string;
    hapticLight: string;
    hapticMedium: string;
    hapticStrong: string;
    dataManagement: string;
    clearHistory: string;
    resetSettings: string;
    confirmReset: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    appName: 'S-Calculator',
    subtitle: 'Scientific · CAS · Graphing · Converter',
    developer: 'Developed by Mosaddaq',
    version: 'Version 1.0',
    navGroups: {
      calculators: 'Core Calculators',
      advancedMath: 'Higher Mathematics',
      utilities: 'Tools & Reference',
      system: 'Preferences',
    },
    modules: {
      scientific: 'Scientific',
      standard: 'Normal Calculator',
      cas: 'CAS Symbolic',
      graphing: 'Graphing 2D',
      solver: 'Equation Solver',
      calculus: 'Calculus',
      matrix: 'Matrix',
      vector: 'Vector',
      complex: 'Complex Numbers',
      statistics: 'Statistics',
      numerical: 'Numerical Analysis',
      converter: 'Unit Converter',
      constants: 'Constants Library',
      history: 'History',
      settings: 'Settings',
      about: 'About',
    },
    common: {
      calculate: 'Calculate',
      clear: 'Clear',
      reset: 'Reset',
      copy: 'Copy',
      copied: 'Copied',
      paste: 'Paste',
      delete: 'Delete',
      pin: 'Pin',
      unpin: 'Unpin',
      reuse: 'Reuse',
      search: 'Search...',
      result: 'Result',
      exactResult: 'Exact Symbolic',
      numericalApprox: 'Numerical Value',
      steps: 'Solution Steps',
      verify: 'Verification',
      error: 'Error',
      noHistory: 'No calculations recorded yet.',
      allCategories: 'All Categories',
      favorites: 'Favorites',
      recent: 'Recent',
      swap: 'Swap Units',
      insertToCalc: 'Use in Calculator',
      addRow: 'Add',
      close: 'Close',
      exportJson: 'Export',
      share: 'Share',
    },
    keypad: {
      shiftActive: 'SHIFT',
      alphaActive: 'ALPHA',
      secondActive: '2nd',
      hypActive: 'HYP',
      memory: 'MEM',
      ans: 'Ans',
    },
    settings: {
      title: 'Calculator Settings',
      appearance: 'Appearance & Theme',
      themeLabel: 'Application Theme',
      themeDark: 'Dark',
      themeLight: 'Light',
      themeSystem: 'System',
      displaySkin: 'LCD Display Surface',
      language: 'Language / ভাষা',
      mathBehavior: 'Calculation Engine',
      calculatorMode: 'Calculator Mode',
      scientificMode: 'Scientific Mode',
      normalMode: 'Normal Mode',
      scientificShort: 'Scientific',
      normalShort: 'Normal',
      defaultAngle: 'Angle Unit',
      decimalPrecision: 'Decimal Precision',
      numberFormat: 'Number Format',
      thousandsSep: 'Thousands Separator',
      fractionPrefer: 'Show Exact Fractions (S⇄D)',
      feedback: 'Tactile & Audio Feedback',
      buttonSound: 'Button Click Tone',
      hapticFeedback: 'Touch Vibration',
      hapticDesc: 'Vibrate gently when touching calculator keys',
      hapticStrength: 'Vibration Strength',
      hapticLight: 'Light',
      hapticMedium: 'Medium',
      hapticStrong: 'Strong',
      dataManagement: 'Data & Storage',
      clearHistory: 'Clear All History',
      resetSettings: 'Reset All Settings',
      confirmReset: 'Settings restored to defaults.',
    },
  },
  bn: {
    appName: 'এস-ক্যালকুলেটর',
    subtitle: 'সায়েন্টিফিক · সিএএস · গ্রাফিং · কনভার্টার',
    developer: 'নির্মাতা: মোসাদ্দাক',
    version: 'সংস্করণ ১.০',
    navGroups: {
      calculators: 'মূল ক্যালকুলেটর',
      advancedMath: 'উচ্চতর গণিত',
      utilities: 'টুলস ও রেফারেন্স',
      system: 'পছন্দসমূহ',
    },
    modules: {
      scientific: 'সায়েন্টিফিক',
      standard: 'নরমাল ক্যালকুলেটর',
      cas: 'সিএএস সিম্বলিক',
      graphing: 'গ্রাফিং ২ডি',
      solver: 'সমীকরণ সমাধান',
      calculus: 'ক্যালকুলাস',
      matrix: 'ম্যাট্রিক্স',
      vector: 'ভেক্টর',
      complex: 'জটিল সংখ্যা',
      statistics: 'পরিসংখ্যান',
      numerical: 'নিউমেরিক্যাল অ্যানালাইসিস',
      converter: 'ইউনিট কনভার্টার',
      constants: 'ধ্রুবক লাইব্রেরি',
      history: 'হিস্ট্রি',
      settings: 'সেটিংস',
      about: 'অ্যাপ সম্পর্কে',
    },
    common: {
      calculate: 'হিসাব করুন',
      clear: 'মুছুন',
      reset: 'রিসেট',
      copy: 'কপি',
      copied: 'কপি হয়েছে',
      paste: 'পেস্ট',
      delete: 'ডিলিট',
      pin: 'পিন',
      unpin: 'আনপিন',
      reuse: 'পুনরায় ব্যবহার',
      search: 'খুঁজুন...',
      result: 'ফলাফল',
      exactResult: 'সঠিক বীজগাণিতিক মান',
      numericalApprox: 'সংখ্যাগত মান',
      steps: 'সমাধানের ধাপ',
      verify: 'যাচাইকরণ',
      error: 'ত্রুটি',
      noHistory: 'এখনো কোনো হিসাব সংরক্ষিত হয়নি।',
      allCategories: 'সকল বিভাগ',
      favorites: 'প্রিয়',
      recent: 'সাম্প্রতিক',
      swap: 'ইউনিট অদলবদল',
      insertToCalc: 'ক্যালকুলেটরে নিন',
      addRow: 'যোগ করুন',
      close: 'বন্ধ করুন',
      exportJson: 'এক্সপোর্ট',
      share: 'শেয়ার',
    },
    keypad: {
      shiftActive: 'শিফট',
      alphaActive: 'আলফা',
      secondActive: '২য়',
      hypActive: 'হাইপ',
      memory: 'মেমোরি',
      ans: 'Ans',
    },
    settings: {
      title: 'ক্যালকুলেটর সেটিংস',
      appearance: 'থিম ও ডিজাইন',
      themeLabel: 'অ্যাপ থিম',
      themeDark: 'ডার্ক',
      themeLight: 'লাইট',
      themeSystem: 'সিস্টেম',
      displaySkin: 'ডিসপ্লে স্কিন',
      language: 'ভাষা / Language',
      mathBehavior: 'গণনা ইঞ্জিন',
      calculatorMode: 'ক্যালকুলেটর মোড',
      scientificMode: 'সায়েন্টিফিক মোড',
      normalMode: 'নরমাল মোড',
      scientificShort: 'সায়েন্টিফিক',
      normalShort: 'নরমাল',
      defaultAngle: 'কোণের একক',
      decimalPrecision: 'দশমিক ঘর',
      numberFormat: 'সংখ্যা ফরম্যাট',
      thousandsSep: 'হাজার বিভাজক কমা',
      fractionPrefer: 'ভগ্নাংশ রূপ দেখান (S⇄D)',
      feedback: 'শব্দ ও ভাইব্রেশন',
      buttonSound: 'বোতাম ক্লিক শব্দ',
      hapticFeedback: 'টাচ ভাইব্রেশন',
      hapticDesc: 'বোতাম স্পর্শ করলে ভাইব্রেশন হবে',
      hapticStrength: 'ভাইব্রেশনের মাত্রা',
      hapticLight: 'হালকা',
      hapticMedium: 'মাঝারি',
      hapticStrong: 'বেশি',
      dataManagement: 'ডেটা ও স্টোরেজ',
      clearHistory: 'সব হিস্ট্রি মুছুন',
      resetSettings: 'সেটিংস রিসেট করুন',
      confirmReset: 'সেটিংস পূর্বাবস্থায় ফিরে এসেছে।',
    },
  },
};
