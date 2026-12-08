ALTER TABLE "categories" ADD COLUMN "code" varchar(20) DEFAULT 'GEN' NOT NULL;
--> statement-breakpoint
UPDATE "categories"
SET "code" = CASE LOWER("name")
  WHEN 'notebook' THEN 'NB'
  WHEN 'desktop' THEN 'PC'
  WHEN 'monitor' THEN 'MON'
  WHEN 'printer' THEN 'PRN'
  WHEN 'keyboard' THEN 'KEY'
  WHEN 'server' THEN 'SVR'
  WHEN 'networking' THEN 'NET'
  WHEN 'peripherals' THEN 'PER'
  WHEN 'memory (ram)' THEN 'RAM'
  WHEN 'storage (ssd/nvme)' THEN 'SSD'
  WHEN 'productivity suite' THEN 'PRD'
  WHEN 'security & endpoint' THEN 'SEC'
  ELSE UPPER(LEFT(REGEXP_REPLACE("name", '[^A-Za-z0-9]', '', 'g'), 3))
END;
