export function runScenario(baseline, inputs) {
    const trm = baseline.trm || 4100;
    
    // Volúmenes Reales (Prompt Maestro)
    const odlMarketVolumeUsd = 28000000000 / trm; // 28.000 MM COP
    const cenitMarketVolumeUsd = 8000000; // 8M USD base
    
    const projectedVolumeUsd = baseline.volumeUsd + 
                               (odlMarketVolumeUsd * (inputs.odlPct || 0)) + 
                               (cenitMarketVolumeUsd * (inputs.cenitPct || 0));
    
    // Aplicación del Fee sobre el volumen total
    const finalTariffPct = inputs.manualTariffPct !== undefined ? inputs.manualTariffPct : 0.12;
    
    // REGLAS CRÍTICAS DE NEGOCIO (v2)
    if (finalTariffPct > 0.25) {
        throw new Error("Validación fallida: La Tarifa Final no puede exceder el 25% (Benchmark ODL)");
    }
    if (finalTariffPct < 0.08) {
        throw new Error("Validación fallida: La Tarifa Final no puede ser inferior al 8% (Benchmark OCENSA)");
    }

    return {
        projectedVolumeUsd,
        expansionVolumeUsd: projectedVolumeUsd - baseline.volumeUsd,
        finalTariffPct,
        annualRevenue: projectedVolumeUsd * finalTariffPct
    };
}
