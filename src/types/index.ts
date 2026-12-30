export interface ArtistCacheItem {
  id: string;
  name: string;
  mainRole: string; // Ex: Roteirista, Desenhista, Capista
  notableWorks: string[];
  ccxpStatus: string; // Ex: "Confirmado CCXP", "Convidado recorrente", "Não confirmado"
  updatedAt: number;
}

export interface UserArtist extends ArtistCacheItem {
  autographPrice: number;
  addedAt: number;
}

export interface ComicCreator {
  name: string;
  role: string;
}

export interface ComicCacheItem {
  id: string;
  title: string;
  issueNumber: string;
  releaseYear: string;
  coverUrl: string;
  creators: ComicCreator[];
  isKeyIssue: boolean;
  keyReason: string;
  updatedAt: number;
}

export type ComicStatus = "Pendente" | "Autografado";

export interface UserComic extends ComicCacheItem {
  status: ComicStatus;
  comboPromoPrice: number | null; // Sobrescreve a soma automática quando preenchido
  calculatedPrice: number; // Sincronizado com os preços dos artistas
  addedAt: number;
}

export interface ResearchIssue {
  seriesTitle: string;
  issueNumber: string;
  releaseYear: string;
  role: string;
  isKeyIssue: boolean;
  keyReason: string;
  coverUrl?: string;
}

export interface ResearchCacheItem {
  id: string;
  query: string;
  normalizedQuery: string;
  artistName: string;
  workedTogether: boolean;
  summary: string;
  issues: ResearchIssue[];
  updatedAt: number;
}

export type TabKey = "artists" | "comics" | "research";
