import { UserArtist, UserComic } from "@/types";

export function normalizeKey(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value || 0);
}

/**
 * Cruza os criadores de uma HQ com os artistas salvos pelo usuário.
 */
export function getMatchedArtistsForComic(
  comic: Pick<UserComic, "creators">,
  userArtists: UserArtist[]
): UserArtist[] {
  const matchedMap = new Map<string, UserArtist>();

  for (const creator of comic.creators || []) {
    const normalizedCreator = normalizeName(creator.name);
    const found = userArtists.find(
      (artist) => normalizeName(artist.name) === normalizedCreator
    );
    if (found) {
      matchedMap.set(found.id, found);
    }
  }

  return Array.from(matchedMap.values());
}

/**
 * Calcula o preço efetivo da HQ (respeitando valor promocional de combo, se houver).
 */
export function calculateComicPricing(
  comic: Pick<UserComic, "creators" | "comboPromoPrice">,
  userArtists: UserArtist[]
) {
  const matchedArtists = getMatchedArtistsForComic(comic, userArtists);
  const isCombo = matchedArtists.length >= 2;
  const sumPrice = matchedArtists.reduce(
    (acc, artist) => acc + (Number(artist.autographPrice) || 0),
    0
  );
  const finalPrice =
    comic.comboPromoPrice !== null && comic.comboPromoPrice !== undefined
      ? Number(comic.comboPromoPrice)
      : sumPrice;

  return {
    matchedArtists,
    isCombo,
    sumPrice,
    finalPrice,
  };
}
