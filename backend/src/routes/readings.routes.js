import { Router } from 'express';
import { getPool } from '../db/pool.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';
import {
  formatReading,
  isValidUuid,
  validateReadingInput,
  validateReadingQuery,
} from '../utils/readingsValidation.js';

const router = Router();

// Format reading_date as YYYY-MM-DD string in SQL to avoid JS Date timezone drift
const READING_SELECT_COLUMNS = `
  id,
  to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
  slot,
  value_mg_dl,
  notes,
  created_at,
  updated_at
`;

const SLOT_ORDER_SQL = `
  CASE slot
    WHEN 'morning_fasting' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    WHEN 'after_dinner' THEN 4
    ELSE 5
  END
`;

// All reading endpoints require authentication
router.use(requireAuth);

// GET /api/readings?date=YYYY-MM-DD OR GET /api/readings?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/', async (req, res, next) => {
  const queryValidation = validateReadingQuery(req.query);
  if (!queryValidation.valid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_QUERY',
        message: 'Invalid reading query parameters.',
        fields: queryValidation.errors,
      },
    });
  }

  const pool = req.app.locals.dbPool || getPool();

  try {
    let result;
    if (queryValidation.mode === 'date') {
      result = await pool.query(
        `
          SELECT ${READING_SELECT_COLUMNS}
          FROM glucose_readings
          WHERE user_id = $1 AND reading_date = $2
          ORDER BY ${SLOT_ORDER_SQL};
        `,
        [req.user.id, queryValidation.date],
      );

      return res.status(200).json({
        success: true,
        readings: result.rows.map(formatReading),
        count: result.rows.length,
      });
    }

    const params = [req.user.id, queryValidation.from, queryValidation.to];
    let slotFilterSql = '';
    if (queryValidation.slot) {
      params.push(queryValidation.slot);
      slotFilterSql = ` AND slot = $${params.length}`;
    }

    if (queryValidation.page !== null && queryValidation.limit !== null) {
      const offset = (queryValidation.page - 1) * queryValidation.limit;
      const limitIdx = params.length + 1;
      const offsetIdx = params.length + 2;

      const [countRes, pageRes] = await Promise.all([
        pool.query(
          `
            SELECT COUNT(*)::int AS total
            FROM glucose_readings
            WHERE user_id = $1
              AND reading_date >= $2
              AND reading_date <= $3${slotFilterSql};
          `,
          params,
        ),
        pool.query(
          `
            SELECT ${READING_SELECT_COLUMNS}
            FROM glucose_readings
            WHERE user_id = $1
              AND reading_date >= $2
              AND reading_date <= $3${slotFilterSql}
            ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}
            LIMIT $${limitIdx} OFFSET $${offsetIdx};
          `,
          [...params, queryValidation.limit, offset],
        ),
      ]);

      const total = countRes.rows[0]?.total ?? 0;
      const totalPages = Math.max(1, Math.ceil(total / queryValidation.limit));

      return res.status(200).json({
        success: true,
        readings: pageRes.rows.map(formatReading),
        count: pageRes.rows.length,
        pagination: {
          page: queryValidation.page,
          limit: queryValidation.limit,
          total,
          totalPages,
          hasMore: queryValidation.page < totalPages,
        },
      });
    }

    result = await pool.query(
      `
        SELECT ${READING_SELECT_COLUMNS}
        FROM glucose_readings
        WHERE user_id = $1
          AND reading_date >= $2
          AND reading_date <= $3${slotFilterSql}
        ORDER BY reading_date DESC, ${SLOT_ORDER_SQL};
      `,
      params,
    );

    return res.status(200).json({
      success: true,
      readings: result.rows.map(formatReading),
      count: result.rows.length,
    });
  } catch (error) {
    return next(error);
  }
});

// GET /api/readings/:id
router.get('/:id', async (req, res, next) => {
  if (!isValidUuid(req.params.id)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_READING_ID',
        message: 'Reading ID must be a valid UUID.',
      },
    });
  }

  const pool = req.app.locals.dbPool || getPool();

  try {
    const { rows } = await pool.query(
      `
        SELECT ${READING_SELECT_COLUMNS}
        FROM glucose_readings
        WHERE id = $1 AND user_id = $2;
      `,
      [req.params.id, req.user.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'READING_NOT_FOUND',
          message: 'Reading not found.',
        },
      });
    }

    return res.status(200).json({
      success: true,
      reading: formatReading(rows[0]),
    });
  } catch (error) {
    return next(error);
  }
});

// POST /api/readings
router.post('/', requireCsrf, async (req, res, next) => {
  const validation = validateReadingInput(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please provide a valid glucose reading.',
        fields: validation.errors,
      },
    });
  }

  const { readingDate, slot, valueMgDl, notes } = validation.data;
  const pool = req.app.locals.dbPool || getPool();

  try {
    const { rows } = await pool.query(
      `
        INSERT INTO glucose_readings (user_id, reading_date, slot, value_mg_dl, notes)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING ${READING_SELECT_COLUMNS};
      `,
      [req.user.id, readingDate, slot, valueMgDl, notes],
    );

    return res.status(201).json({
      success: true,
      reading: formatReading(rows[0]),
    });
  } catch (error) {
    if (error?.code === '23505') {
      return res.status(409).json({
        success: false,
        error: {
          code: 'SLOT_ALREADY_EXISTS',
          message: `A reading for "${slot}" on ${readingDate} already exists. Edit the existing reading instead.`,
        },
      });
    }
    if (error?.code === '23514') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Reading violated glucose value or time slot constraints.',
        },
      });
    }
    return next(error);
  }
});

// PUT /api/readings/:id
router.put('/:id', requireCsrf, async (req, res, next) => {
  if (!isValidUuid(req.params.id)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_READING_ID',
        message: 'Reading ID must be a valid UUID.',
      },
    });
  }

  const validation = validateReadingInput(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please provide valid reading update details.',
        fields: validation.errors,
      },
    });
  }

  const { readingDate, slot, valueMgDl, notes } = validation.data;
  const pool = req.app.locals.dbPool || getPool();

  try {
    const { rows } = await pool.query(
      `
        UPDATE glucose_readings
        SET
          reading_date = $1,
          slot = $2,
          value_mg_dl = $3,
          notes = $4
        WHERE id = $5 AND user_id = $6
        RETURNING ${READING_SELECT_COLUMNS};
      `,
      [readingDate, slot, valueMgDl, notes, req.params.id, req.user.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'READING_NOT_FOUND',
          message: 'Reading not found.',
        },
      });
    }

    return res.status(200).json({
      success: true,
      reading: formatReading(rows[0]),
    });
  } catch (error) {
    if (error?.code === '23505') {
      return res.status(409).json({
        success: false,
        error: {
          code: 'SLOT_ALREADY_EXISTS',
          message: `Another reading for "${slot}" on ${readingDate} already exists.`,
        },
      });
    }
    if (error?.code === '23514') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Reading violated glucose value or time slot constraints.',
        },
      });
    }
    return next(error);
  }
});

// DELETE /api/readings/:id
router.delete('/:id', requireCsrf, async (req, res, next) => {
  if (!isValidUuid(req.params.id)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_READING_ID',
        message: 'Reading ID must be a valid UUID.',
      },
    });
  }

  const pool = req.app.locals.dbPool || getPool();

  try {
    const result = await pool.query(
      `
        DELETE FROM glucose_readings
        WHERE id = $1 AND user_id = $2
        RETURNING id;
      `,
      [req.params.id, req.user.id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'READING_NOT_FOUND',
          message: 'Reading not found.',
        },
      });
    }

    return res.status(200).json({
      success: true,
      deletedId: result.rows[0].id,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
