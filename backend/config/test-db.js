
"use strict";

require("dotenv").config();

const pool = require("./db");

async function testDatabase() {
    try {
        const result = await pool.query(`
            SELECT
                current_database() AS database,
                current_user AS username,
                version() AS version
        `);

        console.log("--------------------------------");
        console.log("FINORA DATABASE CONNECTED!");
        console.log("Database:", result.rows[0].database);
        console.log("Username:", result.rows[0].username);
        console.log("PostgreSQL:", result.rows[0].version);
        console.log("--------------------------------");

    } catch (error) {
        console.error("DATABASE CONNECTION FAILED!");
        console.error(error.message);
    } finally {
        await pool.end();
    }
}

testDatabase();
