import { betterAuth } from "better-auth"
import { MongoClient } from "mongodb"
import { mongodbAdapter } from "@better-auth/mongo-adapter"

// Role-related logic lives here (server-side).
// Every new user is always a "customer".
// The client is not allowed to send a role.
export const DEFAULT_ROLE = "customer" as const
export const ALLOWED_ROLES = ["customer", "operator", "admin"] as const

const mongoUrl = process.env.MONGO_DB_URI
if (!mongoUrl) {
  throw new Error("MONGO_DB_URI is missing in apps/web/.env.local")
}

// Reuse the MongoDB client during Next.js dev reloads.
const globalForMongo = globalThis as unknown as { mongoClient?: MongoClient }
const client = globalForMongo.mongoClient ?? new MongoClient(mongoUrl)
if (process.env.NODE_ENV !== "production") {
  globalForMongo.mongoClient = client
}

const db = client.db("railwayDB")

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: DEFAULT_ROLE,
        input: false, // client cannot set role
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          // Force the role on the server, even if something unexpected is sent.
          return {
            data: {
              ...user,
              role: DEFAULT_ROLE,
            },
          }
        },
      },
    },
  },
})
