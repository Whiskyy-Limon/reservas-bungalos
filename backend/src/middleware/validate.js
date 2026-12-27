// Valida req.body, req.query o req.params con un esquema de zod.
function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.parse(req[source]);
    if (source === 'query') req.validQuery = parsed;
    else req[source] = parsed;
    next();
  };
}

module.exports = validate;
