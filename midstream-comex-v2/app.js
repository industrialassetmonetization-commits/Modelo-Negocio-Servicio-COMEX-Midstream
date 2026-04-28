import { runComexModel } from './src/api/orchestrator.js';

const config = {
    baselineInputs: {
        volumeUsd: 16000000,
        personnelCount: { aduana: 2, agencia: 3, transporte: 2 },
        storageCostPerMonth: 25000000, // COP
        baselineCapex: 1760000000, // COP
        trm: 4100
    },
    scenarioInputs: { 
        odlMarketVolumeCop: 28000000000,
        cenitMarketVolumeUsd: 16000000, // Actualizado a 16M
        odlPct: 0.0, 
        cenitPct: 0.0, 
        manualTariffPct: 0.12 
    },
    capacityRatios: { 
        volumePerM2: 15000,
        costPerM2_expansion: 350000, // COP/m2
        avgSalary: 4500000, 
        trm: 4100 
    },
    financialInputs: { 
        horizonYears: 10, 
        taxRate: 0.20, 
        wacc: 0.1324,
        ipc: 0.065,
        ipp: 0.055
    },
    macro: { trm: 4100, ipc: 0.065, ipp: 0.055 },
    operational: { areaTechada: 557, areaPatio: 1000, occupancy: 0.85, priceBodega: 85, pricePatio: 15 }
};

let charts = {};

const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
const formatPct = (val) => (val * 100).toFixed(1) + '%';

// --- GESTIÓN DE PESTAÑAS ---
document.querySelectorAll('.sidebar-menu li').forEach(li => {
    li.addEventListener('click', () => {
        document.querySelectorAll('.sidebar-menu li').forEach(i => i.classList.remove('active'));
        li.classList.add('active');
        const tabId = li.getAttribute('data-tab');
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        const target = document.getElementById(tabId + 'Tab');
        if (target) target.classList.add('active');
    });
});

// --- SELECTOR DE ESCENARIOS ---
document.getElementById('mainScenarioSelect').addEventListener('change', (e) => {
    const sMap = [
        { o: 0.0, c: 0.0 }, // Línea Base
        { o: 0.5, c: 0.0 }, // Conservador
        { o: 1.0, c: 0.2 }, // Moderado
        { o: 1.0, c: 0.5 }, // Agresivo
        { o: 1.0, c: 1.0 }  // Full Capture
    ];
    const sel = sMap[parseInt(e.target.value)];
    config.scenarioInputs.odlPct = sel.o;
    config.scenarioInputs.cenitPct = sel.c;
    
    // Sync sliders
    document.getElementById('odlSlider').value = sel.o * 100;
    document.getElementById('cenitSlider').value = sel.c * 100;
    
    updateUI();
});

function updateUI() {
    try {
        // Sincronizar Sliders -> Config
        config.macro.trm = parseFloat(document.getElementById('trmSlider').value);
        config.financialInputs.wacc = parseFloat(document.getElementById('waccSlider').value) / 100;
        config.financialInputs.taxRate = parseFloat(document.getElementById('taxSlider').value) / 100;
        config.financialInputs.horizonYears = parseInt(document.getElementById('horizonSlider').value);
        config.operational.areaTechada = parseFloat(document.getElementById('areaTechadaSlider').value);
        config.operational.areaPatio = parseFloat(document.getElementById('areaPatioSlider').value);
        config.operational.occupancy = parseFloat(document.getElementById('occupancySlider').value) / 100;
        config.scenarioInputs.manualTariffPct = parseFloat(document.getElementById('tariffSlider').value) / 100;
        config.macro.ipc = parseFloat(document.getElementById('ipcSlider').value) / 100;
        config.macro.ipp = parseFloat(document.getElementById('ippSlider').value) / 100;
        config.scenarioInputs.odlPct = parseFloat(document.getElementById('odlSlider').value) / 100;
        config.scenarioInputs.cenitPct = parseFloat(document.getElementById('cenitSlider').value) / 100;

        // Actualizar Etiquetas (Morado dinámico)
        const labels = {
            'waccVal': (config.financialInputs.wacc * 100).toFixed(2) + '%',
            'taxVal': (config.financialInputs.taxRate * 100).toFixed(0) + '%',
            'horizonVal': config.financialInputs.horizonYears,
            'areaTechadaVal': config.operational.areaTechada + ' m²',
            'areaPatioVal': config.operational.areaPatio + ' m²',
            'occupancyVal': (config.operational.occupancy * 100).toFixed(0) + '%',
            'tariffVal': (config.scenarioInputs.manualTariffPct * 100).toFixed(1) + '%',
            'ipcVal': (config.macro.ipc * 100).toFixed(1) + '%',
            'ippVal': (config.macro.ipp * 100).toFixed(1) + '%',
            'trmVal': config.macro.trm.toLocaleString(),
            'odlVal': (config.scenarioInputs.odlPct * 100).toFixed(0) + '%',
            'cenitVal': (config.scenarioInputs.cenitPct * 100).toFixed(0) + '%',
            'priceBodegaVal': '$' + document.getElementById('priceBodegaSlider').value,
            'pricePatioVal': '$' + document.getElementById('pricePatioSlider').value
        };
        for (const [id, val] of Object.entries(labels)) {
            const el = document.getElementById(id);
            if (el) el.innerText = val;
        }

        const result = runComexModel(config);
        if (!result.success) return;

        const data = result.results;
        renderDashboard(data);
        renderCapex(data);
        renderOpex(data);
        renderIngresos(data);
        renderDetailedPL(data);
        renderSensitivityMatrices(data);
        renderCaptureSummary(data);
        renderPersonal(data);

    } catch (err) { console.error("Error en UI:", err); }
}

function renderCaptureSummary(data) {
    const trm = config.macro.trm;
    const odlPot = 28000000000 / trm;
    const cenitPot = 16000000;
    const odlCapt = odlPot * config.scenarioInputs.odlPct;
    const cenitCapt = cenitPot * config.scenarioInputs.cenitPct;
    const fee = config.scenarioInputs.manualTariffPct;

    document.getElementById('captureBody').innerHTML = `
        <tr><td>ODL</td><td>${formatCurrency(odlPot)}</td><td>${formatPct(config.scenarioInputs.odlPct)}</td><td>${formatCurrency(odlCapt)}</td><td>${formatCurrency(odlCapt*fee)}</td></tr>
        <tr><td>CENIT</td><td>${formatCurrency(cenitPot)}</td><td>${formatPct(config.scenarioInputs.cenitPct)}</td><td>${formatCurrency(cenitCapt)}</td><td>${formatCurrency(cenitCapt*fee)}</td></tr>
    `;
    document.getElementById('totalFeeVal').innerText = formatCurrency((odlCapt + cenitCapt) * fee);
}

function renderCapex(data) {
    const trm = config.macro.trm;
    const totalTechadoPatio = 1760000000 / trm; // Valor total bodega + patio
    const adecBaseUsd = data.capacity.adecuacionesBaseUsd;
    const equipExtraUsd = data.capacity.extraEquipCostUsd;
    const techUsd = 45000;
    
    const initialCapex = totalTechadoPatio + adecBaseUsd + equipExtraUsd + techUsd;
    const contingency = initialCapex * 0.10;
    const workingCapital = data.financials.annualRevenue * 0.15;
    const total = initialCapex + contingency + workingCapital;

    const items = [
        { c: "Compra Bodega + Patio (Fijo)", q: "1,557 m²", u: totalTechadoPatio, t: totalTechadoPatio },
        { c: "Adecuaciones Techado", q: config.operational.areaTechada + " m²", u: adecBaseUsd, t: adecBaseUsd },
        { c: `Equipos Montacargas/Racks`, q: `${data.capacity.extraEquipCount} Und`, u: 40000, t: equipExtraUsd },
        { c: "Tecnología y TI", q: "Setup", u: techUsd, t: techUsd },
        { c: "Reserva de Contingencia (10%)", q: "Seguridad", u: contingency, t: contingency },
        { c: "Capital de Trabajo (Operativo)", q: "15% Rev", u: workingCapital, t: workingCapital }
    ];
    
    let html = '';
    items.forEach(i => html += `<tr><td>${i.c}</td><td>${i.q}</td><td>${formatCurrency(i.u)}</td><td>${formatCurrency(i.t)}</td><td>${((i.t/total)*100).toFixed(1)}%</td></tr>`);
    document.getElementById('capexBody').innerHTML = html;
    
    updateChart('capexDonut', { 
        type: 'doughnut', 
        data: { labels: items.map(x => x.c), datasets: [{ data: items.map(x => x.t), backgroundColor: ['#2D3748', '#7048E8', '#4FBA6F', '#3182CE', '#DD6B20', '#A0AEC0'] }] } 
    });
}

function renderOpex(data) {
    const horizon = config.financialInputs.horizonYears;
    const payroll = data.financials.payrollOpex;
    const general = data.financials.generalOpex;
    
    const items = [
        { c: "Nómina Operativa/Administrativa", m: payroll / 12 },
        { c: "Servicios Públicos y Mantenimiento", m: general / 12 },
        { c: "Seguros y Auditoría (15%)", m: (general * 0.15) / 12 }
    ];
    
    const totalMonth = items.reduce((acc, i) => acc + i.m, 0);
    
    let html = '';
    items.forEach(i => html += `<tr><td>${i.c}</td><td>${formatCurrency(i.m)}</td><td>${formatCurrency(i.m*12)}</td><td>${((i.m/totalMonth)*100).toFixed(1)}%</td></tr>`);
    document.getElementById('opexBody').innerHTML = html;
    
    updateChart('opexDonut', { 
        type: 'doughnut', 
        data: { 
            labels: items.map(x => x.c), 
            datasets: [{ data: items.map(x => x.m), backgroundColor: ['#7048E8', '#4FBA6F', '#3182CE'] }] 
        } 
    });
}

function renderPersonal(data) {
    const horizon = config.financialInputs.horizonYears;
    const volume = data.scenario.projectedVolumeUsd;
    
    // Encabezados
    let head = '<th>Cargo / Categoría</th>';
    for(let i=1; i<=horizon; i++) head += `<th>Año ${i}</th>`;
    document.getElementById('personalHeader').innerHTML = `<tr>${head}</tr>`;
    document.getElementById('personalQtyHeader').innerHTML = `<tr>${head}</tr>`;

    // Lógica de Cantidades (Headcount)
    const getQty = (base, scale) => Math.max(base, Math.ceil(volume / scale));
    
    const structure = [
        { label: "Coordinador COMEX", baseQty: 1, scale: 999999999, sal: 2500 },
        { label: "Soporte Inhouse", baseQty: 1, scale: 25000000, sal: 1500 },
        { label: "Jefe de Bodega", baseQty: 1, scale: 999999999, sal: 2200 },
        { label: "Operador de Montacargas", baseQty: 1, scale: 16000000, sal: 1100 },
        { label: "Ayudante de Bodega", baseQty: 1, scale: 16000000, sal: 850 }
    ];

    let qtyHtml = '';
    let costHtml = '';

    structure.forEach(r => {
        const qty = r.baseQty + (r.scale < 999999999 ? Math.floor(volume / r.scale) : 0);
        // Ajuste manual pedido: Operador y Ayudante inician en 1 para OCENSA (16M)
        const finalQty = (r.label.includes("Operador") || r.label.includes("Ayudante")) ? Math.ceil(volume / 16000000) : qty;
        
        // Tabla de Cantidades
        qtyHtml += `<tr><td>${r.label}</td>${Array.from({length: horizon}).map(() => `<td>${finalQty}</td>`).join('')}</tr>`;
        
        // Tabla de Costos
        const annualCosts = Array.from({length: horizon}, (_, i) => finalQty * r.sal * 12 * Math.pow(1+config.macro.ipp, i));
        costHtml += `<tr><td>${r.label} (x${finalQty})</td>${annualCosts.map(v => `<td>${formatCurrency(v)}</td>`).join('')}</tr>`;
    });

    document.getElementById('personalQtyBody').innerHTML = qtyHtml;
    document.getElementById('personalBody').innerHTML = costHtml;
}

function renderIngresos(data) {
    const totalAnual = data.financials.annualRevenue;
    const ocensaOpCost = 1280000; // Tarifa teórica OCENSA
    const externalRev = Math.max(0, totalAnual - ocensaOpCost);

    const labels = ["Almacenamiento", "Manipulación", "Aduana", "Transporte"];
    const split = { alm: 0.40, man: 0.30, adu: 0.15, tra: 0.15 };
    
    const datasets = [
        { label: "OCENSA", data: labels.map(l => ocensaOpCost * split[Object.keys(split)[labels.indexOf(l)]]), backgroundColor: '#2D3748' },
        { label: "ODL", data: labels.map(l => externalRev * (config.scenarioInputs.odlPct > 0 ? 0.75 : 0) * split[Object.keys(split)[labels.indexOf(l)]]), backgroundColor: '#7048E8' },
        { label: "CENIT", data: labels.map(l => externalRev * (config.scenarioInputs.cenitPct > 0 ? 0.25 : 0) * split[Object.keys(split)[labels.indexOf(l)]]), backgroundColor: '#4FBA6F' }
    ];

    let html = '';
    labels.forEach((label, idx) => {
        const totalServicio = datasets.reduce((acc, d) => acc + d.data[idx], 0);
        html += `<tr><td>${label}</td><td>Mix Clientes Apilado</td><td>${formatCurrency(totalServicio)}</td><td>${((totalServicio/totalAnual)*100).toFixed(1)}%</td></tr>`;
    });
    document.getElementById('ingresosBody').innerHTML = html;

    updateChart('ingresosMarketDonut', { type: 'doughnut', data: { labels: ['OCENSA', 'ODL', 'CENIT'], datasets: [{ data: [ocensaOpCost, externalRev*0.75, externalRev*0.25], backgroundColor: ['#2D3748', '#7048E8', '#4FBA6F'] }] } });
    updateChart('ingresosServiceBar', { type: 'bar', data: { labels: labels, datasets: datasets }, options: { indexAxis: 'y', scales: { x: { stacked: true }, y: { stacked: true } } } });
}

function renderDetailedPL(data) {
    const horizon = config.financialInputs.horizonYears;
    const yrs = Array.from({length: horizon + 1}, (_, i) => i);
    
    // Encabezados
    let head = '<th>Rubro / Concepto</th>';
    yrs.forEach(y => head += `<th>Año ${y}</th>`);
    document.getElementById('plHeader').innerHTML = `<tr>${head}</tr>`;

    // Extraemos datos directamente del motor para consistencia total
    const fcls = data.financials.annualCashFlows;
    const initialInv = data.financials.initialInvestment;
    
    const ocensaSaving = data.baseline.annualTargetCostUsd;
    const ocensaTheoreticalRevenue = data.baseline.volumeUsd * data.scenario.finalTariffPct;
    
    // Re-calculamos rubros intermedios para la visualización del P&L
    const revs = yrs.map(y => y==0 ? 0 : Math.max(0, data.financials.annualRevenue - ocensaTheoreticalRevenue) * (y==1?0.7:1) * Math.pow(1+config.macro.ipc, y-1));
    const payrolls = yrs.map(y => y==0 ? 0 : -data.financials.payrollOpex * Math.pow(1+config.macro.ipp, y-1));
    const generals = yrs.map(y => y==0 ? 0 : -data.financials.generalOpex * Math.pow(1+config.macro.ipp, y-1));
    const ebitdas = revs.map((r, i) => r + payrolls[i] + generals[i]);
    const deps = yrs.map(y => y==0 ? 0 : -(data.financials.initialCapex / 20));
    const taxes = ebitdas.map((e, i) => (e + deps[i]) > 0 ? -(e + deps[i]) * config.financialInputs.taxRate : 0);

    const row = (label, values, isBold = false) => `<tr><td style="${isBold?'font-weight:700':''}">${label}</td>${values.map(v => `<td style="${v<0?'color:#E53E3E':''}">${formatCurrency(v)}</td>`).join('')}</tr>`;

    document.getElementById('plBody').innerHTML = `
        <tr class="section-row"><td colspan="${horizon+2}">OPERACIÓN COMERCIAL (ODL/CENIT)</td></tr>
        ${row("Ingresos por Servicios Externos (Real)", revs)}
        ${row("OPEX Nómina (Administrativa/Operativa)", payrolls)}
        ${row("OPEX Otros (Servicios/Mantenimiento)", generals)}
        <tr class="total-row"><td>EBITDA OPERATIVO</td>${ebitdas.map(v => `<td>${formatCurrency(v)}</td>`).join('')}</tr>
        
        <tr class="section-row"><td colspan="${horizon+2}">FISCAL E IMPUESTOS</td></tr>
        ${row("(-) Depreciación", deps)}
        ${row("(-) Impuesto Renta", taxes)}
        <tr class="total-row" style="background:var(--dark); color:white;"><td>FCL NEGOCIO (AUDITABLE)</td>${fcls.map(v => `<td>${formatCurrency(v)}</td>`).join('')}</tr>
        
        <tr class="section-row" style="background:#EBF8FF;"><td colspan="${horizon+2}">VALOR ESTRATÉGICO OCENSA</td></tr>
        ${row("Ahorro por Costo Evitado (8%)", yrs.map(y => y==0 ? 0 : ocensaSaving * Math.pow(1+config.macro.ipc, y-1)))}
        <tr class="total-row" style="background:#BEE3F8;"><td>BENEFICIO ECONÓMICO CONSOLIDADO</td>${fcls.map((f, i) => {
            if(i==0) return `<td>${formatCurrency(f)}</td>`;
            const ahorro = ocensaSaving * Math.pow(1+config.macro.ipc, i-1);
            return `<td>${formatCurrency(f + ahorro)}</td>`;
        }).join('')}</tr>
    `;
}

function renderDashboard(data) {
    const van = data.financials.van;
    const tir = data.financials.tir;
    const ebitda = data.financials.ebitda - data.baseline.annualTargetCostUsd; // EBITDA Auditable (Solo externo)

    document.getElementById('kpiVan').innerText = formatCurrency(van);
    document.getElementById('kpiTir').innerText = (tir === null || isNaN(tir) || tir < -1) ? 'N/A' : formatPct(tir);
    document.getElementById('kpiEbitda').innerText = formatCurrency(ebitda);
    
    const paybackVal = data.financials.payback;
    document.getElementById('kpiPayback').innerText = (paybackVal === -1 || paybackVal > 20) ? 'N/A' : Math.round(paybackVal) + ' Años';
    
    // Dinamismo de la etiqueta de rentabilidad
    const vanEl = document.getElementById('kpiVan').parentElement;
    const trendEl = vanEl.querySelector('.kpi-trend');
    if (van > 0) {
        trendEl.innerHTML = '<i class="fas fa-arrow-up"></i> Rentable';
        trendEl.className = 'kpi-trend up';
    } else {
        trendEl.innerHTML = '<i class="fas fa-arrow-down"></i> No Rentable';
        trendEl.className = 'kpi-trend down';
    }
    
    // 1. Gráfica Principal: Ingresos vs OPEX (Auditable)
    const horizon = config.financialInputs.horizonYears;
    const labels = Array.from({length: horizon}, (_, i) => `Año ${i+1}`);
    
    // Ingresos Externos Auditables (ODL + CENIT)
    const ocensaTheoreticalRevenue = data.baseline.volumeUsd * data.scenario.finalTariffPct;
    const baseExternalRev = Math.max(0, data.financials.annualRevenue - ocensaTheoreticalRevenue);
    
    const revenueData = labels.map((_, i) => {
        const year = i + 1;
        const ramp = (year === 1) ? 0.7 : 1.0;
        return baseExternalRev * ramp * Math.pow(1 + config.macro.ipc, i);
    });
    
    const opexData = labels.map((_, i) => {
        return data.financials.totalOpex * Math.pow(1 + config.macro.ipp, i);
    });

    updateChart('mainFinanceChart', {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                { label: 'Ingresos Externos (Real)', data: revenueData, borderColor: '#7048E8', backgroundColor: 'rgba(112, 72, 232, 0.1)', fill: true, tension: 0.4 },
                { label: 'Costos Operativos (OPEX)', data: opexData, borderColor: '#E53E3E', borderDash: [5, 5], tension: 0.4 }
            ]
        }
    });

    // 2. Gráfica: Distribución de Volumen por Cliente (USD Reales)
    const trm = config.macro.trm;
    const volOCENSA = 16000000;
    const volODL = (28000000000 / trm) * config.scenarioInputs.odlPct;
    const volCENIT = 16000000 * config.scenarioInputs.cenitPct;

    updateChart('volumeChart', {
        type: 'doughnut',
        data: {
            labels: ['OCENSA', 'ODL', 'CENIT'],
            datasets: [{ 
                data: [volOCENSA, volODL, volCENIT], 
                backgroundColor: ['#2D3748', '#7048E8', '#4FBA6F'] 
            }]
        },
        options: {
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + formatCurrency(context.raw);
                        }
                    }
                }
            }
        }
    });
}

function updateChart(id, config) {
    const ctx = document.getElementById(id);
    if (!ctx) return;
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(ctx.getContext('2d'), { ...config, options: { responsive: true, maintainAspectRatio: false, ...config.options } });
}

function renderSensitivityMatrices(data) {
    const container = document.getElementById('sensBody');
    if (!container) return;

    // Matriz 1: Captura de Mercado (ODL+CENIT) vs Fee (%)
    const captures = [0.2, 0.4, 0.6, 0.8, 1.0];
    const fees = [0.08, 0.10, 0.12, 0.14, 0.16];
    
    let html = '<h4>1. Sensibilidad: Captura de Mercado vs. Tarifa COMEX (VPN USD)</h4>';
    html += '<p style="font-size: 12px; color: #666; margin-bottom: 10px;">Analiza cómo la agresividad comercial impacta el valor del proyecto.</p>';
    html += '<table class="matrix-table"><thead><tr><th>Captura \\ Fee</th>' + fees.map(f => `<th>${(f*100).toFixed(0)}%</th>`).join('') + '</tr></thead><tbody>';
    
    captures.forEach(cap => {
        html += `<tr><td><strong>${(cap*100).toFixed(0)}%</strong></td>`;
        fees.forEach(fee => {
            const tempConfig = JSON.parse(JSON.stringify(config));
            tempConfig.scenarioInputs.odlPct = cap;
            tempConfig.scenarioInputs.cenitPct = cap;
            tempConfig.scenarioInputs.manualTariffPct = fee;
            const res = runComexModel(tempConfig);
            const val = res.results.financials.van;
            html += `<td style="background: ${val > 0 ? '#C6F6D5' : '#FED7D7'}">${formatCurrency(val)}</td>`;
        });
        html += '</tr>';
    });
    html += '</tbody></table><br>';

    // Matriz 2: Impacto TRM vs Volumen Externo
    const trms = [3800, 4000, 4200, 4400, 4600];
    html += '<h4>2. Sensibilidad: Tasa de Cambio (TRM) vs. Escenario de Captura (VPN USD)</h4>';
    html += '<p style="font-size: 12px; color: #666; margin-bottom: 10px;">Analiza la resiliencia ante volatilidad cambiaria.</p>';
    html += '<table class="matrix-table"><thead><tr><th>TRM \\ Captura</th>' + captures.map(c => `<th>${(c*100).toFixed(0)}%</th>`).join('') + '</tr></thead><tbody>';
    
    trms.forEach(t => {
        html += `<tr><td><strong>$${t}</strong></td>`;
        captures.forEach(cap => {
            const tempConfig = JSON.parse(JSON.stringify(config));
            tempConfig.macro.trm = t;
            tempConfig.scenarioInputs.odlPct = cap;
            tempConfig.scenarioInputs.cenitPct = cap;
            const res = runComexModel(tempConfig);
            const val = res.results.financials.van;
            html += `<td style="background: ${val > 0 ? '#C6F6D5' : '#FED7D7'}">${formatCurrency(val)}</td>`;
        });
        html += '</tr>';
    });
    html += '</tbody></table><br>';

    // Matriz 3: Inflación de Costos (IPP) vs WACC
    const ipps = [0.03, 0.05, 0.07, 0.09, 0.11];
    const waccs = [0.10, 0.12, 0.14, 0.16, 0.18];
    
    html += '<h4>3. Sensibilidad: Inflación Operativa (IPP) vs. Costo de Capital (WACC) (VPN USD)</h4>';
    html += '<p style="font-size: 12px; color: #666; margin-bottom: 10px;">Análisis de estrés macroeconómico a largo plazo.</p>';
    html += '<table class="matrix-table"><thead><tr><th>IPP \\ WACC</th>' + waccs.map(w => `<th>${(w*100).toFixed(0)}%</th>`).join('') + '</tr></thead><tbody>';
    
    ipps.forEach(ipp => {
        html += `<tr><td><strong>${(ipp*100).toFixed(0)}%</strong></td>`;
        waccs.forEach(w => {
            const tempConfig = JSON.parse(JSON.stringify(config));
            tempConfig.macro.ipp = ipp;
            tempConfig.financialInputs.wacc = w;
            const res = runComexModel(tempConfig);
            const val = res.results.financials.van;
            html += `<td style="background: ${val > 0 ? '#C6F6D5' : '#FED7D7'}">${formatCurrency(val)}</td>`;
        });
        html += '</tr>';
    });
    html += '</tbody></table>';

    container.innerHTML = html;
}

document.querySelectorAll('input[type=range]').forEach(el => el.addEventListener('input', updateUI));
window.onload = updateUI;
