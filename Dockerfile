# For directories that build and introspect a local (stdio) server, such as Glama.
# The container only runs the stdio bridge; the scans run on the hosted ArgusOwl endpoint.
FROM node:22-slim
WORKDIR /app
COPY package.json README.md LICENSE ./
COPY bin ./bin
ENTRYPOINT ["node", "bin/argusowl-mcp.js"]
