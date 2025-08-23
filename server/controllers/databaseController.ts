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
  console.log('\n💾 [DB Controller] Executing database query');
  
  const { databaseQuery } = res.locals;
  if (!databaseQuery) {
    console.log('  ❌ [DB Controller] No SQL query received');
    const error: ServerError = {
      log: 'Database query middleware did not receive a query',
      status: 500,
      message: { err: 'An error occurred before querying the database' },
    };
    return next(error);
  }

  // Check if query is a SELECT statement
  if (!databaseQuery.trim().toUpperCase().startsWith('SELECT')) {
    console.log('  ❌ [DB Controller] Non-SELECT query blocked');
    const error: ServerError = {
      log: 'Database query middleware received a non-SELECT query',
      status: 500,
      message: { err: 'An error occurred before querying the database' },
    };
    return next(error);
  }


  try {
    const result = await pool.query(databaseQuery);
    
    console.log('  ✅ [DB Controller] Query successful - found', result.rows.length, 'results');
    
    res.locals.databaseQueryResult = result.rows;
    return next();
  } catch (error) {
    console.log('  ❌ [DB Controller] Query failed:', error instanceof Error ? error.message : String(error));
    const serverError: ServerError = {
      log: `Database query error: ${error}`,
      status: 500,
      message: { err: 'An error occurred while querying database' },
    };
    return next(serverError);
  }
};
