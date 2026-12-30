-- Fast fuzzy search over a bot's whole chat. Prisma cannot model the function or the index.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gin;

-- What a message says: its text parts only, never tool calls or their results.
CREATE FUNCTION message_words(parts jsonb) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT coalesce(string_agg(part->>'text', ' '), '')
  FROM jsonb_array_elements(parts) AS part
  WHERE part->>'type' = 'text'
$$;

-- The same, lowercased for searching.
CREATE FUNCTION message_text(parts jsonb) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT lower(public.message_words(parts))
$$;

-- The two ways to find a message: by word ("meetings" finds "meeting"), and by similar spelling when no word fits.
-- threadId comes first in both, so one person's search never reads another person's messages.
CREATE INDEX "message_thread_words" ON "Message" USING gin ("threadId", to_tsvector('english', message_words("parts")));
CREATE INDEX "message_thread_spelling" ON "Message" USING gin ("threadId", message_text("parts") gin_trgm_ops);
