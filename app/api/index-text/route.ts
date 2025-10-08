import { type NextRequest, NextResponse } from "next/server";
import { VectorStoreManager } from "@/lib/vector-store";

export async function POST(request: NextRequest) {
  try {
    const { text, apiKey } = await request.json();

    if (!text || !text.trim()) {
      return NextResponse.json({ error: "No text provided" }, { status: 400 });
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key required" },
        { status: 400 }
      );
    }

    const vectorStore = new VectorStoreManager(apiKey);
    const documentId = `text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const chunks = await vectorStore.indexText(text, "manual-input", documentId);

    return NextResponse.json({
      success: true,
      message: "Text indexed successfully",
      chunks,
    });
  } catch (error) {
    console.error("Text indexing error:", error);
    return NextResponse.json(
      { error: "Failed to index text" },
      { status: 500 }
    );
  }
}
