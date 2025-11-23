#!/bin/bash

# GoLet Supabase Setup Script
# This script helps you set up Supabase for local development

echo "🚀 GoLet Supabase Setup"
echo "======================="
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
  echo "❌ Docker is not running!"
  echo "Please start Docker Desktop and try again."
  echo ""
  echo "Download Docker Desktop:"
  echo "https://www.docker.com/products/docker-desktop/"
  exit 1
fi

echo "✅ Docker is running"
echo ""

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
  echo "❌ Supabase CLI is not installed!"
  echo ""
  echo "Installing Supabase CLI..."
  
  # Install for Linux/WSL
  if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    wget https://github.com/supabase/cli/releases/latest/download/supabase_linux_amd64.tar.gz
    tar -xzf supabase_linux_amd64.tar.gz
    sudo mv supabase /usr/local/bin/
    rm supabase_linux_amd64.tar.gz
    echo "✅ Supabase CLI installed"
  else
    echo "Please install manually:"
    echo "https://supabase.com/docs/guides/cli"
    exit 1
  fi
fi

echo "✅ Supabase CLI is installed"
echo ""

# Start Supabase
echo "🔄 Starting Supabase..."
echo "This may take a few minutes on first run..."
echo ""

supabase start

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Supabase is running!"
  echo ""
  echo "📝 Next steps:"
  echo "1. Copy the credentials above to your .env.local file"
  echo "2. Update NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY"
  echo "3. Run: pnpm dev"
  echo ""
  echo "📚 Documentation:"
  echo "- Architecture: docs/ARCHITECTURE.md"
  echo "- Migration Guide: docs/MIGRATION_GUIDE.md"
  echo ""
else
  echo "❌ Failed to start Supabase"
  echo "Check the error messages above"
  exit 1
fi
