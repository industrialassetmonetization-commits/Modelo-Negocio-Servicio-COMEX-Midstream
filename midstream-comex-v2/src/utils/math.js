export function npv(rate, cashFlows) {
    return cashFlows.reduce((acc, val, i) => acc + val / Math.pow(1 + rate, i), 0);
}

export function irr(cashFlows, guess = 0.1) {
    const maxIter = 1000;
    let rate = guess;
    for (let i = 0; i < maxIter; i++) {
        let npvVal = 0;
        let dNpv = 0;
        for (let t = 0; t < cashFlows.length; t++) {
            npvVal += cashFlows[t] / Math.pow(1 + rate, t);
            if (t > 0) {
                dNpv -= t * cashFlows[t] / Math.pow(1 + rate, t + 1);
            }
        }
        if (Math.abs(npvVal) < 1e-6) return rate;
        const newRate = rate - npvVal / dNpv;
        if (Math.abs(newRate - rate) < 1e-6) return newRate;
        rate = newRate;
    }
    return rate;
}

export function payback(cashFlows) {
    let cum = 0;
    for (let i = 0; i < cashFlows.length; i++) {
        cum += cashFlows[i];
        if (cum >= 0) {
            if (i === 0) return 0;
            // Interpolación para hallar mes exacto (fracción de año)
            const prev = cum - cashFlows[i];
            return (i - 1) + Math.abs(prev) / cashFlows[i];
        }
    }
    return -1; // -1 significa que no se recupera en el horizonte
}
