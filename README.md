# CodeProof Platform

An AI-driven developer verification platform that analyzes real GitHub repositories to assess coding skills, detect AI-assisted contributions, and generate blockchain-verified public portfolios for recruitment and hiring.

## Tech Stack

- **Frontend**: Next.js 14+ with App Router, TypeScript, Tailwind CSS, Shadcn/UI
- **Database**: MongoDB with Mongoose
- **Queue**: Redis with BullMQ
- **AI Analysis**: Python with FastAPI, Hugging Face Transformers
- **Blockchain**: Polygon with Ethers.js
- **Authentication**: NextAuth v5
- **Payments**: Stripe
- **Storage**: Cloudinary

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- Redis (local or Upstash)
- Python 3.10+ (for AI worker)

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

3. Copy `.env.example` to `.env.local` and fill in your environment variables:

```bash
cp .env.example .env.local
```

4. Run the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting

## Project Structure

```
codeproof/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   └── ...                # Page routes
├── components/            # React components
│   ├── ui/               # Shadcn UI components
│   ├── auth/             # Authentication components
│   ├── dashboard/        # Dashboard components
│   └── portfolio/        # Portfolio components
├── lib/                  # Utilities and helpers
│   ├── db.ts            # MongoDB connection
│   └── utils.ts         # Utility functions
├── models/              # Mongoose schemas
├── types/               # TypeScript type definitions
└── public/              # Static assets
```

## Environment Variables

See `.env.example` for all required environment variables.

## Development Workflow

1. Create a feature branch from `develop`
2. Make your changes
3. Run `npm run lint` and `npm run format` before committing
4. Create a pull request to `develop`

## License

MIT
