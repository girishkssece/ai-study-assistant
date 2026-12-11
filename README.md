# AI Study Assistant

Full-stack AI Study Assistant with React (Vite) frontend, Node.js/Express backend, RAG pipeline (FAISS vector store, embeddings, LLM), Redis, and automated CI.

## Project Structure

```text
ai-study-assistant/
├── client/                  # React (Vite)
│   └── src/{pages,components,api,context}
├── server/
│   ├── src/
│   │   ├── config/          # db.js, redis.js
│   │   ├── models/          # User, Note, Chunk, Quiz, Attempt
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── middleware/      # auth.js, errors.js
│   │   ├── services/        # embedding.js, vectorStore.js (FAISS), rag.js, llm.js
│   │   ├── app.js
│   │   └── server.js
│   └── tests/               # Jest + Supertest
├── .github/workflows/ci.yml
└── README.md
```

## Getting Started

### Client
```bash
cd client
npm install
npm run dev
```

### Server
```bash
cd server
npm install
npm run dev
npm test
```
