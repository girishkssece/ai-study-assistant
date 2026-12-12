# 📚 AI Study Assistant

![CI/CD](https://github.com/girishkssece/ai-study-assistant/actions/workflows/ci.yml/badge.svg)

A full-stack MERN application that lets students organize study notes, ask questions answered **only from their own notes** (RAG), generate AI quizzes, and track their scores.

## 🔗 Live Links

- **Frontend:** https://ai-study-assistant-1-rjn0.onrender.com
- **Backend API:** https://ai-study-assistant-u74p.onrender.com
- **Health Check:** https://ai-study-assistant-u74p.onrender.com/api/health

> Hosted on Render's free tier, so the first request after a period of inactivity can take 30–60 seconds while the server wakes up.

## ✨ Features

- 🔐 **Authentication:** register and login with JWT and bcrypt password hashing
- 📝 **Notes:** create, edit, search and delete notes, or upload PDF / TXT / MD files
- 🤖 **Ask AI (RAG):** questions are answered only from your notes, with source references
- 🧠 **AI quiz generator:** multiple-choice quizzes (easy / medium / hard) from any note or topic
- 📊 **Score tracking:** attempt history, average, best score, weakest subject and trend chart
- ⚡ **Redis caching:** repeated questions are answered instantly from cache
- 🧪 **Automated testing and CI/CD:** 30 tests run on every push, and deployment happens only if they pass

## 🏗️ System Architecture

```mermaid
flowchart LR
    B["Browser / Student"]
    API["Node.js + Express API<br/>(Render Web Service)"]
    DB[("MongoDB Atlas")]
    RD[("Upstash Redis")]
    AI["llm.js - Gemini Service"]
    RAG["rag.js - Chunker + FAISS Engine"]
    G["Google Gemini API"]

    B -->|"React + Vite SPA (Render Static Site)"| API
    API -->|"Permanent Data: users, notes, chunks, quizzes, attempts"| DB
    API -->|"AI Answer Cache + TTL"| RD
    API -->|"/api/notes/upload"| RAG
    API -->|"/api/chat/ask and /api/quizzes/generate"| AI
    AI -->|"Top-5 Chunk Retrieval"| RAG
    RAG -->|"Save / Read Chunks + Embeddings, Rebuild Index on Startup"| DB
    RAG -->|"Embed Chunks and Queries"| G
    AI -->|"Grounded Prompt + Context"| G
```

### RAG Flow: Upload and Ask

```mermaid
sequenceDiagram
    actor User
    participant API as Express API
    participant G as Gemini
    participant F as FAISS
    participant M as MongoDB
    participant R as Redis

    Note over User,M: 1. Upload note (indexing)
    User->>API: Upload PDF / TXT / typed note
    API->>API: Extract text and split into chunks
    API->>G: Embed chunks
    G-->>API: Vectors
    API->>M: Save note, chunks and embeddings
    API->>F: Add vectors to user's index

    Note over User,R: 2. Ask a question (retrieval + generation)
    User->>API: Question
    API->>R: Check cache
    alt Cache hit
        R-->>API: Cached answer
    else Cache miss
        API->>G: Embed question
        API->>F: Top-5 similar chunks
        API->>G: Prompt = question + retrieved chunks only
        G-->>API: Grounded answer
        API->>R: Store answer with TTL
    end
    API-->>User: Answer + source notes
```

### Quiz and Score Flow

```mermaid
flowchart LR
    A[Select note and difficulty] --> B[Retrieve note content]
    B --> C[Gemini generates MCQs as JSON]
    C --> D{Validate: 4 options, 1 answer}
    D -->|invalid| C
    D -->|valid| E[(Save quiz in MongoDB<br/>answers hidden from client)]
    E --> F[User takes quiz]
    F --> G[Server scores submission]
    G --> H[(Save attempt)]
    H --> I[Stats: average, best,<br/>weakest subject, trend]
```

### CI/CD Pipeline

```mermaid
flowchart LR
    Dev[Developer] -->|git push| GH[GitHub]
    GH --> CI{GitHub Actions}
    CI --> T["Server tests<br/>Jest + Supertest<br/>(MongoDB container)"]
    CI --> B["Client build<br/>(Vite)"]
    T --> OK{All passed?}
    B --> OK
    OK -->|yes| D[Render deploy hooks]
    OK -->|no| X[Stop: nothing deployed]
    D --> RB[Render: API]
    D --> RF[Render: Frontend]
```

### Data Model

```mermaid
erDiagram
    USER ||--o{ NOTE : owns
    USER ||--o{ QUIZ : owns
    NOTE ||--o{ CHUNK : "split into"
    NOTE ||--o{ QUIZ : generates
    QUIZ ||--o{ ATTEMPT : "taken as"
    USER ||--o{ ATTEMPT : makes

    USER {
        string name
        string email
        string password
    }
    NOTE {
        string title
        string subject
        string content
    }
    CHUNK {
        string text
        array embedding
    }
    QUIZ {
        string title
        string difficulty
        array questions
    }
    ATTEMPT {
        number score
        number total
        number percentage
    }
```

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), React Router, Axios |
| Backend | Node.js, Express |
| Database | MongoDB Atlas (Mongoose), managed with MongoDB Compass |
| Cache | Redis (Upstash) |
| Vector Search | FAISS (`faiss-node`), cosine similarity on normalized vectors |
| AI | Google Gemini (embeddings and LLM) |
| Auth | JWT, bcrypt |
| Testing | Jest, Supertest (AI mocked) |
| CI/CD | GitHub Actions |
| Hosting | Render |

## 💡 Key Design Decisions

- **Grounded answers (RAG):** the LLM only sees chunks retrieved from the user's own notes and is told to say "I couldn't find this in your notes" otherwise, which reduces hallucination.
- **Per-user FAISS index:** each user searches only their own vectors, which keeps data isolated.
- **Survives restarts:** embeddings are stored in MongoDB and the FAISS index is **rebuilt on server startup**, so no persistent disk is needed on Render.
- **Redis is a cache, not a dependency:** the cache key includes the notes' last-updated time, so edits invalidate old answers. If Redis is down, the app still works.
- **Server-side scoring:** correct answers are never sent to the browser before a quiz is submitted.
- **Validated AI output:** generated quizzes are checked (4 distinct options, valid answer index) and retried once if invalid.
- **Security:** JWT auth, hashed passwords, per-user data filtering, Helmet, CORS, and rate limiting on AI endpoints.

## 📁 Project Structure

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

## 🔌 API Endpoints

All routes except `/api/auth/register`, `/api/auth/login` and `/api/health` require the header `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Server, MongoDB and Redis status |
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Current user |
| POST | `/api/notes` | Create a note |
| POST | `/api/notes/upload` | Upload PDF / TXT / MD |
| GET | `/api/notes` | List notes (`?subject=`, `?search=`) |
| GET / PUT / DELETE | `/api/notes/:id` | Read, update, delete a note |
| POST | `/api/chat/ask` | Ask a question grounded in your notes |
| POST | `/api/rag/search` | Raw semantic search over your notes |
| POST | `/api/quizzes/generate` | Generate an AI quiz from a note |
| GET | `/api/quizzes` | List quizzes |
| GET | `/api/quizzes/:id` | Get a quiz (answers hidden) |
| POST | `/api/quizzes/:id/submit` | Submit answers, returns score |
| DELETE | `/api/quizzes/:id` | Delete a quiz |
| GET | `/api/scores` | Attempt history |
| GET | `/api/scores/stats` | Average, best, weakest subject, trend |

## ⚙️ Environment Variables

**`server/.env`**
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=your_mongodb_atlas_connection_string
REDIS_URL=your_upstash_redis_url
JWT_SECRET=a_long_random_string
GEMINI_API_KEY=your_gemini_api_key
EMBED_MODEL=gemini-embedding-001
CHAT_MODEL=gemini-2.5-flash
EMBED_DIM=768
```

**`client/.env`**
```env
VITE_API_URL=http://localhost:5000/api
```

**`server/.env.test`** (local tests only, never commit)
```env
MONGO_TEST_URI=your_atlas_connection_string_ending_in_/ai-study-test
```

## 🚀 Getting Started

### Prerequisites
- Node.js 20 or newer
- A MongoDB Atlas cluster (free tier)
- A Google Gemini API key (from Google AI Studio)
- Optional: a Redis URL (Upstash). Without it the app works, just without caching.

### 1. Clone
```bash
git clone https://github.com/girishkssece/ai-study-assistant.git
cd ai-study-assistant
```

### 2. Server
```bash
cd server
npm install
# create server/.env using the variables above
npm run dev
```
The API runs on `http://localhost:5000`.

### 3. Client
```bash
cd client
npm install
# create client/.env using the variables above
npm run dev
```
The app runs on `http://localhost:5173`.

## 🧪 Testing

```bash
cd server
npm test
```

- **30 tests** across 6 suites (auth, notes, RAG and Ask AI, quizzes and scores, chunker, health)
- Uses **Jest and Supertest** against a separate test database
- The **Gemini API is mocked**, so tests are free, fast and need no API key
- FAISS search is tested with real vectors
- About **81% line coverage**

## 🔄 CI/CD

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every push and pull request:

1. **Server tests:** installs dependencies and runs Jest against a MongoDB service container
2. **Client build:** builds the Vite app
3. **Deploy:** on pushes to `main`, and only if both jobs pass, triggers Render deploy hooks for the backend and frontend

## ☁️ Deployment (Render)

| Service | Type | Settings |
|---|---|---|
| Backend | Web Service | Root: `server`, Build: `npm install`, Start: `npm start` |
| Frontend | Static Site | Root: `client`, Build: `npm install && npm run build`, Publish: `dist` |

Set the environment variables listed above in the Render dashboard. The frontend needs `VITE_API_URL` pointing to the backend URL ending in `/api`, and the backend needs `CLIENT_URL` set to the frontend URL.




GitHub: [@girishkssece](https://github.com/girishkssece)