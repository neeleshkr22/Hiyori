-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "hiyori_days" (
    "owner" TEXT NOT NULL,
    "date" VARCHAR(10) NOT NULL,
    "score" INTEGER NOT NULL,
    "notes" TEXT NOT NULL,
    "sleep" DOUBLE PRECISION,
    "focus" INTEGER,
    "movement" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hiyori_days_pkey" PRIMARY KEY ("owner","date")
);

-- CreateTable
CREATE TABLE "hiyori_habits" (
    "id" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hiyori_habits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hiyori_checks" (
    "habitId" TEXT NOT NULL,
    "date" VARCHAR(10) NOT NULL,

    CONSTRAINT "hiyori_checks_pkey" PRIMARY KEY ("habitId","date")
);

-- CreateTable
CREATE TABLE "hiyori_shares" (
    "owner" TEXT NOT NULL,
    "token" TEXT NOT NULL,

    CONSTRAINT "hiyori_shares_pkey" PRIMARY KEY ("owner")
);

-- CreateIndex
CREATE UNIQUE INDEX "hiyori_habits_owner_name_key" ON "hiyori_habits"("owner", "name");

-- CreateIndex
CREATE UNIQUE INDEX "hiyori_shares_token_key" ON "hiyori_shares"("token");

-- AddForeignKey
ALTER TABLE "hiyori_checks" ADD CONSTRAINT "hiyori_checks_habitId_fkey" FOREIGN KEY ("habitId") REFERENCES "hiyori_habits"("id") ON DELETE CASCADE ON UPDATE CASCADE;
