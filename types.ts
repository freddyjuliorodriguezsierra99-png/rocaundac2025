
export enum RockType {
  IGNEOUS = 'Ígnea',
  SEDIMENTARY = 'Sedimentaria',
  METAMORPHIC = 'Metamórfica',
  VOLCANIC = 'Volcánica',
  UNKNOWN = 'Desconocida'
}

export interface RockAnalysis {
  name: string;
  type: RockType;
  characteristics: string[];
  composition: string;
  texture: string;
  geologicalContext: string;
}

export interface AppState {
  image: string | null;
  analysis: RockAnalysis | null;
  videoUrl: string | null;
  isAnalyzing: boolean;
  isAnimating: boolean;
  error: string | null;
  animationProgress: string;
}
