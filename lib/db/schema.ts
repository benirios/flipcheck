import {
  pgTable,
  uuid,
  text,
  integer,
  smallint,
  numeric,
  timestamp,
  char,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").unique().notNull(),
  clerkId: text("clerk_id").unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  token: text("token").unique().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const gradePacks = pgTable("grade_packs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  total: integer("total").notNull(),
  used: integer("used").default(0).notNull(),
  periodStart: timestamp("period_start").notNull(),
  purchasedAt: timestamp("purchased_at").defaultNow().notNull(),
  stripePaymentId: text("stripe_payment_id"),
});

export const grades = pgTable("grades", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  itemType: text("item_type").notNull(),
  aiGrade: char("ai_grade", { length: 1 }).notNull(),
  userGrade: char("user_grade", { length: 1 }),
  confidence: integer("confidence").notNull(),
  priceLow: numeric("price_low", { precision: 8, scale: 2 }),
  priceHigh: numeric("price_high", { precision: 8, scale: 2 }),
  ebayListingsCount: integer("ebay_listings_count"),
  wearIndicators: text("wear_indicators").array(),
  identifiedModel: text("identified_model"),
  aiPrice: numeric("ai_price", { precision: 8, scale: 2 }),
  pricePaid: numeric("price_paid", { precision: 8, scale: 2 }),
  feedback: smallint("feedback"),
  status: text("status").default("active").notNull(),
  category: text("category"),
  imageUrls: text("image_urls").array(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const ebayCache = pgTable("ebay_cache", {
  queryKey: text("query_key").primaryKey(),
  result: text("result").notNull(),
  cachedAt: timestamp("cached_at").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});
