export type ModuleId =
  | 'scientific'
  | 'standard'
  | 'cas'
  | 'graphing'
  | 'solver'
  | 'calculus'
  | 'matrix'
  | 'vector'
  | 'complex'
  | 'statistics'
  | 'numerical'
  | 'converter'
  | 'constants'
  | 'history'
  | 'settings'
  | 'about';

export type AngleMode = 'DEG' | 'RAD' | 'GRAD';
export type ThemePreference = 'dark' | 'light' | 'system';
export type DisplaySkin = 'classic-lcd' | 'oled-dark' | 'paper-light';
export type NumberFormatMode = 'NORM' | 'FIX' | 'SCI' | 'ENG';
export type LanguageCode = 'en' | 'bn';
export type HapticStrength = 'light' | 'medium' | 'strong';
export type CalculatorMode = 'scientific' | 'standard';

export interface CalculatorSettings {
  theme: ThemePreference;
  displaySkin: DisplaySkin;
  calculatorMode: CalculatorMode;
  angleMode: AngleMode;
  precision: number; // 2 to 12
  numberFormat: NumberFormatMode;
  thousandsSeparator: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  hapticStrength: HapticStrength;
  language: LanguageCode;
  fractionDefault: boolean;
}

export interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  exactResult?: string;
  mode: ModuleId;
  angleMode: AngleMode;
  timestamp: number;
  pinned?: boolean;
  note?: string;
}

export interface VariableMap {
  [key: string]: number | string;
}

export interface CustomConstant {
  id: string;
  name: string;
  symbol: string;
  value: string;
  unit: string;
}

export interface FavoriteConversion {
  id: string;
  categoryId: string;
  fromId: string;
  toId: string;
}

export interface RecentConversion {
  id: string;
  categoryId: string;
  fromId: string;
  toId: string;
  inputValue: string;
  outputValue: string;
  timestamp: number;
}
