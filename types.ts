
export interface VisualHints {
  boxShadows: string[];
  borderRadii: string[];
  textShadows: string[];
}

export interface BrandAnalysis {
  colors: string[];
  fonts: string[];
  styleDescription: string;
  logoUrl?: string; // The primary detected logo
  images: string[]; // List of other images found on the site
  visualHints: VisualHints; // Detected CSS effects
}

export interface DesignConfig {
  backgroundColor: string;
  textColor: string;
  ctaColor: string;
  fontFamily: string;
  // New granular style controls
  containerShadow: string;
  containerRadius: string;
  buttonShadow: string;
  buttonRadius: string;
  titleEffect: string; // e.g. text-shadow value or 'none'
}

export interface CustomText {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number; // in pixels
  fontWeight: '300' | '400' | '500' | '600' | '700';
  color?: string; // Optional override
}

export interface AdContent {
  title: string;
  subtitle: string;
  body: string;
  ctaText: string;
  targetUrl: string;
  footerText: string; // New visual field for footer website
  logo?: string; // Selected logo URL
  image?: string; // Selected hero image URL
  logoPosition?: { x: number; y: number };
  customTexts: CustomText[];
  // Store positions for standard elements (title, subtitle, body, cta, footer)
  positions?: Record<string, { x: number; y: number }>;
}

export type AspectRatio = '1:1' | '9:16' | '16:9';

export const DEFAULT_ASSETS: BrandAnalysis = {
  colors: ['#FFFFFF', '#000000', '#3B82F6', '#10B981', '#6366F1'],
  fonts: ['Inter, sans-serif', 'Georgia, serif', 'Arial, sans-serif'],
  styleDescription: 'Clean and modern default style',
  images: [],
  visualHints: {
    boxShadows: ['none', '0 4px 6px -1px rgb(0 0 0 / 0.1)', '0 20px 25px -5px rgb(0 0 0 / 0.1)'],
    borderRadii: ['0px', '8px', '9999px'],
    textShadows: ['none', '2px 2px 4px rgba(0,0,0,0.3)']
  }
};
