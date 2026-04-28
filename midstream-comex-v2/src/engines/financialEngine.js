import { npv, irr, payback } from '../utils/math.js';

export function runFinancials(scenario, capacity, inputs, baseline) {
    const annualRevenue = scenario.projectedVolumeUsd * scenario.finalTariffPct;
    const ebitda = annualRevenue - capacity.totalOpex;
    
    // Eliminamos la validación de EBITDA positivo para permitir ver escenarios reales negativos
    
    const horizonYears = inputs.horizonYears || 5;
    const taxRate = inputs.taxRate || 0.20; // Zona Franca = 20%
    const wacc = inputs.wacc || 0.1324;
    
    // 1. INVERSIÓN TOTAL (CAPEX + Capital de Trabajo + Contingencia)
    const initialCapex = (capacity.baselineCapexUsd || 0) + capacity.incrementalCapex;
    const workingCapital = annualRevenue * 0.15; // 15% de ingresos como capital de trabajo
    const contingency = initialCapex * 0.10; // 10% de imprevistos
    const initialInvestment = initialCapex + workingCapital + contingency;
    
    // Año 0 negativo
    let cashFlows = [-initialInvestment]; 
    
    const ipc = inputs.ipc || 0.05;
    const ipp = inputs.ipp || 0.04;

    for (let year = 1; year <= horizonYears; year++) {
        const rampUp = (year === 1) ? 0.70 : 1.0;
        const inflationRevenue = Math.pow(1 + ipc, year - 1);
        const inflationCosts = Math.pow(1 + ipp, year - 1);

        // SOLO INGRESOS EXTERNOS (ODL/CENIT) PARA EL FCL AUDITABLE
        // Restamos la parte de OCENSA (baseline.volumeUsd * finalTariffPct) del total
        const ocensaTheoreticalRevenue = baseline.volumeUsd * scenario.finalTariffPct;
        const realExternalRevenue = Math.max(0, annualRevenue - ocensaTheoreticalRevenue);
        const yearRevenue = (realExternalRevenue * inflationRevenue) * rampUp;
        
        const yearOpex = capacity.totalOpex * inflationCosts;
        const yearEbitda = yearRevenue - yearOpex;
        
        const depreciation = initialCapex / 20;
        const ebit = yearEbitda - depreciation;
        const tax = ebit > 0 ? ebit * taxRate : 0;
        const fcl = (ebit - tax) + depreciation;
        
        const finalFcl = (year === horizonYears) ? fcl + workingCapital : fcl;
        cashFlows.push(finalFcl);
    }
    
    const vanValue = npv(wacc, cashFlows);
    const tirValue = irr(cashFlows);
    const paybackValue = payback(cashFlows);
    
    return {
        annualRevenue,
        initialInvestment,
        initialCapex,
        workingCapital,
        totalOpex: capacity.totalOpex,
        payrollOpex: capacity.payrollOpexUsd,
        generalOpex: capacity.generalOpexUsd,
        ebitda,
        ebitdaMarginPct: ebitda / annualRevenue,
        van: vanValue,
        tir: tirValue,
        payback: paybackValue,
        annualCashFlows: cashFlows
    };
}
