import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Prompt from "@/models/Prompt";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  try {
    await connectDB();

    const doc = await Prompt.findById(id).lean();

    if (!doc) {
      return NextResponse.json(
        { error: "해당 ID의 문서를 찾을 수 없습니다." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      id: String(doc._id),
      prompt: doc.prompt,
      type1: doc.type1,
      type2: doc.type2,
      imgUrl: doc.imgUrl ?? null,
      done: doc.imgUrl != null,
    });
  } catch (error) {
    console.error("MongoDB 조회 오류:", error);
    return NextResponse.json(
      { error: "문서 조회 중 오류가 발생했습니다." },
      { status: 500 },
    );
  }
}
