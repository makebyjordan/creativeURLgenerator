
import React, { useState, useEffect } from 'react';
import { analyzeBrandFromUrl } from './services/geminiService';
import { BrandAnalysis, DesignConfig, AdContent, AspectRatio, DEFAULT_ASSETS, CustomText } from './types';
import PreviewCanvas from './components/PreviewCanvas';
import { Search, Palette, Type, Layout, Download, Loader2, Sparkles, AlertCircle, ImageIcon, ImagePlus, X, Wand2, Upload, Plus, Trash2, RotateCcw } from 'lucide-react';

const App: React.FC = () => {
  // --- State ---
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [brandAssets, setBrandAssets] = useState<BrandAnalysis | null>(null);
  const [customLogo, setCustomLogo] = useState<string | null>(null);
  const [customImage, setCustomImage] = useState<string | null>(null);
  
  const [designConfig, setDesignConfig] = useState<DesignConfig>({
    backgroundColor: '#FFFFFF',
    textColor: '#1F2937',
    ctaColor: '#3B82F6',
    fontFamily: 'Inter, sans-serif',
    // Default visual styles
    containerShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
    containerRadius: '0px',
    buttonShadow: 'none',
    buttonRadius: '9999px',
    titleEffect: 'none',
  });

  const [adContent, setAdContent] = useState<AdContent>({
    title: 'Transform Your Workflow',
    subtitle: 'AI-Powered Automation',
    body: 'Stop wasting time on manual tasks. Let our intelligent system handle the heavy lifting so you can focus on strategy.',
    ctaText: 'Get Started Free',
    targetUrl: 'www.example.com',
    footerText: 'www.yourwebsite.com',
    logo: '',
    image: '',
    logoPosition: { x: 24, y: 24 },
    customTexts: [],
    positions: {}
  });

  const [activeTab, setActiveTab] = useState<AspectRatio>('1:1');

  // --- Effects ---
  
  // Dynamically load Google Fonts when the selected font changes
  useEffect(() => {
    const font = designConfig.fontFamily;
    if (!font || font === 'sans-serif' || font === 'serif') return;

    // Extract font name (e.g., "'Sour Gummy', sans-serif" -> "Sour Gummy")
    const fontName = font.split(',')[0].replace(/['"]/g, '').trim();
    
    // Create or update link tag
    const linkId = 'dynamic-google-font';
    let link = document.getElementById(linkId) as HTMLLinkElement;
    
    if (!link) {
      link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }

    // Construct Google Fonts URL (simple heuristic)
    const formattedName = fontName.replace(/\s+/g, '+');
    // We request multiple weights to be safe
    link.href = `https://fonts.googleapis.com/css2?family=${formattedName}:wght@300;400;500;600;700&display=swap`;
    
  }, [designConfig.fontFamily]);

  // --- Handlers ---

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    
    setIsLoading(true);
    setError(null);
    try {
      const analysis = await analyzeBrandFromUrl(url);
      setBrandAssets(analysis);
      
      // Auto-assign defaults based on analysis
      setDesignConfig({
        backgroundColor: analysis.colors[0] || '#FFFFFF',
        textColor: analysis.colors[1] || '#000000',
        ctaColor: analysis.colors[2] || '#3B82F6',
        fontFamily: analysis.fonts[0] || 'sans-serif',
        // Assign first detected visual hint if available, else defaults
        containerShadow: analysis.visualHints.boxShadows[1] || '0 4px 6px -1px rgba(0,0,0,0.1)',
        containerRadius: analysis.visualHints.borderRadii[0] || '0px',
        buttonShadow: 'none',
        buttonRadius: analysis.visualHints.borderRadii[1] || '9999px',
        titleEffect: 'none',
      });
      
      // Auto-assign detected assets if available
      setAdContent(prev => ({
        ...prev,
        logo: analysis.logoUrl || '',
        targetUrl: url.replace(/^https?:\/\//, ''),
        footerText: url.replace(/^https?:\/\//, '').replace(/\/$/, ''),
        logoPosition: { x: 24, y: 24 },
        positions: {} // Reset positions on new analysis
      }));

    } catch (err) {
      console.error(err);
      setError("Failed to analyze URL. Using default assets.");
      setBrandAssets(DEFAULT_ASSETS);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'image') => {
    const file = e.target.files?.[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      if (type === 'logo') {
        setCustomLogo(objectUrl);
      } else {
        setCustomImage(objectUrl);
      }
      setAdContent(prev => ({
        ...prev,
        [type]: objectUrl
      }));
    }
  };

  const handleDownload = () => {
    // Simple HTML export logic
    const element = document.getElementById('preview-container');
    if (element) {
      const htmlContent = element.innerHTML;
      const fullHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <script src="https://cdn.tailwindcss.com"></script>
            ${designConfig.fontFamily !== 'sans-serif' ? `<link href="${(document.getElementById('dynamic-google-font') as HTMLLinkElement)?.href}" rel="stylesheet">` : ''}
          </head>
          <body style="display:flex;justify-content:center;align-items:center;min-height:100vh;">
            ${htmlContent}
          </body>
        </html>
      `;
      const blob = new Blob([fullHtml], { type: 'text/html' });
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = `ad-creative-${activeTab.replace(':', '-')}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const addCustomText = () => {
    const newText: CustomText = {
      id: Date.now().toString(),
      text: 'New Text Layer',
      x: 50,
      y: 50,
      fontSize: 16,
      fontWeight: '500'
    };
    setAdContent(prev => ({
      ...prev,
      customTexts: [...prev.customTexts, newText]
    }));
  };

  const updateCustomText = (id: string, updates: Partial<CustomText>) => {
    setAdContent(prev => ({
      ...prev,
      customTexts: prev.customTexts.map(t => t.id === id ? { ...t, ...updates } : t)
    }));
  };

  const removeCustomText = (id: string) => {
    setAdContent(prev => ({
      ...prev,
      customTexts: prev.customTexts.filter(t => t.id !== id)
    }));
  };

  const handleItemMove = (id: string, x: number, y: number) => {
    if (id === 'logo') {
      setAdContent(prev => ({ ...prev, logoPosition: { x, y } }));
    } else if (['title', 'subtitle', 'body', 'cta', 'footer'].includes(id)) {
      setAdContent(prev => ({
        ...prev,
        positions: {
          ...prev.positions,
          [id]: { x, y }
        }
      }));
    } else {
      updateCustomText(id, { x, y });
    }
  };

  const resetLayout = () => {
    setAdContent(prev => ({
      ...prev,
      positions: {}
    }));
  };

  // --- Render Helpers ---

  const ColorSelect = ({ label, value, onChange, options }: { label: string, value: string, onChange: (val: string) => void, options: string[] }) => (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <div className="flex items-center gap-2">
        <input 
          type="color" 
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-10 p-0 border-0 rounded overflow-hidden cursor-pointer shadow-sm"
        />
        <select 
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border bg-white"
        >
          {options.map((color, idx) => (
            <option key={`${color}-${idx}`} value={color}>{color}</option>
          ))}
          <option value="#FFFFFF">#FFFFFF (White)</option>
          <option value="#000000">#000000 (Black)</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="h-screen flex flex-col bg-gray-50 overflow-hidden">
      {/* Header */}
      <header className="flex-none bg-white border-b border-gray-200 z-50">
        <div className="max-w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">BrandAssets Generator</h1>
          </div>
          <div className="text-sm text-gray-500">
            Powered by Gemini
          </div>
        </div>
      </header>

      {/* Main Layout - Split Pane */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Left Sidebar: Controls (Fixed width, scrollable) */}
        <div className="w-[400px] flex-none h-full overflow-y-auto bg-white border-r border-gray-200 p-6 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10 scrollbar-thin scrollbar-thumb-gray-200">
          <div className="flex flex-col gap-8 pb-10">
            
            {/* Step 1: Input */}
            <section className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-gray-800">
                <Search className="w-5 h-5 text-indigo-500" />
                Source Analysis
              </h2>
              <form onSubmit={handleAnalyze} className="flex flex-col gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company URL</label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://example.com"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="flex-1 rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2"
                      required
                    />
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="bg-indigo-600 text-white px-3 py-2 rounded-md hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center min-w-[80px] transition-colors"
                    >
                      {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Analyze'}
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    We scrape external CSS & HTML to find exact assets.
                  </p>
                </div>
                {error && (
                  <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 p-2 rounded border border-amber-200">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                  </div>
                )}
                {brandAssets && (
                  <div className="text-xs text-green-600 bg-green-50 p-2 rounded border border-green-200 leading-relaxed">
                    <strong>Analysis:</strong> {brandAssets.styleDescription}
                  </div>
                )}
              </form>
            </section>

            {/* Step 2: Media Assets */}
            {brandAssets && (
              <section className="bg-gray-50 p-4 rounded-xl border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-gray-800">
                  <ImageIcon className="w-5 h-5 text-indigo-500" />
                  Media Assets
                </h2>

                <div className="space-y-6">
                  {/* Logo Selection */}
                  <div>
                     <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium text-gray-700">Logo</label>
                        <label className="text-xs text-indigo-600 cursor-pointer hover:underline flex items-center gap-1">
                          <Upload className="w-3 h-3" /> Upload
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'logo')} />
                        </label>
                     </div>
                     
                     <div className="flex gap-2 overflow-x-auto pb-2">
                        {brandAssets.logoUrl ? (
                         <div 
                            onClick={() => setAdContent(prev => ({...prev, logo: brandAssets.logoUrl || ''}))}
                            className={`flex-none w-20 h-20 p-2 border rounded-lg cursor-pointer transition-all flex items-center justify-center bg-white ${adContent.logo === brandAssets.logoUrl ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200 hover:bg-gray-100'}`}
                            title="Detected Logo"
                          >
                           <img src={brandAssets.logoUrl} alt="Detected Logo" className="max-h-full max-w-full object-contain" />
                         </div>
                       ) : null}

                       {customLogo && (
                         <div 
                            onClick={() => setAdContent(prev => ({...prev, logo: customLogo}))}
                            className={`flex-none w-20 h-20 p-2 border rounded-lg cursor-pointer transition-all flex items-center justify-center bg-white ${adContent.logo === customLogo ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200 hover:bg-gray-100'}`}
                            title="Custom Logo"
                          >
                           <img src={customLogo} alt="Custom Logo" className="max-h-full max-w-full object-contain" />
                         </div>
                       )}
                     </div>
                     <p className="text-xs text-gray-400 mt-1">
                       {adContent.logo ? "Logo active. Drag to move on canvas." : "No logo selected."}
                     </p>
                  </div>

                  {/* Image Grid */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium text-gray-700">Background</label>
                        <label className="text-xs text-indigo-600 cursor-pointer hover:underline flex items-center gap-1">
                          <Upload className="w-3 h-3" /> Upload
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'image')} />
                        </label>
                    </div>
                    {brandAssets.images.length > 0 || customImage ? (
                      <div className="grid grid-cols-3 gap-2">
                        <div 
                          onClick={() => setAdContent(prev => ({...prev, image: ''}))}
                          className={`aspect-square border rounded-lg flex items-center justify-center cursor-pointer transition-all bg-white ${!adContent.image ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200 hover:bg-gray-100'}`}
                          title="Remove Background Image"
                        >
                          <X className="w-5 h-5 text-gray-400" />
                        </div>
                        
                        {customImage && (
                          <div 
                            onClick={() => setAdContent(prev => ({...prev, image: customImage}))}
                            className={`aspect-square border rounded-lg overflow-hidden cursor-pointer relative group transition-all bg-white ${adContent.image === customImage ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200'}`}
                            title="Custom Background"
                          >
                            <img src={customImage} alt="Custom Bg" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                          </div>
                        )}

                        {brandAssets.images.map((img, idx) => (
                          <div 
                            key={idx}
                            onClick={() => setAdContent(prev => ({...prev, image: img}))}
                            className={`aspect-square border rounded-lg overflow-hidden cursor-pointer relative group transition-all bg-white ${adContent.image === img ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200'}`}
                          >
                            <img src={img} alt={`Asset ${idx}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-400 italic">No usable images found.</p>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Step 3: Visual Effects */}
             {brandAssets && (
              <section className="bg-gray-50 p-4 rounded-xl border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-gray-800">
                  <Wand2 className="w-5 h-5 text-indigo-500" />
                  Visual Effects
                </h2>
                
                <div className="space-y-4">
                  {/* Container Effects */}
                  <div>
                     <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Card Style</label>
                     <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-gray-500 mb-1 block">Shadow</label>
                          <select
                            value={designConfig.containerShadow}
                            onChange={(e) => setDesignConfig(prev => ({ ...prev, containerShadow: e.target.value }))}
                            className="w-full text-xs p-2 rounded border border-gray-300"
                          >
                            <option value="none">None</option>
                            <option value="0 4px 6px -1px rgba(0,0,0,0.1)">Soft</option>
                            <option value="0 20px 25px -5px rgba(0,0,0,0.1)">Heavy</option>
                            <option value="0px 0px 15px rgba(0,0,0,0.2)">Glow</option>
                            {brandAssets.visualHints.boxShadows.map((s, i) => (
                               s !== 'none' && <option key={i} value={s}>Detected {i+1}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] text-gray-500 mb-1 block">Corners</label>
                           <select
                            value={designConfig.containerRadius}
                            onChange={(e) => setDesignConfig(prev => ({ ...prev, containerRadius: e.target.value }))}
                            className="w-full text-xs p-2 rounded border border-gray-300"
                          >
                            <option value="0px">Square</option>
                            <option value="8px">Rounded</option>
                            <option value="24px">Curved</option>
                             {brandAssets.visualHints.borderRadii.map((r, i) => (
                               <option key={i} value={r}>Detected {i+1}</option>
                            ))}
                          </select>
                        </div>
                     </div>
                  </div>

                  {/* Button Effects */}
                   <div>
                     <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Button Style</label>
                     <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-gray-500 mb-1 block">Shadow</label>
                          <select
                            value={designConfig.buttonShadow}
                            onChange={(e) => setDesignConfig(prev => ({ ...prev, buttonShadow: e.target.value }))}
                            className="w-full text-xs p-2 rounded border border-gray-300"
                          >
                            <option value="none">None</option>
                            <option value="0 4px 6px -1px rgba(0,0,0,0.2)">Soft</option>
                            <option value="4px 4px 0px rgba(0,0,0,0.8)">Retro / Hard</option>
                            {brandAssets.visualHints.boxShadows.map((s, i) => (
                               s !== 'none' && <option key={i} value={s}>Detected {i+1}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] text-gray-500 mb-1 block">Shape</label>
                           <select
                            value={designConfig.buttonRadius}
                            onChange={(e) => setDesignConfig(prev => ({ ...prev, buttonRadius: e.target.value }))}
                            className="w-full text-xs p-2 rounded border border-gray-300"
                          >
                            <option value="0px">Square</option>
                            <option value="8px">Rounded</option>
                            <option value="9999px">Pill</option>
                             {brandAssets.visualHints.borderRadii.map((r, i) => (
                               <option key={i} value={r}>Detected {i+1}</option>
                            ))}
                          </select>
                        </div>
                     </div>
                  </div>

                  {/* Title Effects */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Title Effect</label>
                    <select
                       value={designConfig.titleEffect}
                       onChange={(e) => setDesignConfig(prev => ({ ...prev, titleEffect: e.target.value }))}
                       className="w-full text-xs p-2 rounded border border-gray-300"
                    >
                       <option value="none">None</option>
                       <option value="2px 2px 4px rgba(0,0,0,0.3)">Soft Shadow</option>
                       <option value="2px 2px 0px rgba(0,0,0,1)">Hard Shadow</option>
                       <option value="0 0 10px rgba(255,255,255,0.8)">Glow (for dark bg)</option>
                       {brandAssets.visualHints.textShadows.map((t, i) => (
                         t !== 'none' && <option key={i} value={t}>Detected {i+1}</option>
                       ))}
                    </select>
                  </div>

                </div>
              </section>
            )}

            {/* Step 4: Config */}
            {brandAssets && (
              <section className="bg-gray-50 p-4 rounded-xl border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-gray-800">
                  <Palette className="w-5 h-5 text-indigo-500" />
                  Brand Colors & Fonts
                </h2>
                
                <div className="space-y-4">
                  <ColorSelect 
                    label="Background Color"
                    value={designConfig.backgroundColor}
                    onChange={(val) => setDesignConfig(prev => ({ ...prev, backgroundColor: val }))}
                    options={brandAssets.colors}
                  />
                  
                  <ColorSelect 
                    label="Text Color"
                    value={designConfig.textColor}
                    onChange={(val) => setDesignConfig(prev => ({ ...prev, textColor: val }))}
                    options={brandAssets.colors}
                  />
                  
                  <ColorSelect 
                    label="CTA Button Color"
                    value={designConfig.ctaColor}
                    onChange={(val) => setDesignConfig(prev => ({ ...prev, ctaColor: val }))}
                    options={brandAssets.colors}
                  />

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-gray-700">Typography</label>
                    <select
                      value={designConfig.fontFamily}
                      onChange={(e) => setDesignConfig(prev => ({ ...prev, fontFamily: e.target.value }))}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border bg-white"
                    >
                      {brandAssets.fonts.map((font, idx) => (
                        <option key={idx} value={font}>{font}</option>
                      ))}
                      <option value="sans-serif">System Sans</option>
                      <option value="serif">System Serif</option>
                    </select>
                  </div>
                </div>
              </section>
            )}

            {/* Step 5: Content */}
            <section className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-800">
                  <Type className="w-5 h-5 text-indigo-500" />
                  Content Editor
                </h2>
                {Object.keys(adContent.positions || {}).length > 0 && (
                  <button 
                    onClick={resetLayout}
                    className="text-xs flex items-center gap-1 text-gray-500 hover:text-indigo-600 transition-colors"
                    title="Reset to auto-layout"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset Layout
                  </button>
                )}
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase">Headline (H2)</label>
                  <input
                    type="text"
                    value={adContent.title}
                    onChange={(e) => setAdContent(prev => ({ ...prev, title: e.target.value }))}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase">Subheadline (H3)</label>
                  <input
                    type="text"
                    value={adContent.subtitle}
                    onChange={(e) => setAdContent(prev => ({ ...prev, subtitle: e.target.value }))}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase">Body Text</label>
                  <textarea
                    rows={3}
                    value={adContent.body}
                    onChange={(e) => setAdContent(prev => ({ ...prev, body: e.target.value }))}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 uppercase">CTA Text</label>
                    <input
                      type="text"
                      value={adContent.ctaText}
                      onChange={(e) => setAdContent(prev => ({ ...prev, ctaText: e.target.value }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 uppercase">Footer Website/Text</label>
                    <input
                      type="text"
                      value={adContent.footerText}
                      onChange={(e) => setAdContent(prev => ({ ...prev, footerText: e.target.value }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                      placeholder="Displayed at the bottom"
                    />
                  </div>
                </div>

                {/* Additional Text Layers Control */}
                <div className="pt-4 border-t border-gray-200 mt-4">
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-medium text-gray-500 uppercase">Additional Text Layers</label>
                    <button 
                      onClick={addCustomText}
                      className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      <Plus className="w-3 h-3" /> Add Text
                    </button>
                  </div>
                  
                  {adContent.customTexts.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">No extra text layers added.</p>
                  ) : (
                    <div className="space-y-3">
                      {adContent.customTexts.map((text) => (
                        <div key={text.id} className="bg-white p-2 rounded border border-gray-200 shadow-sm">
                           <div className="flex gap-2 mb-2">
                              <input 
                                type="text" 
                                value={text.text}
                                onChange={(e) => updateCustomText(text.id, { text: e.target.value })}
                                className="flex-1 text-sm border-b border-gray-200 focus:border-indigo-500 outline-none pb-1"
                              />
                              <button onClick={() => removeCustomText(text.id)} className="text-red-400 hover:text-red-600">
                                <Trash2 className="w-4 h-4" />
                              </button>
                           </div>
                           <div className="flex gap-2 items-center">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-gray-400">Size</span>
                                <input 
                                  type="number" 
                                  value={text.fontSize} 
                                  onChange={(e) => updateCustomText(text.id, { fontSize: parseInt(e.target.value) })}
                                  className="w-12 text-xs border rounded p-1"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-gray-400">Weight</span>
                                <select 
                                  value={text.fontWeight}
                                  onChange={(e) => updateCustomText(text.id, { fontWeight: e.target.value as any })}
                                  className="text-xs border rounded p-1"
                                >
                                  <option value="300">Light</option>
                                  <option value="400">Regular</option>
                                  <option value="500">Medium</option>
                                  <option value="600">SemiBold</option>
                                  <option value="700">Bold</option>
                                </select>
                              </div>
                           </div>
                           <p className="text-[10px] text-gray-400 mt-1">Drag text on canvas to position.</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            </section>
          </div>
        </div>

        {/* Right Preview Area (Flexible width, scrollable) */}
        <div className="flex-1 h-full overflow-y-auto bg-gray-50 p-6 flex flex-col gap-6">
          
          {/* Top Bar inside Right Pane */}
          <div className="w-full max-w-4xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100 sticky top-0 z-30">
            <div className="flex bg-gray-100 p-1 rounded-lg">
              {(['1:1', '9:16', '16:9'] as AspectRatio[]).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setActiveTab(ratio)}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                    activeTab === ratio 
                      ? 'bg-white text-indigo-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Layout className="w-4 h-4" />
                    {ratio}
                  </span>
                </button>
              ))}
            </div>
            
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors text-sm font-medium shadow-md"
            >
              <Download className="w-4 h-4" />
              Download HTML
            </button>
          </div>

          {/* Canvas Wrapper */}
          <div className="flex-1 flex items-center justify-center min-h-[500px]">
             <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
                <PreviewCanvas 
                  id="preview-container"
                  content={adContent}
                  config={designConfig}
                  aspectRatio={activeTab}
                  onItemMove={handleItemMove}
                />
             </div>
          </div>

          <div className="text-center text-sm text-gray-400 pb-8">
             Preview Mode • {activeTab} Aspect Ratio
          </div>

        </div>

      </main>
    </div>
  );
};

export default App;
