# RAG Application - Chat with Your Documents (Gemini-Powered)

A powerful Retrieval Augmented Generation (RAG) application that lets you upload documents and chat with them using Google's Gemini AI.

## What is RAG?

RAG (Retrieval Augmented Generation) combines document retrieval with AI generation to answer questions based on your specific documents. Instead of relying on the AI's training data, it searches through your uploaded content to provide accurate, source-based answers.

## Features

- Upload PDF, CSV, and TXT files
- Add text content directly
- Scrape websites for content
- Chat with your documents using Gemini Flash 2.0
- Local vector database storage (Qdrant)
- Modern web interface with real-time updates
- Gemini embeddings for superior semantic search

## 🚀 Complete Setup Guide

### Prerequisites
- **Node.js 18+** (Check: `node --version`)
- **Docker & Docker Compose** (Check: `docker --version`)
- **Google Gemini API Key** (Get from: https://makersuite.google.com/app/apikey)

### 📋 Step-by-Step Installation

#### 1. **Clone and Setup Project**
```bash
git clone https://github.com/saurabhmb/RAG_application.git
cd RAG_application_gemini
npm install
```

#### 2. **Fix Docker Permissions (Important!)**
```bash
# Add your user to docker group to avoid permission errors
sudo usermod -aG docker $USER

# Apply group changes (logout/login or use newgrp)
newgrp docker

# Verify docker works without sudo
docker --version
```

#### 3. **Start Vector Database**
```bash
# Option 1: If docker group setup worked
docker-compose up -d

# Option 2: If you get permission errors, use sudo
sudo docker-compose up -d

# Verify Qdrant is running
curl http://localhost:6333/collections
# Should return: {"result":{"collections":[]},"status":"ok",...}
```

#### 4. **Configure Environment Variables**
Create `.env` file in project root:
```env
# Gemini AI Configuration (REQUIRED)
GOOGLE_API_KEY=AIzaSy...your_gemini_api_key_here

# Qdrant Vector Database Configuration
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=

# Development Settings
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

#### 5. **Install Dependencies and Start**
```bash
# Install all required packages
npm install

# Start the development server
npm run dev
```

#### 6. **Access Application**
Open your browser and navigate to: **http://localhost:3000**

## 💡 How to Use

### First Time Setup:
1. **Enter your Gemini API key** in the application interface
   - Key format: `AIzaSy...` (starts with "AIza")
   - Get key from: https://makersuite.google.com/app/apikey

### Adding Content:
2. **Upload your documents:**
   - **Files**: PDF, CSV, TXT (max 10MB each)
   - **Text**: Paste content directly
   - **Websites**: Enter URLs to scrape content

3. **Start chatting** with your indexed documents
4. Ask specific questions about your uploaded content

## 🔧 How It Works

1. **Document Processing**: Files split into semantic chunks (1000 chars + 200 overlap)
2. **Vector Creation**: Chunks converted to embeddings using **Gemini text-embedding-004**
3. **Storage**: Vectors stored in Qdrant for lightning-fast retrieval
4. **Query Processing**: Semantic search finds 3 most relevant chunks
5. **AI Response**: **Gemini Flash 2.0** generates contextual answers using retrieved content

## 🛠️ Technology Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **Vector Database**: Qdrant (Docker)
- **AI Models**: 
  - Chat: Google Gemini Flash 2.0 (`gemini-2.0-flash-exp`)
  - Embeddings: Google Gemini (`text-embedding-004`)
- **Document Processing**: LangChain with Google AI integration

## 🚨 Troubleshooting Guide

### **Docker Permission Errors**
```bash
# ERROR: permission denied while trying to connect to Docker daemon
# SOLUTION 1: Use sudo (temporary fix)
sudo docker-compose up -d

# SOLUTION 2: Fix permissions permanently
sudo usermod -aG docker $USER
newgrp docker  # Apply changes immediately
# OR logout and login again
```

### **Common Issues & Solutions**

| Issue | Solution |
|-------|----------|
| **"Gemini API key required"** | Enter valid Gemini key starting with `AIzaSy` |
| **"Collection not found"** | Normal on first run - upload a document to create collection |
| **"Failed to index file"** | Check Gemini API key and ensure Qdrant is running |
| **"No documents found"** | Upload documents first before chatting |
| **Connection errors** | Verify Docker containers are running |
| **File upload not working** | Check API key format and browser console for errors |

### **Diagnostic Commands**
```bash
# Check if Qdrant is accessible
curl http://localhost:6333/collections

# Check Docker containers status
docker ps
# Should show: qdrant-rag container running

# Check application logs
npm run dev
# Look for "Api key is used with unsecure connection" (this is normal)

# Restart everything cleanly
docker-compose down
docker-compose up -d
npm run dev
```

### **Environment Validation**
```bash
# Verify all prerequisites
node --version    # Should be 18+
docker --version  # Should work without sudo
curl --version    # For testing endpoints

# Check environment file
cat .env
# Should contain: GOOGLE_API_KEY=AIzaSy...
```

## 📝 Environment Variables

Create `.env` file in project root with these variables:

```env
# Gemini AI Configuration (REQUIRED)
GOOGLE_API_KEY=AIzaSy...your_gemini_api_key_here

# Qdrant Vector Database Configuration
QDRANT_URL=http://localhost:6333          # Local Docker setup
QDRANT_API_KEY=                           # Empty for local, required for Qdrant Cloud

# Application Configuration
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### **Getting Your Gemini API Key:**
1. Visit: https://makersuite.google.com/app/apikey
2. Sign in with Google account
3. Click "Create API Key"
4. Copy the key (starts with `AIzaSy`)
5. Paste into your `.env` file

### **Optional: Qdrant Cloud Setup**
```env
# For production or cloud deployment
QDRANT_URL=https://your-cluster.qdrant.io
QDRANT_API_KEY=your_qdrant_cloud_api_key
```

## 🔌 API Endpoints

| Endpoint | Method | Description | Payload |
|----------|--------|-------------|---------|
| `/api/index-text` | POST | Add text content | `{text: string, apiKey: string}` |
| `/api/index-file` | POST | Upload files (PDF/CSV/TXT) | `FormData{file, apiKey}` |
| `/api/index-website` | POST | Scrape website content | `{url: string, apiKey: string}` |
| `/api/chat` | POST | Chat with documents | `{query: string, apiKey: string}` |
| `/api/rag-store` | GET | Get document statistics | - |
| `/api/delete-index` | DELETE | Clear all documents | `{apiKey: string}` |

## 🧪 Testing the Setup

### **1. Create Test File**
```bash
echo "This is a test document for RAG. It contains information about machine learning and AI." > test.txt
```

### **2. Test API Key Validation**
- Open http://localhost:3000
- Enter your Gemini API key
- Should see green checkmark: "API key is valid and ready to use"

### **3. Test File Upload**
- Click "File" tab
- Upload `test.txt`
- Should see progress bar and success message

### **4. Test Chat**
- Type: "What does this document say about AI?"
- Should get response based on uploaded content

### **5. Verify Collection Created**
```bash
curl http://localhost:6333/collections
# Should now show "rag-documents" collection
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see LICENSE file for details
