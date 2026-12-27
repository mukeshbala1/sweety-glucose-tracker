import { Router } from 'express';
import { getPool } from '../db/pool.js';
import { requireAuth, requireCsrf, SAFE_USER_COLUMNS } from '../middleware/auth.js';
import { formatSafeUser, validateTargets } from '../utils/validation.js';

const router = Router();

router.patch('/targets', requireAuth, requireCsrf, async (req, res, next) => {
  const validation = validateTargets(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please provide valid target range values.',
        fields: validation.errors,
      },
    });
  }

  const {
    targetFastingMin,
    targetFastingMax,
    targetPostmealMin,
    targetPostmealMax,
  } = validation.data;

  // Strictly scope update to the authenticated user ID derived from the verified JWT
  const pool = req.app.locals.dbPool || getPool();

  try {
    const { rows } = await pool.query(
      `
        UPDATE users
        SET
          target_fasting_min = $1,
          target_fasting_max = $2,
          target_postmeal_min = $3,
          target_postmeal_max = $4
        WHERE id = $5
        RETURNING ${SAFE_USER_COLUMNS};
      `,
      [targetFastingMin, targetFastingMax, targetPostmealMin, targetPostmealMax, req.user.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'Account not found.',
        },
      });
    }

    return res.status(200).json({
      success: true,
      user: formatSafeUser(rows[0]),
      notice:
        'These glucose target ranges are personal tracking preferences, not personalized medical recommendations.',
    });
  } catch (error) {
    if (error?.code === '23514') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'TARGET_RANGE_INVALID',
          message: 'Target ranges must be within allowed bounds and have minimum less than maximum.',
        },
      });
    }
    return next(error);
  }
});

export default router;
