import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Prompt from "@/models/Prompt";

export const runtime = "nodejs";

const DEEPL_API_URL = "https://api-free.deepl.com/v2/translate";
const DEEPL_API_KEY = process.env.DEEPL_API_KEY!;

async function translateToEnglish(text: string): Promise<string> {
  const res = await fetch(DEEPL_API_URL, {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${DEEPL_API_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      text,
      target_lang: "EN",
    }),
  });

  if (!res.ok) {
    console.error("DeepL 번역 실패:", await res.text());
    return text; // 번역 실패 시 원문 그대로 사용
  }

  const data = await res.json();
  return data.translations?.[0]?.text ?? text;
}

export async function GET(request: NextRequest) {
  const prompt = request.nextUrl.searchParams.get("prompt")?.trim();
  const type1 = request.nextUrl.searchParams.get("type1")?.trim();
  const type2 = request.nextUrl.searchParams.get("type2")?.trim();

  if (!prompt || !type1 || !type2) {
    return NextResponse.json(
      { error: "prompt, type1, type2 쿼리스트링이 모두 필요합니다." },
      { status: 400 },
    );
  }

  try {
    // 프롬프트를 영어로 번역
    const translatedPrompt = await translateToEnglish(prompt);

    await connectDB();

    const saved = await Prompt.create({
      prompt: translatedPrompt,
      type1,
      type2,
      imgUrl: null,
    });

    return NextResponse.json(
      {
        message: "프롬프트가 성공적으로 저장되었습니다.",
        data: {
          _id: saved._id,
          prompt: saved.prompt,
          type1: saved.type1,
          type2: saved.type2,
          imgUrl: saved.imgUrl,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("MongoDB 저장 오류:", error);
    return NextResponse.json(
      { error: "데이터 저장 중 오류가 발생했습니다." },
      { status: 500 },
    );
  }
}
