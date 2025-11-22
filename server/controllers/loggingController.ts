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

export const saveLogHistory: RequestHandler = async (
  req,
  res,
  next
) => {
  if (
    !req.body.naturalLanguageQuery ||
    !res.locals.databaseQuery ||
    !res.locals.promptInstructions ||
    !res.locals.databaseQueryResult
  ) {
    const error: ServerError = {
      log: 'Missing field prior to logging',
      status: 400,
      message: {
        err: 'An error occurred trying to log prompt, input, and model output',
      },
    };
    return next(error);
  }

  try {
    //  Log Data Object
    const logData = {
      input: req.body.naturalLanguageQuery || 'No input provided',
      output: res.locals.databaseQuery || 'No output provided',
      prompt: res.locals.promptInstructions || 'No instructions provided',
      dbResult: res.locals.databaseQueryResult || 'No dbResult provided',
      created_at: new Date().toISOString(),
    };

    // Attempt to save log 
    saveNewLog(logData);

    return next();
  } catch (error) {
    // If logging fails, don't block the main request
    console.error('⚠️ [Logging Controller] Failed to save log:', error);
    return next();
  }
};

// Create Log Data Object and save to database
async function saveNewLog(logData: {
  input: string;
  output: string;
  prompt: string;
  dbResult: any;
  created_at: string;
}): Promise<void> {
  try {
    console.log('\n💾 [Logging Controller] Saving log entry');
    
    const insertQuery = `
      INSERT INTO public.logs (
        input, 
        output, 
        prompt, 
        db_result, 
        created_at
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING id;
    `;
    
    const values = [
      logData.input,
      logData.output,
      logData.prompt,
      JSON.stringify(logData.dbResult),
      logData.created_at
    ];

    const result = await pool.query(insertQuery, values);

  } catch (error) {
    console.error('  ❌ [Logging Controller] Failed to save log:', error);
    
  }
}

export const getLogs: RequestHandler = async (_req, res, next) => {
  try {
    console.log('\n📋 [Logging Controller] Fetching logs');
    
    const query = `
      SELECT id, input, output, prompt, db_result, created_at
      FROM public.logs
      ORDER BY created_at DESC
      LIMIT 100;
    `;
    
    const result = await pool.query(query);
    
    console.log(`   [Logging Controller] Found ${result.rows.length} logs`);
    
    res.status(200).json(result.rows);
  } catch (error) {
    console.error('  ❌ [Logging Controller] Failed to fetch logs:', error);
    const serverError: ServerError = {
      log: `getLogs: ${error}`,
      status: 500,
      message: { err: 'An error occurred while fetching logs' },
    };
    return next(serverError);
  }
};

