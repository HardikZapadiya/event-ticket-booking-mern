// Creates an admin and sample events: npm run seed
import mongoose from "mongoose";
import { config } from "./config.js";
import { buildServices } from "./container.js";
import { ConflictError } from "./errors.js";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@example.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin12345"; // local development only
const days = (n) => new Date(Date.now() + n * 86_400_000);

// code, name, venue, category, days from now, price, seats
const SAMPLES = [
  ["MUS-101", "Monsoon Beats Live", "Riverfront Grounds, Ahmedabad", "concert", 12, 1499, 250],
  ["DEV-202", "PyConf Gujarat", "Mahatma Mandir, Gandhinagar", "conference", 25, 2500, 120],
  ["SPT-303", "City Premier Final", "Narendra Modi Stadium", "sports", 8, 800, 5000],
  ["THR-404", "The Glass Menagerie", "Tagore Hall, Ahmedabad", "theatre", 5, 450, 0],
  ["MUS-505", "Sufi Evening", "Law Garden Amphitheatre", "concert", 40, 999, 8],
];

await mongoose.connect(config.mongoUri);
await mongoose.connection.syncIndexes();
const { auth, events } = buildServices({ jwtSecret: config.jwtSecret });

const skipDuplicates = async (action) => {
  try { await action(); } catch (error) { if (!(error instanceof ConflictError)) throw error; }
};

await skipDuplicates(() => auth.register({ name: "Admin", email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: "admin" }));
for (const [code, name, venue, category, inDays, ticketPrice, seatsAvailable] of SAMPLES) {
  await skipDuplicates(() => events.create({ code, name, venue, category, startsAt: days(inDays), ticketPrice, seatsAvailable }));
}
console.log(`Seeded. Admin login: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
await mongoose.disconnect();
