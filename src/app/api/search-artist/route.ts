import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { generateGroundedJSON } from "@/lib/gemini";
import { normalizeKey } from "@/lib/utils";
import { ArtistCacheItem } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query || typeof query !== "string" || query.trim().length < 2) {
      return NextResponse.json(
        { error: "Informe o nome do artista para pesquisar." },
        { status: 400 }
      );
    }

    const cacheId = normalizeKey(query);
    const cacheRef = adminDb.collection("artists_cache").doc(cacheId);
    const cachedSnap = await cacheRef.get();

    if (cachedSnap.exists) {
      return NextResponse.json({
        source: "cache",
        artist: cachedSnap.data() as ArtistCacheItem,
      });
    }

    const prompt = `
Você é um especialista em quadrinhos e na CCXP (Comic Con Experience no Brasil).
Pesquise no Google sobre o artista de quadrinhos: "${query}".
Retorne APENAS um objeto JSON válido (sem texto extra) no formato exato abaixo, em Português do Brasil:
{
  "name": "Nome completo oficial do artista",
  "mainRole": "Função principal (ex: Roteirista, Desenhista, Capista, Arte-finalista)",
  "notableWorks": ["Obra 1", "Obra 2", "Obra 3", "Obra 4"],
  "ccxpStatus": "Status curto de confirmação/participação na CCXP (ex: Confirmado na CCXP, Participou em edições anteriores, Sem confirmação atual)"
}
`;

    const aiData = await generateGroundedJSON<{
      name: string;
      mainRole: string;
      notableWorks: string[];
      ccxpStatus: string;
    }>(prompt);

    const canonicalId = normalizeKey(aiData.name || query);
    const artistData: ArtistCacheItem = {
      id: canonicalId,
      name: aiData.name || query.trim(),
      mainRole: aiData.mainRole || "Quadrinista",
      notableWorks: Array.isArray(aiData.notableWorks)
        ? aiData.notableWorks.slice(0, 5)
        : [],
      ccxpStatus: aiData.ccxpStatus || "Verificar programação oficial da CCXP",
      updatedAt: Date.now(),
    };

    await Promise.all([
      cacheRef.set(artistData, { merge: true }),
      adminDb.collection("artists_cache").doc(canonicalId).set(artistData, { merge: true }),
    ]);

    return NextResponse.json({ source: "api", artist: artistData });
  } catch (error) {
    console.error("Erro em /api/search-artist:", error);
    return NextResponse.json(
      { error: "Erro ao buscar informações do artista." },
      { status: 500 }
    );
  }
}
