
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { BrandAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const brandSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    colors: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "A list of 5 hex color codes found in the CSS/HTML. Prioritize CSS variables in :root (e.g. --primary, --color).",
    },
    fonts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of font families found. Look for --font-* variables or font-family rules. Return valid CSS font-family strings (e.g. 'Sour Gummy, sans-serif').",
    },
    styleDescription: {
      type: Type.STRING,
      description: "A brief description of the design style based on the code (e.g., 'Neumorphic layout with rounded corners and vibrant gradients').",
    },
    logoUrl: {
      type: Type.STRING,
      description: "The absolute src URL of the main website logo found in the header or nav. Look for img tags with class='logo', id='logo', or inside a <a class='navbar-brand'>.",
    },
    images: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "A list of up to 10 distinct image URLs found in the content. Prioritize high-quality photography over icons.",
    },
    visualHints: {
      type: Type.OBJECT,
      properties: {
        boxShadows: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Extract unique 'box-shadow' values found in the CSS (e.g., '0 4px 6px rgba(0,0,0,0.1)'). If none, return common defaults.",
        },
        borderRadii: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Extract unique 'border-radius' values found (e.g., '8px', '1rem', '50%').",
        },
        textShadows: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Extract any 'text-shadow' values found (e.g., '1px 1px 2px black').",
        }
      },
      required: ["boxShadows", "borderRadii", "textShadows"]
    }
  },
  required: ["colors", "fonts", "styleDescription", "images", "visualHints"],
};

/**
 * Helper to ensure URLs are absolute.
 */
function normalizeUrl(path: string, baseUrl: string): string {
  if (!path) return "";
  try {
    return new URL(path, baseUrl).href;
  } catch (e) {
    return path; 
  }
}

/**
 * Fetches content via CORS proxy.
 */
async function fetchViaProxy(targetUrl: string): Promise<string> {
  try {
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`;
    const response = await fetch(proxyUrl);
    const data = await response.json();
    return data.contents || "";
  } catch (error) {
    console.warn(`Failed to fetch ${targetUrl}`, error);
    return "";
  }
}

/**
 * Orchestrates fetching HTML and linked CSS files.
 */
async function fetchDeepSiteContent(url: string): Promise<{ html: string; extraCss: string; foundImages: string[] }> {
  try {
    // 1. Fetch Main HTML
    const html = await fetchViaProxy(url);
    if (!html) throw new Error("No HTML returned");

    // 2. Extract potential images immediately via regex to ensure we don't miss them if Gemini gets confused by massive HTML
    const imgRegex = /<img[^>]+src=["']([^"']+)["']/gi;
    const foundImages = [...html.matchAll(imgRegex)]
      .map(m => normalizeUrl(m[1], url))
      .filter(u => u.match(/\.(jpg|jpeg|png|webp|svg)/i)) // Filter for likely image extensions
      .slice(0, 15); // limit to 15

    let extraCss = "";

    // 3. Find CSS Links
    // Regex to find <link rel="stylesheet" href="...">
    const cssLinkRegex = /<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["']/gi;
    const matches = [...html.matchAll(cssLinkRegex)];
    
    // Limit to top 3 CSS files to avoid timeouts/limits
    const cssUrlsToFetch = matches
      .map(m => normalizeUrl(m[1], url))
      .slice(0, 3);

    // 4. Fetch CSS Files
    if (cssUrlsToFetch.length > 0) {
      extraCss += `\n\n/* EXTERNAL CSS FILES FOUND: ${cssUrlsToFetch.length} */\n`;
      const cssPromises = cssUrlsToFetch.map(async (cssUrl) => {
        const cssContent = await fetchViaProxy(cssUrl);
        return `/* CSS FILE: ${cssUrl} */\n${cssContent.substring(0, 20000)}`;
      });
      
      const cssResults = await Promise.all(cssPromises);
      extraCss += cssResults.join('\n\n');
    }

    return { html: html.substring(0, 50000), extraCss, foundImages };

  } catch (error) {
    console.warn("Deep scraping failed, falling back to basic inference:", error);
    return { html: "", extraCss: "", foundImages: [] };
  }
}

export const analyzeBrandFromUrl = async (url: string): Promise<BrandAnalysis> => {
  try {
    const { html, extraCss, foundImages } = await fetchDeepSiteContent(url);
    
    let prompt = `Analyze the visual identity for the brand at this URL: ${url}.`;

    if (html) {
      prompt += `\n\nI have retrieved the raw HTML and External CSS from the site. 
      
      INSTRUCTIONS:
      1. CSS VARIABLES: Scan the CSS sections for :root variables (e.g. --pink: #c853cb). Use these EXACT hex codes for the color palette.
      2. FONTS: Look for font-family definitions in the CSS. If you see variables like --font-main: 'Sour Gummy', extract 'Sour Gummy'.
      3. LOGO: Look in the HTML for <img class="logo">, <a class="brand">, or use the list of found images below.
      4. IMAGES: Select the best photography images from the list below or the HTML.
      
      POTENTIAL IMAGES FOUND IN HTML:
      ${JSON.stringify(foundImages)}

      RAW SITE CONTENT (HTML + CSS):
      \`\`\`html
      ${html}
      \`\`\`
      
      \`\`\`css
      ${extraCss}
      \`\`\`
      `;
    } else {
      prompt += `\n\nCould not scrape site code. Please infer the brand style from the URL and common design patterns for this industry.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: brandSchema,
        temperature: 0.1, // Very low temp to force strict extraction from code
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    const rawAnalysis = JSON.parse(text) as BrandAnalysis;

    // Post-process URLs to make them absolute
    const normalizedAnalysis: BrandAnalysis = {
      ...rawAnalysis,
      logoUrl: rawAnalysis.logoUrl ? normalizeUrl(rawAnalysis.logoUrl, url) : undefined,
      images: (rawAnalysis.images || [])
        .map(img => normalizeUrl(img, url))
        .filter(img => img.startsWith('http')),
      visualHints: {
        boxShadows: rawAnalysis.visualHints?.boxShadows?.length ? rawAnalysis.visualHints.boxShadows : ['none', '0 4px 6px -1px rgba(0,0,0,0.1)'],
        borderRadii: rawAnalysis.visualHints?.borderRadii?.length ? rawAnalysis.visualHints.borderRadii : ['0px', '0.5rem'],
        textShadows: rawAnalysis.visualHints?.textShadows?.length ? rawAnalysis.visualHints.textShadows : ['none']
      }
    };

    return normalizedAnalysis;
  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    throw error;
  }
};
