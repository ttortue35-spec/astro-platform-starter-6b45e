import { useState, useEffect, useRef, useCallback } from 'react';
import { metaCrashService, type PredictionSignal, type AnalysisResult, type MetaCrashHistoryData } from './MetaCrashAnalysisService';

interface PredictionHistory {
    signal: PredictionSignal;
    id: number;
}

export default function PredictionDashboard() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [predictions, setPredictions] = useState<PredictionHistory[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
    const [historyData, setHistoryData] = useState<MetaCrashHistoryData[]>([]);
    const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const idCounter = useRef(0);

    // Auth check
    useEffect(() => {
        const auth = sessionStorage.getItem('predictor_auth');
        if (auth !== 'true') {
            window.location.href = '/predictor/login';
        } else {
            setIsAuthenticated(true);
            // Initial analysis
            const data = metaCrashService.generateHistoricalData();
            setHistoryData(data);
            setAnalysis(metaCrashService.analyzeHistoricalData(data));
        }
    }, []);

    const startCooldown = useCallback(() => {
        setCooldown(180); // 3 minutes = 180 seconds
        cooldownRef.current = setInterval(() => {
            setCooldown((prev) => {
                if (prev <= 1) {
                    if (cooldownRef.current) clearInterval(cooldownRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    }, []);

    useEffect(() => {
        return () => {
            if (cooldownRef.current) clearInterval(cooldownRef.current);
        };
    }, []);

    const generateSignal = useCallback(() => {
        if (isGenerating || cooldown > 0) return;

        setIsGenerating(true);

        // Simulate analysis time
        setTimeout(() => {
            const signal = metaCrashService.generatePredictionSignal();
            const data = metaCrashService.generateHistoricalData();
            setHistoryData(data);
            setAnalysis(metaCrashService.analyzeHistoricalData(data));

            idCounter.current += 1;
            setPredictions((prev) => [{ signal, id: idCounter.current }, ...prev]);
            setIsGenerating(false);
            startCooldown();
        }, 1500 + Math.random() * 1500);
    }, [isGenerating, cooldown, startCooldown]);

    const handleLogout = () => {
        sessionStorage.removeItem('predictor_auth');
        window.location.href = '/predictor';
    };

    const formatCooldown = (seconds: number): string => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const getTrendLabel = (dir: string) => {
        if (dir === 'up') return 'Haussière';
        if (dir === 'down') return 'Baissière';
        return 'Stable';
    };

    const getTrendColor = (dir: string) => {
        if (dir === 'up') return 'text-green-400';
        if (dir === 'down') return 'text-red-400';
        return 'text-yellow-400';
    };

    const getTrendIcon = (dir: string) => {
        if (dir === 'up') return '↗';
        if (dir === 'down') return '↘';
        return '→';
    };

    if (!isAuthenticated) {
        return null;
    }

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="flex items-center justify-between px-4 py-3 border-b border-gray-800/50 bg-gray-900/30 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                        </svg>
                    </div>
                    <div>
                        <span className="text-sm font-bold text-white">BADIALLOVRAI</span>
                        <span className="text-xs text-amber-400 ml-1">PREDICTOR</span>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-500 hidden sm:block">MARCO</span>
                    <button
                        onClick={handleLogout}
                        className="text-xs text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
                    >
                        Déconnexion
                    </button>
                </div>
            </header>

            {/* Main content */}
            <main className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">
                {/* Analysis Panel */}
                {analysis && (
                    <div className="mb-6 p-4 rounded-xl bg-gray-900/50 border border-gray-800/50">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                                Analyse des 150 derniers tours
                            </h3>
                            <span className={`text-xs font-medium ${getTrendColor(analysis.trendDirection)}`}>
                                {getTrendIcon(analysis.trendDirection)} {getTrendLabel(analysis.trendDirection)}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="text-center p-2 rounded-lg bg-gray-800/30">
                                <div className="text-lg font-bold text-white">{analysis.avgCoefficient}x</div>
                                <div className="text-[10px] text-gray-500 mt-0.5">Coeff. moyen</div>
                            </div>
                            <div className="text-center p-2 rounded-lg bg-gray-800/30">
                                <div className="text-lg font-bold text-white">{analysis.volatility}</div>
                                <div className="text-[10px] text-gray-500 mt-0.5">Volatilité</div>
                            </div>
                            <div className="text-center p-2 rounded-lg bg-gray-800/30">
                                <div className="text-lg font-bold text-white">{analysis.mostFrequentRange}</div>
                                <div className="text-[10px] text-gray-500 mt-0.5">Plus fréquent</div>
                            </div>
                        </div>
                        {/* Mini chart - last 10 coefficients */}
                        <div className="mt-3 flex items-end gap-1 h-12">
                            {analysis.lastCoefficients.map((coef, i) => {
                                const maxCoef = Math.max(...analysis.lastCoefficients, 5);
                                const height = Math.max(8, (coef / maxCoef) * 48);
                                const color = coef >= 5 ? 'bg-green-500' : coef >= 2 ? 'bg-amber-500' : 'bg-red-500';
                                return (
                                    <div
                                        key={i}
                                        className="flex-1 flex flex-col items-center gap-0.5"
                                    >
                                        <span className="text-[8px] text-gray-600">{coef}x</span>
                                        <div
                                            className={`w-full rounded-sm ${color} opacity-70`}
                                            style={{ height: `${height}px` }}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Signal Button */}
                <div className="text-center mb-6">
                    <button
                        onClick={generateSignal}
                        disabled={isGenerating || cooldown > 0}
                        className={`
                            relative w-full py-4 px-6 rounded-xl font-bold text-base transition-all duration-300 cursor-pointer
                            ${isGenerating || cooldown > 0
                                ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                                : 'bg-gradient-to-r from-amber-500 to-orange-500 text-black hover:from-amber-400 hover:to-orange-400 hover:shadow-lg hover:shadow-amber-500/25 active:scale-[0.98]'
                            }
                        `}
                    >
                        {isGenerating ? (
                            <span className="flex items-center justify-center gap-2">
                                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Analyse en cours...
                            </span>
                        ) : cooldown > 0 ? (
                            <span className="flex items-center justify-center gap-2">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Prochain signal dans {formatCooldown(cooldown)}
                            </span>
                        ) : (
                            <span className="flex items-center justify-center gap-2">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                                </svg>
                                NOUVEAU SIGNAL
                            </span>
                        )}
                    </button>
                </div>

                {/* Predictions List */}
                <div className="space-y-4">
                    {predictions.length === 0 && !isGenerating && (
                        <div className="text-center py-12">
                            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-800/50 flex items-center justify-center">
                                <svg className="w-8 h-8 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                                </svg>
                            </div>
                            <p className="text-gray-500 text-sm">Appuyez sur <strong className="text-amber-400">Nouveau Signal</strong> pour générer une prédiction</p>
                        </div>
                    )}

                    {predictions.map(({ signal, id }) => (
                        <SignalCard key={id} signal={signal} />
                    ))}
                </div>
            </main>

            {/* Footer */}
            <footer className="text-center py-4 text-[10px] text-gray-700 border-t border-gray-800/30">
                BADIALLOVRAI PREDICTOR &copy; 2026 &mdash; Analyse IA MetaCrash
            </footer>
        </div>
    );
}

function SignalCard({ signal }: { signal: PredictionSignal }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        requestAnimationFrame(() => setVisible(true));
    }, []);

    return (
        <div
            className={`rounded-xl border border-amber-500/20 bg-gradient-to-br from-gray-900 to-gray-900/80 overflow-hidden transition-all duration-500 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
        >
            {/* Card header */}
            <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-500/5 border-b border-amber-500/10">
                <span className="text-base">⚡</span>
                <span className="text-sm font-bold text-amber-400">SIGNAL MetaCrash</span>
                <span className="text-base">⚡</span>
                <span className={`ml-auto text-[10px] font-medium ${getTrendColorStatic(signal.trendDirection)}`}>
                    {signal.trendDirection === 'up' ? '↗ Haussière' : signal.trendDirection === 'down' ? '↘ Baissière' : '→ Stable'}
                </span>
            </div>

            {/* Card body */}
            <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-xs text-gray-400">Heure</span>
                    </div>
                    <span className="text-sm font-bold text-white">{signal.heure}</span>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
                        </svg>
                        <span className="text-xs text-gray-400">Côte</span>
                    </div>
                    <span className="text-sm font-bold text-green-400">{signal.cote}</span>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                        </svg>
                        <span className="text-xs text-gray-400">Assurance</span>
                    </div>
                    <span className="text-sm font-bold text-amber-400">{signal.assurance}</span>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
                        </svg>
                        <span className="text-xs text-gray-400">Fiabilité</span>
                    </div>
                    <span className="text-sm font-bold text-purple-400">{signal.fiabilite}</span>
                </div>
            </div>
        </div>
    );
}

function getTrendColorStatic(dir: string): string {
    if (dir === 'up') return 'text-green-400';
    if (dir === 'down') return 'text-red-400';
    return 'text-yellow-400';
}
