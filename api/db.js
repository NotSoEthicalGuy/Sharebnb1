const pg = require("pg");
const dotenv = require("dotenv");

dotenv.config();

const {Pool} = pg;

const pool = new Pool({
  host: process.env.PG_HOST,
  port: process.env.PG_PORT,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  database: process.env.PG_DATABASE,

});

pool.connect()
.then(()=> console.log("Connected to Postgressss"))
.catch((err) => console.error("DATABASE CONNECTION ERROR:",err));

module.exports = pool;