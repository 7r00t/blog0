-- Post type: WRITEUP (CTF/HTB walkthrough) or ARTICLE (general blog post).
-- Existing posts are all writeups, so they take the default.
ALTER TABLE "Post" ADD COLUMN "type" TEXT NOT NULL DEFAULT 'WRITEUP';
CREATE INDEX "Post_type_idx" ON "Post"("type");
