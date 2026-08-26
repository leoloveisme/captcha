import svgCaptcha from 'svg-captcha';

// Excludes visually-confusing characters (0/O, 1/l/I) to reduce user error rate.
const CHAR_PRESETS = {
  numeric: '23456789',
  alpha: 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz',
  alphanumeric: 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789',
};

export const CAPTCHA_TYPES = Object.keys(CHAR_PRESETS);

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
  }
}

/**
 * Generates one captcha challenge.
 * @param {string} type one of CAPTCHA_TYPES
 * @param {number} size number of characters, 4-8
 */
export function generateCaptcha(type = 'alphanumeric', size = 6) {
  if (!CHAR_PRESETS[type]) {
    throw new ValidationError(`Unsupported type "${type}". Expected one of: ${CAPTCHA_TYPES.join(', ')}`);
  }
  if (!Number.isInteger(size) || size < 4 || size > 8) {
    throw new ValidationError('size must be an integer between 4 and 8');
  }

  const captcha = svgCaptcha.create({
    size,
    noise: 3,
    color: true,
    charPreset: CHAR_PRESETS[type],
  });

  return { text: captcha.text, svg: captcha.data };
}
