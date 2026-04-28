export function runCapacity(scenario, baseline, ratios) {
    const trm = baseline.trm || 4100;
    
    // 1. CÁLCULO DE NECESIDAD DE ÁREA
    const volumePerM2 = ratios.volumePerM2 || 15000;
    const requiredM2 = scenario.projectedVolumeUsd / volumePerM2;
    const baseArea = 557; // m2 de la bodega comprada
    
    // 2. ESCALAMIENTO DE EQUIPOS SEGÚN VOLUMEN
    // Definimos que por cada $3M USD de volumen adicional, necesitamos 1 montacargas extra
    const expansionVolume = Math.max(0, scenario.projectedVolumeUsd - baseline.volumeUsd);
    const extraEquipCount = Math.ceil(expansionVolume / 3000000); 
    const equipUnitCostUsd = 40000; // Costo por montacargas + racks asociados
    
    // 3. CAPEX DETALLADO
    const baselineCapexUsd = (baseline.baselineCapex || 1760000000) / trm;
    const adecuacionesBaseUsd = baseArea * (350000 / trm);
    
    // El CAPEX incremental depende del escenario (Equipos y Racks)
    const incrementalCapexUsd = (extraEquipCount * equipUnitCostUsd) + (Math.max(0, requiredM2 - baseArea) * (200000 / trm));

    // 4. OPEX DETALLADO (Nómina + Gastos Fijos)
    const volume = scenario.projectedVolumeUsd;
    
    // Conteo de Personal (Misma lógica que app.js)
    const qCoord = 1;
    const qSoporte = 1 + Math.floor(volume / 25000000);
    const qJefe = 1;
    const qOperador = Math.ceil(volume / 16000000);
    const qAyudante = Math.ceil(volume / 16000000);
    
    // Sueldos Mensuales
    const monthlyPayrollUsd = (qCoord * 2500) + (qSoporte * 1500) + (qJefe * 2200) + (qOperador * 1100) + (qAyudante * 850);
    const annualPayrollUsd = monthlyPayrollUsd * 12;
    
    // Otros Gastos (Servicios, Mantenimiento, Seguros) - Estimado $3,000/mes
    const otherOpexUsd = 3000 * 12;
    
    const totalOpexUsd = annualPayrollUsd + otherOpexUsd;

    return {
        requiredM2,
        totalOpex: totalOpexUsd,
        payrollOpexUsd: annualPayrollUsd,
        generalOpexUsd: otherOpexUsd,
        incrementalCapex: incrementalCapexUsd,
        baselineCapexUsd,
        adecuacionesBaseUsd,
        extraEquipCount,
        extraEquipCostUsd: extraEquipCount * equipUnitCostUsd
    };
}
