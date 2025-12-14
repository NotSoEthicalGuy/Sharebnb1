import {Pool} from 'pg';
import dotenv from "dotenv";
dotenv.config();

export const pool = new Pool({ connectionString: process.env.DATABASE_URL
    host: process.env.PGHOST,
    port: process.env.PGPORT,
    database: process.env.PGDATABASE,
    use:process.env.PGUSER,
    password: process.env.PGPASSWORD
});