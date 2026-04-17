#!/bin/bash
# GuardGuard Backend Setup Script
# OpenRouter-based stack — no local models needed

echo "================================================"
echo "  GuardGuard AI Backend Setup"
echo "================================================"
echo ""
echo "Using OpenRouter API (google/gemma-4-31b-it:free)"
echo "No local model downloads required!"
echo ""

# Check for .env file
if [ ! -f ".env" ]; then
  echo "[!] .env file not found. Copying from .env.example..."
  cp .env.example .env
  echo "[!] Please edit .env and add your OPENROUTER_API_KEY before starting."
  echo "    Get a free key at: https://openrouter.ai"
fi

# Install dependencies
echo "📦 Installing npm dependencies..."
# Note: If you are on Windows, you can run 'npm install' directly in your terminal.
npm install

# Build the project
echo "🛠️ Building TypeScript files..."
npm run build

echo ""
echo "✅ Setup complete!"
echo "🚀 Run 'npm run dev' to start the development server."
echo "ℹ️ Make sure to fill your .env file with your API keys!"

echo ""
echo "================================================"
echo "  Setup complete! Run with: npm start"
echo "  API will be available at: http://localhost:3000"
echo "================================================"
