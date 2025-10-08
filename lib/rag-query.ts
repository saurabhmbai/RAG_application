import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { QdrantVectorStore } from "@langchain/qdrant";

export class RAGQuerySystem {
  private genAI: GoogleGenerativeAI;
  private embeddings: GoogleGenerativeAIEmbeddings;
  private vectorStore: QdrantVectorStore | null = null;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);

    this.embeddings = new GoogleGenerativeAIEmbeddings({
      apiKey: apiKey,
      modelName: "text-embedding-004",
    });
  }

  async initializeVectorStore() {
    if (!this.vectorStore) {
      try {
        this.vectorStore = await QdrantVectorStore.fromExistingCollection(
          this.embeddings,
          {
            url: process.env.QDRANT_URL || "http://localhost:6333",
            apiKey: process.env.QDRANT_API_KEY,
            collectionName: "rag-documents",
          }
        );
      } catch (error) {
        console.log(
          "No existing collection found, will create when documents are added"
        );
        return null;
      }
    }
    return this.vectorStore;
  }

  async query(userQuery: string): Promise<string> {
    try {
      await this.initializeVectorStore();

      if (!this.vectorStore) {
        return "No documents have been indexed yet. Please add some documents first.";
      }

      // Retrieve relevant chunks from top 3 most relevant chunks for any query
      const vectorRetriever = this.vectorStore.asRetriever({
        k: 3,
      });
      const relevantChunks = await vectorRetriever.invoke(userQuery);

      if (relevantChunks.length === 0) {
        return "I couldn't find any relevant information in the indexed documents to answer your question.";
      }

      const SYSTEM_PROMPT = `You are an AI assistant that answers questions based on the provided context from indexed documents. Only answer based on the available context.
      
      Context: ${JSON.stringify(
        relevantChunks.map((chunk) => ({
          content: chunk.pageContent,
          source: chunk.metadata.source,
          type: chunk.metadata.type,
        }))
      )}`;

      const model = this.genAI.getGenerativeModel({ 
        model: "gemini-2.0-flash-exp",
        generationConfig: {
          temperature: 0.1,
        },
      });

      const prompt = `${SYSTEM_PROMPT}\n\nUser Question: ${userQuery}`;
      
      const result = await model.generateContent(prompt);
      const response = result.response;
      
      return response.text() || "I couldn't generate a response.";
    } catch (error) {
      console.log(`RAG query error: ${error}`);
      throw error;
    }
  }
}

// Example usage
const apiKey = process.env.GOOGLE_API_KEY || "";
const ragQuerySystem = new RAGQuerySystem(apiKey);

const main = async () => {
  try {
    const userQuery =
      "please, can you tell me about the MongoDB hosting is what and why use?";
    const response = await ragQuerySystem.query(userQuery);
    console.log("Response:", response);
  } catch (error) {
    console.log(`Reterival chat phase error: ${error}`);
  }
};

main();
