#!/bin/bash
# Hostinger Node.js startup script
# Place this in your project root on Hostinger

echo "Installing dependencies..."
npm install --production

echo "Building project..."
npm run build

echo "Starting server..."
node dist/index.cjs
