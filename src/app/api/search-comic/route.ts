import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { generateGroundedJSON } from "@/lib/gemini";
import { normalizeKey } from "@/lib/utils";
import { ComicCacheItem, ComicCreator } from "@/types";

const COMIC_VINE_BASE = "https://comicvine.gamespot.com/api";

async function fetchComicVineIssues(query: string) {
  const apiKey = process.env.COMIC_VINE_API_KEY;
  if (!apiKey) throw new Error("COMIC_VINE_API_KEY não configurada.");

  const searchUrl = `${COMIC_VINE_BASE}/search/?api_key=${apiKey}&format=json&resources=issue&query=${encodeURIComponent(
    query
  )}&limit=5`;

  const res = await fetch(searchUrl, {
    headers: { "User-Agent": "CCXPAutographTracker/1.0" },
  });

  if (!res.ok) throw new Error("Falha ao consultar Comic Vine API.");
  const data = await res.json();
  return data.results || [];
}

async function fetchIssueDetails(apiDetailUrl: string): Promise<ComicCreator[]> {
  const apiKey = process.env.COMIC_VINE_API_KEY;
  const detailUrl = `${apiDetailUrl}?api_key=${apiKey}&format=json&field_list=person_credits`;

  const res = await fetch(detailUrl, {
    headers: { "User-Agent": "CCXPAutographTracker/1.0" },
  });

  if (!res.ok) return [];
  const data = await res.json();
  const credits = data?.results?.person_credits || [];

  return credits.map((c: { name: string; role?: string }) => ({
    name: c.name,
    role: c.role || "Criador",
  }));
}

async function checkKeyIssue(title: string, issueNumber: string, year: string) {
  try {
    const prompt = `
Pesquise se a edição de quadrinhos "${title} #${issueNumber}" (${year}) é considerada uma "Key Issue" relevante para colecionadores.
Responda APENAS um JSON válido em Português do Brasil:
{
  "isKeyIssue": true ou false,
  "keyReason": "Motivo curto (máx 100 caracteres), ex: '1ª aparição do personagem X' ou '' se não for Key Issue"
}
`;
    return await generateGroundedJSON<{ isKeyIssue: boolean; keyReason: string }>(prompt);
  } catch {
    return { isKeyIssue: false, keyReason: "" };
  }
}

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query || typeof query !== "string" || query.trim().length < 2) {
      return NextResponse.json(
        { error: "Informe o título e número da HQ (ex: Daredevil #1)." },
        { status: 400 }
      );
    }

    const cacheId = normalizeKey(query);
    const cacheRef = adminDb.collection("comics_cache").doc(cacheId);
    const cachedSnap = await cacheRef.get();

    if (cachedSnap.exists) {
      return NextResponse.json({
        source: "cache",
        results: cachedSnap.data()?.results as ComicCacheItem[],
      });
    }

    const rawIssues = await fetchComicVineIssues(query);

    const topIssues = rawIssues.slice(0, 3);
    const enrichedResults: ComicCacheItem[] = await Promise.all(
      topIssues.map(async (issue: any) => {
        const seriesName = issue.volume?.name || issue.name || query;
        const issueNumber = issue.issue_number || "1";
        const releaseYear = issue.cover_date
          ? String(issue.cover_date).slice(0, 4)
          : "N/A";

        const [creators, keyInfo] = await Promise.all([
          issue.api_detail_url ? fetchIssueDetails(issue.api_detail_url) : [],
          checkKeyIssue(seriesName, issueNumber, releaseYear),
        ]);

        return {
          id: `cv-${issue.id}`,
          title: seriesName,
          issueNumber: String(issueNumber),
          releaseYear,
          coverUrl:
            issue.image?.medium_url ||
            issue.image?.small_url ||
            "",
          creators,
          isKeyIssue: Boolean(keyInfo.isKeyIssue),
          keyReason: keyInfo.isKeyIssue ? keyInfo.keyReason : "",
          updatedAt: Date.now(),
        };
      })
    );

    if (enrichedResults.length > 0) {
      await cacheRef.set({
        query: query.trim(),
        results: enrichedResults,
        updatedAt: Date.now(),
      });
    }

    return NextResponse.json({ source: "api", results: enrichedResults });
  } catch (error) {
    console.error("Erro em /api/search-comic:", error);
    return NextResponse.json(
      { error: "Erro ao buscar informações da HQ." },
      { status: 500 }
    );
  }
}
