import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { generateGroundedJSON } from "@/lib/gemini";
import { normalizeKey } from "@/lib/utils";
import { ResearchCacheItem, ResearchIssue } from "@/types";

async function findCoverFromComicVine(seriesTitle: string, issueNumber: string): Promise<string> {
  const apiKey = process.env.COMIC_VINE_API_KEY;
  if (!apiKey) return "";

  try {
    const q = `${seriesTitle} ${issueNumber}`;
    const url = `https://comicvine.gamespot.com/api/search/?api_key=${apiKey}&format=json&resources=issue&query=${encodeURIComponent(
      q
    )}&limit=1`;
    const res = await fetch(url, {
      headers: { "User-Agent": "CCXPAutographTracker/1.0" },
    });
    if (!res.ok) return "";
    const data = await res.json();
    return data?.results?.[0]?.image?.medium_url || "";
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query || typeof query !== "string" || query.trim().length < 4) {
      return NextResponse.json(
        { error: "Digite uma pergunta completa sobre um artista e personagem/franquia." },
        { status: 400 }
      );
    }

    const normalizedQuery = normalizeKey(query);
    const cacheRef = adminDb.collection("research_cache").doc(normalizedQuery);
    const cachedSnap = await cacheRef.get();

    if (cachedSnap.exists) {
      return NextResponse.json({
        source: "cache",
        result: cachedSnap.data() as ResearchCacheItem,
      });
    }

    const prompt = `
Você é um pesquisador especialista em histórico de quadrinhos (Marvel, DC, Image, IDW, etc.).
Responda à pergunta do colecionador usando busca atualizada na web:
"${query}"

Retorne ESTRITAMENTE um JSON válido (sem texto antes ou depois) no seguinte formato, com explicações em Português do Brasil:
{
  "artistName": "Nome completo oficial do artista mencionado na pergunta",
  "workedTogether": true ou false,
  "summary": "Resumo direto e claro em português explicando a participação do artista com o personagem/franquia.",
  "issues": [
    {
      "seriesTitle": "Título original da série (em inglês para facilitar busca em catálogo)",
      "issueNumber": "Número da edição (ex: 1, 26, Annual 1)",
      "releaseYear": "Ano de lançamento (ex: 2020)",
      "role": "Função (ex: Roteiro, Desenho, Capa Variante)",
      "isKeyIssue": true ou false,
      "keyReason": "Motivo curto em português se for Key Issue, ou string vazia"
    }
  ]
}
Liste até 6 edições mais relevantes/icônicas caso workedTogether seja true, ou array vazio [] se for false.
`;

    const aiData = await generateGroundedJSON<{
      artistName: string;
      workedTogether: boolean;
      summary: string;
      issues: ResearchIssue[];
    }>(prompt);

    const issuesWithCovers: ResearchIssue[] = await Promise.all(
      (aiData.issues || []).slice(0, 6).map(async (issue, index) => {
        const coverUrl =
          index < 4
            ? await findCoverFromComicVine(issue.seriesTitle, issue.issueNumber)
            : "";
        return {
          ...issue,
          coverUrl,
        };
      })
    );

    const result: ResearchCacheItem = {
      id: normalizedQuery,
      query: query.trim(),
      normalizedQuery,
      artistName: aiData.artistName || "",
      workedTogether: Boolean(aiData.workedTogether),
      summary: aiData.summary || "Não foram encontradas informações conclusivas.",
      issues: issuesWithCovers,
      updatedAt: Date.now(),
    };

    await cacheRef.set(result);

    return NextResponse.json({ source: "api", result });
  } catch (error) {
    console.error("Erro em /api/research-credits:", error);
    return NextResponse.json(
      { error: "Erro ao processar pesquisa inteligente." },
      { status: 500 }
    );
  }
}
