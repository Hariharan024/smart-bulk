import { AppError } from "../lib/http.js";

export function validate(schemas) {
  return (req, res, next) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.query) {
        const parsed = schemas.query.parse(req.query);
        for (const key of Object.keys(req.query)) delete req.query[key];
        Object.assign(req.query, parsed);
      }
      if (schemas.params) req.params = schemas.params.parse(req.params);
      next();
    } catch (error) {
      const details =
        error?.issues?.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })) || undefined;
      next(new AppError(422, "Some fields need attention.", details));
    }
  };
}
