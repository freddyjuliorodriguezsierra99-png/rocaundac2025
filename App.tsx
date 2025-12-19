
import React, { useState, useEffect } from 'react';
import { AppState } from './types';
import { GeminiService } from './services/geminiService';
import Camera from './components/Camera';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    aistudio?: AIStudio;
  }
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    image: null,
    analysis: null,
    videoUrl: null,
    isAnalyzing: false,
    isAnimating: false,
    error: null,
    animationProgress: ""
  });
  const [showCamera, setShowCamera] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const checkStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
    setIsStandalone(checkStandalone);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    if (isIOS && !checkStandalone) {
      setShowInstallGuide(true);
    }
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setDeferredPrompt(null);
    } else {
      setShowInstallGuide(true);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setState(prev => ({ ...prev, image: base64, analysis: null, videoUrl: null, error: null }));
        analyzeRock(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCapture = (base64: string) => {
    setState(prev => ({ ...prev, image: base64, analysis: null, videoUrl: null, error: null }));
    setShowCamera(false);
    analyzeRock(base64);
  };

  const analyzeRock = async (imageB64: string) => {
    if (window.aistudio) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) await window.aistudio.openSelectKey();
    }

    setState(prev => ({ ...prev, isAnalyzing: true, error: null }));
    try {
      const result = await GeminiService.analyzeRock(imageB64);
      setState(prev => ({ ...prev, analysis: result, isAnalyzing: false }));
    } catch (err: any) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        isAnalyzing: false, 
        error: "No se pudo identificar la roca. Intenta de nuevo con más luz." 
      }));
    }
  };

  const startAnimation = async () => {
    if (!state.image || !state.analysis) return;
    setState(prev => ({ ...prev, isAnimating: true, error: null }));
    try {
      const videoUrl = await GeminiService.animateRock(
        state.image, 
        `Crea un video profesional de esta roca ${state.analysis.name} en su entorno natural.`,
        (msg: string) => setState(prev => ({ ...prev, animationProgress: msg }))
      );
      setState(prev => ({ ...prev, videoUrl, isAnimating: false }));
    } catch (err: any) {
      setState(prev => ({ ...prev, isAnimating: false, error: "Error en la generación de video." }));
    }
  };

  const reset = () => {
    setState({
      image: null,
      analysis: null,
      videoUrl: null,
      isAnalyzing: false,
      isAnimating: false,
      error: null,
      animationProgress: ""
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 overflow-x-hidden">
      {!isStandalone && (deferredPrompt || showInstallGuide) && (
        <button 
          onClick={handleInstall}
          className="fixed top-20 right-4 z-40 bg-amber-500 text-slate-900 px-4 py-2 rounded-full font-black text-xs shadow-2xl animate-bounce flex items-center gap-2 border-2 border-slate-900"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
          INSTALAR APP
        </button>
      )}

      <header className="bg-slate-900 text-white p-4 sticky top-0 z-30 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <img src="https://cdn-icons-png.flaticon.com/512/3659/3659833.png" className="w-8 h-8" alt="logo" />
          <div>
            <h1 className="text-lg font-black tracking-tight leading-none uppercase">Undac Rocas</h1>
            <span className="text-[9px] text-amber-500 font-bold uppercase tracking-widest">Ing. Geológica</span>
          </div>
        </div>
        <button onClick={reset} className="p-2 hover:bg-white/10 rounded-full transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </header>

      <main className="flex-1 p-4 md:p-8 max-w-4xl mx-auto w-full space-y-6 pb-20">
        {!state.image ? (
          <div className="flex flex-col items-center justify-center py-10 space-y-8 text-center">
            <div className="w-48 h-48 bg-white rounded-full shadow-inner border border-slate-100 flex items-center justify-center relative">
              <div className="absolute inset-0 bg-amber-500/5 blur-3xl rounded-full animate-pulse"></div>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              </svg>
            </div>
            
            <div className="space-y-2">
              <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Escáner de Campo</h2>
              <p className="text-slate-500 font-medium px-4 text-sm">Captura una roca para identificar su origen y propiedades químicas.</p>
            </div>

            <div className="grid gap-4 w-full px-4">
              <button 
                onClick={() => setShowCamera(true)}
                className="bg-slate-900 text-white py-5 rounded-[2rem] font-black text-lg shadow-xl active:scale-95 transition-transform flex items-center justify-center gap-3"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
                TOMAR FOTO
              </button>
              <label className="bg-white border-2 border-slate-200 py-5 rounded-[2rem] font-bold text-slate-600 shadow-sm flex items-center justify-center gap-3 cursor-pointer active:bg-slate-50">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
                SUBIR GALERÍA
                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="relative aspect-square rounded-[2.5rem] overflow-hidden shadow-2xl bg-white border-4 border-white">
              <img src={state.image} alt="Target" className="w-full h-full object-cover" />
              {state.isAnalyzing && (
                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md flex flex-col items-center justify-center text-white">
                  <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                  <p className="font-black tracking-widest text-xs uppercase">Escaneando Minerales...</p>
                </div>
              )}
            </div>

            {state.error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-xs font-bold border border-red-100 text-center">
                {state.error}
              </div>
            )}

            {state.analysis && (
              <div className="space-y-4">
                <div className="bg-white p-6 rounded-[2rem] shadow-lg border border-slate-100">
                  <div className="flex justify-between items-start mb-4">
                    <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter leading-none">{state.analysis.name}</h2>
                    <span className="bg-slate-900 text-amber-500 px-3 py-1 rounded-full text-[9px] font-black uppercase">
                      {state.analysis.type}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-3 rounded-2xl">
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Textura</p>
                      <p className="text-[11px] font-bold text-slate-700">{state.analysis.texture}</p>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-2xl">
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Composición</p>
                      <p className="text-[11px] font-bold text-slate-700">{state.analysis.composition}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-[2rem] shadow-lg border border-slate-100">
                  <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Diagnóstico Físico</h3>
                  <div className="flex flex-wrap gap-2">
                    {state.analysis.characteristics.map((c, i) => (
                      <span key={i} className="bg-amber-100 text-amber-800 text-[10px] font-bold px-3 py-1 rounded-lg">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900 text-white p-6 rounded-[2.5rem] shadow-xl">
                  <h3 className="text-amber-500 text-[9px] font-black uppercase tracking-widest mb-2">Formación Geológica</h3>
                  <p className="text-xs text-slate-300 leading-relaxed font-medium italic">
                    "{state.analysis.geologicalContext}"
                  </p>
                </div>

                {state.videoUrl ? (
                  <div className="rounded-[2.5rem] overflow-hidden shadow-2xl bg-black aspect-video border-4 border-white">
                    <video src={state.videoUrl} controls autoPlay loop className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <button 
                    onClick={startAnimation}
                    disabled={state.isAnimating}
                    className="w-full bg-amber-500 text-slate-900 py-5 rounded-[2rem] font-black shadow-xl active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3"
                  >
                    {state.isAnimating ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
                        {state.animationProgress}
                      </span>
                    ) : "GENERAR MODELO 3D"}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {showInstallGuide && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowInstallGuide(false)}>
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 space-y-6 animate-in slide-in-from-bottom-full duration-500" onClick={e => e.stopPropagation()}>
            <div className="text-center space-y-2">
              <div className="bg-amber-100 w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-black text-slate-900">Instalar en tu iPhone</h3>
              <p className="text-sm text-slate-500">Sigue estos pasos para usar Undac Rocas como una app real:</p>
            </div>
            
            <ol className="space-y-4 text-sm font-bold text-slate-700">
              <li className="flex items-center gap-3">
                <span className="bg-slate-900 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px]">1</span>
                Toca el botón "Compartir" abajo.
              </li>
              <li className="flex items-center gap-3">
                <span className="bg-slate-900 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px]">2</span>
                Busca y elige <span className="text-slate-900 font-black">"Agregar a inicio"</span>.
              </li>
              <li className="flex items-center gap-3">
                <span className="bg-slate-900 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px]">3</span>
                Pulsa <span className="text-blue-500 font-black">"Agregar"</span> arriba a la derecha.
              </li>
            </ol>

            <button 
              onClick={() => setShowInstallGuide(false)}
              className="w-full bg-slate-100 py-4 rounded-2xl font-bold text-slate-500"
            >
              ENTENDIDO
            </button>
          </div>
        </div>
      )}

      {showCamera && (
        <Camera onCapture={handleCapture} onClose={() => setShowCamera(false)} />
      )}
    </div>
  );
};

export default App;
