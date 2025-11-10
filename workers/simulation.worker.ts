import type { SimulationResult, SimulationWorkerData } from '../types';

const generateUniqueRandomNumbers = (count: number, min: number, max: number): number[] => {
    const numbers = new Set<number>();
    while(numbers.size < count) {
        const random = Math.floor(Math.random() * (max - min + 1)) + min;
        numbers.add(random);
    }
    return Array.from(numbers);
};

const simularQuina = (n_simulacoes: number, n_dezenas_apostadas: number): SimulationResult => {
    const sorteio_gabarito = generateUniqueRandomNumbers(5, 1, 80);
    const sorteioSet = new Set(sorteio_gabarito);

    let quinas = 0;
    let quadras = 0;
    let ternos = 0;
    let duques = 0;
    
    // Direct Monte Carlo simulation: N simulations of one game each.
    for (let i = 0; i < n_simulacoes; i++) {
      const jogo_simulado = generateUniqueRandomNumbers(n_dezenas_apostadas, 1, 80);
      let acertos = 0;
      for (const dezena of jogo_simulado) {
        if (sorteioSet.has(dezena)) {
          acertos++;
        }
      }
      switch (acertos) {
        case 2: duques++; break;
        case 3: ternos++; break;
        case 4: quadras++; break;
        case 5: quinas++; break;
      }
    }


    return { duques, ternos, quadras, quinas, sorteioGabarito: sorteio_gabarito.sort((a,b) => a-b) };
};


self.onmessage = (event: MessageEvent<SimulationWorkerData>) => {
    const { nSimulacoes, nDezenasApostadas } = event.data;
    const result = simularQuina(nSimulacoes, nDezenasApostadas);
    self.postMessage(result);
};