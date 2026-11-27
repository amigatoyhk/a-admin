# ==========================================
# Stage 1: Build Frontend Assets
# ==========================================
FROM node:22-alpine AS builder

# Install git (required by Bower to resolve Git repositories)
RUN apk add --no-cache git

WORKDIR /app

# Copy dependency manifests
COPY package.json bower.json ./

# Install npm and bower dependencies (postinstall triggers bower install)
RUN npm install

# Copy application source and build configuration
COPY gulpfile.js ./
COPY gulp/ ./gulp/
COPY src/ ./src/

# Run production build (generates release/)
RUN npm run build

# ==========================================
# Stage 2: Serve Application via Nginx
# ==========================================
FROM nginx:alpine

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled production artifacts
COPY --from=builder /app/release /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
