import { type NextRequest, NextResponse } from "next/server";
import { VectorStoreManager } from "@/lib/vector-store";

export async function DELETE(request: NextRequest) {
  try {
    const { apiKey, documentId } = await request.json();

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key is required" },
        { status: 400 }
      );
    }

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    const vectorStore = new VectorStoreManager(apiKey);
    await vectorStore.deleteDocumentById(documentId);

    return NextResponse.json({
      success: true,
      message: "Document deleted successfully",
      documentId,
    });
  } catch (error) {
    console.error("Delete document error:", error);
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 }
    );
  }
}