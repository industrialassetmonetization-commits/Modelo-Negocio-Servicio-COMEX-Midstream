export function runBaseline(inputs) {
    const { volumeUsd, trm, baselineCapex } = inputs;
    
    // Datos Reales 2024-2025 (Prompt Maestro)
    const lbsAereo = 3465627;
    const lbsMaritimo = 3245102;
    const totalLbs = lbsAereo + lbsMaritimo;

    // Ahorro Real OCENSA: COP 25,000,000 mensuales por bodega actual
    const monthlySavingCop = 25000000;
    const annualTargetCostUsd = (monthlySavingCop * 12) / trm;

    return {
        volumeUsd,
        totalLbs,
        lbsAereo,
        lbsMaritimo,
        trm,
        annualTargetCostUsd,
        baseUnitCostUsdPerLb: annualTargetCostUsd / totalLbs,
        baselineCapex: baselineCapex || 0
    };
}
