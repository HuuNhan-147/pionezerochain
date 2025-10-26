// File: src/types/studio.ts
export interface StudioInfo {
  id: string;
  name: string;
  wallet: string;
  isRegistered: boolean;
}

export interface GameRegistry {
  studioId: string;
  contractAddr: string;
  owner: string;
  name: string;
  description: string;
  index: number;
  createdAt: number;
}