import { runComexModel } from './src/api/orchestrator.js';

const config = {
    baselineInputs: {
        volumeUsd: 16000000,
        opsPerMonth: 8,
        personnelCount: { aduana: 2, agencia: 3, transporte: 2 },
        avgSalary: 3500000,
        storageCostPerMonth: 15000000, 
        otherOpexAnnual: 50000000,
        currentM2: 1000,
        baselineCapex: 0,
        trm: 4100
    },
    scenarioInputs: {
        odlPct: 1.0, // 100%
        cenitPct: 0.5, // 50%
        odlMarketVolume: 5000000,
        cenitMarketVolume: 8000000,
        targetFeePct: 0.15 // 15% margen
    },
    capacityRatios: {
        volumePerM2: 16000, 
        opsPerEmployee: 1.14,
        costPerM2_expansion: 350000,
        avgSalary: 3500000,
        storageCostPerM2: 15000,
        otherOpexAnnual: 50000000,
        trm: 4100
    },
    financialInputs: {
        horizonYears: 5,
        taxRate: 0.20,
        wacc: 0.1324
    }
};

const result = runComexModel(config);
console.log("Resultado de la validación:");
console.log(JSON.stringify(result, null, 2));
