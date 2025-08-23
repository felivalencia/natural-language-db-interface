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
    // Create Log Data Object
    const logData = {
      input: req.body.naturalLanguageQuery || 'No input provided',
      output: res.locals.databaseQuery || 'No output provided',
      prompt: res.locals.promptInstructions || 'No instructions provided',
      dbResult: res.locals.databaseQueryResult || 'No dbResult provided',
      created_at: new Date().toISOString(),
    };

    // Attempt to call logging - non blocking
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
    
    console.log('  ✅ [Logging Controller] Log saved with ID:', result.rows[0]?.id);
    
  } catch (error) {
    console.error('  ❌ [Logging Controller] Failed to save log:', error);
    // Don't throw - logging should be non-blocking
  }
}

// Get recent logs for debugging/monitoring
export const getRecentLogs: RequestHandler = async (_req, res, next) => {
  try {
    console.log('\n📋 [Logging Controller] Getting recent logs');
    
    const query = `
      SELECT id, input, output, prompt, db_result, created_at 
      FROM public.logs 
      ORDER BY created_at DESC 
      LIMIT 50;
    `;
    
    const result = await pool.query(query);
    
    console.log('  ✅ [Logging Controller] Found', result.rows.length, 'logs');
    
    res.locals.recentLogs = result.rows;
    return next();
    
  } catch (error) {
    console.error('  ❌ [Logging Controller] Failed to fetch logs:', error);
    const serverError: ServerError = {
      log: `Error fetching logs: ${error}`,
      status: 500,
      message: { err: 'Failed to fetch logs' },
    };
    return next(serverError);
  }
};

// Get log statistics
export const getLogStats: RequestHandler = async (_req, res, next) => {
  try {
    console.log('\n📊 [Logging Controller] Getting stats');
    
    const query = `
      SELECT 
        COUNT(*) as total_logs,
        COUNT(CASE WHEN created_at > NOW() - INTERVAL '24 hours' THEN 1 END) as logs_24h,
        COUNT(CASE WHEN created_at > NOW() - INTERVAL '7 days' THEN 1 END) as logs_7d,
        AVG(LENGTH(output)) as avg_query_length
      FROM public.logs;
    `;
    
    const result = await pool.query(query);
    
    console.log('  ✅ [Logging Controller] Stats retrieved');
    
    res.locals.logStats = result.rows[0];
    return next();
    
  } catch (error) {
    console.error('  ❌ [Logging Controller] Failed to get stats:', error);
    const serverError: ServerError = {
      log: `Error fetching log stats: ${error}`,
      status: 500,
      message: { err: 'Failed to fetch log statistics' },
    };
    return next(serverError);
  }
};
