import { describe, it, expect } from 'vitest';
import { parseOverpassBody } from './overpassSearchService';

describe('parseOverpassBody', () => {
  it('rejects a ban notice sent with HTTP 200', () => {
    expect(parseOverpassBody('{"error": "Your queries are permanently banned"}')).toBeNull();
  });

  it('rejects an HTML runtime error page', () => {
    expect(parseOverpassBody('<html><body>runtime error</body></html>')).toBeNull();
  });

  it('accepts a real answer', () => {
    expect(parseOverpassBody('{"elements":[{"id":1}]}')?.elements).toHaveLength(1);
  });
});
