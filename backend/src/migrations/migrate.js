/**
 * Migration runner for database schema and data migrations
 * Handles versioning and rollback capabilities
 */

const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

// Migration tracking schema
const migrationSchema = new mongoose.Schema({
  version: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  appliedAt: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ["applied", "rolled_back"],
    default: "applied",
  },
});

const Migration = mongoose.model("Migration", migrationSchema);

class MigrationRunner {
  constructor() {
    this.migrationsPath = __dirname;
  }

  async loadMigrations() {
    const files = fs
      .readdirSync(this.migrationsPath)
      .filter((file) => file.match(/^\d{3}-.*\.js$/) && file !== "migrate.js")
      .sort();

    const migrations = [];
    for (const file of files) {
      try {
        const migration = require(path.join(this.migrationsPath, file));
        migrations.push(migration);
      } catch (error) {
        console.error(`Error loading migration ${file}:`, error.message);
      }
    }

    return migrations;
  }

  async getAppliedMigrations() {
    try {
      const applied = await Migration.find({ status: "applied" }).sort({
        version: 1,
      });
      return applied.map((m) => m.version);
    } catch (error) {
      console.log(
        "Migration tracking collection not found, assuming fresh install"
      );
      return [];
    }
  }

  async markMigrationApplied(migration) {
    await Migration.findOneAndUpdate(
      { version: migration.version },
      {
        version: migration.version,
        description: migration.description,
        appliedAt: new Date(),
        status: "applied",
      },
      { upsert: true }
    );
  }

  async markMigrationRolledBack(version) {
    await Migration.findOneAndUpdate({ version }, { status: "rolled_back" });
  }

  async runMigrations() {
    console.log("🚀 Starting database migrations...\n");

    try {
      const migrations = await this.loadMigrations();
      const appliedMigrations = await this.getAppliedMigrations();

      console.log(`Found ${migrations.length} migration(s)`);
      console.log(`${appliedMigrations.length} migration(s) already applied\n`);

      let appliedCount = 0;

      for (const migration of migrations) {
        if (appliedMigrations.includes(migration.version)) {
          console.log(
            `⏭️  Skipping migration ${migration.version} (already applied)`
          );
          continue;
        }

        console.log(
          `🔄 Running migration ${migration.version}: ${migration.description}`
        );

        try {
          await migration.up();
          await this.markMigrationApplied(migration);
          console.log(
            `✅ Migration ${migration.version} completed successfully\n`
          );
          appliedCount++;
        } catch (error) {
          console.error(
            `❌ Migration ${migration.version} failed:`,
            error.message
          );
          console.error("Migration stopped. Fix the error and run again.\n");
          process.exit(1);
        }
      }

      if (appliedCount === 0) {
        console.log("✨ All migrations are up to date!");
      } else {
        console.log(`✅ Successfully applied ${appliedCount} migration(s)`);
      }
    } catch (error) {
      console.error("❌ Migration process failed:", error.message);
      process.exit(1);
    }
  }

  async rollbackMigration(version) {
    console.log(`🔄 Rolling back migration ${version}...\n`);

    try {
      const migrations = await this.loadMigrations();
      const migration = migrations.find((m) => m.version === version);

      if (!migration) {
        console.error(`❌ Migration ${version} not found`);
        process.exit(1);
      }

      const appliedMigrations = await this.getAppliedMigrations();
      if (!appliedMigrations.includes(version)) {
        console.log(
          `⚠️  Migration ${version} is not applied, nothing to rollback`
        );
        return;
      }

      await migration.down();
      await this.markMigrationRolledBack(version);
      console.log(`✅ Migration ${version} rolled back successfully`);
    } catch (error) {
      console.error(`❌ Rollback failed:`, error.message);
      process.exit(1);
    }
  }

  async getMigrationStatus() {
    try {
      const migrations = await this.loadMigrations();
      const appliedMigrations = await this.getAppliedMigrations();

      console.log("\n📊 Migration Status:\n");
      console.log("Version | Status    | Description");
      console.log("--------|-----------|------------");

      for (const migration of migrations) {
        const status = appliedMigrations.includes(migration.version)
          ? "✅ Applied"
          : "⏳ Pending";
        console.log(
          `${migration.version.padEnd(7)} | ${status.padEnd(9)} | ${
            migration.description
          }`
        );
      }
      console.log("");
    } catch (error) {
      console.error("❌ Error getting migration status:", error.message);
    }
  }
}

// CLI interface
async function main() {
  const command = process.argv[2];
  const version = process.argv[3];

  // Connect to database
  try {
    const mongoUri =
      process.env.MONGODB_URI || "mongodb://localhost:27017/agency-pro";
    await mongoose.connect(mongoUri);
    console.log("📦 Connected to database");
  } catch (error) {
    console.error("❌ Database connection failed:", error.message);
    process.exit(1);
  }

  const runner = new MigrationRunner();

  try {
    switch (command) {
      case "up":
        await runner.runMigrations();
        break;
      case "down":
        if (!version) {
          console.error("❌ Please specify migration version to rollback");
          process.exit(1);
        }
        await runner.rollbackMigration(version);
        break;
      case "status":
        await runner.getMigrationStatus();
        break;
      default:
        console.log("Usage:");
        console.log("  node migrate.js up           - Run pending migrations");
        console.log(
          "  node migrate.js down <version> - Rollback specific migration"
        );
        console.log("  node migrate.js status       - Show migration status");
        break;
    }
  } finally {
    await mongoose.disconnect();
    console.log("📦 Disconnected from database");
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { MigrationRunner, Migration };
