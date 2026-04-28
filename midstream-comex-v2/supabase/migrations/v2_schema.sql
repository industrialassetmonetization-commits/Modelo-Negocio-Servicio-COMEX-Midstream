-- 1. Control de versiones
CREATE TABLE IF NOT EXISTS comex_model_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version_name VARCHAR(50) NOT NULL UNIQUE,
    advanced_model_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insertar versión inicial v2 (solo si uuid_generate_v4 está disponible, omitiendo error de colisión)
INSERT INTO comex_model_versions (version_name) VALUES ('v2.0-modular') ON CONFLICT DO NOTHING;

-- 2. Entradas de escenarios
CREATE TABLE IF NOT EXISTS comex_scenario_inputs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version_id UUID REFERENCES comex_model_versions(id),
    name VARCHAR(100),
    odl_pct DECIMAL(5,4) NOT NULL,
    cenit_pct DECIMAL(5,4) NOT NULL,
    fee_pct DECIMAL(5,4) NOT NULL,
    raw_config JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Resultados cacheados
CREATE TABLE IF NOT EXISTS comex_scenario_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    scenario_input_id UUID REFERENCES comex_scenario_inputs(id) ON DELETE CASCADE,
    projected_volume_usd NUMERIC NOT NULL,
    final_tariff_pct DECIMAL(5,4) NOT NULL,
    ebitda NUMERIC NOT NULL,
    van NUMERIC NOT NULL,
    tir DECIMAL(7,4) NOT NULL,
    payback NUMERIC NOT NULL,
    required_capex NUMERIC NOT NULL,
    is_valid BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
