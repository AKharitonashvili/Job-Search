-- CreateTable
CREATE TABLE "api_logs" (
    "id" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status_code" INTEGER NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endpoint" TEXT NOT NULL,

    CONSTRAINT "api_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "api_logs_timestamp_idx" ON "api_logs"("timestamp");

-- CreateIndex
CREATE INDEX "api_logs_endpoint_timestamp_idx" ON "api_logs"("endpoint", "timestamp");
