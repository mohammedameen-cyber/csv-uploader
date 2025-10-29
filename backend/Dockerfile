# Use Node.js base image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package.json and lock file
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Compile TypeScript before running
RUN npx tsc

# Expose the port
EXPOSE 5000

# Run the server
CMD ["npm", "run", "dev"]
