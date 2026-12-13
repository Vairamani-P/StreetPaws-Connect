export function sanitizeText(value) {
  if (typeof value !== 'string') {
    return value;
  }

  return value
    .split('')
    .filter((character) => {
      const code = character.charCodeAt(0);
      return (
        code >= 32 &&
        code !== 127
      );
    })
    .join('')
    .replace(/[<>]/g, '')
    .trim();
}

export function sanitizeObject(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeObject);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key,
        sanitizeObject(nestedValue),
      ]),
    );
  }

  return sanitizeText(value);
}
