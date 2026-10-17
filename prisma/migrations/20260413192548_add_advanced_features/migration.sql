/*
  Warnings:

  - You are about to drop the `FlagSubmission` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `challengeFlag` on the `Post` table. All the data in the column will be lost.
  - You are about to drop the column `challengePoints` on the `Post` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "FlagSubmission_postId_solverName_key";

-- DropIndex
DROP INDEX "FlagSubmission_solvedAt_idx";

-- DropIndex
DROP INDEX "FlagSubmission_postId_idx";

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "FlagSubmission";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "action" TEXT NOT NULL,
    "details" TEXT,
    "ipAddress" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,
    CONSTRAINT "ActivityLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ShareLinkLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "postId" TEXT NOT NULL,
    "ip" TEXT,
    "userAgent" TEXT,
    "country" TEXT,
    "accessedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShareLinkLog_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Post" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT,
    "content" TEXT NOT NULL,
    "coverImage" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "isLocked" BOOLEAN NOT NULL DEFAULT false,
    "postPasswordHash" TEXT,
    "views" INTEGER NOT NULL DEFAULT 0,
    "readTime" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "shareToken" TEXT,
    "shareExpiresAt" DATETIME,
    "shareMaxViews" INTEGER,
    "shareViewCount" INTEGER NOT NULL DEFAULT 0,
    "publishAt" DATETIME,
    "pipeline" TEXT NOT NULL DEFAULT 'DRAFT',
    "htbSeason" INTEGER,
    "htbStatus" TEXT,
    "authorId" TEXT NOT NULL,
    "categoryId" TEXT,
    CONSTRAINT "Post_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Post_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Post" ("authorId", "categoryId", "content", "coverImage", "createdAt", "excerpt", "id", "isLocked", "postPasswordHash", "readTime", "slug", "status", "title", "updatedAt", "views") SELECT "authorId", "categoryId", "content", "coverImage", "createdAt", "excerpt", "id", "isLocked", "postPasswordHash", "readTime", "slug", "status", "title", "updatedAt", "views" FROM "Post";
DROP TABLE "Post";
ALTER TABLE "new_Post" RENAME TO "Post";
CREATE UNIQUE INDEX "Post_slug_key" ON "Post"("slug");
CREATE UNIQUE INDEX "Post_shareToken_key" ON "Post"("shareToken");
CREATE INDEX "Post_slug_idx" ON "Post"("slug");
CREATE INDEX "Post_status_idx" ON "Post"("status");
CREATE INDEX "Post_createdAt_idx" ON "Post"("createdAt");
CREATE INDEX "Post_pipeline_idx" ON "Post"("pipeline");
CREATE INDEX "Post_publishAt_idx" ON "Post"("publishAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX "ActivityLog_action_idx" ON "ActivityLog"("action");

-- CreateIndex
CREATE INDEX "ShareLinkLog_postId_idx" ON "ShareLinkLog"("postId");

-- CreateIndex
CREATE INDEX "ShareLinkLog_accessedAt_idx" ON "ShareLinkLog"("accessedAt");
