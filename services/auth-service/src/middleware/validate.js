const { ZodError } = require('zod');

const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      return res.status(422).json({
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        fields: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
      });
    }
    next(err);
  }
};

module.exports = validate;