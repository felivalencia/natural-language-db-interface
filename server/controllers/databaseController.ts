import { RequestHandler } from 'express';
import pkg from 'pg';
const { Pool } = pkg;
import { ServerError } from '../types';

const pool = new Pool({
  connectionString: process.env.SUPABASE_URI,
  ssl: {
    rejectUnauthorized: false,
  },
});

export const queryStarWarsDatabase: RequestHandler = async (
  _req,
  res,
  next
) => {
  const { databaseQuery } = res.locals;
  if (!databaseQuery) {
    const error: ServerError = {
      log: 'Database query middleware did not receive a query',
      status: 500,
      message: { err: 'An error occurred before querying the database' },
    };
    return next(error);
  }

  try {
    console.log('Executing SQL query:', databaseQuery);
    const result = await pool.query(databaseQuery);
    res.locals.databaseQueryResult = result.rows;
    return next();
  } catch (error) {
    console.error('Database query error:', error);
    const serverError: ServerError = {
      log: `Database query error: ${error}`,
      status: 500,
      message: { err: 'Failed to execute database query' },
    };
    return next(serverError);
  }
};
