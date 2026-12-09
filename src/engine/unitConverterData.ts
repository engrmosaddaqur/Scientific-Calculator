export interface UnitDef {
  id: string;
  name: string;
  nameBn: string;
  symbol: string;
  factorToBase: number; // for linear units: baseVal = val * factorToBase
  dimension?: string; // used for multi-dimension categories like Electrical
  note?: string;
  toBase?: (v: number) => number;
  fromBase?: (b: number) => number;
}

export interface UnitCategory {
  id: string;
  name: string;
  nameBn: string;
  baseUnitId: string;
  units: UnitDef[];
}

export interface EngineeringPreset {
  id: string;
  label: string;
  categoryId: string;
  fromId: string;
  toId: string;
  formulaNote: string;
}

export const ENGINEERING_PRESETS: EngineeringPreset[] = [
  { id: 'mpa_nmm2', label: 'MPa → N/mm²', categoryId: 'pressure', fromId: 'mpa', toId: 'n_mm2', formulaNote: '1 MPa = 1 N/mm² (exact)' },
  { id: 'kn_kgf', label: 'kN → kgf', categoryId: 'force', fromId: 'kn', toId: 'kgf', formulaNote: '1 kN = 1000 / 9.80665 kgf ≈ 101.97162 kgf' },
  { id: 'kgf_n', label: 'kgf → N', categoryId: 'force', fromId: 'kgf', toId: 'n', formulaNote: '1 kgf = 9.80665 N (exact standard gravity)' },
  { id: 'nmm2_kgcm2', label: 'N/mm² → kgf/cm²', categoryId: 'pressure', fromId: 'n_mm2', toId: 'kgf_cm2', formulaNote: '1 N/mm² = 100 / 9.80665 kgf/cm² ≈ 10.19716 kgf/cm²' },
  { id: 'ms_kmh', label: 'm/s → km/h', categoryId: 'speed', fromId: 'm_s', toId: 'km_h', formulaNote: 'v(km/h) = v(m/s) × 3.6 (exact)' },
  { id: 'kmh_ms', label: 'km/h → m/s', categoryId: 'speed', fromId: 'km_h', toId: 'm_s', formulaNote: 'v(m/s) = v(km/h) ÷ 3.6 (exact)' },
  { id: 'mm_in', label: 'mm → inch', categoryId: 'length', fromId: 'mm', toId: 'in', formulaNote: '1 in = 25.4 mm (exact)' },
  { id: 'in_mm', label: 'inch → mm', categoryId: 'length', fromId: 'in', toId: 'mm', formulaNote: '1 in = 25.4 mm (exact)' },
  { id: 'm3_ft3', label: 'm³ → ft³', categoryId: 'volume', fromId: 'm3', toId: 'ft3', formulaNote: '1 ft = 0.3048 m ⇒ 1 ft³ = 0.028316846592 m³' },
  { id: 'ft3_m3', label: 'ft³ → m³', categoryId: 'volume', fromId: 'ft3', toId: 'm3', formulaNote: '1 ft³ = 0.028316846592 m³' },
  { id: 'knm2_kpa', label: 'kN/m² → kPa', categoryId: 'pressure', fromId: 'kn_m2', toId: 'kpa', formulaNote: '1 kN/m² = 1 kPa (exact)' },
  { id: 'kgm3_gcm3', label: 'kg/m³ → g/cm³', categoryId: 'density', fromId: 'kg_m3', toId: 'g_cm3', formulaNote: '1 g/cm³ = 1000 kg/m³ (exact)' },
];

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    name: 'Length',
    nameBn: 'দৈর্ঘ্য',
    baseUnitId: 'm',
    units: [
      { id: 'mm', name: 'Millimeter', nameBn: 'মিলিমিটার', symbol: 'mm', factorToBase: 0.001 },
      { id: 'cm', name: 'Centimeter', nameBn: 'সেন্টিমিটার', symbol: 'cm', factorToBase: 0.01 },
      { id: 'm', name: 'Meter', nameBn: 'মিটার', symbol: 'm', factorToBase: 1 },
      { id: 'km', name: 'Kilometer', nameBn: 'কিলোমিটার', symbol: 'km', factorToBase: 1000 },
      { id: 'in', name: 'Inch', nameBn: 'ইঞ্চি', symbol: 'in', factorToBase: 0.0254 },
      { id: 'ft', name: 'Foot', nameBn: 'ফুট', symbol: 'ft', factorToBase: 0.3048 },
      { id: 'yd', name: 'Yard', nameBn: 'গজ', symbol: 'yd', factorToBase: 0.9144 },
      { id: 'mi', name: 'Mile', nameBn: 'মাইল', symbol: 'mi', factorToBase: 1609.344 },
      { id: 'nmi', name: 'Nautical Mile', nameBn: 'নটিক্যাল মাইল', symbol: 'nmi', factorToBase: 1852 },
    ],
  },
  {
    id: 'area',
    name: 'Area',
    nameBn: 'ক্ষেত্রফল',
    baseUnitId: 'm2',
    units: [
      { id: 'mm2', name: 'Square Millimeter', nameBn: 'বর্গ মিলিমিটার', symbol: 'mm²', factorToBase: 1e-6 },
      { id: 'cm2', name: 'Square Centimeter', nameBn: 'বর্গ সেন্টিমিটার', symbol: 'cm²', factorToBase: 1e-4 },
      { id: 'm2', name: 'Square Meter', nameBn: 'বর্গ মিটার', symbol: 'm²', factorToBase: 1 },
      { id: 'km2', name: 'Square Kilometer', nameBn: 'বর্গ কিলোমিটার', symbol: 'km²', factorToBase: 1e6 },
      { id: 'in2', name: 'Square Inch', nameBn: 'বর্গ ইঞ্চি', symbol: 'in²', factorToBase: 0.00064516 },
      { id: 'ft2', name: 'Square Foot', nameBn: 'বর্গ ফুট', symbol: 'ft²', factorToBase: 0.09290304 },
      { id: 'yd2', name: 'Square Yard', nameBn: 'বর্গ গজ', symbol: 'yd²', factorToBase: 0.83612736 },
      { id: 'acre', name: 'Acre', nameBn: 'একর', symbol: 'ac', factorToBase: 4046.8564224 },
      { id: 'ha', name: 'Hectare', nameBn: 'হেক্টর', symbol: 'ha', factorToBase: 10000 },
    ],
  },
  {
    id: 'volume',
    name: 'Volume',
    nameBn: 'আয়তন',
    baseUnitId: 'm3',
    units: [
      { id: 'mm3', name: 'Cubic Millimeter', nameBn: 'ঘন মিলিমিটার', symbol: 'mm³', factorToBase: 1e-9 },
      { id: 'cm3', name: 'Cubic Centimeter', nameBn: 'ঘন সেন্টিমিটার', symbol: 'cm³', factorToBase: 1e-6 },
      { id: 'm3', name: 'Cubic Meter', nameBn: 'ঘন মিটার', symbol: 'm³', factorToBase: 1 },
      { id: 'l', name: 'Liter', nameBn: 'লিটার', symbol: 'L', factorToBase: 0.001 },
      { id: 'ml', name: 'Milliliter', nameBn: 'মিলিলিটার', symbol: 'mL', factorToBase: 1e-6 },
      { id: 'in3', name: 'Cubic Inch', nameBn: 'ঘন ইঞ্চি', symbol: 'in³', factorToBase: 1.6387064e-5 },
      { id: 'ft3', name: 'Cubic Foot', nameBn: 'ঘন ফুট', symbol: 'ft³', factorToBase: 0.028316846592 },
      { id: 'gal', name: 'Gallon (US)', nameBn: 'গ্যালন (US)', symbol: 'gal', factorToBase: 0.003785411784 },
      { id: 'pt', name: 'Pint (US)', nameBn: 'পাইন্ট (US)', symbol: 'pt', factorToBase: 0.000473176473 },
      { id: 'qt', name: 'Quart (US)', nameBn: 'কোয়ার্ট (US)', symbol: 'qt', factorToBase: 0.000946352946 },
    ],
  },
  {
    id: 'mass',
    name: 'Mass & Weight',
    nameBn: 'ভর ও ওজন',
    baseUnitId: 'kg',
    units: [
      { id: 'mg', name: 'Milligram', nameBn: 'মিলিগ্রাম', symbol: 'mg', factorToBase: 1e-6 },
      { id: 'g', name: 'Gram', nameBn: 'গ্রাম', symbol: 'g', factorToBase: 0.001 },
      { id: 'kg', name: 'Kilogram', nameBn: 'কিলোগ্রাম', symbol: 'kg', factorToBase: 1 },
      { id: 't', name: 'Metric Ton', nameBn: 'মেট্রিক টন', symbol: 't', factorToBase: 1000 },
      { id: 'oz', name: 'Ounce', nameBn: 'আউন্স', symbol: 'oz', factorToBase: 0.028349523125 },
      { id: 'lb', name: 'Pound', nameBn: 'পাউন্ড', symbol: 'lb', factorToBase: 0.45359237 },
      { id: 'st', name: 'Stone', nameBn: 'স্টোন', symbol: 'st', factorToBase: 6.35029318 },
    ],
  },
  {
    id: 'temperature',
    name: 'Temperature',
    nameBn: 'তাপমাত্রা',
    baseUnitId: 'c',
    units: [
      {
        id: 'c',
        name: 'Celsius',
        nameBn: 'সেলসিয়াস',
        symbol: '°C',
        factorToBase: 1,
        toBase: (v) => v,
        fromBase: (b) => b,
      },
      {
        id: 'f',
        name: 'Fahrenheit',
        nameBn: 'ফারেনহাইট',
        symbol: '°F',
        factorToBase: 1,
        toBase: (v) => (v - 32) * (5 / 9),
        fromBase: (b) => b * (9 / 5) + 32,
      },
      {
        id: 'k',
        name: 'Kelvin',
        nameBn: 'কেলভিন',
        symbol: 'K',
        factorToBase: 1,
        toBase: (v) => v - 273.15,
        fromBase: (b) => b + 273.15,
      },
    ],
  },
  {
    id: 'speed',
    name: 'Speed',
    nameBn: 'বেগ',
    baseUnitId: 'm_s',
    units: [
      { id: 'm_s', name: 'Meter/Second', nameBn: 'মিটার/সেকেন্ড', symbol: 'm/s', factorToBase: 1 },
      { id: 'km_h', name: 'Kilometer/Hour', nameBn: 'কিলোমিটার/ঘণ্টা', symbol: 'km/h', factorToBase: 1 / 3.6 },
      { id: 'mph', name: 'Mile/Hour', nameBn: 'মাইল/ঘণ্টা', symbol: 'mph', factorToBase: 0.44704 },
      { id: 'ft_s', name: 'Foot/Second', nameBn: 'ফুট/সেকেন্ড', symbol: 'ft/s', factorToBase: 0.3048 },
      { id: 'knot', name: 'Knot', nameBn: 'নট', symbol: 'kn', factorToBase: 1852 / 3600 },
    ],
  },
  {
    id: 'time',
    name: 'Time',
    nameBn: 'সময়',
    baseUnitId: 's',
    units: [
      { id: 'ms', name: 'Millisecond', nameBn: 'মিলিসেকেন্ড', symbol: 'ms', factorToBase: 0.001 },
      { id: 's', name: 'Second', nameBn: 'সেকেন্ড', symbol: 's', factorToBase: 1 },
      { id: 'min', name: 'Minute', nameBn: 'মিনিট', symbol: 'min', factorToBase: 60 },
      { id: 'h', name: 'Hour', nameBn: 'ঘণ্টা', symbol: 'h', factorToBase: 3600 },
      { id: 'day', name: 'Day', nameBn: 'দিন', symbol: 'd', factorToBase: 86400 },
      { id: 'week', name: 'Week', nameBn: 'সপ্তাহ', symbol: 'wk', factorToBase: 604800 },
      { id: 'month', name: 'Month (Gregorian avg)', nameBn: 'মাস (গড়)', symbol: 'mo', factorToBase: 2629746, note: 'Defined as 30.436875 days (365.2425 / 12)' },
      { id: 'year', name: 'Year (Gregorian avg)', nameBn: 'বছর (গড়)', symbol: 'yr', factorToBase: 31556952, note: 'Defined as 365.2425 days' },
    ],
  },
  {
    id: 'pressure',
    name: 'Pressure & Stress',
    nameBn: 'চাপ ও পীড়ন',
    baseUnitId: 'pa',
    units: [
      { id: 'pa', name: 'Pascal', nameBn: 'প্যাসকেল', symbol: 'Pa', factorToBase: 1 },
      { id: 'kpa', name: 'Kilopascal', nameBn: 'কিলোপ্যাসকেল', symbol: 'kPa', factorToBase: 1000 },
      { id: 'kn_m2', name: 'Kilonewton/m²', nameBn: 'কিলোনিউটন/বর্গমি.', symbol: 'kN/m²', factorToBase: 1000 },
      { id: 'mpa', name: 'Megapascal', nameBn: 'মেগাপ্যাসকেল', symbol: 'MPa', factorToBase: 1e6 },
      { id: 'n_mm2', name: 'Newton/mm²', nameBn: 'নিউটন/বর্গ মিমি.', symbol: 'N/mm²', factorToBase: 1e6 },
      { id: 'bar', name: 'Bar', nameBn: 'বার', symbol: 'bar', factorToBase: 1e5 },
      { id: 'atm', name: 'Atmosphere', nameBn: 'অ্যাটমোস্ফিয়ার', symbol: 'atm', factorToBase: 101325 },
      { id: 'psi', name: 'PSI (lbf/in²)', nameBn: 'পিএসআই', symbol: 'psi', factorToBase: 6894.757293168361 },
      { id: 'kgf_cm2', name: 'kgf/cm²', nameBn: 'কেজিএফ/বর্গ সেমি.', symbol: 'kgf/cm²', factorToBase: 98066.5 },
    ],
  },
  {
    id: 'force',
    name: 'Force',
    nameBn: 'বল',
    baseUnitId: 'n',
    units: [
      { id: 'n', name: 'Newton', nameBn: 'নিউটন', symbol: 'N', factorToBase: 1 },
      { id: 'kn', name: 'Kilonewton', nameBn: 'কিলোনিউটন', symbol: 'kN', factorToBase: 1000 },
      { id: 'mn', name: 'Meganewton', nameBn: 'মেগানিউটন', symbol: 'MN', factorToBase: 1e6 },
      { id: 'dyn', name: 'Dyne', nameBn: 'ডাইন', symbol: 'dyn', factorToBase: 1e-5 },
      { id: 'kgf', name: 'Kilogram-force', nameBn: 'কিলোগ্রাম-ফোর্স', symbol: 'kgf', factorToBase: 9.80665 },
    ],
  },
  {
    id: 'energy',
    name: 'Energy',
    nameBn: 'শক্তি',
    baseUnitId: 'j',
    units: [
      { id: 'j', name: 'Joule', nameBn: 'জুল', symbol: 'J', factorToBase: 1 },
      { id: 'kj', name: 'Kilojoule', nameBn: 'কিলোজুল', symbol: 'kJ', factorToBase: 1000 },
      { id: 'cal', name: 'Calorie (thermochem)', nameBn: 'ক্যালরি', symbol: 'cal', factorToBase: 4.184 },
      { id: 'kcal', name: 'Kilocalorie', nameBn: 'কিলোক্যালরি', symbol: 'kcal', factorToBase: 4184 },
      { id: 'wh', name: 'Watt-hour', nameBn: 'ওয়াট-আওয়ার', symbol: 'Wh', factorToBase: 3600 },
      { id: 'kwh', name: 'Kilowatt-hour', nameBn: 'কিলোওয়াট-আওয়ার', symbol: 'kWh', factorToBase: 3.6e6 },
      { id: 'ev', name: 'Electronvolt', nameBn: 'ইলেকট্রনভোল্ট', symbol: 'eV', factorToBase: 1.602176634e-19 },
    ],
  },
  {
    id: 'power',
    name: 'Power',
    nameBn: 'ক্ষমতা',
    baseUnitId: 'w',
    units: [
      { id: 'w', name: 'Watt', nameBn: 'ওয়াট', symbol: 'W', factorToBase: 1 },
      { id: 'kw', name: 'Kilowatt', nameBn: 'কিলোওয়াট', symbol: 'kW', factorToBase: 1000 },
      { id: 'mw', name: 'Megawatt', nameBn: 'মেগাওয়াট', symbol: 'MW', factorToBase: 1e6 },
      { id: 'hp', name: 'Horsepower (mech)', nameBn: 'হর্সপাওয়ার', symbol: 'hp', factorToBase: 745.6998715822702 },
    ],
  },
  {
    id: 'density',
    name: 'Density',
    nameBn: 'ঘনত্ব',
    baseUnitId: 'kg_m3',
    units: [
      { id: 'kg_m3', name: 'Kilogram/m³', nameBn: 'কেজি/ঘনমিটার', symbol: 'kg/m³', factorToBase: 1 },
      { id: 'g_cm3', name: 'Gram/cm³', nameBn: 'গ্রাম/ঘনসেমি.', symbol: 'g/cm³', factorToBase: 1000 },
      { id: 'g_ml', name: 'Gram/mL', nameBn: 'গ্রাম/মিলি.', symbol: 'g/mL', factorToBase: 1000 },
      { id: 'lb_ft3', name: 'Pound/ft³', nameBn: 'পাউন্ড/ঘনফুট', symbol: 'lb/ft³', factorToBase: 16.01846337396014 },
    ],
  },
  {
    id: 'angle',
    name: 'Angle',
    nameBn: 'কোণ',
    baseUnitId: 'deg',
    units: [
      { id: 'deg', name: 'Degree', nameBn: 'ডিগ্রি', symbol: '°', factorToBase: 1 },
      { id: 'rad', name: 'Radian', nameBn: 'রেডিয়ান', symbol: 'rad', factorToBase: 180 / Math.PI },
      { id: 'grad', name: 'Gradian', nameBn: 'গ্রেডিয়ান', symbol: 'grad', factorToBase: 0.9 },
      { id: 'arcmin', name: 'Arcminute', nameBn: 'আর্কমিনিট', symbol: '′', factorToBase: 1 / 60 },
      { id: 'arcsec', name: 'Arcsecond', nameBn: 'আর্কসেকেন্ড', symbol: '″', factorToBase: 1 / 3600 },
    ],
  },
  {
    id: 'digital',
    name: 'Digital Storage (SI & IEC)',
    nameBn: 'ডিজিটাল স্টোরেজ',
    baseUnitId: 'byte',
    units: [
      { id: 'bit', name: 'Bit', nameBn: 'বিট', symbol: 'b', factorToBase: 0.125 },
      { id: 'byte', name: 'Byte', nameBn: 'বাইট', symbol: 'B', factorToBase: 1 },
      { id: 'kb', name: 'Kilobyte (SI 10³)', nameBn: 'কিলোবাইট (SI)', symbol: 'KB', factorToBase: 1e3, note: 'Decimal SI: 1,000 Bytes' },
      { id: 'mb', name: 'Megabyte (SI 10⁶)', nameBn: 'মেগাবাইট (SI)', symbol: 'MB', factorToBase: 1e6, note: 'Decimal SI: 1,000² Bytes' },
      { id: 'gb', name: 'Gigabyte (SI 10⁹)', nameBn: 'গিগাবাইট (SI)', symbol: 'GB', factorToBase: 1e9, note: 'Decimal SI: 1,000³ Bytes' },
      { id: 'tb', name: 'Terabyte (SI 10¹²)', nameBn: 'টেরাবাইট (SI)', symbol: 'TB', factorToBase: 1e12, note: 'Decimal SI: 1,000⁴ Bytes' },
      { id: 'kib', name: 'Kibibyte (IEC 2¹⁰)', nameBn: 'কিবিবাইট (IEC)', symbol: 'KiB', factorToBase: 1024, note: 'Binary IEC: 1,024 Bytes' },
      { id: 'mib', name: 'Mebibyte (IEC 2²⁰)', nameBn: 'মেবিবাইট (IEC)', symbol: 'MiB', factorToBase: 1048576, note: 'Binary IEC: 1,024² Bytes' },
      { id: 'gib', name: 'Gibibyte (IEC 2³⁰)', nameBn: 'গিবিবাইট (IEC)', symbol: 'GiB', factorToBase: 1073741824, note: 'Binary IEC: 1,024³ Bytes' },
      { id: 'tib', name: 'Tebibyte (IEC 2⁴⁰)', nameBn: 'টেবিবাইট (IEC)', symbol: 'TiB', factorToBase: 1099511627776, note: 'Binary IEC: 1,024⁴ Bytes' },
    ],
  },
  {
    id: 'frequency',
    name: 'Frequency',
    nameBn: 'কম্পাঙ্ক',
    baseUnitId: 'hz',
    units: [
      { id: 'hz', name: 'Hertz', nameBn: 'হার্টজ', symbol: 'Hz', factorToBase: 1 },
      { id: 'khz', name: 'Kilohertz', nameBn: 'কিলোহার্টজ', symbol: 'kHz', factorToBase: 1e3 },
      { id: 'mhz', name: 'Megahertz', nameBn: 'মেগাহার্টজ', symbol: 'MHz', factorToBase: 1e6 },
      { id: 'ghz', name: 'Gigahertz', nameBn: 'গিগাহার্টজ', symbol: 'GHz', factorToBase: 1e9 },
    ],
  },
  {
    id: 'electrical',
    name: 'Electrical Units',
    nameBn: 'বৈদ্যুতিক একক',
    baseUnitId: 'a',
    units: [
      { id: 'a', name: 'Ampere (Current)', nameBn: 'অ্যাম্পিয়ার', symbol: 'A', factorToBase: 1, dimension: 'current' },
      { id: 'ma', name: 'Milliampere (Current)', nameBn: 'মিলিঅ্যাম্পিয়ার', symbol: 'mA', factorToBase: 1e-3, dimension: 'current' },
      { id: 'v', name: 'Volt (Voltage)', nameBn: 'ভোল্ট', symbol: 'V', factorToBase: 1, dimension: 'voltage' },
      { id: 'mv', name: 'Millivolt (Voltage)', nameBn: 'মিলিভোল্ট', symbol: 'mV', factorToBase: 1e-3, dimension: 'voltage' },
      { id: 'ohm', name: 'Ohm (Resistance)', nameBn: 'ওহম', symbol: 'Ω', factorToBase: 1, dimension: 'resistance' },
      { id: 'kohm', name: 'Kilo-ohm (Resistance)', nameBn: 'কিলো-ওহম', symbol: 'kΩ', factorToBase: 1e3, dimension: 'resistance' },
      { id: 'mohm', name: 'Mega-ohm (Resistance)', nameBn: 'মেগা-ওহম', symbol: 'MΩ', factorToBase: 1e6, dimension: 'resistance' },
      { id: 'f', name: 'Farad (Capacitance)', nameBn: 'ফ্যারাড', symbol: 'F', factorToBase: 1, dimension: 'capacitance' },
      { id: 'uf', name: 'Microfarad (Capacitance)', nameBn: 'মাইক্রোফ্যারাড', symbol: 'µF', factorToBase: 1e-6, dimension: 'capacitance' },
      { id: 'nf', name: 'Nanofarad (Capacitance)', nameBn: 'ন্যানোফ্যারাড', symbol: 'nF', factorToBase: 1e-9, dimension: 'capacitance' },
      { id: 'h', name: 'Henry (Inductance)', nameBn: 'হেনরি', symbol: 'H', factorToBase: 1, dimension: 'inductance' },
      { id: 'mh', name: 'Millihenry (Inductance)', nameBn: 'মিলিহেনরি', symbol: 'mH', factorToBase: 1e-3, dimension: 'inductance' },
    ],
  },
];

export function convertUnitValue(
  category: UnitCategory,
  fromId: string,
  toId: string,
  value: number
): { result: number; formulaText: string; compatible: boolean } {
  const fromUnit = category.units.find((u) => u.id === fromId);
  const toUnit = category.units.find((u) => u.id === toId);
  if (!fromUnit || !toUnit) {
    return { result: NaN, formulaText: '', compatible: false };
  }
  if (fromUnit.dimension && toUnit.dimension && fromUnit.dimension !== toUnit.dimension) {
    return {
      result: NaN,
      formulaText: `Incompatible dimensions (${fromUnit.dimension} vs ${toUnit.dimension})`,
      compatible: false,
    };
  }

  if (fromUnit.toBase && toUnit.fromBase) {
    const base = fromUnit.toBase(value);
    const out = toUnit.fromBase(base);
    let formulaText = 'Non-linear temperature conversion';
    if (fromId === 'c' && toId === 'f') formulaText = '°F = (°C × 9/5) + 32';
    else if (fromId === 'f' && toId === 'c') formulaText = '°C = (°F − 32) × 5/9';
    else if (fromId === 'c' && toId === 'k') formulaText = 'K = °C + 273.15';
    else if (fromId === 'k' && toId === 'c') formulaText = '°C = K − 273.15';
    else if (fromId === 'f' && toId === 'k') formulaText = 'K = (°F − 32) × 5/9 + 273.15';
    else if (fromId === 'k' && toId === 'f') formulaText = '°F = (K − 273.15) × 9/5 + 32';
    return { result: out, formulaText, compatible: true };
  }

  const ratio = fromUnit.factorToBase / toUnit.factorToBase;
  const out = value * ratio;
  const formulaText = `1 ${fromUnit.symbol} = ${Number(ratio.toPrecision(10))} ${toUnit.symbol}`;
  return { result: out, formulaText, compatible: true };
}
