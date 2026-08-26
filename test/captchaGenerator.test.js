import { describe, expect, test } from '@jest/globals';
import { generateCaptcha, CAPTCHA_TYPES, ValidationError } from '../src/captchaGenerator.js';

describe('generateCaptcha', () => {
  test.each(CAPTCHA_TYPES)('generates a %s challenge of the requested length', (type) => {
    const { text, svg } = generateCaptcha(type, 6);
    expect(text).toHaveLength(6);
    expect(svg).toMatch(/^<svg/);
  });

  test('numeric type only contains digits', () => {
    const { text } = generateCaptcha('numeric', 6);
    expect(text).toMatch(/^[0-9]+$/);
  });

  test('alpha type only contains letters', () => {
    const { text } = generateCaptcha('alpha', 6);
    expect(text).toMatch(/^[A-Za-z]+$/);
  });

  test('rejects an unsupported type', () => {
    expect(() => generateCaptcha('emoji', 6)).toThrow(ValidationError);
  });

  test('rejects an out-of-range size', () => {
    expect(() => generateCaptcha('numeric', 2)).toThrow(ValidationError);
    expect(() => generateCaptcha('numeric', 20)).toThrow(ValidationError);
  });
});
