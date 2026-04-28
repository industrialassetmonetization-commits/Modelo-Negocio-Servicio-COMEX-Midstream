import { runBaseline } from '../engines/baselineEngine.js';
import { runScenario } from '../engines/scenarioEngine.js';
import { runCapacity } from '../engines/capacityEngine.js';
import { calculateOperationalCosts } from '../engines/operationsCostEngine.js';
import { runFinancials } from '../engines/financialEngine.js';

export function runComexModel(config) {
    try {
        // 1. Línea Base (Basada en Benchmark 8%)
        const baseline = runBaseline(config.baselineInputs);
        
        // 2. Costos Operativos (Basados en Personal y Operaciones)
        const opsCosts = calculateOperationalCosts(config.baselineInputs, baseline.trm);
        
        // 3. Proyección de Demanda y Escenario (ODL/CENIT Reales)
        const scenario = runScenario(baseline, config.scenarioInputs);
        
        // 4. Capacidades e Infraestructura
        const capacity = runCapacity(scenario, baseline, config.capacityRatios);
        
        // 5. Indicadores Financieros (Pasamos baseline para conocer el ahorro OCENSA)
        const financials = runFinancials(scenario, capacity, config.financialInputs, baseline);
        
        return {
            success: true,
            results: {
                baseline,
                opsCosts,
                scenario,
                capacity,
                financials
            }
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}
