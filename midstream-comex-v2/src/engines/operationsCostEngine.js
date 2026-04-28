/**
 * Motor de Costos Operativos (v2)
 * Transforma personal y volumen de operaciones en costos granulares.
 */
export function calculateOperationalCosts(inputs, trm) {
    const { personnelCount, avgSalary, opsPerMonth } = inputs;
    
    // 1. Horas Hombre (Asumiendo 176h laborales al mes)
    const totalStaff = (personnelCount.aduana || 0) + 
                       (personnelCount.agencia || 0) + 
                       (personnelCount.transporte || 0);
    
    const totalHoursMonth = totalStaff * 176;
    
    // 2. Costo Mensual Personal (COP a USD)
    const monthlyStaffCostCop = totalStaff * avgSalary;
    const monthlyStaffCostUsd = monthlyStaffCostCop / trm;
    
    // 3. Costo por Operación (Unitario)
    const costPerOperationUsd = opsPerMonth > 0 ? (monthlyStaffCostUsd / opsPerMonth) : 0;
    
    // 4. Impacto de Restricciones Logísticas (Penalidad por ineficiencia de pagos/contenedores)
    // Se estima un 5% de sobrecosto por esperas y procesos de pago (Jueves)
    const logisticsInefficiencyFactor = 1.05;
    
    return {
        totalStaff,
        totalHoursMonth,
        monthlyStaffCostUsd: monthlyStaffCostUsd * logisticsInefficiencyFactor,
        costPerOperationUsd: costPerOperationUsd * logisticsInefficiencyFactor,
        hoursPerOperation: opsPerMonth > 0 ? (totalHoursMonth / opsPerMonth) : 0
    };
}
