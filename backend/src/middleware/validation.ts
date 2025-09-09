import { Request, Response, NextFunction } from 'express';

/**
 * 🛡️ ПРОСТОЙ VALIDATION MIDDLEWARE
 * Заглушка для валидации без zod зависимости
 */
export const validate = (req: Request, res: Response, next: NextFunction) => {
  // Простая валидация JSON
  if (req.headers['content-type']?.includes('application/json') && req.body) {
    if (typeof req.body === 'string') {
      try {
        req.body = JSON.parse(req.body);
      } catch (error) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Неверный JSON формат',
            code: 'INVALID_JSON'
          }
        });
      }
    }
  }

  // Базовая санитизация
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }

  if (req.query && typeof req.query === 'object') {
    sanitizeObject(req.query);
  }

  next();
};

/**
 * 🧹 САНИТИЗАЦИЯ ОБЪЕКТА
 */
function sanitizeObject(obj: any): void {
  for (const key in obj) {
    if (typeof obj[key] === 'string') {
      // Удаляем потенциально опасные символы
      obj[key] = obj[key]
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '');
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeObject(obj[key]);
    }
  }
}

/**
 * 📧 ВАЛИДАЦИЯ EMAIL (простая)
 */
export const isValidEmail = (email: any): boolean => {
  if (typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * 📂 ВАЛИДАЦИЯ FILE TYPE
 */
export const isAllowedFileType = (mimetype: any): boolean => {
  if (typeof mimetype !== 'string') return false;
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'text/plain',
    'application/json',
    'application/pdf'
  ];
  return allowedTypes.includes(mimetype);
};

/**
 * 🔒 ВАЛИДАЦИЯ ПАРОЛЕЙ
 */
export const isValidPassword = (password: any): boolean => {
  if (typeof password !== 'string') return false;
  return password.length >= 8;
};

/**
 * 🆔 ВАЛИДАЦИЯ UUID
 */
export const isValidUUID = (uuid: any): boolean => {
  if (typeof uuid !== 'string') return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

export default validate;