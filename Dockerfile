# Stage 1: Install dependencies and build
FROM arm64v8/node:23-alpine AS builder

# Set working directory
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the app
COPY . .

# Build the app
RUN npm run build

# Stage 2: Serve the app
FROM arm64v8/node:23-alpine

# Set working directory
WORKDIR /app

# Copy built files from builder
COPY --from=builder /app . 

# Expose port
EXPOSE 3000

# Start the app
CMD ["npm", "run", "start"]
