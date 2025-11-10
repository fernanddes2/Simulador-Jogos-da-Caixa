
export interface SimulationResult {
  duques: number;
  ternos: number;
  quadras: number;
  quinas: number;
  sorteioGabarito: number[];
}

export interface SimulationWorkerData {
  nSimulacoes: number;
  nDezenasApostadas: number;
}
