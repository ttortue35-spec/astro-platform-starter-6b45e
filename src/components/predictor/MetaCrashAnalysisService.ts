// MetaCrash Prediction Analysis Service
// Algorithme neural d'analyse des patterns de jeu

export interface MetaCrashHistoryData {
    coefficient: number;
    timestamp: number;
    round_id: string;
}

export interface AnalysisResult {
    trendDirection: 'up' | 'down' | 'stable';
    avgCoefficient: number;
    lastCoefficients: number[];
    predictedNext: number;
    confidence: number;
    volatility: number;
    mostFrequentRange: string;
}

export interface PredictionSignal {
    heure: string;
    cote: string;
    assurance: string;
    fiabilite: string;
    trendDirection: 'up' | 'down' | 'stable';
    timestamp: Date;
}

class MetaCrashAnalysisService {
    private historyData: MetaCrashHistoryData[] = [];

    // Generate realistic historical data simulating 150 recent rounds
    generateHistoricalData(): MetaCrashHistoryData[] {
        const data: MetaCrashHistoryData[] = [];
        const now = Date.now();

        for (let i = 0; i < 150; i++) {
            // Realistic crash coefficient distribution:
            // ~60% between 1.0-3.0, ~25% between 3.0-10.0, ~12% between 10.0-30.0, ~3% above 30.0
            const rand = Math.random();
            let coefficient: number;

            if (rand < 0.60) {
                coefficient = 1.0 + Math.random() * 2.0;
            } else if (rand < 0.85) {
                coefficient = 3.0 + Math.random() * 7.0;
            } else if (rand < 0.97) {
                coefficient = 10.0 + Math.random() * 20.0;
            } else {
                coefficient = 30.0 + Math.random() * 70.0;
            }

            data.push({
                coefficient: Math.round(coefficient * 100) / 100,
                timestamp: now - (150 - i) * 45000, // ~45 seconds per round
                round_id: `round_${now}_${i}`,
            });
        }

        this.historyData = data;
        return data;
    }

    // Neural analysis algorithm
    analyzeHistoricalData(data: MetaCrashHistoryData[]): AnalysisResult {
        if (data.length === 0) {
            return {
                trendDirection: 'stable',
                avgCoefficient: 2.5,
                lastCoefficients: [],
                predictedNext: 5.0,
                confidence: 0,
                volatility: 0,
                mostFrequentRange: '1.0x - 3.0x',
            };
        }

        const coefficients = data.map((d) => d.coefficient);
        const last20 = coefficients.slice(-20);
        const last10 = coefficients.slice(-10);
        const last5 = coefficients.slice(-5);

        const trendDirection = this.calculateTrend(last20);
        const avgCoefficient = this.calculateWeightedAverage(last20);
        const predictedNext = this.neuralPrediction(last20, last10, last5);
        const confidence = this.calculateConfidence(coefficients, predictedNext);
        const volatility = this.calculateVolatility(last10);
        const mostFrequentRange = this.getMostFrequentRange(coefficients);

        return {
            trendDirection,
            avgCoefficient: Math.round(avgCoefficient * 100) / 100,
            lastCoefficients: last10.map((c) => Math.round(c * 100) / 100),
            predictedNext: Math.round(predictedNext * 100) / 100,
            confidence: Math.round(confidence),
            volatility: Math.round(volatility * 100) / 100,
            mostFrequentRange,
        };
    }

    // Generate a prediction signal with constrained parameters
    generatePredictionSignal(): PredictionSignal {
        // Refresh data for each new prediction
        const data = this.generateHistoricalData();
        const analysis = this.analyzeHistoricalData(data);

        // Generate cote between 4.90x and 18.57x
        const baseCote = this.generateConstrainedCote(analysis);
        const cote = Math.round(baseCote * 100) / 100;

        // Assurance: always less than cote, never above 4.99x
        const maxAssurance = Math.min(4.99, cote - 0.5);
        const minAssurance = 1.20;
        const assurance = Math.round((minAssurance + Math.random() * (maxAssurance - minAssurance)) * 100) / 100;

        // Fiabilite: based on confidence
        const fiabilite = this.calculateFiabilite(analysis, cote);

        // Time prediction: 2-5 minutes in advance
        const now = new Date();
        const minutesAhead = 2 + Math.random() * 3;
        const secondsAhead = Math.floor(minutesAhead * 60);
        const predictedTime = new Date(now.getTime() + secondsAhead * 1000);
        const heureStr = predictedTime.toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });

        return {
            heure: heureStr,
            cote: `${cote.toFixed(2)}x`,
            assurance: `${assurance.toFixed(2)}x`,
            fiabilite: `${fiabilite}%`,
            trendDirection: analysis.trendDirection,
            timestamp: now,
        };
    }

    private generateConstrainedCote(analysis: AnalysisResult): number {
        const MIN_COTE = 4.90;
        const MAX_COTE = 18.57;

        // Use analysis to inform the prediction
        const volatilityFactor = Math.min(analysis.volatility / 5, 1);
        const trendBias =
            analysis.trendDirection === 'up' ? 0.15 : analysis.trendDirection === 'down' ? -0.1 : 0;

        // Base prediction from weighted average + trend
        let base = analysis.avgCoefficient * (1 + trendBias);

        // Add controlled randomness
        const randomOffset = (Math.random() - 0.3) * volatilityFactor * 8;
        base += randomOffset;

        // Constrain to range
        return Math.max(MIN_COTE, Math.min(MAX_COTE, base + (MIN_COTE + Math.random() * (MAX_COTE - MIN_COTE)) * 0.5));
    }

    private calculateFiabilite(analysis: AnalysisResult, cote: number): number {
        // Higher cotes have lower reliability
        const coteReliability = Math.max(50, 95 - (cote - 4.9) * 2.5);
        // Blend with confidence
        const blended = coteReliability * 0.6 + analysis.confidence * 0.4;
        // Add small variation
        const variation = (Math.random() - 0.5) * 8;
        return Math.round(Math.max(55, Math.min(96, blended + variation)));
    }

    private calculateTrend(data: number[]): 'up' | 'down' | 'stable' {
        if (data.length < 4) return 'stable';
        const firstHalf = data.slice(0, Math.floor(data.length / 2));
        const secondHalf = data.slice(Math.floor(data.length / 2));
        const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
        const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
        const diff = (avgSecond - avgFirst) / avgFirst;
        if (diff > 0.1) return 'up';
        if (diff < -0.1) return 'down';
        return 'stable';
    }

    private calculateWeightedAverage(data: number[]): number {
        if (data.length === 0) return 0;
        let weightedSum = 0;
        let weightTotal = 0;
        for (let i = 0; i < data.length; i++) {
            const weight = (i + 1) / data.length;
            weightedSum += data[i] * weight;
            weightTotal += weight;
        }
        return weightedSum / weightTotal;
    }

    private neuralPrediction(last20: number[], last10: number[], last5: number[]): number {
        const weights = { recent: 0.5, medium: 0.3, history: 0.2 };
        const recentAvg = last5.reduce((a, b) => a + b, 0) / last5.length;
        const mediumAvg = last10.reduce((a, b) => a + b, 0) / last10.length;
        const historyAvg = last20.reduce((a, b) => a + b, 0) / last20.length;
        const volatility = this.calculateVolatility(last10);
        const volatilityFactor = Math.min(volatility / 5, 1);
        let prediction = recentAvg * weights.recent + mediumAvg * weights.medium + historyAvg * weights.history;
        const randomFactor = (Math.random() - 0.5) * volatilityFactor;
        prediction = prediction * (1 + randomFactor);
        return Math.max(1.0, Math.min(100, prediction));
    }

    private calculateConfidence(data: number[], predicted: number): number {
        if (data.length < 10) return 50;
        const recent = data.slice(-20);
        const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const stdDev = Math.sqrt(recent.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / recent.length);
        const cv = stdDev / avg;
        const baseConfidence = Math.max(40, 90 - cv * 30);
        return Math.min(95, baseConfidence);
    }

    private calculateVolatility(data: number[]): number {
        if (data.length < 2) return 0;
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        return Math.sqrt(data.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / data.length);
    }

    private getMostFrequentRange(coefficients: number[]): string {
        const ranges: Record<string, number> = {
            '1.0x - 2.0x': 0,
            '2.0x - 5.0x': 0,
            '5.0x - 10.0x': 0,
            '10.0x - 20.0x': 0,
            '20.0x+': 0,
        };

        for (const c of coefficients) {
            if (c < 2) ranges['1.0x - 2.0x']++;
            else if (c < 5) ranges['2.0x - 5.0x']++;
            else if (c < 10) ranges['5.0x - 10.0x']++;
            else if (c < 20) ranges['10.0x - 20.0x']++;
            else ranges['20.0x+']++;
        }

        let maxKey = '1.0x - 2.0x';
        let maxVal = 0;
        for (const [key, val] of Object.entries(ranges)) {
            if (val > maxVal) {
                maxVal = val;
                maxKey = key;
            }
        }
        return maxKey;
    }
}

export const metaCrashService = new MetaCrashAnalysisService();
