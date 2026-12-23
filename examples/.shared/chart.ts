export interface ChartData {
  labels: string[];
  datasets: { data: number[]; backgroundColor: string[]; sum: number }[];
}

interface ChartInstance {
  update(): void;
}

/** The release pages load Chart.js 2 as a browser global. */
export function createChart(
  context: CanvasRenderingContext2D,
  config: { type: string; data: ChartData; options: object },
): ChartInstance | undefined {
  const { Chart } = window as Window & {
    Chart?: new (
      context: CanvasRenderingContext2D,
      options: typeof config,
    ) => ChartInstance;
  };
  if (Chart) return new Chart(context, config);
  return undefined;
}
