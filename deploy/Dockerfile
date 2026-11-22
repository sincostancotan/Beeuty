FROM python:3.11-slim
RUN useradd -m -u 1000 app
WORKDIR /app
RUN pip install --no-cache-dir fastapi uvicorn rapidfuzz "pydantic>=2"
# Layout must match the repo: skinmatch/kb.py resolves ROOT = /app, so knowledge/ and data/ sit beside backend/.
COPY backend /app/backend
COPY knowledge /app/knowledge
COPY data/products.sqlite /app/data/products.sqlite
USER app
WORKDIR /app/backend
ENV PORT=7860
EXPOSE 7860
CMD ["sh", "-c", "uvicorn skinmatch.api:app --host 0.0.0.0 --port ${PORT}"]
