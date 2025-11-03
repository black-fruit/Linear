CREATE TYPE "public"."Role" AS ENUM ('SUPER_ADMIN', 'TENANT');

-- Table Definition
CREATE TABLE "public"."User" (
    "id" text NOT NULL,
    "username" text NOT NULL,
    "password" text NOT NULL,
    "role" "public"."Role" NOT NULL DEFAULT 'TENANT'::"Role",
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    "apiKey" text,
    PRIMARY KEY ("id")
);

DROP TABLE IF EXISTS "public"."Database";
-- Table Definition
CREATE TABLE "public"."Database" (
    "id" text NOT NULL,
    "name" text NOT NULL,
    "host" text NOT NULL,
    "port" int4 NOT NULL DEFAULT 5432,
    "dbName" text NOT NULL,
    "dbUsername" text NOT NULL,
    "dbPassword" text NOT NULL,
    "userId" text NOT NULL,
    "expiresAt" timestamp(3),
    "isActive" bool NOT NULL DEFAULT true,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    PRIMARY KEY ("id")
);

-- Indices
CREATE UNIQUE INDEX "User_username_key" ON public."User" USING btree (username);
CREATE UNIQUE INDEX "User_apiKey_key" ON public."User" USING btree ("apiKey");
ALTER TABLE "public"."Database" ADD FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Indices
CREATE UNIQUE INDEX "Database_name_key" ON public."Database" USING btree (name);
CREATE INDEX "Database_userId_idx" ON public."Database" USING btree ("userId");
