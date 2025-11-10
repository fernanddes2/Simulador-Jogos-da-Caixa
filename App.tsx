// @ts-nocheck
import React, { useState, useEffect, useRef, useMemo } from 'react';
import type { SimulationResult, SimulationWorkerData } from './types';

// Let TypeScript know about the XLSX library from the script tag
declare const XLSX: any;

// --- Helper Functions ---
const combinations = (n, k) => {
  if (k < 0 || k > n) {
    return 0;
  }
  if (k === 0 || k === n) {
    return 1;
  }
  if (k > n / 2) {
    k = n - k;
  }
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = res * (n - i + 1) / i;
  }
  return Math.round(res);
};

const generateUniqueRandomNumbers = (count, min, max) => {
    const numbers = new Set();
    while(numbers.size < count) {
        const random = Math.floor(Math.random() * (max - min + 1)) + min;
        numbers.add(random);
    }
    return Array.from(numbers).sort((a, b) => a - b);
};


// --- Worker Code (Embedded) ---
const workerCode = `
  const generateUniqueRandomNumbers = (count, min, max) => {
      const numbers = new Set();
      while(numbers.size < count) {
          const random = Math.floor(Math.random() * (max - min + 1)) + min;
          numbers.add(random);
      }
      return Array.from(numbers);
  };

  const simularQuina = (n_simulacoes, n_dezenas_apostadas) => {
      const sorteio_gabarito = generateUniqueRandomNumbers(5, 1, 80);
      const sorteioSet = new Set(sorteio_gabarito);

      let quinas = 0;
      let quadras = 0;
      let ternos = 0;
      let duques = 0;
      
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

  self.onmessage = (event) => {
      const { nSimulacoes, nDezenasApostadas } = event.data;
      const result = simularQuina(nSimulacoes, nDezenasApostadas);
      self.postMessage(result);
  };
`;


// --- UI Components ---

const Icon = ({ path, className = "w-6 h-6" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d={path} />
    </svg>
);

const LotteryBalls = ({ numbers }) => (
    <div className="flex flex-wrap justify-center gap-2">
        {numbers.map((num, index) => (
            <div key={index} className="w-10 h-10 flex items-center justify-center bg-blue-500 rounded-full text-white font-bold text-lg shadow-md">
                {num}
            </div>
        ))}
    </div>
);

const ControlPanel = ({ nDezenas, setNDezenas }) => {
    const PRECO_APOSTA_SIMPLES = 3.00;
    const TOTAL_COMBINACOES = combinations(80, 5);

    const { numeroDeApostas, custoTotal, probabilidadeAcerto } = useMemo(() => {
        const numApostas = combinations(nDezenas, 5);
        const custo = numApostas * PRECO_APOSTA_SIMPLES;
        const prob = TOTAL_COMBINACOES / numApostas;
        return {
            numeroDeApostas: numApostas,
            custoTotal: custo,
            probabilidadeAcerto: prob,
        };
    }, [nDezenas]);
    
    const sliderBackground = `linear-gradient(to right, #4F46E5 0%, #4F46E5 ${((nDezenas - 5) / (15 - 5)) * 100}%, #4B5563 ${((nDezenas - 5) / (15 - 5)) * 100}%, #4B5563 100%)`;


    return (
         <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-700 hover:border-indigo-500 transition-all duration-300">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Icon path="M10.343 3.94c.09-.542.56-1.007 1.11-1.11l.286-.057a2.25 2.25 0 012.505 2.505l-.057.286c-.103.55-.569 1.02-.111 1.11l.44-.08c.532-.096 1.03.356 1.03.903v4.034c0 .547-.498.999-1.03.903l-.44-.08c-.552.09-.98.603-1.11 1.11l-.057.286a2.25 2.25 0 01-2.505 2.505l-.286-.057c-.55-.103-1.018.36-1.11.903H7.402c-.09-.542-.56-1.007-1.11-1.11l-.286-.057a2.25 2.25 0 01-2.505-2.505l.057-.286c.103-.55.569-1.02.111-1.11l-.44.08c-.532.096-1.03-.356-1.03-.903V8.416c0-.547.498-.999 1.03-.903l.44.08c.552-.09.98-.603 1.11-1.11l.057-.286a2.25 2.25 0 012.505-2.505l.286.057zM12 13.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                Painel de Controle
            </h2>
             <div className="space-y-4">
                <div>
                    <label htmlFor="dezenas" className="block mb-2 font-medium">Dezenas para apostar: <span className="text-indigo-400 font-bold text-lg">{nDezenas}</span></label>
                    <input
                        id="dezenas"
                        type="range"
                        min="5"
                        max="15"
                        value={nDezenas}
                        onChange={(e) => setNDezenas(Number(e.target.value))}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                        style={{ background: sliderBackground }}
                    />
                </div>
                <div className="bg-gray-900/50 p-4 rounded-lg space-y-2">
                    <p>Isso equivale a: <span className="font-bold text-green-400">{numeroDeApostas.toLocaleString('pt-BR')}</span> apostas simples</p>
                    <p>Custo total da aposta: <span className="font-bold text-green-400">R$ {custoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></p>
                    <p>Chance de acertar a Quina: <span className="font-bold text-green-400">1 em {Math.round(probabilidadeAcerto).toLocaleString('pt-BR')}</span></p>
                </div>
            </div>
        </div>
    );
};

const GameGenerator = ({ nDezenas }) => {
    const [numJogos, setNumJogos] = useState(1);
    const [jogosGerados, setJogosGerados] = useState([]);

    const handleGenerate = () => {
        const jogos = [];
        for(let i=0; i < numJogos; i++) {
            jogos.push(generateUniqueRandomNumbers(nDezenas, 1, 80));
        }
        setJogosGerados(jogos);
    }
    
    return (
        <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-700 hover:border-indigo-500 transition-all duration-300">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Icon path="M15.59 14.37a6 6 0 01-5.84 7.38v-4.82a4 4 0 015.84-3.58l-1.8-1.8a2 2 0 00-2.83 0M12 12l9 9" />
                Gerador de Jogos
            </h2>
            <div className="flex gap-4 mb-4">
                <input
                    type="number"
                    value={numJogos}
                    onChange={(e) => setNumJogos(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    min="1"
                />
                <button onClick={handleGenerate} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-md transition-colors">Gerar</button>
            </div>
            {jogosGerados.length > 0 && (
                <div className="bg-gray-900/50 p-4 rounded-lg max-h-48 overflow-y-auto">
                    <ul className="space-y-2">
                        {jogosGerados.map((jogo, index) => (
                            <li key={index} className="text-sm font-mono bg-gray-700/50 p-2 rounded">
                                {jogo.join(', ')}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

const SimulationRunner = ({ nDezenas }) => {
    const [nSimulacoes, setNSimulacoes] = useState(5_000_000);
    const [simulationsForLastResult, setSimulationsForLastResult] = useState(nSimulacoes);
    const [resultado, setResultado] = useState<SimulationResult | null>(null);
    const [loading, setLoading] = useState(false);
    const workerRef = useRef<Worker | null>(null);

    useEffect(() => {
        const blob = new Blob([workerCode], { type: 'application/javascript' });
        const workerUrl = URL.createObjectURL(blob);
        workerRef.current = new Worker(workerUrl);

        workerRef.current.onmessage = (event: MessageEvent<SimulationResult>) => {
            setResultado(event.data);
            setLoading(false);
        };

        return () => {
            workerRef.current?.terminate();
            URL.revokeObjectURL(workerUrl);
        };
    }, []);

    const handleSimulate = () => {
        if (workerRef.current) {
            setLoading(true);
            setResultado(null);
            setSimulationsForLastResult(nSimulacoes);
            const data: SimulationWorkerData = { nSimulacoes, nDezenasApostadas: nDezenas };
            workerRef.current.postMessage(data);
        }
    };

    return (
        <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-700 hover:border-indigo-500 transition-all duration-300">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                 <Icon path="M3.375 4.5C2.339 4.5 1.5 5.34 1.5 6.375V17.625c0 1.036.84 1.875 1.875 1.875h17.25c1.035 0 1.875-.84 1.875-1.875V6.375c0-1.036-.84-1.875-1.875-1.875H3.375zM9 8.25a.75.75 0 000 1.5h6a.75.75 0 000-1.5H9zM9 12a.75.75 0 000 1.5h6a.75.75 0 000-1.5H9z" />
                Simulação de Monte Carlo
            </h2>
            <div className="flex gap-4 mb-4">
                 <input
                    type="number"
                    value={nSimulacoes}
                    onChange={(e) => setNSimulacoes(Number(e.target.value))}
                    className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    placeholder="Número de simulações"
                />
                <button onClick={handleSimulate} disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-md transition-colors whitespace-nowrap">
                    {loading ? 'Simulando...' : 'Simular'}
                </button>
            </div>
            {loading && <div className="text-center p-4">Rodando simulações, isso pode levar um momento...</div>}
            {resultado && (
                <div className="space-y-4">
                    <div className="bg-gray-900/50 p-4 rounded-lg">
                        <h3 className="font-bold text-center mb-2">Sorteio de Referência</h3>
                        <LotteryBalls numbers={resultado.sorteioGabarito} />
                    </div>
                     <div className="bg-gray-900/50 p-4 rounded-lg">
                        <h3 className="font-bold mb-2">Resumo dos Acertos ({nDezenas} Dezenas)</h3>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                            <p>Duques (2): <span className="font-bold text-indigo-400">{resultado.duques.toLocaleString('pt-BR')}</span></p>
                            <p>Ternos (3): <span className="font-bold text-indigo-400">{resultado.ternos.toLocaleString('pt-BR')}</span></p>
                            <p>Quadras (4): <span className="font-bold text-indigo-400">{resultado.quadras.toLocaleString('pt-BR')}</span></p>
                            <p>Quinas (5): <span className="font-bold text-indigo-400">{resultado.quinas.toLocaleString('pt-BR')}</span></p>
                        </div>
                    </div>
                    <div className="bg-gray-900/50 p-4 rounded-lg">
                        <h3 className="font-bold mb-2">Frequência de Prêmios na Simulação</h3>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                            {resultado.duques > 0 && <p>Duque: 1 a cada <span className="font-bold text-indigo-400">{(simulationsForLastResult/resultado.duques).toLocaleString('pt-BR', {maximumFractionDigits: 1})}</span></p>}
                            {resultado.ternos > 0 && <p>Terno: 1 a cada <span className="font-bold text-indigo-400">{(simulationsForLastResult/resultado.ternos).toLocaleString('pt-BR', {maximumFractionDigits: 1})}</span></p>}
                            {resultado.quadras > 0 && <p>Quadra: 1 a cada <span className="font-bold text-indigo-400">{(simulationsForLastResult/resultado.quadras).toLocaleString('pt-BR', {maximumFractionDigits: 0})}</span></p>}
                            {resultado.quinas > 0 && <p>Quina: 1 a cada <span className="font-bold text-indigo-400">{(simulationsForLastResult/resultado.quinas).toLocaleString('pt-BR', {maximumFractionDigits: 0})}</span></p>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const ResultsAnalyzer = () => {
    const [file, setFile] = useState(null);
    const [analysis, setAnalysis] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
            setAnalysis(null);
            setError(null);
        }
    };

    const triggerFileSelect = () => {
        fileInputRef.current?.click();
    };

    const handleAnalyze = async () => {
        if (!file) {
            setError("Por favor, selecione um arquivo primeiro.");
            return;
        }

        setIsLoading(true);
        setError(null);
        setAnalysis(null);

        try {
            const data = await file.arrayBuffer();
            const workbook = XLSX.read(data);
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            
            const frequencies = {};
            for (let i = 1; i <= 80; i++) {
                frequencies[i] = 0;
            }

            let totalDraws = 0;

            // Iterate over all rows from the sheet
            for (const row of json) {
                // Ensure row is an array and not empty
                if (!Array.isArray(row) || row.length === 0) {
                    continue;
                }

                // Extract all valid Quina numbers (1-80) from the row
                const quinaNumbersInRow = row
                    .map(cell => Number(cell))
                    .filter(n => !isNaN(n) && n >= 1 && n <= 80 && Number.isInteger(n));

                // If we find exactly 5 numbers, we assume it's a valid draw
                if (quinaNumbersInRow.length === 5) {
                    totalDraws++;
                    for (const num of quinaNumbersInRow) {
                        frequencies[num]++;
                    }
                } 
                // If we find more than 5 (e.g., a contest number is included),
                // we heuristically assume the last 5 are the drawn numbers.
                // This handles common formats from Caixa where contest number is first.
                else if (quinaNumbersInRow.length > 5) {
                    const potentialDraw = quinaNumbersInRow.slice(-5);
                    totalDraws++;
                    for (const num of potentialDraw) {
                        frequencies[num]++;
                    }
                }
            }


            if (totalDraws === 0) {
              throw new Error("Nenhum sorteio válido encontrado. Verifique se o arquivo contém linhas com 5 dezenas entre 1 e 80.");
            }

            const sortedFrequencies = Object.entries(frequencies)
                .map(([num, freq]) => [Number(num), freq])
                .sort((a, b) => b[1] - a[1]);

            setAnalysis({
                frequencies,
                mostFrequent: sortedFrequencies.slice(0, 5),
                leastFrequent: sortedFrequencies.slice(-5).reverse(),
                totalDraws,
            });

        } catch (e) {
            console.error(e);
            setError(e instanceof Error ? e.message : "Ocorreu um erro ao processar o arquivo. Verifique o formato.");
        } finally {
            setIsLoading(false);
        }
    };

    const FrequencyHeatmap = ({ frequencies }) => {
        const allFrequencies = Object.values(frequencies);
        const maxFreq = Math.max(...allFrequencies);
        const minFreq = Math.min(...allFrequencies);

        const getColor = (freq) => {
            if (maxFreq === minFreq) return 'bg-gray-700';
            const intensity = (freq - minFreq) / (maxFreq - minFreq);
            const lightness = 40 + intensity * 50;
            return `hsl(231, 80%, ${lightness}%)`;
        };

        return (
            <div className="grid grid-cols-10 gap-1.5 p-4 bg-gray-900/50 rounded-lg">
                {Object.entries(frequencies).map(([num, freq]) => (
                    <div
                        key={num}
                        className="aspect-square flex items-center justify-center rounded-md text-xs font-bold transition-transform transform hover:scale-110"
                        style={{ backgroundColor: getColor(freq) }}
                        title={`Número ${num}: ${freq} vezes`}
                    >
                        {num}
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-700 hover:border-indigo-500 transition-all duration-300">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Icon path="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                Analisador de Resultados
            </h2>
            <div className="space-y-4">
                <p className="text-sm text-gray-400">
                    Faça o upload de uma planilha (.xlsx, .csv) com resultados. O sistema espera que os 5 números sorteados estejam nas primeiras 5 colunas de cada linha.
                </p>
                <div className="flex items-center gap-4">
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".xlsx, .xls, .csv" />
                    <button
                        onClick={triggerFileSelect}
                        className="flex-grow bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md transition-colors flex items-center justify-center gap-2"
                    >
                        <Icon path="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
                        {file ? file.name : "Selecionar Arquivo"}
                    </button>
                    <button
                        onClick={handleAnalyze}
                        disabled={isLoading || !file}
                        className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-md transition-colors whitespace-nowrap"
                    >
                        {isLoading ? "Analisando..." : "Analisar"}
                    </button>
                </div>
                {error && <div className="text-red-400 text-center p-2 bg-red-900/50 rounded-md">{error}</div>}
                {isLoading && <div className="text-center p-4">Processando arquivo...</div>}
                {analysis && (
                    <div className="space-y-6 pt-4">
                        <div className="bg-gray-900/50 p-4 rounded-lg">
                            <h3 className="font-bold text-center mb-4">Frequência dos Números (Total de {analysis.totalDraws.toLocaleString('pt-BR')} sorteios)</h3>
                            <FrequencyHeatmap frequencies={analysis.frequencies} />
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="bg-gray-900/50 p-4 rounded-lg">
                                <h3 className="font-bold mb-2">Mais Sorteados</h3>
                                <ul className="space-y-1">
                                    {analysis.mostFrequent.map(([num, freq]) => (
                                        <li key={num} className="flex justify-between items-center text-sm">
                                            <span>Número <span className="font-bold text-indigo-400">{num}</span></span>
                                            <span className="text-gray-400">{freq.toLocaleString('pt-BR')} vezes</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="bg-gray-900/50 p-4 rounded-lg">
                                <h3 className="font-bold mb-2">Menos Sorteados</h3>
                                <ul className="space-y-1">
                                    {analysis.leastFrequent.map(([num, freq]) => (
                                        <li key={num} className="flex justify-between items-center text-sm">
                                            <span>Número <span className="font-bold text-indigo-400">{num}</span></span>
                                            <span className="text-gray-400">{freq.toLocaleString('pt-BR')} vezes</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};


// --- Main App Component ---

function App() {
  const [nDezenasApostadas, setNDezenasApostadas] = useState(5);
  const [activeTab, setActiveTab] = useState('simulator');

  const getTabClass = (tabName) => {
    return activeTab === tabName
      ? "bg-indigo-600 text-white font-bold py-2 px-6 rounded-md transition-colors"
      : "bg-gray-700 hover:bg-gray-600 text-gray-300 font-bold py-2 px-6 rounded-md transition-colors";
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-8" style={{background: 'radial-gradient(circle, rgba(19,26,49,1) 0%, rgba(11,15,29,1) 100%)'}}>
        <div className="max-w-4xl mx-auto">
            <header className="text-center mb-8">
                 <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-400 to-blue-400 relative">
                    Analisador de Apostas Quina
                     <span className="absolute -top-1 -left-2 w-full h-full bg-gradient-to-r from-purple-500 to-blue-500 blur-2xl opacity-20"></span>
                </h1>
                <p className="text-gray-400 mt-2">Sua ferramenta completa para análise e simulação.</p>
            </header>
            
            <div className="flex justify-center items-center gap-4 mb-8">
                <button onClick={() => setActiveTab('simulator')} className={getTabClass('simulator')}>
                    Simulador
                </button>
                <button onClick={() => setActiveTab('analyzer')} className={getTabClass('analyzer')}>
                    Analisador
                </button>
            </div>

            <main>
                {activeTab === 'simulator' && (
                    <div className="space-y-6">
                        <ControlPanel nDezenas={nDezenasApostadas} setNDezenas={setNDezenasApostadas} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <GameGenerator nDezenas={nDezenasApostadas} />
                            <SimulationRunner nDezenas={nDezenasApostadas} />
                        </div>
                    </div>
                )}

                {activeTab === 'analyzer' && (
                    <ResultsAnalyzer />
                )}
            </main>
        </div>
    </div>
  );
}

export default App;
